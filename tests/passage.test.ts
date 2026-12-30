import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {beginGlam,glamStep} from '../src/sim/glam.js';
import {curtain,startPassage} from '../src/sim/passage.js';
import {profile,checkpoint} from '../src/sim/profile.js';
import {clubStep} from '../src/sim/club.js';
const held={moveX:-1,moveY:-1,sprint:true,lightPressed:true,heavyPressed:true,interactPressed:true};
for(const room of [-1,0,1])test('curtain masks room change '+room+' and discards attack inputs',()=>{
  const w=createWorld();w.jax.enabled=true;
  if(room<0){
    w.polly.position.x=1960;w.sliceComplete=true;startPassage(w,'club');
  }else{
    beginGlam(w,profile(7,{music:true,voices:true,volume:.8},{reply:true,riff:true}),room);
    glamStep(w,3900);
    w.polly.position.x=530;
    for(const e of w.enemies){e.hp=0;e.state='KO';}
    glamStep(w,16);
  }
  let swaps=0,entered=false,exited=false;
  for(let i=0;i<400&&w.passage;i++){
    const cross=w.passage.crossed,x=w.polly.position.x;
    stepWorld(w,held,16);
    if(w.glam)glamStep(w,16);else clubStep(w,16);
    if(w.passage&&cross!==w.passage.crossed){
      swaps++;assert.equal(curtain(w.passage),1);
    }else if(w.polly.position.x>x){
      if(cross)entered=true;else exited=true;
    }
    assert.ok(!w.polly.attack&&!w.polly.buffered);
    assert.ok(!w.enemies.some(e=>e.hp>0));
    if(room>=0)assert.equal(w.glam!.room,room+swaps);
    else assert.equal(checkpoint(w,'COMPLETE'),2+swaps);
  }
  assert.ok(!w.passage&&exited&&entered);assert.equal(swaps,1);
  assert.ok(w.club.delay>2000);assert.equal(w.polly.velocity.x,0);
  assert.equal(w.polly.position.x,220);
  if(w.glam)glamStep(w,3900);else clubStep(w,3900);
  assert.ok(w.enemies.length>0);
});
