import type {Actor,AttackRuntime} from './types.js';
import type {WorldState} from './world.js';
import {fighters,zones} from './foes.js';

export const BREAK=8, OPEN_MS=1350;
export function headliner(e:Actor){
  return e.foe?fighters[e.foe.id].name:e.vice?'Velvet Vice':e.axel?'Axel Chains':e.vale?'Vale':e.ylva?'Ylva':'Bouncer';
}
export function act(e:Actor){
  return e.foe?.id==='voss'?(e.hp>44?1:e.hp>22?2:3):e.hp>e.maxHp/2?1:2;
}
export function moveName(e:Actor){
  const f=e.foe;
  if(f?.id==='voss')return ['Dead air','Crossfade','Feedback'][act(e)-1];
  if(f?.id==='ratchet')return f.cycle%2?'Rupture':'Piston';
  if(f?.id==='maestro')return f.cycle%2?'Hollow chord':'Cut time';
  if(f)return fighters[f.id].move;
  if(e.vice)return 'Spotlight';
  const rage=act(e)>1;
  if(e.axel)return rage?'Overdrive':'Burnout';
  if(e.vale)return rage?'Grave bells':'Bone rush';
  if(e.ylva)return rage?'Whiteout':'Ice lance';
  if(e.boss)return rage?'Pit slam':'Door check';
  return e.kind==='GLAM'?'Backhand':e.kind==='PUNK'?'Rush':'Thrust';
}

// Simple strikes lock their facing on commitment. For moving strikes the
// windup covers the entire path, then contact follows the moving body.
export function threatZones(e:Actor,street:boolean){
  if(e.foe)return zones(e);
  if(e.vice)return []; // Glam's cyan lane is driven by its song clock.
  const {x,y}=e.position,d=e.facing,rage=e.boss&&act(e)>1;
  const box=(x:number,y:number,w:number,h:number)=>({x,y,w,h,beat:0});
  const front=(reach:number,h:number)=>box(x+d*(reach-12)/2,y,(reach+12)/2,h);
  if(e.ylva){
    const lance=front(112,21);
    return rage?[lance,box(x+d*98,y,24,63)]:[lance];
  }
  if(e.kind==='PUNK'){
    const travel=e.state==='THREATEN'?260*(e.chargeMs??475)/1000:0;
    if(e.vale&&rage)return [-1,1].map(s=>box(x+d*(26+travel/2),y+32*s,40+travel/2,21));
    return [front((street?36:70)+travel,e.axel&&rage?39:28)];
  }
  if(e.boss)return [rage?box(x,y,92,35):front(84,28)];
  return [front(e.kind==='PROG'?88:70,28)];
}
export function pressure(w:WorldState,e:Actor,a:AttackRuntime,prior:Actor['state']){
  if(!e.boss||!e.hp)return;
  if((e.openUntil??0)>w.elapsedMs)return;
  const weight=a.special==='counter'?5:a.special==='breakdown'?4:a.special==='sweep'?3:a.definition.id==='HEAVY'?2:1;
  e.pressure=(e.pressure??0)+weight+Number(prior==='RECOVER'||prior==='THREATEN');
  if(e.pressure<BREAK)return;
  e.pressure=0;e.openUntil=w.elapsedMs+OPEN_MS;
  e.state='HURT';e.velocity.x=0;e.archetypeTimerMs=0;
  w.tokens.release(e.id);e.tokenOwned=false;
  if(e.vice&&w.glam)w.glam.locked=false;
}
