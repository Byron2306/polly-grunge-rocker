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
  return !w.club.inside?.62:!w.glam&&!w.punk?.7:w.glam||w.punk?.room===0?.76:.83;
}
export function instruction(w:WorldState,touch:boolean){
  const p=w.polly,f=p.performance,t=readiness(p);
  const light=touch?'LIGHT':'J',heavy=touch?'HEAVY':'K';
  if(!p.hp||w.club.finished||w.passage||w.club.delay)return '';
  if(w.glam?.locked&&Math.abs(w.glam.lane-p.position.y)<36)return 'MOVE UP/DOWN';
  if(w.punk?.death&&w.punk.lane)return w.punk.room===1?'STAY CYAN':'LEAVE RED';
  if(w.glam?.guard)return 'WAIT • GUARD';
  if(f?.counter)return light+' COUNTER';
  if(f?.dodge)return 'DODGING';
  if(p.hitstunMs>0)return 'STUNNED';
  let nearest=Infinity,dx=0,dy=0;
  for(const e of w.enemies){
    if(e.hp<=0)continue;
    if(e.state==='THREATEN'&&e.id!==w.jax.target&&threatZones(e,!w.punk).some(z=>
      Math.abs(p.position.x-z.x)<=z.w&&Math.abs(p.position.y-z.y)<=z.h)){
      if((windup(e)-e.archetypeTimerMs)/pressureScale(w)>390)return 'STEP ASIDE';
      return f?.ready||p.hitstopMs||p.attack&&p.attack.phase!=='RECOVERY'?'DANGER':touch?'DODGE':'SPACE DODGE';
    }
    const x=e.position.x-p.position.x,y=e.position.y-p.position.y;
    const dist=Math.abs(x)+Math.abs(y)*1.5;
    if(dist<nearest){nearest=dist;dx=x;dy=y;}
  }
  if(p.attack?.finisher||p.buffered||p.queuedLight)return 'QUEUED '+(p.attack?.finisher==='K'||p.buffered==='K'?heavy:light);
  if(!Number.isFinite(nearest))return '';
  if(t.left&&!t.canQueue)return 'WAIT';
  if(w.punk?.death?.link&&Math.abs(dx)<=65&&Math.abs(dy)<=28)return w.punk.death.link===1?heavy+' REPLY':light+' REPLY';
  if(f&&f.lights>=2&&Math.abs(dx)<=74&&Math.abs(dy)<=24)return heavy+' SMASH';
  if(f?.lights===1&&Math.abs(dx)<=74&&Math.abs(dy)<=24)return light+' AGAIN';
  if(t.canQueue)return 'QUEUE '+light;
  if(Math.abs(dy)>24)return dy<0?'MOVE UP':'MOVE DOWN';
  if(Math.abs(dx)>62||dx*p.facing< -8)return dx<0?'MOVE LEFT':'MOVE RIGHT';
  return light+' HIT';
}
