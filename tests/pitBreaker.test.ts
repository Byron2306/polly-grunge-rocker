import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {createEnemy,updateEnemy,windup} from '../src/sim/enemies.js';
import {act,pressure,threatZones,OPEN_MS} from '../src/sim/headliners.js';
import {cast,fighters,type FoeId} from '../src/sim/foes.js';
import {startHeavy} from '../src/sim/player.js';
import {glamStep} from '../src/sim/glam.js';

const idle={moveX:0,moveY:0,sprint:false,lightPressed:false,heavyPressed:false,interactPressed:false};
function stage(){
  const w=createWorld(),p=w.polly,e=createEnemy('GLAM');
  w.enemies=[e];p.position={x:390,y:420};e.position={x:440,y:420};
  e.state='THREATEN';e.hp=e.maxHp=42;
  return {w,p,e};
}
test('committed backhand can be crossed without an invisible hit behind the shoulder',()=>{
  for(const x of [390,490]){
    const {w,p,e}=stage();p.position.x=x;
    e.archetypeTimerMs=windup(e)-5;
    stepWorld(w,idle,16);
    assert.equal(e.facing,-1);assert.equal(e.state,'ATTACK');
    assert.equal(p.hp,x===390?11.3:12);
  }
});
test('a denied attack cannot fire later without another warning',()=>{
  const {w,p,e}=stage();
  w.tokens.acquire('one','NORMAL');w.tokens.acquire('two','NORMAL');
  e.archetypeTimerMs=windup(e)-5;
  const tick=()=>updateEnemy(e,{polly:p,seed01:.5,tokens:w.tokens},16);
  tick();w.tokens.clear();tick();
  assert.equal(e.state,'THREATEN');assert.equal(e.archetypeTimerMs,16);
});
test('all district hit zones stay inside their warning envelope through both phases',()=>{
  for(const id of Object.keys(fighters) as FoeId[])for(const hp of [66,33,15])for(const cycle of [0,1]){
    const {e}=stage();cast(e,id);e.hp=hp;e.maxHp=66;
    Object.assign(e.foe!,{start:440,x:355,y:416,rage:hp<=33,cycle});
    const warn=threatZones(e,false);
    e.state='ATTACK';
    for(let i=0;i<40;i++){
      e.archetypeTimerMs=i* fighters[id].active/40;
      for(const z of threatZones(e,false))for(const dx of [-z.w,0,z.w])for(const dy of [-z.h,z.h])
        assert.ok(warn.some(v=>Math.abs(z.x+dx-v.x)<=v.w+.001&&Math.abs(z.y+dy-v.y)<=v.h+.001),id);
    }
  }
});
test('break releases tokens, rewards follow-ups once per swing, and wears off',()=>{
  const {w,p,e}=stage();e.boss=true;e.pressure=5;e.tokenOwned=w.tokens.acquire(e.id,'NORMAL');
  startHeavy(p);p.attack!.elapsedMs=290;stepWorld(w,idle,16);
  assert.equal(e.pressure,0);assert.equal(e.openUntil,w.elapsedMs+OPEN_MS);
  assert.equal(w.tokens.totalCount,0);assert.equal(e.hp,39.2);
  p.hitstopMs=0;startHeavy(p);p.attack!.elapsedMs=290;
  stepWorld(w,idle,16);stepWorld(w,idle,16);
  assert.ok(Math.abs(e.hp-35.4)<.001);assert.equal(e.pressure,0);
  for(let i=0;i<90;i++)stepWorld(w,idle,16);
  assert.notEqual(e.state,'HURT');
});
test('a counter breaks Vice before the downbeat without a phantom lane hit',()=>{
  const {w,p,e}=stage();e.boss=e.vice=true;e.pressure=2;
  w.glam={room:2,lane:420,left:0,locked:true,guard:false,flash:0,phase:2490,clock:2490,warning:1,hits:0};
  startHeavy(p);p.attack!.special='counter';pressure(w,e,p.attack!,'THREATEN');
  glamStep(w,16);assert.equal(w.glam.locked,false);assert.equal(p.hp,12);
});
test('phase two creates a gap in Vale’s rush and a cross on Ylva’s lance',()=>{
  const {e}=stage();e.boss=true;e.vale=true;e.kind='PUNK';
  assert.equal(threatZones(e,false).length,1);
  e.hp=20;assert.ok(threatZones(e,false).every(z=>Math.abs(z.y-420)>z.h));
  e.vale=false;e.ylva=true;e.kind='GLAM';assert.equal(threatZones(e,false).length,2);
  cast(e,'voss');assert.equal(act(e),3);
});
