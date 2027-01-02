import {access} from '../platform/access.js';
import {concert} from './concert.js';
import {installTapes} from './tapes.js';
function noiseMeter(t:number){
  const phrase=Math.floor(t/2.5),tick=Math.floor(t/.15625)%16;
  if(phrase>=24&&phrase<28){
    return (49+(phrase-24)*3+Math.floor(tick/7))+' / 68 • '+(tick>=14?'2':'7')+'/8';
  }
  return (1+Math.floor(t/1.25)+(phrase>=28?4:0))+' / 68 • 4/4';
}
import {measure} from './seven.js';
import {Recorder} from './recorder.js';
import {installRoom} from './room.js';
import {variations} from './director.js';
import {influences} from './influence.js';
import {relation,cueFor} from '../sim/learning.js';
import {setlist,barTime,bars,chemistry,type Song,type Cue} from './chemistry.js';
import {asset} from '../platform/asset.js';
import {Live,nameOf,pairs,type Pair} from './live.js';

export function installStudio(live:Live,volume:()=>number,launch:(p:Pair,song:Song)=>void,seat:(p:Pair)=>boolean){
  const el=document.createElement('section');
  el.id='studio';el.hidden=true;
  el.innerHTML=`<style>
  #studio{position:fixed;inset:0;background:#080711;z-index:102;display:grid;place-items:center}
  #studio[hidden]{display:none}
  #console{container-type:inline-size;width:min(100vw,177.77vh);aspect-ratio:16/9;background-size:cover}
  #console main{padding:1.7cqw 4cqw;height:100%;background:linear-gradient(100deg,#100a19fa,#170822b8);font:700 1.4cqw monospace;color:#ffeed3;display:flex;flex-direction:column;justify-content:space-between}
  #console .tape{display:flex;gap:.45cqw;align-items:center}
  #console .tape button{font:bold 1.32cqw monospace;color:#ff91aa;white-space:nowrap}
  #console .tape button[aria-pressed=true]{background:#ae214c;color:white;border-color:#ff6996}
  #console .tape .wav{color:#7bffe0}
  #console .tape button:disabled{opacity:.5}
  #console .tape [hidden]{display:none}
  #console header,#console footer,#console article,#console nav{display:flex;gap:1cqw;align-items:center}
  #console h1{margin:0 auto 0 0;font:italic 1000 3.4cqw sans-serif;letter-spacing:-.2cqw;text-shadow:.3cqw .3cqw #c32060}

  #console h3,#console p{margin:0}
  #console h3{color:#ffce69;letter-spacing:.12em}
  #console button{font:inherit;color:inherit;cursor:pointer;background:#231129eb;border:1px solid #9f5679;padding:.7cqw .9cqw;touch-action:manipulation}
  #console button:hover{outline:2px solid #ffe398}
  #console button:disabled{opacity:.52}
  #console button[aria-pressed=true]{background:#114141;color:#96ffe1;border-color:#78ffdc}
  #console #takeLive{background:#ffcf5c;color:#2a1022}
  #console article{align-items:stretch}
  #console article button,#console footer button{flex:1}
  #console article label{width:12cqw;align-self:center;color:#ff82b5}
  #console #stems button{font-size:1.3cqw;padding:.65cqw;flex:1}
  #console #stems i{display:block;background:repeating-linear-gradient(90deg,#83ffcb 0 4%,transparent 4% 5%);height:.6cqw;margin-top:.6cqw;transform-origin:left;transform:scaleX(0)}
  #console small{display:block;font-size:1.25cqw;margin-top:.35cqw}
  #console output{display:block;color:#85ffe5;font-size:1.52cqw}
  #console nav{padding:1cqw;background:#100917ef}
  #console input{flex:1;accent-color:#f94788;min-width:0}
  #console time{width:8cqw}
  #console #songs button{font-size:.96cqw;line-height:1.08;padding:.3cqw}
  #console #songs button[aria-pressed=true]{color:#241325;background:#ffce69}
  #console #chem{display:flex;align-items:center;justify-content:space-between;gap:.8cqw}
  #console #trade{background:#9e2153;color:white;border-color:#ff91b7}
  #console #chem b{color:#ffcf5c;font-size:1.5cqw;margin-right:auto}
  #console #trade{background:#9e2153;color:white;border-color:#ff91b7}
  #console #chem button{color:#ffbace}
  #console #calls button{font-size:1.27cqw;white-space:nowrap}
  #console #spot{color:#ffdc8c;margin-left:auto}
  #console p{font-size:1.18cqw;color:#ebc4df}
  </style><div id="console"><main>
  <header><h1>SONORIS LIVE</h1><h3></h3><span class="tape"></span><button id="watch">STAGE</button><button id="enterE">JAM ROOM ▶</button><button id="leaveLive">BACK ↗</button></header>
  <article id="songs">${Object.entries(setlist).map(([id,s])=>'<button data-song="'+id+'">'+s.title.toUpperCase()+'</button>').join('')}</article>
  <article><label>DRUMS</label><button data-kit="jax">JAX<small>Punk • backbeat</small></button><button data-kit="rook">ROOK<small>Death • double kick</small></button><button data-kit="blitz">BLITZ<small>Thrash • gallop</small></button></article>
  <article><label>RHYTHM</label><button data-guitar="vix">VIX<small>Power chords</small></button><button data-guitar="sable">SABLE<small>Black • tremolo</small></button><button data-guitar="iris">IRIS<small>Prog • 7 + 7 + 2</small></button><button data-guitar="lux">LUX<small>Glam • harmony</small></button></article>
  <div id="chem"><b></b><button id="learned">LESSONS ON</button><button id="auto">AUTO ON</button><button id="trade">TRADE SOLOS</button></div>
  <article id="calls"><label>SIGNATURE</label><button id="stageTrade" hidden>TRADE</button>${['kit','guitar','bass','lead','duet'].map(c=>'<button data-call="'+c+'"></button>').join('')}</article>
  <article id="stems"><label>ISOLATE</label>${['DRUMS','RHYTHM','DEX • BASS','POLLY • LEAD'].map(label=>'<button aria-pressed="false">'+label+'<i></i></button>').join('')}</article>
  <nav><output></output><span id="spot"></span></nav>
  <nav><button id="transport">PAUSE</button><time></time><input aria-label="Song position" type="range" min="0" max="79.99" step=".01" value="0"><button id="restart">↻ START</button></nav>
  <footer><button id="compare">JAX + VIX</button><button id="extreme">ROOK + SABLE</button><button id="hair">BLITZ + LUX</button><button id="seatPair">SEAT IN GARAGE</button><button id="takeLive">PLAY GLAM CITY ▶</button></footer>
  <p>REC captures the live mix for up to 3 min • STOP → TAPES → SAVE LAST TAKE for exact replay • Lineups switch every 4 bars.</p>
  </main></div>`;
  document.body.append(el);
  const get=(s:string)=>el.querySelector<HTMLButtonElement>(s)!;
  get('#console').style.backgroundImage='url("'+asset('assets/glam2.png')+'")';
  const stage=concert(get('#console'));
  const slider=el.querySelector('input')!;
  const fallback=new Audio();fallback.loop=true;
  let song:Song='glam';
  // Keep selection feedback immediate but collapse rapid browsing into one render.
  let browseTimer:number|undefined;
  let state='loading',intended=true,frame=0,serial=0,pair=pairs[5];
  const stems=Array.from(el.querySelectorAll<HTMLButtonElement>('#stems button'));
  let solo=-1;
  function isolate(i:number){
    solo=i;live.solo(i);
    stems.forEach((button,k)=>button.setAttribute('aria-pressed',String(k===i)));
  }
  stems.forEach((button,i)=>button.onclick=()=>isolate(i===solo?-1:i));
  const meters=stems.map(b=>b.querySelector('i')!);
  const room=installRoom(get('#console'),live,{
    recall(s,at){
      pair=s.pair;state='loading';select(pair);intended=true;live.unlock();void load(s.song,at);
    },
    select,play:()=>get('#transport').click(),status:()=>state,label:()=>{
      label(pair);
      get('#auto').textContent=live.auto?'AUTO ON':'AUTO OFF';
      get('#trade').textContent=cueFor(live.skills,pair)==='duet'?'PLAY DUET':chemistry(pair).feud?'⚡ RIVALRY':'TRADE SOLOS';
    }
  });
  get('#enterE').onclick=()=>{stage.show(false);room.open();};
  const recorder=new Recorder(live.output);
  const tapes=installTapes(get('#console'),recorder,()=>{intended=false;sync();});
  const panels=Array.from(el.querySelectorAll<HTMLElement>('.tape')).map(host=>{
    host.innerHTML='<button class="capture" title="Record the stereo mix">● REC</button><button class="wav" hidden>↓ WAV</button><button class="archive">TAPES</button>';
    const rec=host.querySelector<HTMLButtonElement>('.capture')!,wav=host.querySelector<HTMLButtonElement>('.wav')!;
    rec.onclick=()=>{
      if(recorder.recording){recorder.stop();return;}
      if(state!=='live'||recorder.busy)return;
      live.unlock();
      const title=el.querySelector<HTMLInputElement>('#titleE')!.value.trim();
      void recorder.start(title||setlist[song].title+'-'+nameOf(live.current));
      intended=true;sync();
    };
    wav.onclick=()=>recorder.download();
    const archive=host.querySelector<HTMLButtonElement>('.archive')!;
    archive.onclick=()=>tapes.open();
    return {rec,wav,archive};
  });
  const bounce=get('#bounce');
  bounce.onclick=()=>{
    if(state!=='live'||recorder.busy||recorder.recording)return;
    const title=el.querySelector<HTMLInputElement>('#titleE')!.value.trim();
    get('#msgE').textContent='Rendering all instruments from bar 1. Keep playing while the file is made.';
    void recorder.bounce(title||setlist[song].title+'-'+nameOf(pair),()=>live.bounce(pair)).then(()=>{
      get('#msgE').textContent=recorder.error||'80 seconds ready • TAPES to save or ↓ WAV to download.';
    });
  };
  let previous='';
  function updateRecorder(){
    const sec=Math.floor(recorder.seconds);
    const label=recorder.recording?'■ STOP '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):recorder.busy?'SAVING…':'● REC';
    const key=label+recorder.ready+state+recorder.error;
    if(key===previous)return;
    previous=key;bounce.disabled=state!=='live'||recorder.busy||recorder.recording;
    for(const {rec,wav,archive} of panels){
      archive.disabled=recorder.recording||recorder.busy;
      rec.textContent=label;rec.disabled=state!=='live'||recorder.busy;
      rec.setAttribute('aria-pressed',String(recorder.recording));
      wav.hidden=!recorder.ready||recorder.recording||recorder.busy;
    }
    if(recorder.error){get('#msgE').textContent=recorder.error;get('p').textContent=recorder.error;}
  }
  function sync(){
    if(el.hidden||state==='loading')return;
    const play=intended&&!document.hidden;
    if(!play)recorder.stop();
    if(state==='stereo'){
      if(play)void fallback.play().catch(()=>{intended=false;});else fallback.pause();
    }else if(play&&!live.running)live.play(pair);
    else if(!play&&live.running)live.pause();
  }
  function label(p:Pair){
    const parts=[p.kit,p.guitar].flatMap(id=>influences(live.skills,id).map(x=>id.toUpperCase()+' • '+x.title));
    const featured=variations(live.skills,p);
    if(featured.length)parts.push('AUTO • '+featured.map(v=>v.id.toUpperCase()+' '+v.genre+' '+v.level).join(' / '));
    get('#learned').textContent=parts.length?(live.trained?'LESSONS ON':'LESSONS OFF'):'NO LESSONS';
    get('#learned').disabled=!parts.length||state==='stereo';
    get('p').textContent=relation(live.skills,p.kit,p.guitar).toUpperCase()+'  /  '+
      (parts.length?parts.join('   +   '):'Garage → Cross-train to learn new parts. Lineup switches every four bars.');
  }
  get('#learned').onclick=()=>{live.useLessons(!live.trained);room.lessons();label(pair);};
  let returnToBay:(()=>void)|undefined;
  get('#seatPair').onclick=()=>{
    get('#seatPair').textContent=seat(pair)?'✓ LINEUP SAVED':'RECRUIT BOTH FIRST';
  };
  function select(p:Pair){
    get('#seatPair').textContent='SEAT IN GARAGE';
    label(p);
    pair=p;room.pair(p);
    const info=chemistry(p);
    get('#chem b').textContent=info.name.toUpperCase()+'  /  '+info.style;
    get('#trade').textContent=cueFor(live.skills,p)==='duet'?'PLAY DUET':info.feud?'⚡ RIVALRY':'TRADE SOLOS';
    el.querySelectorAll('button[data-call]').forEach((b,i)=>b.textContent=[p.kit,p.guitar,'Dex','Polly','Duet'][i].toUpperCase());
    if(state==='live')live.queue(p);
    el.querySelectorAll<HTMLButtonElement>('[data-kit],[data-guitar]').forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.kit===p.kit||b.dataset.guitar===p.guitar));
    });
  }
  el.querySelectorAll<HTMLButtonElement>('[data-kit],[data-guitar]').forEach(b=>{
    b.onclick=()=>select({kit:b.dataset.kit??pair.kit,guitar:b.dataset.guitar??pair.guitar});
  });
  get('#hair').onclick=()=>select(pairs[11]);
  function call(c:Cue){
    if(state!=='live')return;
    isolate(-1);live.unlock();intended=true;sync();live.cue(c);
  }
  get('#trade').onclick=()=>call(cueFor(live.skills,pair)??'trade');
  get('#auto').onclick=()=>{live.setAuto(!live.auto);room.auto();get('#auto').textContent=live.auto?'AUTO ON':'AUTO OFF';};
  el.querySelectorAll<HTMLButtonElement>('[data-call]').forEach(b=>b.onclick=()=>call(b.dataset.call as Cue));
  el.querySelectorAll<HTMLButtonElement>('[data-song]').forEach(b=>b.onclick=()=>void load(b.dataset.song as Song));
  get('#compare').onclick=()=>select(pairs[0]);
  get('#extreme').onclick=()=>select(pairs[song==='seven'?6:5]);
  const seek=(t:number)=>{if(state==='live')live.seek(t);else if(state==='stereo')fallback.currentTime=t;};
  get('#restart').onclick=()=>seek(0);
  slider.oninput=()=>seek(Number(slider.value));
  get('#transport').onclick=()=>{intended=!intended;live.unlock();sync();};
  let nextPaint=0;
  function paint(selector:string,value:string){
    const node=get(selector);
    if(node.textContent!==value)node.textContent=value;
  }
  const jamPanel=get("#labE");
  function draw(){
    if(el.hidden)return;
    if(state==='live')live.tick();
    frame=requestAnimationFrame(draw);
    if(performance.now()<nextPaint)return;
    nextPaint=performance.now()+40;
    updateRecorder();
    // Keep audio and recording live without repainting a covered mixer.
    if(!jamPanel.hidden){room.frame();return;}
    const t=state==='live'?live.time:state==='stereo'?fallback.currentTime:0,left=live.left;
    paint('#spot',live.spotlight);
    const levels=meters.map((_,i)=>live.peak(i));
    meters.forEach((m,i)=>m.style.transform='scaleX('+levels[i]+')');
    const pulse=state==='live'?live.performance():{beat:t*setlist[song].bpm/60,hits:{},featured:[]};
    stage.draw(pulse,state==='live'?live.current:pair,levels,solo,state!=='loading');
    slider.value=String(t);
    paint('time',Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0'));
    paint('output',state==='loading'?'Loading live parts…':state==='stereo'?'Original stereo mix • live parts unavailable':
      nameOf(live.current)+(left>0?'  →  '+nameOf(pair)+' in '+left.toFixed(1)+'s':'  •  BAR '+(song==='noise'?noiseMeter(t):song==='seven'?measure(t*1000):(1+Math.floor(t/barTime(song)))+' / '+bars(song))));
    paint('#transport',intended?'PAUSE':'PLAY');
  }
  function close(){if(el.hidden)return;clearTimeout(browseTimer);tapes.close();recorder.stop();room.end();live.useLessons(true);isolate(-1);serial++;el.hidden=true;cancelAnimationFrame(frame);live.release();fallback.pause();fallback.removeAttribute("src");fallback.load();returnToBay?.();returnToBay=undefined;}
  get('#leaveLive').onclick=close;
  get('#takeLive').onclick=()=>{close();launch(pair,song);};
  document.addEventListener('visibilitychange',sync);
  function load(id:Song,at=0){
    recorder.stop();room.song(id);
    clearTimeout(browseTimer);
    if(state==='loading'||id!==live.song)live.release();
    const key=++serial;
    live.pause();fallback.pause();
    if(fallback.hasAttribute('src')){fallback.removeAttribute('src');fallback.load();}
    isolate(-1);song=id;state='loading';slider.disabled=true;
    get('output').textContent='Loading live parts…';
    get('h3').textContent=setlist[id].bpm+' BPM  /  '+(id==='noise'?68:id==='seven'?72:bars(id))+' BARS';
    get('#extreme').textContent=id==='seven'?'ROOK + IRIS':'ROOK + SABLE';
    get('[data-guitar="iris"] small').textContent=id==='seven'?'Prog • shifting meter':'Prog • 7 + 7 + 2';
    get('#takeLive').textContent=id==='noise'?'PLAY CAPITAL ▶':id==='seven'?'PLAY MERIDIAN ▶':id==='pines'?'PLAY FROSTMERE ▶':id==='marrow'?'PLAY OSSUARY ▶':id==='rust'?'PLAY RUST ▶':id==='punk'?'PLAY PUNK ▶':id==='glam'?'PLAY GLAM CITY ▶':'PLAY RAT HOLE ▶';
    el.querySelectorAll<HTMLButtonElement>('[data-song]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.song===id)));
    const controls=el.querySelectorAll<HTMLButtonElement>('#stems button,[data-call],#trade,#stageTrade,#auto');
    controls.forEach(b=>b.disabled=true);
    live.unlock();
    browseTimer=window.setTimeout(()=>void prepareSong(),180);
    async function prepareSong(){
      if(key!==serial)return;
      try{
        await live.ready(id);
        if(key!==serial)return;
        live.volume(volume()*access.music/100);live.seek(at);state='live';
      }catch{
        if(key!==serial)return;
        live.release();state='stereo';fallback.src=asset('assets/music/'+(id==='backline'?'backline-jax':id)+'.mp3');fallback.volume=volume()*access.music/100;fallback.currentTime=at;
      }
      get('h3').textContent=setlist[id].bpm+' BPM  /  '+(state==='stereo'?'STEREO':live.studio?'STUDIO':'CLASSIC');
      label(pair);controls.forEach(b=>b.disabled=state!=='live');
      slider.disabled=false;sync();
    }
  }
  return {visible:()=>!el.hidden,close,dispose(){close();recorder.dispose();document.removeEventListener('visibilitychange',sync);el.remove();},
    open(fromBay?:Pair,seated?:Pair,done?:()=>void){
      stage.show(false);returnToBay=done;
      if(seated)pair=seated;
      get('#takeLive').hidden=!!fromBay;get('#leaveLive').textContent=fromBay?'GARAGE ↗':'BACK ↗';
      if(fromBay){song='backline';pair=fromBay;}
      cancelAnimationFrame(frame);el.hidden=false;
      get('main').scrollTop=0;jamPanel.scrollTop=0;intended=true;state='loading';
      room.start(song,pair);if(fromBay)room.open();select(pair);draw();load(song);
    }
  };
}
