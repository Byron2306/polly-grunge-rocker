import test from 'node:test';
import assert from 'node:assert/strict';
import {profile,parseSave,resume,equip,recruit} from '../src/sim/profile.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {clubStep} from '../src/sim/club.js';
import {createRatHoleEncounter} from '../src/sim/encounters.js';
import {stageStep} from '../src/sim/stage.js';
const base=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:false});
const all=recruit(recruit(recruit(base,'iris'),'rook'),'sable');
const rest={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
import {beat,judge,moves,lesson,rigs,type Musician} from '../src/sim/garage.js';
import {bandStep,CONTACT} from '../src/sim/band.js';
import {startHeavy,updatePolly} from '../src/sim/player.js';
function tour(ids:Musician[],d='jax',g='vix'){
  const s=equip(equip(all,d),g);
  s.workshop.training=ids.map(lesson);
  const w=createWorld();w.jax.enabled=true;
  resume(w,createRatHoleEncounter(),parseSave(JSON.stringify(s)));
  clubStep(w,3300);
  const e=w.enemies.find(x=>x.boss)!;w.enemies=[e];e.position={x:w.polly.position.x+60,y:w.polly.position.y};
  return {w,e};
}
test('each chart requires the correct notes in the answer bar',()=>{
  for(const [, ,pattern] of Object.values(moves))for(let i=0;i<4;i++){
    const t=beat*(i+4);
    assert.ok(judge(pattern,i,pattern[i],t));
    assert.ok(!judge(pattern,i,pattern[i],t+216));
    assert.ok(!judge(pattern,i,pattern[i]==='J'?'K':'J',t));
  }
});
test('v2 migrates with stock gear, invalid lessons and rigs fail',()=>{
  const s=profile(0,base.settings,{riff:false,reply:false});
  assert.equal(parseSave(JSON.stringify({...all,version:2,workshop:undefined})).workshop.rig,'stock');
  for(const workshop of [{rig:'bad',training:[]},{rig:'stock',training:[lesson('iris')]},{rig:'stock',training:[lesson('jax'),lesson('jax')]}]){
    let failed=false;try{parseSave(JSON.stringify({...s,workshop}));}catch{failed=true;}assert.ok(failed);
  }
});
test('heavy variants survive restore, guard activates on contact',()=>{
  for(const rig of ['short','long','stock'] as const){
    const {w,e}=tour(['polly']);w.workshop.rig=rig;
    stepWorld(w,{...rest,heavyPressed:true},16);
    const a=w.polly.attack!.definition;
    assert.equal(a.rangeX,rigs[rig].rangeX);assert.equal(a.recoveryMs,rigs[rig].recoveryMs);
    w.club.stage.call=99999;stepWorld(w,rest,301);
    assert.ok(e.hp<18);assert.ok(w.polly.invulnerableMs>=600);
  }
});
test('drum and bass techniques only boost their own hits after reload',()=>{
  for(const [id,damage] of [['jax',2],['rook',1.75],['dex',3.5],['bench',.75]] as const){
    const {w,e}=tour([id==='bench'?'jax':id],id==='bench'||id==='rook'?'rook':'jax');
    const gun=w.club.attacks[id==='dex'?'bass':'jax'];
    gun.hits=id==='dex'?2:1;
    gun.shot={target:e.id,start:0,x:0,y:0,tx:0,ty:0,hit:0,ko:false,second:id==='rook'||id==='bench'};
    w.elapsedMs=CONTACT;bandStep(w);assert.equal(gun.damage,damage);
  }
});
test('Frostbite, Odd orbit, Ripcord and Howl back change their live cues',()=>{
  for(const id of ['sable','iris','vix','finn'] as const){
    const {w,e}=tour([id],'jax',id==='finn'?'vix':id);
    const s=w.club.stage;w.elapsedMs=2200;
    if(id==='vix'){s.lights=1;s.nextLight=3000;updatePolly(w.polly,{...rest,lightPressed:true},16);}
    if(id==='finn'){s.strum=5000;startHeavy(w.polly);}
    w.polly.attack?.hitVictimIds.add(e.id);stageStep(w);
    if(id==='sable')assert.equal(s.pulses,3);
    if(id==='iris')assert.equal(s.weakUntil,4100);
    if(id==='vix')assert.equal(e.hp,15.75);
    if(id==='finn')assert.equal(e.hp,16);
  }
});
