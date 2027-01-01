import {plant,perspective,reduced} from './contact.js';
import type {WorldState} from '../sim/world.js';
import {WINDUP,CONTACT} from '../sim/band.js';
import {windup} from '../sim/enemies.js';
import type {Actor} from '../sim/types.js';

import {cast,cheerFrame,drawing,performFrame,reactionFrame,stroke,type Pulse} from './living.js';
export {cast} from './living.js';
const cycles:Record<string,number>={jax:2,rook:2,blitz:1.5,dex:4,vix:2,sable:2,iris:4,lux:3,finn:4};
export const inks:Record<string,number>={jax:0x55ffce,rook:0xff583b,blitz:0xc3ff3c,dex:0xffb337,
  vix:0xd897ff,sable:0xa38aff,iris:0x2de8ff,lux:0xff59aa,finn:0xffdf82};
// Keep each instrument release locked to the simulation
// event even when frame rate changes or hitstop freezes the clock.
export function accentFrame(id:string,age:number){
  const release=id==='finn'||id==='rook'||id==='polly'?5:4;
  const frame=age<0?Math.floor(release*(1+age/150)):release+Math.floor(age*(8-release)/410);
  return 8*cast.indexOf(id)+Math.min(7,Math.max(0,frame));
}
export function choreography(id:string,beat:number,age:number,win:boolean){
  const active=!win&&age>=-150&&age<410;
  const phase=win?(beat/2)%1:active?(age+150)/560:(beat/cycles[id])%1;
  const frame=win?cheerFrame(id,beat):performFrame(id,beat);
  const u=active?Math.sin(phase*Math.PI):0;
  const pulse=Math.sin(phase*2*Math.PI);
  const swing=win?1.4:active?1:.25;
  let x=0,y=0,angle=0;
  switch(id){
    case 'jax': y=-Math.abs(pulse)*9*swing;angle=7*pulse*swing;break;
    case 'rook': x=15*u;angle=-6*u;y=3*u;break;
    case 'blitz': x=9*Math.sin(phase*4*Math.PI)*swing;angle=13*pulse*swing;break;
    case 'dex': x=11*pulse*swing;angle=-7*pulse*swing;break;
    case 'vix': angle=10*swing*Math.sin(phase*4*Math.PI);x=6*u;break;
    case 'sable': angle=-9*u;x=-6*u;break;
    case 'iris': x=([0,8,-7][phase<7/16?0:phase<14/16?1:2])*swing;angle=x*.65;break;
    case 'lux': y=win?-27*Math.abs(pulse):-36*u*u;angle=14*pulse*swing;break;
    case 'finn': angle=-12*u;x=-8*u;y=-4*u;break;
  }
  if(active&&!win)return {sheet:'fullmotion',frame:accentFrame(id,age),x,y,angle,active};
  return {sheet:'living',frame,x,y,angle,active};
}
export function warning(e:Actor){
  return Math.max(0,Math.min(1,e.archetypeTimerMs/windup(e)));
}
export function memberAge(w:WorldState,id:string){
  const f=w.polly.performance;
  const q=f?.parts.find(p=>p.id===id);
  if(f&&q)return w.elapsedMs-f.started-q.at;
  const st=w.club.stage;
  if(id==='finn')return st.shout?w.elapsedMs-st.shout:Infinity;
  if(id===w.lineup.rhythm)return st.burst?w.elapsedMs-st.burst+(id==='sable'?380:500):Infinity;
  const shot=w.club.attacks[id==='dex'?'bass':'jax'].shot;
  if(shot?.beat&&shot.beat>1)return w.elapsedMs-shot.start-CONTACT;
  return shot?w.elapsedMs-shot.start-WINDUP:Infinity;
}
export function animateMember(w:WorldState,id:string,sprite:any,music:Pulse,reaction:number,offset:number,steps?:number){
  const {beat,featured}=music,win=w.club.finished;
  const score=choreography(id,beat,memberAge(w,id),win);
  const solo=featured.includes(id);
  if(!win&&!score.active){
    if(reaction>=0&&reaction<420){
      score.frame=reactionFrame(id,reaction);
      score.angle=score.x=score.y=0;
    }else if(steps!==undefined){
      score.frame=drawing(id,'step',Math.floor(steps/20)%4);
      score.angle=score.x=score.y=0;
    }else{
      score.frame=stroke(id,music);
      if(solo){score.angle*=2;score.x*=2;}
    }
  }
  const floor=steps!==undefined||id==='dex'||id===w.lineup.drums.id;
  const calm=reduced(),base=sprite.y;
  const scale=floor?.73*perspective(base):.78;
  const accent=solo?.028:.013;
  const recoil=calm?0:Math.cos(beat*Math.PI*2+cast.indexOf(id)*.42)*accent;
  const stride=steps===undefined?0:Math.abs(Math.sin(steps*Math.PI/20))*.026;
  sprite.setTexture(score.sheet,score.frame).setScale(scale*(1-recoil*.45),scale*(1+recoil-stride-score.y*.001));
  if(score.active){
    const answer=w.polly.performance?.parts.find(part=>part.id===id);
    if(answer)sprite.setFlipX(answer.x<sprite.x+offset);
  }
  const dir=sprite.flipX?-1:1;
  sprite.setAngle(dir*(calm?0:score.angle+recoil*58));
  sprite.x+=Math.round(dir*score.x);plant(sprite,base+(id==='lux'&&score.active&&!calm?score.y:0));
}
export function answerFX(w:WorldState,g:any,offset:number,stage:any[],drums:any,bass:any){
  const f=w.polly.performance;
  if(!f)return;
  if(f.dodge){
    const x=w.polly.position.x-offset,y=w.polly.position.y;
    for(let i=0;i<6;i++){
      const d=22+9*i;
      g.lineStyle(3-i*.35,0x58fce9,.75-i*.09);
      g.lineBetween(x-f.dx*8+i*3,y-22-i*9,x-f.dx*d+i*3,y-22-i*9-f.dy*d);
    }
  }
  for(const q of f.parts){
    const age=w.elapsedMs-f.started-q.at;
    if(q.missed||age< -150||age>330)continue;
    const origin=q.id==='dex'?bass:q.id==='finn'?stage[1].sprite:q.id===w.lineup.rhythm?stage[0].sprite:drums;
    const color=inks[q.id],x=q.x-offset,y=q.y-66;
    if(age<0){
      const t=1+age/150;
      const arc=q.id==='lux'?106:q.id==='dex'?8:q.id==='rook'?24:53;
      const point=(a:number)=>{
        const bend=q.id==='sable'?17*Math.sin(8*Math.PI*a):q.id==='blitz'?14*Math.sin(6*Math.PI*a):
          q.id==='iris'?26*Math.sin(4*Math.PI*a):0;
        return [origin.x+(x-origin.x)*a,origin.y-62+(y-origin.y+62)*a-arc*Math.sin(Math.PI*a)+bend];
      };
      for(let i=0;i<9;i++){
        const [px,py]=point(Math.max(0,t-i*.052)),[tx,ty]=point(Math.max(0,t-(i+1)*.052));
        g.lineStyle(6-i*.6,color,.95-i*.09);g.lineBetween(px,py,tx,ty);
      }
    }else{
      const u=age/330,r=13+58*(1-(1-u)**3);
      g.lineStyle(4*(1-u),color,1-u);
      if(q.id==='dex'||q.id==='finn')g.strokeEllipse(x,y,2*r,r*1.5);
      else if(q.id==='lux'||q.id==='iris'){
        const points=q.id==='lux'?5:7;
        const star=(i:number)=>[x+r*Math.sin(i*Math.PI*4/points),y-r*Math.cos(i*Math.PI*4/points)];
        for(let i=0;i<points;i++){
          const [a,b]=star(i),[c,d]=star(i+1);
          g.lineBetween(a,b,c,d);
        }
      }else for(let i=0;i<6;i++){
        const a=i*Math.PI/3+u*(q.id==='sable'?-1:1);
        g.lineBetween(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,x+Math.cos(a)*r,y+Math.sin(a)*r);
      }
    }
  }
}
