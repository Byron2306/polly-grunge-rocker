import {asset} from '../platform/asset.js';

export const parts=['drums','rook','guitars','sable','iris','lead','bass'] as const;
export type Part=typeof parts[number];
export type Pair={kit:string;guitar:string};
export const pairs:Pair[]=['jax','rook'].flatMap(kit=>['vix','sable','iris'].map(guitar=>({kit,guitar})));
export const nameOf=(p:Pair)=>(p.kit+' + '+p.guitar).toUpperCase();
export const same=(a:Pair,b:Pair)=>a.kit===b.kit&&a.guitar===b.guitar;
export const phrase=10, duration=80;
export function level(id:Part,p:Pair){
  return Number(id==='lead'||id==='bass'||id===(p.kit==='rook'?'rook':'drums')||id===(p.guitar==='vix'?'guitars':p.guitar));
}
export function nextPhrase(position:number){
  return (Math.floor((position+.05)/phrase)+1)*phrase;
}
const wrap=(n:number)=>((n%duration)+duration)%duration;
export function channel(id:Part){
  return id==='lead'?3:id==='bass'?2:id==='drums'||id==='rook'?0:1;
}
type Bus={src:AudioBufferSourceNode;gain:GainNode;id:Part};

// All tracks loop from the same sample. Switching a seat only automates its gains.
export class Live {
  current:Pair=pairs[0];
  pending?:{pair:Pair;at:number};
  private buffers=new Map<Part,AudioBuffer>();
  private buses:Bus[]=[];
  private origin=0;
  private position=0;
  private loading?:Promise<void>;
  private master?:GainNode;
  private strips:{node:GainNode;meter:AnalyserNode}[]=[];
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
    if(ctx){this.master=ctx.createGain();this.master.gain.value=0;this.master.connect(ctx.destination);
      this.strips=Array.from({length:4},()=>{
        const node=ctx.createGain(),meter=ctx.createAnalyser();meter.fftSize=1024;
        meter.connect(node);node.connect(this.master!);return {node,meter};
      });
    }
  }
  async ready(){
    if(!this.ctx||this.ctx.state==='closed')throw Error('No Web Audio');
    if(this.buffers.size===parts.length)return;
    if(!this.loading)this.loading=this.decode().finally(()=>{this.loading=undefined;});
    return this.loading;
  }
  private async decode(){
    const decoder=new OfflineAudioContext(2,1,32000);
    const buffers=new Map<Part,AudioBuffer>();
    const queue=parts.slice();
    const work=async()=>{
      while(queue.length){
        const id=queue.shift()!;
        const res=await fetch(asset('sonoris/glass-crown/'+id+'.flac'));
        if(!res.ok)throw Error('Missing '+id);
        const b=await decoder.decodeAudioData(await res.arrayBuffer());
        if(b.length!==32000*duration||b.sampleRate!==32000)throw Error('Unaligned '+id);
        buffers.set(id,b);
      }
    };
    await Promise.all([work(),work(),work()]);
    this.buffers=buffers;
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
    if(this.master)this.master.gain.setTargetAtTime(v*1.12,this.ctx!.currentTime,.012);
  }
  play(pair=this.selected,offset=this.position){
    this.pause();
    const ctx=this.ctx!;
    const start=ctx.currentTime+.03;
    this.position=wrap(offset);this.origin=start-this.position;this.current=pair;
    for(const id of parts){
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=this.buffers.get(id)!;src.loop=true;src.loopEnd=duration;
      gain.gain.value=0;gain.gain.linearRampToValueAtTime(level(id,pair),start+.012);
      src.connect(gain);gain.connect(this.strips[channel(id)].meter);src.start(start,this.position);
      this.buses.push({src,gain,id});
    }
  }
  pause(){
    this.position=this.time;
    this.current=this.selected;this.pending=undefined;
    for(const {src,gain} of this.buses){src.stop();src.disconnect();gain.disconnect();}
    this.buses=[];
  }
  seek(seconds:number){
    if(this.running)this.play(this.selected,seconds);
    else this.position=wrap(seconds);
  }
  queue(pair:Pair){
    this.refresh();
    if(!this.running){this.current=pair;return;}
    const now=this.ctx!.currentTime;
    // A switch already inside its fade must finish before we queue another.
    if(this.pending&&this.pending.at-now<=.05)this.current=this.pending.pair;
    const at=this.origin+nextPhrase(now-this.origin);
    for(const {id,gain} of this.buses){
      const v=gain.gain;
      v.cancelScheduledValues(now+.069);
      if(level(id,pair)===level(id,this.current))continue;
      v.setValueAtTime(level(id,this.current),at-.018);
      v.linearRampToValueAtTime(level(id,pair),at+.018);
    }
    this.pending=same(this.current,pair)?undefined:{pair,at};
  }
  dispose(){this.pause();this.master?.disconnect();this.buffers.clear();}
}
