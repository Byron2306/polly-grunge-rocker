import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSave,profile} from '../src/sim/profile.js';
import {ledger,stampPines} from '../src/sim/road.js';
import {beginPunk} from '../src/sim/punk.js';
import {winterStep,bells,curtainX} from '../src/sim/frost.js';
import {walk} from '../src/sim/passage.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {loadout} from '../src/sim/roster.js';
import {winterVoice,winterHall} from '../src/music/winter.js';

const old=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
old.glam=old.road.punk=3;old.road.rust=5;
const idle={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
function start(room:number){
  const w=createWorld();
  beginPunk(w,old,room,true,false,'pines');
  w.lineup=loadout(['rook'],'sable');w.owned.push('rook','sable');
  return w;
}
test('R19 migration preserves prior stops and both encores survive save and reload',()=>{
  assert.equal(stampPines(old,1,0),old);
  const s=parseSave(JSON.stringify({...old,road:{rust:5,marrow:4,punk:3,patch:true,benefit:true}}));
  assert.equal(s.road.pines,0);assert.equal(stampPines(s,2,0),s);
  for(const choice of [1,2]){
    let next=s;
    for(let i=1;i<=4;i++){
      next=stampPines(next,i,choice);
      assert.equal(stampPines(next,i,choice),next);
      const check=parseSave(JSON.stringify(next));
      assert.equal(check.road.pines,i);
      assert.equal(check.road.encore,i<3?0:choice);
    }
    assert.equal(ledger(next).cash-ledger(s).cash,240);
    assert.equal(ledger(next).rep-ledger(s).rep,40);
    assert.throws(()=>parseSave(JSON.stringify({...next,road:{...next.road,encore:0}})));
  }
  assert.throws(()=>parseSave(JSON.stringify({...old,road:{...old.road,pines:1}})));
});
test('tape heals inside, live counters outside, veil crosses both ways',()=>{
  for(const choice of [1,2]){
    const w=start(3),f=w.punk!.winter!;
    f.choice=choice;w.polly.hp-=3;
    const hp=w.polly.hp;
    winterStep(w,{...idle,interactPressed:true},16);
    w.songMs=3900;w.elapsedMs=3900;winterStep(w,idle,16);
    assert.ok(f.watch);
    if(choice===2)w.polly.position.x+=140;
    w.elapsedMs=5010;winterStep(w,idle,16);
    assert.equal(w.polly.hp,hp+(choice===1?2:0));
    assert.equal(w.enemies[0].hp,choice===2?50:54);
  }
  assert.equal(curtainX(-1,850),0);assert.equal(curtainX(1,2850),0);
});
test('both Frostmere routes beatable with inputs alone and no audio clock',()=>{
 for(const choice of [1,2]){
  const w=start(0);
  for(let room=0;room<4;room++){
    assert.equal(w.punk!.room,room);
    const f=w.punk!.winter!;
    for(let frame=0;frame<6000&&!w.club.finished&&!w.passage&&w.polly.hp;frame++){
      const p=w.polly,e=w.enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp)[0];
      const [x,y]=room===1&&bells[f.next]?bells[f.next]:[e?.position.x??p.position.x,e?.position.y??p.position.y];
      const dx=x-p.position.x,dy=y-p.position.y;
      const input={...idle,moveX:Math.abs(dx)>40?Math.sign(dx):0,moveY:Math.abs(dy)>10?Math.sign(dy):0,
        lightPressed:room===2?choice===1:frame%30===0,heavyPressed:room===2?choice===2:frame%30===15};
      stepWorld(w,input,16);winterStep(w,input,16);
    }
    assert.ok(w.polly.hp>0,'KO at '+room);
    if(room===1)assert.equal(f.next,3);
    if(room>=2)assert.equal(f.choice,choice);
    if(room<3){assert.ok(w.passage);walk(w,7000);}
  }
  assert.ok(w.club.finished);
 }
});
test('winter organ and plucks keep silence before onset and decay inside the loop',()=>{
 for(const pluck of [true,false]){
  const a=new Float32Array(80000);
  winterVoice(a,4000,64000,[12,15,19],pluck,0);winterHall(a,false);
  assert.ok(a.slice(0,4000).every(v=>v===0));
  assert.ok(a.some(v=>v>.02));assert.ok(a.every(Number.isFinite));
  assert.ok(Math.abs(a.at(-1)!)<.001);
 }
});
