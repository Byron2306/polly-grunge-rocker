import {cast} from './foes.js';
import {evade,resetChain} from './breakdown.js';
import {startPassage} from './passage.js';
import {enterClub,follower} from './club.js';
import {createEnemy} from './enemies.js';
import type {WorldState} from './world.js';
import type {Save} from './profile.js';
import {loadout} from './roster.js';

export const venues=['MARQUEE ROW','DRESSING ROOM','THE STAR PIT'];
export const stars=['FLASH','MIRROR','VELVET VICE'];
export const lines=[
  'PROMOTER   /   Survive Vice’s set and you open tomorrow. Pink is a fake.',
  'JAX   /   The Leopard Bruiser counters your swing. Wait for the gold to fade.',
  'VICE   /   You want my crowd? Come take it. Dodge the cyan stripe.'
];
export function beginGlam(w:WorldState,s:Save,room=0){
  enterClub(w);
  w.owned=s.roster.slice(1);w.lineup=loadout([s.seats.drums],s.seats.rhythm);
  w.workshop=s.workshop;w.jax.enabled=true;
  w.club.bass=true;w.club.bassist=follower(65,475);w.club.round=4;
  w.glam={room,lane:420,left:0,locked:false,guard:false,flash:0,phase:0,clock:0,warning:0,hits:0};
  prepare(w);
}
export interface Glam {practice?:boolean;room:number;lane:number;left:number;locked:boolean;guard:boolean;flash:number;phase:number;clock:number;warning:number;hits:number}
export function prepare(w:WorldState){
  const a=w.glam!;
  w.club.delay=3800;w.enemies=[];w.tokens.clear();w.jax.target='';
  w.club.attacks.jax.shot=w.club.attacks.bass.shot=null;
  w.polly.position={x:220,y:420};w.polly.attack=null;w.polly.facing=1;
  w.polly.hp=w.polly.maxHp;w.polly.state='IDLE';w.polly.buffered=undefined;
  w.polly.queuedLight=false;
  w.club.stage.answer=w.club.stage.call=w.club.stage.strum=w.club.stage.pulses=0;
  w.club.stage.finishBy=w.club.stage.duelUntil=w.club.stage.duelReady=w.club.stage.lights=0;
  a.locked=a.guard=false;a.flash=a.left=0;a.hits=0;
}
function hurt(w:WorldState,amount:number){
  const p=w.polly;
  if(p.invulnerableMs>0||p.hp<=0){if(w.enemies[0])evade(w,w.enemies[0]);return;}
  resetChain(p);
  p.hp=Math.max(0,p.hp-amount);p.invulnerableMs=p.guided?820:520;p.hitstunMs=180;
  p.state=p.hp?'HURT':'KO';p.attack=null;
}
export function counter(w:WorldState){
  const a=w.glam!;
  a.guard=false;a.flash=w.elapsedMs+480;
  hurt(w,w.polly.guided?.85:1.6);
}
export function glamStep(w:WorldState,dt:number){
  const a=w.glam!,c=w.club,p=w.polly;
  if(c.finished||p.hp<=0)return;
  a.clock=w.songMs??a.clock+dt;
  if(w.passage)return;
  const phase=a.clock%2500;
  a.phase=phase;
  if(c.delay){
    c.delay=Math.max(0,c.delay-dt);
    if(c.delay)return;
    const e=createEnemy(a.room===1?'PROG':'GLAM');
    e.position={x:735,y:420};e.hp=e.maxHp=[15,19,38][a.room];e.boss=a.room===2;e.vice=e.boss;
    if(!e.boss)cast(e,a.room?'leopard':'spray');
    w.enemies.push(e);
    if(a.room){
      const extra=createEnemy(a.room===1?'PUNK':'GLAM');
      cast(extra,a.room===1?'diva':'spray');
      extra.position={x:850,y:370};w.enemies.push(extra);
    }
  }
  const e=w.enemies[0];
  if(!w.enemies.some(x=>x.hp>0)){
    if(a.room===2){c.finished=true;w.sliceComplete=true;return;}
    startPassage(w,a.room===0?'mirrors':'vice');return;
  }
  if(e.hp<=0||(e.openUntil??0)>w.elapsedMs){a.locked=a.guard=false;return;}
  const enraged=e.boss&&e.hp<=19;
  a.guard=a.room===1&&phase>=(p.guided?1190:940)&&phase<1770&&a.flash<=w.elapsedMs;
  const dx=p.position.x-e.position.x,dy=p.position.y-e.position.y;
  if(!e.foe)e.facing=dx<0?-1:1;
  if(a.locked&&phase<1875){
    a.locked=false;
    if(phase<330){
      a.hits++;a.left=w.elapsedMs+220;
      if(p.performance?.dodge&&Math.abs(p.performance.avoidY-a.lane)<(enraged?36:26))evade(w,e);
      if(Math.abs(p.position.y-a.lane)<(enraged?36:26))hurt(w,[1.25,p.guided?1.1:1.45,enraged?2.25:1.8][a.room]);
      if(!e.foe)e.position.y=a.lane;
    }
  }
  if(phase>=1875&&phase<2160&&!a.locked){
    a.locked=true;a.lane=p.position.y;a.warning++;
  }
  if(e.foe)return;
  if(a.left>w.elapsedMs){e.state='ATTACK';e.archetypeTimerMs=1;return;}
  if(a.locked||a.guard||phase>=1250){e.state='THREATEN';return;}
  if(phase<450){e.state='RECOVER';return;}
  e.state='APPROACH';
  e.position.x+=Math.sign(dx)*Math.min(Math.max(0,Math.abs(dx)-54),dt*.26);
  e.position.y+=Math.sign(dy)*Math.min(Math.abs(dy),dt*.15);
}
