import test from 'node:test';
import assert from 'node:assert/strict';
import {profile,parseSave,resume,equip,recruit} from '../src/sim/profile.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {clubStep} from '../src/sim/club.js';
import {createRatHoleEncounter} from '../src/sim/encounters.js';
import {beginGig,gigStep} from '../src/sim/visitors.js';
import {stageStep} from '../src/sim/stage.js';
import {startHeavy} from '../src/sim/player.js';
import {AttackTokenPool} from '../src/sim/tokens.js';
const base=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:false});
const oldRoster=recruit(recruit(recruit(base,'iris'),'rook'),'sable');
const all=recruit(recruit(oldRoster,'blitz'),'lux');
const rest={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
test('version one tours migrate and reject duplicate, locked or wrong seats',()=>{
  const old=parseSave(JSON.stringify({...base,version:1}));
  assert.equal(old.version,3);
  assert.equal(old.lessons.riff,true);
  for(const fn of [()=>equip(old,'rook'),()=>equip(all,'dex'),()=>parseSave(JSON.stringify({...all,version:1})),()=>parseSave(JSON.stringify({...all,roster:[...base.roster,'iris','iris']}))]){
    let failed=false;try{fn();}catch{failed=true;}assert.ok(failed);
  }
  assert.equal(recruit(all,'rook').roster.length,10);
});
test('every seat pairing round-trips and can clear the finale',()=>{
  for(const d of ['jax','rook','blitz'])for(const g of ['vix','sable','iris','lux']){
    const w=createWorld();w.jax.enabled=true;w.tokens=new AttackTokenPool(1);
    resume(w,createRatHoleEncounter(),parseSave(JSON.stringify(equip(equip(all,d),g))));
    assert.equal(w.lineup.drums.id,d);assert.equal(w.lineup.rhythm,g);
    for(let i=0;i<4500&&w.polly.hp>0&&!w.club.finished;i++){
      const p=w.polly,e=w.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.abs(a.position.x-p.position.x)-Math.abs(b.position.x-p.position.x))[0];
      const dx=e?e.position.x-p.position.x:0,dy=e?e.position.y-p.position.y:0;
      const moveX=Math.abs(dx)>70||dx*p.facing<0?Math.sign(dx):0,moveY=Math.abs(dy)>12?Math.sign(dy):0;
      stepWorld(w,{...rest,moveX,moveY,heavyPressed:!!e&&!moveX&&!moveY&&!p.attack},16);clubStep(w,16);
    }
    assert.ok(w.club.finished);
    if(d!=='jax')assert.equal(w.jax.uses,0);
  }
});
test('Sable pins the lane while Iris waits for a heavy on convergence',()=>{
  for(const g of ['iris','sable']){
    const w=createWorld();w.jax.enabled=true;resume(w,createRatHoleEncounter(),equip(all,g));clubStep(w,3300);
    const e=w.enemies.find(e=>e.boss)!;e.position={x:250,y:420};
    stageStep(w);
    assert.equal(e.hp,g==='iris'?18:17.55);
    w.elapsedMs=500;stageStep(w);
    assert.equal(e.hp,g==='iris'?18:17.1);
    if(g==='iris'){
      w.elapsedMs=2200;w.club.stage.answer=0;startHeavy(w.polly);w.polly.attack!.hitVictimIds.add(e.id);
      stageStep(w);assert.equal(e.hp,15.75);
    }
  }
});
test('three auditions can be earned through inputs, idle attempts fail',()=>{
  for(const id of ['rook','sable','iris'] as const)for(const idle of [false,true]){
    const w=createWorld();beginGig(w,id);const a=w.gig!;
    for(let i=0;i<2000&&!a.done;i++){
      const t=(i+1)*16,foe=w.enemies[0],input={...rest};
      if(!idle){
        if(id==='rook')input.heavyPressed=foe?.state==='ATTACK'&&foe.archetypeTimerMs===96;
        if(id==='sable')input.heavyPressed=i%65===0;
        if(id==='iris'){input.lightPressed=t===2512||t===3600;input.heavyPressed=t===4704;}
      }
      stepWorld(w,input,16);gigStep(w,input,16);
    }
    assert.equal(a.done,true);assert.equal(a.won,!idle);assert.equal(w.owned.length,1);
  }
});

import {bandStep} from '../src/sim/band.js';
import {lesson} from '../src/sim/garage.js';
import {updatePolly} from '../src/sim/player.js';
test('R13 saves keep lessons and checkpoint through both new recruits and reject wrong seats',()=>{
  const old={...oldRoster,glam:2,workshop:{rig:'long',training:[lesson('iris')]}};
  const read=parseSave(JSON.stringify(old));
  const tour=equip(equip(recruit(recruit(read,'lux'),'blitz'),'lux'),'blitz');
  assert.equal(tour.glam,2);assert.deepEqual(tour.workshop,old.workshop);
  assert.equal(tour.seats.drums,'blitz');assert.equal(tour.seats.rhythm,'lux');
  assert.throws(()=>equip(read,'lux'));
  assert.throws(()=>parseSave(JSON.stringify({...tour,seats:{...tour.seats,drums:'lux'}})));
});
test('gallop and spotlight tryouts are winnable with player inputs, idle times out',()=>{
  for(const id of ['blitz','lux'] as const)for(const idle of [false,true]){
    const w=createWorld();beginGig(w,id);const a=w.gig!;
    for(let i=0;i<1800&&!a.done;i++){
      const t=(i+1)*16,input={...rest};
      if(!idle&&id==='blitz'){
        input.lightPressed=[2816,3120,4384].includes(t);input.heavyPressed=t===3744;
      }
      if(!idle&&id==='lux'){
        input.moveY=a.count%2?1:-1;
        input.lightPressed=w.polly.position.y<=375&&a.count%2===0;
        input.heavyPressed=w.polly.position.y>=460&&a.count%2===1;
      }
      stepWorld(w,input,16);gigStep(w,input,16);
    }
    assert.equal(a.done,true);assert.equal(a.won,!idle);
  }
});
function ready(d:string,g:string){
  const w=createWorld();w.jax.enabled=true;
  resume(w,createRatHoleEncounter(),equip(equip(all,d),g));clubStep(w,3300);
  const boss=w.enemies.find(e=>e.boss)!;w.enemies=[boss];
  boss.position={x:250,y:420};w.polly.position={x:205,y:420};
  return w;
}
test('Blitz sends three strikes and Pit Stop boosts only the last',()=>{
  for(const trained of [true,false]){
    const w=ready('blitz','vix');w.club.bass=false;
    if(trained)w.workshop.training.push(lesson('blitz'));
    for(let i=0;i<110;i++){w.elapsedMs=i*16;bandStep(w);}
    assert.equal(w.club.attacks.jax.hits,3);
    assert.equal(w.enemies[0].hp,trained?14.85:16.35);
  }
});
test('Lux can bounce a second hit off a lone boss after Mirror Ball training',()=>{
  for(const trained of [true,false]){
    const w=ready('jax','lux');
    if(trained)w.workshop.training.push(lesson('lux'));
    stageStep(w);assert.equal(w.enemies[0].hp,trained?15.9:16.9);
  }
});
test('two light contacts then heavy fire only matching rivalries with a cooldown',()=>{
  for(const [d,g,name] of [['blitz','lux','Hair War'],['rook','sable','Black Ice'],['jax','lux','']]){
    const w=ready(d,g),s=w.club.stage;
    s.strum=s.call=100000;
    function land(heavy=false){
      w.elapsedMs+=500;w.polly.attack=null;w.polly.state='IDLE';
      if(heavy)startHeavy(w.polly);else updatePolly(w.polly,{...rest,lightPressed:true},16);
      w.polly.attack!.hitVictimIds.add(w.enemies[0].id);stageStep(w);
    }
    land();stageStep(w);assert.equal(s.finishBy,0);
    land();const hp=w.enemies[0].hp;land(true);
    assert.equal(s.duelName,name);assert.equal(w.enemies[0].hp,Number((hp-(d==='rook'?3:d==='blitz'?1.75:0)).toFixed(2)));
    if(d==='blitz')assert.equal(w.polly.invulnerableMs,1550);
    const until=s.duelUntil;land();land();land(true);assert.equal(s.duelUntil,until);
  }
});
