import test from 'node:test';
import assert from 'node:assert/strict';
import {soles} from '../src/render/soles.js';
import {correction,perspective} from '../src/render/contact.js';
test('all musician and opposition poses make contact in both directions',()=>{
  assert.equal(Object.keys(soles).filter(k=>k.startsWith('foe-')).length,28);
  assert.equal(soles.living.length,160);
  for(const [key,atlas] of Object.entries(soles)){
    atlas.forEach((hull,frame)=>{
      assert.ok(hull.length>=2,key+' '+frame);
      for(const flip of [true,false])for(const angle of [-17,0,12]){
        const radians=angle*Math.PI/180;
        const offset=correction(key,frame,.73,.80,angle,flip);
        let bottom=-Infinity;
        for(let i=0;i<hull.length;i+=2){
          const dx=(flip?-1:1)*hull[i]*.73;
          bottom=Math.max(bottom,offset+dx*Math.sin(radians)-hull[i+1]*.80*Math.cos(radians));
        }
        assert.ok(Math.abs(bottom)<.001);
      }
    });
  }
});
test('perspective is bounded at both lane edges',()=>{
  assert.ok(perspective(360)<1&&perspective(485)>1);
  assert.ok(perspective(0)>.94&&perspective(540)<1.06);
});
