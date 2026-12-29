import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parsePatternMapJson} from '../src/music/patternMap/load.js';
import {positionAt} from '../src/music/patternMap/query.js';
import {judgeImpact} from '../src/music/rehearsal.js';

const map=parsePatternMapJson(readFileSync('data/pattern-maps/chainsaw.json','utf8'));
test('Chainsaw rehearsal uses the 64-bar host and exact section boundaries',()=>{
  assert.equal(map.durationMs,80000);
  assert.equal(map.sections.length,10);
  assert.equal(positionAt(map,5000).sectionId,'verse1');
  assert.equal(positionAt(map,79999).beatIndex,255);
});
test('Every band lock includes the three playing rhythm roles',()=>{
  assert.equal(map.alignments.length,212);
  for(const a of map.alignments){
    for(const role of ['DRUMS','BASS','RHYTHM_GUITAR']){
      assert.ok(a.eventIds.some(id=>id.startsWith(role+'-')));
    }
  }
});
test('Impact timing accepts either side of loop and rejects near misses',()=>{
  assert.equal(judgeImpact(map,79960,true),'BAND LOCK');
  assert.equal(judgeImpact(map,65,false),'IN TIME');
  assert.equal(judgeImpact(map,66,false),'LATE');
  assert.equal(judgeImpact(map,79930,true),'EARLY');
});
test('A drum cue alone cannot trigger a heavy band lock',()=>{
  const beat=map.layers.DRUMS.events.find(e=>!map.alignments.some(a=>a.startMs===e.startMs));
  assert.ok(beat);
  assert.equal(judgeImpact(map,beat.startMs,false),'IN TIME');
  assert.notEqual(judgeImpact(map,beat.startMs,true),'BAND LOCK');
});

import {clock} from '../src/music/rehearsal.js';
import {rivalFrame} from '../src/render/actorPresenter.js';
test('Player displays elapsed seconds and minutes',()=>{
  assert.equal(clock(0),'00:00');
  assert.equal(clock(59.99),'00:59');
  assert.equal(clock(80),'01:20');
});
test('Rivals have independent walk and combat frames',()=>{
  for(const [row,id] of ['glam','punk','prog'].entries()){
    assert.deepEqual([0,115,230,345].map(t=>rivalFrame(id+'.walk',t)),[1,2,3,2].map(n=>n+row*6));
    assert.equal(rivalFrame(id+'.threaten',0),row*6+4);
    assert.equal(rivalFrame(id+'.attack',0),row*6+5);
  }
  assert.equal(rivalFrame('polly.walk',0),null);
});
test('Rent runs for 32 bars and each band lock lands on a mapped pulse',()=>{
  const rent=parsePatternMapJson(readFileSync('data/pattern-maps/rent.json','utf8'));
  assert.equal(rent.durationMs,80000);
  assert.equal(rent.layers.DRUMS.events.length,128);
  assert.equal(rent.alignments.length,84);
  for(const lock of rent.alignments)assert.equal(judgeImpact(rent,lock.startMs,false),'IN TIME');
});
