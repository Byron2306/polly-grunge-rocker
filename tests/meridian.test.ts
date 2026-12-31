import {group,measure} from '../src/music/seven.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSave,profile} from '../src/sim/profile.js';
import {ledger,stampSeven} from '../src/sim/road.js';
import {beginPunk} from '../src/sim/punk.js';
import {meridianStep,password} from '../src/sim/meridian.js';
import {walk} from '../src/sim/passage.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {loadout} from '../src/sim/roster.js';

const old=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
old.glam=old.road.punk=3;old.road.rust=5;old.road.marrow=4;
const idle={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
function start(room:number){
  const w=createWorld();
  beginPunk(w,old,room,true,false,'seven');
  w.lineup=loadout(['rook'],'iris');w.owned.push('rook','iris');
  return w;
}
test('Frostmere migration, sequential rewards and replay protection',()=>{
  assert.equal(stampSeven(old,1),old);
  const s=parseSave(JSON.stringify({...old,road:{...old.road,seven:undefined,pines:4,encore:2}}));
  assert.equal(s.road.seven,0);assert.equal(stampSeven(s,2),s);
  let next=s;
  for(let i=1;i<=4;i++){
    next=parseSave(JSON.stringify(stampSeven(next,i)));
    assert.equal(next.road.seven,i);assert.equal(next.road.encore,2);
    assert.equal(stampSeven(next,i),next);
  }
  assert.equal(ledger(next).cash,ledger(s).cash+240);
  assert.equal(ledger(next).rep,ledger(s).rep+40);
});
test('the conducting cue shifts with the score and can be countered',()=>{
  for(const [at,split] of [[0,7],[20000,5],[30000,11]]){
    const w=start(3),m=w.punk!.prog!;
    meridianStep(w,{...idle,interactPressed:true},16);
    w.songMs=at+split*156.25-1;meridianStep(w,idle,16);assert.equal(m.lock,false);
    w.songMs+=20;meridianStep(w,idle,16);assert.equal(m.lock,true);
    assert.ok(group(at).startsWith(String(split)));
    w.songMs=at+2200;meridianStep(w,{...idle,heavyPressed:true},16);
    assert.equal(m.lock,false);assert.equal(w.enemies[0].hp,48);assert.equal(m.cue,'duet');
  }
});
test('all Meridian rooms with inputs alone and no music clock',()=>{
  const w=start(0);
  for(let room=0;room<4;room++){
    assert.equal(w.punk!.room,room);
    const m=w.punk!.prog!;
    for(let i=0;i<6000&&!w.club.finished&&!w.passage&&w.polly.hp;i++){
      const p=w.polly,e=w.enemies.filter(e=>e.hp>0).sort((a,b)=>a.hp-b.hp)[0];
      const [x,y]=room===2&&m.signal<3?[[320,460],[700,378],[490,420]][m.signal]:[e?.position.x??p.position.x,e?.position.y??p.position.y];
      const dx=x-p.position.x,dy=y-p.position.y;
      const counter=m.lock&&m.clock%2500>=2100;
      const input={...idle,moveX:Math.abs(dx)>38?Math.sign(dx):0,moveY:Math.abs(dy)>10?Math.sign(dy):0,
        lightPressed:room===1?i%18===0&&password[m.notes]==='J':!!e&&Math.abs(dx)<105&&i%30===0,
        heavyPressed:counter?true:room===1?i%18===0&&password[m.notes]==='K':!!e&&Math.abs(dx)<105&&i%30===15};
      stepWorld(w,input,16);meridianStep(w,input,16);
    }
    assert.ok(w.polly.hp>0,'KO at '+room);
    if(room===1)assert.equal(m.notes,7);
    if(room===2)assert.equal(m.signal,3);
    if(room<3){assert.ok(w.passage);walk(w,7000);}
  }
  assert.ok(w.club.finished);
});
test('Sonoris displays 72 actual measures, with the last bar rolling into the first',()=>{
  assert.equal(measure(0),'1 / 72   •   7/8');
  assert.equal(measure(1093.75),'2 / 72   •   9/8');
  assert.equal(measure(79999),'72 / 72   •   9/8');
  assert.equal(measure(80000),measure(0));
});
