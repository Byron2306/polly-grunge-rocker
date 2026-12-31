import test from 'node:test';
import assert from 'node:assert/strict';
import {profile} from '../src/sim/profile.js';
import {routeState} from '../src/sim/road.js';

const settings={music:true,voices:true,volume:.7};
const lessons={riff:true,reply:true};
test('Continue stays at Rat Hole until the final checkpoint',()=>{
  for(let i=0;i<7;i++)assert.equal(routeState(profile(i,settings,lessons)).destination,'rat');
});
test('Continue follows the van through all tour rooms and opens replay after Voss',()=>{
  const save=profile(7,settings,lessons);
  for(let i=0;i<3;i++){
    save.glam=i;
    assert.equal(routeState(save).destination,'glam');
    assert.equal(routeState(save).selected,1);
  }
  save.glam=3;
  let index=2;
  for(const name of ['punk','rust','marrow','pines','seven','noise'] as const){
    const size=name==='punk'?3:name==='rust'?5:4;
    for(let i=0;i<size;i++){
      assert.equal(routeState(save).destination,name);
      assert.equal(routeState(save).selected,index);
      save.road[name]++;
    }
    index++;
  }
  assert.equal(routeState(save).destination,'replay');
  assert.equal(routeState(save).selected,7);
});
