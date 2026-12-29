import test from 'node:test';
import assert from 'node:assert/strict';
import {createEnemy} from '../src/sim/enemies.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {readiness,cover,COVER_MS,RECHARGE_MS} from '../src/sim/duo.js';
import {createPolly,startHeavy,updatePolly} from '../src/sim/player.js';

const rest={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
function scenario(){
  const w=createWorld();
  w.polly.position.y=370;
  for(const delta of [40,-58]){
    const e=createEnemy('GLAM');
    e.position={x:w.polly.position.x+delta,y:370};
    e.state='THREATEN';
    e.archetypeTimerMs=410;
    w.enemies.push(e);
  }
  return w;
}
test('one swing cannot damage twice and overlapping hits grant protection',()=>{
  const w=scenario();
  stepWorld(w,rest,16);
  assert.equal(w.polly.hp,11.3);
  stepWorld(w,rest,16);
  assert.equal(w.polly.hp,11.3);
  assert.ok(w.polly.invulnerableMs>0);
});
test('solo mode leaves both rivals free',()=>{
 const w=scenario();stepWorld(w,rest,16);
 assert.equal(w.jax.uses,0);assert.equal(w.tokens.totalCount,2);
});
test('Jax frees attack token and holds second rival for the timed window',()=>{
 const w=scenario();w.jax.enabled=true;
 const e=w.enemies[1];e.tokenOwned=w.tokens.acquire(e.id,'NORMAL');
 stepWorld(w,rest,16);
 assert.equal(w.jax.target,e.id);assert.equal(w.tokens.has(e.id),false);
 assert.equal(e.state,'RECOVER');assert.equal(w.enemies[0].state,'ATTACK');
 w.elapsedMs=16+COVER_MS-1;cover(w);assert.equal(w.jax.target,e.id);
 w.elapsedMs++;cover(w);assert.equal(w.jax.target,'');
 w.elapsedMs=16+RECHARGE_MS;cover(w);assert.equal(w.jax.uses,2);
});
test('Jax holds for a pair, skips dead rivals and resets between waves',()=>{
 const w=scenario();w.jax.enabled=true;w.enemies[0].hp=0;cover(w);
 assert.equal(w.jax.uses,0);w.enemies[0].hp=5;cover(w);
 assert.equal(w.jax.uses,1);w.enemies=[];cover(w);
 assert.equal(w.jax.ready,0);assert.equal(w.jax.target,'');
});
test('gold window allows a buffered light after a heavy, including hitstop',()=>{
 const p=createPolly();startHeavy(p);p.hitstopMs=105;
 assert.equal(readiness(p).left,965);
 updatePolly(p,rest,105);updatePolly(p,rest,679);
 assert.equal(readiness(p).canQueue,false);updatePolly(p,rest,1);
 assert.equal(readiness(p).canQueue,true);
 updatePolly(p,{...rest,lightPressed:true},16);
 assert.equal(p.buffered,'J');updatePolly(p,rest,164);
 assert.equal(p.attack?.definition.id,'L1');assert.equal(p.buffered,undefined);
});
test('late heavy replaces a queued combo, never fires twice',()=>{
 const p=createPolly();const light={...rest,lightPressed:true};
 updatePolly(p,light,16);updatePolly(p,light,180);
 updatePolly(p,{...rest,heavyPressed:true},140);
 assert.equal(p.attack?.definition.id,'HEAVY');
 updatePolly(p,rest,860);assert.equal(p.attack,null);
});
test('tap during hitstun fires once on return to ready',()=>{
 const p=createPolly();p.hitstunMs=160;p.state='HURT';
 updatePolly(p,{...rest,heavyPressed:true},160);updatePolly(p,rest,16);
 assert.equal(p.attack?.definition.id,'HEAVY');
});
