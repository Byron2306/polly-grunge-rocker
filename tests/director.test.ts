import test from 'node:test';
import assert from 'node:assert/strict';
import {decide,grid,variations} from '../src/music/director.js';
import {barTime,setlist,type Song} from '../src/music/chemistry.js';
import {visibleBurst} from '../src/render/impact.js';
import {createWorld} from '../src/sim/world.js';
import {createEnemy} from '../src/sim/enemies.js';
import {connect,learning,readLearning,rank} from '../src/sim/learning.js';
import {strongest,score,study,genres,home,flourish} from '../src/sim/mastery.js';

test('clock resets and expired impacts never draw a negative or unbounded burst',()=>{
  assert.equal(visibleBurst(4000,9000),false);
  assert.equal(visibleBurst(500,500),true);
  assert.equal(visibleBurst(889,500),true);
  assert.equal(visibleBurst(890,500),false);
});
test('all seven genres are independent for every musician',()=>{
  let l=learning();
  for(const id of Object.keys(home))for(const genre of genres)l=study(l,id,genre,20);
  assert.equal(Object.keys(l.genres).length,70);
  assert.deepEqual(readLearning(l,Object.keys(home)),l);
  assert.equal(score(study(l,'jax','Death',100),'jax','Death'),100);
  assert.equal(score(l,'jax','Death'),20);
  assert.deepEqual([0,19,20,39,40,59,60,79,80,99,100].map(rank),
    ['Unfamiliar','Unfamiliar','Apprentice','Apprentice','Competent','Competent','Proficient','Proficient','Virtuoso','Virtuoso','Master']);
});
test('migrate a cross-trained drummer and reject impossible focus or scores',()=>{
  const old=readLearning({skills:{'jax-rook':45},bonds:{}},['jax','rook']);
  assert.equal(score(old,'jax','Death'),45);
  assert.equal(strongest(old,'jax').level,2);
  for(const genres of [{'jax/Death':101},{'jax/Prog':-2},{'jax/Jazz':42},{'rook/Death':20}]){
    assert.throws(()=>readLearning({...learning(),genres},['jax']));
  }
  assert.throws(()=>readLearning({...learning(),focus:{jax:'Death'}},['jax']));
});
test('focused genres rotate between seated players, with native parts retained',()=>{
  const l=study(study(study(learning(),'jax','Death',80),'jax','Thrash',40),'blitz','Prog',100);
  l.focus.jax='Thrash';
  assert.deepEqual(variations(l,{kit:'jax',guitar:'vix'}),[{id:'jax',genre:'Thrash',level:2}]);
});
test('musical reaction starts stay on score subdivisions after seeks and wraps',()=>{
  for(const song of Object.keys(setlist) as Song[])for(const divisions of [2,8,16])for(const now of [.01,2.15,79.97,164.1]){
    const at=grid(-23.4,now,song,divisions);
    const step=(at+23.4)*divisions/barTime(song);
    assert.ok(at>=now+.034&&Math.abs(step-Math.round(step))<1e-8);
  }
});
test('combat events choose distinct responses, with a boss warning ahead of a blast',()=>{
  const w=createWorld(),l=learning();
  const p={kit:'rook',guitar:'sable'};
  w.enemies=[createEnemy('PUNK'),createEnemy('PUNK')];
  for(const e of w.enemies)e.position={...w.polly.position};
  assert.equal(decide(w,p,l),'blast');
  const first=w.enemies[0];first.boss=true;first.state='THREATEN';
  assert.equal(decide(w,p,l),'swell');
  w.polly.hp=1;
  assert.equal(decide(w,{kit:'jax',guitar:'vix'},l),'rush');
  w.club.stage.weakUntil=500;
  assert.equal(decide(w,{kit:'blitz',guitar:'iris'},l),'seven');
  w.club.finished=true;
  assert.equal(decide(w,{kit:'blitz',guitar:'lux'},l),'victory');
  w.polly.hp=0;
  assert.equal(decide(w,{kit:'blitz',guitar:'lux'},l),undefined);
});
test('rivals answer each other, reconciled musicians anticipate',()=>{
  const w=createWorld(),p={kit:'blitz',guitar:'lux'};
  w.enemies=[createEnemy('GLAM')];w.club.stage.duelUntil=300;w.club.stage.lights=1;
  let l=learning();
  assert.equal(decide(w,p,l),'answer');
  for(let i=0;i<2;i++)l=connect(l,'lux','blitz','jam');
  assert.equal(decide(w,p,l),'anticipate');
});
test('master rank adds a band hit, heals a struggling Polly and enforces recovery',()=>{
  const w=createWorld();w.polly.hp=1;
  w.musicSkills=study(learning(),'polly','Death',100);
  const e=createEnemy('PUNK');w.enemies=[e];
  flourish(w);assert.equal(e.hp,e.maxHp-2.25);assert.ok(w.polly.hp>1);
  flourish(w);assert.equal(e.hp,e.maxHp-2.25);
});
