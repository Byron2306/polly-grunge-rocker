import {attacks} from './pulse.js';
import {winterVoice,winterHall} from './winter.js';
import {asset} from '../platform/asset.js';
import type {Song} from './chemistry.js';

const hz=32000;
// Start and length in samples. The final five are the alternating R16E hits.
const slices=[[0,39040],[39680,39040],[79360,49280],[129280,33280],[163200,31360],
  [195200,12160],[208000,9280],[217920,4000],[222560,20800],[244000,67840],
  ...Array.from({length:5},(_,i)=>[312480+i*10240,10240])];
type Note=[number,number,string|number,...number[]];
type Chart=Record<string,Note[]>;
export function splitBank(bank:AudioBuffer){
  const src=bank.getChannelData(0);
  if(bank.sampleRate!==hz||src.length<363680)throw Error('Short sample bank');
  return slices.map(([start,n])=>src.subarray(start,start+n));
}
export type Samples=ReturnType<typeof splitBank>;
export function playHit(out:Float32Array,pos:number,y:Float32Array,level:number,rate=1){
  const n=Math.min(out.length-pos,Math.floor((y.length-1)/rate));
  for(let j=0,k=0;j<n;j++,k+=rate){
    const i=k|0;
    out[pos+j]+=(y[i]+(y[i+1]-y[i])*(k-i))*level;
  }
}
// Resample with pick overshoot, slides, held bends and delayed vibrato. The
// performance clock is fixed. Only the excitation inside each voice moves.
function string(out:Float32Array,pos:number,y:Float32Array,level:number,rate:number,
  length:number,bend:number,mute:boolean,vibrato:boolean){
  const n=Math.min(length,out.length-pos);
  let cursor=0,step=rate,env=1;
  const decay=mute?.99939:vibrato?.999954:.999897;
  const last=y.length-2;
  for(let j=0;j<n&&cursor<last;j++){
    if(!(j&31)){
      const vibr=vibrato&&j>3800?.008*Math.sin(j*.00112):0;
      step=rate*(1+.016*Math.max(0,1-j/510)+bend*Math.max(0,1-j/2200)+vibr);
    }
    const i=cursor|0;
    const gain=Math.min(1,j/23,(n-j)/400,(last-cursor)/180);
    out[pos+j]+=(y[i]+(y[i+1]-y[i])*(cursor-i))*gain*level*env;
    cursor+=step;env*=decay;
  }
}
const ratio=(note:number)=>2**(note/12);
export function renderTrack(buffer:Pick<AudioBuffer,"duration"|"numberOfChannels"|"getChannelData">,bank:Samples,notes:Note[],id:string,song:Song,base=0,seedOffset=base){
  const left=buffer.getChannelData(0),right=buffer.numberOfChannels>1?buffer.getChannelData(1):left;
  const short=buffer.duration<79;
  const root=song==='glam'||song==='chainsaw'?0:-2;
  const scale=song==='chainsaw'&&!short?.38:1;
  let seed=113+id.length*31+seedOffset,feet=0,sticks=0,pick=0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const end=base+(short?80000:80*hz);
  const a=left.subarray(base,end),b=right.subarray(base,end);
  const kit=notes[0][1]===3;
  // A 192 BPM sixteenth is 2500 samples. Give repeated downpicks different
  // pick positions and let the previous string die under the next attack.
  const dense=short||['marrow','rust','punk','noise','seven','pines'].includes(song);
  const blast=song==='marrow'&&id==='rook';
  let lastKick=-Infinity,lastString=-Infinity,handHat=0;
  const black=id==='sable'||['breaks3','breaks8','breaks11','rivals4'].includes(id);
  const prog=id==='iris'||['breaks4','breaks9','breaks12','rivals6'].includes(id);
  const glam=id==='lux'||['rivals1','rivals8','rivals10','rivals12'].includes(id);
  let lastBass=-Infinity,lastPitch=0,lastSnare=-Infinity,lastHat=-Infinity;
  for(const [at,kind,d,...chord] of notes){
    const accent=at%20000===0;
    const start=at+Math.round((random()-.5)*(accent?0:kind===3?80:138));
    const power=(.95+.1*random())*(accent?1.07:1);
    if(kind===3){
      // Off-hand hits stay lighter in rolls. Let the snare wires ring on
      // backbeats and shorten the hat on tight sixteenth-note runs.
      const strength=chord[0]/100*power;
      const rate=.975+.05*random();
      if(d==='k'){
        const grace=blast&&at-lastKick<1900;
        const paired=dense&&at-lastKick<4000;
        lastKick=at;
        playHit(a,start,bank[10+feet++%3],strength*(feet%2?.68:.59)*(grace?.39:paired?.81:1),rate);
        playHit(a,start,bank[5],strength*(grace?.038:id==='rook'?.12:.095),rate*1.04);
        if(at%80000===0&&(short||at%320000===0||id==='rook'&&at%160000===0))
          playHit(a,start,bank[9],.22,rate);
      }else if(d==='s'){
        const roll=at-lastSnare<6200;
        lastSnare=at;
        const hand=sticks++%2;
        playHit(a,start,bank[13+hand],strength*(roll&&hand?.61:.78)*(blast&&roll?.79:1),rate*(hand?.95:.93));
        if(accent&&!roll)playHit(a,start+423,bank[13+1-hand],strength*.093,rate*.89);
        playHit(a,start+55,bank[7],strength*.23,rate*1.2);
      }else if(d==='h'){
        const closed=at-lastHat<5600&&!accent;
        lastHat=at;
        const off=dense&&handHat++%2===1&&!accent;
        playHit(a,start,bank[6],strength*(closed?.335:.43)*(off?.54:dense?.83:1),rate*(closed?1.085:1)*(off?.97:1));
        if(at%20000===0)playHit(a,start,bank[9],strength*.052,rate*1.21);
      }else if(Number(d)>500)playHit(a,start,bank[9],strength*.135,rate);
      else playHit(a,start,bank[Number(d)>150?7:8],strength*(blast?.38:.54),rate*Number(d)/(Number(d)>150?156:89));
      continue;
    }
    const n=Number(d),note=chord[0]+root;
    if(kind===5||kind===6){
      winterVoice(a,start,n,chord,kind===6,0);
      if(a!==b)winterVoice(b,start+189,n,chord,kind===6,1);
      continue;
    }
    const palm=kind===2;
    const fast=dense&&n<=5400;
    const run=fast&&at-lastString<5400;
    lastString=at;
    if(kind===4){
      const high=note>=15;
      const gap=at-lastBass,shift=note-lastPitch;
      const slide=gap<12000&&Math.abs(shift)>=3&&Math.abs(shift)<=7;
      lastBass=at;lastPitch=note;
      const finger=pick++%2;
      const vol=power*(finger?.91:1.02)*(run&&!accent?.91:1);
      // Move into a new fret from the previous pitch. Repeated eighths
      // alternate fingers without an artificial scoop or lead vibrato.
      if(slide)string(a,start,bank[0].subarray(350,1420),.057*vol,1.36,900,0,true,false);
      string(a,start,bank[high?4:3],vol,ratio(note-(high?24:0)),fast?n+380:n,slide?ratio(-shift)-1:0,false,n>16500);
      continue;
    }
    for(let side=0;side<2;side++){
      const out=side?b:a,offset=start+(side?148+Math.round(random()*132):0);
      const detune=ratio((side?.045:-.045)+.038*(random()-.5));
      const amp=power*(short?.95:1)*(side?.93:1);
      const fifth=chord.length>1&&chord[1]-chord[0]===7;
      if(fifth||id==='sable'&&chord.length>1){
        // Two independently picked power chord takes. Alternate the strokes
        // on the tremolo instead of retriggering the same pick transient.
        const up=(pick+side)%2;
        const y=bank[side];
        const art=fast?y.subarray((up?1210:0)+(pick*317+side*79)%670):up?y.subarray(side?3900:3700):y;
        // A high power chord pitched up two octaves also shifts all the
        // cabinet resonances. Keep the low double in the rhythm register.
        const pitch=black&&song!=='glam'?note-7:note;
        const strength=amp*(palm?.88:.74)*(run&&!accent&&up?.81:1);
        string(out,offset,art,strength,detune*ratio(pitch>14?pitch-12:pitch),n+(fast?530:220),fast?.011:0,palm,false);
        if(fast){
          // Low, damped resonance under the pick, played from the bass take.
          string(out,offset+52,bank[3],strength*(palm?.24:.13),ratio(pitch+12),n+420,0,true,false);
          string(out,offset,bank[1-side].subarray(40+pick%4*97),strength*(up?.13:.2),1.15,630,0,true,false);
        }
        // Offset the octave by the pick's travel across the strings.
        if(fifth&&chord[2]-chord[0]===12){
          const delay=up?39:112;
          string(out,offset+delay,bank[2],amp*(palm?.075:.155),detune*ratio(note+12-30),n,0,palm,false);
        }
        if(fifth&&(chord.length===2||chord[2]-chord[0]===12))continue;
      }
      const top=chord[chord.length-1]+root;
      const shimmer=(black||short||run)&&n<=5400;
      const legato=shimmer&&!accent&&pick%4!==0;
      const level=id==='sable'?(chord.length>1?.34:.24):id==='lead'?.57:.6;
      const slide=pick%7===3?-.11:pick%5===1?.052:0;
      // Blend the scratch of each pick with the sustained string. On runs
      // use legato between accents rather than repeating the full attack.
      if(!legato){
        const scratch=bank[side].subarray(0,1200);
        string(out,offset,scratch,amp*(black?.38:.22),1.1+random()*.25,1200,0,true,false);
      }
      const voice=legato?bank[2].subarray(1400+(pick*977+side*139)%4000):bank[2];
      // Vary the attack of repeated fretted notes, and let their tails
      // overlap very slightly while the next string speaks.
      const hand=legato?(pick%2?.77:.91):1;
      const bend=legato?(.004*random()-.002):fast?slide*.22:slide;
      string(out,offset,voice,amp*level*hand,detune*ratio(top-30),shimmer?n+740:n,bend,false,true);
      if((id==='lead'||id==='lux')&&pick%7===5)
        string(out,offset+370,bank[2],amp*.115,detune*ratio(top-18),n*.86,-.16,false,true);
    }
    pick++;
  }
  // Distinct voicing for each seat. Short responses must end inside their slot.
  const bright=black||glam,bass=id==='bass'||id==='breaks5';
  const ceiling=kit?.74:bass?.62:.46;
  const drive=kit?1.25:bass?1.55:prog?1.65:black?2.92:glam?2.22:2.4;
  const high=kit?.94:bass?.42:black?.55:glam?.61:prog?.53:.58;
  for(const out of a===b?[a]:[a,b]){
    let prev=0,dc=0,cone=0;
    const echo=prog?7500:black?(out===a?3030:3520):out===a?7460:10000;
    for(let j=0;j<out.length;j++){
      // Speaker inertia softens pick hash. Retain a clean low band
      // under the overdriven bass so the fundamentals survive fast runs.
      cone+=(bass?.034:.39)*(out[j]-cone);
      const x=(kit?out[j]:bass?out[j]-.37*cone:.72*out[j]+.28*cone)*drive;
      const v=x/(1+Math.abs(x)*.7)+(bass?.31*cone:0);
      prev+=high*(v-prev);dc+=(bass?.003:kit?.005:.014)*(prev-dc);
      const tail=!kit&&!bass&&j>=echo?out[j-echo]*(id==='lead'?(dense?.115:.26):prog?.28:bright?.16:.095):0;
      out[j]=((prev-dc)*ceiling*scale+tail)*Math.min(1,(out.length-j)/580);
    }
  }
  if(song==='pines'&&!short&&!kit&&!bass){
    winterHall(a,false);if(a!==b)winterHall(b,true);
  }
  if(kit&&a!==b)b.set(a);
}

export type Work={song:Song;bank:Samples;channels:number;length:number;entries:[string,Note[],number][]};
export type RenderJob=Omit<Work,'bank'>&{bank?:Samples;scratch:Float32Array<ArrayBuffer>[]};
function run(worker:Worker,data:RenderJob,signal:AbortSignal){
  return new Promise<Float32Array<ArrayBuffer>[]>((resolve,reject)=>{
    const abort=()=>{worker.terminate();reject(Error('Cancelled'));};
    if(signal.aborted){abort();return;}
    signal.addEventListener('abort',abort,{once:true});
    worker.onmessage=e=>{signal.removeEventListener('abort',abort);resolve(e.data);};
    worker.onerror=e=>{signal.removeEventListener('abort',abort);e.preventDefault();reject(Error('Audio worker unavailable'));};
    worker.onmessageerror=()=>{signal.removeEventListener('abort',abort);reject(Error('Invalid audio worker reply'));};
    try{worker.postMessage(data,data.scratch.map(a=>a.buffer));}
    catch(error){signal.removeEventListener('abort',abort);reject(error);}
  });
}
export function studioTracks(keys:Iterable<string>){
  return new Set([...keys,'drums','bass','guitars','lead']);
}
export async function studioParts(decoder:BaseAudioContext,song:Song,signal:AbortSignal,cached?:Samples,needed?:Set<string>){
  const fetchPart=async(path:string)=>{
    const r=await fetch(asset(path),{signal});if(!r.ok)throw Error(path);return r;
  };
  const [chart,bank]:[Chart,Samples]=await Promise.all([
    fetchPart('sonoris/'+song+'.json').then(r=>r.json()),
    cached??fetchPart('assets/music/studio.ogg').then(r=>r.arrayBuffer()).then(x=>{signal.throwIfAborted();return decoder.decodeAudioData(x);}).then(splitBank)
  ]);
  signal.throwIfAborted();
  const buffers=new Map<string,AudioBuffer>();
  const jobs=new Map<string,Work>();
  // A fight only uses a few solo slots. Render each requested slot in its
  // own 2.5s buffer, retaining the original bank offset as the variation seed.
  // Studio and offline export still use the complete contiguous banks.
  for(const [id,events] of Object.entries(chart)){
    const match=/^(breaks|rivals)(\d+)$/.exec(id);
    const name=match&&!needed?match[1]:id;
    const length=(match?needed?1:name==='breaks'?19:14:32)*80000;
    const channels=['bass','rook','drums','blitz'].includes(name)?1:2;
    if(!jobs.has(name))jobs.set(name,{bank,song,length,channels,entries:[]});
    jobs.get(name)!.entries.push([id,events,match?Number(match[2])*80000:0]);
  }
  async function prepare(names:Iterable<string>){
    let worker:Worker|undefined;
    let scratch:RenderJob['scratch']=[];
    let fallback=typeof Worker==='undefined'||location.protocol==='file:';
    try{
      for(const name of names){
        if(signal.aborted)throw Error('Superseded');
        if(buffers.has(name))continue;
        const job=jobs.get(name);
        if(!job){
          // The first two hybrid scores keep the original rhythm section as
          // rendered stems. Do not discard all the sampled guest tracks.
          if((song!=='rent'&&song!=='chainsaw')||!['bass','guitars','lead','drums'].includes(name))
            throw Error('Missing chart: '+name);
          const response=await fetchPart('sonoris/tour/'+song+'/'+name+'.ogg');
          const raw=await response.arrayBuffer();
          signal.throwIfAborted();
          const stem=await decoder.decodeAudioData(raw);
          if(Math.abs(stem.duration-80)>.035)throw Error('Unaligned '+name);
          if(signal.aborted)throw Error('Superseded');
          buffers.set(name,stem);
          continue;
        }
        let pcm:Float32Array<ArrayBuffer>[]|undefined;
        if(!fallback){
          try{
            const first=!worker;
            worker??=new Worker('dist/music/renderWorker.js?r29a',{type:'module'});
            pcm=await run(worker,{...job,bank:first?bank:undefined,scratch},signal);
            scratch=pcm;
          }catch{if(signal.aborted)throw Error('Superseded');worker?.terminate();worker=undefined;fallback=true;}
        }
        if(signal.aborted)throw Error('Superseded');
        const buf=decoder.createBuffer(job.channels,job.length,hz);
        if(pcm)pcm.forEach((a,i)=>buf.copyToChannel(a,i));
        else{
          for(const [id,events,offset] of job.entries){
            await new Promise(r=>setTimeout(r,0));
            if(signal.aborted)throw Error('Superseded');
            renderTrack(buf,bank,events,id,song,job.length===80000?0:offset,offset);
          }
        }
        buffers.set(name,buf);
      }
    }finally{worker?.terminate();scratch=[];}
  }
  // Full Studio sessions also need the parts absent from hybrid charts.
  await prepare(needed??studioTracks(jobs.keys()));
  return {buffers,bank,prepare,score:attacks(chart)};
}
