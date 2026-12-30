import test from 'node:test';
import assert from 'node:assert/strict';
import {channel,level,nextPhrase,pairs,parts,Live} from '../src/music/live.js';

test('every lineup selects exactly one recording per channel',()=>{
  assert.equal(pairs.length,12);
  for(const p of pairs){
    const playing=parts.filter(id=>level(id,p));
    assert.deepEqual(playing.map(channel).sort(),[0,1,2,3]);
    assert.deepEqual(playing.slice(2),['lead','bass']);
  }
});
test('playing Rook and Sable removes both original tracks',()=>{
  assert.deepEqual(parts.filter(id=>level(id,pairs[5])),['rook','sable','lead','bass']);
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
  const l=new Live();l.queue(pairs[5]);l.seek(95);l.pause();
  assert.equal(l.time,15);assert.equal(l.current.kit,'rook');assert.equal(l.current.guitar,'sable');
});

import {setlist,bars,barTime,chemistry,signature,trading,type Song} from '../src/music/chemistry.js';
test('all five hosts stay on the 80 second grid with their own phrase length',()=>{
  for(const id of Object.keys(setlist) as Song[]){
    assert.equal(bars(id)*barTime(id),80);
    assert.equal(nextPhrase(3,barTime(id)*4),setlist[id].bpm===192?5:10);
    assert.equal(nextPhrase(79.8,barTime(id)*4),80);
  }
});
test('only the two rival pairs open drum first and all duets have separate kit and guitar clips',()=>{
  const ids=new Set<string>(),names=new Set<string>();
  for(const p of pairs){
    const rival=(p.kit==='rook'&&p.guitar==='sable')||(p.kit==='blitz'&&p.guitar==='lux');
    assert.equal(chemistry(p).feud,rival);
    names.add(chemistry(p).name);
    assert.deepEqual(trading(p),rival?['kit','guitar','duet']:['guitar','kit','duet']);
    assert.deepEqual(signature(p,'duet').map(c=>c.strip),[1,0]);
    for(const type of ['kit','guitar','bass','lead','duet'] as const){
      for(const c of signature(p,type)){
        assert.ok(c.slot>=0&&c.slot<(c.bank==='breaks'?19:14));
        ids.add(c.bank+c.slot);
      }
    }
  }
  assert.equal(names.size,12);
  assert.equal(ids.size,33);
});
