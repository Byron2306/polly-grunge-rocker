import {drummers,practiceDrummer} from '../sim/roster.js';
import {asset} from '../platform/asset.js';

export const guests=[
  ['host','Original','POLLY','Grunge','Listen for the original riff and backbeat.'],
  ['black','Black Metal','SABLE','Tremolo guitar','Rapid alternate picking above the riff.'],
  ['death','Death Metal','ROOK','Double kick','Listen for the short chugs and paired kicks.'],
  ['prog','Prog','IRIS','Tapping','Count the accents in groups of 7 + 7 + 2.']
];
const pair=[
 ['jax','JAX · PUNK','JAX','Long stun','Stuns a second rival for 1.75s. Attack the free target.'],
 ['rook','ROOK · DEATH','ROOK','Double kick','Two quick interrupts. Follow the red flashes with a heavy hit.']
];
export function recording(song:string,mode:string){
  if(song==='backline'&&/^(jax|rook)-(iris|sable)$/.test(mode))return song+'-'+mode;
  if(song==='backline')return drummers[practiceDrummer(mode)].mix;
  return song+(['black','death','prog'].includes(mode)?'-'+mode:'');
}

export function soundcheck(title:HTMLElement,choose:(id:string)=>void){
  const box=document.createElement('section');
  box.id='audition';box.hidden=true;
  box.innerHTML=`
    <style>
      #audition{position:absolute;inset:4% 8%;background:#110d1afb;border:2px solid #fa4384;padding:3cqw;box-shadow:0 0 0 100vw #09050fc9;z-index:2;color:#fff2d8;font:bold 1.5cqw monospace}
      #audition header,#audition footer,#audition nav{display:flex;gap:1cqw;align-items:center;justify-content:space-between}
      #audition header{color:#ffcc65;font-size:1.8cqw}
      #title #audition nav button{font-size:1.44cqw;padding:1.2cqw .2cqw}
      #title #audition button[aria-pressed=true],#title #audition #take{background:#ffcc65;color:#1b1020}
      #audition article{margin:2cqw 0;padding:2cqw;border-left:.5cqw solid #ff3675;background:#27172a}
      #audition strong{font-size:2.3cqw;color:#72ffdc}
      #audition progress{width:100%;accent-color:#fb4086;height:1cqw}
      #audition footer{margin-top:2cqw}
      #audition #portrait{float:right;width:11cqw;height:11cqw;background-repeat:no-repeat}
      #audition nav button[data-part="rook"][aria-pressed=true]{background:#ff8057}
      #audition #tabs{margin-top:1.3cqw;display:flex;gap:1cqw}
      #pulse{clear:both;display:flex;gap:.4cqw;margin:1.8cqw 0}
      #pulse i{flex:1;height:1.5cqw;background:#71445e}
      #pulse i.accent{background:#69cebd}
      #pulse i.now{background:#ffce57;box-shadow:0 0 1cqw #ff4483}
    </style>
    <header>SOUNDCHECK / DRUMMER SWAP <span>96 BPM · 4 BARS</span></header>
    <div id="tabs"><button id="swap">BACKLINE · SAME RIFF</button><button id="refs">RENT’S DUE · FULL MIXES</button></div>
    <p id="note"></p>
    <nav>${[...pair,...guests].map(([id,label])=>'<button data-part="'+id+'">'+label+'</button>').join('')}</nav>
    <article><div id="portrait"></div><strong></strong><p></p><div id="pulse" aria-hidden="true"></div><progress max="10" value="0"></progress></article>
    <footer><button id="leave">BACK</button><button id="again">↺ RESTART</button><button id="take">PLAY ENCORE ▶</button></footer>`;
  title.querySelector('#poster')!.append(box);
  const player=new Audio(),bar=box.querySelector('progress')!;
  player.volume=.85;
  let selected='host',frame=0,serial=0;
  const buttons=Array.from(box.querySelectorAll<HTMLButtonElement>('nav button'));
  const desc=box.querySelector('article p')!;
  const ticks=Array.from({length:16},()=>box.querySelector('#pulse')!.appendChild(document.createElement('i')));
  let local='';
  function release(){if(local)URL.revokeObjectURL(local);local='';}
  async function play(id:string,offset=0){
    const n=++serial;
    selected=id;
    const isPair=id==='jax'||id==='rook';
    const [,genre,name,role,hint]=[...pair,...guests].find(g=>g[0]===id)!;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)));
    const member=drummers[practiceDrummer(id)];
    box.querySelector('strong')!.textContent=name+'  /  '+role;
    const portrait=box.querySelector<HTMLElement>('#portrait')!;
    portrait.style.backgroundImage='url("'+asset('assets/motion/'+member.sheet+'.png')+'")';
    portrait.style.backgroundSize=member.id==='rook'?'360% 300%':'480% 400%';
    portrait.style.backgroundPosition=member.id==='rook'?'-1cqw -11cqw':'-1cqw 0';
    box.querySelector('#take')!.textContent='ENCORE + '+member.name+' ▶';
    box.querySelector('#note')!.textContent=isPair?'Only the drums change. Pick your fighter for Encore.':'Full arrangement preview. Encore drummer shown at right.';
    for(const b of buttons)b.hidden=pair.some(p=>p[0]===b.dataset.part)!==isPair;
    box.querySelector('#swap')!.setAttribute('aria-pressed',String(isPair));
    box.querySelector('#refs')!.setAttribute('aria-pressed',String(!isPair));
    desc.textContent=hint;
    const pulse=id==='rook'?[0,3,6,8,11,14]:id==='jax'?[0,3,6,8,11]:id==='prog'?[0,3,5,7,10,12,14]:id==='death'?[0,1,3,4,6,8,10,11,12,15]:id==='black'?[0,2,4,6,8,10,12,14]:[0,4,8,12];
    ticks.forEach((el,i)=>el.classList.toggle('accent',pulse.includes(i)));
    player.pause();release();
    let url=asset('assets/music/'+recording(isPair?'backline':'rent',id)+'.mp3');
    if(!url.startsWith('blob:')){
      try{
        const r=await fetch(url);
        if(!r.ok)throw Error();
        const bytes=await r.blob();
        if(n!==serial)return;
        url=local=URL.createObjectURL(bytes);
      }catch{if(n===serial)desc.textContent='Missing recording. Tap Restart to retry.';return;}
    }
    player.src=url;
    player.onloadedmetadata=()=>{if(n===serial)player.currentTime=offset;};
    void player.play().catch(()=>{if(n===serial)desc.textContent='Audio stopped. Tap Restart to retry.';});
  }
  function advance(){
    if(box.hidden)return;
    if(player.currentTime>=10)player.currentTime=0;
    bar.value=player.currentTime;
    const tick=Math.floor(player.currentTime*6.4)%16;
    ticks.forEach((el,i)=>el.classList.toggle('now',i===tick));
    frame=requestAnimationFrame(advance);
  }
  function close(){
    serial++;box.hidden=true;player.pause();release();cancelAnimationFrame(frame);
    title.querySelector<HTMLButtonElement>('#listen')?.focus();
  }
  box.querySelector<HTMLButtonElement>('#swap')!.onclick=()=>play('jax');
  box.querySelector<HTMLButtonElement>('#refs')!.onclick=()=>play('host');
  for(const b of buttons)b.onclick=()=>play(b.dataset.part!,player.currentTime%10);
  box.querySelector<HTMLButtonElement>('#again')!.onclick=()=>play(selected);
  box.querySelector<HTMLButtonElement>('#leave')!.onclick=close;
  box.querySelector<HTMLButtonElement>('#take')!.onclick=()=>{close();choose(selected);};
  title.querySelector<HTMLButtonElement>('#listen')!.onclick=()=>{
    if(!box.hidden)return;
    box.hidden=false;play('jax');buttons[0].focus();advance();
  };
  return {visible:()=>!box.hidden,close};
}
