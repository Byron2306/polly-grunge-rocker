import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSave,profile} from '../src/sim/profile.js';
import {ledger,stampMarrow} from '../src/sim/road.js';
import {beginPunk} from '../src/sim/punk.js';
import {deathStep,patterns} from '../src/sim/ossuary.js';
import {walk} from '../src/sim/passage.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {loadout} from '../src/sim/roster.js';

const old=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
old.glam=old.road.punk=3;
const idle={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
function start(room:number){
  const w=createWorld();
  beginPunk(w,old,room,true,false,'marrow');
  w.lineup=loadout(['rook'],'sable');w.owned.push('rook','sable');
  return w;
}
test('R18 saves migrate, Rust gates the district and rewards pay exactly once',()=>{
  assert.equal(stampMarrow(old,1),old);
  const s=parseSave(JSON.stringify({...old,road:{rust:5,punk:3,patch:false,benefit:false}}));
  assert.equal(s.road.marrow,0);assert.equal(stampMarrow(s,2),s);
  let next=s;
  for(let i=1;i<=4;i++){
    next=stampMarrow(next,i);
    assert.equal(stampMarrow(next,i),next);
    assert.equal(parseSave(JSON.stringify(next)).road.marrow,i);
  }
  assert.equal(ledger(next).cash-ledger(s).cash,240);
  assert.equal(ledger(next).rep-ledger(s).rep,40);
  assert.throws(()=>parseSave(JSON.stringify({...old,road:{...old.road,marrow:1}})));
  assert.throws(()=>parseSave(JSON.stringify({...next,road:{...next.road,marrow:5}})));
});
test('chapel lets a player correct a mistake and rewards the downbeat',()=>{
  const w=start(2),d=w.punk!.death!;
  w.club.delay=0;
  deathStep(w,{...idle,heavyPressed:true},16);
  assert.equal(d.errors,1);assert.equal(d.index,0);
  for(const row of patterns){
    for(const key of row){
      w.songMs=625*d.index;
      deathStep(w,{...idle,lightPressed:key==='J',heavyPressed:key==='K'},16);
    }
  }
  assert.equal(d.perfect,12);
  assert.equal(d.cue,'duet');
  w.elapsedMs+=4800;deathStep(w,idle,16);assert.equal(w.passage?.to,'organ');
});
test('red lanes hurt, cyan lanes shelter, and a sealed boss cannot be skipped',()=>{
  for(const room of [0,1,3]){
    const w=start(room),hp=w.polly.hp;
    w.elapsedMs=13000;w.songMs=4010;deathStep(w,idle,13000);
    assert.equal(w.punk!.lane,420);
    w.elapsedMs+=1000;deathStep(w,idle,1000);
    assert.equal(w.polly.hp,room===1?hp:hp-2);
    if(room===3){
      w.enemies.forEach(e=>e.hp=0);deathStep(w,idle,16);
      assert.equal(w.enemies[0].hp,24);assert.equal(w.club.finished,false);
    }
  }
});
test('the whole Ossuary can be beaten with movement and attacks with music muted',()=>{
  const w=start(0);
  for(let room=0;room<4;room++){
    assert.equal(w.punk!.room,room);
    const d=w.punk!.death!;
    for(let frame=0;frame<6500&&!w.club.finished&&!w.passage&&w.polly.hp;frame++){
      const p=w.polly,e=w.enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp)[0];
      const dx=e?e.position.x-p.position.x:0,dy=e?e.position.y-p.position.y:0;
      const key=patterns[d.round]?.[d.index];
      const input={...idle,moveX:Math.abs(dx)>48?Math.sign(dx):0,moveY:Math.abs(dy)>10?Math.sign(dy):0,
        lightPressed:room===2?key==='J'&&frame%18===0:frame%30===0,
        heavyPressed:room===2?key==='K'&&frame%18===0:frame%30===15};
      stepWorld(w,input,16);deathStep(w,input,16);
    }
    assert.ok(w.polly.hp>0,'KO at '+room);
    if(room<3){assert.ok(w.passage);walk(w,7000);}
    else {assert.equal(d.ward,0);assert.ok(d.broken>=2);}
  }
  assert.ok(w.club.finished);
});
