import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {enterClub,groove,clubStep} from '../src/sim/club.js';
import {startHeavy} from '../src/sim/player.js';
import {AttackTokenPool} from '../src/sim/tokens.js';
const rest={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
test('Jax walks on the floor through vertical reversals and comes to rest',()=>{
  const w=createWorld();w.jax.enabled=true;
  const f=w.club.drummer;
  for(const moveY of [1,-1,1,-1,0]){
    for(let i=0;i<95;i++){
      const x=f.x,y=f.y;
      stepWorld(w,{...rest,moveY},16);
      assert.ok(f.y>=360&&f.y<=485);
      assert.ok(Math.hypot(f.x-x,f.y-y)<=.34*16+.001);
    }
  }
  assert.ok(f.steps>300);assert.equal(f.walking,false);
});
test('groove counts each landed swing once with double credit in time',()=>{
  const w=createWorld();enterClub(w);w.club.bass=true;w.polly.hp=5;
  for(const timed of [false,false,true]){
    startHeavy(w.polly);groove(w,true);
    w.polly.attack!.hitVictimIds.add('target');
    groove(w,timed);groove(w,true);
  }
  assert.equal(w.polly.hp,6);assert.equal(w.club.groove,0);
});
test('club can be cleared with movement and attack inputs without timing bonuses',()=>{
  const w=createWorld();w.jax.enabled=true;w.tokens=new AttackTokenPool(1);enterClub(w);
  const p=w.polly;
  let seenBoss=false;
  for(let i=0;i<7500&&!w.club.finished&&p.hp>0;i++){
    const e=w.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.abs(a.position.x-p.position.x)-Math.abs(b.position.x-p.position.x))[0];
    const input={...rest};
    if(e){
      if(e.boss)seenBoss=true;
      const dx=e.position.x-p.position.x,dy=e.position.y-p.position.y;
      if(Math.abs(dx)>70 || dx*p.facing<0)input.moveX=Math.sign(dx);
      if(Math.abs(dy)>12)input.moveY=Math.sign(dy);
      if(!input.moveX&&!input.moveY&&!p.attack)input.heavyPressed=true;
    }
    stepWorld(w,input,16);groove(w,false);clubStep(w,16);
  }
  assert.ok(w.club.bass);assert.ok(seenBoss);assert.ok(w.club.finished);
});
