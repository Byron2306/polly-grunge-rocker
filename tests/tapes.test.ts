import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSave,profile} from '../src/sim/profile.js';
import {moves,type Musician} from '../src/sim/garage.js';
import {connect} from '../src/sim/learning.js';
import {ending,garageTalk,opening,remember,unlocked} from '../src/sim/tapes.js';

function complete(){
  const s=profile(7,{volume:.7,music:true,voices:true},{riff:true,reply:true});
  s.glam=3;s.roster.push('blitz','lux','rook','sable','iris');
  Object.assign(s.road,{punk:3,rust:5,marrow:4,pines:4,encore:1,seven:4,noise:4,masters:1});
  return s;
}
test('legacy tour saves gain blank tapes without altering the route',()=>{
  const s=complete(),old={...s,tapes:undefined};
  assert.deepEqual(parseSave(JSON.stringify(old)),s);
  for(const tapes of [[1],Array(8).fill(3),Array(8).fill('1'),null]){
    assert.throws(()=>parseSave(JSON.stringify({...s,tapes})));
  }
});
test('tour archive protects future scenes and never overwrites a saved answer',()=>{
  const s=profile(0,{volume:.7,music:true,voices:true},{riff:false,reply:false});
  assert.ok(unlocked(s,0,false));assert.ok(!unlocked(s,0,true));
  assert.equal(remember(s,1,1),s);
  assert.equal(remember(s,0,4),s);
  const next=remember(s,0,2);
  assert.equal(remember(next,0,1),next);
  assert.equal(s.tapes[0],0);
  assert.deepEqual(parseSave(JSON.stringify(next)),next);
});
test('each choice has a reply and a distinct after-show callback',()=>{
  const s=complete();
  for(let i=0;i<8;i++){
    const take=opening(i,s);
    assert.ok(unlocked(s,i,true));
    assert.ok(take.reply.every(lines=>lines.length>0));
    assert.notEqual(JSON.stringify(ending(i,remember(s,i,1))),JSON.stringify(ending(i,remember(s,i,2))));
  }
  for(const id of Object.keys(moves) as Musician[])assert.ok(garageTalk(id,s).some(([speaker])=>speaker===id));
});
test('reconciliation, the benefit, the reel and the vault independently affect Unit 13',()=>{
  const s=complete(),original=JSON.stringify(ending(7,s));
  for(const value of [{benefit:true},{masters:2},{encore:2}]){
    assert.notEqual(JSON.stringify(ending(7,{...s,road:{...s.road,...value}})),original);
  }
  for(const [a,b] of [['rook','sable'],['blitz','lux']] as const){
    const before=JSON.stringify(garageTalk(a,s));
    const learning=connect(connect(s.learning,a,b,'jam'),a,b,'jam');
    assert.notEqual(JSON.stringify(garageTalk(a,{...s,learning})),before);
    assert.notEqual(JSON.stringify(ending(7,{...s,learning})),original);
  }
});
