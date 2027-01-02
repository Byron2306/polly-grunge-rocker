import {access,actions,allowed,assign,buttons,estimate,inputMode,keyName,options,settingsKey} from './access.js';
import {installPad} from './pad.js';

export function installPit(){
  try{Object.assign(access,options(JSON.parse(localStorage.getItem(settingsKey)??'{}')));}catch{}
  const panel=document.createElement('dialog');
  panel.id='pitSettings';panel.setAttribute('aria-label','Everyone in the Pit');
  const checkbox=(id:string,name:string)=>'<label>'+name+'<input type="checkbox" data-setting="'+id+'"></label>';
  const range=(id:string,name:string,min=0,max=100,step=5,unit='%')=>
    '<label>'+name+'<output></output><input type="range" data-setting="'+id+'" data-unit="'+unit+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
  panel.innerHTML=`
    <header><strong>EVERYONE IN THE PIT</strong><button id="doneAccess">DONE ✓</button></header>
    <nav aria-label="Settings pages"><button>ACCESS</button><button>CONTROLS</button><button>SOUND</button><button>SYNC</button></nav>
    <div role="status" id="pitStatus"></div>
    <section>
      <h2>Stage &amp; dialogue</h2>
      <div class="pitGrid">${checkbox('contrast','High contrast')}${checkbox('read','Announce combat cues')}
      ${checkbox('calm','Reduce motion')}${checkbox('steady','Disable camera shake')}
      ${checkbox('soft','Reduce hit flashes')}${checkbox('toggle','Toggle sprint')}
      ${range('size','Subtitle size',100,150,10)}${range('pause','Auto dialogue gap',0,3000,20,' ms')}</div>
      <p id="sampleLine">JAX / I’ve got the second one!</p>
      <p>Combat cues use your screen reader’s live announcements. Reduced motion also follows your system preference. Press F1 or controller Start during a fight to pause.</p>
      <button id="resetPit">RESET ALL SETTINGS</button>
    </section>
    <section hidden>
      <h2>Keyboard &amp; controller</h2>
      <p id="padStatus">Press a controller button to connect</p>
      <p>Choose a binding, then press its replacement. Shared bindings swap places. Esc cancels. Arrows and the left stick always move. In menus use the D-pad, A to choose, B to go back and LB / RB to cycle.</p>
      ${range('dead','Stick dead zone',10,50,1)}
      <div id="bindings"></div><button id="resetKeys">RESTORE CONTROLS</button>
    </section>
    <section hidden>
      <h2>Live mix</h2>
      ${range('music','Game music')}${range('speech','Voices')}${range('effects','Hits, engines & ambience')}
      <p>These levels work alongside the player volume and mute switches. They stay on this device. Recorded jams keep their original mix.</p>
    </section>
    <section hidden>
      <h2>Match the beat to your speakers</h2>
      <p>Start the clicks. Listen to two count-in clicks, then tap along at least six times. Use Space, controller A or the tap button. Keep tapping until the result appears.</p>
      <div class="pitGrid"><button id="clickTest">START CLICKS</button><button id="tapTest">TAP THE BEAT</button></div>
      ${range('delay','Timing offset',-250,350,1,' ms')}
      <button id="zeroDelay">ZERO OFFSET</button>
      <p>Positive values move the timing window later. Repeat after changing headphones. This estimates your combined listening and input delay.</p>
    </section>`;
  document.body.append(panel);
  const get=(id:string)=>panel.querySelector<HTMLButtonElement>('#'+id)!;
  const status=get('pitStatus');
  const cues=document.createElement('div');
  cues.id='spokenPit';cues.setAttribute('role','status');cues.setAttribute('aria-atomic','true');
  document.body.append(cues);
  let binding: {i:number,pad:boolean}|undefined;
  const fields=Array.from(panel.querySelectorAll<HTMLInputElement>('[data-setting]'));
  const map=panel.querySelector('#bindings')!;
  map.innerHTML=actions.map((name,i)=>'<div><b>'+name+'</b><button data-index="'+i+'"></button><button data-pad="true" data-index="'+i+'"></button></div>').join('');
  const binds=Array.from(map.querySelectorAll('button'));
  function apply(save=true){
    const body=document.body;
    for(const key of ['contrast','calm','soft'] as const)body.classList.toggle('pit-'+key,access[key]);
    body.style.setProperty('--sub',String(access.size/100));
    for(const field of fields){
      const key=field.dataset.setting as keyof typeof access;
      const value=access[key];
      if(typeof value==='boolean')field.checked=value;
      else{
        field.value=String(value);
        field.previousElementSibling!.textContent=value+field.dataset.unit!;
      }
    }
    for(const b of binds){
      const i=Number(b.dataset.index),pad=!!b.dataset.pad;
      b.textContent=binding?.i===i&&binding.pad===pad?'PRESS…':pad?buttons[access.pad[i]]:keyName(access.keys[i]);
      b.setAttribute('aria-label',actions[i]+(pad?' gamepad ':' keyboard ')+b.textContent);
    }
    if(save){
      try{localStorage.setItem(settingsKey,JSON.stringify(access));}
      catch{status.textContent='Storage unavailable • session only';}
      window.dispatchEvent(new Event('polly-mix'));
    }
  }
  fields.forEach(field=>field.oninput=()=>{
    Object.assign(access,{[field.dataset.setting!]:field.type==='checkbox'?field.checked:field.valueAsNumber});
    apply();
  });
  for(const b of binds)b.onclick=()=>{
    binding={i:Number(b.dataset.index),pad:!!b.dataset.pad};
    status.textContent=binding.pad?'Press a controller button • Start cancels':'Press a letter, number, Shift, Space or punctuation';
    apply(false);
  };
  get('resetKeys').onclick=()=>{
    const base=options();access.keys=base.keys;access.pad=base.pad;
    binding=undefined;apply();status.textContent='Default controls restored';
  };
  get('resetPit').onclick=()=>{Object.assign(access,options());apply();status.textContent='Defaults restored';};
  let ctx:AudioContext|undefined,start=0,timer=0;
  const taps=new Map<number,number>();
  function stop(){
    clearTimeout(timer);void ctx?.close().catch(()=>{});ctx=undefined;
    get('clickTest').textContent='START CLICKS';
  }
  function finish(){
    const result=estimate(Array.from(taps.values()));
    stop();
    if(result===undefined){status.textContent='Too few consistent taps • try again. Offset unchanged.';return;}
    access.delay=result;apply();status.textContent='Applied '+result+' ms from '+taps.size+' taps';
  }
  function tap(){
    if(!ctx){status.textContent='Start the clicks first';return;}
    const elapsed=(ctx.currentTime-start)*1000;
    const index=Math.round(elapsed/800);
    if(index<2||index>11||taps.has(index))return;
    taps.set(index,elapsed-index*800);
    status.textContent='Listening • '+taps.size+' taps';
    if(taps.size===10)finish();
  }
  get('tapTest').onpointerdown=e=>{e.preventDefault();tap();};
  get('tapTest').onclick=e=>{if(!e.detail)tap();};
  get('zeroDelay').onclick=()=>{stop();access.delay=0;apply();status.textContent='Offset reset';};
  get('clickTest').onclick=async()=>{
    if(ctx){stop();status.textContent='Stopped • offset unchanged';return;}
    try{
      const c=ctx=new AudioContext();
      await c.resume();if(ctx!==c)return;
      start=c.currentTime+.35;taps.clear();
      get('clickTest').textContent='STOP';get('tapTest').focus();
      status.textContent='Two clicks to listen, then tap along';
      for(let i=0;i<12;i++){
        const t=start+i*.8,osc=c.createOscillator(),gain=c.createGain();
        osc.frequency.value=i<2?540:900;
        gain.gain.setValueAtTime(.14,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.055);
        osc.connect(gain).connect(c.destination);osc.start(t);osc.stop(t+.06);
      }
      function checkEnd(){
        if(ctx!==c)return;
        if(c.currentTime>=start+9.25)finish();
        else timer=window.setTimeout(checkEnd,100);
      }
      timer=window.setTimeout(checkEnd,9600);
    }catch{stop();status.textContent='Audio unavailable • use manual offset';}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&ctx){stop();status.textContent='Interrupted • try again';}});
  const tabs=Array.from(panel.querySelectorAll<HTMLButtonElement>('nav button'));
  const pages=Array.from(panel.querySelectorAll('section'));
  function select(index:number){
    stop();binding=undefined;apply(false);
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-pressed',String(i===index));pages[i].hidden=i!==index;pages[i].scrollTop=0;});
    status.textContent='';
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>select(i));
  function open(){
    if(panel.open||document.querySelector('dialog[open]'))return;
    inputMode.paused=true;
    window.dispatchEvent(new Event('polly-pause'));
    select(0);panel.showModal();
  }
  get('doneAccess').onclick=()=>panel.close();
  panel.onclose=()=>{
    stop();binding=undefined;inputMode.paused=false;
    window.dispatchEvent(new Event('polly-pause'));
    document.querySelector<HTMLCanvasElement>('body:not(.opening) canvas')?.focus();
  };
  document.addEventListener('click',e=>{
    if((e.target as Element)?.closest?.('#accessOpen,#pausePit'))open();
  });
  apply(false);
  installPad(panel,open,key=>{
    if(ctx&&(key==='Space'||key===0)){tap();return true;}
    if(!binding)return false;
    if(key==='Escape'||key===9){binding=undefined;status.textContent='Cancelled';apply(false);return true;}
    if(binding.pad&&typeof key==='number'&&key<16)assign(access.pad,binding.i,key);
    else if(!binding.pad&&typeof key==='string'&&allowed(key))assign(access.keys,binding.i,key);
    else{status.textContent='Unavailable binding • Escape or Start cancels';return true;}
    binding=undefined;apply();status.textContent='Binding saved';return true;
  });
}
