import test from 'node:test';
import assert from 'node:assert/strict';
import {channel,level,nextPhrase,pairs,parts,Live} from '../src/music/live.js';

test('every lineup selects exactly one recording per channel',()=>{
  assert.equal(pairs.length,6);
  for(const p of pairs){
    const playing=parts.filter(id=>level(id,p));
    assert.deepEqual(playing.map(channel).sort(),[0,1,2,3]);
    assert.deepEqual(playing.slice(2),['lead','bass']);
  }
});
test('playing Rook and Sable removes both original tracks',()=>{
  assert.deepEqual(parts.filter(id=>level(id,pairs[4])),['rook','sable','lead','bass']);
  for(const a of pairs)for(const b of pairs){
    const delta=parts.filter(id=>level(id,a)!==level(id,b));
    assert.equal(delta.length,2*Number(a.kit!==b.kit)+2*Number(a.guitar!==b.guitar));
  }
});
test('four bar switches stay aligned at the loop seam',()=>{
  assert.equal(nextPhrase(1),10);assert.equal(nextPhrase(9.99),20);
  assert.equal(nextPhrase(79.3),80);assert.equal(nextPhrase(80.1),90);
});
test('pause and seek keep the selected pair even without an active clock',()=>{
  const l=new Live();l.queue(pairs[4]);l.seek(95);l.pause();
  assert.equal(l.time,15);assert.equal(l.current.kit,'rook');assert.equal(l.current.guitar,'sable');
});
