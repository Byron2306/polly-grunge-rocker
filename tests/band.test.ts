import {cast} from '../src/sim/foes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {createEnemy} from '../src/sim/enemies.js';
import {encore,clubStep} from '../src/sim/club.js';
import {bandStep,CONTACT} from '../src/sim/band.js';
import {AttackTokenPool} from '../src/sim/tokens.js';
function arena(duo=true){
  const w=createWorld();w.jax.enabled=duo;w.tokens=new AttackTokenPool(1);encore(w);
  const boss=createEnemy('GLAM');boss.boss=true;boss.hp=boss.maxHp=24;
  boss.position={x:420,y:420};w.enemies=[boss];w.club.delay=0;w.club.round=3;
  return {w,boss};
}
test('single boss receives separate instrument hits, only once per shot',()=>{
  const {w,boss}=arena();
  for(const t of [0,CONTACT-1]){w.elapsedMs=t;bandStep(w);}
  assert.equal(boss.hp,24);
  for(const t of [CONTACT,CONTACT+1,720,720+CONTACT,1700,2500]){
    w.elapsedMs=t;bandStep(w);
  }
  assert.equal(boss.hp,21.5);
  assert.equal(w.club.attacks.jax.hits,1);assert.equal(w.club.attacks.bass.hits,1);
  assert.equal(w.polly.attack,null);
});
test('a band KO releases a token and clears the final wave',()=>{
  const {w,boss}=arena();
  boss.hp=.7;boss.tokenOwned=w.tokens.acquire(boss.id,'NORMAL');
  bandStep(w);w.elapsedMs=CONTACT;bandStep(w);
  assert.equal(w.tokens.totalCount,0);assert.equal(boss.state,'KO');
  assert.equal(w.club.attacks.jax.kills,1);clubStep(w,16);
  assert.ok(w.club.finished);
});
test('solo Encore gets neither musician',()=>{
  const {w,boss}=arena(false);
  for(let i=0;i<600;i++){w.elapsedMs+=16;bandStep(w);}
  assert.equal(w.club.bass,false);assert.equal(boss.hp,24);
});
test('shots cancel on lost targets and Polly KO',()=>{
  const {w,boss}=arena();
  bandStep(w);w.enemies=[];w.elapsedMs=CONTACT;bandStep(w);
  assert.equal(w.club.attacks.jax.shot,null);
  w.enemies=[boss];w.elapsedMs=3000;bandStep(w);
  w.polly.hp=0;w.elapsedMs+=CONTACT;bandStep(w);
  assert.equal(boss.hp,24);
});
const rest={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
test('Encore clears using only movement and heavy attacks without healing',()=>{
  const w=createWorld();w.jax.enabled=true;w.tokens=new AttackTokenPool(1);encore(w);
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

test('automatic band shots damage a braced headliner without cancelling their tell',()=>{
  for(const braced of [false,true]){
    const {w,boss}=arena();
    cast(boss,'suds');boss.foe!.rage=true;boss.state='THREATEN';
    boss.archetypeTimerMs=boss.foe!.wind*(braced?.8:.3);
    boss.tokenOwned=w.tokens.acquire(boss.id,'NORMAL');
    bandStep(w);w.elapsedMs=CONTACT;bandStep(w);
    assert.equal(boss.hp,23);
    assert.equal(boss.state,braced?'THREATEN':'HURT');
    assert.equal(w.tokens.totalCount,Number(braced));
  }
});
test('a nonlethal band hit keeps a fallen enemy down, a lethal one ends the fight',()=>{
  for(const hp of [1,10]){
    const {w,boss}=arena();
    cast(boss,'relay');boss.hp=hp;boss.state='DOWN';boss.archetypeTimerMs=46;
    bandStep(w);w.elapsedMs=CONTACT;bandStep(w);
    assert.equal(boss.state,hp===1?'KO':'DOWN');
    if(hp>1)assert.equal(boss.archetypeTimerMs,46);
  }
});
