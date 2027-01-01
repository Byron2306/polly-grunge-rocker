import test from 'node:test';
import assert from 'node:assert/strict';
import { TouchController, mergePlayerIntents } from '../src/input/touch.js';

test('touch controller clamps movement and consumes combat edges once', () => {
  const touch = new TouchController();
  touch.setMove(2, -2);
  touch.setSprint(true);
  touch.pressLight();
  const first = touch.consumeIntent();
  assert.equal(first.moveX, 1);
  assert.equal(first.moveY, -1);
  assert.equal(first.sprint, true);
  assert.equal(first.lightPressed, true);
  const second = touch.consumeIntent();
  assert.equal(second.lightPressed, false);
  assert.equal(second.moveX, 1);
});

test('keyboard and touch intents merge into one player contract', () => {
  const merged = mergePlayerIntents(
    { moveX:-1, moveY:0, sprint:false, lightPressed:false, heavyPressed:true, interactPressed:false },
    { moveX:0.5, moveY:1, sprint:true, lightPressed:true, heavyPressed:false, interactPressed:true },
  );
  assert.equal(merged.moveX, -0.5);
  assert.equal(merged.moveY, 1);
  assert.equal(merged.sprint, true);
  assert.equal(merged.lightPressed, true);
  assert.equal(merged.heavyPressed, true);
  assert.equal(merged.interactPressed, true);
});

import { stickVector } from '../src/input/touchUi.js';

test('thumb drift, lane assist, diagonal limits and sprint hysteresis',()=>{
  assert.deepEqual(stickVector(.05,.07,true),{x:0,y:0,outer:false});
  assert.equal(stickVector(.64,.06,false).y,0);
  assert.equal(stickVector(.01,-.7,false).x,0);
  const v=stickVector(4,-3,false);
  assert.equal(v.x,.8);
  assert.ok(Math.abs(v.y+.6)<1e-9);
  assert.equal(v.outer,true);
  assert.equal(stickVector(.8,0,false).outer,false);
  assert.equal(stickVector(.8,0,true).outer,true);
  assert.equal(stickVector(.7,0,true).outer,false);
});
