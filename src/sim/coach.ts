import {windup} from './enemies.js';
import type {WorldState} from './world.js';
import {threatZones} from './headliners.js';
import {readiness} from './duo.js';

export type Pace='guided'|'practice'|'classic';
export const modes:Pace[]=['guided','practice','classic'];
export const paceName={guided:'GUIDED',practice:'PRACTICE 80%',classic:'CLASSIC'};

// One shared pulse per quarter at 96, every second quarter at 192.
// The cue scores the press, not a later contact frame or a queued animation.
export function pulseWindow(ms:number){
  const phase=((ms%625)+625)%625;
  const delta=phase>312.5?phase-625:phase;
  return {on:Math.abs(delta)<=140,delta,progress:phase/625};
}
export function pressureScale(w:WorldState){
  if(!w.club.inside){
    if(w.polly.streetWave===1)return .46;
    if(w.polly.streetWave===2)return .55;
    return .62;
  }
  if(!w.glam&&!w.punk)return (w.club.round===1&&!w.club.encore) ? .66 : .7;
  return (w.glam||w.punk?.room===0) ? .76 : .83;
}
export function instruction(w:WorldState,touch:boolean){
  const p=w.polly,f=p.performance,t=readiness(p);
  const light=touch?'LIGHT':'J',heavy=touch?'HEAVY':'K';
  if(!p.hp||w.club.finished||w.passage||w.club.delay)return '';
  if(w.glam?.locked&&Math.abs(w.glam.lane-p.position.y)<36)return 'MOVE UP/DOWN';
  if(w.punk?.death&&w.punk.lane)return w.punk.room===1?'STAY CYAN':'LEAVE RED';
  if(w.glam?.guard||w.glam?.room===1&&w.glam.phase>=900&&w.glam.phase<1190&&w.enemies[0]?.hp>0)return 'WAIT • GUARD';
  const a=w.punk,m=a?.capital;
  if(m&&a?.room===2&&m.shot<3)return m.hold?'HOLD FRAME':'FIND FRAME';
  if(a?.prog&&a.room===2&&a.prog.signal<3)return 'FIND RELAY';
  const phrase=Math.floor((m?.clock??0)/2500);
  if(m&&a?.room===3&&m.clock%2500>=1680&&m.cut!==phrase)
    return ((phrase%7)%2?heavy:light)+' REPLY';
  if(a?.prog?.lock&&a.prog.clock%2500>=2060)return heavy+' REPLY';
  if(f?.counter)return p.buffered?'QUEUED '+(p.buffered==='K'?heavy:light):light+' COUNTER';
  if(f?.dodge)return 'DODGING';
  if(p.hitstunMs>0)return 'STUNNED';
  let nearest=Infinity,dx=0,dy=0,impact=Infinity;
  for(const e of w.enemies){
    if(e.hp<=0)continue;
    if(e.state==='THREATEN'&&e.id!==w.jax.target&&threatZones(e,!w.punk).some(z=>
      Math.abs(p.position.x-z.x)<=z.w&&Math.abs(p.position.y-z.y)<=z.h)){
      impact=Math.min(impact,(windup(e)-e.archetypeTimerMs)/pressureScale(w));
    }
    const x=e.position.x-p.position.x,y=e.position.y-p.position.y;
    const dist=Math.abs(x)+Math.abs(y)*1.5;
    if(dist<nearest){nearest=dist;dx=x;dy=y;}
  }
  if(impact!==Infinity){
    if(impact>390)return 'STEP ASIDE';
    return f?.ready||p.hitstopMs||p.attack&&p.attack.phase!=='RECOVERY'?'DANGER':touch?'DODGE':'SPACE DODGE';
  }
  if(p.attack?.finisher||p.buffered||p.queuedLight)return 'QUEUED '+(p.attack?.finisher==='K'||p.buffered==='K'?heavy:light);
  if(!Number.isFinite(nearest))return '';
  if(t.left&&!t.canQueue)return 'WAIT';
  if(w.punk?.death?.link&&Math.abs(dx)<=65&&Math.abs(dy)<=28)return w.punk.death.link===1?heavy+' REPLY':light+' REPLY';
  if(f&&f.lights>=2&&Math.abs(dx)<=74&&Math.abs(dy)<=24)return heavy+' SMASH';
  if(f?.lights===1&&Math.abs(dx)<=66&&Math.abs(dy)<=24)return light+' AGAIN';
  if(t.canQueue&&Math.abs(dx)<=62&&Math.abs(dy)<=24)return 'QUEUE '+light;
  if(Math.abs(dy)>24)return dy<0?'MOVE UP':'MOVE DOWN';
  if(Math.abs(dx)>62||dx*p.facing< -8)return dx<0?'MOVE LEFT':'MOVE RIGHT';
  return light+' HIT';
}
