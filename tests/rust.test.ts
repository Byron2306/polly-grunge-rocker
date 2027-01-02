import test from 'node:test';
import assert from 'node:assert/strict';
import {profile,parseSave} from '../src/sim/profile.js';
import {ledger,stampRust} from '../src/sim/road.js';
import {beginPunk,punkStep} from '../src/sim/punk.js';
import {rideStep} from '../src/sim/rust.js';
import {walk} from '../src/sim/passage.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {loadout} from '../src/sim/roster.js';

const save=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
save.glam=save.road.punk=3;
const idle={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
test('Rust migrates from Punk, no double rewards, skipped stops or early unlock',()=>{
  const old=parseSave(JSON.stringify({...save,road:{punk:3,patch:false,benefit:false}}));
  assert.equal(old.road.rust,0);
  assert.equal(stampRust(old,2),old);
  let s=old;
  for(let i=1;i<=5;i++){
    s=stampRust(s,i);
    assert.equal(stampRust(s,i),s);
    assert.equal(parseSave(JSON.stringify(s)).road.rust,i);
  }
  assert.equal(ledger(s).cash-ledger(old).cash,300);
  assert.throws(()=>parseSave(JSON.stringify({...s,road:{...s.road,punk:2}})));
  assert.throws(()=>parseSave(JSON.stringify({...s,road:{...s.road,rust:6}})));
});
test('barrier damage, jumping, biker hits, nitro and repair',()=>{
  const w=createWorld();beginPunk(w,save,1,true,false,true);
  const r=w.punk!.rust!,p=w.polly;
  const spawn=(kind:number)=>r.traffic.push({x:r.x+65,y:r.y,kind});
  spawn(0);rideStep(w,idle,16);assert.equal(p.hp,p.maxHp-2);
  r.time+=1300;spawn(0);rideStep(w,{...idle,dodgePressed:true},16);
  assert.equal(p.hp,p.maxHp-2);
  spawn(2);rideStep(w,{...idle,lightPressed:true},16);assert.equal(r.score,1);
  rideStep(w,{...idle,heavyPressed:true},16);assert.ok(r.ready&&r.boost);
  spawn(1);rideStep(w,idle,16);assert.equal(p.hp,p.maxHp);assert.equal(r.ready,0);
});
test('whole chapter clears using attacks, steering and jumps without a music clock',()=>{
  const w=createWorld();
  beginPunk(w,save,0,false,false,true);
  w.lineup=loadout(['blitz'],'lux');w.owned.push('blitz','lux');
  for(let room=0;room<5;room++){
    assert.equal(w.punk!.room,room);
    for(let frame=0;frame<5000&&!w.club.finished&&!w.passage&&w.polly.hp;frame++){
      const r=w.punk!.rust!;
      if(r.ride){
        const hazard=r.traffic.find(o=>o.kind===0&&o.x>r.x&&o.x-r.x<154&&Math.abs(o.y-r.y)<=34);
        rideStep(w,{...idle,moveY:frame<20?-1:0,dodgePressed:!!hazard,lightPressed:frame%9===0,heavyPressed:frame%270===0},16);
      }else{
        const p=w.polly,e=w.enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp)[0];
        const dx=e?e.position.x-p.position.x:0,dy=e?e.position.y-p.position.y:0;
        stepWorld(w,{...idle,moveX:Math.abs(dx)>48?Math.sign(dx):0,moveY:Math.abs(dy)>10?Math.sign(dy):0,
          lightPressed:frame%30===0,heavyPressed:frame%30===15},16);
        punkStep(w,16);
      }
    }
    assert.ok(w.polly.hp>0,'KO at '+room);
    if(room<4){assert.ok(w.passage);walk(w,7000);}
  }
  assert.ok(w.club.finished);
});

test('Guided landing after a successful jump cannot hit the same barrier',()=>{
  const w=createWorld();beginPunk(w,save,1,true,false,true);
  const r=w.punk!.rust!,p=w.polly;
  p.guided=true;
  r.jump=150;r.traffic.push({x:r.x+90,y:r.y,kind:0});
  for(let i=0;i<25;i++)rideStep(w,idle,16);
  assert.equal(r.jump,0);
  assert.equal(p.hp,p.maxHp);
  r.traffic.push({x:r.x+72,y:r.y,kind:0});
  rideStep(w,idle,16);
  assert.ok(p.hp<p.maxHp);
});
