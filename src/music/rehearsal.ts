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
    #deck{position:fixed;top:1%;right:1%;width:min(43vw,380px);z-index:40;background:#130e18ed;color:#fff3db;font:bold clamp(10px,1.3vw,13px) monospace;border:1px solid #a54667;border-radius:8px;padding:5px 8px;box-shadow:0 3px 14px #0007}
    #deck div{display:flex;gap:6px;align-items:center;min-height:20px;justify-content:space-between}
    #deck button,#deck select{border:0;border-radius:4px;padding:5px;background:#352230;color:#fff3db;font:inherit;cursor:pointer}
    #deck select{flex:1;min-width:0}
    #deck #rehearsal{background:#ffd47a;color:#201016;min-width:5em}
    #deck input{min-width:0;flex:1;accent-color:#ff5992;cursor:pointer}
    #deck #volume{max-width:22%}
    #deck output{color:#ffcf7d}
    #deck time{white-space:nowrap}
    #fusion button{flex:1;white-space:nowrap;font-size:clamp(8px,1.08vw,12px);padding:4px 1px}
    #deck a{color:#ffadcd}
    </style>
    <div><button id="rehearsal">▶ M</button><select aria-label="Song">
      <option value="rent">Rent’s Due · Grunge</option>
      <option value="backline">Backline · Drum Swap</option><option value="chainsaw">Chainsaw V5 · Thrash</option>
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
    if(select.value==='glam')picker.add(new Option('Glam City · Live','host'));
    else if(select.value==='backline'){
      picker.add(new Option('Jax · Punk','jax'));
      picker.add(new Option('Rook · Death','rook'));
      for(const d of ['jax','rook'])for(const g of ['sable','iris'])
        picker.add(new Option((d+' + '+g).toUpperCase(),d+'-'+g));
    }else{
    picker.add(new Option('Punk + Doom layers','band'));
  for(const [id,style,name] of guests)picker.add(new Option(id==='host'?'Original recording':style+' · '+name,id));
    }
    picker.value=choice;
  }
  const live=new Live(ctx);
  let usingParts=false,requested=pairs[0];
  const songTime=()=>usingParts?live.time:audio.currentTime;
  const quiet=()=>usingParts?!live.running||!live.unlocked:audio.paused||audio.seeking||audio.readyState<2;
  const tag=document.createElement("span");tag.textContent="AUDIO ONLY";
  let drummer='jax';
  options('band');
  const row=document.createElement('div');
  row.append(tag,picker);
  panel.append(row);
  audio.loop=true;
  audio.volume=Number(volume.value);
  audio.preload='auto';
  let map:PatternMap|undefined;
  let wanted=false, disposed=false, revision=0;
  let feedback='', expires=0, streak=0;
  let lastAttack:Actor['attack']=null;
  const blocked=()=>document.hidden||isGameplayInputBlocked();
  function report(message:string){
    if(status.textContent!==message) status.textContent=message;
  }
  function sync(){
    if(disposed||button.disabled) return;
    if(!wanted||blocked()){audio.pause();if(usingParts)live.pause();return;}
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
  let urls:string[]=[];
  function release(){urls.forEach(url=>URL.revokeObjectURL(url));urls=[];}
  async function load(offset=0){
    const rev=++revision;
    usingParts=false;tag.textContent=select.value==='glam'?'LOADING':'AUDIO ONLY';
    const id=select.value;
    const mode=picker.value;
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
    for(const ext of file===id?['ogg','mp3']:['mp3']){
      const source=document.createElement('source');
      source.type=ext==='ogg'?'audio/ogg; codecs="vorbis"':'audio/mpeg';
      if(!audio.canPlayType(source.type)) continue;
      try{
        const res=await fetch(asset('assets/music/'+file+'.'+ext));
        if(!res.ok)continue;
        const blob=await res.blob();
        if(rev!==revision||disposed)return;
        source.src=URL.createObjectURL(blob);
        urls.push(source.src);
        sources.push(source);
      }catch{continue;}
    }
    if(rev!==revision||disposed)return;
    button.disabled=false;
    if(!sources.length){
      wanted=false;
      report('Missing audio · retry');
      return;
    }
    sources[sources.length-1].onerror=()=>{if(revision===rev){wanted=false;report('Decode failed · try MP3');}};
    audio.replaceChildren(...sources);
    audio.load();
    audio.onloadedmetadata=()=>{if(rev===revision&&offset>0)audio.currentTime=offset;};
    report('M or tap ▶');
    fetch(asset('data/pattern-maps/'+id+'.json')).then(res=>res.text()).then(json=>{
      if(rev!==revision||disposed) return;
      const parsed=parsePatternMapJson(json);
      if(parsed.trackId!==(id==='chainsaw'?'host-003-chainsaw-diplomacy':id)) throw Error();
      map=parsed;
    }).catch(()=>{if(rev===revision)report('Map missing · audio only');});
    sync();
    if(id==='glam'){
      try{
        await live.ready();
        if(rev!==revision||disposed)return;
        if(!live.unlocked&&wanted&&!blocked())throw Error('Web Audio blocked');
        const position=audio.currentTime;
        audio.pause();usingParts=true;live.volume(audio.volume);live.seek(position);
        picker.replaceChildren();
        for(const pair of pairs)picker.add(new Option(nameOf(pair),pair.kit+'-'+pair.guitar));
        picker.value=requested.kit+'-'+requested.guitar;
        picker.disabled=false;tag.textContent='LIVE MIX';
        sync();
      }catch{
        if(rev!==revision||disposed)return;
        live.pause();usingParts=false;tag.textContent='STEREO';
        picker.replaceChildren(new Option('Original mix','host'));picker.disabled=true;
        sync();
      }
    }
  }
  audio.onwaiting=()=>{if(wanted)report('Buffering…');};
  audio.onpause=()=>{if(!wanted&&!audio.error)report('Paused · M');};
  function toggle(){
    if(blocked()||button.disabled)return;
    if(!usingParts&&(!urls.length||audio.networkState===3||audio.error)){wanted=true;load();}
    else {wanted=!wanted;sync();}
    button.blur();
  }
  button.onclick=toggle;
  picker.onchange=()=>{
    if(usingParts){
      requested=pairs[picker.selectedIndex];live.queue(requested);
    }else void load(audio.currentTime);
    picker.blur();
  };
  select.onchange=()=>{options(select.value==='backline'?drummer:drummer==='rook'?'death':'band');load();select.blur();};
  let ducked=false;
  function mix(){audio.volume=Number(volume.value)*(ducked?.22:1);if(usingParts)live.volume(audio.volume);}
  volume.oninput=mix;
  seek.oninput=()=>{
    if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value);
    streak=expires=0;
  };
  function key(e:KeyboardEvent){
    if(!document.body.classList.contains('opening')&&e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)toggle();
  }
  window.addEventListener('keydown',key);
  document.addEventListener('visibilitychange',sync);
  let wasBlocked=blocked();
  load();
  return {
    live,
    clockMs(){return quiet()?undefined:songTime()*1000;},
    city(on:boolean,pair:Pair=pairs[0]){
      if(usingParts)live.pause();
      usingParts=false;requested=pair;
      if(!on)revision++;
      if(on)live.unlock();
      select.disabled=picker.disabled=seek.disabled=on;
      if(on){
        if(!select.querySelector('[value="glam"]'))select.add(new Option('Glass Crown · Glam','glam'));
        select.value='glam';options('host');void load();
      }else select.querySelector('[value="glam"]')?.remove();
    },
    lineup(d:string,g:string){
      drummer=g==='vix'?d:d+'-'+g;
      select.value='backline';options(drummer);void load();
    },
    choose(id:string){
      drummer=id==='rook'||id==='death'?'rook':'jax';
      select.value=id==='rook'||id==='jax'?'backline':'rent';
      options(id);void load();},
    settings:()=>({volume:Number(volume.value),music:wanted}),
    setVolume(value:number){volume.value=String(value);mix();},
    stop(){wanted=false;sync();},
    start(){wanted=true;live.unlock();sync();},
    duck(on:boolean){ducked=on;mix();},
    prompts(lightMs:number){
      if(!map||quiet())return '';
      const ms=songTime()*1000;
      const cue=(events:{startMs:number}[],startup:number)=>{
        const aim=(ms+startup)%map!.durationMs;
        const delta=events.reduce((best,e)=>{
          const d=e.startMs-aim;
          return Math.min(best,d< -55?d+map!.durationMs:d);
        },Infinity);
        return delta<=60?'NOW':delta>995?'—':(delta/1000).toFixed(1);
      };
      return 'J '+cue(map.layers.DRUMS.events,lightMs)+'   K '+cue(map.alignments,300);
    },
    beat(elapsed:number){
      if(!map||quiet())return elapsed/625;
      const pos=positionAt(map,songTime()*1000%map.durationMs);
      return pos.beatIndex+pos.beatPhase;
    },
    step(attack:Actor['attack']){
      if(!attack?.hitVictimIds.size||attack===lastAttack)return;
      lastAttack=attack;
      if(!map||quiet())return;
      feedback=judgeImpact(map,songTime()*1000,attack.definition.id==='HEAVY');
      streak=feedback==='IN TIME'||feedback==='BAND LOCK'?streak+1:0;
      expires=performance.now()+650;
      return streak>0;
    },
    frame(jax=false,bass=false){
      if(picker.value==='band')fusion.tick(jax,bass);
      if(wasBlocked!==blocked()){wasBlocked=blocked();sync();}
      if(!usingParts&&!button.disabled&&audio.error){wanted=false;report('Audio failed · try MP3');}
      const label=wanted?'Ⅱ M':'▶ M';
      if(button.textContent!==label)button.textContent=label;
      if(usingParts){
        const left=live.left;
        tag.textContent=left>0?nameOf(live.current)+' → '+left.toFixed(1)+'s':'LIVE MIX';
      }
      const duration=usingParts?80:Number.isFinite(audio.duration)?audio.duration:80;
      const stamp=clock(songTime())+' / '+clock(duration);
      if(time.textContent!==stamp)time.textContent=stamp;
      seek.value=String(songTime());
      if(quiet())return;
      if(!map){report('Audio only');return;}
      const p=positionAt(map,songTime()*1000%map.durationMs);
      const cue=performance.now()<expires?feedback:p.sectionId;
      report(p.tempoBpm+' · '+cue+' ×'+streak);
      panel.style.borderColor=p.beatPhase<.22?'#ffd47a':'#a54667';
    },
    dispose(){
      live.dispose();fusion.dispose();disposed=true;
      window.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',sync);
      audio.pause();audio.replaceChildren();audio.load();release();panel.remove();
    }
  };
}
