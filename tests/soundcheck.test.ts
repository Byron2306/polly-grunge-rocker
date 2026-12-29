import test from 'node:test';
import assert from 'node:assert/strict';
import {guests,recording} from '../src/music/soundcheck.js';
test('each audition maps to a distinct arrangement on both hosts',()=>{
  for(const song of ['rent','chainsaw']){
    assert.equal(recording(song,'band'),song);
    assert.equal(recording(song,'host'),song);
    assert.equal(new Set(guests.map(([id])=>recording(song,id))).size,4);
    for(const id of ['black','death','prog'])assert.equal(recording(song,id),song+'-'+id);
  }
});
