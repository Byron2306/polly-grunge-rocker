import {playHit,type Samples} from './session.js';
import {code,lessons,type Learning} from '../sim/learning.js';
import {barTime,type Song} from './chemistry.js';
import type {Part} from './live.js';

export function influences(l:Learning,id:string){
  return lessons.flatMap(([student,teacher,name,title],i)=>student===id&&l.skills[code(i)]?
    [{teacher,name,title,mastery:l.skills[code(i)]}]:[]);
}
// Drum fills repeat on a four-bar clock. Guitar answers borrow only the
// matching song's rhythm part so the harmony follows every chord change.
export function overdub(ctx:BaseAudioContext,song:Song,part:Part,l:Learning,buffers:Map<string,AudioBuffer>,bank?:Samples){
  const id=part==='drums'?'jax':part==='guitars'?'vix':part;
  const learned=influences(l,id);
  if(!learned.length)return;
  const kit=['jax','rook','blitz'].includes(id);
  const hz=32000,bar=barTime(song),scale=song==='chainsaw'?.38:1;
  const track=ctx.createBuffer(1,hz*(kit?bar*4:80),hz);
  const out=track.getChannelData(0);
  const source=new Float32Array(kit?0:bar*hz);
  let seed=1507;
  function drum(at:number,kind:string,level:number){
    if(bank){
      playHit(out,at,bank[kind==='kick'?10+at%3:kind==='hat'?6:13+(at>>4)%2],level*1.32);
      if(kind==='kick')playHit(out,at,bank[5],level*.6);
      return;
    }
    for(let j=0;j<5120&&at+j<out.length;j++){
      const t=j/hz;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      const hit=kind==='kick'?Math.sin(6.283*(57*t+1.74*(1-Math.exp(-75*t))))*Math.exp(-23*t)+noise*.45*Math.exp(-420*t):
        kind==='hat'?(noise*.42+Math.sin(t*42000)*.18)*Math.exp(-31*t):
        (noise+.54*Math.sin(t*1210))*Math.exp(-23*t);
      out[at+j]+=hit*level*Math.min(1,(5120-j)/360);
    }
  }
  for(let b=0;b<out.length/(hz*bar);b++){
    const {teacher,mastery}=learned[b%learned.length];
    const amount=scale*(.82+.003*mastery);
    if(!kit){
      buffers.get(teacher==='vix'?'guitars':teacher)!.copyFromChannel(source,0,b*bar*hz);
      const start=b*bar*hz;
      for(let j=0;j<bar*hz;j++){
        const slot=j*16/(bar*hz),step=Math.floor(slot);
        const accent=teacher==='iris'?[0,1,7,8,14,15].includes(step):
          teacher==='sable'?slot%1<.85:teacher==='lux'?step<14:step%4<2;
        const edge=teacher==='sable'?Math.min(1,(slot%1)*16,(.85-slot%1)*15):1;
        const fade=Math.min(1,j/256,(bar*hz-j)/256);
        out[start+j]=source[j]*amount*fade*(accent?edge*.93:.09);
      }
      continue;
    }
    const slots=bar===2.5?32:16;
    for(let i=0;i<slots;i++){
      const at=Math.round((b+i/slots)*bar*hz);
      const x=i%16;
      if(teacher==='rook'){
        // Leave air on beat one, answer the snare, extend the run with practice.
        if(x>=10||x===3||x===5||x===6||(mastery>=40&&x===7)||(mastery>=80&&x===9))
          drum(at,'kick',amount*(x%2?.32:.42));
      }else if(teacher==='blitz'){
        if([0,2,3].includes(i%4))drum(at,'kick',amount*(i%4?.28:.42));
        if(!x&&id==='rook')drum(at,'hat',.36*amount);
      }else if(teacher==='iris'&&[0,7,14].includes(x)){
        drum(at,'kick',.43*amount);drum(at,'snare',.31*amount);
      }else if(teacher==='jax'&&i%8===4){
        drum(at,'snare',.4*amount);drum(at,'hat',.51*amount);
      }else if(teacher==='lux'&&i%8===0){
        drum(at,'hat',.6*amount);drum(at+550,'snare',.4*amount);
      }
    }
  }
  return track;
}
