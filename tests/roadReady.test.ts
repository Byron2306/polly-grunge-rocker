import test from 'node:test';
import assert from 'node:assert/strict';
import {venueFiles,venueFor,type Venue} from '../src/game/venues.js';
import {createWorld} from '../src/sim/world.js';
import {fighters} from '../src/sim/foes.js';
import {combatParts,pairs,level,parts} from '../src/music/live.js';
import {setlist,type Song} from '../src/music/chemistry.js';
import {learning} from '../src/sim/learning.js';
import {existsSync} from 'node:fs';

test('all district enemies are assigned to one loadable pack',()=>{
  const keys=new Set<string>();
  for(const venue of ['hidden','street','club','glam','tour','rust','ossuary','frost','spire','capital'] as Venue[]){
    const files=venueFiles(venue);
    assert.ok(files.length<=9);
    for(const {key,path} of files){
      assert.ok(existsSync(path),path);
      assert.ok(!keys.has(key),key);keys.add(key);
    }
  }
  for(const id of Object.keys(fighters))assert.ok(keys.has('foe-'+id),id);
  const w=createWorld();
  assert.equal(venueFor(w),'street');w.club.inside=true;assert.equal(venueFor(w),'club');
});
test('each song and lineup keeps the audible seats, lead, bass and solo banks',()=>{
  for(const song of Object.keys(setlist) as Song[])for(const pair of pairs){
    const selected=combatParts(song,pair,learning());
    assert.ok(selected.has('breaks')&&selected.has('rivals'));
    for(const id of parts)if(level(id,pair))assert.ok(selected.has(id),id);
    if(song==='marrow')assert.ok(selected.has('rook'));
    assert.ok(selected.size<parts.length+2);
  }
});
test('cross-training loads the teacher even when offstage',()=>{
  const school=learning();
  school.skills['sable-lux']=40;
  const live=combatParts('glam',{kit:'rook',guitar:'sable'},school);
  assert.ok(live.has('lux'));assert.ok(!live.has('iris'));
  assert.equal(combatParts('noise',pairs[0],learning()).size,6);
});
