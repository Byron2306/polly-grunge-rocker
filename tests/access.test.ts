import test from 'node:test';
import assert from 'node:assert/strict';
import {guideHints,access,actions,assign,axis,calibrated,defaults,estimate,gameHints,inputMode,mapped,options,standard} from '../src/platform/access.js';

test('settings reject conflicting or reserved controls and clamp persisted values',()=>{
  assert.equal(actions.length,standard.length);
  assert.equal(actions.length,defaults.length);
  assert.deepEqual(options({pad:standard.map(()=>1)}).pad,standard);
  assert.deepEqual(options({pad:[9,...standard.slice(1)]}).pad,standard);
  assert.deepEqual(options({keys:['Escape',...defaults.slice(1)]}).keys,defaults);
  assert.equal(options({delay:800}).delay,350);
  assert.equal(options({size:NaN}).size,100);
  assert.equal(options(null).contrast,false);
});
test('remap swaps controls, clears old bindings and follows active device',()=>{
  try{
    assign(access.keys,5,'KeyK');
    assert.equal(mapped('KeyK'),'KeyJ');
    assert.equal(gameHints('J / K'),'K / J');
    assign(access.keys,5,'KeyU');
    assert.equal(mapped('KeyK'),'');
    assert.equal(mapped('KeyU'),'KeyJ');
    inputMode.pad=true;
    assert.equal(gameHints('J / K'),'X / Y');
  }finally{Object.assign(access,options());inputMode.pad=false;}
});
test('stick dead zone preserves full travel and scales intermediate steps',()=>{
  assert.equal(axis(.15),0);
  assert.equal(axis(-1),-1);
  assert.ok(Math.abs(axis(.6,.2)-.5)<.001);
});
test('sync ignores outliers and refuses inconsistent or short takes',()=>{
  assert.equal(estimate([84,80,85,88,83,82,330]),84);
  assert.equal(estimate([10,10,10]),undefined);
  assert.equal(estimate([-300,-180,-90,0,100,220,290]),undefined);
});
test('offset accounts for playback speed and wraps at loop boundaries',()=>{
  try{
    assert.equal(calibrated(0),0);
    access.delay=100;
    assert.equal(calibrated(180,.8),100);
    assert.equal(calibrated(60,1,1000),960);
    access.delay=-100;
    assert.equal(calibrated(960,1,1000),60);
  }finally{access.delay=0;}
});
test('help tracks dodge, transport and swapped movement keys without recursive replacement',()=>{
  try{
    assign(access.keys,7,'KeyZ');
    assign(access.keys,12,'KeyM');
    assign(access.keys,0,'KeyK');
    assert.equal(guideHints('WASD Space P M K'),'W K S D Z M P A');
    inputMode.pad=true;
    assert.equal(guideHints('WASD Space P M K'),'Left stick A LB RT Y');
  }finally{Object.assign(access,options());inputMode.pad=false;}
});
