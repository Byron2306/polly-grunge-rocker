import test from 'node:test';
import assert from 'node:assert/strict';
import {billing,setlist} from '../src/game/cinema.js';
import {createEnemy} from '../src/sim/enemies.js';
import {cast} from '../src/sim/foes.js';
import {credits,endings} from '../src/sim/capital.js';

test('each headliner gets a distinct portrait, venue and combat cue',()=>{
  const bosses:ReturnType<typeof createEnemy>[]=['boss','vice','axel','vale','ylva'].map(flag=>Object.assign(createEnemy('GLAM'),{boss:true,[flag]:true}));
  for(const id of ['ratchet','maestro','voss','suds','stunt','vesper','relay'] as const){
    const e=createEnemy('PUNK');
    cast(e,id);
    bosses.push(e);
  }
  const cards=bosses.map(billing);
  assert.deepEqual(cards.map(c=>c.n),Array.from({length:12},(_,i)=>i));
  assert.equal(new Set(cards.map(c=>c.venue)).size,12);
  assert.ok(cards.every(c=>c.move&&c.quote&&c.name));
});
test('each ending keeps its own lines and the whole closing exchange',()=>{
  for(const i of [0,1])assert.deepEqual(setlist(i+1),[...endings[i],...credits]);
});
