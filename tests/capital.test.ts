import test from 'node:test';
import assert from 'node:assert/strict';
import {supportDamage} from "../src/sim/supportDamage.js";
import {parseSave,profile} from '../src/sim/profile.js';
import {ledger,stampCapital} from '../src/sim/road.js';
import {beginPunk} from '../src/sim/punk.js';
import {capitalStep,shots} from '../src/sim/capital.js';
import {walk} from '../src/sim/passage.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
const old=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
old.glam=old.road.punk=3;old.road.rust=5;old.road.marrow=old.road.pines=4;old.road.encore=1;
const idle={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
test('Capital saves migrate, cannot skip stops or double pay, and keep both decisions',()=>{
  assert.equal(stampCapital(old,1,0),old);
  const s=parseSave(JSON.stringify({...old,road:{...old.road,noise:undefined,masters:undefined,seven:4}}));
  assert.equal(s.road.noise,0);assert.equal(stampCapital(s,2,1),s);
  for(const choice of [1,2]){
    let next=s;
    for(let i=1;i<=4;i++){
      next=parseSave(JSON.stringify(stampCapital(next,i,choice)));
      assert.equal(next.road.noise,i);assert.equal(next.road.masters,i===1?0:choice);
      assert.equal(stampCapital(next,i,choice),next);
    }
    assert.equal(ledger(next).cash,ledger(s).cash+240);
    assert.equal(ledger(next).rep,ledger(s).rep+40);
  }
});
test('a finishing blow cannot answer the vault decision',()=>{
  const w=createWorld();beginPunk(w,old,1,true,false,'noise');
  capitalStep(w,{...idle,interactPressed:true},16);
  w.enemies.forEach(e=>e.hp=0);
  capitalStep(w,{...idle,heavyPressed:true},16);
  assert.equal(w.punk!.capital!.choice,0);
  w.elapsedMs+=700;capitalStep(w,{...idle,lightPressed:true},16);
  assert.equal(w.punk!.capital!.choice,1);
});
test('Voss can be answered once per phrase and every voice responds',()=>{
  const w=createWorld();beginPunk(w,old,3,true,false,'noise');
  capitalStep(w,{...idle,interactPressed:true},16);
  for(let i=0;i<7;i++){
    const input={...idle,lightPressed:i%2===0,heavyPressed:i%2===1};
    w.songMs=i*2500+1800;
    capitalStep(w,input,16);const hp=w.enemies[0].hp;
    assert.equal(w.punk!.capital!.voice,i);
    capitalStep(w,input,16);assert.equal(w.enemies[0].hp,hp);
  }
});
for(const choice of [1,2])test('tour finale with controls only, muted, ending '+choice,()=>{
  const w=createWorld();beginPunk(w,old,0,true,false,'noise');
  for(let room=0;room<4;room++){
    assert.equal(w.punk!.room,room);
    const m=w.punk!.capital!;
    for(let i=0;i<6000&&!w.club.finished&&!w.passage&&w.polly.hp;i++){
      const p=w.polly,e=w.enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp)[0];
      const [x,y]=room===2&&!e&&m.shot<3?shots[m.shot]:[e?.position.x??p.position.x,e?.position.y??p.position.y];
      const dx=x-p.position.x,dy=y-p.position.y;
      const answer=room===3&&m.clock%2500>=1710&&m.cut!==Math.floor(m.clock/2500);
      const light=Math.floor(m.clock/2500)%7%2===0;
      const input={...idle,moveX:Math.abs(dx)>38?Math.sign(dx):0,moveY:Math.abs(dy)>10?Math.sign(dy):0,
        lightPressed:answer?light:!e?room===1&&choice===1&&i%20===0:Math.abs(dx)<105&&i%30===0,
        heavyPressed:answer?!light:!e?room===1&&choice===2&&i%20===0:Math.abs(dx)<105&&i%30===15};
      stepWorld(w,input,16);capitalStep(w,input,16);
    }
    assert.ok(w.polly.hp>0,'KO at '+room);
    if(room>=1)assert.equal(m.choice,choice);
    if(room===2)assert.equal(m.shot,3);
    if(room<3){assert.ok(w.passage);walk(w,7000);}
  }
  assert.ok(w.club.finished);
});
test('Answering the broadcast cancels the attack token and heals once per phrase',()=>{
  for(const guided of [false,true]){
    const w=createWorld();beginPunk(w,old,3,true,false,'noise');
    capitalStep(w,{...idle,interactPressed:true},16);
    const v=w.enemies[0];
    v.state='ATTACK';v.tokenOwned=w.tokens.acquire(v.id,'NORMAL');
    w.polly.guided=guided;w.polly.hp=2;w.songMs=1800;
    for(let i=0;i<2;i++)capitalStep(w,{...idle,lightPressed:true},16);
    assert.equal(w.tokens.has(v.id),false);
    assert.equal(v.tokenOwned,false);
    assert.equal(w.polly.hp,2.6);
  }
});

test('Voss resists support by act without changing opening damage',()=>{
  const w=createWorld();beginPunk(w,old,3,true,false,'noise');
  capitalStep(w,{...idle,interactPressed:true},16);
  const v=w.enemies[0];
  for(const [hp,expected] of [[45,2],[44,1.6],[23,1.6],[22,1.3],[1,1]]){
    v.hp=hp;
    assert.equal(supportDamage(w,v,2),expected);
    assert.equal(v.hp,Math.round((hp-expected)*100)/100);
  }
});
