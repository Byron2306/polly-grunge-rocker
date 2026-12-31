import {award,gigs as sides} from '../sim/bSides.js';
import {remember} from '../sim/tapes.js';
import {lineUp,study} from '../sim/mastery.js';
import {gig,connect,type Learning} from '../sim/learning.js';
import {buyPatch,stampCapital,stampSeven,stampPines,stampMarrow,stampRust,stamp} from '../sim/road.js';
import {equip,recruit,chapters,profile,parseSave,checkpoint,type Save,type Settings} from '../sim/profile.js';
import type {Guest} from '../sim/visitors.js';
import type {WorldState} from '../sim/world.js';
import {asset} from '../platform/asset.js';
const key='polly.rat-hole.profile.v1';
export function installSaves(title:HTMLElement,w:WorldState,settings:()=>Settings,play:(save:Save)=>void,changed?:(l:Learning)=>void){
  let current:Save|undefined,candidate:Save|undefined;
  let message='',memory=false,invalid=false,previous=-1;
  try{
    const raw=localStorage.getItem(key);
    if(raw)try{current=parseSave(raw);}catch{invalid=true;message='Unreadable save protected. Import a valid backup.';}
  }catch{memory=true;}
  const panel=document.createElement('section');
  panel.id='case';panel.hidden=true;
  panel.innerHTML=`<h2>TOUR BOOK</h2><h3></h3><div id="faces"></div><p id="lessons"></p>
    <p id="notice" role="status"></p>
    <div class="actions"><button id="export">EXPORT JSON</button><button id="import">IMPORT JSON</button>
    <input type="file" accept=".json,application/json" hidden>
    <button id="confirm" hidden>USE BACKUP</button><button id="closeCase">BACK</button></div>`;
  title.querySelector('#poster')!.append(panel);
  const find=(id:string)=>panel.querySelector<HTMLButtonElement>('#'+id)!;
  const resumeButton=title.querySelector<HTMLButtonElement>('#continue')!;
  const info=document.createElement('button');info.id='backup';info.title='Download last story checkpoint';
  document.querySelector('#deck')!.append(info);
  const green=document.createElement('button');
  green.id='lineup';green.textContent='B · BACKSTAGE';green.hidden=true;
  green.onclick=()=>w.punk?title.querySelector<HTMLButtonElement>('#worldTour')!.click():title.querySelector<HTMLButtonElement>('#backstage')!.click();
  document.querySelector('#deck')!.append(green);
  function navigation(){
    green.hidden=current?.node!==7&&!w.punk;
    green.textContent=w.punk?"B · TOUR MAP":"B · BACKSTAGE";
  }
  function refresh(){
    title.querySelector<HTMLButtonElement>('#city')!.textContent=current?.node!==7?'GLAM CITY • PRACTICE':['GLAM CITY ▶','GLAM CITY 2/3','GLAM CITY 3/3','GLAM CITY ✓'][current.glam];
    navigation();
    resumeButton.hidden=!current;
    title.querySelector<HTMLButtonElement>('#backstage')!.hidden=current?.node!==7;
    resumeButton.textContent=current?.node===7?'REPLAY FINALE ▶':'CONTINUE ▶';
    panel.querySelector('h3')!.textContent=current?chapters[current.node]:'New tour';
    panel.querySelector('#lessons')!.textContent=current?
      'Riff '+(current.lessons.riff?'✓':'—')+'   /   Response '+(current.lessons.reply?'✓':'—')+'   ·   Continue starts the wave at full HP.':'Clear a story fight to save your lineup.';
    panel.querySelector('#notice')!.textContent=(memory?'Session only. Export before closing. ':'')+(message||'Export before changing game files or browsers.');
    const faces=panel.querySelector('#faces')!;
    faces.replaceChildren();
    ['Polly','Jax','Dex','Vix','Finn'].forEach((name,i)=>{
      if(i===1&&current?.seats.drums==='blitz')name='Blitz';
      if(i===3&&current?.seats.rhythm==='lux')name='Lux';
      if(i===1&&current?.seats.drums==='rook')name='Rook';
      if(i===3&&current?.seats.rhythm==='sable')name='Sable';
      if(i===3&&current?.seats.rhythm==='iris')name='Iris';
      const card=document.createElement('div');
      const joined=i<(current?.roster.length??2);
      card.innerHTML='<div></div>'+name+'<small>'+['LEAD','DRUMS','BASS','RHYTHM','VOCALS'][i]+'</small>';
      const sprite=card.firstElementChild as HTMLElement;
      sprite.style.backgroundImage='url("'+asset('assets/motion/'+(i?'band':'polly')+'.png')+'")';
      sprite.style.backgroundSize='480% 400%';
      sprite.style.backgroundPosition='-1.1cqw '+(i?-(i-1)*11:0)+'cqw';
      if(name==='Blitz'||name==='Lux'){
        sprite.style.backgroundImage='url("'+asset('assets/motion/rivals14.png')+'")';
        sprite.style.backgroundSize='480% 200%';
        sprite.style.backgroundPosition='-1.1cqw '+(name==='Blitz'?0:-11)+'cqw';
      }
      if(name==='Rook'||name==='Sable'||name==='Iris'){
        const rook=name==='Rook';
        sprite.style.backgroundImage='url("'+asset('assets/motion/'+(rook?'rook':'visitors')+'.png')+'")';
        sprite.style.backgroundSize=rook?'360% 300%':'480% 200%';
        sprite.style.backgroundPosition='-1.1cqw '+(name==='Sable'?0:-11)+'cqw';
      }
      card.style.opacity=joined?'1':'.32';
      faces.append(card);
    });
    find('export').disabled=!current;
    find('confirm').hidden=!candidate;
    info.disabled=!current;
    info.textContent=current?(memory?'SESSION · EXPORT ↓':'SAVE ↓'):'NO SAVE';
  }
  let toast=0;
  function write(save:Save){
    current=save;changed?.(save.learning);
    try{localStorage.setItem(key,JSON.stringify(save));memory=false;}
    catch{memory=true;}
    refresh();
    if(!memory){
      info.textContent='SAVED · '+save.roster.length+'/10  ↓';
      clearTimeout(toast);
      toast=window.setTimeout(()=>{info.textContent='EXPORT SAVE ↓';},2300);
    }
  }
  let run:WorldState['club']|undefined,room=-1,combo=false,clash=false,done=false;
  function performance(){
    if(!current||current.node!==7||w.gig||w.club.encore||!w.jax.enabled||!w.club.bass||
      w.punk?.practice||w.glam?.practice||!w.club.inside)return;
    const index=w.punk?.room??w.glam?.room??w.club.round;
    if(w.club!==run||index!==room){
      run=w.club;room=index;combo=clash=done=false;
    }
    if(done||w.club.delay||w.passage?.crossed)return;
    const pair={kit:w.lineup.drums.id,guitar:w.lineup.rhythm};
    if(w.punk?.capital||w.punk?.prog||w.punk?.rust||w.punk?.death||w.punk?.winter){
      if(!current.roster.includes(pair.kit)||!current.roster.includes(pair.guitar))return;
    }else if(pair.kit!==current.seats.drums||pair.guitar!==current.seats.rhythm)return;
    const stage=w.club.stage;
    let data=current.learning;
    if(!combo&&stage.bonus>w.elapsedMs){combo=true;data=gig(data,pair,'combo');}
    if(!clash&&stage.duelUntil>w.elapsedMs){clash=true;data=gig(data,pair,'clash');}
    if(w.club.finished||w.passage||w.polly.hp<=0){
      if(w.polly.hp>0){
        for(const id of lineUp(w))if(current.roster.includes(id)){
          data=study(data,id,w.punk?.secret!==undefined?sides[w.punk.secret].genre:w.punk?.capital?'Grunge':w.punk?.prog?'Prog':w.punk?.winter?'Black':w.punk?.death?'Death':w.punk?.rust?'Thrash':w.punk?'Punk':w.glam?'Glam':'Grunge',5);
        }
      }
      if((w.punk?.prog&&w.punk.room===1||(w.punk?.death||w.punk?.winter)&&w.punk.room===2)&&w.polly.hp>0)data=connect(data,pair.kit,pair.guitar,'jam');
      done=true;data=gig(data,pair,w.polly.hp<=0?'loss':'win');
    }
    if(data!==current.learning)write({...current,learning:data});
  }
  function download(){
    if(!current)return;
    const a=document.createElement('a');
    a.download='Polly-Tour-'+current.node+'.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  info.onclick=()=>{download();info.blur();};
  find('export').onclick=download;
  const input=panel.querySelector('input')!;
  find('import').onclick=()=>input.click();
  let ticket=0;
  input.onchange=async()=>{
    const file=input.files?.[0];input.value='';if(!file)return;
    const id=++ticket;candidate=undefined;refresh();
    try{
      if(file.size>16384)throw Error();
      const data=parseSave(await file.text());
      if(ticket!==id)return;
      candidate=data;message='Replace current progress with '+chapters[data.node]+'? Choose Use Backup to confirm.';
    }catch{if(ticket!==id)return;message='Invalid or unsupported backup. Current progress unchanged.';}
    refresh();
  };
  find('confirm').onclick=()=>{
    if(!candidate)return;
    const save=candidate;candidate=undefined;invalid=false;message='Backup loaded. Choose Back, then Continue.';write(save);
  };
  function close(){ticket++;if(candidate)message='';candidate=undefined;panel.hidden=true;title.querySelector<HTMLButtonElement>('#book')!.focus();}
  find('closeCase').onclick=close;
  title.querySelector<HTMLButtonElement>('#book')!.onclick=()=>{panel.hidden=false;refresh();find('closeCase').focus();};
  resumeButton.onclick=()=>{if(current)play(current);};
  refresh();
  return {
    visible:()=>!panel.hidden,close,download,
    saved:()=>current,
    tour:()=>current??profile(0,settings(),{riff:false,reply:false}),
    protected:()=>invalid,
    session:()=>memory,
    saveVoice(voices:boolean){
      if(current&&!invalid&&current.settings.voices!==voices)write({...current,settings:{...current.settings,voices}});
    },
    choose(i:number,pick:number){
      if(invalid)return;
      const s=current??profile(0,settings(),{riff:false,reply:false});
      const next=remember(s,i,pick);
      if(next!==s)write(next);
    },
    updateLearning(learning:Learning){
      if(invalid)return;
      const s=current??profile(0,settings(),{riff:false,reply:false});
      write(parseSave(JSON.stringify({...s,learning})));
    },
    updateBench(workshop:Save['workshop']){
      if(invalid)return;
      const tour=current??profile(0,settings(),{riff:false,reply:false});
      write(parseSave(JSON.stringify({...tour,workshop})));
    },
    seatPair(kit:string,guitar:string){
      if(invalid||!current||current.node!==7||!current.roster.includes(kit)||!current.roster.includes(guitar))return false;
      write(equip(equip(current,kit),guitar));
      return true;
    },
    equip(id:string){if(current)write(equip(current,id));},
    recruit(id:Guest){if(current)write(recruit(current,id));},
    navigation,
    patch(){if(current)write(buyPatch(current));},
    record(stage:string){
      performance();
      if(w.punk){
        if(current&&!w.punk.practice&&w.polly.hp>0&&(w.club.finished||w.passage)){
          const n=w.punk.room+Number(w.club.finished||!w.passage?.crossed);
          const next=w.punk.secret!==undefined?award(current,w.punk.secret):w.punk.capital?stampCapital(current,n,w.punk.capital.choice):w.punk.prog?stampSeven(current,n):w.punk.winter?stampPines(current,n,w.punk.winter.choice):w.punk.death?stampMarrow(current,n):w.punk.rust?stampRust(current,n):stamp(current,n,w.punk.side);
          if(next!==current)write(next);
        }
        return;
      }
      if(w.glam){
        const glam=w.club.finished?3:w.glam.room;
        if(current?.node===7&&glam>current.glam)write({...current,glam});
        return;
      }
      if(w.gig)return;
      const n=checkpoint(w,stage);
      if(n<0||n===previous||w.polly.hp<=0)return;
      previous=n;
      if(invalid||n<(current?.node??0))return;
      const s=w.club.stage;
      const next=profile(n,settings(),{riff:s.riff||!!current?.lessons.riff,reply:s.reply||!!current?.lessons.reply});
      if(current){next.tapes=current.tapes;next.workshop=current.workshop;next.learning=current.learning;}
      if(current?.node===7){next.road=current.road;next.glam=current.glam;next.roster=current.roster;next.seats=current.seats;}
      write(next);
    },
    memorySave(){return memory&&w.jax.enabled&&!w.club.encore?current:undefined;},
    dispose(){clearTimeout(toast);green.remove();info.remove();}
  };
}
