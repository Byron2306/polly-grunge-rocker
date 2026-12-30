import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,cast,changeBond,decideJam,simulate,readShelf,voices,courses} from '../src/music/jam.js';
import {learning,bond} from '../src/sim/learning.js';
import {kits,guitars} from '../src/music/chemistry.js';

const duo={kit:'rook',guitar:'sable'};
test('rehearsal tensions ebb and trust grows separately from the tour',()=>{
  const tour=learning(),s=setup('glam',duo,tour);
  assert.equal(decideJam(s,0).mode,'trade');
  simulate(s,'trade');
  assert.equal(bond(s.data,'rook','sable').tension,74);
  changeBond(s,85,5);
  assert.equal(decideJam(s,3).mode,'anticipate');
  simulate(s,'anticipate');
  assert.equal(bond(s.data,'rook','sable').trust,90);
  assert.deepEqual(tour,learning());
});
test('each musician can take or relinquish the spotlight',()=>{
  const seen=new Set<string>();
  for(const kit of kits)for(const guitar of guitars){
    const s=setup('punk',{kit,guitar});
    for(const id of cast(s.pair))s.drive[id]=0;
    assert.equal(decideJam(s,2).mode,'hold');
    for(const id of cast(s.pair)){
      seen.add(id);s.drive[id]=100;
      assert.equal(decideJam(s,2).mode,voices[id][1]);
      s.drive[id]=0;
    }
  }
  assert.equal(seen.size,10);
});
test('styles scale with the fader and alternate with personality decisions',()=>{
  const s=setup('glam',duo);
  s.mix.Prog=87;
  assert.deepEqual(decideJam(s,1).mode,{id:'sable',genre:'Prog',level:5});
  s.mix.Prog=12;
  assert.deepEqual(decideJam(s,1).mode,{id:'sable',genre:'Prog',level:1});
  assert.equal(typeof decideJam(s,2).mode,'string');
});
test('shelf keeps valid arrangements, lessons and bonds and discards broken neighbours',()=>{
  const settings=setup('glam',duo);
  settings.jam=true;settings.drive.rook=25;settings.mix.Punk=60;
  changeBond(settings,44,31);
  settings.data.skills[courses(duo)[0]]=60;
  const take={settings,bar:3,title:'Black Ice',stamp:1};
  const shelf=readShelf(JSON.stringify({stars:[null,take,{...take,bar:-1}],history:Array(42).fill(take)}));
  assert.deepEqual(shelf.stars,[take]);assert.equal(shelf.history.length,40);
  assert.deepEqual(readShelf('{').stars,[]);
});
