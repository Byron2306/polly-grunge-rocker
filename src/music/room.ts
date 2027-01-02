import {barAt} from './meter.js';
import {cast,changeBond,readShelf,setup,shelfKey,voices,type Setup,type Take} from './jam.js';
import {barTime,kits,guitars,setlist,type Song} from './chemistry.js';
import {bond,code,lessons,relation,type Learning} from '../sim/learning.js';
import {genres} from '../sim/mastery.js';
import type {Pair,Live} from './live.js';

export function installRoom(host:HTMLElement,live:Live,callbacks:{
  recall:(s:Setup,at:number)=>void;select:(pair:Pair)=>void;label:()=>void;play:()=>void;status:()=>string;
}){
  const room=document.createElement('section');
  room.id='labE';room.hidden=true;
  room.innerHTML=`<style>
  #console{position:relative}
  #labE[hidden],#labE [hidden]{display:none!important}
  #labE{position:absolute;inset:0;background:linear-gradient(116deg,#120e21fc,#240c20ed 70%,#15102bf7);display:flex;flex-direction:column;gap:1.15cqw;padding:1.65cqw 3cqw;color:#ffefd5;font:bold 1.4cqw monospace}
  #labE .line,#labE .slider{display:flex;gap:.75cqw;align-items:center}
  #labE .line strong{margin-right:auto;font:italic 1000 3.15cqw sans-serif;text-shadow:.25cqw .25cqw #c52c5a;letter-spacing:-.11cqw}
  #labE .line b{color:#ffcf58}
  #labE .line span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #labE select,#labE input[type=text]{background:#2c1632;border:1px solid #935879;color:#fff0d5;padding:.65cqw;font:inherit;min-width:0}
  #labE select{flex:1}
  #labE #jamSong{flex:1.65}
  #labE .grid{display:grid;grid-template-columns:29% 33% 1fr;gap:1cqw;flex:1;min-height:0}
  #labE .card{display:flex;flex-direction:column;gap:.48cqw;padding:1.2cqw;background:#0c0a17db;border:1px solid #653252;min-height:0}
  #labE .card h3{font-size:1.35cqw;letter-spacing:.08em}
  #labE .slider{gap:.3cqw;flex:1;min-height:0;font-size:1.28cqw}
  #labE .slider span{width:7cqw}
  #labE .slider small{width:3cqw;text-align:right;margin:0;font-size:1.22cqw;color:#72f9d7}
  #labE input[type=range]{width:6cqw;min-width:0;accent-color:#ff4e85;height:2cqw;flex:1}
  #labE .card .note{font-size:1.22cqw;line-height:1.36;color:#d6aeca}
  #labE .sliders{display:flex;flex-direction:column;flex:1}
  #labE .act{background:#ffcf60;color:#190f18}
  #labE .tabs{display:flex;gap:.7cqw}
  #labE .tabs button{flex:1;padding:.55cqw;font-size:1.26cqw}
  #labE #feel{color:#84ffde;font-size:1.35cqw}
  #labE #shelf{min-height:0;overflow:auto;flex:1}
  #labE .entry{margin:.45cqw 0;display:flex;gap:.45cqw}
  #labE .entry button:first-child{flex:1;text-align:left;font-size:1.23cqw;overflow-wrap:anywhere}
  #labE .entry small{font-size:1.08cqw;color:#89ebd4}
  #labE #techE button{display:block;width:100%;font-size:1.24cqw;text-align:left;margin:.4cqw 0;padding:.5cqw}
  #labE #techE{overflow:auto;min-height:0;flex:1}
  #labE #techE b{float:right}
  #labE #titleE{width:20cqw;font-size:1.24cqw;flex:1}
  #labE .strip{background:#080815d9;padding:.5cqw 1cqw}
  #labE #barE{font-size:1.2cqw;color:#ffb977}
  #labE #actionE{color:#83ffdd;font-size:1.45cqw}
  #labE #starsE{color:#ffcf58}
  #labE #mixE{font-size:1.25cqw}
  #labE #resetE{font-size:1.2cqw}
  #console #enterE{color:#171026;background:#83ffdb}
  </style>
  <div class="line"><strong>JAM ROOM</strong><b id="barE"></b><button id="toggleE"></button><button id="toneE"></button><button id="stageE">STAGE</button><button id="mixE">← PLAYER</button></div>
  <div class="line"><select id="jamSong" aria-label="Song"></select><select id="jamKit" aria-label="Drummer"></select><select id="jamGuitar" aria-label="Guitarist"></select><button id="playE"></button><button id="resetE">RESET MIX</button></div>
  <div class="grid">
  <div class="card"><h3>GENRE INFLUENCE</h3><div id="colorsE" class="sliders"></div><div class="note">Blend in synced parts. Higher amounts give that style more room in the jam.</div></div>
  <div class="card"><h3>PERSONALITY / INITIATIVE</h3><div id="playersE" class="sliders"></div>
  <div class="note" id="traitE"></div>
  <div class="line"><h3>BOND</h3><span id="feel"></span></div>
  <div id="relE"></div>
  <div class="tabs"><button id="fightE">RIVALS</button><button id="allyE">IN SYNC</button></div>
  </div>
  <div class="card"><div class="tabs"><button id="techTab">LESSONS</button><button id="historyE">HISTORY</button><button id="starsE">★ SAVED</button></div>
  <div id="techE"></div><div id="shelf" hidden></div>
  <div class="line"><input type="text" maxlength="36" id="titleE" placeholder="Name this mix" aria-label="Arrangement name"><button id="saveE" class="act">★ MIX</button></div>
  </div></div>
  <div class="line strip"><span id="actionE"></span><button id="bounce" title="Render a fresh full-band performance from bar one">FULL 80s</button><div class="tape"></div><button id="nextE">NEXT PHRASE ▶</button></div>
  <div class="note" id="msgE" role="status">REC → STOP → TAPES for exact replay • FULL 80s renders anew • ★ MIX saves settings.</div>`;
  host.append(room);
  const get=(id:string)=>room.querySelector<HTMLButtonElement>('#'+id)!;
  const select=(id:string)=>room.querySelector<HTMLSelectElement>('#'+id)!;
  const title=room.querySelector<HTMLInputElement>('#titleE')!;
  let config=setup('glam',{kit:'rook',guitar:'sable'}),campaign:Learning,tab='lessons',last='',lastAuto=true,dirty=false;
  let shelf=readShelf('');
  try{shelf=readShelf(localStorage.getItem(shelfKey)??'');}catch{/* session-only */}
  const msg=(s:string)=>get('msgE').textContent=s;
  function persist(){
    try{localStorage.setItem(shelfKey,JSON.stringify(shelf));}catch{msg('Session only • browser storage is unavailable.');}
  }
  for(const [id,v] of Object.entries(setlist))select('jamSong').add(new Option(v.title,id));
  for(const id of kits)select('jamKit').add(new Option(id.toUpperCase()+' • KIT',id));
  for(const id of guitars)select('jamGuitar').add(new Option(id.toUpperCase()+' • GTR',id));
  const slider=(target:string,name:string,value:number,change:(n:number)=>void)=>{
    const row=document.createElement('label');row.className='slider';
    const text=document.createElement('span');text.textContent=name;
    const control=document.createElement('input');control.type='range';control.min='0';control.max='100';
    control.value=String(value);control.setAttribute('aria-label',name);
    const read=document.createElement('small');read.textContent=String(value);
    control.oninput=()=>{read.textContent=control.value;change(+control.value);};
    row.append(text,control,read);get(target).append(row);
  };
  function feel(){
    const {kit,guitar}=config.pair;
    get('feel').textContent=relation(config.data,kit,guitar).toUpperCase();
    callbacks.label();
  }
  function bondControls(){
    const {kit,guitar}=config.pair;
    const old=bond(config.data,kit,guitar);
    get('relE').replaceChildren();
    slider('relE','Trust',old.trust,n=>{changeBond(config,n,bond(config.data,kit,guitar).tension);feel();});
    slider('relE','Tension',old.tension,n=>{changeBond(config,bond(config.data,kit,guitar).trust,n);feel();});
    feel();
  }
  function apply(){
    live.jam=config;live.skills=config.data;live.setRoom(config.room);live.useLessons(config.trained);
    live.setAuto(config.auto);live.color();
  }
  function restore(take:Take){
    config=structuredClone(take.settings);
    live.pause();apply();last='Recalled • '+take.title;
    // Old favourites stored a fixed-grid bar only. Preserve the old seek position.
    const seconds=take.seconds??(take.bar-1)*barTime(config.song);
    callbacks.recall(config,seconds);
    draw();msg('Recalled '+take.title+' • bar '+barAt(config.song,seconds)+'. New jam decisions start here.');
  }
  function save(take:Take){
    if(shelf.stars.length>=16){msg('16 favourites saved. Remove one to make space.');return;}
    shelf.stars.unshift(structuredClone(take));title.value='';tab='stars';list();msg('Saved locally • '+take.title);persist();
  }
  function list(){
    const lessonsOn=tab==='lessons';
    get('techE').hidden=!lessonsOn;get('shelf').hidden=lessonsOn;
    for(const [id,t] of [['techTab','lessons'],['historyE','history'],['starsE','stars']])get(id).setAttribute('aria-pressed',String(tab===t));
    if(lessonsOn){
      const block=get('techE');block.replaceChildren();
      lessons.forEach(([student,mentor,,name],i)=>{
        if(!cast(config.pair).includes(student))return;
        const button=document.createElement('button'),level=config.data.skills[code(i)]||0;
        button.dataset.tech=code(i);button.setAttribute('aria-pressed',String(!!level));
        button.innerHTML='<b>'+(level||'OFF')+'</b>'+student.toUpperCase()+' ← '+mentor.toUpperCase()+'<br>'+name;
        button.onclick=()=>{
          const key=code(i);
          if(level===100)delete config.data.skills[key];
          else config.data.skills[key]=Math.min(100,level+20);
          config.trained=true;live.useLessons(true);live.changeLesson(student);callbacks.label();list();
        };
        block.append(button);
      });
      const p=document.createElement('div');p.className='note';p.textContent='Tap to raise a technique by 20. Tap 100 to switch it off. Lessons alternate by bar.';block.append(p);return;
    }
    const stars=tab==='stars',items=stars?shelf.stars:shelf.history,box=get('shelf');
    box.replaceChildren();
    if(!items.length)box.textContent=stars?'Save a mix below to keep it here.':'Start a jam or call a solo to record a phrase.';
    items.forEach((take,i)=>{
      const div=document.createElement('div');div.className='entry';
      const open=document.createElement('button'),detail=document.createElement('small');
      const {pair,song}=take.settings;
      detail.textContent=setlist[song].title+' • '+pair.kit+' + '+pair.guitar+' / '+barAt(song,take.seconds??(take.bar-1)*barTime(song));
      open.textContent='▶ '+take.title;open.append(detail);open.onclick=()=>restore(take);
      const action=document.createElement('button');action.textContent=stars?'×':'★';
      action.setAttribute('aria-label',stars?'Remove favourite':'Save this mix');
      action.onclick=()=>{if(!stars){save(take);return;}items.splice(i,1);persist();list();};
      div.append(open,action);box.append(div);
    });
  }
  function draw(){
    select('jamSong').value=config.song;select('jamKit').value=config.pair.kit;select('jamGuitar').value=config.pair.guitar;
    get('toggleE').textContent=config.jam?'JAM ON':'START JAM';
    get('toggleE').setAttribute('aria-pressed',String(config.jam));
    get('toneE').textContent=config.room?'CAB + ROOM':'DRY MIX';
    get('toneE').setAttribute('aria-pressed',String(config.room));
    get('colorsE').replaceChildren();get('playersE').replaceChildren();
    for(const g of genres)slider('colorsE',g,config.mix[g],n=>{config.mix[g]=n;live.color();});
    const trait=(id:string)=>get('traitE').textContent=id.toUpperCase()+' • '+voices[id][0];
    trait(config.pair.kit);
    for(const id of cast(config.pair)){
      slider('playersE',id.toUpperCase(),config.drive[id],n=>{config.drive[id]=n;trait(id);});
      get('playersE').lastElementChild!.addEventListener('pointerenter',()=>trait(id));
    }
    bondControls();list();
  }
  function record(name:string,bar:number,seconds:number){
    last=name.toUpperCase();dirty=true;
    shelf.history.unshift({title:name,stamp:Date.now(),settings:structuredClone(config),bar,seconds});
    shelf.history.length=Math.min(40,shelf.history.length);persist();
  }
  get('saveE').onclick=()=>{
    const seconds=live.time%80;
    save({title:title.value.trim()||setlist[config.song].title+' • '+config.pair.kit+' + '+config.pair.guitar,
    stamp:Date.now(),settings:structuredClone(config),seconds,bar:barAt(config.song,seconds)});
  };
  get('historyE').onclick=()=>{tab='history';list();};
  get('starsE').onclick=()=>{tab='stars';list();};
  get('techTab').onclick=()=>{tab='lessons';list();};
  get('fightE').onclick=()=>{changeBond(config,10,90);bondControls();};
  get('allyE').onclick=()=>{changeBond(config,85,5);bondControls();};
  get('mixE').onclick=()=>{callbacks.label();room.hidden=true;};
  get("stageE").onclick=()=>{get("mixE").click();host.querySelector<HTMLButtonElement>("#watch")!.click();};
  get('toneE').onclick=()=>{config.room=!config.room;live.setRoom(config.room);draw();};
  get('toggleE').onclick=()=>{
    config.jam=!config.jam;config.auto=config.jam;live.setAuto(config.auto);
    if(config.jam){live.unlock();live.restartJam();if(!live.running)callbacks.play();}
    draw();
  };
  get('playE').onclick=callbacks.play;
  get('nextE').onclick=()=>{
    if(!config.jam)get('toggleE').click();
    if(!live.running)callbacks.play();
    if(live.pending){msg('Lineup queued • the new players enter together on the next four-bar boundary.');return;}
    live.nextPhraseNow();
  };
  get('resetE').onclick=()=>{
    config=setup(config.song,config.pair,campaign);live.pause();apply();callbacks.recall(config,0);draw();msg('Restored your tour skills and relationships.');
  };
  select('jamKit').onchange=select('jamGuitar').onchange=()=>callbacks.select({kit:select('jamKit').value,guitar:select('jamGuitar').value});
  select('jamSong').onchange=()=>{config.song=select('jamSong').value as Song;callbacks.recall(config,0);};
  function paint(id:string,text:string){
    const node=get(id);
    if(node.textContent!==text)node.textContent=text;
  }
  return {
    open(){room.hidden=false;draw();},
    start(song:Song,p:Pair){
      campaign=live.skills;lastAuto=live.auto;config=setup(song,p,campaign);config.auto=live.auto;
      tab='lessons';last='';apply();callbacks.label();live.onPhrase=record;
    },
    pair(p:Pair){config.pair={...p};if(!room.hidden)draw();},
    song(song:Song){config.song=song;},
    auto(){lastAuto=config.auto=live.auto;if(!live.auto)config.jam=false;},
    lessons(){config.trained=live.trained;},
    frame(){
      if(room.hidden)return;
      const status=callbacks.status();
      paint('barE',status==='live'?'BAR '+barAt(config.song,live.time):status.toUpperCase());
      paint('actionE',status!=='live'?(status==='loading'?'Loading parts…':'Stereo fallback • jam needs live parts'):
        live.left>0?'Lineup change in '+live.left.toFixed(1)+'s':live.spotlight||last||'Ready • start a jam or shape the mix');
      paint('playE',live.running?'PAUSE':'PLAY');
      if(dirty){dirty=false;bondControls();if(tab==='history')list();}
    },
    end(){
      room.hidden=true;live.onPhrase=undefined;live.jam=undefined;live.color();live.setRoom(true);
      if(campaign)live.skills=campaign;
      live.setAuto(lastAuto);
    }
  };
}
