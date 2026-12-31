import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {createEnemy} from '../src/sim/enemies.js';
import {loadout} from '../src/sim/roster.js';
import {kits,guitars} from '../src/music/chemistry.js';
import {choreography,inks} from '../src/render/ensemble.js';
import {TouchController,mergePlayerIntents} from '../src/input/touch.js';
import {readKeyboardIntent} from '../src/input/keyboard.js';
import {startPassage} from '../src/sim/passage.js';

function stage(){
  const w=createWorld(),p=w.polly,e=createEnemy('GLAM');
  w.enemies=[e];p.position={x:240,y:420};e.position={x:282,y:420};
  e.hp=e.maxHp=80;w.club.inside=true;w.jax.enabled=w.club.bass=true;
  w.club.attacks.jax.ready=w.club.attacks.bass.ready=w.club.stage.strum=1e5;
  w.owned=['jax','dex','vix','finn'];
  function frame(key='',y=0){
    w.songMs=w.elapsedMs;
    stepWorld(w,{moveX:0,moveY:y,sprint:false,dodgePressed:key==='D',
      lightPressed:key==='J',heavyPressed:key==='K',interactPressed:false},1000/60);
  }
  function until(cond:()=>boolean){
    for(let i=0;i<160&&!cond();i++)frame();
    assert.ok(cond());
  }
  function combo(end:string){
    frame('J');until(()=>p.performance?.lights===1);
    frame('J');until(()=>p.performance?.lights===2);
    frame(end);until(()=>p.performance?.hits===3);
  }
  return {p,e,w,frame,until,combo};
}

for(const kit of kits)for(const rhythm of guitars)test(kit+' and '+rhythm+' join the breakdown once in order',()=>{
  const {p,w,until,combo,frame}=stage();
  w.lineup=loadout([kit],rhythm);w.owned=[kit,'dex',rhythm,'finn'];
  combo('K');
  const f=p.performance!;
  assert.equal(p.attack?.special,'breakdown');
  assert.deepEqual(f.parts.map(q=>q.id),[kit,'dex',rhythm,'finn']);
  assert.ok(Math.abs((w.songMs!+f.parts[0].at)/156.25-Math.round((w.songMs!+f.parts[0].at)/156.25))<1e-6);
  until(()=>f.hits===7);
  for(let i=0;i<10;i++)frame();
  assert.equal(f.hits,7);assert.ok(f.lock>0);
  startPassage(w,'mirrors');assert.equal(p.performance,undefined);
});
test('sweep catches a second lane and pushes the victim away after hitstop',()=>{
  const {w,p,e,combo,until}=stage(),second=createEnemy('PUNK');
  second.position={x:290,y:466};second.state='THREATEN';second.archetypeTimerMs=-3000;
  w.enemies.push(second);combo('J');
  assert.equal(p.attack?.special,'sweep');assert.ok(second.hp<second.maxHp);
  const x=e.position.x;until(()=>e.position.x>x+10);assert.equal(p.performance?.parts.length,0);
});
test('a timed slip evades the swing and buffers an accelerated counter',()=>{
  const {e,p,frame,until}=stage();
  e.state='THREATEN';e.archetypeTimerMs=410;
  frame('D');assert.equal(p.hp,12);assert.ok(p.performance!.counter);
  frame('K');until(()=>!!p.attack);
  assert.equal(p.attack?.special,'counter');assert.equal(p.attack?.definition.startupMs,75);
  until(()=>e.hp<80);assert.equal(e.hp,75.7);assert.equal(p.performance?.counter,0);
});
test('no free counter for an empty dodge and no cancellation during windup',()=>{
  const {p,frame,until}=stage();
  frame('K');frame('D');assert.equal(p.performance?.dodge,0);
  until(()=>p.attack?.phase==='RECOVERY');frame('D',1);
  assert.ok(!p.attack&&p.performance!.dodge);assert.equal(p.performance?.counter,0);
  until(()=>!p.performance?.dodge);frame('D');assert.equal(p.performance?.dodge,0);
});
test('only the touring musicians answer',()=>{
  const {w,p,combo}=stage();w.club.bass=false;
  combo('K');assert.deepEqual(p.performance?.parts.map(x=>x.id),['jax']);
  const solo=stage();solo.w.jax.enabled=false;solo.combo('K');
  assert.equal(solo.p.performance?.parts.length,0);
});
test('each backing musician has distinct accents, idle motion and a victory sequence',()=>{
  const scores=new Set<string>();
  for(const id of Object.keys(inks)){
    const frames=Array.from({length:12},(_,i)=>choreography(id,i/4,i*44-150,false));
    assert.ok(new Set(frames.map(x=>x.frame)).size>=3);
    scores.add(JSON.stringify(frames.map(x=>[x.x,x.y,x.angle])));
    for(const win of [false,true])for(let i=0;i<16;i++)assert.ok(Number.isInteger(choreography(id,i/4,Infinity,win).frame));
  }
  assert.equal(scores.size,9);
});
test('Space and touch dodge only fire on the initial press',()=>{
  const keys=new Set(['Space']),t=new TouchController();
  assert.ok(readKeyboardIntent(keys,new Set()).dodgePressed);
  assert.ok(!readKeyboardIntent(keys,keys).dodgePressed);
  t.pressDodge();assert.ok(mergePlayerIntents(t.consumeIntent()).dodgePressed);
  assert.ok(!t.consumeIntent().dodgePressed);
});

test('three quick taps keep the finisher through the queued cross',()=>{
  for(const last of ['J','K']){
    const {frame,p,until}=stage();
    frame('J');frame('J');frame(last);
    until(()=>p.performance!.hits===3);
    assert.equal(p.attack?.special,last==='K'?'breakdown':'sweep');
  }
});
test('a missed cross cannot call in the band',()=>{
  const {p,e,frame,until}=stage();
  frame('J');until(()=>p.performance!.lights===1);
  e.position.x=700;frame('J');frame('K');
  until(()=>p.attack?.definition.id==='HEAVY');
  assert.equal(p.attack?.special,undefined);assert.equal(p.performance?.lights,0);
});

import {cast,accentFrame} from '../src/render/ensemble.js';
import {answers} from '../src/sim/breakdown.js';
test('ten independent eight-frame sequences with impact on the downbeat',()=>{
  const frames=new Set<number>();
  for(const [row,id] of cast.entries()){
    for(let age=-150;age<410;age+=10){
      const frame=accentFrame(id,age);
      assert.equal(Math.floor(frame/8),row);frames.add(frame);
    }
    assert.equal(accentFrame(id,0)%8,['polly','rook','finn'].includes(id)?5:4);
  }
  assert.equal(frames.size,80);
});
test('ensemble passes the attack to an exposed threat and suppresses phantom impacts',()=>{
  const {w,e,p,combo}=stage();
  combo('K');
  const f=p.performance!,other=createEnemy('PUNK');
  other.id='other';other.position={...e.position};other.state='THREATEN';
  e.invulnerableMs=800;w.enemies.push(other);
  w.elapsedMs=f.started+f.parts[0].at;
  const before=e.hp;
  answers(w);
  assert.equal(e.hp,before);assert.equal(f.parts[0].target,other.id);
  assert.ok(other.hp<other.maxHp);
  other.invulnerableMs=800;w.elapsedMs=f.started+f.parts[1].at;
  answers(w);assert.equal(f.parts[1].missed,true);
});
