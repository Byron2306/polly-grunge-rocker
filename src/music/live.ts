import {learning,cueFor,type Learning} from '../sim/learning.js';
import {overdub} from './influence.js';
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

// All tracks loop from the same sample. Switching a seat only automates its gains.
export class Live {
  skills:Learning=learning();
  trained=true;
  private layers:{source:AudioBufferSourceNode;gain:GainNode}[]=[];
  useLessons(on:boolean){
    this.trained=on;
    for(const layer of this.layers)layer.gain.gain.setTargetAtTime(on?1:0,this.ctx!.currentTime,.008);
  }
  current:Pair=pairs[0];
  pending?:{pair:Pair;at:number};
  song:Song='glam';
  private buffers=new Map<string,AudioBuffer>();
  private ticket=0;
  private controller?:AbortController;
  private breaks:AudioBufferSourceNode[]=[];
  private calls:{at:number;name:string}[]=[];
  private nextAuto=0;
  auto=true;
  setAuto(enabled:boolean){this.auto=enabled;if(!enabled)this.clearBreaks();}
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
    const line=this.calls.find(c=>c.at+span>now);
    if(!line)return '';
    return (line.at>now?'NEXT ':'► ')+line.name;
  }
  cue(c:Cue,when?:number){
    if(!this.running)return;
    this.refresh();
    const ctx=this.ctx!,now=ctx.currentTime;
    const first=when??Math.max(this.pending?.at??0,this.origin+nextPhrase(now-this.origin,barTime(this.song)));
    const p=this.pending&&this.pending.at<=first+.001?this.pending.pair:this.current;
    this.clearBreaks();
    const sequence=c==='trade'?trading(p):[c];
    sequence.forEach((action,i)=>{
      const at=first+i*span;
      this.calls.push({at,name:highlight(p,action)});
      const clips=signature(p,action);
      this.strips.forEach(({bed},index)=>{
        const v=bed.gain,featured=clips.some(clip=>clip.strip===index);
        const reply=c==='trade'&&clips.length===1&&index<2;
        const amount=featured ? .08 : reply ? .28 : index===3 ? .36 : .76;
        v.setValueAtTime(1,at-.012);
        v.linearRampToValueAtTime(amount,at+.012);
        v.setValueAtTime(amount,at+span-.045);
        v.linearRampToValueAtTime(1,at+span-.013);
      });
      for(const clip of clips){
        const src=ctx.createBufferSource(),gain=ctx.createGain();
        src.buffer=this.buffers.get(clip.bank)!;
        gain.gain.value=this.song==='chainsaw'?.35:1;
        src.connect(gain);gain.connect(this.strips[clip.strip].meter);
        src.onended=()=>{src.disconnect();gain.disconnect();};
        src.start(at,clip.slot*span,span);
        this.breaks.push(src);
      }
    });
  }
  tick(){
    if(!this.running)return;
    this.refresh();
    const now=this.ctx!.currentTime;
    if(now+.24<this.nextAuto)return;
    const at=this.nextAuto;
    this.nextAuto+=10;
    if(!this.auto||at<now+.012||this.spotlight||this.pending)return;
    const order:Cue[]=['trade','bass','guitar','duet','kit','lead','trade','duet'];
    const step=Math.round((at-this.origin-5)/10)%8;
    const instinct=step%2===0?cueFor(this.skills,this.current):undefined;
    this.cue(instinct??order[step],at);
  }
  private buses:Bus[]=[];
  private origin=0;
  private position=0;

  private master?:GainNode;
  private limiter?:WaveShaperNode;
  private strips:{node:GainNode;bed:GainNode;meter:AnalyserNode}[]=[];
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
  constructor(private ctx?:AudioContext){
    if(ctx){this.master=ctx.createGain();this.master.gain.value=0;// Preserve the quiet notes, round off peaks when two solos meet.
      const limiter=this.limiter=ctx.createWaveShaper();
      limiter.curve=Float32Array.from({length:8193},(_,i)=>{
        const v=i/4096-1;
        return Math.abs(v)<.75?v:Math.sign(v)*(.75+.23*Math.tanh((Math.abs(v)-.75)/.23));
      });
      this.master.connect(limiter);limiter.connect(ctx.destination);
      this.strips=Array.from({length:4},()=>{
        const node=ctx.createGain(),meter=ctx.createAnalyser();meter.fftSize=1024;
        const bed=ctx.createGain();bed.connect(meter);meter.connect(node);node.connect(this.master!);return {node,meter,bed};
      });
    }
  }
  async ready(song:Song='glam'){
    if(!this.ctx||this.ctx.state==='closed')throw Error('No Web Audio');
    const ticket=++this.ticket;
    this.controller?.abort();
    if(this.song===song&&this.buffers.size===parts.length+2)return;
    this.pause();this.buffers.clear();
    const controller=this.controller=new AbortController();
    const decoder=new OfflineAudioContext(2,1,32000);
    const buffers=new Map<string,AudioBuffer>();
    const queue:string[]=[...parts,'breaks','rivals'];
    const work=async()=>{
      while(queue.length&&ticket===this.ticket){
        const id=queue.shift()!;
        const original=song==='glam'&&!['blitz','lux','breaks','rivals'].includes(id);
        const path=original?'sonoris/glass-crown/'+id+'.flac':'sonoris/tour/'+song+'/'+id+'.ogg';
        const res=await fetch(asset(path),{signal:controller.signal});
        if(!res.ok)throw Error('Missing '+id);
        const b=await decoder.decodeAudioData(await res.arrayBuffer());
        const seconds=id==='breaks'?19*span:id==='rivals'?14*span:duration;
        // Chromium exposes up to one extra Vorbis block. Loops and clips use exact score endpoints.
        if(b.duration<seconds-.001||b.duration>seconds+.034)throw Error('Unaligned '+id);
        buffers.set(id,b);
      }
    };
    try{await Promise.all([work(),work(),work()]);}
    catch(e){controller.abort();throw e;}
    if(ticket!==this.ticket)throw Error('Superseded');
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
    const start=ctx.currentTime+.03;
    this.position=wrap(offset);this.origin=start-this.position;this.current=pair;
    this.nextAuto=this.origin+5+10*Math.ceil((this.position-4.98)/10);
    for(const id of parts){
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=this.buffers.get(id)!;src.loop=true;src.loopEnd=duration;
      gain.gain.value=0;gain.gain.linearRampToValueAtTime(this.amount(id,pair),start+.012);
      src.connect(gain);gain.connect(this.strips[channel(id)].bed);src.start(start,this.position);
      this.buses.push({src,gain,id});
      const extra=overdub(ctx,this.song,id,this.skills,this.buffers);
      if(extra){
        const source=ctx.createBufferSource(),wet=ctx.createGain();
        source.buffer=extra;source.loop=true;wet.gain.value=this.trained?1:0;
        source.connect(wet);wet.connect(gain);source.start(start,this.position%extra.duration);
        this.layers.push({source,gain:wet});
      }
    }
  }
  pause(){
    this.clearBreaks();this.position=this.time;
    this.current=this.selected;this.pending=undefined;
    for(const {src,gain} of this.buses){src.stop();src.disconnect();gain.disconnect();}
    for(const {source,gain} of this.layers){source.stop();source.disconnect();gain.disconnect();}
    this.layers=[];this.buses=[];
  }
  seek(seconds:number){
    if(this.running)this.play(this.selected,seconds);
    else this.position=wrap(seconds);
  }
  private amount(id:Part,p:Pair){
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
  dispose(){this.ticket++;this.controller?.abort();this.pause();this.master?.disconnect();this.limiter?.disconnect();this.buffers.clear();}
}
