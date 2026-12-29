import test from 'node:test';
import assert from 'node:assert/strict';
import {lineup} from '../src/music/fusion.js';
test('recruitment brings the instrument into the arrangement',()=>{
  assert.equal(String(lineup(false,false,true,true,true)),'false,false');
  assert.equal(String(lineup(true,false,true,true,true)),'true,false');
  assert.equal(String(lineup(true,true,true,true,true)),'true,true');
});
test('recording comparison and guest mutes are independent',()=>{
  assert.equal(String(lineup(true,true,false,true,true)),'false,false');
  assert.equal(String(lineup(true,true,true,false,true)),'false,true');
  assert.equal(String(lineup(true,true,true,true,false)),'true,false');
});
