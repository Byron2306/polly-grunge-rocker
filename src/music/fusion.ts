import {asset} from '../platform/asset.js';

export function lineup(duo:boolean,bass:boolean,live:boolean,kit:boolean,low:boolean){
  return [live&&duo&&kit,live&&bass&&low];
}

// The two MP3 channels store independent mono parts. Both share one sample clock.
export function installFusion(panel:HTMLElement,audio:HTMLAudioElement,ctx?:AudioContext){
  const row=document.createElement('div');
  row.id='fusion';
  row.innerHTML='<button title="Compare the host recording and the recruited band">BAND MIX</button><button title="Jax · Punk drum fills">JAX · PUNK</button><button title="Doom bass sustain">BASS · DOOM</button>';
  panel.append(row);
  const [main,kit,low]=Array.from(row.querySelectorAll('button'));
  const gains=ctx?[ctx.createGain(),ctx.createGain()]:[];
  for(const g of gains){g.gain.value=0;g.connect(ctx!.destination);}
  let live=true,drums=true,bass=true,duo=false,recruited=false,failed=false;
  let part:AudioBuffer|undefined,source:AudioBufferSourceNode|undefined;
  let pending:AbortController|undefined;
  let origin=0,ticket=0,previous='';
  function stop(){
    if(source){source.stop();source.disconnect();source=undefined;}
  }
  function update(){
    const key=[live,drums,bass,duo,recruited,!!part,failed,audio.volume,ctx?.state].join(',');
    if(key===previous)return;
    previous=key;
    const enabled=lineup(duo,recruited,live,drums,bass);
    const labels=[!ctx||failed?'HOST ONLY':!duo?'SOLO':!live?'HOST MIX':!part?'LOADING…':ctx.state!=='running'?'TAP MIX':'BAND MIX',
      !duo?'NO JAX':drums?'JAX · PUNK':'JAX OFF',!recruited?'NO BASS':bass?'BASS · DOOM':'BASS OFF'];
    [main,kit,low].forEach((b,i)=>{
      b.disabled=!ctx||failed||!duo||(i===2&&!recruited);
      const active=!b.disabled&&(i===0?live:enabled[i-1]);
      b.setAttribute('aria-pressed',String(active));
      b.style.color=active?['#fff5db','#71ffdc','#ffc455'][i]:'#b79daa';
      b.textContent=labels[i];
    });
    gains.forEach((g,i)=>g.gain.setTargetAtTime(enabled[i]?audio.volume:0,ctx!.currentTime,.022));
  }
  [main,kit,low].forEach((b,i)=>b.onclick=()=>{
    if(ctx?.state==='suspended')void ctx.resume().catch(()=>{});
    else if(i===0)live=!live;
    else if(i===1)drums=!drums;
    else bass=!bass;
    b.blur();update();
  });
  function tick(jax:boolean,joined:boolean){
    duo=jax;recruited=joined;
    update();
    if(!part||!ctx||ctx.state!=='running'||!duo||audio.paused||audio.seeking||audio.readyState<3){
      stop();return;
    }
    const now=ctx.currentTime,position=audio.currentTime;
    const delta=Math.abs((now-origin)%part.duration-position);
    if(source&&Math.min(delta,Math.abs(delta-part.duration))<.055)return;
    stop();
    const src=ctx.createBufferSource(),split=ctx.createChannelSplitter(2);
    src.buffer=part;src.loop=true;
    src.connect(split);
    gains.forEach((gain,i)=>split.connect(gain,i));
    src.onended=()=>split.disconnect();
    src.start(now,position%part.duration);origin=now-position;source=src;
  }
  const events=['pause','seeking','waiting','ended'];
  events.forEach(name=>audio.addEventListener(name,stop));
  return {
    tick,
    clear(){ticket++;pending?.abort();pending=undefined;stop();part=undefined;},
    async load(id:string){
      pending?.abort();
      const n=++ticket;
      stop();part=undefined;failed=false;update();
      if(!ctx)return;
      try{
        const {signal}=pending=new AbortController();
        const response=await fetch(asset('assets/music/'+id+'-guests.mp3'),{signal});
        if(!response.ok)throw Error();
        const raw=await response.arrayBuffer();
        if(n!==ticket)return;
        const decoded=await ctx.decodeAudioData(raw);
        if(decoded.numberOfChannels!==2||Math.abs(decoded.duration-80)>.08)throw Error();
        if(n===ticket)part=decoded;
      }catch{if(n===ticket)failed=true;}finally{if(n===ticket)pending=undefined;}
    },
    dispose(){
      ticket++;pending?.abort();pending=undefined;stop();part=undefined;
      events.forEach(name=>audio.removeEventListener(name,stop));
      gains.forEach(g=>g.disconnect());
    }
  };
}
