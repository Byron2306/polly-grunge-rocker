import {preparePunk} from './punk.js';
import type {WorldState} from './world.js';
import {enterClub,follow,follower} from './club.js';
import {prepare} from './glam.js';

export type Destination='masters'|'channel'|'dawn'|'relay'|'orrery'|'podium'|'lake'|'bothy'|'eclipse'|'vault'|'chapel'|'organ'|'redline'|'mill'|'freight'|'pit'|'club'|'mirrors'|'vice'|'park'|'warehouse';
export interface Passage {
  to:Destination; elapsed:number; x:number; y:number; exit:number; crossed:boolean;
}
export const closeMs=470, holdMs=1050, openMs=540, entranceMs=1080;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export function curtain(p:Passage){
  const t=p.elapsed-p.exit;
  return clamp(Math.min(1+t/closeMs,1-(t-holdMs)/openMs));
}
export function startPassage(w:WorldState,to:Destination){
  if(w.passage||w.polly.hp<=0)return;
  const p=w.polly,{x,y}=p.position;
  const distance=(to==='club'?2620:985)-x;
  w.passage={to,elapsed:0,x,y,exit:350+Math.min(2350,Math.max(620,distance*3.6)),crossed:false};
  p.performance=undefined;p.attack=null;p.buffered=undefined;p.queuedLight=false;
  p.hitstopMs=p.hitstunMs=p.comboIndex=0;p.state='IDLE';
  p.velocity={x:0,y:0};
  w.club.attacks.jax.shot=w.club.attacks.bass.shot=null;
  w.club.stage.answer=w.club.stage.burst=w.club.stage.weakUntil=0;
  w.flash=undefined;
}
export function walk(w:WorldState,dt:number){
  const a=w.passage!;
  a.elapsed+=dt;
  const t=a.elapsed-a.exit;
  if(t>=0&&!a.crossed){
    a.crossed=true;
    if(a.to==='club')enterClub(w);
    else if(w.punk){w.punk.room++;preparePunk(w);}
    else {w.glam!.room++;prepare(w);w.club.delay=2600;}
    w.club.drummer=follower(-124,390);
    w.club.bassist=follower(-214,470);
    w.polly.position={x:-44,y:420};
  }
  const p=w.polly;
  const u=clamp((a.elapsed-350)/(a.exit-350));
  const v=clamp((t-holdMs-130)/entranceMs);
  const targetX=a.crossed?-44+264*v:a.x+((a.to==='club'?2620:985)-a.x)*u;
  p.velocity.x=(targetX-p.position.x)*1000/dt;
  if(p.velocity.x>0)p.facing=1;
  p.position.x=targetX;
  p.position.y=a.crossed?420:a.y+(420-a.y)*u;
  if(!a.crossed||v>0){
    follow(w.club.drummer,w,0,dt);
    if(w.club.bass)follow(w.club.bassist,w,1,dt);
  }
  if(v===1){p.velocity.x=0;w.passage=undefined;}
}
