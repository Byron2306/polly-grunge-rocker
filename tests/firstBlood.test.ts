import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {createRatHoleEncounter,updateEncounter} from '../src/sim/encounters.js';
import {createEnemy} from '../src/sim/enemies.js';
import {instruction,pressureScale} from '../src/sim/coach.js';
import {lesson} from '../src/sim/firstBlood.js';
import {windup} from '../src/sim/enemies.js';

const dt=1000/60;
const idle={moveX:0,moveY:0,lightPressed:false,heavyPressed:false,interactPressed:false,sprint:false};
function setup(){
  const w=createWorld(),p=w.polly,enc=createRatHoleEncounter();
  p.guided=true;
  w.jax.enabled=true;
  updateEncounter(w,enc,1000);
  return {w,p,enc,e:w.enemies[0]};
}
test('first fight waits for the player, including automatic drummer fire',()=>{
  const {w,p,enc,e}=setup();
  for(let i=0;i<1800;i++){stepWorld(w,idle,dt);updateEncounter(w,enc,dt);}
  assert.equal(p.hp,p.maxHp);
  assert.equal(e.hp,e.maxHp);
  assert.equal(e.state,'SPAWN');
  assert.match(lesson(w,enc,true,''),/STICK/);
  stepWorld(w,{...idle,moveX:1},dt);
  assert.ok(p.engaged);
  assert.notEqual(e.state,'SPAWN');
});
test('rapid jab, cross and heavy retain three independent tap times through the loop',()=>{
  const {w,p,e}=setup();
  p.position={x:220,y:420};e.position={x:261,y:420};
  e.hp=e.maxHp=30;w.jax.enabled=false;
  const taps:number[]=[];
  for(let i=0;i<100;i++){
    const prev=p.attack;
    w.songMs=(79930+i*15)%80000;
    stepWorld(w,{...idle,lightPressed:i===0||i===3,heavyPressed:i===7},dt);
    if(p.attack&&p.attack!==prev)taps.push(p.attack.tapMs!);
  }
  assert.deepEqual(taps,[79930,79975,35]);
  assert.equal(p.performance?.best,3);
});
test('prioritise the earliest threat and honour a dodge at the leading edge of the cue',()=>{
  const {w,p,e}=setup();
  p.engaged=true;w.jax.enabled=false;
  p.position={x:320,y:420};e.position={x:370,y:420};e.state='THREATEN';
  const soon=createEnemy('GLAM');
  soon.position={x:365,y:420};soon.state='THREATEN';
  soon.archetypeTimerMs=windup(soon)-380*pressureScale(w);
  w.enemies.push(soon);
  assert.equal(instruction(w,true),'DODGE');
  stepWorld(w,{...idle,dodgePressed:true},dt);
  for(let i=0;i<23;i++)stepWorld(w,idle,dt);
  assert.ok(p.performance?.counter);
  assert.equal(p.hp,p.maxHp);
  assert.equal(instruction(w,false),'J COUNTER');
});
test('waves heal once, ramp pressure and never clear before reinforcements',()=>{
  const {w,p,enc,e}=setup();
  const first=pressureScale(w);
  p.hp=7;e.state='KO';e.hp=0;
  updateEncounter(w,enc,dt);updateEncounter(w,enc,1000);
  assert.equal(p.hp,9);
  p.position.x=900;updateEncounter(w,enc,dt);updateEncounter(w,enc,1300);
  assert.equal(w.enemies.length,1);
  const second=pressureScale(w);
  assert.ok(first<second);
  w.enemies[0].state='KO';updateEncounter(w,enc,dt);
  assert.equal(w.enemies.length,2);
  w.enemies[1].state='KO';updateEncounter(w,enc,dt);
  p.position.x=1650;updateEncounter(w,enc,dt);
  assert.ok(second<pressureScale(w));
  for(let i=0;i<3;i++){
    assert.equal(w.sliceComplete,false);
    assert.equal(w.enemies.length,i+1);
    w.enemies[i].state='KO';updateEncounter(w,enc,dt);
  }
  assert.ok(w.sliceComplete);
});
