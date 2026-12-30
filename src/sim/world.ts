import {walk,type Passage} from './passage.js';
import {counter,type Glam} from './glam.js';
import {checkContact,type Gig} from './visitors.js';
import {stageStep} from './stage.js';
import {cover,drummer} from './duo.js';
import type { Actor, PlayerIntent } from './types.js';
import {workshop,trigger,rigs} from './garage.js';
import { createPolly, updatePolly } from './player.js';
import { updateEnemy } from './enemies.js';
import { AttackTokenPool } from './tokens.js';
import type { PickupState } from './pickups.js';
import { usePickup } from './pickups.js';
import { resolveAttackHit } from './combat.js';
import { WALKABLE_Y_MIN, WALKABLE_Y_MAX } from './constants.js';

import {loadout} from './roster.js';
import {bandStep} from './band.js';
import {clubState,follow} from './club.js';
export interface WorldState { musicSkills?:import('./learning.js').Learning; punk?:import("./punk.js").Punk; passage?:Passage; glam?:Glam; workshop:ReturnType<typeof workshop>; flash?:{text:string;until:number}; gig?:Gig; songMs?:number; lineup:ReturnType<typeof loadout>; owned:string[]; club:ReturnType<typeof clubState>; jax:ReturnType<typeof drummer>; polly:Actor; enemies:Actor[]; pickups:PickupState[]; tokens:AttackTokenPool; elapsedMs:number; sliceComplete:boolean; }
export function createWorld():WorldState { return {passage:undefined,workshop:workshop(),lineup:loadout(["jax"]),owned:["jax"],club:clubState(),jax:drummer(),polly:createPolly(),enemies:[],pickups:[],tokens:new AttackTokenPool(2),elapsedMs:0,sliceComplete:false}; }

export function separateBodies(actors:Actor[]):void {
  for(let i=0;i<actors.length;i++) for(let j=i+1;j<actors.length;j++) {
    const a=actors[i],b=actors[j]; if(a.state==='KO'||b.state==='KO') continue;
    const dx=b.position.x-a.position.x, dy=b.position.y-a.position.y;
    const minX=26,minY=14;
    if(Math.abs(dx)<minX && Math.abs(dy)<minY){
      const push=(minX-Math.abs(dx))/2;
      const sign=dx===0?(a.id<b.id?1:-1):Math.sign(dx);
      a.position.x-=sign*push; b.position.x+=sign*push;
    }
  }
}
export function clampActorsToWalkBand(actors:Actor[]):void {
  for(const actor of actors){
    actor.position.y=Math.max(WALKABLE_Y_MIN,Math.min(WALKABLE_Y_MAX,actor.position.y));
    if((actor.position.y===WALKABLE_Y_MIN && actor.velocity.y<0) ||
       (actor.position.y===WALKABLE_Y_MAX && actor.velocity.y>0)){
      actor.velocity.y=0;
    }
  }
}
function handleInteraction(world:WorldState):void {
  const p=world.polly;
  if(p.heldPickupId){
    const held=world.pickups.find(x=>x.id===p.heldPickupId);
    if(held){held.heldBy=null;held.x=p.position.x+20*p.facing;held.y=p.position.y;}
    p.heldPickupId=null; return;
  }
  let best:PickupState|undefined, bestDist=Infinity;
  for(const item of world.pickups){ if(item.broken||item.heldBy) continue; const d=Math.hypot(item.x-p.position.x,item.y-p.position.y); if(d<=48&&d<bestDist){best=item;bestDist=d;} }
  if(best){best.heldBy=p.id;p.heldPickupId=best.id;}
}
function resolvePlayerCombat(world:WorldState):void {
  const runtime=world.polly.attack;
  if(!runtime || runtime.phase!=='ACTIVE') return;
  const held=world.pickups.find(p=>p.id===world.polly.heldPickupId && !p.broken);
  const attack = held && runtime.definition.id.startsWith('L')
    ? { ...runtime.definition, rangeX: held.rangeX, damage: runtime.definition.damage + (held.kind==='BOTTLE'?0.4:0.25) }
    : runtime.definition;
  let pickupConsumed=false;
  for(const enemy of world.enemies){
    const prior=enemy.state;
    if(world.glam?.guard&&enemy===world.enemies[0]&&enemy.hp>0&&!runtime.hitVictimIds.has(enemy.id)){
      const dx=(enemy.position.x-world.polly.position.x)*world.polly.facing;
      if(dx>=-8&&dx<=attack.rangeX&&Math.abs(enemy.position.y-world.polly.position.y)<=attack.laneTolerance){counter(world);return;}
    }
    const result=resolveAttackHit(world.polly,enemy,attack);
    if(result.hit&&attack.id==='HEAVY'&&trigger(world,'polly'))world.polly.invulnerableMs=Math.max(world.polly.invulnerableMs,600);
    if(result.hit)checkContact(world,prior);
    if(result.hit && held && !pickupConsumed){ usePickup(held); pickupConsumed=true; if(held.broken) world.polly.heldPickupId=null; }
  }
}
function resolveEnemyCombat(world:WorldState):void {
  for(const enemy of world.enemies){
    if(enemy.state==='ATTACK' && (enemy.archetypeTimerMs===0||(world.punk&&enemy.kind==='PUNK')) && world.polly.invulnerableMs<=0 && Math.abs(enemy.position.x-world.polly.position.x)<70 && Math.abs(enemy.position.y-world.polly.position.y)<28 && world.polly.state!=='KO'){
      world.polly.hp=Math.max(0,world.polly.hp-(enemy.boss?1.3:0.7)); world.polly.state=world.polly.hp<=0?'KO':'HURT'; world.polly.hitstunMs=180; world.polly.invulnerableMs=520;
      if(world.polly.state==='KO')world.polly.attack=null;
    }
  }
}
export function stepWorld(world:WorldState,intent:PlayerIntent,dtMs:number):void {
  world.elapsedMs+=dtMs;
  if(world.passage){walk(world,dtMs);return;}
  if(intent.interactPressed) handleInteraction(world);
  updatePolly(world.polly,intent,dtMs);
  const a=world.polly.attack;
  if(a?.definition.id==='HEAVY'&&a.elapsedMs===0){
    const {rangeX,recoveryMs}=rigs[world.workshop.rig];
    a.definition={...a.definition,rangeX,recoveryMs};
  }
  resolvePlayerCombat(world);
  if(world.lineup.drums.id==='jax')cover(world);
  bandStep(world);
  stageStep(world);
  for(const enemy of world.enemies) if((!world.glam||enemy!==world.enemies[0])&&enemy.id!==world.jax.target)updateEnemy(enemy,{polly:world.polly,tokens:world.tokens,seed01:.5},dtMs);
  resolveEnemyCombat(world);
  separateBodies([world.polly,...world.enemies]);
  clampActorsToWalkBand([world.polly,...world.enemies]);
  if(world.club.inside){
    for(const a of [world.polly,...world.enemies])a.position.x=Math.max(50,Math.min(910,a.position.x));
  }else world.polly.position.x=Math.max(55,Math.min(2535,world.polly.position.x));
  const winding=(gun:typeof world.club.attacks.jax)=>gun.shot&&world.elapsedMs-gun.shot.start<320;
  if(world.jax.enabled&&!(world.lineup.drums.id==='rook'&&world.club.attacks.jax.shot&&world.elapsedMs-world.club.attacks.jax.shot.start<900)&&!winding(world.club.attacks.jax))follow(world.club.drummer,world,0,dtMs);
  if(world.club.bass&&!winding(world.club.attacks.bass))follow(world.club.bassist,world,1,dtMs);
  const held=world.pickups.find(p=>p.id===world.polly.heldPickupId); if(held){held.x=world.polly.position.x;held.y=world.polly.position.y;}
}
