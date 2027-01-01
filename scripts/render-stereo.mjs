// Re-render the original charts with the same instrument bank as Live.
// Run after npm run build, with ffmpeg on PATH. No scheduled solos in stereo.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {renderTrack,splitBank} from '../dist/music/session.js';
import {kits,guitars} from '../dist/music/chemistry.js';
const rate=32000,length=rate*80;
const raw=execFileSync('ffmpeg',['-loglevel','error','-i','assets/music/studio.ogg','-ar','32000','-ac','1','-f','f32le','-'],{maxBuffer:4000000});
const bank=splitBank({sampleRate:rate,getChannelData:()=>new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)});
for(const song of ['glam','punk','backline']){
  const chart=JSON.parse(readFileSync('sonoris/'+song+'.json')),cache=new Map();
  function part(id){
    if(cache.has(id))return cache.get(id);
    const channels=['bass','rook','drums','blitz'].includes(id)?1:2;
    const pcm=Array.from({length:channels},()=>new Float32Array(length));
    renderTrack({duration:80,numberOfChannels:channels,getChannelData:i=>pcm[i]},bank,chart[id],id,song);
    cache.set(id,pcm);return pcm;
  }
  for(const kit of kits)for(const guitar of guitars){
    if(song!=='backline'&&(kit!=='jax'||guitar!=='vix'))continue;
    const name=song==='backline'?song+'-'+kit+(guitar==='vix'?'':'-'+guitar):song;
    const mix=new Float32Array(length*2);
    for(const id of ['lead','bass',kit==='jax'?'drums':kit,guitar==='vix'?'guitars':guitar]){
      const pcm=part(id);
      for(let j=0;j<2;j++)for(let i=0;i<length;i++)mix[i*2+j]+=pcm[j%pcm.length][i];
    }
    const gain=song==='punk'?3.6:4.9;
    const args=['-loglevel','error','-y','-ar','32000','-ac','2','-f','f32le','-i','-','-af',
      'highpass=f=32,equalizer=f=3200:t=q:w=1.5:g=-1.5,acompressor=threshold=0.14:ratio=2.1:attack=16:release=95,volume='+(gain-2)+'dB,alimiter=limit=0.78:attack=4:release=60:latency=1:level=false'];
    for(const ext of song==='backline'?['mp3']:['mp3','ogg'])
      execFileSync('ffmpeg',[...args,'-b:a','144k','assets/music/'+name+'.'+ext],{input:Buffer.from(mix.buffer)});
    console.log(name);
  }
}
// Match the quieter original stereo master to the other tour recordings.
const original=execFileSync('git',['show','122b95b94611499e024712b16dc14ec58a6f9717:assets/music/chainsaw.ogg'],{maxBuffer:4000000});
for(const ext of ['mp3','ogg']){
  execFileSync('ffmpeg',['-loglevel','error','-y','-i','pipe:0','-af','volume=8.4dB,alimiter=limit=0.78:attack=4:release=65:latency=1:level=false','-t','80','-b:a','144k','assets/music/chainsaw.'+ext],{input:original});
}
const chart=JSON.parse(readFileSync('sonoris/marrow.json'));
const mix=new Float32Array(length*2);
for(const [id,gain] of Object.entries({guitars:1.04,rook:.71,bass:.78,lead:.79,sable:.41})){
  const channels=['rook','bass'].includes(id)?1:2;
  const pcm=Array.from({length:channels},()=>new Float32Array(length));
  renderTrack({duration:80,numberOfChannels:channels,getChannelData:i=>pcm[i]},bank,chart[id],id,'marrow');
  for(let i=0;i<length;i++)for(let j=0;j<2;j++)mix[i*2+j]+=pcm[j%channels][i]*gain;
}
execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar','32000','-ac','2','-i','pipe:0','-af',
  'highpass=f=45,equalizer=f=240:t=q:w=1:g=-3,equalizer=f=1350:t=q:w=1:g=1.6,lowpass=f=8900,acompressor=threshold=0.18:ratio=2:attack=15:release=80,volume=1dB,alimiter=limit=0.78:attack=4:release=62:latency=1:level=false',
  '-b:a','144k','assets/music/marrow.mp3'],{input:Buffer.from(mix.buffer)});
