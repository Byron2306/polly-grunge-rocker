import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {banks} from '../src/music/voiceIndex.js';
import {readBanner,exchange,calls} from '../src/music/voices.js';
import {opening,ending,garageTalk,type Line} from '../src/sim/tapes.js';
import {createWorld} from '../src/sim/world.js';
import {profile} from '../src/sim/profile.js';
import {moves,type Musician} from '../src/sim/garage.js';
import {connect} from '../src/sim/learning.js';
import {loadout} from '../src/sim/roster.js';
import {script,endings,credits} from '../src/sim/capital.js';
import {speech,outro} from '../src/sim/ossuary.js';
import {lines,endings as frost} from '../src/sim/frost.js';
import {scenes,finale} from '../src/sim/meridian.js';
import {story,ending as rust} from '../src/sim/rust.js';
import {dialogue} from '../src/sim/punk.js';
import {lines as glam} from '../src/sim/glam.js';

test('every tour branch and garage conversation resolves to speech',()=>{
  const s=profile(7,{music:true,volume:.7,voices:true},{riff:true,reply:true});
  function check(rows:Line[]){for(const [id,text] of rows)assert.ok(banks[id]?.[text],id+' / '+text);}
  for(let n=0;n<3;n++){
    s.tapes.fill(n);s.road.masters=s.road.encore=n;s.road.benefit=!!n;
    if(n===2)for(const [a,b] of [['rook','sable'],['blitz','lux']])s.learning=connect(connect(s.learning,a,b,'jam'),a,b,'jam');
    for(let i=0;i<8;i++){
      const t=opening(i,s);check([...t.lines,...t.reply.flat(),...ending(i,s)]);
    }
    for(const id of Object.keys(moves) as Musician[])check(garageTalk(id,s));
  }
});
test('timed intros and endings keep speaker order and discard HUD prompts',()=>{
  for(const text of [...script.flat(),...endings.flat(),...credits,...speech.flat(),...outro,...lines.flat(),...frost.flat(),...scenes.flat(),...finale,...story.flat(),...rust,...dialogue,...glam]){
    assert.equal(readBanner(text+'  / L SKIP').length,text.split(/ +\/ +/).length-1,text);
  }
  assert.deepEqual(readBanner('ROOK / That one’s flat.   SABLE / So’s the lake.').map(x=>x[0]),['rook','sable']);
  assert.equal(readBanner('KO   /   TAP OR R TO RETRY').length,0);
});
test('rivals answer each other differently after rehearsing together',()=>{
  const w=createWorld();
  for(const [a,b] of [['rook','sable'],['blitz','lux']]){
    w.lineup=loadout([a],b);w.musicSkills=profile(0,{volume:1,voices:true,music:true},{reply:false,riff:false}).learning;
    const before=exchange(w);assert.equal(before.length,2);
    w.musicSkills=connect(connect(w.musicSkills,a,b,'jam'),a,b,'jam');
    assert.notEqual(exchange(w)[0][1],before[0][1]);
  }
  for(const [id,list] of Object.entries(calls))for(const msg of list)assert.ok(banks[id][msg]);
});
test('all compressed speech slices are contiguous and individually tagged',()=>{
  for(const [id,index] of Object.entries(banks)){
    const bytes=readFileSync('assets/speech/'+id+'.bin','latin1');
    let pos=0;
    for(const [start,len] of Object.values(index)){
      assert.equal(start,pos,id);assert.ok(len>1000);
      assert.equal(bytes.slice(start,start+3),'ID3');pos+=len;
    }
    assert.equal(pos,bytes.length,id);
  }
  for(let i=0;i<9;i++)assert.ok(existsSync('assets/speech/room'+i+'.mp3'));
});
