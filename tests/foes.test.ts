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
    let warned=false,hit=false;const tell=new Set<number>();
    for(let i=0;i<600;i++){
      tick();
      assert.equal(pose(enemy,0)?.sheet,'foe-'+id);
      if(enemy.state==='THREATEN'){
        warned=true;
        tell.add(pose(enemy,0)!.frame);
        assert.ok(zones(enemy).length);
      }
      if(enemy.state==='ATTACK'){
        assert.ok(warned);
        if(contactBeat(enemy,polly.position.x,polly.position.y)!==undefined)hit=true;
      }
      if(enemy.state==='RECOVER')break;
    }
    assert.deepEqual([...tell],[4,9]);assert.ok(hit);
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

for(const id of Object.keys(fighters) as FoeId[]){
  test(id+' falls, lands, braces, rises and resumes pursuit',()=>{
    const {enemy,tick,tokens}=arena(id);
    enemy.tokenOwned=tokens.acquire(enemy.id,'NORMAL');
    enemy.state='KNOCKBACK';enemy.hitstunMs=260;enemy.hitstopMs=40;
    enemy.stagger=8;enemy.velocity.x=100;
    const frames=new Set<number>(),states=new Set<string>();
    for(let i=0;i<60;i++){
      tick();
      states.add(enemy.state);frames.add(pose(enemy,0)!.frame);
      assert.equal(tokens.totalCount,0);
      if(String(enemy.state)==='APPROACH')break;
    }
    assert.deepEqual([...states],['KNOCKBACK','DOWN','GETUP','APPROACH']);
    assert.deepEqual([...frames].slice(0,6),[12,13,7,14,15,8]);
    assert.equal(enemy.stagger,0);assert.equal(enemy.velocity.x,0);
  });
}
test('Voss commits to the announced geometry across a health threshold',()=>{
  const {enemy,tick}=arena('voss');
  enemy.hp=enemy.maxHp=66;
  for(let i=0;i<400&&enemy.state!=='THREATEN';i++)tick();
  const first=zones(enemy);
  enemy.hp=16;
  while(enemy.state==='THREATEN')tick();
  assert.equal(enemy.state,'ATTACK');
  assert.deepEqual(zones(enemy),first);
});
test('enraged Relay opens on the flanks and finishes down the centre',()=>{
  const {enemy}=arena('relay');
  enemy.foe!.rage=true;enemy.state='ATTACK';
  assert.equal(zones(enemy).length,2);
  enemy.archetypeTimerMs=410;
  assert.equal(zones(enemy).length,0);
  enemy.archetypeTimerMs=540;
  assert.deepEqual(zones(enemy).map(z=>z.x),[enemy.foe!.x]);
});
test('Vesper brings the bell back on a separate beat',()=>{
  const {enemy}=arena('vesper');
  enemy.foe!.rage=true;enemy.state='ATTACK';
  enemy.archetypeTimerMs=fighters.vesper.active*.25;
  const outbound=zones(enemy);
  enemy.archetypeTimerMs=fighters.vesper.active*.75;
  assert.deepEqual(zones(enemy),outbound.map(z=>({...z,beat:1})));
});
