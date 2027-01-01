import test from 'node:test';
import assert from 'node:assert/strict';
import {wavHeader,Recorder} from '../src/music/recorder.js';
import {splitBank,playHit,renderTrack} from '../src/music/session.js';

function stub(n:number,channels=1){
  const data=Array.from({length:channels},()=>new Float32Array(n));
  return {sampleRate:32000,duration:n/32000,numberOfChannels:channels,getChannelData:(i:number)=>data[i]} as unknown as AudioBuffer;
}
test('sample sprite fails closed when truncated and maps every hit',()=>{
  assert.throws(()=>splitBank(stub(360000)));
  const bank=splitBank(stub(363680));
  assert.equal(bank.length,15);assert.equal(bank[14].length,10240);
  assert.equal(bank[9].length,67840);
});
test('round robin kick samples and humanisation are repeatable and bounded to the phrase',()=>{
  const source=stub(363680);source.getChannelData(0).fill(.25);
  const bank=splitBank(source);
  const a=stub(160000,2),b=stub(160000,2);
  for(const out of [a,b])renderTrack(out,bank,[[0,3,'k',98],[77000,3,'s',119]],'breaks1','glam',80000);
  assert.deepEqual(a.getChannelData(0),b.getChannelData(0));
  assert.ok(!a.getChannelData(0).subarray(0,80000).some(Boolean));
  assert.ok(a.getChannelData(0).subarray(80000).some(Boolean));
  assert.ok(a.getChannelData(0).every(Number.isFinite));
  assert.deepEqual(a.getChannelData(0),a.getChannelData(1));
});
test('double tracking differs between sides without moving a note to a previous bar',()=>{
  const source=stub(363680);source.getChannelData(0).fill(.1);
  const buf=stub(80000,2);
  renderTrack(buf,splitBank(source),[[20000,2,5000,0,7,12]],'guitars','punk');
  assert.ok(buf.getChannelData(0).some((x,i)=>x!==buf.getChannelData(1)[i]));
  assert.ok(!buf.getChannelData(1).subarray(0,20000).some(Boolean));
});
test('a drum tail is truncated safely at loop end',()=>{
  const a=new Float32Array(5);
  playHit(a,3,new Float32Array([1,.5,.25,.05]),.5);
  assert.deepEqual([...a],[0,0,0,.5,.25]);
});
test('wave header specifies the exact frame count for stereo PCM at common device rates',()=>{
  for(const rate of [32000,44100,48000,96000]){
    const frames=rate*80,v=new DataView(wavHeader(frames,rate));
    assert.equal(v.getUint32(0),0x52494646);assert.equal(v.getUint32(8),0x57415645);
    assert.equal(v.getUint16(22,true),2);assert.equal(v.getUint32(24,true),rate);
    assert.equal(v.getUint16(34,true),16);assert.equal(v.getUint32(40,true),frames*4);
    assert.equal(v.getUint32(4,true),frames*4+36);
  }
});
test('a failed render retains the last successful download and clears busy state',async()=>{
  const tape=new Recorder();
  await tape.bounce('one',async()=>new Int16Array(64000));
  assert.ok(tape.ready);assert.equal(tape.seconds,1);
  await tape.bounce('two',async()=>{throw Error();});
  assert.ok(tape.ready&&tape.error);assert.ok(!tape.busy);tape.dispose();
});

import {studioTracks} from '../src/music/session.js';
test('full hybrid bounces include the recorded bed even when only guest parts have notes',()=>{
  const tracks=studioTracks(['rook','sable','breaks','rivals','bass']);
  assert.deepEqual([...tracks].sort(),['bass','breaks','drums','guitars','lead','rivals','rook','sable']);
});

test('isolated combat clips preserve the full bank variation seed and stereo samples',()=>{
  const source=stub(363680);source.getChannelData(0).fill(.25);
  const bank=splitBank(source), packed=stub(160000,2),single=stub(80000,2);
  const notes:Parameters<typeof renderTrack>[2]=[[0,3,'k',98],[77000,3,'s',119]];
  renderTrack(packed,bank,notes,'breaks1','glam',80000);
  renderTrack(single,bank,notes,'breaks1','glam',0,80000);
  for(let i=0;i<2;i++)assert.deepEqual(single.getChannelData(i),packed.getChannelData(i).subarray(80000));
});
