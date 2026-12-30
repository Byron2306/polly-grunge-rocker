import test from 'node:test';
import assert from 'node:assert/strict';
import {learning,lessons,teach,connect,bond,cueFor,gig,relation,code,rank,readLearning} from '../src/sim/learning.js';
import {profile,parseSave} from '../src/sim/profile.js';
import {influences} from '../src/music/influence.js';

const cast=['jax','rook','blitz','lux','iris','sable','vix','dex','finn','polly'];
const jax={kit:'jax',guitar:'vix'};
test('R15 migration keeps seats, workshop and tour without invented skills',()=>{
  const s=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
  s.glam=3;s.road.punk=2;s.road.benefit=true;
  assert.deepEqual(parseSave(JSON.stringify({...s,learning:undefined})),s);
  assert.throws(()=>parseSave(JSON.stringify({...s,learning:teach(learning(),0)})));
  s.roster.push('rook');s.learning=teach(learning(),0);
  assert.deepEqual(parseSave(JSON.stringify(s)),s);
});
test('all ten directional lessons have their own score and shared bond',()=>{
  let l=learning();
  for(let i=0;i<lessons.length;i++){
    l=teach(l,i);
    const [a,b]=lessons[i];
    assert.equal(l.skills[code(i)],20);
    assert.equal(bond(l,a,b),bond(l,b,a));
  }
  assert.equal(Object.keys(l.skills).length,10);
  assert.deepEqual(readLearning(JSON.parse(JSON.stringify(l)),cast),l);
  assert.deepEqual(influences(l,'jax').map(x=>x.title),['Double kick','Pit gallop']);
});
test('only seated pupils gain mastery and scores cap at 100',()=>{
  let l=teach(teach(learning(),0),2);
  for(let i=0;i<25;i++)l=gig(l,jax,'win');
  assert.equal(l.skills['jax-rook'],100);assert.equal(l.skills['rook-blitz'],20);
  assert.equal(rank(100),'Master');assert.equal(rank(20),'Apprentice');
  assert.equal(bond(l,'jax','vix').trust,100);
  assert.equal(relation(l,'vix','jax'),'Friends');
});
for(const [kit,guitar] of [['blitz','lux'],['rook','sable']]){
  test(kit+' and '+guitar+' reconcile, play duets and can fall out again',()=>{
    let l=learning();
    const p={kit,guitar};
    assert.equal(cueFor(l,p),'trade');
    for(let i=0;i<2;i++)l=connect(l,guitar,kit,'jam');
    assert.equal(relation(l,kit,guitar),'Reconciled');
    assert.equal(cueFor(l,p),'duet');
    for(let i=0;i<3;i++)l=gig(l,p,'loss');
    assert.equal(relation(l,kit,guitar),'Rivals');
    assert.equal(cueFor(l,p),'trade');
  });
}
test('malformed or impossible imports are rejected',()=>{
  for(const skills of [{'jax-rook':23},{'jax-rook':105},{'jax-sable':40}]){
    assert.throws(()=>readLearning({skills,bonds:{}},cast));
  }
  for(const key of ['jax/jax','rook/jax','jax/stranger','jax/rook/extra']){
    assert.throws(()=>readLearning({skills:{},bonds:{[key]:bond(learning(),'jax','rook')}},cast));
  }
  assert.throws(()=>readLearning({skills:{},bonds:{'jax/rook':{trust:110}}},cast));
});
