import {asset} from '../platform/asset.js';
import {Live,nameOf,pairs,type Pair} from './live.js';

export function installStudio(live:Live,volume:()=>number,launch:(p:Pair)=>void){
  const el=document.createElement('section');
  el.id='studio';el.hidden=true;
  el.innerHTML=`<style>
  #studio{position:fixed;inset:0;background:#080711;z-index:102;display:grid;place-items:center}
  #studio[hidden]{display:none}
  #console{container-type:inline-size;width:min(100vw,177.77vh);aspect-ratio:16/9;background-size:cover}
  #console main{padding:3cqw 5cqw;height:100%;background:linear-gradient(100deg,#100a19fa,#170822b8);font:700 1.52cqw monospace;color:#ffeed3;display:flex;flex-direction:column;justify-content:space-between}
  #console header,#console footer,#console article,#console nav{display:flex;gap:1cqw;align-items:center}
  #console h1{margin:0 auto 0 0;font:italic 1000 4cqw sans-serif;letter-spacing:-.2cqw;text-shadow:.3cqw .3cqw #c32060}
  #console h3,#console p{margin:0}
  #console h3{color:#ffce69;letter-spacing:.12em}
  #console button{font:inherit;color:inherit;cursor:pointer;background:#231129eb;border:1px solid #9f5679;padding:1cqw 1.5cqw;touch-action:manipulation}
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
  #console output{display:block;color:#85ffe5;font-size:1.8cqw}
  #console nav{padding:1cqw;background:#100917ef}
  #console input{flex:1;accent-color:#f94788;min-width:0}
  #console time{width:8cqw}
  </style><div id="console"><main>
  <header><h1>SONORIS LIVE</h1><button id="leaveLive">BACK ↗</button></header>
  <h3>GLASS CROWN  /  96 BPM  /  4–BAR CHANGES</h3>
  <article><label>DRUMS</label><button data-kit="jax">JAX<small>Glam backbeat</small></button><button data-kit="rook">ROOK<small>Death • double kick</small></button></article>
  <article><label>RHYTHM</label><button data-guitar="vix">VIX<small>Power chords</small></button><button data-guitar="sable">SABLE<small>Black • tremolo</small></button><button data-guitar="iris">IRIS<small>Prog • 7 + 7 + 2</small></button></article>
  <article id="stems"><label>SOLO</label>${['DRUMS','RHYTHM','DEX • BASS','POLLY • LEAD'].map(label=>'<button aria-pressed="false">'+label+'<i></i></button>').join('')}</article>
  <output></output>
  <nav><button id="transport">PAUSE</button><time></time><input aria-label="Song position" type="range" min="0" max="79.99" step=".01" value="0"><button id="restart">↻ START</button></nav>
  <footer><button id="compare">JAX + VIX</button><button id="extreme">ROOK + SABLE</button><button id="takeLive">PLAY GLAM CITY ▶</button></footer>
  <p>Audio preview only • Your saved combat lineup stays equipped.</p>
  </main></div>`;
  document.body.append(el);
  const get=(s:string)=>el.querySelector<HTMLButtonElement>(s)!;
  get('#console').style.backgroundImage='url("'+asset('assets/glam2.png')+'")';
  const slider=el.querySelector('input')!;
  const fallback=new Audio();fallback.loop=true;
  let state='loading',intended=true,frame=0,serial=0,pair=pairs[4];
  const stems=Array.from(el.querySelectorAll<HTMLButtonElement>('#stems button'));
  let solo=-1;
  function isolate(i:number){
    solo=i;live.solo(i);
    stems.forEach((button,k)=>button.setAttribute('aria-pressed',String(k===i)));
  }
  stems.forEach((button,i)=>button.onclick=()=>isolate(i===solo?-1:i));
  const meters=stems.map(b=>b.querySelector('i')!);
  function sync(){
    if(el.hidden||state==='loading')return;
    const play=intended&&!document.hidden;
    if(state==='stereo'){
      if(play)void fallback.play().catch(()=>{intended=false;});else fallback.pause();
    }else if(play&&!live.running)live.play(pair);
    else if(!play&&live.running)live.pause();
  }
  function select(p:Pair){
    pair=p;
    if(state==='live')live.queue(p);
    el.querySelectorAll<HTMLButtonElement>('article button').forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.kit===p.kit||b.dataset.guitar===p.guitar));
    });
  }
  el.querySelectorAll<HTMLButtonElement>('article button').forEach(b=>{
    b.onclick=()=>select({kit:b.dataset.kit??pair.kit,guitar:b.dataset.guitar??pair.guitar});
  });
  get('#compare').onclick=()=>select(pairs[0]);
  get('#extreme').onclick=()=>select(pairs[4]);
  const seek=(t:number)=>{if(state==='live')live.seek(t);else if(state==='stereo')fallback.currentTime=t;};
  get('#restart').onclick=()=>seek(0);
  slider.oninput=()=>seek(Number(slider.value));
  get('#transport').onclick=()=>{intended=!intended;live.unlock();sync();};
  function draw(){
    if(el.hidden)return;
    const t=state==='live'?live.time:fallback.currentTime,left=live.left;
    meters.forEach((m,i)=>m.style.transform='scaleX('+live.peak(i)+')');
    slider.value=String(t);
    get('time').textContent=Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
    get('output').textContent=state==='loading'?'Loading seven instrument parts…':state==='stereo'?'Original stereo mix • live parts unavailable':
      nameOf(live.current)+(left>0?'  →  '+nameOf(pair)+' in '+left.toFixed(1)+'s':'  •  BAR '+(1+Math.floor(t/2.5))+' / 32');
    get('#transport').textContent=intended?'PAUSE':'PLAY';
    frame=requestAnimationFrame(draw);
  }
  function close(){isolate(-1);serial++;el.hidden=true;cancelAnimationFrame(frame);live.pause();fallback.pause();}
  get('#leaveLive').onclick=close;
  get('#takeLive').onclick=()=>{close();launch(pair);};
  document.addEventListener('visibilitychange',sync);
  return {visible:()=>!el.hidden,close,dispose(){close();document.removeEventListener('visibilitychange',sync);el.remove();},
    async open(){
      const key=++serial;el.hidden=false;intended=true;state='loading';slider.disabled=true;
      select(pairs[4]);live.unlock();draw();
      try{
        await live.ready();
        if(key!==serial)return;
        live.volume(volume()||.85);live.seek(0);state='live';
      }catch{
        if(key!==serial)return;
        state='stereo';fallback.src=asset('assets/music/glam.mp3');fallback.volume=volume()||.85;
      }
      stems.forEach(b=>b.disabled=state!=='live');
      slider.disabled=false;sync();
    }
  };
}
