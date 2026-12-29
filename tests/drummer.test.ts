import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {encore,clubStep} from '../src/sim/club.js';
import {bandStep,CONTACT} from '../src/sim/band.js';
import {createEnemy} from '../src/sim/enemies.js';
import {loadout,practiceDrummer} from '../src/sim/roster.js';
import {AttackTokenPool} from '../src/sim/tokens.js';
import {recording} from '../src/music/soundcheck.js';

function session(id='rook'){
  const w=createWorld();
  w.lineup=loadout([id]);w.jax.enabled=true;w.tokens=new AttackTokenPool(1);
  encore(w);return w;
}
test('practice does not claim ownership and rejects duplicate or unknown seats',()=>{
  const w=session();assert.equal(w.owned.includes('rook'),false);
  for(const invalid of [[],['rook','jax'],['rook','rook'],['unknown'],null]){
    let failed=false;
    try{loadout(invalid);}catch{failed=true;}
    assert.ok(failed);
  }
  for(const id of ['jax','rook']){
    assert.equal(recording('backline',id),'backline-'+id);
    assert.equal(practiceDrummer(id),id);
  }
  assert.equal(practiceDrummer('death'),'rook');
});
test('paired contacts interrupt two threats, free tokens and cannot hit again',()=>{
  const w=session();w.club.bass=false;
  const a=createEnemy('GLAM'),b=createEnemy('PUNK');
  w.enemies=[a,b];a.position.x=360;b.position.x=440;
  a.state='ATTACK';b.state='THREATEN';
  a.tokenOwned=w.tokens.acquire(a.id,'NORMAL');
  bandStep(w);w.elapsedMs=CONTACT;bandStep(w);
  assert.equal(w.tokens.totalCount,0);assert.equal(a.hp,5.25);
  b.tokenOwned=w.tokens.acquire(b.id,'PUNK_CHARGE');
  for(const ms of [670,999,1000,1100,2000]){w.elapsedMs=ms;bandStep(w);}
  assert.equal(w.tokens.totalCount,0);assert.equal(b.hp,5.25);
  assert.equal(w.club.attacks.jax.interrupts,2);assert.equal(w.club.attacks.jax.hits,2);
  assert.equal(w.jax.uses,0);
});
test('first contact KO cancels follow-up and boss recovery is preserved',()=>{
  for(const boss of [true,false]){
    const w=session();w.club.bass=false;
    const e=createEnemy('GLAM');e.position.x=360;e.hp=boss?6:.5;
    e.state='RECOVER';e.boss=boss;e.archetypeTimerMs=190;w.enemies=[e];
    for(const ms of [0,560,670,1000,1016]){w.elapsedMs=ms;bandStep(w);}
    assert.equal(e.hp,boss?4.5:0);assert.equal(e.state,boss?'RECOVER':'KO');
    if(boss)assert.equal(e.archetypeTimerMs,190);
    else assert.equal(w.club.attacks.jax.hits,1);
  }
});
const rest={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
test('identical Encore wave inputs compare both drummers and idle control',()=>{
  for(const idle of [true,false])for(const id of ['jax','rook']){
    const w=session(id);const p=w.polly;
    let taken=0,polly=0;
    for(let i=0;i<3600&&p.hp>0;i++){
      const before=w.enemies.reduce((n,e)=>n+e.hp,0),hp=p.hp;
      const input={...rest,heavyPressed:!idle&&i%22===0};
      stepWorld(w,input,1000/60);
      polly+=before-w.enemies.reduce((n,e)=>n+e.hp,0);taken+=hp-p.hp;
      clubStep(w,1000/60);
      if(w.club.round===1&&!w.enemies.length)break;
    }
    const {jax:d,bass:b}=w.club.attacks;
    assert.equal(w.enemies.length===0,!idle);assert.ok(d.hits>0);if(id==='rook')assert.equal(w.jax.uses,0);
    console.log(JSON.stringify({id,idle,clear:w.enemies.length===0,seconds:+(w.elapsedMs/1000).toFixed(2),taken:+taken.toFixed(2),polly:+(polly-d.damage-b.damage).toFixed(2),drums:d.damage,hits:d.hits,interrupts:d.interrupts,stuns:w.jax.uses,bass:b.damage,bassHits:b.hits}));
  }
});
test('Rook Encore clears using only movement and heavy attacks without healing',()=>{
  const w=session();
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
    stepWorld(w,input,16);clubStep(w,16);
  }
  assert.ok(w.club.attacks.jax.hits);assert.ok(w.club.attacks.bass.hits);assert.ok(seenBoss);assert.ok(w.club.finished);
});
