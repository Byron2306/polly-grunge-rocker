import test from 'node:test';
import assert from 'node:assert/strict';
import {profile,parseSave} from '../src/sim/profile.js';
import {ledger,stamp,buyPatch} from '../src/sim/road.js';
import {beginPunk,punkStep} from '../src/sim/punk.js';
import {walk} from '../src/sim/passage.js';
import {createWorld} from '../src/sim/world.js';

const old=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
const cleared={...old,glam:3};
test('existing profiles earn back pay once, no checkpoint skips, one armor purchase',()=>{
  const s=parseSave(JSON.stringify({...cleared,road:undefined}));
  assert.deepEqual(ledger(s),{cash:240,rep:40});
  assert.equal(stamp(old,1,false),old);
  assert.equal(stamp(s,2,false),s);
  const first=stamp(s,1,false);
  assert.equal(stamp(first,1,false),first);
  assert.equal(stamp(first,3,true),first);
  const second=stamp(first,2,false);
  const bought=buyPatch(second);
  assert.equal(buyPatch(bought),bought);
  const benefit=stamp(bought,2,true);
  assert.equal(stamp(benefit,2,true),benefit);
  assert.deepEqual(ledger(parseSave(JSON.stringify(benefit))),{cash:300,rep:75});
  assert.throws(()=>parseSave(JSON.stringify({...old,road:benefit.road})));
  assert.throws(()=>parseSave(JSON.stringify({...old,road:bought.road})));
  assert.throws(()=>parseSave(JSON.stringify({...old,road:{...old.road,patch:true}})));
});
test('street, park and warehouse use walk transitions then end the tour',()=>{
  const w=createWorld();
  beginPunk(w,cleared,0);
  for(let i=0;i<3;i++){
    assert.equal(w.punk!.room,i);
    punkStep(w,4300);
    assert.equal(w.enemies[0].boss,i===2);
    w.enemies.forEach(e=>e.hp=0);
    punkStep(w,16);
    if(i<2){
      assert.equal(w.passage?.to,i?'warehouse':'park');
      walk(w,7000);
      assert.equal(w.passage,undefined);
    }
  }
  assert.equal(w.club.finished,true);
});
test('rush locks an escapable lane, halves damage with armor, and works muted',()=>{
  for(const patch of [true,false]){
    const w=createWorld();beginPunk(w,patch?buyPatch(cleared):cleared,1);
    const hp=w.polly.hp;
    w.elapsedMs=4200;
    punkStep(w,4200);
    assert.equal(w.punk!.lane,420);
    punkStep(w,800);
    assert.equal(w.polly.hp,hp-(patch?1:2));
    w.elapsedMs+=240;punkStep(w,240);
    assert.equal(w.punk!.lane,0);w.polly.invulnerableMs=0;
    punkStep(w,3960);
    w.polly.position.y=370;punkStep(w,800);
    assert.equal(w.polly.hp,hp-(patch?1:2));
  }
});
test('Jax benefit is a standalone gig, independent of the main stage checkpoint',()=>{
  const w=createWorld();beginPunk(w,cleared,1,false,true);
  punkStep(w,4300);assert.equal(w.enemies.length,3);
  w.enemies.forEach(e=>e.hp=0);punkStep(w,16);
  assert.equal(w.club.finished,true);assert.equal(w.passage,undefined);
});
