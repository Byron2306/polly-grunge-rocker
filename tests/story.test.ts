import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {createRatHoleEncounter,updateEncounter} from '../src/sim/encounters.js';
import {clubStep,encore,enterClub} from '../src/sim/club.js';
import {parseSave,checkpoint,profile,resume} from '../src/sim/profile.js';
import {guitar,singer,stageStep} from '../src/sim/stage.js';
import {startHeavy,updatePolly} from '../src/sim/player.js';
const settings={voices:false,music:true,volume:.47};
const lessons={riff:false,reply:false};
const rest={moveX:0,moveY:0,lightPressed:false,heavyPressed:false,sprint:false,interactPressed:false};
function restored(node:number){
  const w=createWorld(),e=createRatHoleEncounter();w.jax.enabled=true;
  const data=parseSave(JSON.stringify(profile(node,settings,lessons)));
  resume(w,e,data);
  return {w,e,data};
}
test('all eight checkpoints restore the correct wave, members and settings',()=>{
  for(let i=0;i<=7;i++){
    const {w,e,data}=restored(i);
    assert.equal(checkpoint(w,e.stage),Math.min(6,i));
    assert.equal(data.settings.volume,.47);
    assert.equal(data.settings.voices,false);
    assert.equal(w.polly.hp,w.polly.maxHp);
    if(i<3)updateEncounter(w,e,1100);else clubStep(w,3300);
    assert.ok(w.enemies.length>0);
    assert.equal(guitar(w),i>=5);assert.equal(singer(w),i>=6);
    assert.equal(w.enemies.some(e=>e.boss),i>=6);
  }
});
test('malformed, mismatched and future backups are rejected',()=>{
  const p=profile(6,settings,lessons);
  for(const item of [{...p,node:4},{...p,version:4},{...p,roster:['jax','jax']},{...p,seats:{...p.seats,vocals:'jax'}},{...p,settings:{...settings,volume:3}},null]){
    let failed=false;try{parseSave(JSON.stringify(item));}catch{failed=true;}
    assert.ok(failed);
  }
});
test('story earns all five seats without a single lesson bonus',()=>{
  const w=createWorld();w.jax.enabled=true;enterClub(w);
  for(let i=1;i<=4;i++){
    clubStep(w,3300);
    assert.equal(w.club.round,i);
    for(const e of w.enemies){e.state='KO';e.hp=0;}
    clubStep(w,16);
    assert.equal(checkpoint(w,'E1'),3+i);
  }
  assert.equal(w.owned.join(','),'jax,dex,vix,finn');
  assert.ok(w.club.finished);
  assert.ok(!w.club.stage.reply&&!w.club.stage.riff);
  encore(w);assert.equal(checkpoint(w,'E1'),-1);
  assert.ok(!guitar(w)&&!singer(w));
  const solo=createWorld();enterClub(solo);assert.equal(checkpoint(solo,'E2'),-1);
});
test('Vix holds the lane and Finn interrupts a threat without player input',()=>{
  const {w}=restored(6);clubStep(w,3300);
  w.elapsedMs=6000;
  const a=w.enemies[0],b=w.enemies[1];
  a.position={x:350,y:420};b.state='THREATEN';
  const hp=a.hp;
  stepWorld(w,rest,16);
  assert.ok(a.hp<hp&&w.club.stage.guitarHits>0);
  assert.equal(b.state,'HURT');assert.ok(w.club.stage.interrupts>0);
});
test('one contact counts once, repeat and response earn shields and persist',()=>{
  const {w}=restored(6);clubStep(w,3300);
  for(let i=0;i<2;i++){
    w.polly.attack=null;updatePolly(w.polly,{...rest,lightPressed:true},16);
    w.polly.attack!.hitVictimIds.add('x');stageStep(w);stageStep(w);
    assert.equal(w.club.stage.riff,i===1);
  }
  startHeavy(w.polly);w.polly.attack!.hitVictimIds.add('y');stageStep(w);
  const saved=parseSave(JSON.stringify(profile(7,settings,w.club.stage)));
  assert.ok(saved.lessons.riff&&saved.lessons.reply);
  assert.ok(w.polly.invulnerableMs>=750);
});
