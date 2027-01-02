import {access,inputMode} from '../platform/access.js';
import {gigs as sides} from '../sim/bSides.js';
import {beatLine} from '../sim/capital.js';
import {lineMs} from '../sim/ossuary.js';
import {lineTime} from '../sim/meridian.js';
import {speechMs} from '../sim/frost.js';
import {asset} from '../platform/asset.js';
import {banks} from './voiceIndex.js';
import {cueFor} from '../sim/learning.js';
import type {WorldState} from '../sim/world.js';
import {lineUp} from '../sim/mastery.js';

export type Speech=[string,string];
export const calls:Record<string,string[]>=
{"polly":["On my count!","Somebody catch that amp!","Last chorus. Everything you’ve got!"],"jax":["Oi! Behind you!","Get up, Pol. I’ve got you.","That’s for Unit Thirteen!"],"dex":["Feel that? That’s the bass.","Low end, coming through!"],"vix":["I’ll take the left!","Rip it, Polly!"],"finn":["Give me a shout!","Back row, let me hear you!"],"rook":["Sable! Leave me a beat!","This one’s for Cal!","I’ve got your back."],"sable":["You had four. You wasted them.","Stay beside me, Rook.","Let it burn."],"iris":["Try counting that!","Three, two, two. Now!"],"blitz":["Lux! Less glitter, more damage!","Full throttle!","Nice one, princess."],"lux":["Darling, the glitter IS the damage.","Smile for the cameras!","You’re learning, greaseball."]};

// Only speak authored lines. Status text, counters and skip prompts can share
// the same banner, including two speakers on one card.
export function readBanner(raw:string):Speech[]{
  const list:Speech[]=[];
  for(const part of raw.replace(/ +\/ +/g,' / ').split(/ {3,}/)){
    const [head,text]=part.split(' / ');
    if(!text)continue;
    for(const word of head.toLowerCase().split(' ')){
      const bank=banks[word];
      if(bank&&Object.hasOwn(bank,text)){list.push([word,text]);break;}
    }
  }
  return list;
}
export function roomFor(w:WorldState){
  const a=w.punk;
  if(a?.secret!==undefined)return sides[a.secret].room;
  return a?a.capital?7:a.prog?6:a.winter?5:a.death?4:a.rust?3:2:w.glam?1:w.club.inside?7:0;
}
export function exchange(w:WorldState):Speech[]{
  const kit=w.lineup.drums.id,guitar=w.lineup.rhythm;
  const friends=w.musicSkills&&cueFor(w.musicSkills,{kit,guitar})==='duet';
  if(kit==='rook'&&guitar==='sable')return friends?
    [['sable',calls.sable[1]],['rook',calls.rook[2]]]:
    [['rook',calls.rook[0]],['sable',calls.sable[0]]];
  if(kit==='blitz'&&guitar==='lux')return friends?
    [['blitz',calls.blitz[2]],['lux',calls.lux[2]]]:
    [['blitz',calls.blitz[0]],['lux',calls.lux[0]]];
  return [];
}

// Keep compressed banks for the page session. Only decode the current line
// and its immediate reply. Never spin up another AudioContext for dialogue.
export class StageAudio{
  private files=new Map<string,Promise<ArrayBuffer>>();
  private serial=0;
  private voice?:AudioBufferSourceNode;
  private bed?:AudioBufferSourceNode;
  private bedGain?:GainNode;
  private bedSerial=0;
  private fx=true;
  private room=-1;
  private disposed=false;
  private speaking=false;
  private suspended=false;
  private abort=new AbortController();
  private previous='';
  private heard=new Set<string>();
  private club?:WorldState['club'];
  private stage=-1;
  private lastHP=0;
  private lastShot=0;
  private lastShout=0;
  private duel=0;
  private next=0;
  private turns=0;
  private paired=false;
  private intro=false;
  private cardEnd=0;
  private cardDeadline=0;
  // Extend only a pre-fight dialogue card or the epilogue. The simulation
  // stays live during active combat and bike chases. L always wins.
  hold(w:WorldState,dt:number){
    return !!(w.club.delay||w.club.finished)&&this.cardEnd>0&&
      w.elapsedMs+dt>=this.cardEnd&&performance.now()<this.cardDeadline;
  }
  private wasFinished=false;
  constructor(private ctx:AudioContext|undefined,private duck:(on:boolean)=>void,private caption:HTMLElement){
    const signal=this.abort.signal;
    window.addEventListener('polly-fx',e=>{
      this.fx=(e as CustomEvent<boolean>).detail;this.switchRoom();
    },{signal});
    const sync=()=>{
      const blocked=inputMode.paused||document.hidden||window.innerHeight>window.innerWidth;
      if(this.suspended===blocked)return;
      this.suspended=blocked;
      if(blocked)this.stop();
      this.switchRoom();
    };
    document.addEventListener('visibilitychange',sync,{signal});
    window.addEventListener('resize',sync,{signal});
    window.addEventListener('polly-pause',sync,{signal});
  }
  private fetch(path:string){
    let result=this.files.get(path);
    if(result){this.files.delete(path);this.files.set(path,result);}
    if(!result){
      // Indexed cue offsets must match the deployed bank, including after an upgrade.
      const url=asset('assets/speech/'+path);
      result=fetch(url.endsWith('.bin')?url+'?r24b':url,{signal:this.abort.signal}).then(r=>{
        if(!r.ok)throw Error('Audio unavailable');
        return r.arrayBuffer();
      }).catch(e=>{if(this.files.get(path)===result)this.files.delete(path);throw e;});
      if(this.files.size>=6)this.files.delete(this.files.keys().next().value!);
      this.files.set(path,result);
    }
    return result;
  }
  async filmLine(who:string,msg:string){
    const range=banks[who]?.[msg];
    if(!range||!this.ctx)return;
    const data=await this.fetch(who+'.bin');
    return this.ctx.decodeAudioData(data.slice(range[0],range[0]+range[1]));
  }
  private level(){
    const c=this.ctx;
    if(this.bedGain&&c)this.bedGain.gain.setTargetAtTime((this.speaking?.085:this.room===8?.16:.26)*access.effects/100,c.currentTime,.06);
  }
  ambience(room:number){
    if(room===this.room)return;
    this.room=room;this.switchRoom();
  }
  private switchRoom(){
    const c=this.ctx,token=++this.bedSerial;
    if(c&&this.bed&&this.bedGain){
      const old=this.bed,g=this.bedGain;
      g.gain.setTargetAtTime(0,c.currentTime,.04);
      old.onended=()=>{old.disconnect();g.disconnect();};old.stop(c.currentTime+.2);
      this.bed=undefined;this.bedGain=undefined;
    }
    if(!c||this.room<0||!this.fx||this.suspended||this.disposed)return;
    void this.fetch('room'+this.room+'.mp3').then(async raw=>{
      if(token!==this.bedSerial)return;
      const buffer=await c.decodeAudioData(raw.slice(0));
      if(token!==this.bedSerial)return;
      const src=this.bed=c.createBufferSource(),gain=this.bedGain=c.createGain();
      src.buffer=buffer;src.loop=true;gain.gain.value=0;
      src.connect(gain).connect(c.destination);src.start();this.level();
    }).catch(()=>{});
  }
  stop(){
    this.serial++;this.cardEnd=0;
    if(this.voice){this.voice.onended=null;this.voice.stop();this.voice.disconnect();this.voice=undefined;}
    if(this.speaking){this.speaking=false;this.duck(false);this.level();}
    this.caption.hidden=true;
  }
  play(lines:Speech[],enabled:boolean,subtitles=false,finish?:(ok:boolean)=>void,slot=0){
    this.stop();
    const c=this.ctx,serial=this.serial;
    if(!lines.length||this.disposed||this.suspended)return;
    if(c&&enabled&&c.state==='suspended')void c.resume().catch(()=>{});
    const decode=async([who,msg]:Speech)=>{
      const range=banks[who]?.[msg];
      if(!enabled||!c||!range)return;
      try{
        const bytes=await this.fetch(who+'.bin');
        if(serial===this.serial)return await c.decodeAudioData(bytes.slice(range[0],range[0]+range[1]));
      }catch{/* Keep the caption and allow replay. */}
    };
    const start=performance.now();
    const run=async()=>{
      const sounds=await Promise.all(lines.map(decode));
      if(serial!==this.serial)return;
      const duration=sounds.reduce((t,b)=>t+(b?.duration??0),0);
      let i=0;
      const step=()=>{
        if(serial!==this.serial)return;
        if(i===lines.length){this.stop();finish?.(sounds.every(Boolean));return;}
        const [who,msg]=lines[i],buf=sounds[i++];
        if(subtitles){this.caption.textContent=who.toUpperCase()+'   /   '+msg;this.caption.hidden=false;}
        if(!buf||!c||c.state!=='running'){
          if(subtitles)window.setTimeout(step,Math.max(1100,msg.length*48));
          else{this.stop();finish?.(false);}
          return;
        }
        if(!this.speaking){this.speaking=true;this.duck(true);this.level();}
        const src=this.voice=c.createBufferSource();
        src.buffer=buf;
        if(slot>0)src.playbackRate.value=Math.min(1.13,Math.max(1,duration/Math.max(1,slot-(performance.now()-start)/1000)));
        const volume=c.createGain();volume.gain.value=access.speech/100;
        src.connect(volume).connect(c.destination);
        src.onended=()=>{src.disconnect();volume.disconnect();if(serial===this.serial){this.voice=undefined;step();}};
        src.start();
      };
      step();
    };
    void run().catch(()=>{if(serial===this.serial){this.stop();finish?.(false);}});
  }
  reset(){
    this.stop();this.ambience(-1);this.club=undefined;this.previous='';this.heard.clear();
    this.paired=false;this.wasFinished=false;this.turns=0;this.intro=false;
  }
  frame(w:WorldState,raw:string,enabled:boolean){
    const c=w.club,a=w.punk,t=w.elapsedMs,hp=w.polly.hp,room=a?.room??w.glam?.room??c.round;
    if(this.club!==c||this.stage!==room){
      this.club=c;this.stage=room;this.heard.clear();this.previous='';this.next=t+3800;
      this.lastHP=hp;this.duel=0;this.lastShot=w.jax.uses;this.lastShout=c.stage.shout;this.wasFinished=false;
    }
    this.ambience(roomFor(w));
    if(this.intro&&!c.delay&&!c.finished&&!a?.rust?.ride&&this.cardEnd)this.stop();
    this.intro=!!c.delay;
    if((a||w.glam)&&raw!==this.previous){
      this.previous=raw;
      const lines=readBanner(raw);
      if(lines.length&&!this.heard.has(raw)){
        this.heard.add(raw);
        this.play(lines,enabled,false,undefined,a?.rust?.ride?3.25:0);
        if(enabled&&(c.delay||c.finished)){
          const step=a?.secret!==undefined?3950:a?.capital?beatLine:a?.death?lineMs:a?.prog?lineTime:a?.winter?speechMs:a?.rust?2550:c.delay;
          const remaining=c.delay?c.delay-(Math.ceil(c.delay/step)-1)*step:3250;
          this.cardEnd=t+Math.max(0,remaining-100);
          this.cardDeadline=performance.now()+Math.max(remaining,9000);
        }
        this.next=t+4500;
      }
    }
    if(!hp||c.finished){
      if(!this.wasFinished&&(a||w.glam)&&!hp)this.stop();
      this.wasFinished=true;return;
    }
    this.wasFinished=false;
    if(c.delay||w.passage||w.gig||a?.rust?.ride)return;
    const hit=hp<this.lastHP,duel=c.stage.duelUntil>this.duel;
    const shot=w.jax.uses>this.lastShot,shout=c.stage.shout>this.lastShout;
    this.lastHP=hp;this.duel=c.stage.duelUntil;this.lastShot=w.jax.uses;this.lastShout=c.stage.shout;
    if(t<this.next||this.speaking||!this.caption.hidden)return;
    if(!shot&&!duel&&!shout&&!hit&&c.stage.bonus<=t)return;
    const team=lineUp(w);
    const call=(id:string,n:number)=>this.play([[id,calls[id][n]]],enabled,true);
    const pair=exchange(w);
    if(pair.length&&(duel||(!this.paired&&shot))&&team.includes(w.lineup.rhythm)){
      this.paired=true;this.play(pair,enabled,true);
    }else if(hit&&hp<=3&&team.includes('jax'))call('jax',1);
    else if(shout&&team.includes('finn'))call('finn',0);
    else if(shot||duel||c.stage.bonus>t){
      const n=this.turns++,id=team[(n+1)%team.length];
      if(id==='jax')call(id,a&&!a.capital&&!a.winter&&!a.death&&!a.rust&&!a.prog?2:0);
      else if(id==='rook')call(id,1);
      else if(id==='sable')call(id,2);
      else if(id==='blitz'||id==='lux')call(id,1);
      else call(id,n%calls[id].length);
    }else return;
    this.next=t+9000;
  }
  dispose(){this.disposed=true;this.reset();this.abort.abort();this.files.clear();}
}
