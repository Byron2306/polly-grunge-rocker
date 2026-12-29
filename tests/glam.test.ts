import test from 'node:test';
import assert from 'node:assert/strict';
import {beginGlam,glamStep} from '../src/sim/glam.js';
import {createWorld,stepWorld} from '../src/sim/world.js';
import {profile,recruit,equip,parseSave} from '../src/sim/profile.js';
const base=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
const rest={moveX:0,moveY:0,sprint:false,heavyPressed:false,lightPressed:false,interactPressed:false};
test('pink is harmless, cyan locks the old lane, only the downbeat hits',()=>{
  const w=createWorld();beginGlam(w,base,2);
  w.songMs=1350;glamStep(w,3800);
  assert.equal(w.glam!.locked,false);assert.equal(w.polly.hp,12);
  w.songMs=1880;glamStep(w,16);assert.equal(w.glam!.locked,true);
  w.polly.position.y=360;
  w.songMs=2500;glamStep(w,16);assert.equal(w.polly.hp,12);
  w.songMs=4400;glamStep(w,16);w.songMs=5000;glamStep(w,16);assert.equal(w.polly.hp,10.2);
  glamStep(w,16);assert.equal(w.polly.hp,10.2);
});
test('Mirror punishes a committed hit in guard exactly once',()=>{
  const w=createWorld();beginGlam(w,base,1);
  w.songMs=1000;glamStep(w,3800);w.enemies[0].position.x=258;w.club.stage.strum=5000;
  stepWorld(w,{...rest,lightPressed:true},16);stepWorld(w,rest,95);
  assert.equal(w.polly.hp,10.4);assert.equal(w.enemies[0].hp,19);
});
test('Glam City rejects forged progress and accepts old Garage tours',()=>{
  assert.equal(parseSave(JSON.stringify({...base,glam:undefined})).glam,0);
  assert.equal(parseSave(JSON.stringify({...base,glam:3})).glam,3);
  for(const glam of [-1,1.5,4]){
    let failed=false;try{parseSave(JSON.stringify({...base,glam}));}catch{failed=true;}assert.ok(failed);
  }
});
for(const alt of [false,true])test(alt?'Rook and Sable clear the district with lane dodges':'starter five clear all three rooms with heavy attacks',()=>{
const w=createWorld(),s=profile(7,{music:true,voices:true,volume:.8},{riff:true,reply:true});
beginGlam(w,alt?equip(equip(recruit(recruit(s,'rook'),'sable'),'sable'),'rook'):s);
let last=0;
for(let i=0;i<6000&&!w.club.finished&&w.polly.hp>0;i++){
let p=w.polly,e=w.enemies.find(e=>e.hp>0),dx=e?e.position.x-p.position.x:0,dy=e?e.position.y-p.position.y:0;
const dodge=alt&&w.glam!.locked;
stepWorld(w,{moveX:Math.abs(dx)>65||dx*p.facing<0?Math.sign(dx):0,moveY:dodge?(w.glam!.lane<422?1:-1):Math.abs(dy)>9?Math.sign(dy):0,heavyPressed:!!e&&!p.attack&&!w.glam!.guard&&!dodge,lightPressed:false,interactPressed:false,sprint:false},16);glamStep(w,16);
  if(last!==w.glam!.room)last++;
 }
 assert.equal(last,2);assert.ok(w.club.finished);assert.ok(w.polly.hp>0);
});
