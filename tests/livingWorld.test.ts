import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {enterClub} from '../src/sim/club.js';
import {startHeavy} from '../src/sim/player.js';
import {beginPunk} from '../src/sim/punk.js';
import {profile} from '../src/sim/profile.js';
import {beginGlam} from '../src/sim/glam.js';
import {sceneryStep} from '../src/sim/scenery.js';
import {crowdPose,layout} from '../src/render/livingWorld.js';
import {createEnemy} from '../src/sim/enemies.js';
import {cast} from '../src/sim/foes.js';

const save=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
test('every static tour set has a deck with support down to the floor',()=>{
  const w=createWorld();
  function verify(){
    const l=layout(w);
    assert.ok(l.deck<l.floor&&l.deck<360&&l.wing>150&&960-2*l.wing>150);
    assert.ok(l.air);
    assert.ok(l.floor<=350&&l.floor-l.deck>=22);
    assert.ok(Math.abs((540-l.height)+l.horizon*l.height/540-l.floor)<.01);
  }
  verify();enterClub(w);verify();
  for(let i=0;i<3;i++){beginGlam(w,save,i);verify()}
  for(const city of ['punk','rust','marrow','pines','seven','noise'] as const){
    for(let i=0;i<(city==='rust'?5:city==='punk'?3:4);i++){
      beginPunk(w,save,i,false,false,city);
      verify();sceneryStep(w);
      if(w.punk!.rust?.ride)assert.equal(w.club.scenery.props.length,0);
    }
  }
  for(let i=0;i<4;i++){beginPunk(w,save,i,false,true);w.punk!.secret=i;verify()}
});
test('crowd follows absolute beat through seeks, victory changes the pose',()=>{
  assert.equal(crowdPose(0,0,false),crowdPose(64,0,false));
  assert.notEqual(crowdPose(.5,0,true),crowdPose(.5,0,false));
});
test('a heavy only breaks props in range on active frames and leaves the gold amp alone',()=>{
  const w=createWorld();beginPunk(w,save,0);w.club.delay=0;
  sceneryStep(w);const [near,far]=w.club.scenery.props;
  const p=w.polly;p.position={x:near.x-50,y:near.y};p.facing=1;
  startHeavy(p);sceneryStep(w);assert.equal(near.broken,undefined);
  const idle={moveX:0,moveY:0,lightPressed:false,heavyPressed:false,sprint:false,interactPressed:false};
  for(let i=0;i<35;i++)stepWorld(w,idle,16);
  assert.ok(near.broken);assert.equal(far.broken,undefined);assert.ok(w.punk!.amp);
  const stamp=near.broken;sceneryStep(w);assert.equal(near.broken,stamp);
  w.punk!.room=1;sceneryStep(w);assert.equal(w.club.scenery.props[0].broken,undefined);
});
test('launched bodies and active boss attacks smash scenery, warnings cannot',()=>{
  const w=createWorld();sceneryStep(w);const [a,b]=w.club.scenery.props;
  const e=createEnemy('PUNK');w.enemies=[e];e.position={x:a.x,y:a.y};
  e.velocity.x=100;e.state='KNOCKBACK';sceneryStep(w);assert.equal(a.broken,0);
  cast(e,'suds');e.boss=true;e.position={x:b.x,y:b.y};e.state='THREATEN';
  sceneryStep(w);assert.equal(b.broken,undefined);
  e.state='ATTACK';sceneryStep(w);assert.equal(b.broken,0);
});
