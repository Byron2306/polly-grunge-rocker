import test from 'node:test';
import assert from 'node:assert/strict';
import {instruction,pressureScale,pulseWindow} from '../src/sim/coach.js';
import {createWorld} from '../src/sim/world.js';
import {createEnemy} from '../src/sim/enemies.js';
import {readiness} from '../src/sim/duo.js';
import {startHeavy} from '../src/sim/player.js';

test('guided pulse wraps at the loop and skips alternate double-time kicks',()=>{
  for(const ms of [0,140,485,625,79860,80000])assert.ok(pulseWindow(ms).on);
  for(const ms of [141,312.5,484,79999-140])assert.equal(pulseWindow(ms).on,false);
});
test('coach leads with positioning and adapts controls',()=>{
  const w=createWorld(),e=createEnemy('GLAM'),p=w.polly;
  w.enemies=[e];p.position={x:240,y:420};e.position={x:282,y:350};
  assert.equal(instruction(w,false),'MOVE UP');
  e.position.y=420;p.facing=1;
  assert.equal(instruction(w,true),'LIGHT HIT');
  assert.equal(instruction(w,false),'J HIT');
  const early=pressureScale(w);w.club.inside=true;
  assert.ok(early<pressureScale(w));
});
test('early input is accepted in assisted play only',()=>{
  const p=createWorld().polly;startHeavy(p);
  p.attack!.elapsedMs=readiness(p).left-250;
  assert.equal(readiness(p).canQueue,false);
  p.guided=true;assert.ok(readiness(p).canQueue);
});

import {jumpCue,rustState} from '../src/sim/rust.js';
test('jump call responds to closing speed and ignores repairs, other lanes and active jumps',()=>{
  const ride=rustState(3);ride.speed=46;
  ride.traffic=[{x:ride.x+290,y:ride.y,kind:1},{x:ride.x+260,y:ride.y+72,kind:0}];
  assert.equal(jumpCue(ride),false);
  ride.traffic.push({x:ride.x+290,y:ride.y,kind:0});
  assert.ok(jumpCue(ride));
  ride.jump=200;assert.equal(jumpCue(ride),false);
});
