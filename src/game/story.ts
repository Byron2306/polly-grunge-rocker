import {motion,access,label} from '../platform/access.js';
import type {StageAudio} from '../music/voices.js';
import {asset} from '../platform/asset.js';
import type {Musician} from '../sim/garage.js';
import {routeState} from '../sim/road.js';
import {stops,titles,codas,opening,ending,garageTalk,unlocked,type Line} from '../sim/tapes.js';
import type {installSaves} from './saves.js';

const cast:Musician[]=['polly','jax','dex','vix','finn','rook','sable','iris','blitz','lux'];
const colors=['#ff6b87','#ffcb49','#76d1ef','#e5a2ff','#ff9473','#ff795e','#cdc2ff','#62ffe1','#bcff43','#ff80ce'];
const covers=['club.png','glam0.png','tour.png','rust.webp','ossuary.webp','frost.webp','spire.webp','capital.webp','garage.png'];

export function installStory(saves:ReturnType<typeof installSaves>,audio:StageAudio,enabled:()=>boolean,toggle:()=>void){
  const el=document.createElement('dialog');
  el.id='tape';el.setAttribute('aria-label','Behind the Noise');
  el.innerHTML=`<style>
  #tape{padding:0;border:none;background:#0e0816;color:#fff1d8;height:min(56.25vw,100dvh);width:min(100vw,177.77dvh);max-width:100vw;max-height:100dvh;aspect-ratio:16/9;container-type:inline-size;overflow:hidden}
  #tape::backdrop{background:#080610}
  #tape [hidden]{display:none!important}
  #tape main{isolation:isolate;position:absolute;inset:0;font:bold 1.55cqw monospace;--ink:#ffcd55}
  #tape .place{position:absolute;inset:0;z-index:-2;background:center/cover;opacity:.48}
  #tape main:before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(110deg,#13091e3b,#13091eb5 46%,#090614ef),repeating-linear-gradient(#0002 0 1px,transparent 1px 4px)}
  #tape header,#tape footer{display:flex;align-items:center;gap:1.6cqw;position:absolute;left:0;right:0;height:8cqw;padding:0 3cqw;background:#0b0712ed}
  #tape header{top:0;border-bottom:.22cqw solid var(--ink)}
  #tape header b{font:italic 1000 2.35cqw sans-serif;color:#fff1d8;letter-spacing:-.1cqw;text-shadow:.15cqw .15cqw #e72761}
  #tape header span{color:var(--ink);letter-spacing:.09em}
  #tape footer{bottom:0}
  #tape button{cursor:pointer;border:.15cqw solid #a26986;padding:.9cqw 1.5cqw;min-height:5cqw;font:inherit;color:#fff3da;background:#27182d;touch-action:manipulation}
  #tape button:focus-visible,#tape button:hover{outline:.25cqw solid #fff;outline-offset:.15cqw}
  #tape button:disabled{opacity:.48;cursor:default;outline:0}
  #tape .skip,#tape .next{margin-left:auto}
  #tape .next,#tape .answers button:hover{color:#140c1a;background:var(--ink);border-color:var(--ink)}
  #tape .face{position:absolute;top:10.2cqw;left:3cqw;width:34.8cqw;aspect-ratio:1;background:#170d1e no-repeat;background-size:300% 500%;box-shadow:-.75cqw .8cqw var(--ink),.45cqw -.45cqw #100916;transform:rotate(-2deg)}
  #tape article{position:absolute;left:41%;right:3%;top:11.4cqw}
  #tape small{display:block;text-transform:uppercase;letter-spacing:.09em;font-size:1.42cqw;color:#a6ffe9}
  #tape h2{font:italic 1000 5.5cqw/1 sans-serif;letter-spacing:-.23cqw;text-transform:uppercase;color:var(--ink);margin:1.6cqw 0 1.1cqw;text-shadow:.28cqw .28cqw #180c22}
  #tape p{margin:0;font:700 2.5cqw/1.24 sans-serif;text-wrap:wrap;text-shadow:0 .16cqw #000}
  #tape .answers{position:absolute;left:41%;right:3%;bottom:10cqw;display:flex;gap:1cqw}
  #tape .answers button{flex:1;text-align:left;line-height:1.22;border-color:var(--ink);font-size:1.65cqw}
  #tape .index{position:absolute;inset:10cqw 3cqw 3cqw;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(8,minmax(0,1fr));gap:.65cqw 1.2cqw}
  #tape .index button{min-height:0;padding:.2cqw 1cqw;display:grid;align-items:center;grid-template-columns:5cqw 1fr;gap:.7cqw;background:#140d20f2;text-align:left;border-left:.45cqw solid #fa487d}
  #tape .index strong{color:#ffcd55;font:italic 1000 2.6cqw sans-serif}
  #tape .index small{font-size:1.25cqw;margin-bottom:.2cqw}
  #tape .index button:nth-child(even){border-left-color:#74ffdd}
  #tape meter{width:12cqw;accent-color:var(--ink);height:1cqw}
  #tape .panel{position:absolute;left:0;top:8cqw;width:63cqw;height:40.5cqw;overflow:hidden;clip-path:polygon(0 0,100% 0,82% 100%,0 100%);background:#1d1320}
  #tape .still{position:absolute;inset:0;background-size:200% 400%;background-repeat:no-repeat}
  #tape .panel:after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 42%,#10091977 76%,#100919 98%),linear-gradient(transparent 60%,#0a0615bf)}
  #tape .panel i{position:absolute;width:.45cqw;height:.2cqw;background:#ffe996;border-radius:100%;animation:tapeDust 5s linear infinite;z-index:1}
  @keyframes tapeDust{0%{transform:translate(0,3cqw);opacity:0}45%{opacity:.84}100%{transform:translate(5cqw,-10cqw);opacity:0}}
  #tape .panel[data-stop="4"] i,#tape .panel[data-stop="5"] i{background:#a4ebff;animation-name:flurry;animation-duration:3s}
  #tape .panel[data-stop="4"] i{height:2.4cqw;width:.09cqw;animation-duration:1.2s}
  @keyframes flurry{from{transform:translate(6cqw,-30cqw) rotate(15deg);opacity:0}45%{opacity:.68}to{transform:translate(-6cqw,22cqw) rotate(15deg);opacity:0}}
  #tape .panel:is([data-stop="1"],[data-stop="2"],[data-stop="6"],[data-stop="7"]):before{content:'';position:absolute;inset:0;z-index:1;background:linear-gradient(112deg,transparent 36%,#ffc27733 47%,transparent 52%);animation:passing 5s linear infinite}
  @keyframes passing{0%,50%{transform:translateX(-85%)}100%{transform:translateX(85%)}}
  #tape .film .face{left:32cqw;top:21.8cqw;width:24cqw;transform:rotate(-5deg);border:.35cqw solid #120817}
  #tape .film article{left:59cqw;right:2.7cqw;top:10.6cqw}
  #tape .film h2{font-size:4.6cqw;margin:1cqw 0}
  #tape .film p{font-size:2.13cqw;line-height:1.24}
  #tape .film .answers{left:58cqw;right:2.2cqw;bottom:9cqw}
  #tape .film .answers button{padding:.8cqw;font-size:1.55cqw}
  #tape .film small{font-size:1.29cqw}
  #tape .film .place{opacity:.2}
  #tape .film .still{animation:tracking 9s ease-out both}
  @keyframes tracking{from{transform:scale(1.01)}to{transform:scale(1.12)}}
  @media(prefers-reduced-motion:reduce){#tape .film .still,#tape .panel i,#tape .panel:before{animation:none!important;opacity:0}}
  </style><main><div class="place"></div><header><b>BEHIND THE NOISE</b><span></span><button class="skip"></button></header>
  <section><div class="panel" hidden><div class="still"></div></div><div class="face"></div><article aria-live="polite" aria-atomic="true"><small></small><h2></h2><p></p></article>
  <div class="answers"></div><footer><button class="prev">◀ BACK</button><meter aria-label="Scene progress"></meter><output></output><button class="listen">↻ PLAY</button><button class="vox">VOX</button><button class="auto">AUTO</button><button class="next">NEXT ▶</button></footer></section><div class="index"></div></main>`;
  document.body.append(el);
  const get=(q:string)=>el.querySelector<HTMLElement>(q)!;
  const button=(q:string)=>el.querySelector<HTMLButtonElement>(q)!;
  const skip=button('.skip'),next=button('.next'),prev=button('.prev'),answers=get('.answers'),index=get('.index');
  const listen=button('.listen'),vox=button('.vox'),auto=button('.auto');
  const panel=get('.panel'),still=get('.still');
  for(let n=0;n<18;n++){
    const dot=document.createElement('i');
    Object.assign(dot.style,{left:(n*37%91)+'%',top:(20+n*31%80)+'%',animationDelay:-n*.41+'s'});
    panel.append(dot);
  }
  let advance=false,timer=0;
  function cancel(){
    clearTimeout(timer);audio.stop();listen.textContent='↻ PLAY';
  }
  function status(){
    vox.textContent=enabled()?'VOX ON':'VOX OFF';
    vox.setAttribute('aria-pressed',String(enabled()));
    auto.textContent=advance?'AUTO ON':'AUTO OFF';
    auto.setAttribute('aria-pressed',String(advance));
    listen.disabled=auto.disabled=!enabled();
  }
  let leave=()=>{},browsing=false;
  function mount(){
    if(!el.open){window.dispatchEvent(new Event('blur'));el.showModal();}
    skip.onclick=()=>leave();
  }
  el.oncancel=e=>{e.preventDefault();leave();};
  function archive(){
    mount();get('main').classList.remove('film');browsing=true;leave=()=>el.close();skip.textContent='MAP ×';
    get('section').hidden=true;index.hidden=false;index.replaceChildren();
    get('main').style.removeProperty('--ink');
    get('.place').style.backgroundImage='url("'+asset('assets/districts.webp')+'")';
    get('header span').textContent='TOUR TAPES  /  A + B';
    const s=saves.tour();
    stops.forEach((name,i)=>{
      for(const after of [false,true]){
        const b=document.createElement('button'),locked=!unlocked(s,i,after);
        b.disabled=locked;
        b.innerHTML='<strong>0'+(i+1)+'</strong><div><small>'+name+' / '+(after?'B • AFTER SHOW':'A • ON THE ROAD')+'</small>'+
          (locked?'Locked':(after?codas:titles)[i])+(!after&&s.tapes[i]?'  ✓':'')+'</div>';
        b.onclick=()=>play(i,after,archive,true);
        index.append(b);
      }
    });
    index.querySelector('button')?.focus();
  }
  function scene(i:number,title:string,location:string,lines:Line[],done:()=>void,choice?:ReturnType<typeof opening>,replay=false){
    mount();browsing=false;index.hidden=true;get('section').hidden=false;
    get('main').classList.toggle('film',i<8);
    panel.hidden=i>=8;
    if(i<8){
      const file=title===codas[i]?'codafilm':'roadfilm';
      Object.assign(still.style,{backgroundImage:'url("'+asset('assets/'+file+'.webp')+'")',
        backgroundPosition:(i%2*100)+'% '+(Math.floor(i/2)*100/3)+'%'});
      panel.dataset.stop=file==='roadfilm'?String(i):'after';
    }
    audio.ambience(i===7&&title===codas[7]?2:i);
    leave=()=>{cancel();audio.ambience(-1);if(!replay)el.close();done();};
    skip.textContent=replay?'TAPES ×':i===8?'CLOSE ×':'SKIP »';
    get('header span').textContent=(i===8?'GARAGE':stops[i].toUpperCase())+' / '+title.toUpperCase();
    Object.assign(get('.place').style,{backgroundImage:i<8?'none':'url("'+asset('assets/'+covers[i])+'")',backgroundSize:i>=2&&i<8?'200% 200%':'cover',backgroundPosition:'left top'});
    const saved=saves.tour().tapes[i];
    let page=0,answered=false;
    function read(){
      cancel();status();
      if(!enabled())return;
      const [who,msg]=lines[page];
      listen.textContent='▶ VOICE';
      audio.play([[who,msg]],true,false,ok=>{
        listen.textContent=ok?'↻ PLAY':'↻ RETRY';
        if(ok&&advance&&!next.hidden&&page<lines.length-1){
          timer=window.setTimeout(()=>{if(!document.hidden&&el.open&&advance)next.click();},access.pause);
        }
      });
    }
    vox.onclick=()=>{toggle();if(!enabled())advance=false;read();};
    listen.onclick=read;
    auto.onclick=()=>{
      advance=!advance;status();clearTimeout(timer);
      if(advance&&listen.textContent!=='▶ VOICE')read();
    };
    function draw(){
      const [who,line,mood=0]=lines[page],n=cast.indexOf(who),face=get('.face');
      get('main').style.setProperty('--ink',colors[n]);
      Object.assign(face.style,{backgroundImage:'url("'+asset('assets/cast'+Math.floor(n/5)+'.webp')+'")',backgroundPosition:(50*mood)+'% '+(25*(n%5))+'%'});
      get('small').textContent=location;
      get('h2').textContent=who;get('p').textContent=line;get('p').scrollTop=0;
      if(!motion.matches){
        face.getAnimations().forEach(animation=>animation.cancel());
        face.animate([{opacity:.3,translate:'-4cqw 1cqw',scale:.92},{opacity:1,translate:'0 0',scale:1}],{duration:280,easing:'ease-out'});
        if(i<8){
          face.animate([{scale:1},{scale:1.055}],{duration:3600,delay:280,fill:'forwards',easing:'ease-out'});
          still.style.transformOrigin=page%2?'62% 48%':'29% 46%';
        }
        get('article').animate([{opacity:.3,translate:'1cqw 0'},{opacity:1,translate:'0 0'}],{duration:170});
      }
      const last=page===lines.length-1;
      answers.replaceChildren();prev.disabled=page===0;
      next.hidden=!!choice&&last&&!answered;
      next.textContent=last?(replay?'TAPES ↗':choice?'PLAY ▶':'DONE ✓'):'NEXT ▶';
      get('output').textContent=next.hidden?(saved?'REPLAY • SAVED ✓':'CHOOSE'):(page+1)+' / '+lines.length;
      const progress=el.querySelector('meter')!;progress.max=lines.length;progress.value=page+1;
      if(choice&&next.hidden){
        choice.answers.forEach((answer,k)=>{
          const b=document.createElement('button');
          b.textContent=(label(k?'KeyK':'KeyJ')+'  ')+answer+(saved===k+1?' ✓':'');
          b.onclick=()=>{
            if(answered)return;
            answered=true;saves.choose(i,k+1);
            lines.push(...choice.reply[k]);page++;draw();
          };
          answers.append(b);
        });
        button('.answers button').focus();
      }else next.focus();
      read();
    }
    next.onclick=()=>{if(page+1===lines.length)leave();else{page++;draw();}};
    prev.onclick=()=>{if(page){page--;draw();}};
    draw();
  }
  function play(i:number,after:boolean,done:()=>void,replay=false){
    const s=saves.tour();
    if(!unlocked(s,i,after)){done();return;}
    if(after)scene(i,codas[i],i===7?'Unit 13 • Sunday matinee':'After the show',ending(i,s),done,undefined,replay);
    else{
      const take=opening(i,s);
      scene(i,titles[i],take.location,take.lines,done,take,replay);
    }
  }
  return {archive,visible:()=>el.open,dispose:()=>{clearTimeout(timer);el.remove();},
    depart(i:number,start:()=>void){
      const s=saves.tour();
      if(s.tapes[i]||routeState(s).counts[i]||(!i&&s.node)||saves.protected())start();
      else play(i,false,start);
    },
    arrive:(i:number,done:()=>void)=>play(i,true,done),
    talk:(id:Musician)=>scene(8,'After hours','Rehearsal room • 23:48',garageTalk(id,saves.tour()),()=>{}),
    key(e:KeyboardEvent){
      if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return;
      if(e.key==='Enter'||e.code==='Space'){if(e.repeat)e.preventDefault();return;}
      if(e.key==='Escape'){e.preventDefault();if(!e.repeat)leave();return;}
      if(browsing||e.repeat)return;
      if(e.code==='ArrowLeft')prev.click();
      if(e.code==='ArrowRight'&&!next.hidden)next.click();
      if(e.code==='KeyJ'||e.code==='KeyK')answers.querySelectorAll('button')[e.code==='KeyJ'?0:1]?.click();
    }
  };
}
