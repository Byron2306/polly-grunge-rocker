import {pressureScale} from './coach.js';
import {sceneryStep} from './scenery.js';
import {pressure,threatZones} from './headliners.js';
import {braced,displace,fighters} from './foes.js';
import {arm,contact,evade,answers,resetChain} from './breakdown.js';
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
export interface WorldState { playRate?:number; musicSkills?:import('./learning.js').Learning; punk?:import("./punk.js").Punk; passage?:Passage; glam?:Glam; workshop:ReturnType<typeof workshop>; flash?:{text:string;until:number}; gig?:Gig; songMs?:number; lineup:ReturnType<typeof loadout>; owned:string[]; club:ReturnType<typeof clubState>; jax:ReturnType<typeof drummer>; polly:Actor; enemies:Actor[]; pickups:PickupState[]; tokens:AttackTokenPool; elapsedMs:number; sliceComplete:boolean; }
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
    const prior=enemy.state,clock=enemy.archetypeTimerMs,committed=braced(enemy)||world.polly.guided&&enemy.foe?.id==='voss';
    if(world.glam?.guard&&enemy===world.enemies[0]&&enemy.hp>0&&!runtime.hitVictimIds.has(enemy.id)){
      const dx=(enemy.position.x-world.polly.position.x)*world.polly.facing;
      if(dx>=-8&&dx<=attack.rangeX&&Math.abs(enemy.position.y-world.polly.position.y)<=attack.laneTolerance){counter(world);return;}
    }
    const exposed=(enemy.openUntil??0)>world.elapsedMs;
    const result=resolveAttackHit(world.polly,enemy,exposed?{...attack,damage:attack.damage+1}:attack);
    if(result.hit&&enemy.boss&&world.punk?.secret!==undefined)world.punk.pollyHit=true;
    if(result.hit){
      // A light hit still builds break pressure but cannot reset a committed charge.
      if((enemy.foe?.id==='stunt'||committed)&&enemy.hp>0&&attack.id!=='HEAVY'&&!runtime.special&&
          (prior==='THREATEN'||prior==='ATTACK')){
        enemy.state=prior;enemy.archetypeTimerMs=clock;
        enemy.hitstunMs=enemy.velocity.x=0;
      }
      pressure(world,enemy,runtime,prior);
    }
    if(result.hit&&attack.id==='HEAVY'&&trigger(world,'polly'))world.polly.invulnerableMs=Math.max(world.polly.invulnerableMs,600);
    if(result.hit){checkContact(world,prior);contact(world,enemy);}
    if(result.hit && held && !pickupConsumed){ usePickup(held); pickupConsumed=true; if(held.broken) world.polly.heldPickupId=null; }
  }
}
function resolveEnemyCombat(world:WorldState):void {
  for(const enemy of world.enemies){
    if(enemy.state!=='ATTACK'||(!enemy.foe&&enemy.archetypeTimerMs!==0&&enemy.kind!=='PUNK')||world.polly.state==='KO')continue;
    const f=world.polly.performance;
    const areas=threatZones(enemy,!world.punk);
    const contact=(x:number,y:number)=>areas.find(z=>Math.abs(z.x-x)<=z.w&&Math.abs(z.y-y)<=z.h);
    if((f?.dodge||f?.slipUntil)&&contact(f.avoidX,f.avoidY))evade(world,enemy);
    const zone=contact(world.polly.position.x,world.polly.position.y);
    if(zone){
      if(enemy.foe){
        const beat=zone.beat;
        if(enemy.foe.hit===beat)continue;
        enemy.foe.hit=beat;
      }
      if(world.polly.invulnerableMs>0){evade(world,enemy);continue;}
      resetChain(world.polly);
      world.polly.hp=Math.max(0,world.polly.hp-(world.polly.guided?pressureScale(world):1)*(enemy.foe?fighters[enemy.foe.id].damage:enemy.boss?1.3:0.7)); world.polly.state=world.polly.hp<=0?'KO':'HURT'; world.polly.hitstunMs=world.polly.guided?115:180; world.polly.invulnerableMs=world.polly.guided?820:520;
      if(enemy.foe)displace(enemy,world.polly);
      if(world.polly.state==='KO')world.polly.attack=null;
    }
  }
}
export function stepWorld(world:WorldState,intent:PlayerIntent,dtMs:number):void {
  world.elapsedMs+=dtMs;
  if(world.passage){walk(world,dtMs);return;}
  // Bells and the cabin use the attack buttons without locking movement in a swing.
  if(world.punk?.winter&&[1,2].includes(world.punk.room))intent={...intent,lightPressed:false,heavyPressed:false};
  if(intent.interactPressed) handleInteraction(world);
  const prior=world.polly.attack;
  const player=world.polly;
  if(player.guided&&!world.gig&&!world.club.inside&&(player.streetWave??1)===1&&!player.engaged){
    player.engaged=!!(intent.moveX||intent.moveY||intent.dodgePressed||intent.lightPressed||intent.heavyPressed||intent.interactPressed);
    if(!player.engaged&&player.streetWave===1)return;
  }
  updatePolly(player,intent,dtMs,world.songMs);
  if(prior&&prior!==world.polly.attack&&!prior.hitVictimIds.size&&world.polly.performance){
    world.polly.performance.lights=world.polly.performance.hits=0;
  }
  const a=world.polly.attack;
  const f=world.polly.performance;
  if(f)f.victory=world.club.finished;
  if(a?.definition.id==='HEAVY'&&a.elapsedMs===0){
    const {rangeX,recoveryMs}=rigs[world.workshop.rig];
    a.definition={...a.definition,rangeX,recoveryMs};
  }
  if(a){
    if(!a.armed&&a.definition.id.startsWith("L")&&!world.gig){
      const p=world.polly;
      const gap=Math.min(...world.enemies.filter(e=>e.hp>0&&Math.abs(e.position.y-p.position.y)<25)
        .map(e=>(e.position.x-p.position.x)*p.facing).filter(n=>n>0));
      if(gap<70)p.position.x+=p.facing*Math.max(0,Math.min(14,gap-37));
    }
    const f=world.polly.performance;
    if(!a.armed&&f?.counter){
      const target=world.enemies.find(e=>e.id===f.attacker&&e.hp>0);
      if(target)world.polly.facing=target.position.x>=world.polly.position.x?1:-1;
    }
    if(world.polly.guided&&!a.armed&&world.enemies.length&&!world.gig){
      const p=world.polly;
      const target=world.enemies.filter(e=>e.hp>0&&Math.abs(e.position.x-p.position.x)<=a.definition.rangeX+10&&Math.abs(e.position.y-p.position.y)<=a.definition.laneTolerance+8)
        .sort((l,r)=>Math.abs(l.position.x-p.position.x)-Math.abs(r.position.x-p.position.x))[0];
      if(target&&!f?.counter)p.facing=target.position.x<p.position.x?-1:1;
      a.definition={...a.definition,rangeX:a.definition.rangeX+10,laneTolerance:a.definition.laneTolerance+8};
    }
    arm(world.polly);
  }
  resolvePlayerCombat(world);
  answers(world);
  if(world.lineup.drums.id==='jax')cover(world);
  bandStep(world);
  stageStep(world);
  for(const enemy of world.enemies){
    if(enemy.foe)enemy.foe.broken=Math.max(0,(enemy.openUntil??0)-world.elapsedMs);
    if(enemy.hp>0&&(enemy.openUntil??0)>world.elapsedMs){
      enemy.state='HURT';enemy.velocity.x=0;enemy.archetypeTimerMs+=dtMs;
      enemy.hitstopMs=Math.max(0,enemy.hitstopMs-dtMs);enemy.hitstunMs=Math.max(0,enemy.hitstunMs-dtMs);
      continue;
    }
    const ease=world.polly.guided&&!world.gig;
    const pace=ease&&enemy.state==='THREATEN'?pressureScale(world):
      ease&&(enemy.state==='APPROACH'||enemy.state==='ALIGN')?.86:1;
    if((!world.glam||enemy.foe||enemy!==world.enemies[0])&&enemy.id!==world.jax.target)updateEnemy(enemy,{pack:world.enemies,polly:world.polly,tokens:world.tokens,seed01:.5},dtMs*pace);
  }
  sceneryStep(world);
  resolveEnemyCombat(world);
  separateBodies(world.polly.performance?.dodge?world.enemies:[world.polly,...world.enemies]);
  clampActorsToWalkBand([world.polly,...world.enemies]);
  if(world.club.inside){
    for(const a of [world.polly,...world.enemies])a.position.x=Math.max(50,Math.min(910,a.position.x));
  }else for(const actor of [world.polly,...world.enemies])actor.position.x=Math.max(55,Math.min(2535,actor.position.x));
  const winding=(gun:typeof world.club.attacks.jax)=>gun.shot&&world.elapsedMs-gun.shot.start<320;
  if(world.jax.enabled&&!(world.lineup.drums.id==='rook'&&world.club.attacks.jax.shot&&world.elapsedMs-world.club.attacks.jax.shot.start<900)&&!winding(world.club.attacks.jax))follow(world.club.drummer,world,0,dtMs);
  if(world.club.bass&&!winding(world.club.attacks.bass))follow(world.club.bassist,world,1,dtMs);
  const held=world.pickups.find(p=>p.id===world.polly.heldPickupId); if(held){held.x=world.polly.position.x;held.y=world.polly.position.y;}
}
