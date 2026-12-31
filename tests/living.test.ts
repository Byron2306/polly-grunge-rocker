import test from 'node:test';
import assert from 'node:assert/strict';
import {cast,cheerFrame,performFrame,reactionFrame,drawing,stroke} from '../src/render/living.js';
import {attacks,pulse} from '../src/music/pulse.js';
import {animateMember} from '../src/render/ensemble.js';
import {createWorld} from '../src/sim/world.js';
test('ten separate 16-frame rows include four complete movement cycles',()=>{
  const atlas=new Set<number>();
  for(const [i,id] of cast.entries()){
    const frames=new Set<number>();
    for(let j=0;j<64;j++){
      frames.add(drawing(id,'step',j%4));
      frames.add(reactionFrame(id,j*7));
      frames.add(cheerFrame(id,j/8));
      frames.add(performFrame(id,j/8));
    }
    assert.equal(frames.size,16);
    for(const frame of frames){
      assert.equal(Math.floor(frame/16),i);
      atlas.add(frame);
    }
  }
  assert.equal(atlas.size,160);
});
test('chart strokes deduplicate simultaneous notes and rewind on seek',()=>{
  const score=attacks({rook:[[32000],[0],[0],[64000]],sable:[[0],[64000]]});
  const read=(t:number)=>pulse(score,{kit:'rook',guitar:'sable'},t*1.6,t,200+t,[]);
  assert.equal(read(1).hits.rook,2);
  assert.equal(read(1).hits.sable,1);
  assert.equal(read(0).hits.rook,1);
  assert.equal(stroke('rook',read(.25)),stroke('rook',read(.99)));
});
test('trades and duets follow actual scheduled slots, including cuts and pickups',()=>{
  const events=[{at:6,end:7,voices:[{id:'rook',key:'breaks1'}]},
    {at:7,end:9,voices:[{id:'sable'},{id:'rook'}]}];
  const read=(n:number)=>pulse({breaks1:[0,8000]},{kit:'rook',guitar:'sable'},1,10,n,events);
  assert.deepEqual(read(5.99).featured,[]);
  assert.deepEqual(read(6).featured,['rook']);
  assert.equal(read(6.25).hits.rook,2);
  assert.deepEqual(read(7).featured,['sable','rook']);
  assert.deepEqual(read(9).featured,[]);
});
test('band response overrides movement, then victory overrides response',()=>{
  const w=createWorld(),sprite={x:1,y:1,flipX:false,frame:0,setTexture(_:string,f:number){this.frame=f;return this;},setScale(){},setAngle(){}};
  const play=(age:number)=>animateMember(w,'dex',sprite,{beat:0,featured:[],hits:{}},age,0,40);
  play(Infinity);assert.equal(sprite.frame,drawing('dex','step',2));
  play(170);assert.equal(sprite.frame,drawing('dex','react',2));
  w.club.finished=true;play(170);assert.equal(sprite.frame,drawing('dex','win',0));
});
