import {motion,access,gameHints} from '../platform/access.js';
import {positionFrame,stroke,performFrame,cheerFrame,reactionFrame,drawing} from '../render/living.js';
import type {Live,Pair} from '../music/live.js';
import {installCross} from './cross.js';
import {moves,rigs,lesson,judge,beat,type Musician,type Rig} from '../sim/garage.js';
import type {installSaves} from './saves.js';
import {asset} from '../platform/asset.js';

export function installGarage(saves:ReturnType<typeof installSaves>,leave:()=>void,talk:(id:Musician)=>void,live:Live,studio:(p:Pair,done:()=>void)=>void){
  const panel=document.createElement('section');
  panel.id='garage';panel.hidden=true;
  panel.innerHTML=`<style>
  #garage{position:fixed;inset:0;display:grid;place-items:center;background:#100b17;z-index:101;color:#fff3db}
  #garage[hidden],#garage [hidden]{display:none!important}
  #bay{container-type:inline-size;width:min(100vw,177.77vh);aspect-ratio:16/9;background-size:cover}
  #bay main{height:100%;padding:2cqw;display:grid;grid-template-rows:5cqw 1fr 11cqw;gap:1.6cqw;background:linear-gradient(#12091bdd,transparent 30%,transparent 60%,#100917cc);font:700 1.4cqw monospace}
  #bay header,#bay footer,#bay nav,#bay article,#bay .row{display:flex;gap:1cqw;align-items:center}
  #bay h2,#bay h3,#bay p{margin:0}
  #bay header button{font-size:1.21cqw}
  #bay h2{font:italic 1000 3.3cqw sans-serif;letter-spacing:-.12cqw;text-shadow:.3cqw .3cqw #bc244f;margin-right:auto}
  #bay h3{font-size:1.35cqw;color:#ffcb63;letter-spacing:.12em}
  #bay button{cursor:pointer;font:inherit;color:inherit;padding:.8cqw 1cqw;border:1px solid #985775;background:#241525;touch-action:manipulation}
  #bay button:hover,#bay button:focus-visible{outline:2px solid #fff2bb}
  #bay button[aria-pressed=true]{background:#17423f;border-color:#76ffe5;color:#88ffde}
  #bay button.go{background:#ffcb63;color:#1a0a15;border-color:#ffcb63}
  #bay nav,#bay aside,#bay footer{background:#100a18ef;border:1px solid #925066;padding:1.25cqw;box-shadow:.35cqw .35cqw #14091b99}
  #bay article{align-items:stretch;min-height:0;justify-content:space-between;position:relative}
  #bay nav{width:19%;flex-direction:column;gap:.35cqw;align-items:stretch}
  #bay nav button{text-align:left;padding:.18cqw .7cqw;font-size:1.25cqw;flex:1}
  #bay nav span{float:right;color:#ffcb63}
  #bay aside{width:39%;display:flex;flex-direction:column;justify-content:space-between}
  #bay strong{font-size:2.2cqw;display:block}
  #bay small{font:700 1.22cqw monospace;color:#ffc1d6;display:block;margin-top:.3cqw}
  #bay #moves25{position:absolute;left:20%;width:39%;top:0;display:flex;gap:.35cqw}
  #bay #moves25 button{font-size:1.14cqw;padding:.8cqw .45cqw;flex:1}
  #bay #moves25 button[aria-pressed=true]{color:#80ffdd;border-color:#80ffdd}
  #bay i{position:absolute;bottom:0;left:25%;width:28cqw;height:23.33cqw;background-repeat:no-repeat;image-rendering:pixelated;filter:drop-shadow(0 .6cqw .25cqw #14071f99)}
  #bay #actions{gap:.4cqw} #bay #actions button{padding:.8cqw .3cqw;font-size:1.25cqw}
  #bay .row>*{flex:1;text-align:center}
  #bay b{font-size:2.5cqw;padding:.55cqw;background:#352237;color:#ffcb63}
  #bay b.hot{background:#ff3869;color:white;transform:scale(1.1)}
  #bay b.done{background:#7cffdd;color:#170c21}
  #bay footer button{flex:1;text-align:left;line-height:1.5}
  #bay output{color:#89ffe0;font-size:1.32cqw}
  #bay main{background:linear-gradient(#110914 0 14%,transparent 17% 74%,#0e0917)}
  #bay header{border-bottom:.22cqw solid #ee3669;padding-bottom:1cqw}
  #bay aside,#bay nav,#bay footer{background:linear-gradient(120deg,#211322f7,#0d0915f5);border-top:.32cqw solid #ffce71}
  #bay nav{justify-content:flex-start}
  #bay nav button{max-height:4.5cqw}
  #bay nav button[aria-pressed=true]{border-left:.6cqw solid #7effdc}
  #bay aside{border-top-color:#ff426e}
  #bay article:before{content:'';position:absolute;bottom:0;left:26%;width:26%;height:8%;border:.24cqw solid #ffd070;border-radius:50%;box-shadow:0 0 2cqw #ff3469,inset 0 0 2cqw #ff3469;background:#1909109c}
  #bay strong{font:italic 1000 2.4cqw sans-serif;text-shadow:.15cqw .15cqw #ad1b49}
  #bay strong.trained:after{content:'';display:inline-block;margin-left:.65em;width:.62em;height:.3em;border:solid #80ffdd;border-width:0 0 .14em .14em;transform:translateY(-.23em) rotate(-45deg)}
  #bay p,#bay #cue{line-height:1.24}
  #bay #cue{color:#99ffdf}
  #bay footer button{padding:.4cqw;line-height:1.28}
  #bay footer button:before{content:'';float:left;width:7cqw;height:7cqw;margin-right:.35cqw;background:var(--axes) 0 center/300% 100% no-repeat}
  #bay footer button:nth-of-type(2):before{background-position:center}
  #bay footer button:last-child:before{background-position:right}
  </style><div id="bay"><main>
  <header><h2>THE GARAGE</h2><output></output><button id="master16">MASTERY</button><button id="cross16" class="go">CROSS-TRAIN</button><button id="mute"></button><button id="exitBay">BACK ↗</button></header>
  <article><nav></nav><div id="moves25"><button>WALK</button><button>REACT</button><button>CHEER</button><button>PLAY</button></div><i></i><aside>
  <h3></h3><strong></strong><p></p><div class="row" id="notes"></div>
  <div id="cue" role="status"></div>
  <div class="row" id="pads" hidden><button>J</button><button>K</button></div>
  <div class="row" id="actions"><button id="talkBay">TALK</button><button id="studioBay">SONORIS</button><button id="mixBay">▶ MIX</button><button id="teach" class="go">REHEARSE</button></div>
  </aside></article>
  <footer></footer></main></div>`;
  document.body.append(panel);
  const el=(s:string)=>panel.querySelector<HTMLElement>(s)!;
  el('#bay').style.backgroundImage='url("'+asset('assets/garage.png')+'")';
  el('#bay').style.setProperty('--axes','url("'+asset('assets/axes.webp')+'")');
  const audio=new Audio(),reduced=motion;
  let frameId=0;
  function perform(){
    if(!reduced.matches)positionFrame(el('i'),live.running?stroke(id,live.performance()):performFrame(id,clock()/beat));
  }
  let id:Musician='jax',frame=0,playing=false,attempt=false,index=0,start=0,silent=false,ticket=0;
  function stop(){
    ticket++;cancelAnimationFrame(frameId);cancelAnimationFrame(frame);audio.pause();if(audio.hasAttribute("src")){audio.removeAttribute("src");audio.load();}live.release();playing=attempt=false;
  }
  function draw(note=''){
    const s=saves.tour(),a=s.workshop,[role,title,pattern,effect]=moves[id];
    const on=(x:string)=>Object.values(s.seats).includes(x);
    const trained=(x:Musician)=>a.training.includes(lesson(x));
    el('output').textContent=saves.protected()?'SAVE LOCKED · Import backup':(saves.session()?'SESSION ONLY · ':'')+a.training.length+'/'+s.roster.length+' LEARNED';
    el('#mute').textContent=audio.muted?'SOUND OFF':'SOUND ON';
    el('nav').innerHTML='<h3>BAND / '+s.roster.length+'</h3>';
    for(const x of s.roster as Musician[]){
      const b=document.createElement('button');
      b.innerHTML='<span>'+(trained(x)?'+ ':'')+(on(x)?'●':'○')+'</span>'+x.toUpperCase();
      b.setAttribute('aria-pressed',String(x===id));b.dataset.player=x;
      b.onclick=()=>{stop();id=x;draw();};el('nav').append(b);
    }
    const actor=el('i');
    actor.style.backgroundImage='url("'+asset('assets/living.webp')+'")';
    actor.style.backgroundSize='800% 2000%';
    let started=performance.now(),mode=note.startsWith('Perfect')?2:/^(Missed|Beat )/.test(note)?1:3;
    const demos=Array.from(panel.querySelectorAll<HTMLButtonElement>('#moves25 button'));
    el('#moves25').hidden=false;
    const highlight=()=>demos.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===mode)));
    let lastFrame=-1;
    const demo=()=>{
      const age=performance.now()-started;
      const frame=mode===0?drawing(id,'step',Math.floor(age/138)%4):mode===1?reactionFrame(id,age%1200):
        mode===2?cheerFrame(id,age/500):performFrame(id,age/625);
      if(frame!==lastFrame){positionFrame(actor,frame);lastFrame=frame;}
      if(!reduced.matches)frameId=requestAnimationFrame(demo);
    };
    demos.forEach((btn,i)=>btn.onclick=()=>{
      mode=i;started=performance.now();highlight();cancelAnimationFrame(frameId);demo();
    });
    highlight();cancelAnimationFrame(frameId);demo();
    el('aside h3').textContent=id.toUpperCase()+' / '+role.toUpperCase()+(on(id)?' • LIVE':' • BENCH');
    el('strong').textContent=title;el('strong').classList.toggle('trained',trained(id));
    el('p').textContent=effect;
    el('#notes').innerHTML=[...pattern].map(k=>'<b>'+gameHints(k)+'</b>').join('');
    el('#cue').textContent=note||gameHints('Count 4 beats. Press J or K when pink, or tap the pads.');
    el('#pads').hidden=true;el('#actions').hidden=false;
    el('#teach').textContent=trained(id)?'PRACTISE':'REHEARSE';
    el('#mixBay').textContent='▶ MIX';
    el('footer').innerHTML='<div><h3>GUITARS</h3><small>Polly • Heavy K</small></div>';
    for(const key of Object.keys(rigs) as Rig[]){
      const r=rigs[key],b=document.createElement('button');
      b.innerHTML=r.name+'<small>'+r.rangeX+' px reach<br>'+r.recoveryMs+' ms recovery</small>';
      b.setAttribute('aria-pressed',String(a.rig===key));b.dataset.rig=key;
      b.onclick=()=>{stop();saves.updateBench({...a,rig:key});draw();};el('footer').append(b);
    }
    panel.querySelector('#seat')?.remove();
    if(!on(id)){
      const b=document.createElement('button');b.className='go';b.id='seat';b.textContent='SEAT '+id.toUpperCase();
      b.onclick=()=>{stop();saves.equip(id);draw('Lineup saved.');};el('header').insertBefore(b,el('#mute'));
    }
  }
  const cross=installCross(panel,saves,()=>draw());
  el("#talkBay").onclick=()=>{stop();draw();talk(id);};
  el("#master16").onclick=()=>{stop();draw();cross.open(audio.muted,true,id);};
  el("#cross16").onclick=()=>{stop();draw();cross.open(audio.muted);};
  function clock(){return silent?performance.now()-start:(live.running?live.time*1000:audio.currentTime*1000)-(audio.muted||!audio.volume?0:access.delay);}
  function hit(key:string){
    if(!attempt)return;
    const t=clock(),pattern=moves[id][2];
    if(t<4*beat-215)return;
    if(!judge(pattern,index,key,t)){stop();draw('Missed beat '+(index+1)+'. Try again!');return;}
    el('#notes').children[index++].className='done';
    if(index===4){
      stop();
      const a=saves.tour().workshop;
      if(!a.training.includes(lesson(id)))saves.updateBench({...a,training:[...a.training,lesson(id)]});
      draw(saves.protected()?'Save locked. Import a valid backup.':'Perfect! '+moves[id][1]+' ready in combat.');
    }
  }
  function tick(){
    perform();
    const t=Math.max(0,clock()),delta=t-(index+4)*beat;
    if(delta>215){stop();draw('Beat '+(index+1)+' slipped by. Try again!');return;}
    el('#cue').textContent=t<4*beat-215?'COUNT IN  •  '+(4-Math.floor(t/beat))+'  •  '+gameHints(moves[id][2][Math.floor(t/beat)]):'PLAY  •  '+(index+1)+' / 4';
    el('#notes').children[index].className=delta>=-215?'hot':'';
    frame=requestAnimationFrame(tick);
  }
  function preview(){
    const seats=saves.tour().seats,role=moves[id][0];
    return {kit:role==='Drums'?id:seats.drums||'jax',guitar:role==='Rhythm'?id:seats.rhythm||'vix'};
  }
  el('#studioBay').onclick=()=>{
    stop();live.skills=saves.tour().learning;studio(preview(),()=>draw());
  };
  async function play(train:boolean){
    if(playing){stop();draw();if(!train)return;}
    cancelAnimationFrame(frameId);el('#moves25').hidden=true;
    const s=saves.tour(),pair=preview();
    const token=++ticket;playing=true;
    audio.volume=s.settings.volume*access.music/100;audio.loop=!train;
    el('#mixBay').textContent='■ STOP';
    const cue=el('#cue'),label='Backline • '+pair.kit.toUpperCase()+' + '+pair.guitar.toUpperCase();
    cue.textContent='Loading '+label;
    silent=false;
    try{
      live.skills=s.learning;live.useLessons(true);live.unlock();
      await live.ready('backline',pair);
      if(token!==ticket)return;
      if(!live.unlocked)throw Error();
      live.volume(audio.muted?0:audio.volume);live.play(pair,0);
      cue.textContent=label+' • LIVE';
      if(!train){
        const pump=()=>{if(ticket===token){live.tick();perform();frame=requestAnimationFrame(pump);}};
        pump();
      }
    }catch{
      if(token!==ticket)return;
      live.release();
      audio.src=asset('assets/music/backline-'+pair.kit+(pair.guitar==='vix'?'':'-'+pair.guitar)+'.mp3');
      cue.textContent=label+' • STEREO';
      try{await audio.play();}catch{if(token!==ticket)return;silent=true;}
    }
    if(token!==ticket)return;
    if(!train){
      if(silent){stop();draw('Audio unavailable. Visual practice works.');}
      else if(!live.running){
        const pump=()=>{if(ticket===token){perform();frame=requestAnimationFrame(pump);}};
        pump();
      }
      return;
    }
    start=performance.now();attempt=true;index=0;
    el('#actions').hidden=true;el('#pads').hidden=false;
    panel.querySelectorAll('#pads button').forEach((b,i)=>b.textContent=gameHints(i?'K':'J'));tick();
  }
  el('#mixBay').onclick=()=>void play(false);
  el('#teach').onclick=()=>void play(true);
  el('#mute').onclick=()=>{audio.muted=!audio.muted;live.volume(audio.muted?0:audio.volume);el('#mute').textContent=audio.muted?'SOUND OFF':'SOUND ON';};
  for(const b of Array.from(panel.querySelectorAll<HTMLButtonElement>("#pads button"))){
    const key=b.textContent!;
    // Suppress the synthetic touch click before replacing pads with the deck.
    b.addEventListener('touchstart',e=>{e.preventDefault();hit(key);},{passive:false});
    b.onpointerdown=e=>{if(e.pointerType!=='touch'){e.preventDefault();hit(key);}};
    b.onclick=e=>{if(!e.detail)hit(key);};
  }
  function close(){stop();panel.hidden=true;window.dispatchEvent(new Event('blur'));leave();}
  el('#exitBay').onclick=close;
  return {
    open(){panel.hidden=false;audio.muted=!saves.tour().settings.music;id='jax';draw();el('#teach').focus();},
    visible:()=>!panel.hidden,
    key(e:KeyboardEvent){
      if(cross.visible()){
        if(e.code==="Escape")cross.close();
        if(!e.repeat&&["KeyJ","KeyK"].includes(e.code)){e.preventDefault();cross.key(e.code.slice(-1));}
        e.stopImmediatePropagation();return;
      }
      if(e.code==='Escape')close();
      if(['KeyJ','KeyK'].includes(e.code)){e.preventDefault();if(!e.repeat)hit(e.code.slice(-1));}
      e.stopImmediatePropagation();
    },
    dispose(){if(cross.visible())cross.close();stop();panel.remove();}
  };
}
