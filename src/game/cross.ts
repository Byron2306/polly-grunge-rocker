import {access,gameHints} from '../platform/access.js';
import {genres,home,score as points,tier,study,strongest,techniques,rhythms,phrases} from '../sim/mastery.js';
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
  #lesson #details16{display:grid;gap:1.45cqw}
  #lesson #details16 p{font-size:1.42cqw}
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
  <header><h1>CROSS-TRAINING</h1><button id="mode16">GENRE MASTERY</button><button id="back16">GARAGE ↗</button></header>
  <article><nav></nav><section><small id="pair16"></small><div class="faces"></div><strong></strong><p></p>
  <small id="level16"></small><div class="row" id="pattern16"></div></section>
  <aside id="graduate16" hidden><small>SELECT MUSICIAN</small><select aria-label="Musician" id="pupil16"></select><div id="details16"></div><button id="focus16"></button></aside><aside id="bonds16"><small>BAND RELATIONSHIPS</small>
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
  const [first,second]=Array.from(el.querySelectorAll('#bonds16 select')) as HTMLSelectElement[];
  const pupil=get('#pupil16') as HTMLSelectElement;
  let studyMode=false,choice=0;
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
  function drawMastery(note:string){
    const s=saves.tour(),l=s.learning,id=pupil.value,g=genres[choice];
    const value=points(l,id,g),level=tier(value);
    const nav=get('nav');nav.innerHTML='<small>GENRE / MASTERY</small>';
    genres.forEach((name,i)=>{
      const b=document.createElement('button');
      b.innerHTML='<span>'+points(l,id,name)+' / 100</span>'+name.toUpperCase();
      b.dataset.genre=name;
      b.setAttribute('aria-pressed',String(i===choice));
      b.onclick=()=>{stop();choice=i;draw();};nav.append(b);
    });
    get('#pair16').textContent=id.toUpperCase()+'  /  '+home[id].toUpperCase()+' ROOTS';
    get('.faces').replaceChildren(face(id));
    get('section strong').textContent=rank(value);
    get('section p').textContent=g+' • '+phrases[level]+'  /  '+(level?'Rank '+level+' · '+techniques[choice]:'Reach 20 for '+techniques[choice]);
    get('#level16').textContent=value+' / 100  '+(value<100?'→ '+rank(20*(level+1)):'★ MASTER');
    get('#pattern16').innerHTML=[...rhythms[choice]].map(k=>'<b>'+gameHints(k)+'</b>').join('');
    get('#details16').innerHTML='<small>COMBAT / '+techniques[choice].toUpperCase()+'</small><p>'+
      ['Push back the nearest foe and deal damage.','Add a second damage hit.','Stun a regular foe and deal damage.','Extend Polly’s shield.','Chain damage across nearby foes.','Recover health for Polly.','Damage targets in Polly’s lane.'][choice]+
      '</p><small>J J or K on CALL • '+['Train to unlock','Base technique','Cancel threats','Longer shield','Low HP heal','Full band hit'][level]+'</small><p>Live focus · '+strongest(l,id).genre+'</p>';
    btn('focus').textContent=l.focus[id]===g?'USE BEST GENRE':'FOCUS '+g.toUpperCase();
    btn('focus').disabled=!level||saves.protected();
    btn('begin').disabled=saves.protected();
    btn('begin').textContent=value===100?'PRACTISE':'TRAIN +20';
    btn('solo').setAttribute('aria-pressed',String(solo));
    for(const k of ['dry','wet','solo'])btn(k).disabled=muted;
    say(note||(muted?'Sound off. Use pink beats to train.':gameHints('After previews the next rank. Play J or K on pink.')));
  }
  btn('focus').onclick=()=>{
    stop();const l=saves.tour().learning,focus={...l.focus},id=pupil.value;
    if(focus[id]===genres[choice])delete focus[id];else focus[id]=genres[choice];
    saves.updateLearning({...l,focus});draw('Focus saved. Your native part stays in the mix.');
  };
  btn('mode').onclick=()=>{stop();studyMode=!studyMode;draw();};
  pupil.onchange=()=>{stop();draw();};
  function draw(note=''){
    get('#graduate16').hidden=!studyMode;get('#bonds16').hidden=studyMode;
    get('h1').textContent=studyMode?'GENRE MASTERY':'CROSS-TRAINING';
    btn('mode').textContent=studyMode?'CROSS-TRAIN':'GENRE MASTERY';
    if(studyMode){drawMastery(note);return;}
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
    get('#pattern16').innerHTML=[...pattern].map(k=>'<b>'+gameHints(k)+'</b>').join('');
    btn('begin').disabled=!owned(student,mentor);
    btn('begin').textContent=btn('begin').disabled?'RECRUIT FIRST':score===100?'PRACTISE':score?'TRAIN +20':'LEARN +20';
    btn('solo').setAttribute('aria-pressed',String(solo));
    say(note||(muted?'Garage sound off. Use Sound On to listen.':gameHints('Compare the same opening. Tap J or K on pink to train.')));
    for(const id of ['dry','wet','solo'])btn(id).disabled=muted;
    renderBond();
  }
  function context(){
    if(!ctx)ctx=new AudioContext();
    if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
    return ctx;
  }
  const strip=()=>!studyMode?(kits.includes(lessons[index][0])?0:1):
    kits.includes(pupil.value)?0:pupil.value==='dex'?2:['polly','finn'].includes(pupil.value)?3:1;
  async function hear(wet:boolean){
    stop();draw('Loading Glass Crown…');
    const ticket=token;
    try{
      live??=new Live(context());
      live.unlock();
      const s=saves.tour(),student=studyMode?pupil.value:lessons[index][0];
      const preview=learning();
      if(!studyMode)preview.skills[code(index)]=s.learning.skills[code(index)]||20;
      live.skills=preview;live.useLessons(wet);live.setAuto(false);live.volume(s.settings.volume*access.music/100);
      const pair={kit:strip()===0?student:'jax',guitar:strip()===1?student:'vix'};
      await live.ready('glam',pair);
      if(ticket!==token)return;
      live.play(pair,0);
      live.solo(solo?strip():-1);
      btn(wet?'wet':'dry').setAttribute('aria-pressed','true');
      if(studyMode){
        const genre=genres[choice],level=Math.min(5,tier(points(s.learning,student,genre))+1);
        if(wet)live.perform({id:student,genre,level});
        say('Glass Crown · '+(wet?phrases[level]+' / '+genre:'Original part')+' · opening 2.5s');return;
      }
      say(student.toUpperCase()+'  /  '+(wet?lessons[index][3]:'Original part')+' · Tap again to restart');
    }catch{if(ticket===token)say('Audio unavailable. Check Web Audio and try again.');}
  }
  function begin(jam:boolean){
    stop();draw();
    const [x,y,,,keys]=lessons[index];
    if(studyMode?saves.protected():!owned(jam?a:x,jam?b:y))return;
    if(!studyMode&&!jam){a=x;b=y;renderBond();}
    const pattern=studyMode?rhythms[choice]:jam?'JKJK':keys;
    if(jam){
      get('#pattern16').innerHTML=gameHints('<b>J</b><b>K</b><b>J</b><b>K</b>');
      get('#pair16').textContent=a.toUpperCase()+' + '+b.toUpperCase();
      get('section strong').textContent='Jam together';
      get('section p').textContent='Trade hits. Land all four to build trust.';
      get('#level16').textContent=gameHints('J  /  K  /  J  /  K');
      get('.faces').replaceChildren(face(a),face(b));
    }
    active=true;step=0;start=performance.now();
    get('#pad16').hidden=false;
    el.querySelectorAll('#pad16 button').forEach((b,i)=>b.textContent=gameHints(i?'K':'J'));btn('begin').hidden=true;
    const volume=saves.tour().settings.volume*access.music/100;
    function tick(){
      if(!active)return;
      const time=performance.now()-start,d=time-(muted||!volume||!ctx?0:access.delay)-(step+4)*beat;
      if(d>215){stop();draw('Missed beat '+(step+1)+'. Try again.');return;}
      const bar=Math.floor(time/beat);
      if(bar!==last){
        last=bar;
        if(!muted&&volume&&ctx){
          const tone=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
          tone.frequency.value=bar<4?440:880;gain.gain.value=.18*volume;
          gain.gain.exponentialRampToValueAtTime(.001,t+.07);
          tone.connect(gain);gain.connect(ctx.destination);tone.onended=()=>{tone.disconnect();gain.disconnect();};tone.start();tone.stop(t+.08);
        }
      }
      say((jam?'JAM':'LESSON')+'  /  '+(bar<4?'COUNT IN  '+(4-bar):'PLAY  '+(step+1)+' / 4'));
      get('#pattern16').children[step].className=d>=-215?'hot':'';
      frame=requestAnimationFrame(tick);
    }
    let last=-1;
    if(!muted)try{context();}catch{/* Visual count-in still works. */}
    function hit(key:string){
      const t=performance.now()-start-(muted||!volume||!ctx?0:access.delay);
      if(!active||t<4*beat-215)return;
      if(!judge(pattern,step,key,t)){stop();draw('Missed beat '+(step+1)+'. Try again.');return;}
      get('#pattern16').children[step++].className='done';
      if(step<4)return;
      stop();
      const l=saves.tour().learning;
      if(studyMode){
        const id=pupil.value,g=genres[choice],next=study(l,id,g,20);
        saves.updateLearning(next);draw(id.toUpperCase()+' · '+g+' '+points(next,id,g)+' / 100 • '+rank(points(next,id,g)));return;
      }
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
    const key=pad.textContent!;
    pad.onpointerdown=e=>{e.preventDefault();input(key);};
    pad.onclick=e=>{if(!e.detail)input(key);};
  }
  function close(){
    stop();el.hidden=true;live?.dispose();live=undefined;
    if(ctx)void ctx.close();ctx=undefined;back();
  }
  btn('back').onclick=close;
  return {open(soundOff:boolean,master=false,id='jax'){
    studyMode=master;
    const roster=saves.tour().roster;
    pupil.replaceChildren(...roster.map(x=>new Option(x.toUpperCase(),x)));
    pupil.value=roster.includes(id)?id:roster[0];choice=genres.indexOf(home[pupil.value]);
    el.hidden=false;muted=soundOff;draw();},
    visible:()=>!el.hidden,close,key:(k:string)=>input(k)};
}
