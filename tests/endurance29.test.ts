import test from 'node:test';
import assert from 'node:assert/strict';
import {studioParts} from '../src/music/session.js';
import {fightTracks} from '../src/music/live.js';
import {code,lessons,learning} from '../src/sim/learning.js';
import {guitars,kits} from '../src/music/chemistry.js';

test('closing a preview during download prevents a late sample decode',async()=>{
  const previous=globalThis.fetch;
  const stop=new AbortController();
  let decoded=false;
  try{
    globalThis.fetch=async path=>String(path).endsWith('.json')?new Response('{}'):
      {ok:true,arrayBuffer:async()=>{stop.abort();return new ArrayBuffer(8);}} as Response;
    const decoder={decodeAudioData(){decoded=true;throw Error('stale');}} as unknown as BaseAudioContext;
    const reason=await studioParts(decoder,'glam',stop.signal).then(()=>null,e=>e);
    assert.equal(reason?.name,'AbortError');
    assert.equal(decoded,false);
  }finally{globalThis.fetch=previous;}
});

test('training previews include the teacher for guitar overdubs without loading full banks',()=>{
  lessons.forEach(([student,teacher],i)=>{
    const skills=learning();skills.skills[code(i)]=20;
    const pair={kit:kits.includes(student)?student:'jax',guitar:guitars.includes(student)?student:'vix'};
    const parts=fightTracks('glam',pair,skills);
    assert.ok(!parts.has('breaks')&&!parts.has('rivals'));
    if(guitars.includes(student))assert.ok(parts.has(teacher==='vix'?'guitars':teacher));
  });
});
