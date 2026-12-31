import test from 'node:test';
import assert from 'node:assert/strict';
import {pose} from '../src/render/motion.js';
import {createEnemy} from '../src/sim/enemies.js';
import {createPolly,startHeavy,updatePolly} from '../src/sim/player.js';
import {resolveAttackHit} from '../src/sim/combat.js';
const rest={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
test('walk and sprint each have four distinct drawn frames',()=>{
  const p=createPolly();
  for(const [speed,ms,start] of [[180,123,0],[279,88,4]]){
    p.velocity.x=speed;
    assert.deepEqual([0,1,2,3].map(i=>pose(p,i*ms)?.frame),[start,start+1,start+2,start+3]);
  }
});
test('heavy follows actual windup, active, hitstop and recovery',()=>{
  const p=createPolly(),enemy=createEnemy('GLAM');
  enemy.position.x=p.position.x+50;
  startHeavy(p);
  assert.equal(pose(p,0)?.sheet,'fullmotion');
  assert.equal(pose(p,0)?.frame,0);
  updatePolly(p,rest,200);assert.equal(pose(p,0)?.frame,3);
  updatePolly(p,rest,100);assert.equal(pose(p,0)?.frame,5);
  enemy.archetypeTimerMs=380;
  assert.ok(resolveAttackHit(p,enemy,p.attack!.definition).hit);
  assert.equal(enemy.archetypeTimerMs,0);
  assert.equal(pose(enemy,0)?.frame,5);
  updatePolly(p,rest,105);assert.equal(pose(p,1000)?.frame,5);
  updatePolly(p,rest,141);assert.equal(pose(p,0)?.frame,6);
});
test('buffered combo advances from jab to cross to kick',()=>{
 const p=createPolly();
 for(const frame of [9,10,11]){
   if(!p.attack)updatePolly(p,{...rest,lightPressed:true},16);
   const d=p.attack!.definition;
   updatePolly(p,rest,d.startupMs);
   assert.equal(pose(p,0)?.frame,frame);
   p.hitstopMs=50;
   updatePolly(p,{...rest,lightPressed:true},50);
   updatePolly(p,rest,d.activeMs+d.recoveryMs);
 }
 assert.equal(p.attack,null);
});
test('rival attacks select distinct rows, recover and fall',()=>{
 for(const [i,kind] of (['GLAM','PUNK','PROG'] as const).entries()){
   const e=createEnemy(kind);
   e.state='THREATEN'; assert.equal(pose(e,0)?.frame,i*4);
   e.state='ATTACK';assert.equal(pose(e,0)?.frame,i*4+1);
   e.archetypeTimerMs=87;assert.equal(pose(e,0)?.frame,i*4+2);
   e.state='RECOVER';assert.equal(pose(e,0)?.frame,i*4+3);
   e.state='KO';assert.equal(pose(e,0)?.frame,i*4+7);
 }
});
