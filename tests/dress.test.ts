import test from 'node:test';
import assert from 'node:assert/strict';
import {phraseBuffer} from '../src/music/director.js';
import {venueFiles} from '../src/game/venues.js';
import {gigs} from '../src/sim/bSides.js';

test('Load only the current hidden headliner',()=>{
  gigs.forEach(({boss},i)=>assert.deepEqual(venueFiles('hidden',i).map(f=>f.key),['foe-'+boss,'hidden']));
});
test('A pitched answer wraps the stem and a drum answer reads no stem',()=>{
  const out=new Float32Array(80000);
  const ctx={createBuffer:()=>({getChannelData:()=>out})} as unknown as BaseAudioContext;
  const reads:number[]=[];
  const source={length:2560000,copyFromChannel(dst:Float32Array,ch:number,start:number){
    reads.push(start,dst.length);dst.fill(start?1:-1);
  }} as unknown as AudioBuffer;
  phraseBuffer(ctx,'glam',79,source,0,'blast');
  assert.deepEqual(reads,[]);
  phraseBuffer(ctx,'glam',79,source,1,'swell');
  assert.deepEqual(reads,[2528000,32000,0,53000]);
  assert.ok(out[1000]>0&&out[41000]<0&&out.every(Number.isFinite));
});
