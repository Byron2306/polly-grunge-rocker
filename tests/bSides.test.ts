import {readBanner} from '../src/music/voices.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {gigs,booked,award} from '../src/sim/bSides.js';
import {parseSave,profile} from '../src/sim/profile.js';
import {routeState,ledger} from '../src/sim/road.js';
import {beginPunk,punkStep} from '../src/sim/punk.js';
import {createWorld} from '../src/sim/world.js';
import {venueFor} from '../src/game/venues.js';

const save=()=>profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
test('keepsakes are additive, survive export, and cannot skip the tour or pay twice',()=>{
  let s=save();
  const legacy=JSON.stringify(s).replace('"sides":0,','');
  assert.deepEqual(parseSave(legacy),s);
  assert.equal(award(s,1),s);
  assert.throws(()=>parseSave(legacy.replace('"noise":0','"noise":0,"sides":8')));
  s.glam=3;Object.assign(s.road,{punk:3,rust:5,marrow:4,pines:4,encore:1,seven:4});
  const route=routeState(s),money=ledger(s);
  for(const i of [2,0,1,3]){
    if(i!==3)assert.equal(booked(s,3),false);
    assert.ok(booked(s,i));
    s=parseSave(JSON.stringify(award(s,i)));
    assert.equal(award(s,i),s);
    assert.deepEqual(routeState(s),route);
  }
  assert.equal(s.road.sides,15);
  assert.deepEqual(ledger(s),{cash:money.cash+200,rep:money.rep+40});
});
for(const [i,g] of gigs.entries())test(g.name+' starts a single boss and exits without a tour passage',()=>{
  const w=createWorld();
  assert.equal(readBanner(g.call).length,1);
  beginPunk(w,save(),i,false,true);
  w.punk!.secret=i;
  assert.equal(venueFor(w),'hidden');
  punkStep(w,4201);
  assert.equal(w.enemies.length,1);
  assert.equal(w.enemies[0].foe?.id,g.boss);
  assert.ok(w.enemies[0].boss);
  w.enemies[0].hp=0;punkStep(w,16);
  assert.ok(w.club.finished&&!w.passage);
});

import {banks} from '../src/music/voiceIndex.js';
import {stepWorld} from '../src/sim/world.js';
test('each secret gig has its own challenge, phase cue, defeat and two narrated cards',()=>{
  assert.equal(new Set(gigs.map(g=>g.speaker)).size,4);
  for(const g of gigs){
    assert.equal(readBanner(g.intro)[0][0],g.speaker);
    for(const line of [g.story,g.turn,g.outro,g.ending])assert.ok(banks[g.speaker][line],line);
  }
});
for(const [i,g] of gigs.entries())test(g.name+' rewards active play and cannot be cleared by waiting',()=>{
  for(const active of [false,true]){
    const w=createWorld();
    beginPunk(w,save(),i,false,true);
    w.punk!.secret=i;w.punk!.amp=false;
    const dt=1000/60,p=w.polly;
    let presses=0;
    for(let frame=0;frame<6000&&p.hp>0&&!w.club.finished;frame++){
      const e=w.enemies[0],dx=e?e.position.x-p.position.x:0,dy=e?e.position.y-p.position.y:0;
      const hit=active&&!!e&&Math.abs(dx)<95&&Math.abs(dy)<38&&frame%12===0;
      const heavy=hit&&++presses%3===0;
      stepWorld(w,{
        moveX:active&&(Math.abs(dx)>54||Math.sign(dx)!==p.facing)?(dx>0?1:dx<0?-1:0):0,
        moveY:active&&Math.abs(dy)>10?(dy>0?1:-1):0,
        lightPressed:hit&&!heavy,heavyPressed:heavy,interactPressed:false,sprint:false,
        dodgePressed:active&&e?.state==='THREATEN'&&e.archetypeTimerMs>=e.foe!.wind-115
      },dt);
      punkStep(w,dt);
    }
    assert.equal(w.club.finished,active);
    assert.equal(p.hp>0,active);
  }
});

import {supportDamage} from '../src/sim/supportDamage.js';
test('the band can set up a B-side finish but Polly has to connect',()=>{
  const w=createWorld();
  beginPunk(w,save(),0,false,true);
  w.punk!.secret=0;
  punkStep(w,5000);
  const e=w.enemies[0];
  assert.equal(supportDamage(w,e,100),e.maxHp-1);
  assert.equal(supportDamage(w,e,10),0);
  assert.equal(e.hp,1);
  w.punk!.pollyHit=true;
  assert.equal(supportDamage(w,e,2),1);
  assert.equal(e.hp,0);
});
