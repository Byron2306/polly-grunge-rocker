import type {Part} from './live.js';

// Two parallel paths allow a level-matched comparison without losing the clock.
export function cabinet(ctx:BaseAudioContext,input:AudioNode,output:AudioNode,strip:number){
  const dry=ctx.createGain(),wet=ctx.createGain();
  dry.gain.value=0;
  input.connect(dry);dry.connect(output);
  let chain=input;
  function eq(type:BiquadFilterType,hz:number,db=0,q=.72){
    const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.gain.value=db;
    chain.connect(f);chain=f;
  }
  if(strip===0){
    eq('highpass',34);eq('peaking',360,-2);eq('highshelf',6200,-2.8);
  }else{
    const bass=strip===2;
    eq('highpass',bass?35:88);
    eq('peaking',bass?110:320,bass?-1.6:-3.4);
    // Asymmetric string saturation generates upper partials missing from the DI.
    const amp=ctx.createWaveShaper(),drive=bass?8:4;
    amp.curve=Float32Array.from({length:2049},(_,i)=>{
      const v=(i/1024-1)*drive;
      return (Math.tanh(v+.23)-Math.tanh(.23))*(bass?.173:.31);
    });
    chain.connect(amp);chain=amp;
    eq('peaking',bass?690:2050,bass?4.5:3.6,1.1);
    eq('lowpass',bass?3200:strip===1?5600:6700);
  }
  if(strip!==2){
    for(const [delay,amount] of [[.013,.108],[.024,.083],[.039,.055]]){
      const d=ctx.createDelay(.06),tap=ctx.createGain();
      d.delayTime.value=delay;tap.gain.value=amount;
      chain.connect(d);d.connect(tap);tap.connect(wet);
    }
  }
  chain.connect(wet);wet.connect(output);
  return (on:boolean)=>{
    dry.gain.setTargetAtTime(on?0:1,ctx.currentTime,.012);
    wet.gain.setTargetAtTime(on?1:0,ctx.currentTime,.012);
  };
}

// Follow the recorded transients, not a generic beat grid. Alternate takes.
export function roomTrack(ctx:BaseAudioContext,id:Part,stem:AudioBuffer,kit:AudioBuffer){
  const rate=16000,src=stem.getChannelData(0),samples=kit.getChannelData(0);
  const buffer=ctx.createBuffer(1,rate*80,rate),out=buffer.getChannelData(0);
  let prev=0,low=0,last=-9999,kicks=0,snares=0,body=0,wire=0;
  for(let i=0;i<out.length;i+=80){
    let bass=0,mid=0;
    for(let j=i;j<i+80;j++){
      const v=src[2*j];low+=.054*(v-low);prev+=.38*(v-prev);
      bass+=low*low;mid+=(prev-low)**2;
    }
    const kick=bass>.22&&bass>body*2.35&&i-last>800;
    const attack=mid>.24&&mid>wire*3.4&&i-last>800;
    body=.77*body+.23*bass;wire=.8*wire+.2*mid;
    if(!kick&&!attack)continue;
    // Classify the body over 30 ms. The first 5 ms of a kick can look like
    // snare wire and a single hit must never trigger two layers.
    let bottom=bass,snap=mid,l=low,m=prev;
    for(let j=i+80;j<Math.min(i+480,out.length);j++){
      const v=src[2*j];l+=.054*(v-l);m+=.38*(v-m);
      bottom+=l*l;snap+=(m-l)**2;
    }
    const snare=snap>bottom;
    if((snare?snap:bottom)<1)continue;
    last=i;
    const start=(snare?3+snares++%2:kicks++%3)*5120;
    const velocity=Math.min(1,Math.sqrt((bass+mid)*.72))*(snare?.24:.19)*(id==='rook'?.92:1);
    const speed=1+(((kicks+snares)*17)%11-5)*.003;
    for(let n=0;n<5040&&n+i<out.length;n++)out[n+i]+=velocity*samples[start+Math.floor(n*speed)];
  }
  return buffer;
}
