import {lessons,code,bond,relation,rank,teach,connect,rivals,learning} from '../sim/learning.js';
import {Live} from '../music/live.js';
import {kits} from '../music/chemistry.js';
import {beat,judge} from '../sim/garage.js';
import {asset} from '../platform/asset.js';
import type {installSaves} from './saves.js';

export function installCross(parent:HTMLElement,saves:ReturnType<typeof installSaves>,back:()=>void){
  const el=document.createElement('section');
  el.id='school';el.hidden=true;
  el.innerHTML=`<style>
  #school{position:absolute;inset:0;background:#0e0815f7;display:flex;align-items:center;justify-content:center}
  #lesson{container-type:inline-size;width:min(100vw,177.77vh);aspect-ratio:16/9;background-size:cover}
  #lesson main{padding:2cqw 3cqw;background:linear-gradient(105deg,#110918fa,#170b1cb5);height:100%;font:700 1.4cqw monospace;display:grid;grid-template-rows:5cqw 1fr 6cqw;gap:1.4cqw}
  #lesson header,#lesson footer,#lesson .row{display:flex;align-items:center;gap:1cqw}
  #lesson h1{margin:0 auto 0 0;font:italic 1000 3.4cqw sans-serif;letter-spacing:-.15cqw;text-shadow:.3cqw .3cqw #c31c51}
  #lesson button,#lesson select{cursor:pointer;color:inherit;background:#221224;border:1px solid #9d5175;font:inherit;padding:.88cqw;touch-action:manipulation}
  #lesson button:hover,#lesson button:focus-visible{outline:2px solid #ffe4ae}
  #lesson button:disabled{cursor:default;opacity:.53}
  #lesson button[aria-pressed=true]{color:#8dffdf;background:#15413f;border-color:#8dffdf}
  #lesson #begin16{background:#ffcd52;color:#140a15;min-width:18cqw}
  #lesson article{display:grid;grid-template-columns:29% 1fr 31%;gap:1.4cqw}
  #lesson aside,#lesson nav,#lesson footer{background:#130c1bf5;padding:1.25cqw;border:1px solid #874363}
  #lesson aside,#lesson nav,#lesson section{display:flex;flex-direction:column;justify-content:space-between}
  #lesson nav button{font-size:1.33cqw;text-align:left;padding:.52cqw .8cqw}
  #lesson span{float:right;color:#ffce57}
  #lesson section{text-align:center;background:#100819bf;padding:1cqw}
  #lesson strong{font:italic 1000 2.45cqw sans-serif;text-transform:uppercase;color:#ffcd52}
  #lesson small,#lesson output{color:#83ffdc;font:700 1.27cqw monospace}
  #lesson p{margin:0;line-height:1.4}
  #lesson .row>*{flex:1;min-width:0}
  #lesson .faces{height:11cqw;display:flex;justify-content:center}
  #lesson i{width:13cqw;height:10.83cqw;background-repeat:no-repeat;image-rendering:pixelated}
  #lesson b{background:#391d37;padding:.7cqw;font-size:2.1cqw}
  #lesson .hot{background:#f13066;color:white}
  #lesson .done{background:#91ffdf;color:#180919}
  #lesson footer output{flex:1;font-size:1.35cqw}
  #lesson #pad16{width:28cqw}
  #lesson label{display:block;font-size:1.28cqw}
  #lesson em{display:block;background:#4c2442;margin-top:.45cqw}
  #lesson em i{height:.65cqw;display:block;background:#74f4cd}
  </style><div id="lesson"><main>
  <header><h1>CROSS-TRAINING</h1><small>SONORIS / GLASS CROWN</small><button id="back16">GARAGE ↗</button></header>
  <article><nav></nav><section><small id="pair16"></small><div class="faces"></div><strong></strong><p></p>
  <small id="level16"></small><div class="row" id="pattern16"></div></section>
  <aside><small>BAND RELATIONSHIPS</small>
  <div class="row"><select aria-label="First musician"></select><select aria-label="Second musician"></select></div>
  <strong id="state16"></strong><div id="bars16"></div><p id="quote16"></p>
  <button id="jam16">JAM TOGETHER</button></aside></article>
  <footer><button id="dry16">▶ BEFORE</button><button id="wet16">▶ AFTER</button><button id="solo16">ISOLATE</button>
  <output aria-live="polite"></output><button id="begin16">LEARN</button><div class="row" id="pad16" hidden><button>J</button><button>K</button></div></footer>
  </main></div>`;
  parent.append(el);
  const get=(q:string)=>el.querySelector<HTMLElement>(q)!;
  get('#lesson').style.backgroundImage='url("'+asset('assets/garage.png')+'")';
  const btn=(name:string)=>get('#'+name+'16') as HTMLButtonElement;
  const [first,second]=Array.from(el.querySelectorAll('select'));
  const say=(text:string)=>get('output').textContent=text;
  let index=0,a='jax',b='rook',frame=0,token=0,step=0,start=0,active=false,solo=false,muted=false;
  let live:Live|undefined,ctx:AudioContext|undefined;
  function stop(){
    token++;cancelAnimationFrame(frame);active=false;live?.pause();
    get('#pad16').hidden=true;btn('begin').hidden=false;
    for(const id of ['dry','wet'])btn(id).setAttribute('aria-pressed','false');
  }
  function face(id:string){
    const [sheet,col,row,y]=({
      polly:['polly',4,4,0],dex:['band',4,4,1],finn:['band',4,4,3],jax:['band',4,4,0],vix:['band',4,4,2],rook:['rook',3,3,1],
      blitz:['rivals14',4,2,0],lux:['rivals14',4,2,1],
      sable:['visitors',4,2,0],iris:['visitors',4,2,1]
    } as Record<string,[string,number,number,number]>)[id];
    const i=document.createElement('i');
    Object.assign(i.style,{backgroundImage:'url("'+asset('assets/motion/'+sheet+'.png')+'")',
      backgroundSize:col*100+'% '+row*100+'%',backgroundPosition:'0 '+(100*y/(row-1))+'%'});
    return i;
  }
  function owned(x:string,y:string){
    const s=saves.tour();return s.roster.includes(x)&&s.roster.includes(y)&&x!==y&&!saves.protected();
  }
  function renderBond(){
    const s=saves.tour(),l=s.learning,v=bond(l,a,b),state=relation(l,a,b);
    for(const [select,id] of [[first,a],[second,b]] as const){
      select.replaceChildren(...[...new Set([...s.roster,a,b])].map(x=>new Option(x.toUpperCase(),x)));
      select.value=id;
    }
    get('#state16').textContent=a===b?'Pick a pair':state;
    get('#bars16').innerHTML=a===b?'':Object.entries(v).map(([name,n])=>
      '<label style="margin:.83cqw 0"><span>'+n+'</span>'+name.toUpperCase()+'<em><i style="width:'+n+'%;background:'+(name==='tension'?'#ff5278':'#74f4cd')+'"></i></em></label>').join('');
    get('#quote16').textContent=a===b?'Choose two different musicians.':
      !owned(a,b)?'Recruit both musicians to jam. Auditions are free.':
      state==='Reconciled'?'“Fine. One duet. Tell anyone and you’re dead.”':
      state==='Rivals'?(rivals(a,b)?(a==='lux'||b==='lux'?'“Glitter in my kick pedals. Again.”':'“That fog machine’s getting buried.”'):'“Give me a minute.”'):
      v.trust>=50?'High trust. Auto favours duets when they share the stage.':
      'Jam to build trust and ease tension. At 50 trust, listen for duets.';
    btn('jam').disabled=!owned(a,b);
  }
  function draw(note=''){
    const s=saves.tour(),[student,mentor,genre,title,pattern,detail]=lessons[index];
    const score=s.learning.skills[code(index)]||0;
    const nav=get('nav');nav.innerHTML='<small>TEACHER → STUDENT</small>';
    lessons.forEach(([x,y],i)=>{
      const button=document.createElement('button');
      button.innerHTML='<span>'+(s.learning.skills[code(i)]||(!owned(x,y)?'DEMO':'＋'))+'</span>'+y.toUpperCase()+' → '+x.toUpperCase();
      button.setAttribute('aria-pressed',String(i===index));button.dataset.course=String(i);
      button.onclick=()=>{stop();index=i;a=x;b=y;draw();};nav.append(button);
    });
    get('.faces').replaceChildren(face(mentor),face(student));
    get('#pair16').textContent=mentor.toUpperCase()+' TEACHES '+student.toUpperCase();
    get('section strong').textContent=title;get('section p').textContent=detail;
    get('#level16').textContent=genre.toUpperCase()+'  '+score+'/100  •  '+rank(score);
    get('#pattern16').innerHTML=[...pattern].map(k=>'<b>'+k+'</b>').join('');
    btn('begin').disabled=!owned(student,mentor);
    btn('begin').textContent=btn('begin').disabled?'RECRUIT FIRST':score===100?'PRACTISE':score?'TRAIN +20':'LEARN +20';
    btn('solo').setAttribute('aria-pressed',String(solo));
    say(note||(muted?'Garage sound off. Use Sound On to listen.':'Compare the same opening. Tap J or K on pink to train.'));
    for(const id of ['dry','wet','solo'])btn(id).disabled=muted;
    renderBond();
  }
  function context(){
    if(!ctx)ctx=new AudioContext();
    if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
    return ctx;
  }
  const strip=()=>kits.includes(lessons[index][0])?0:1;
  async function hear(wet:boolean){
    stop();draw('Loading Glass Crown…');
    const ticket=token;
    try{
      live??=new Live(context());
      live.unlock();await live.ready('glam');
      if(ticket!==token)return;
      const s=saves.tour(),student=lessons[index][0];
      const preview=learning();
      preview.skills[code(index)]=s.learning.skills[code(index)]||20;
      live.skills=preview;live.useLessons(wet);live.setAuto(false);live.volume(s.settings.volume);
      live.play(strip()?{kit:'jax',guitar:student}:{kit:student,guitar:'vix'},0);
      live.solo(solo?strip():-1);
      btn(wet?'wet':'dry').setAttribute('aria-pressed','true');
      say(student.toUpperCase()+'  /  '+(wet?lessons[index][3]:'Original part')+' · Tap again to restart');
    }catch{if(ticket===token)say('Audio unavailable. Check Web Audio and try again.');}
  }
  function begin(jam:boolean){
    stop();draw();
    const [x,y,,,keys]=lessons[index];
    if(!owned(jam?a:x,jam?b:y))return;
    if(!jam){a=x;b=y;renderBond();}
    const pattern=jam?'JKJK':keys;
    if(jam){
      get('#pattern16').innerHTML='<b>J</b><b>K</b><b>J</b><b>K</b>';
      get('#pair16').textContent=a.toUpperCase()+' + '+b.toUpperCase();
      get('section strong').textContent='Jam together';
      get('section p').textContent='Trade hits. Land all four to build trust.';
      get('#level16').textContent='J  /  K  /  J  /  K';
      get('.faces').replaceChildren(face(a),face(b));
    }
    active=true;step=0;start=performance.now();
    get('#pad16').hidden=false;btn('begin').hidden=true;
    const volume=saves.tour().settings.volume;
    function tick(){
      if(!active)return;
      const time=performance.now()-start,d=time-(step+4)*beat;
      if(d>215){stop();draw('Missed beat '+(step+1)+'. Try again.');return;}
      const bar=Math.floor(time/beat);
      if(bar!==last){
        last=bar;
        if(!muted&&ctx){
          const tone=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
          tone.frequency.value=bar<4?440:880;gain.gain.value=.18*volume;
          gain.gain.exponentialRampToValueAtTime(.001,t+.07);
          tone.connect(gain);gain.connect(ctx.destination);tone.start();tone.stop(t+.08);
        }
      }
      say((jam?'JAM':'LESSON')+'  /  '+(bar<4?'COUNT IN  '+(4-bar):'PLAY  '+(step+1)+' / 4'));
      get('#pattern16').children[step].className=d>=-215?'hot':'';
      frame=requestAnimationFrame(tick);
    }
    let last=-1;
    if(!muted)try{context();}catch{/* Visual count-in still works. */}
    function hit(key:string){
      const t=performance.now()-start;
      if(!active||t<4*beat-215)return;
      if(!judge(pattern,step,key,t)){stop();draw('Missed beat '+(step+1)+'. Try again.');return;}
      get('#pattern16').children[step++].className='done';
      if(step<4)return;
      stop();
      const l=saves.tour().learning;
      saves.updateLearning(jam?connect(l,a,b,'jam'):teach(l,index));
      const now=bond(saves.tour().learning,a,b);
      draw(jam?'Jam complete! Trust '+now.trust+' • tension '+now.tension:x.toUpperCase()+' learned '+lessons[index][3]+'! Press AFTER to hear it.');
    }
    input=hit;tick();
  }
  let input=(key:string)=>{};
  first.onchange=second.onchange=()=>{stop();a=first.value;b=second.value;draw();};
  btn('dry').onclick=()=>void hear(false);btn('wet').onclick=()=>void hear(true);
  btn('solo').onclick=()=>{solo=!solo;btn('solo').setAttribute('aria-pressed',String(solo));live?.solo(solo?strip():-1);};
  btn('begin').onclick=()=>begin(false);btn('jam').onclick=()=>begin(true);
  for(const pad of Array.from(el.querySelectorAll<HTMLButtonElement>('#pad16 button'))){
    pad.onpointerdown=e=>{e.preventDefault();input(pad.innerText);};
    pad.onclick=e=>{if(!e.detail)input(pad.innerText);};
  }
  function close(){
    stop();el.hidden=true;live?.dispose();live=undefined;
    if(ctx)void ctx.close();ctx=undefined;back();
  }
  btn('back').onclick=close;
  return {open(soundOff:boolean){el.hidden=false;muted=soundOff;draw();},
    visible:()=>!el.hidden,close,key:(k:string)=>input(k)};
}
