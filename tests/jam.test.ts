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

import {roomTrack} from '../src/music/tone.js';
test('a single kick onset with high attack triggers one layer and no snare',()=>{
  function buffer(samples:Float32Array){return {getChannelData:()=>samples} as unknown as AudioBuffer;}
  const ctx={createBuffer:(_:number,n:number)=>buffer(new Float32Array(n))} as unknown as BaseAudioContext;
  const kit=new Float32Array(25600);
  for(let i=0;i<5;i++)kit[i*5120]=i<3?1:-1;
  const input=new Float32Array(32000*80);
  for(let i=0;i<1600;i++)input[i]=.6*Math.sin(i*.014)+(i<160?.45*Math.sin(i*.28):0);
  const track=roomTrack(ctx,'drums',buffer(input),buffer(kit)).getChannelData(0);
  assert.ok(track[0]>0);
  assert.equal(track.filter(x=>x!==0).length,1);
});

import {barAt,barCount} from '../src/music/meter.js';
import {measure} from '../src/music/seven.js';
import {pairs} from '../src/music/live.js';
import {setlist,type Song} from '../src/music/chemistry.js';
test('mixed meters and recall timestamps survive the last bar and loop',()=>{
  for(let tick=0;tick<512;tick++)
    assert.equal(barAt('seven',tick*.15625),parseInt(measure(tick*156.25)));
  assert.deepEqual([60,61.09375,62.1875,70,79.99,80].map(t=>barAt('noise',t)),[49,50,51,61,68,1]);
});
test('all songs and pairs recall their precise late-loop jam and decisions',()=>{
  let count=0;
  for(const song of Object.keys(setlist) as Song[])for(const pair of pairs){
    const settings=setup(song,pair);
    settings.jam=true;
    const take={title:'Encore',settings,bar:barCount(song),stamp:5,seconds:79.955};
    const result=readShelf(JSON.stringify({stars:[take,{...take,seconds:80}]}));
    assert.deepEqual(result.stars,[take]);
    for(let i=0;i<16;i++)assert.deepEqual(decideJam(result.stars[0].settings,i),decideJam(settings,i));
    count++;
  }
  assert.equal(count,120);
});
