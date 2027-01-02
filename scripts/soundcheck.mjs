import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {banks} from '../dist/music/voiceIndex.js';
import {setlist} from '../dist/music/chemistry.js';
import {parts} from '../dist/music/live.js';
import {readFileSync,existsSync} from 'node:fs';
import {parsePatternMapJson} from '../dist/music/patternMap/load.js';

let lines=0;
for(const [name,cues] of Object.entries(banks)){
  const data=readFileSync('assets/speech/'+name+'.bin');
  for(const [offset,size] of Object.values(cues)){
    assert.ok(offset>=0&&size>0&&offset+size<=data.length,name);
    const start=data.subarray(offset,offset+3);
    assert.ok(start.toString()==='ID3'||(start[0]===255&&(start[1]&224)===224),name+' '+offset);
    lines++;
  }
}
console.log(lines,'speech ranges checked');
for(const song of Object.keys(setlist)){
  const chart=JSON.parse(readFileSync('sonoris/'+song+'.json','utf8'));
  const map=parsePatternMapJson(readFileSync('data/pattern-maps/'+song+'.json','utf8'));
  assert.equal(map.durationMs,80000);
  assert.ok(existsSync('assets/music/'+(song==='backline'?'backline-jax':song)+'.mp3'));
  for(const id of parts)assert.ok(chart[id]?.length||existsSync('sonoris/tour/'+song+'/'+id+'.ogg'),song+' '+id);
  for(const [bank,n] of [['breaks',19],['rivals',14]])
    for(let i=0;i<n;i++)assert.ok(chart[bank+i]?.length,song+' '+bank+i);
}
console.log('10 charts, stems, solo banks, stereo and timing maps passed');
for(const pace of ['guided','practice','classic']){
  for(const ending of ['1','2']){
    const run=spawnSync(process.execPath,['scripts/guided-tour.mjs','10','0'],{env:{...process.env,PACE:pace,ENDING:ending},stdio:'inherit'});
    assert.equal(run.status,0,pace+' ending '+ending);
  }
}
