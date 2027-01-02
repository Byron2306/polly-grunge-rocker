import {access,calibrated,inputMode,gameHints} from '../platform/access.js';
import {pulseWindow} from '../sim/coach.js';
import {cueFor} from '../sim/learning.js';
import {chemistry,type Song} from './chemistry.js';
import {Live,nameOf,pairs,type Pair} from './live.js';
import {guests,recording} from './soundcheck.js';
import {installFusion} from './fusion.js';
import { asset } from '../platform/asset.js';
import { parsePatternMapJson } from './patternMap/load.js';
import { positionAt } from './patternMap/query.js';
import type { PatternMap } from './patternMap/types.js';
import type { Actor } from '../sim/types.js';
import { isGameplayInputBlocked } from '../platform/mobileShell.js';

export function judgeImpact(map:PatternMap, ms:number, heavy:boolean) {
  const targets = heavy ? map.alignments : map.layers.DRUMS.events;
  let error = Infinity;
  for (const cue of targets) {
    const delta = ms - cue.startMs;
    const wrapped = delta - Math.round(delta / map.durationMs) * map.durationMs;
    if (Math.abs(wrapped) < Math.abs(error)) error = wrapped;
  }
  if (Math.abs(error) <= 65) return heavy ? 'BAND LOCK' : 'IN TIME';
  return Number.isFinite(error) ? (error < 0 ? 'EARLY' : 'LATE') : 'FREE';
}

export function clock(seconds:number) {
  const n=Math.max(0,Math.floor(seconds));
  return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}

export function installRehearsal(ctx?:AudioContext){
  const panel=document.createElement('section');
  panel.id='deck';
  panel.innerHTML=`
    <style>
    #deck{position:fixed;top:1%;right:1%;box-sizing:border-box;width:min(42vw,91vh,380px);z-index:40;background:#130e18ed;color:#fff3db;font:bold clamp(10px,1.3vw,13px) monospace;border:1px solid #a54667;border-radius:8px;padding:5px 8px;box-shadow:0 3px 14px #0007}
    #deck div{display:flex;gap:6px;align-items:center;min-height:20px;justify-content:space-between}
    #deck button,#deck select{border:0;border-radius:4px;padding:5px;background:#352230;color:#fff3db;font:inherit;cursor:pointer}
    #deck select{flex:1;min-width:0}
    #deck #rehearsal{background:#ffd47a;color:#201016;min-width:5em}
    #deck input{min-width:0;flex:1;accent-color:#ff5992;cursor:pointer}
    #deck #volume{max-width:22%}
    #deck output{color:#ffcf7d}
    #deck time{white-space:nowrap}
    #fusion button{flex:1;white-space:nowrap;font-size:clamp(8px,1.08vw,12px);padding:4px 1px}
    @media(max-height:440px){#deck{font-size:10px;padding:3px 5px}#deck div{gap:4px}#deck button{padding:4px}}
    #deck a{color:#ffadcd}
    #deck{border-radius:2px;border-top:2px solid #ff4874;background:#100b19f5}
    #deck.compact{width:min(31vw,55vh,320px);padding:0}
    #deck.compact>div,#deck.compact>#backup,#deck:not(.compact) #miniPlay{display:none!important}
    #deck header{display:flex;align-items:stretch;gap:4px;position:relative;padding:3px}
    #deck #miniPlay{background:#ffcf60;color:#1a0c19;width:2.6em;flex:none}
    #deck #fold{display:flex;align-items:center;gap:.65em;text-align:left;background:transparent;min-width:0;flex:1}
    #fold span{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:1}
    #fold small{font:bold .88em monospace;letter-spacing:.13em;color:#73ffdf;display:block}
    #fold em{font-style:normal;color:#ffcf60}
    #fold b{display:flex;align-items:center;height:1.8em;gap:2px}
    #fold i{width:3px;background:#7cffe4;height:90%;transform:scaleY(.22)}
    #fold i:nth-child(2){animation-delay:-.4s!important;height:65%}
    #fold i:nth-child(3){animation-delay:-.25s!important}
    #fold i:nth-child(4){animation-delay:-.12s!important;height:70%}
    @media(prefers-reduced-motion:no-preference){#deck.playing i{animation:soundBars .51s alternate infinite ease-in-out}}
    @keyframes soundBars{to{transform:scaleY(1)}}
    #deck header:after{position:absolute;bottom:0;left:0;right:0;height:2px;background:#64ffdf;content:'';transform-origin:left;transform:scaleX(var(--played,0))}
    #deck header button:focus-visible{outline:2px solid #ffcf60}
    </style>
    <div><button id="rehearsal">▶ M</button><select aria-label="Song">
      <option value="rent">Rent’s Due · Grunge</option>
      <option value="backline">Backline</option><option value="chainsaw">Chainsaw · Thrash</option><option value="noise">Nobody Owns the Noise · All In</option><option value="seven">The Seventh Hand · Prog</option><option value="pines">Where the Pines Fall Silent · Black</option><option value="marrow">Marrow Engine · Death</option><option value="rust">Industrial Accident · Thrash</option><option value="punk">No Cover Charge · Punk</option><option value="glam">Glass Crown · Glam</option>
    </select></div>
    <div><time>00:00 / 01:20</time><input id="seek" aria-label="Track position" type="range" min="0" max="80" step=".01" value="0"></div>
    <div><output></output><a target="_blank" rel="noopener">MP3</a><input aria-label="Volume" id="volume" type="range" min="0" max="1" step=".01" value=".85"></div>`;
  document.body.append(panel);
  const button=panel.querySelector('button')!;
  const select=panel.querySelector('select')!;
  const seek=panel.querySelector<HTMLInputElement>('#seek')!;
  const volume=panel.querySelector<HTMLInputElement>('#volume')!;
  const status=panel.querySelector('output')!;
  const time=panel.querySelector('time')!;
  const link=panel.querySelector('a')!;
  const audio=new Audio();
  const fusion=installFusion(panel,audio,ctx);
  const picker=document.createElement('select');
  picker.id='arrangement';
  picker.setAttribute('aria-label','Guest arrangement');
  function options(choice:string){
    picker.replaceChildren();
    if(select.value==='noise')picker.add(new Option('The Capital · Live','host'));else if(select.value==='seven')picker.add(new Option('Meridian · Live','host'));else if(select.value==='pines')picker.add(new Option('Frostmere · Live','host'));else if(select.value==='marrow')picker.add(new Option('Ossuary · Live','host'));else if(select.value==='rust')picker.add(new Option('Rust · Live','host'));else if(select.value==='punk')picker.add(new Option('Punk District · Live','host'));else if(select.value==='glam')picker.add(new Option('Glam City · Live','host'));
    else if(select.value==='backline'){
      picker.add(new Option('Jax · Punk','jax'));
      picker.add(new Option('Rook · Death','rook'));
      for(const d of ['jax','rook'])for(const g of ['sable','iris'])
        picker.add(new Option((d+' + '+g).toUpperCase(),d+'-'+g));
    }else{
    picker.add(new Option('Punk + Doom layers','band'));
  for(const [id,style,name] of guests)picker.add(new Option(id==='host'?'Original recording':style+' · '+name,id));
    }
    picker.add(new Option('Sonoris Live','live'));
    picker.value=choice;
  }
  const live=new Live(ctx);
  const preference='polly.combat.stereo';
  let stereo=!!(document as Document&{wasDiscarded?:boolean}).wasDiscarded||new URLSearchParams(location.search).get('lite')==='1';
  try{stereo ||= localStorage.getItem(preference)==='1';}catch{}
  let slow=false;
  let waiting=false,paintAt=0;
  let loader:AbortController|undefined;
  let usingParts=false,requested=pairs[0];
  const songTime=()=>usingParts?live.time:audio.currentTime;
  const heard=()=>calibrated(songTime()*1000,usingParts?1:audio.playbackRate,map?.durationMs??80000);
  const quiet=()=>usingParts?!live.running||!live.unlocked:audio.paused||audio.seeking||audio.readyState<2;
  const tag=document.createElement("span");tag.textContent="AUDIO ONLY";
  // A clean reload/navigation sends pagehide. An interrupted Live fight
  // leaves a tab-local hint to retry the next launch in stereo, once.
  const activeMix='polly.live.inflight';
  function markLive(on:boolean){
    try{if(on)sessionStorage.setItem(activeMix,'1');else sessionStorage.removeItem(activeMix);}catch{}
  }
  const cleanExit=()=>markLive(false);
  try{stereo ||= sessionStorage.getItem(activeMix)==='1';}catch{}
  cleanExit();
  window.addEventListener('pagehide',cleanExit);
  let prepared=false;
  const trade=document.createElement('button');
  trade.textContent='⚡';trade.title='Trade solos';
  trade.onclick=()=>{live.cue('trade');trade.blur();};
  trade.hidden=true;
  options('band');
  const row=document.createElement('div');
  row.append(tag,picker,trade);
  panel.append(row);
  const strip=document.createElement('header');
  strip.innerHTML='<button id="miniPlay" aria-label="Toggle music (M)">▶</button><button id="fold" title="Sonoris controls (P)"><b aria-hidden="true"><i></i><i></i><i></i><i></i></b><span><small>SONORIS</small><strong></strong></span><em></em></button>';
  strip.insertAdjacentHTML('beforeend','<button id="pausePit" title="Pause & settings (F1)" aria-label="Pause and settings">⚙</button>');
  panel.prepend(strip);
  const mini=strip.querySelector('button')!,fold=strip.querySelector<HTMLButtonElement>('#fold')!;
  const track=strip.querySelector('strong')!;
  function expand(open:boolean){
    panel.classList.toggle('compact',!open);
    fold.setAttribute('aria-expanded',String(open));
    fold.querySelector('em')!.textContent=open?'▲':'▼';
  }
  expand(false);
  mini.onclick=()=>button.click();
  fold.onclick=()=>expand(panel.classList.contains('compact'));
  function outside(e:PointerEvent){if(!panel.contains(e.target as Node)&&!panel.classList.contains('compact'))expand(false);}
  document.addEventListener('pointerdown',outside);
  audio.loop=true;
  audio.volume=Number(volume.value)*access.music/100;
  audio.preload='auto';
  let map:PatternMap|undefined;
  let wanted=false, disposed=false, revision=0;
  let feedback='', expires=0, streak=0;
  let lastAttack:Actor['attack']=null;
  const blocked=()=>inputMode.paused||waiting||document.hidden||isGameplayInputBlocked();
  function report(message:string){
    if(status.textContent!==message) status.textContent=message;
  }
  function sync(){
    if(disposed)return;
    if(!wanted||blocked()){audio.pause();if(usingParts)live.pause();return;}
    if(button.disabled)return;
    if(usingParts){
      live.unlock();
      if(!live.running)live.play(requested);
      return;
    }
    const rev=revision;
    report('Starting…');
    void audio.play().catch((err:DOMException)=>{
      if(rev!==revision||disposed||err.name==='AbortError') return;
      wanted=false;
      report(err.name==='NotAllowedError'?'Tap ▶ to allow audio':'Audio failed · try MP3');
    });
  }
  function release(){audio.onloadedmetadata=null;audio.replaceChildren();audio.load();}
  function performanceMix(song:Song,pair:Pair=requested){
    select.value=song;requested=pair;options(song==='backline'?'jax':'host');
    picker.disabled=true;void load(0,!stereo&&!slow);
    if(stereo||slow){tag.textContent=slow?'80% STEREO':'STEREO';picker.disabled=slow||select.disabled;}
  }
  async function load(offset=0,interactive=false){
    interactive=interactive&&!slow;if(slow){picker.value="host";picker.disabled=true;}
    markLive(interactive);
    prepared=true;
    if(usingParts)live.pause();
    trade.hidden=true;
    const rev=++revision;
    loader?.abort();
    const {signal}=loader=new AbortController();
    if(!interactive)live.release();
    fusion.clear();
    usingParts=false;tag.textContent=interactive?'LOADING':'AUDIO ONLY';
    const id=select.value;
    const mode=interactive||slow?'host':picker.value;
    const partsReady=interactive?Promise.resolve().then(async()=>{
      // Let the stage upload first. A quick trip straight back to the map
      // should never allocate a full set of live stems. Stereo keeps time.
      if(select.disabled){
        await new Promise<void>(resolve=>{
          let timer:number;
          const end=()=>{clearTimeout(timer);signal.removeEventListener('abort',end);resolve();};
          const check=()=>{
            if(signal.aborted||disposed)return end();
            if(!waiting&&wanted&&!blocked())return end();
            timer=window.setTimeout(check,100);
          };
          signal.addEventListener('abort',end,{once:true});
          timer=window.setTimeout(check,400);
        });
      }
      if(signal.aborted)return false;
      await live.ready(id as Song,requested);return true;
    }).catch(()=>false):undefined;
    const file=recording(id,mode);
    panel.querySelector<HTMLElement>('#fusion')!.style.display=mode==='band'?'flex':'none';
    fusion.tick(false,false);
    if(mode==='band')void fusion.load(id);
    map=undefined;
    streak=expires=0;
    audio.pause();
    button.disabled=true;
    report('Loading…');
    release();
    link.href=asset('assets/music/'+file+'.mp3');
    const sources:HTMLSourceElement[]=[];
    for(const ext of file===id&&id!=='rust'&&id!=='marrow'&&id!=='pines'&&id!=='seven'&&id!=='noise'?['ogg','mp3']:['mp3']){
      const source=document.createElement('source');
      source.type=ext==='ogg'?'audio/ogg; codecs="vorbis"':'audio/mpeg';
      if(!audio.canPlayType(source.type)) continue;
      // Let the browser stream its preferred codec and try the alternate
      // only on failure. Standalone builds already supply blob URLs.
      source.src=asset('assets/music/'+file+'.'+ext);
      sources.push(source);
    }
    if(rev!==revision||disposed)return;
    button.disabled=false;
    if(!sources.length){
      live.release();cleanExit();
      wanted=false;
      report('Missing audio · retry');
      return;
    }
    sources[sources.length-1].onerror=()=>{if(revision===rev){wanted=false;report('Decode failed · try MP3');}};
    audio.replaceChildren(...sources);
    audio.load();
    audio.defaultPlaybackRate=slow?.8:1;
    audio.preservesPitch=true;
    audio.playbackRate=audio.defaultPlaybackRate;
    audio.onloadedmetadata=()=>{if(rev===revision&&offset>0)audio.currentTime=offset;};
    report('M or tap ▶');
    fetch(asset('data/pattern-maps/'+id+'.json'),{signal}).then(res=>res.text()).then(json=>{
      if(rev!==revision||disposed) return;
      const parsed=parsePatternMapJson(json);
      if(parsed.trackId!==(id==='chainsaw'?'host-003-chainsaw-diplomacy':id)) throw Error();
      map=parsed;
    }).catch(()=>{if(rev===revision)report('Map missing · audio only');});
    sync();
    if(interactive){
      try{
        if(!await partsReady)throw Error('Missing live parts');
        if(rev!==revision||disposed)return;
        if(!live.unlocked&&wanted&&!blocked())throw Error('Web Audio blocked');
        const position=audio.currentTime;
        audio.pause();release();
        usingParts=true;live.volume(audio.volume);live.seek(position);
        picker.replaceChildren();
        for(const pair of pairs)picker.add(new Option(nameOf(pair),pair.kit+'-'+pair.guitar));
        picker.value=requested.kit+'-'+requested.guitar;
        picker.disabled=false;trade.hidden=false;tag.textContent='LIVE MIX';
        if(!select.disabled){
          picker.add(new Option('Original stereo','original'));
          if(id==='rent'||id==='chainsaw')picker.add(new Option('Punk + Doom layers','band'));
        }
        sync();
      }catch{
        if(rev!==revision||disposed)return;
        live.release();cleanExit();usingParts=false;tag.textContent='STEREO';
        picker.replaceChildren(new Option('Original mix','host'),new Option('Retry live','live'));picker.disabled=false;
        sync();
      }
    }
  }
  audio.onwaiting=()=>{if(wanted)report('Buffering…');};
  audio.onpause=()=>{if(!wanted&&!audio.error)report('Paused · M');};
  function toggle(){
    if(blocked()||button.disabled)return;
    if(!prepared){wanted=true;live.unlock();performanceMix('rent');return;}
    if(!usingParts&&(!audio.childElementCount||audio.networkState===3||audio.error)){wanted=true;load();}
    else {wanted=!wanted;sync();}
    button.blur();
  }
  button.onclick=toggle;
  picker.onchange=()=>{
    if(usingParts&&picker.selectedIndex>=pairs.length){
      const choice=picker.value;
      if(choice==='original')options(select.value==='backline'?'jax':'host');
      else options('band');
      void load(live.time);
    }else if(usingParts){
      const pair=pairs[picker.selectedIndex],rev=revision;
      void live.changePair(pair).then(ok=>{if(ok&&rev===revision)requested=pair;}).catch(()=>{if(rev===revision){picker.value=requested.kit+"-"+requested.guitar;report("Mix unavailable");}});
    }else if(picker.value==='live'){
      options('host');picker.disabled=true;void load(audio.currentTime,true);
    }else void load(audio.currentTime);
    picker.blur();
  };
  select.onchange=()=>{performanceMix(select.value as Song);select.blur();};
  let ducked=false;
  function mix(){audio.volume=Number(volume.value)*access.music/100*(ducked?.22:1);if(usingParts)live.volume(audio.volume);}
  volume.oninput=mix;
  window.addEventListener('polly-mix',mix);
  window.addEventListener('polly-pause',visibility);
  seek.oninput=()=>{
    if(usingParts)live.seek(Number(seek.value));
    else if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value);
    streak=expires=0;
  };
  function key(e:KeyboardEvent){
    if(!document.body.classList.contains('opening')&&e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)toggle();
  }
  window.addEventListener('keydown',key);
  document.addEventListener('visibilitychange',visibility);
  let wasBlocked=blocked();
  function visibility(){
    wasBlocked=blocked();
    if(!document.body.classList.contains('opening'))sync();
  }
  window.addEventListener('resize',visibility);
  window.addEventListener('pageshow',visibility);
  return {
    live,performanceMix,
    practice(on:boolean){slow=on;},
    source:()=>usingParts?(live.studio?'STUDIO':'STEMS'):slow?'80% STEREO':'STEREO',
    rate:()=>usingParts?1:audio.playbackRate,
    stereo:()=>stereo,
    toggleStereo(){stereo=!stereo;try{localStorage.setItem(preference,stereo?'1':'0');}catch{}},
    loading(on:boolean){if(waiting!==on){waiting=on;visibility();}},
    fold(){if(panel.classList.contains('compact'))return false;expand(false);fold.focus({preventScroll:true});return true;},
    togglePanel(){fold.click();},
    rivalry(kit:string,guitar:string){
      if(usingParts&&live.auto&&live.running&&requested.kit===kit&&requested.guitar===guitar)live.perform(cueFor(live.skills,{kit,guitar})==='duet'?'anticipate':'answer');
    },
    answer(cue:'kit'|'guitar'|'duet'|'trade'){
      if(usingParts&&live.running&&live.auto)live.cue(cue);
    },
    accent(cue:'lead'|'duet'|'kit'){
      if(usingParts&&live.running&&live.auto&&(!live.spotlight||cue!=='lead'))live.cue(cue);
    },
    clockMs(){return quiet()?undefined:heard();},
    city(on:boolean,pair:Pair=pairs[0],song:Song='glam'){
      if(usingParts)live.pause();
      usingParts=false;requested=pair;
      if(!on){revision++;cleanExit();}
      expand(false);
      if(on)live.unlock();
      select.disabled=picker.disabled=seek.disabled=on;
      if(on)performanceMix(song,pair);
      else {
        loader?.abort();live.release();fusion.clear();
        prepared=false;waiting=false;map=undefined;wanted=false;
        audio.pause();release();select.value='rent';
      }
    },
    lineup(d:string,g:string){
      performanceMix('backline',{kit:d,guitar:g});
    },
    choose(id:string){
      if(id==='band'){prepared=false;requested=pairs[0];return;}
      if(id==='rook'||id==='jax'){performanceMix('backline',{kit:id,guitar:'vix'});return;}
      select.value='rent';options(id);picker.disabled=false;void load();},
    settings:()=>({volume:Number(volume.value),music:wanted}),
    setVolume(value:number){volume.value=String(value);mix();},
    stop(){wanted=false;sync();},
    start(duo=true){
      wanted=true;live.unlock();
      if(!prepared){
        if(duo)performanceMix('rent');
        else {options('host');picker.disabled=false;void load();}
      }else sync();
    },
    duck(on:boolean){ducked=on;mix();},
    prompts(lightMs:number){
      if(!map||quiet())return '';
      const ms=heard();
      const cue=(events:{startMs:number}[],startup:number)=>{
        const aim=(ms+startup)%map!.durationMs;
        const delta=events.reduce((best,e)=>{
          const d=e.startMs-aim;
          return Math.min(best,d< -55?d+map!.durationMs:d);
        },Infinity);
        return delta<=60?'NOW':delta>995?'—':(delta/1000).toFixed(1);
      };
      return gameHints('J '+cue(map.layers.DRUMS.events,lightMs)+'   K '+cue(map.alignments,300));
    },
    performance(elapsed:number){
      return usingParts&&!quiet()?live.performance():{beat:this.beat(elapsed),hits:{},featured:[]};
    },
    beat(elapsed:number){
      if(!map||quiet())return elapsed/625;
      const pos=positionAt(map,heard()%map.durationMs);
      return pos.beatIndex+pos.beatPhase;
    },
    step(attack:Actor['attack'],guided=false){
      if(!attack?.hitVictimIds.size||attack===lastAttack)return;
      lastAttack=attack;
      if(!map||quiet())return;
      if(guided){
        if(attack.tapMs===undefined)return;
        feedback=pulseWindow(attack.tapMs).on?'IN TIME':'HIT';
      }else feedback=judgeImpact(map,heard(),attack.definition.id==='HEAVY');
      streak=feedback==='IN TIME'||feedback==='BAND LOCK'?streak+1:0;
      expires=performance.now()+650;
      if(usingParts&&live.auto&&streak>0&&streak%3===0&&!live.spotlight)live.cue('trade');
      return streak>0;
    },
    frame(jax=false,bass=false,world?:import("../sim/world.js").WorldState){
      if(usingParts)live.tick(world);
      const now=performance.now();
      if(now<paintAt)return;
      paintAt=now+(panel.classList.contains('compact')?100:50);
      if(picker.value==='band')fusion.tick(jax,bass);
      if(wasBlocked!==blocked()){wasBlocked=blocked();sync();}
      if(!usingParts&&!button.disabled&&audio.error){wanted=false;report('Audio failed · try MP3');}
      const label=wanted?'II M':'▶ M';
      if(button.textContent!==label)button.textContent=label;
      const compact=panel.classList.contains('compact');
      if(usingParts&&!compact){
        trade.disabled=!live.running;
        const left=live.left;
        const name=left>0?'→ '+left.toFixed(1)+'s':live.spotlight||chemistry(live.current).name.toUpperCase();
        if(tag.textContent!==name)tag.textContent=name;
      }
      const duration=usingParts?80:Number.isFinite(audio.duration)?audio.duration:80;
      const stamp=clock(songTime())+' / '+clock(duration);
      if(!compact){if(time.textContent!==stamp)time.textContent=stamp;seek.value=String(songTime());}
      const mode=usingParts?(live.studio?'LIVE':'STEMS'):slow?'80%':tag.textContent==='LOADING'?'LOADING':'STEREO';
      const title=fold.querySelector('small')!,caption='SONORIS · '+mode;
      if(title.textContent!==caption)title.textContent=caption;
      const name=select.selectedOptions[0]?.text.split(' · ')[0]||'Sonoris';
      if(track.textContent!==name){track.textContent=name;track.title=name;}
      if(mini.disabled!==button.disabled)mini.disabled=button.disabled;
      const glyph=wanted?'II':'▶';
      if(mini.textContent!==glyph)mini.textContent=glyph;
      panel.classList.toggle('playing',wanted&&!blocked()&&!button.disabled);
      strip.style.setProperty('--played',String(Math.min(1,songTime()/(duration||80))));

      if(compact||quiet())return;
      if(!map){report('Audio only');return;}
      const p=positionAt(map,heard()%map.durationMs);
      const cue=performance.now()<expires?feedback:p.sectionId;
      report(Math.round(p.tempoBpm*audio.playbackRate)+' · '+cue+' ×'+streak);

    },
    dispose(){
      cleanExit();window.removeEventListener("pagehide",cleanExit);
      document.removeEventListener('pointerdown',outside);
      live.dispose();fusion.dispose();disposed=true;
      window.removeEventListener('polly-pause',visibility);
      window.removeEventListener('polly-mix',mix);
      window.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('resize',visibility);window.removeEventListener('pageshow',visibility);
      loader?.abort();
      audio.pause();release();panel.remove();
    }
  };
}
