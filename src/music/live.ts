import {barAt} from './meter.js';
import {pulse,type Score,type Feature} from './pulse.js';
import {studioParts,type Samples} from './session.js';
import {cabinet,roomTrack} from './tone.js';
import {decideJam,slotLength,simulate,type Setup} from './jam.js';
import {home} from '../sim/mastery.js';
import {decide,grid,names,variations,phraseBuffer,type Reaction,type Variation} from './director.js';
import type {WorldState} from '../sim/world.js';
import {learning,cueFor,type Learning} from '../sim/learning.js';
import {influences,overdub} from './influence.js';
import {asset} from '../platform/asset.js';

import {barTime,kits,guitars,signature,span,trading,highlight,type Song,type Cue} from './chemistry.js';

export const parts=['drums','rook','guitars','sable','iris','blitz','lux','lead','bass'] as const;
export type Part=typeof parts[number];
export type Pair={kit:string;guitar:string};
export const pairs:Pair[]=kits.flatMap(kit=>guitars.map(guitar=>({kit,guitar})));
export const nameOf=(p:Pair)=>(p.kit+' + '+p.guitar).toUpperCase();
export const same=(a:Pair,b:Pair)=>a.kit===b.kit&&a.guitar===b.guitar;
export const phrase=10, duration=80;
export function level(id:Part,p:Pair){
  return Number(id==='lead'||id==='bass'||id===(p.kit==='jax'?'drums':p.kit)||id===(p.guitar==='vix'?'guitars':p.guitar));
}
export function nextPhrase(position:number,length=phrase){
  return (Math.floor((position+.05)/length)+1)*length;
}
const wrap=(n:number)=>((n%duration)+duration)%duration;
export function channel(id:Part){
  return id==='lead'?3:id==='bass'?2:id==='drums'||id==='rook'||id==='blitz'?0:1;
}
type Bus={src:AudioBufferSourceNode;gain:GainNode;id:Part};

// Studio needs every seat for the mix sliders and offline export. Combat needs
// only the audible bed, learned parts, and the short solo and response banks.
export function combatParts(song:Song,pair:Pair,skills:Learning){
  const ids=new Set(['bass','lead','breaks','rivals']);
  const guitar=pair.guitar==='vix'?'guitars':pair.guitar;
  ids.add(pair.kit==='jax'?'drums':pair.kit);ids.add(guitar);
  if(!['glam','punk','backline'].includes(song))ids.add('guitars');
  if(song==='marrow')ids.add('rook');
  for(const id of [pair.guitar,...(ids.has('guitars')?['vix']:[])]){
    for(const {teacher} of influences(skills,id))ids.add(teacher==='vix'?'guitars':teacher);
  }
  return ids;
}

export function fightTracks(song:Song,pair:Pair,skills:Learning){
  const keys=combatParts(song,pair,skills);
  keys.delete('breaks');keys.delete('rivals');
  for(const action of ['kit','guitar','lead','bass','duet'] as const)
    for(const c of signature(pair,action))keys.add(c.bank+c.slot);
  // The Capital calls in every musician, including those off stage.
  if(song==='noise')for(const p of pairs)for(const action of ['kit','guitar'] as const){
    const c=signature(p,action)[0];keys.add(c.bank+c.slot);
  }
  return keys;
}

export class Live {
  private attachClip(src:AudioBufferSourceNode,clip:{bank:string;slot:number}){
    const single=this.buffers.get(clip.bank+clip.slot);
    src.buffer=single??this.buffers.get(clip.bank)!;
    return single?0:clip.slot*span;
  }
  jam?:Setup;
  onPhrase?:(name:string,bar:number,seconds:number)=>void;
  room=true;
  private kit?:AudioBuffer;
  private samples17?:Samples;
  studio=false;
  get output(){return this.limiter;}
  private rooms=new Map<string,AudioBuffer>();
  private ambience:{source:AudioBufferSourceNode;gain:GainNode}[]=[];
  private turnJam=0;
  private previousJam='';
  private nextJam=0;
  private accents=new Map<Part,GainNode>();
  setRoom(on:boolean){
    this.room=on;
    for(const s of this.strips)s.sound(on);
    for(const a of this.ambience)a.gain.gain.setTargetAtTime(on?1:0,this.ctx!.currentTime,.018);
  }
  color(){
    const mix=this.jam?.mix;
    for(const [id,bus] of this.accents){
      const genre=home[id==='drums'?'jax':id==='guitars'?'vix':id];
      bus.gain.setTargetAtTime(mix?mix[genre]*.005:0,this.ctx!.currentTime,.032);
    }
  }
  changeLesson(student:string){
    const id=student==='jax'?'drums':student==='vix'?'guitars':student;
    const bus=this.buses.find(b=>b.id===id);
    if(!bus)return;
    this.addLesson(bus,this.origin+nextPhrase(this.ctx!.currentTime-this.origin,barTime(this.song)/4));
  }
  private addLesson(bus:Bus,at:number){
    const {id,gain}=bus,ctx=this.ctx!;
    const extra=overdub(ctx,this.song,id,this.skills,this.buffers,this.studio?this.samples17:undefined);
    const start=Math.max(at,ctx.currentTime+.007);
    const old=this.layers.find(x=>x.id===id);
    if(old){
      this.layers=this.layers.filter(l=>l!==old);
      old.gain.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.gain.setTargetAtTime(0,ctx.currentTime,.009);
      old.source.stop(ctx.currentTime+.05);
      old.source.onended=()=>{old.source.disconnect();old.gain.disconnect();};
    }
    if(!extra)return;
    const source=ctx.createBufferSource(),wet=ctx.createGain();
    source.buffer=extra;source.loop=true;wet.gain.value=0;
    wet.gain.setTargetAtTime(this.trained?1:0,start,.006);
    source.connect(wet);wet.connect(gain);source.start(start,wrap(start-this.origin)%extra.duration);
    this.layers.push({source,gain:wet,id});
  }
  private report(name:string,at:number){
    const seconds=wrap(at-this.origin+.0001);
    this.onPhrase?.(name,barAt(this.song,seconds),seconds);
  }
  restartJam(){
    this.turnJam=0;this.previousJam='';this.nextJam=0;
    this.clearBreaks();this.stopResponse();
  }
  nextPhraseNow(){
    if(!this.running||!this.jam?.jam||this.pending)return;
    this.clearBreaks();this.stopResponse();this.nextJam=0;
    this.improvise(this.jam,this.ctx!.currentTime);
  }
  private improvise(s:Setup,now:number){
    if(now<this.nextJam||this.spotlight||this.pending)return;
    const decision=decideJam(s,this.turnJam++,this.previousJam);
    this.previousJam=decision.name.split(' ')[0];
    const mode=decision.mode;
    const at=grid(this.origin,now,this.song,1);
    this.nextJam=at+slotLength(s)-.18;
    this.report(decision.name,at);
    if(mode==='hold')return;
    if(typeof mode==='string'&&['lead','bass','kit','guitar','duet','trade'].includes(mode))this.cue(mode as Cue,at,false);
    else this.perform(mode as Reaction|Variation,at);
    if(typeof mode==='string')simulate(s,mode);
  }
  skills:Learning=learning();
  trained=true;
  private layers:{id:Part;source:AudioBufferSourceNode;gain:GainNode}[]=[];
  useLessons(on:boolean){
    this.trained=on;if(!on)this.stopResponse();
    for(const layer of this.layers)layer.gain.gain.setTargetAtTime(on?1:0,this.ctx!.currentTime,.008);
  }
  current:Pair=pairs[0];
  pending?:{pair:Pair;at:number};
  song:Song='glam';
  private buffers=new Map<string,AudioBuffer>();
  private ticket=0;
  private prepare?:(names:Iterable<string>)=>Promise<void>;
  private extending=Promise.resolve();
  private swap=0;
  private compact=false;
  // A late response must never attach to another song or take over a new mix.
  private extend(ids:Iterable<string>,swap?:number){
    const prepare=this.prepare,ticket=this.ticket;
    const task=this.extending.then(async()=>{
      if(ticket!==this.ticket||!prepare||(swap!==undefined&&swap!==this.swap))return false;
      await prepare(ids);
      return ticket===this.ticket;
    });
    this.extending=task.then(()=>{},()=>{});
    return task;
  }
  private trimAt=Infinity;
  private trimSwap=0;
  private trimLineup(){
    this.trimAt=Infinity;
    if(this.trimSwap!==this.swap||this.pending||!this.compact||!this.prepare)return;
    const keep=fightTracks(this.song,this.current,this.skills);
    this.buses=this.buses.filter(({id,src,gain})=>{
      if(this.amount(id,this.current))return true;
      src.stop();src.disconnect();gain.disconnect();
      this.accents.get(id)?.disconnect();this.accents.delete(id);
      this.layers=this.layers.filter(layer=>{
        if(layer.id!==id)return true;
        layer.source.stop();layer.source.disconnect();layer.gain.disconnect();
        return false;
      });
      return false;
    });
    for(const id of this.buffers.keys()){
      // Keep Capital guest stems for subsequent full-band calls.
      if(!keep.has(id)&&(this.song!=='noise'||/^(breaks|rivals)/.test(id)))this.buffers.delete(id);
    }
  }
  async changePair(pair:Pair){
    const swap=++this.swap;
    const needed=this.compact&&this.prepare?fightTracks(this.song,pair,this.skills):combatParts(this.song,pair,this.skills);
    if([...needed].some(id=>!this.buffers.has(id))){
      if(!await this.extend(needed,swap)||swap!==this.swap)return false;
    }
    if(this.running){
      const at=this.ctx!.currentTime+.04;
      for(const id of parts)if(this.amount(id,pair)&&!this.buses.some(b=>b.id===id)){
        const bus=this.connectPart(id,this.current,at,wrap(at-this.origin));
        this.addLesson(bus,at);
      }
    }
    this.queue(pair);
    // Wait for both the scheduled downbeat and its crossfade. Superseded
    // changes must not evict a part that the next lineup is still loading.
    if(this.compact&&this.prepare){
      this.trimAt=(this.pending?.at??this.ctx!.currentTime)+.1;
      this.trimSwap=swap;
    }
    return true;
  }
  release(){
    this.score={};this.ticket++;this.swap++;this.controller?.abort();this.controller=undefined;this.prepare=undefined;this.trimAt=Infinity;
    this.pause();this.rooms.clear();this.buffers.clear();this.studio=false;this.extending=Promise.resolve();
  }
  private controller?:AbortController;
  private remember(list:AudioBufferSourceNode[],src:AudioBufferSourceNode){
    list.push(src);
    src.addEventListener('ended',()=>{
      const at=list.indexOf(src);
      if(at>=0)list.splice(at,1);
    },{once:true});
  }
  private breaks:AudioBufferSourceNode[]=[];
  private score:Score={};
  private calls:(Feature&{name:string})[]=[];
  performance(){
    const seconds=this.time;
    return pulse(this.score,this.current,seconds*4/barTime(this.song),seconds,this.ctx?.currentTime??0,
      this.response?[...this.calls,this.response]:this.calls);
  }
  private nextAuto=0;
  auto=true;
  setAuto(enabled:boolean){this.auto=enabled;if(!enabled){this.stopResponse();this.clearBreaks();}}
  private clearBreaks(){
    for(const src of this.breaks){src.stop();src.disconnect();}
    this.breaks=[];this.calls=[];
    for(const strip of this.strips){
      const v=strip.bed.gain;
      v.cancelScheduledValues(0);v.value=1;
    }
  }
  get spotlight(){
    const now=this.ctx?.currentTime??0;
    const r=this.response;
    if(r&&now<r.end)return (now<r.at?'NEXT ':'► ')+r.name;
    const line=this.calls.find(c=>c.end>now);
    if(!line)return '';
    return (line.at>now?'NEXT ':'► ')+line.name;
  }
  bell(index:number){
    if(!this.running||this.song!=='pines'&&this.song!=='seven')return;
    const ctx=this.ctx!,at=grid(this.origin,ctx.currentTime,this.song,8);
    const src=ctx.createBufferSource(),buffer=ctx.createBuffer(1,64000,32000);
    const data=buffer.getChannelData(0),hz=this.song==='seven'?[293.66,440,659.26,698.46,415.3,523.25,440][index]:[587.33,698.46,880][index];
    for(let i=0;i<data.length;i++){
      const t=i/32000,x=2*Math.PI*hz*t;
      data[i]=.19*Math.min(1,i/90,(data.length-i)/1500)*Math.exp(-2.8*t)*
        (Math.sin(x)+.43*Math.sin(2.005*x)+.15*Math.sin(4.19*x));
    }
    src.buffer=buffer;src.connect(this.strips[3].meter);
    src.onended=()=>src.disconnect();src.start(at);
    this.remember(this.bells,src);
  }
  private bells:AudioBufferSourceNode[]=[];
  // Cut into the current arrangement at the next eighth without moving the song clock.
  cutFeed(){
    if(!this.running||this.song!=='noise'||!this.auto)return;
    const ctx=this.ctx!,at=grid(this.origin,ctx.currentTime,this.song);
    for(const index of [1,3]){
      const param=this.strips[index].bed.gain;
      param.cancelScheduledValues(at);
      param.setTargetAtTime(.07,at,.018);
      param.setTargetAtTime(1,at+barTime(this.song),.035);
    }
  }
  rally(index:number){
    if(!this.running||this.song!=='noise'||!this.auto)return;
    const ctx=this.ctx!,at=grid(this.origin,ctx.currentTime,this.song);
    const guests:Part[]=['guitars','drums','lux','blitz','rook','sable','iris'];
    const seats=index===7?guests:index===8?['lead','bass','guitars','drums'] as Part[]:[guests[index]];
    if(seats.some(id=>!this.buffers.has(id))&&index>=7){
      const origin=this.origin;
      void this.extend(seats).then(ok=>{if(ok&&origin===this.origin)this.rally(index);}).catch(()=>{});
      return;
    }
    const duration=index>=7?5:1.25;
    if(index<7){
      const kits=['jax','blitz','rook'];
      const id=['vix','jax','lux','blitz','rook','sable','iris'][index];
      const drum=kits.includes(id);
      const pair=drum?{kit:id,guitar:'vix'}:{kit:'jax',guitar:id};
      const clip=signature(pair,drum?'kit':'guitar')[0];
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      const offset=this.attachClip(src,clip);
      gain.gain.value=.79;gain.gain.setTargetAtTime(0,at+duration-.075,.015);
      src.connect(gain);gain.connect(this.strips[clip.strip].meter);
      src.start(at,offset,duration);
      src.onended=()=>{gain.disconnect();src.disconnect();};
      this.remember(this.bells,src);this.report(id.toUpperCase()+' • ON AIR',at);
      return;
    }
    this.clearBreaks();
    this.calls.push({at,end:at+duration,name:index===7?'THE MASTERS':'LIVE FROM THE ROOF'});
    for(const id of seats){
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=this.buffers.get(id)!;src.loop=true;
      gain.gain.value=0;gain.gain.setTargetAtTime(index===7?.31:.55,at,.022);
      gain.gain.setTargetAtTime(0,at+duration-.19,.035);
      src.connect(gain);gain.connect(this.strips[channel(id)].meter);
      src.start(at,wrap(at-this.origin),duration);
      src.onended=()=>{gain.disconnect();src.disconnect();};
      this.remember(this.bells,src);
    }
  }
  // Play Cal's four knocks from bar 40, then let the selected pair answer.
  fourKnocks(){
    if(!this.running||this.song!=='marrow'||!this.auto)return;
    const ctx=this.ctx!,bar=barTime(this.song);
    const at=this.origin+nextPhrase(ctx.currentTime-this.origin,bar);
    this.stopResponse();
    this.cue('duet',at+bar);
    this.calls.unshift({at,end:at+bar,name:'FOUR KNOCKS'});
    for(const {bed} of this.strips){
      const v=bed.gain;
      v.setValueAtTime(1,at-.035);
      v.linearRampToValueAtTime(0,at);
      v.setValueAtTime(0,at+bar-.028);
    }
    const src=ctx.createBufferSource();
    src.buffer=this.buffers.get('rook')!;
    src.connect(this.strips[0].meter);
    src.start(at,39*bar,bar);
    src.onended=()=>src.disconnect();
    this.remember(this.breaks,src);
  }
  cue(c:Cue,when?:number,log=true){
    if(!this.running)return;
    this.refresh();
    const ctx=this.ctx!,now=ctx.currentTime;
    const first=when??Math.max(this.pending?.at??0,this.origin+nextPhrase(now-this.origin,barTime(this.song)));
    const p=this.pending&&this.pending.at<=first+.001?this.pending.pair:this.current;
    this.clearBreaks();
    if(log)this.report(c==='trade'?'Trade solos':highlight(p,c),first);
    const sequence=c==='trade'?trading(p):[c];
    const cut=c==='trade'&&cueFor(this.skills,p)==='trade'?barTime(this.song)/4:0;
    sequence.forEach((action,i)=>{
      const at=first+i*(span-cut),length=i===sequence.length-1?span:span-cut;
      const clips=signature(p,action);
      const voices=clips.map(clip=>({id:[p.kit,p.guitar,'dex','polly'][clip.strip],key:clip.bank+clip.slot}));
      this.calls.push({at,end:at+length,name:highlight(p,action),voices});
      this.strips.forEach(({bed},index)=>{
        const v=bed.gain,featured=clips.some(clip=>clip.strip===index);
        const reply=c==='trade'&&clips.length===1&&index<2;
        // Keep a rhythm foundation under the short, higher-register answers.
        const amount=featured ? (index===1?.37:.14) : reply ? .58 : index===3 ? .43 : .82;
        v.setValueAtTime(1,at-.012);
        v.linearRampToValueAtTime(amount,at+.012);
        v.setValueAtTime(amount,at+length-.045);
        v.linearRampToValueAtTime(1,at+length-.013);
      });
      for(const clip of clips){
        const src=ctx.createBufferSource(),gain=ctx.createGain();
        const offset=this.attachClip(src,clip);
        gain.gain.value=(this.song==='chainsaw'?.35:1)*(clip.strip===1||clip.strip===3?.82:.95);
        src.connect(gain);gain.connect(this.strips[clip.strip].meter);
        src.onended=()=>{src.disconnect();gain.disconnect();};
        if(length<span){
          gain.gain.setValueAtTime(gain.gain.value,at+length-.015);
          gain.gain.linearRampToValueAtTime(0,at+length);
        }
        src.start(at,offset,length);
        this.remember(this.breaks,src);
      }
    });
  }
  private until=0;
  private last=new Map<Reaction,number>();
  private turn=0;
  private victory=false;
  private response?:Feature&{source:AudioBufferSourceNode;gain:GainNode;at:number;name:string;end:number};
  private stopResponse(){
    const r=this.response;
    if(r){r.source.stop();r.source.disconnect();r.gain.disconnect();this.response=undefined;}
  }
  perform(mode:Reaction|Variation,scheduled?:number){
    if(!this.running||this.pending)return;
    const ctx=this.ctx!,now=ctx.currentTime;
    const at=scheduled??grid(this.origin,now,this.song,mode==='swell'?16:8);
    const p=this.current;
    if(mode==='victory'||mode==='answer'||mode==='anticipate'){
      this.stopResponse();
      const pickup=mode==='anticipate';
      const when=scheduled??grid(this.origin,now+(pickup?barTime(this.song)/8:0),this.song,pickup?2:8);
      this.cue(mode==='victory'?'guitar':pickup?'duet':'trade',when,!scheduled);
      if(this.calls[0])this.calls[0].name=names[mode];
      if(pickup){
        // A short kit pickup lands one subdivision before the harmony.
        const start=when-barTime(this.song)/8;
        if(start>now+.01){
          const src=ctx.createBufferSource();
          const clip=signature(p,'kit')[0],gain=ctx.createGain();
          const offset=this.attachClip(src,clip);
          gain.gain.setValueAtTime(this.song==='chainsaw'?.3:.82,start);
          gain.gain.linearRampToValueAtTime(0,when);
          src.connect(gain);gain.connect(this.strips[0].meter);
          this.calls.push({at:start,end:when,name:p.kit.toUpperCase(),voices:[{id:p.kit,key:clip.bank+clip.slot}]});
          src.start(start,offset,when-start);
          src.onended=()=>{src.disconnect();gain.disconnect();};this.remember(this.breaks,src);
        }
      }
      return;
    }
    if(!scheduled)this.report(typeof mode==='string'?names[mode]:mode.id+' • '+mode.genre,at);
    const custom=typeof mode==='object';
    const id=custom?mode.id:mode==='blast'||mode==='rush'?p.kit:p.guitar;
    const index=id===p.kit?0:id==='dex'?2:id==='polly'||id==='finn'?3:1;
    const sourceId=index===3?'lead':index===2?'bass':index===1?(p.guitar==='vix'?'guitars':p.guitar):(p.kit==='jax'?'drums':p.kit);
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    if(!custom&&this.calls.length)this.clearBreaks();
    src.buffer=phraseBuffer(ctx,this.song,wrap(at-this.origin),this.buffers.get(sourceId)!,index,mode,this.studio?this.samples17:undefined);
    this.stopResponse();
    const amp=this.song==='chainsaw'?.36:1;
    gain.gain.setValueAtTime(amp,at);gain.gain.setValueAtTime(amp,at+span-.12);
    gain.gain.linearRampToValueAtTime(0,at+span);
    src.connect(gain);gain.connect(this.strips[index].meter);
    src.onended=()=>{
      src.disconnect();gain.disconnect();
      if(this.response?.source===src)this.response=undefined;
    };
    src.start(at);
    this.response={source:src,gain,at,voices:[{id}],end:at+span,name:custom?id.toUpperCase()+' '+mode.genre+' '+mode.level:names[mode]};
  }
  private react(w:WorldState){
    const now=this.ctx!.currentTime;
    if(!w.club.finished&&!w.passage)this.victory=false;
    const mode=decide(w,this.current,this.skills);
    if(!mode||this.pending||this.victory)return;
    if(mode==='answer'&&this.calls.length&&this.spotlight)return;
    if(mode!=='victory'&&((this.last.get(mode)??-100)+7.5>now||
      (now<this.until&&mode!=='swell')))return;
    this.victory=mode==='victory';
    this.last.set(mode,now);this.until=now+span;
    this.perform(mode);
  }
  tick(world?:WorldState){
    if(!this.running)return;
    this.refresh();
    const now=this.ctx!.currentTime;
    if(now>=this.trimAt)this.trimLineup();
    if(!world&&this.jam?.jam&&this.auto){this.improvise(this.jam,now);return;}
    if(this.auto&&world)this.react(world);
    if(world&&(world.club.finished||world.polly.hp<=0||world.passage))return;
    if(now+.24<this.nextAuto)return;
    const at=this.nextAuto;
    this.nextAuto+=10;
    if(!this.auto||at<now+.012||this.spotlight||this.pending)return;
    // Leave the exposed intro and clean bridge alone. Manual calls still work.
    if(this.song==='pines'&&[5,45,75].includes(Math.round(wrap(at-this.origin))))return;
    const order:Cue[]=['trade','bass','guitar','duet','kit','lead','trade','duet'];
    const step=Math.round((at-this.origin-5)/10)%8;
    const skills=variations(this.skills,this.current);
    if(this.trained&&skills.length&&step%2){this.perform(skills[this.turn++%skills.length]);return;}
    const instinct=step%2===0?cueFor(this.skills,this.current):undefined;
    this.cue(instinct??order[step],at);
  }
  private buses:Bus[]=[];
  private origin=0;
  private position=0;

  private master?:GainNode;
  private limiter?:WaveShaperNode;
  private strips:{node:GainNode;bed:GainNode;meter:AnalyserNode;sound:(on:boolean)=>void}[]=[];
  private samples=new Float32Array(1024);
  solo(index=-1){
    this.strips.forEach(({node},i)=>node.gain.setTargetAtTime(index===-1||i===index?1:0,this.ctx!.currentTime,.009));
  }
  peak(index:number){
    if(!this.running)return 0;
    this.strips[index].meter.getFloatTimeDomainData(this.samples);
    let v=0;
    for(const sample of this.samples)v=Math.max(v,Math.abs(sample));
    return Math.min(1,Math.sqrt(v*1.85));
  }
  constructor(private ctx?:AudioContext|OfflineAudioContext){
    if(ctx){this.master=ctx.createGain();this.master.gain.value=0;// Preserve the quiet notes, round off peaks when two solos meet.
      const limiter=this.limiter=ctx.createWaveShaper();
      limiter.curve=Float32Array.from({length:8193},(_,i)=>{
        const v=i/4096-1;
        // Leave room for inter-sample peaks on cymbal attacks and dense duets.
        return .69*(Math.abs(v)<.75?v:Math.sign(v)*(.75+.23*Math.tanh((Math.abs(v)-.75)/.23)));
      });
      this.master.connect(limiter);limiter.connect(ctx.destination);
      this.strips=Array.from({length:4},(_,index)=>{
        const node=ctx.createGain(),meter=ctx.createAnalyser();meter.fftSize=1024;
        const bed=ctx.createGain();bed.connect(meter);meter.connect(node);const sound=cabinet(ctx,node,this.master!,index);return {node,meter,bed,sound};
      });
    }
  }
  async ready(song:Song='glam',pair?:Pair){
    if(!this.ctx||this.ctx.state==='closed')throw Error('No Web Audio');
    this.compact=!!pair;
    const needed=pair?fightTracks(song,pair,this.skills):undefined;
    if(this.song===song&&(needed?[...needed].every(id=>this.buffers.has(id)):this.buffers.has('breaks')&&this.buffers.has('rivals')&&parts.every(id=>this.buffers.has(id))))return;
    this.release();
    const ticket=this.ticket;
    const controller=this.controller=new AbortController();
    const decoder=new OfflineAudioContext(2,1,32000);
    let buffers=new Map<string,AudioBuffer>();
    this.studio=false;
    try{
      const session=await studioParts(decoder,song,controller.signal,this.samples17,needed);
      if(ticket!==this.ticket)throw Error('Superseded');
      this.score=session.score;this.prepare=session.prepare;buffers=session.buffers;this.samples17=session.bank;this.studio=true;
    }catch{
      if(ticket!==this.ticket)throw Error('Superseded');
      // Retain the original stems on browsers missing the sample decoder.
    }
    // Only the original five arrangements ship a second set of stems.
    // Later districts fall back directly to their stereo mix.
    if(!this.studio&&!['rent','chainsaw','glam','punk','backline'].includes(song)){
      controller.abort();throw Error('Studio unavailable for '+song);
    }
    const room=this.studio?Promise.resolve(undefined):this.kit?Promise.resolve(this.kit):fetch(asset('assets/music/room-kit.wav'),{signal:controller.signal})
      .then(r=>r.arrayBuffer()).then(data=>new OfflineAudioContext(1,1,16000).decodeAudioData(data))
      .then(b=>b.length===25600?b:undefined).catch(()=>undefined);
    const queue:string[]=this.studio?[]:[...parts,'breaks','rivals'].filter(id=>!buffers.has(id));
    const work=async()=>{
      while(queue.length&&ticket===this.ticket){
        const id=queue.shift()!;
        const original=song==='glam'&&!['blitz','lux','breaks','rivals'].includes(id);
        const path=original?'sonoris/glass-crown/'+id+'.flac':'sonoris/tour/'+song+'/'+id+'.ogg';
        const res=await fetch(asset(path),{signal:controller.signal});
        if(!res.ok)throw Error('Missing '+id);
        const raw=await res.arrayBuffer();
        controller.signal.throwIfAborted();
        const b=await decoder.decodeAudioData(raw);
        controller.signal.throwIfAborted();
        const seconds=id==='breaks'?19*span:id==='rivals'?14*span:duration;
        // Chromium exposes up to one extra Vorbis block. Loops and clips use exact score endpoints.
        if(b.duration<seconds-.001||b.duration>seconds+.034)throw Error('Unaligned '+id);
        buffers.set(id,b);
      }
    };
    try{await Promise.all([work(),work(),work()]);}
    catch(e){controller.abort();throw e;}
    if(ticket!==this.ticket)throw Error('Superseded');
    const kit=await room;
    if(ticket!==this.ticket)throw Error('Superseded');
    this.rooms.clear();if(kit)this.kit=kit;
    if(kit)for(const id of ['drums','rook','blitz'] as Part[])this.rooms.set(id,roomTrack(decoder,id,buffers.get(id)!,kit));
    this.buffers=buffers;this.song=song;
  }
  unlock(){if(this.ctx?.state==='suspended')void this.ctx.resume().catch(()=>{});}
  get running(){return this.buses.length>0;}
  get unlocked(){return this.ctx?.state==='running';}
  get time(){return this.running?wrap(Math.max(0,this.ctx!.currentTime-this.origin)):this.position;}
  get left(){this.refresh();return this.pending?this.pending.at-this.ctx!.currentTime:0;}
  get selected(){return this.pending?.pair??this.current;}
  private refresh(){
    if(this.pending&&this.ctx!.currentTime>=this.pending.at){
      this.current=this.pending.pair;this.pending=undefined;
    }
  }
  volume(v:number){
    if(this.master)this.master.gain.setTargetAtTime(v*(this.song==='chainsaw'?2.65:1.12),this.ctx!.currentTime,.012);
  }
  play(pair=this.selected,offset=this.position){
    this.pause();
    const ctx=this.ctx!;
    this.turnJam=0;this.previousJam='';this.nextJam=ctx.currentTime;
    const start=ctx.currentTime+.03;
    this.position=wrap(offset);this.origin=start-this.position;this.current=pair;
    this.nextAuto=this.origin+5+10*Math.ceil((this.position-4.98)/10);
    const active=this.compact&&this.prepare;
    for(const id of parts){
      if(!this.buffers.has(id)||active&&!this.amount(id,pair))continue;
      this.connectPart(id,pair,start,this.position);
    }
    for(const bus of this.buses)this.addLesson(bus,start);
    this.color();
  }
  private connectPart(id:Part,pair:Pair,start:number,offset:number){
      const ctx=this.ctx!;
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=this.buffers.get(id)!;src.loop=true;src.loopEnd=duration;
      gain.gain.value=0;gain.gain.linearRampToValueAtTime(this.amount(id,pair),start+.012);
      src.connect(gain);gain.connect(this.strips[channel(id)].bed);src.start(start,offset);
      const bus={src,gain,id};
      this.buses.push(bus);
      const kit=this.rooms.get(id);
      if(kit){
        const room=ctx.createBufferSource(),level=ctx.createGain();
        room.buffer=kit;room.loop=true;level.gain.value=this.room?1:0;
        room.connect(level);level.connect(gain);room.start(start,offset);
        this.ambience.push({source:room,gain:level});
      }
      if(channel(id)<2){
        const color=ctx.createGain();color.gain.value=0;
        src.connect(color);color.connect(this.strips[channel(id)].bed);this.accents.set(id,color);
      }
      return bus;
  }
  pause(){
    for(const src of this.bells){src.stop();src.disconnect();}
    this.bells=[];
    this.stopResponse();this.last.clear();this.victory=false;this.until=0;
    this.clearBreaks();this.position=this.time;
    this.current=this.selected;this.pending=undefined;
    for(const {src,gain} of this.buses){src.stop();src.disconnect();gain.disconnect();}
    for(const {source,gain} of this.layers){source.stop();source.disconnect();gain.disconnect();}
    for(const {source,gain} of this.ambience){source.stop();source.disconnect();gain.disconnect();}
    for(const gain of this.accents.values())gain.disconnect();
    this.ambience=[];this.accents.clear();
    this.layers=[];this.buses=[];
  }
  seek(seconds:number){
    if(this.running)this.play(this.selected,seconds);
    else this.position=wrap(seconds);
  }
  private amount(id:Part,p:Pair){
    // The high guest lines answer the low pedal riff on Industrial Accident.
    if(this.song==='noise'){
      if(id==='guitars'&&p.guitar!=='vix')return .83;
      if(id==='lead')return .84;
      if(id==='rook'&&p.kit==='rook')return .87;
    }
    if(this.song==='seven'){
      if(id==='guitars'&&p.guitar!=='vix')return .79;
      if(id==='lead')return .84;
    }
    if(this.song==='pines'){
      if(id==='guitars'&&p.guitar!=='vix')return .71;
      if(id==='lead')return .82;
      if(id==='rook'&&p.kit==='rook')return .85;
    }
    if(this.song==='marrow'&&id==='rook'&&p.kit==='rook')return .82;
    if(this.song==='marrow'&&id==='lead')return .73;
    if(this.song==='marrow'&&id==='guitars'&&p.guitar!=='vix')return .92;
    if(this.song==='marrow'&&id==='sable'&&p.guitar==='sable')return .53;
    if(this.song==='rust'&&id==='guitars'&&p.guitar!=='vix')return p.guitar==='sable'?.46:.87;
    // Keep the buried hook from the two stereo masters under guest parts.
    if((this.song==='rent'||this.song==='chainsaw')&&id==='guitars'&&p.guitar!=='vix')return .31;
    return level(id,p);
  }
  queue(pair:Pair){
    this.refresh();
    if(!this.running){this.current=pair;return;}
    const now=this.ctx!.currentTime;
    // A switch already inside its fade must finish before we queue another.
    if(this.pending&&this.pending.at-now<=.05)this.current=this.pending.pair;
    const at=this.origin+nextPhrase(now-this.origin,barTime(this.song)*4);
    if(this.response&&this.response.end>at&&!same(this.selected,pair)){
      this.response.gain.gain.setTargetAtTime(0,at-.025,.006);
      this.response.end=at;
    }
    if(this.calls.some(c=>c.at+span>at)&&!same(this.selected,pair))this.clearBreaks();
    for(const {id,gain} of this.buses){
      const v=gain.gain;
      v.cancelScheduledValues(now+.069);
      if(this.amount(id,pair)===this.amount(id,this.current))continue;
      v.setValueAtTime(this.amount(id,this.current),at-.018);
      v.linearRampToValueAtTime(this.amount(id,pair),at+.018);
    }
    this.pending=same(this.current,pair)?undefined:{pair,at};
  }
  // Share read-only PCM, never the game clock or mutable relationship state.
  async bounce(pair:Pair){
    const rate=32000,pad=Math.round(.03*rate);
    const context=new OfflineAudioContext(2,duration*rate+pad,rate);
    const copy=new Live(context);
    copy.song=this.song;copy.buffers=new Map(this.buffers);
    copy.rooms=new Map(this.rooms);copy.samples17=this.samples17;copy.studio=this.studio;
    copy.jam=structuredClone(this.jam);
    copy.skills=copy.jam?.data??structuredClone(this.skills);
    copy.setRoom(this.room);copy.auto=this.auto;copy.trained=this.trained;
    copy.volume(.88);copy.play({...pair},0);
    // Offline Web Audio runs faster than a screen frame. Stop on the same
    // subdivisions used by the live director to schedule each next decision.
    let failure:unknown;
    for(let i=1;i<duration*8;i++){
      void context.suspend(i/8).then(()=>{
        try{copy.tick();}catch(e){failure=e;}finally{void context.resume();}
      });
    }
    try{
      const audio=await context.startRendering();
      if(failure)throw failure;
      const pcm=new Int16Array(duration*rate*2);
      for(let c=0;c<2;c++){
        const data=audio.getChannelData(c);
        for(let i=0;i<duration*rate;i++)pcm[2*i+c]=32767*data[i+pad];
      }
      return pcm;
    }finally{copy.dispose();}
  }
  dispose(){this.release();this.master?.disconnect();this.limiter?.disconnect();this.buffers.clear();this.rooms.clear();}
}
