import test from 'node:test';
import assert from 'node:assert/strict';
import {cast,contactBeat,fighters,zones,type FoeId} from '../src/sim/foes.js';
import {createWorld} from '../src/sim/world.js';
import {createEnemy,updateEnemy} from '../src/sim/enemies.js';
import {pose} from '../src/render/motion.js';

function arena(id:FoeId){
  const {polly,tokens}=createWorld();
  const enemy=createEnemy('PUNK');
  cast(enemy,id);
  polly.position={x:240,y:400};
  enemy.position={x:640,y:450};
  const pack=[enemy];
  return {polly,enemy,tokens,pack,tick:()=>updateEnemy(enemy,{polly,tokens,pack,seed01:.5},16)};
}
for(const id of Object.keys(fighters) as FoeId[]){
  test(id+' telegraphs, connects, recovers and releases its token',()=>{
    const {polly,enemy,tokens,tick}=arena(id);
    let warned=false,hit=false;
    for(let i=0;i<600;i++){
      tick();
      assert.equal(pose(enemy,0)?.sheet,'foe-'+id);
      if(enemy.state==='THREATEN'){
        warned=true;
        assert.equal(pose(enemy,0)?.frame,4);
        assert.ok(zones(enemy).length);
      }
      if(enemy.state==='ATTACK'){
        assert.ok(warned);
        if(contactBeat(enemy,polly.position.x,polly.position.y)!==undefined)hit=true;
      }
      if(enemy.state==='RECOVER')break;
    }
    assert.ok(hit);
    assert.equal(enemy.state,'RECOVER');
    assert.equal(tokens.totalCount,0);
    enemy.state='KO';assert.equal(pose(enemy,0)?.frame,7);
  });
}
test('chain dead zone, fixed facing and interrupted windup',()=>{
  const {enemy,tick,tokens,polly}=arena('chain');
  for(let i=0;i<300&&enemy.state!=='THREATEN';i++)tick();
  assert.equal(contactBeat(enemy,enemy.position.x+32,enemy.position.y),undefined);
  polly.position.x=850;tick();assert.equal(enemy.facing,-1);
  enemy.state='HURT';tick();assert.equal(tokens.totalCount,0);
});
test('cultist heals a living ally once and never resurrects',()=>{
  const {pack,tick,enemy}=arena('cult');
  const ally=createEnemy('GLAM');ally.hp=2;pack.push(ally);
  for(let i=0;i<500&&enemy.state!=='RECOVER';i++)tick();
  assert.equal(ally.hp,3);
  ally.hp=0;for(let i=0;i<400;i++)tick();
  assert.equal(ally.hp,0);
});
test('Ratchet switches from piston rush to enraged area rupture',()=>{
  const {tick,enemy}=arena('ratchet');
  enemy.hp=2;
  for(let i=0;i<600;i++){
    tick();
    if(enemy.foe!.cycle===1&&enemy.state==='THREATEN')break;
  }
  assert.equal(zones(enemy)[0].w,204);
  assert.equal(zones(enemy)[0].x,enemy.position.x);
});
