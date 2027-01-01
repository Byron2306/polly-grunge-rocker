import test from 'node:test';
import assert from 'node:assert/strict';
import {fightTracks,pairs} from '../src/music/live.js';
import {signature,setlist,type Song} from '../src/music/chemistry.js';
import {learning} from '../src/sim/learning.js';
import {HudLabel} from '../src/render/textStyle.js';

test('compact combat sets cover every lineup and all Capital guests',()=>{
  for(const song of Object.keys(setlist) as Song[])for(const pair of pairs){
    const ids=fightTracks(song,pair,learning());
    assert.equal([...ids].filter(id=>/^(breaks|rivals)/.test(id)).length,song==='noise'?11:6);
    for(const action of ['kit','guitar','lead','bass','duet'] as const)
      for(const clip of signature(pair,action))assert.ok(ids.has(clip.bank+clip.slot));
    if(song==='noise')for(const guest of pairs)for(const action of ['kit','guitar'] as const)
      for(const clip of signature(guest,action))assert.ok(ids.has(clip.bank+clip.slot));
  }
});

test('hidden and overwritten HUD labels avoid redundant texture uploads',()=>{
  let writes=0;
  const raw={visible:true,text:'Death',style:{color:'red',fontSize:'12px'},
    setText(s:string){this.text=s;writes++;}};
  const hud=new HudLabel(raw);
  hud.setColor('blue').setText('base').setFontSize(16);
  hud.setText('Death').setColor('red').setFontSize(12).flush();
  assert.equal(writes,0);
  raw.visible=false;hud.setText('Encore').flush();assert.equal(writes,0);
  raw.visible=true;hud.flush();hud.flush();assert.equal(writes,1);
});
