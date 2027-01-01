import {renderTrack,type RenderJob} from './session.js';

// Produce one part at a time. The next request arrives only after the
// previous channels have been handed off to Web Audio on the main thread.
let samples:RenderJob['bank'];
self.onmessage=({data}:MessageEvent<RenderJob>)=>{
  const {channels,length,entries,bank,song}=data;
  samples??=bank;
  if(!samples)throw Error('No sample bank');
  // Reuse the previous part after copyToChannel, even for shorter solo banks.
  const pcm=Array.from({length:channels},(_,i)=>{
    const a=data.scratch[i];
    return a?.length>=length?a.subarray(0,length).fill(0):new Float32Array(length);
  });
  const out={duration:length/32000,numberOfChannels:channels,getChannelData:(i:number)=>pcm[i]};
  for(const [id,events,offset] of entries)renderTrack(out,samples,events,id,song,length===80000?0:offset,offset);
  self.postMessage(pcm,{transfer:pcm.map(a=>a.buffer)});
};
