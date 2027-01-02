import {playHit,type Samples} from './session.js';
import {barTime,type Song} from './chemistry.js';
import {cueFor,type Learning} from '../sim/learning.js';
import {genres,strongest,type Genre} from '../sim/mastery.js';
import type {WorldState} from '../sim/world.js';
import type {Pair} from './live.js';

export type Reaction='blast'|'swell'|'seven'|'rush'|'victory'|'answer'|'anticipate';
export const names={blast:'ROOK • BLAST',swell:'SABLE • RISE',seven:'IRIS • 7+7+2',rush:'JAX • PUSH',victory:'LUX • WIN',answer:'RIVAL REPLY',anticipate:'PICKUP → DUET'};
export function grid(origin:number,now:number,song:Song,divisions=8){
  const step=barTime(song)/divisions;
  return origin+Math.ceil((now+.035-origin)/step)*step;
}
export function decide(w:WorldState,p:Pair,l:Learning):Reaction|undefined{
  const player=w.polly;
  if(player.hp<=0)return;
  if(w.club.finished||w.passage)return p.guitar==='lux'?'victory':undefined;
  if(w.club.delay)return;
  const enemies=w.enemies.filter(e=>e.hp>0);
  if(!enemies.length)return;
  const warning=w.glam?.locked||w.punk?.lane||enemies.some(e=>e.boss&&
    (e.state==='THREATEN'||(e.state==='APPROACH'&&Math.abs(e.position.x-player.position.x)<160)));
  if(p.guitar==='sable'&&warning)return 'swell';
  if(p.kit==='jax'&&player.hp<=player.maxHp*.35)return 'rush';
  if(p.kit==='rook'&&enemies.filter(e=>Math.hypot(player.position.x-e.position.x,player.position.y-e.position.y)<=275).length>=2)return 'blast';
  const shared=cueFor(l,p);
  if(shared==='trade'&&w.club.stage.duelUntil>w.elapsedMs)return 'answer';
  if(p.guitar==='iris'&&(w.club.stage.weakUntil>w.elapsedMs||w.club.stage.bonus>w.elapsedMs))return 'seven';
  if((shared==='duet'||[p.kit,p.guitar].some(id=>strongest(l,id).level>=3))&&
    (w.club.stage.lights===1||w.club.stage.answer>w.elapsedMs))return 'anticipate';
  return;
}
export type Variation={id:string;genre:Genre;level:number};
export function variations(l:Learning,p:Pair):Variation[]{
  return [p.kit,p.guitar,'dex','polly','finn'].map(id=>({id,...strongest(l,id)})).filter(x=>x.level);
}
const accents=[[0,3,6,10,12],[0,1,4,5,8,9,12,13],[0,2,3,5,7,8,11,14],[0,7,14],[0,2,3,6,7,8,10,11,14,15],[0,4,6,10,12],[0,3,8,11,12]];
// Render only the next 2.5 seconds. Use the current harmony for every pitched answer.
export function phraseBuffer(ctx:BaseAudioContext,song:Song,at:number,source:AudioBuffer,part:number,mode:Reaction|Variation,bank?:Samples){
  const rate=32000,n=rate*2.5,buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0);
  // Read only the answer and its octave tail. Accessing the whole playing
  // channel can force the browser to duplicate an 80-second stem.
  const input=new Float32Array(part===0?0:n+Math.ceil(n/16));
  for(let offset=0;offset<input.length;){
    const first=(Math.round(at*rate)+offset)%source.length;
    const count=Math.min(input.length-offset,source.length-first);
    source.copyFromChannel(input.subarray(offset,offset+count),0,first);
    offset+=count;
  }
  const variation=typeof mode==='object'?mode:undefined;
  const steps=mode==='blast'?32:mode==='rush'?24:song==='chainsaw'||song==='noise'||song==='seven'||song==='pines'||song==='marrow'||song==='rust'||song==='punk'?32:16;
  let seed=4917;
  for(let i=0;i<steps;i++){
    const slot=i%16,pos=Math.round(i*n/steps);
    const level=variation?.level??5;
    const base=variation?accents[genres.indexOf(variation.genre)]:[0,7,14];
    const play=base.includes(slot)||(level>=2&&slot===9)||(level>=3&&slot===15)||
      (level>=4&&base.includes(slot-1))||(level===5&&slot%2===0);
    if(variation&&!play)continue;
    if(mode==='rush'&&i<12&&i%2)continue;
    if(part===0){
      const snare=mode==='blast'?i%2===1:i%6===3;
      if(bank){
        const velocity=i%8===0?1:i%4===0?.93:i%2?.77:.86;
        const rate=1+.012*Math.sin(i*4.13);
        playHit(out,pos,bank[snare?13+(i>>1)%2:10+i%3],(.47+.046*level)*velocity,rate);
        if(!snare)playHit(out,pos,bank[5],.16*velocity,rate);
        continue;
      }
      for(let j=0;j<Math.min(4000,n-pos);j++){
        const t=j/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        const drum=snare?(.6*noise+.4*Math.sin(1290*t))*Math.exp(-31*t):
          Math.sin(6.283*(56*t+1.85*(1-Math.exp(-72*t))))*Math.exp(-25*t)+noise*.34*Math.exp(-420*t);
        out[pos+j]+=drum*(.26+.021*level)*Math.min(1,(4000-j)/300);
      }
    }else{
      const len=Math.round(n/steps);
      for(let j=0;j<len&&pos+j<n;j++){
        const t=j/len;
        const gate=mode==='swell'?(.2+.8*Math.min(1,(pos+j)/18000))*(.72+.28*Math.sin(t*6.283)):
          mode==='seven'?(base.includes(slot)?1.4:.08):(.96-.65*t);
        const shift=variation&&level>=4&&slot%3===0?2:1;
        const k=pos+j*shift;
        out[pos+j]=input[k]*gate*Math.min(1,j/96,(len-j)/150)*(.8+.13*level);
      }
    }
  }
  return buffer;
}
