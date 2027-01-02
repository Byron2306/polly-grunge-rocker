import {titleTrack} from '../music/title.js';
import {openingNight} from './opening.js';
import {guideHints} from '../platform/access.js';
import {installPocket} from '../platform/pocket.js';
import {modes,paceName,type Pace} from '../sim/coach.js';
import {cinema} from './cinema.js';
import {gigs as sides,booked} from '../sim/bSides.js';
import {StageAudio,readBanner} from '../music/voices.js';
import {installStory} from './story.js';
import {routeState} from '../sim/road.js';
import {poster} from './poster.js';
import {installTour} from './tour.js';
import {beginPunk} from '../sim/punk.js';
import {installStudio} from '../music/studio.js';
import {Live,type Pair} from '../music/live.js';
import {installGarage} from './garage.js';
import {installBackstage} from './backstage.js';
import {beginGig,gigs} from '../sim/visitors.js';
import {createWorld} from '../sim/world.js';
import {createRatHoleEncounter} from '../sim/encounters.js';
import {createPickup} from '../sim/pickups.js';
import {installSaves} from './saves.js';
import {beginGlam} from '../sim/glam.js';
import {resume,profile} from '../sim/profile.js';
import type {EncounterState} from '../sim/encounters.js';
import {loadout,practiceDrummer} from '../sim/roster.js';
import {soundcheck} from '../music/soundcheck.js';
import {enterClub,encore} from '../sim/club.js';
import {mountShowStyle} from './showStyle.js';
import { asset } from '../platform/asset.js';
import { isGameplayInputBlocked } from '../platform/mobileShell.js';
import type {WorldState} from '../sim/world.js';
import type {installRehearsal} from '../music/rehearsal.js';
import {AttackTokenPool} from '../sim/tokens.js';

const lines={
 sable:'Sable / Hold that line. I’ll bring the noise.',
 iris:'Iris / Seven, seven, two. Hear it, Polly?',
 vix:"Vix / I’ll hold the lane. You hit him twice!",
 finn:"Finn / When I call, you bring the hammer!",
 blitz:'Blitz / Keep up, Polly. Two quick, then two big!',
 lux:'Lux / Pink for the flash. Gold for the smash!',
 rook:"Rook / Two kicks, Polly! Make ’em count!",
 intro:"Polly   /   You ready, Jax? Let's wake the neighbors!",
 count:"Jax   /   Count me in, Polly!",
 check:"Polly   /   That's my kind of sound check.",
 crowd:"Polly   /   Okay, who ordered the whole band?",
 cover:"Jax   /   I've got the second one!",
 hit:"Jax   /   Hit ’em!",
 win:"Polly   /   We still getting paid for this?",
 retry:"Jax   /   Come on, girl. One more round!"
};
type Line=keyof typeof lines;
export function installShow(w:WorldState,deck:ReturnType<typeof installRehearsal>,encounter:EncounterState,ctx?:AudioContext){
  let active=false,duo=true,voices=true,startedMusic=true,ended=false;
  let uses=0,stage='OPENING';
  const style=mountShowStyle();
  const title=document.createElement('section');
  title.id='title';
  title.setAttribute('aria-label','Polly Grunge Rocker');
  title.innerHTML=poster()+`
  <div id="guide" hidden>
    <h2>FIRST BLOOD</h2>
    <button id="tryBlood">▶ PRACTISE WITH JAX  /  NO SAVE</button>
    <p><b>1 • LINE UP</b> Move up or down until your boots line up with theirs. Walk in close. Tap J (Light). Attack as soon as you’re in reach. The beat is optional.</p>
    <p><b>2 • FOLLOW UP</b> Tap J again, then K (Heavy). Gold accepts your next tap. When QUEUED appears, wait. Two light hits set up a heavy finisher.</p>
    <p><b>3 • GET CLEAR</b> Step out of red or press Space when DODGE appears. J or K counters a successful dodge.</p>
    <p><b>GUIDED</b> follows one slower pulse. Press in the green zone for bonus protection on contact. <b>PRACTICE 80%</b> slows stereo music and keeps assistance. <b>CLASSIC</b> restores strict impact timing and full enemy speed.</p>
    <p>WASD / arrows / pad to move. Shift to run. L to grab or drop. P opens Sonoris, M toggles music.</p>
    <button id="back">BACK</button>
  </div></div>`;
  document.body.append(title);
  if(document.body.classList.contains("touch-capable"))installPocket(title);
  title.querySelector<HTMLElement>('#poster')!.style.backgroundImage='url("'+asset('assets/title.png')+'")';
  const btn=(id:string)=>title.querySelector<HTMLButtonElement>('#'+id)!;
  const extras=btn('tour');
  let pace:Pace='guided';
  try{const saved=localStorage.getItem('polly.pace') as Pace;if(modes.includes(saved))pace=saved;}catch{}
  const modeLabel=()=>{
    deck.practice(pace==='practice');
    btn('pace').textContent='PACE • '+paceName[pace];
    btn('mixMode').disabled=pace==='practice';
    btn('mixMode').textContent=pace==='practice'?'80% • STEREO':deck.stereo()?'COMBAT • STEREO':'COMBAT • LIVE';
  };
  btn('pace').onclick=()=>{
    pace=modes[(modes.indexOf(pace)+1)%modes.length];modeLabel();
    try{localStorage.setItem('polly.pace',pace);}catch{}
  };
  btn('mixMode').onclick=()=>{deck.toggleStereo();modeLabel();};
  modeLabel();
  function more(open:boolean){
    extras.hidden=!open;
    btn('more23').setAttribute('aria-expanded',String(open));
    btn('menu').inert=btn('pace').inert=btn('help').inert=open;
    if(open)btn('closeMore').focus();
    else btn('more23').focus();
  }
  btn('more23').onclick=()=>more(true);
  btn('closeMore').onclick=()=>more(false);
  const caption=document.createElement('div');caption.id='caption';caption.hidden=true;
  document.body.append(caption);
  const audio=new StageAudio(ctx,on=>deck.duck(on),caption);
  const voiceButton=document.createElement('button');
  voiceButton.textContent='VOX ON'; voiceButton.title='Toggle dialogue';
  document.querySelector('#deck a')?.before(voiceButton);
  const drill=document.createElement('section');
  drill.id='drill';drill.hidden=true;
  drill.innerHTML=`<button id="stopBlood">× END PRACTICE</button>
    <div id="scoreBlood" hidden><small>FIRST BLOOD / REHEARSAL</small>
      <strong></strong><output></output><p></p>
      <button id="againBlood">PLAY AGAIN</button><button id="leaveBlood">TITLE</button>
    </div>`;
  document.body.append(drill);
  const score=drill.querySelector<HTMLElement>('#scoreBlood')!;
  let rehearsal=false,bonuses=0;
  const guide=title.querySelector<HTMLElement>('#guide')!;
  function stop(){audio.reset();}
  function speak(id:Line){
    const list=readBanner(lines[id]);
    if(id==='intro')list.push(['jax',lines.count.split('/')[1].trim()]);
    audio.play(list,voices,true);
  }
  function toggle(){
    voices=!voices;
    if(!voices)audio.stop();
    if(!rehearsal)saves.saveVoice(voices);
    voiceButton.textContent=voices?'VOX ON':'VOX OFF';
    btn('talk').textContent=voices?'VOICES ON':'VOICES OFF';
  }
  btn('talk').onclick=voiceButton.onclick=toggle;
  function primary(){
    const save=saves.saved();
    btn('start').querySelector('span')!.textContent=!duo?'PLAY SOLO':!save?'PLAY RAT HOLE':routeState(save).destination==='replay'?'TOUR REPLAY':'CONTINUE TOUR';
  }
  btn('mode').onclick=()=>{
    duo=!duo;btn('mode').textContent=duo?'◆ STORY  /  POLLY + JAX':'◇ SOLO  /  POLLY';primary();more(false);
  };
  btn('music').onclick=()=>{
    startedMusic=!startedMusic;btn('music').textContent=startedMusic?'MUSIC ON':'MUSIC OFF';
  };
  const guideLines=Array.from(guide.querySelectorAll('p')).map(p=>[p,p.innerHTML] as const);
  btn('help').onclick=()=>{
    for(const [p,html] of guideLines)p.innerHTML=guideHints(html);
    guide.hidden=false;btn('back').focus({preventScroll:true});guide.scrollTop=0;};
  btn('back').onclick=()=>{guide.hidden=true;btn('start').focus();};
  function applyLearning(data:ReturnType<typeof profile>['learning']){
    w.musicSkills=deck.live.skills=data;
  }
  function start(announce=true){
    if(active||!guide.hidden||isGameplayInputBlocked())return;
    if(!extras.hidden)more(false);
    applyLearning(saves.tour().learning);deck.live.useLessons(true);
    active=true;w.jax.enabled=duo;
    if(duo)w.workshop=saves.tour().workshop;
    if(duo)w.tokens=new AttackTokenPool(1);
    title.style.display='none';document.body.classList.remove('opening');
    const canvas=document.querySelector('canvas');
    if(canvas){canvas.tabIndex=-1;canvas.focus({preventScroll:true});}
    if(startedMusic)deck.start(duo);
    if(duo&&announce&&!preview)speak(w.lineup.drums.voice);
  }
  const saves=installSaves(title,w,()=>({...deck.settings(),music:active?deck.settings().music:startedMusic,voices}),save=>{
    duo=true;startedMusic=save.settings.music;
    if(voices!==save.settings.voices)toggle();
    deck.setVolume(save.settings.volume);
    w.lineup=loadout([save.seats.drums],save.seats.rhythm);
    if(save.node===7)deck.lineup(save.seats.drums,save.seats.rhythm);
    start();
    if(active)resume(w,encounter,save);
  },learning=>{applyLearning(learning);primary();});
  if(saves.saved()?.settings.voices===false)toggle();
  const film=cinema(deck,audio,()=>voices);
  const story=installStory(saves,audio,()=>voices,toggle);
  primary();
  applyLearning(saves.tour().learning);
  function fresh(){
    stop();ended=false;stage='OPENING';uses=0;active=false;
    Object.assign(w,createWorld(),{passage:undefined,punk:undefined,glam:undefined,gig:undefined,songMs:undefined,flash:undefined});
    Object.assign(encounter,createRatHoleEncounter());
    w.pickups=[createPickup('BOTTLE',230,340),createPickup('MIC_STAND',1320,320)];
    saves.navigation();deck.city(false);deck.stop();window.dispatchEvent(new Event('blur'));
  }
  const room=installBackstage(saves,id=>{
    const save=saves.saved()!;
    fresh();duo=true;startedMusic=save.settings.music;
    if(voices!==save.settings.voices)toggle();
    deck.setVolume(save.settings.volume);
    w.lineup=loadout([save.seats.drums],save.seats.rhythm);
    if(id){
      if(id==='blitz'||id==='lux')deck.performanceMix(id==='blitz'?'chainsaw':'glam',{kit:'blitz',guitar:'lux'});
      else deck.lineup(id==='rook'?'rook':'jax',id==='rook'?'vix':id);
      duo=false;start();beginGig(w,id);speak(id);
    }else{
      deck.lineup(w.lineup.drums.id,w.lineup.rhythm);start();resume(w,encounter,save);
    }
  },()=>{
    fresh();duo=true;btn('mode').textContent='◆ STORY  /  POLLY + JAX';
    btn('music').textContent=startedMusic?'MUSIC ON':'MUSIC OFF';
    primary();title.style.display='';document.body.classList.add('opening');deck.choose('band');
  });
  let preview:Pair|undefined;
  function city(retry?:number,choice?:Pair){
    if(retry===undefined)preview=choice;
    const old=saves.saved(),tour=old?.node===7?old:profile(7,{...deck.settings(),music:startedMusic,voices},{riff:true,reply:true});
    if(old&&old.node<7)tour.workshop=old.workshop;
    room.close();fresh();duo=true;
    if(retry===undefined)startedMusic=tour.settings.music;
    deck.setVolume(tour.settings.volume);
    w.lineup=loadout([tour.seats.drums],tour.seats.rhythm);
    if(preview)startedMusic=true;
    deck.city(true,preview??{kit:tour.seats.drums,guitar:tour.seats.rhythm});start(false);beginGlam(w,tour,retry??(tour.glam===3?0:tour.glam));
    w.glam!.practice=!!preview;
  }
  function district(song:'noise'|'seven'|'punk'|'rust'|'marrow'|'pines',side=false,choice?:Pair,retry?:number){
    const blackIce=song==='marrow'||song==='pines',rust=song==='rust';
    if(retry===undefined)preview=choice;
    const old=saves.saved();
    const tour=old?.node===7?old:profile(7,{...deck.settings(),music:startedMusic,voices},{riff:true,reply:true});
    const unlocked={noise:tour.road.seven===4,seven:tour.road.pines===4,pines:tour.road.marrow===4,marrow:tour.road.rust===5,rust:tour.road.punk===3,punk:tour.glam===3};
    const practice=!!preview||!unlocked[song];
    const rooms={noise:4,seven:4,pines:4,marrow:4,rust:5,punk:3};
    const vault=song==='noise'&&retry!==undefined&&retry>=2?w.punk?.capital?.choice:0;
    const reprise=retry===3&&song==='pines'?w.punk?.winter?.choice:0;
    const startRoom=retry??(side?1:practice?0:tour.road[song]%rooms[song]);
    room.close();fresh();duo=true;
    if(retry===undefined)startedMusic=!!preview||tour.settings.music;
    deck.setVolume(tour.settings.volume);
    const pair:Pair=preview??(song==='seven'?{kit:'rook',guitar:'iris'}:blackIce?{kit:'rook',guitar:'sable'}:rust?{kit:'blitz',guitar:'lux'}:{kit:tour.seats.drums,guitar:tour.seats.rhythm});
    w.lineup=loadout([pair.kit],pair.guitar);
    deck.city(true,pair,song);start(false);
    beginPunk(w,{...tour,seats:{...tour.seats,drums:pair.kit,rhythm:pair.guitar}},startRoom,practice,side,song);
    if(vault&&w.punk?.capital)w.punk.capital.choice=vault;
    if(reprise&&w.punk?.winter)w.punk.winter.choice=reprise;
    if(preview||blackIce||rust||song==='seven')w.owned=[...new Set([...w.owned,pair.kit,pair.guitar])];
    saves.navigation();
  }
  function hiddenGig(i:number){
    const s=saves.tour(),gig=sides[i];
    if(!gig||i&&!booked(s,i))return;
    const practice=!booked(s,i);
    const band=practice?profile(7,s.settings,{riff:true,reply:true}):s;
    const pair:Pair={kit:band.seats.drums,guitar:band.seats.rhythm};
    fresh();duo=true;preview=undefined;startedMusic=s.settings.music;
    w.lineup=loadout([pair.kit],pair.guitar);
    deck.setVolume(s.settings.volume);deck.city(true,pair,gig.song);start(false);
    beginPunk(w,band,i,practice,true);
    w.punk!.secret=i;w.punk!.amp=false;w.club.delay=7900;
    saves.navigation();
  }
  function home(){
    room.close();fresh();duo=true;preview=undefined;deck.choose('band');
    btn('mode').textContent='◆ STORY  /  POLLY + JAX';
    btn('music').textContent=startedMusic?'MUSIC ON':'MUSIC OFF';
    primary();title.style.display='';document.body.classList.add('opening');
  }
  function practise(){
    if(isGameplayInputBlocked())return;
    guide.hidden=true;
    fresh();duo=true;preview=undefined;
    rehearsal=true;bonuses=0;
    deck.choose('band');deck.practice(pace==='practice');
    score.hidden=true;
    start(false);
    drill.hidden=false;document.getElementById('lineup')!.hidden=true;
  }
  function leavePractice(){
    rehearsal=false;drill.hidden=score.hidden=true;
    home();modeLabel();btn('help').focus();
  }
  btn('tryBlood').onclick=practise;
  drill.querySelector<HTMLButtonElement>('#againBlood')!.onclick=practise;
  for(const selector of ['#stopBlood','#leaveBlood'])
    drill.querySelector<HTMLButtonElement>(selector)!.onclick=leavePractice;
  function reportPractice(){
    const best=w.polly.performance?.best??0;
    score.querySelector('strong')!.textContent=w.polly.hp?'STREET CLEAR':'ONE MORE TAKE';
    score.querySelector('output')!.textContent='BEST CHAIN ×'+best+'   /   BEAT BONUSES '+bonuses;
    score.querySelector('p')!.textContent=best>=3?'Three hits linked. Dodge a red attack, then strike back.':
      best?'Wait for the first hit, tap light again, then heavy.':'Close the gap and line up your boots. Jax can cover you.';
    score.hidden=false;deck.stop();stop();
    window.dispatchEvent(new Event('blur'));
    drill.querySelector<HTMLButtonElement>('#againBlood')!.focus();
  }
  const atlas=installTour(saves,{
    concert:()=>{
      const s=saves.tour();
      deck.city(true,{kit:s.seats.drums,guitar:s.seats.rhythm},'noise');
      deck.setVolume(s.settings.volume);
      if(s.settings.music)deck.start();
      film.finale(s.road.masters,openMap);
    },
    hiddenGig,narrate:(who,text,done)=>audio.play([[who,text]],voices,false,done),
    stopVoice:()=>audio.stop(),voiced:()=>voices,home,archive:story.archive,depart:story.depart,garage:()=>garage.open(),band:backstage,
    rat:()=>{if(saves.saved())btn('continue').click();else start();},
    glam:()=>city(),punk:side=>district('punk',side),rust:()=>district('rust'),marrow:()=>district('marrow'),pines:()=>district('pines'),seven:()=>district('seven'),noise:()=>district('noise')
  });
  function openMap(){home();atlas.open();}
  btn('worldTour').onclick=openMap;
  document.querySelector<HTMLButtonElement>('#tourBack')!.onclick=openMap;
  // Keep the paused tour transport intact while auditioning a different lineup.
  const session=new Live(ctx);
  const studio=installStudio(session,()=>deck.settings().volume,(p,song)=>{
    if(song==='noise'||song==='seven'||song==='pines'||song==='marrow'||song==='rust'||song==='punk'){district(song,false,p);return;}
    if(song==='glam'){city(undefined,p);return;}
    fresh();startedMusic=true;duo=true;
    const seats=saves.saved()?.seats;
    if(seats)w.lineup=loadout([seats.drums],seats.rhythm);
    deck.performanceMix(song,p);start();
  },p=>saves.seatPair(p.kit,p.guitar));
  btn('liveRoom').onclick=()=>{const s=saves.tour();session.skills=s.learning;
    void studio.open(undefined,s.node===7?{kit:s.seats.drums,guitar:s.seats.rhythm}:undefined);};
  btn('city').onclick=()=>city();
  document.querySelector<HTMLButtonElement>('#glamGig')!.onclick=()=>city();
  function exitCity(){
    const a=w.punk;
    if(a?.secret!==undefined){
      const i=a.secret,won=w.club.finished;
      openMap();atlas.bSide(i,won,won);return;
    }
    if(w.club.finished&&!w.glam?.practice&&!a?.practice&&!a?.side){
      const i=w.glam?1:a?.capital?7:a?.prog?6:a?.winter?5:a?.death?4:a?.rust?3:2;
      story.arrive(i,openMap);
    }else openMap();
  }
  let paused=false,resumeMusic=false;
  const garage=installGarage(saves,()=>{
    if(room.visible())room.open('Garage saved • select a gig or play the finale.');
    else if(paused){
      paused=false;w.workshop=saves.tour().workshop;
      if(resumeMusic)deck.start();
    }else btn('openBay').focus();
  },story.talk,session,(p,done)=>void studio.open(p,undefined,done));
  btn('openBay').onclick=()=>garage.open();
  document.querySelector<HTMLButtonElement>('#backBay')!.onclick=()=>garage.open();
  btn('backstage').onclick=()=>backstage();
  function backstage(){
    // Every backstage departure creates a fresh fight. Keeping the old
    // transport here would overlap the Garage or Studio's entire next mix.
    stop();deck.city(false);room.open();
  }
  function ratExit(){
    if(w.club.finished&&w.club.bass&&!w.club.encore&&!w.gig)story.arrive(0,backstage);
    else backstage();
  }
  const reel=openingNight(ctx,audio,()=>voices);
  const introVolume=()=>startedMusic?deck.settings().volume:0;
  btn('reel').onclick=()=>reel.play(introVolume(),()=>btn('reel').focus());
  btn('start').onclick=()=>{
    const s=saves.tour(),route=routeState(s);
    if(!duo||route.destination==='replay'){launch();return;}
    const depart=()=>story.depart(route.selected,launch);
    if(!saves.saved()&&!saves.protected()&&route.selected===0)reel.play(introVolume(),depart);
    else depart();
  };
  function launch(){
    const s=saves.saved();
    if(!duo||!s){start();return;}
    const {destination}=routeState(s);
    if(destination==='rat'){btn('continue').click();return;}
    if(voices!==s.settings.voices)toggle();
    if(destination==='replay'){openMap();return;}
    if(destination==='glam'){city();return;}
    district(destination);
  };
  btn('encore').onclick=()=>{start();if(active)encore(w);};
  btn('club').onclick=()=>{start();if(active)enterClub(w);};
  const lab=soundcheck(title,id=>{
    w.lineup=loadout([practiceDrummer(id)]);
    deck.choose(id);startedMusic=true;duo=true;start();
    if(active)encore(w);
  });
  const savedAudio=saves.saved()?.settings;
  if(savedAudio){
    startedMusic=savedAudio.music;deck.setVolume(savedAudio.volume);
    btn('music').textContent=startedMusic?'MUSIC ON':'MUSIC OFF';
  }
  const track=btn('titleTrack');
  const disposeTrack=titleTrack(track,()=>!active&&document.body.classList.contains('opening')&&
    !document.querySelector('dialog[open]')&&!studio.visible()&&!garage.visible()&&!room.visible()&&
    !atlas.visible()&&!lab.visible()&&!film.visible()&&!saves.visible(),introVolume);
  const toggleTitle=track.onclick!;
  track.onclick=e=>{
    if(!startedMusic){startedMusic=true;btn('music').textContent='MUSIC ON';}
    toggleTitle.call(track,e);
  };
  function key(e:KeyboardEvent){
    if(title.querySelector("#pocket[open]"))return;
    if(rehearsal){
      if(e.code==='Escape'){e.preventDefault();leavePractice();return;}
      if(e.code==='KeyR'){e.preventDefault();if(!e.repeat)practise();return;}
      if(!score.hidden||e.code==='KeyG'||e.code==='KeyB')return;
    }
    if(reel.visible()){e.stopImmediatePropagation();reel.key(e);return;}
    if(film.visible()){e.stopImmediatePropagation();film.key(e);return;}
    if(story.visible()){
      e.stopImmediatePropagation();story.key(e);return;
    }
    if(studio.visible()){if(e.code==='Escape'&&!document.querySelector('#tapes[open]'))studio.close();return;}
    if(garage.visible()){garage.key(e);return;}
    if(atlas.visible()){if(e.code==='Escape')atlas.back();return;}
    if(room.visible())return;
    if(active&&e.code==='Escape'&&deck.fold()){e.preventDefault();return;}
    if(active&&e.code==='KeyP'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();deck.togglePanel();return;}
    if(active&&(w.glam||w.punk)&&(e.code==='Escape'||e.code==='KeyB'||(w.club.finished&&e.code==='Enter'))){e.preventDefault();exitCity();return;}
    if(active&&(w.glam||w.punk)&&e.code==='KeyG')return;
    if(active&&!e.repeat&&e.code==='KeyG'&&!w.gig&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      if(w.polly.hp>0){
        if(!duo||w.club.encore)return;
        if(saves.saved()?.node===7){backstage();garage.open();return;}
        paused=true;resumeMusic=deck.settings().music;
        stop();deck.stop();window.dispatchEvent(new Event('blur'));garage.open();return;
      }
      fresh();duo=true;btn('mode').textContent='◆ STORY  /  POLLY + JAX';deck.choose('band');
      primary();title.style.display='';document.body.classList.add('opening');garage.open();return;
    }
    if(active&&(e.code==='KeyB'||(w.club.finished&&e.code==='Enter'))&&saves.saved()?.node===7){e.preventDefault();ratExit();return;}
    if(saves.visible()){if(e.code==='Escape')saves.close();return;}
    if(lab.visible()){if(e.code==='Escape')lab.close();return;}
    if(active||e.ctrlKey||e.altKey||e.metaKey)return;
    if(!extras.hidden){if(e.code==='Escape')more(false);return;}
    if(e.code==='Escape'&&!guide.hidden)btn('back').click();
    if(!guide.hidden)return;
    if(e.code.startsWith('Arrow')){
      const choices=Array.from(title.querySelectorAll<HTMLButtonElement>('#menu button,#pace,#help,#accessOpen,#titleTrack'));
      const i=choices.indexOf(document.activeElement as HTMLButtonElement);
      const step=e.code==='ArrowUp'||e.code==='ArrowLeft'?-1:1;
      choices[i<0?0:(i+step+choices.length)%choices.length].focus();
      e.preventDefault();return;
    }
    const move=/^Key[WASD]$/.test(e.code);
    if(move || ((e.code==='Enter'||e.code==='Space')&&!(e.target instanceof HTMLButtonElement))){
      e.preventDefault();
      btn('start').click();
    }
  }
  window.addEventListener('keydown',key,true);
  return {
    beatBonus(){if(rehearsal)bonuses++;},
    pace:()=>rehearsal?'guided':pace,entrance:()=>film.entrance(w),
    holdCard:(dt:number)=>audio.hold(w,dt),
    soundFrame:(hint:string)=>audio.frame(w,hint,voices),
    screening:()=>film.visible(),running:()=>active&&score.hidden&&!film.visible()&&!room.visible()&&!garage.visible()&&!story.visible(),backstage:ratExit,exitCity,
    retry(){
      if(w.punk?.secret!==undefined){hiddenGig(w.punk.secret);return true;}
      if(w.punk){startedMusic=deck.settings().music;district(w.punk.capital?'noise':w.punk.prog?'seven':w.punk.winter?'pines':w.punk.death?'marrow':w.punk.rust?'rust':'punk',w.punk.side,preview,w.club.finished&&!w.punk.side?0:w.punk.room);return true;}
      if(w.glam){startedMusic=deck.settings().music;city(w.club.finished?0:w.glam.room);return true;}
      const save=saves.memorySave();
      if(!save)return false;
      stop();ended=false;stage='OPENING';uses=0;
      Object.assign(w,createWorld());Object.assign(encounter,createRatHoleEncounter());
      w.jax.enabled=true;w.tokens=new AttackTokenPool(1);
      w.pickups=[createPickup('BOTTLE',230,340),createPickup('MIC_STAND',1320,320)];
      resume(w,encounter,save);return true;
    },
    update(next:string){
      if(w.gig){
        const a=w.gig;
        if(a.done&&!room.visible()){
          if(a.won)saves.recruit(a.id);
          stop();deck.city(false);
          room.open(a.won?a.id.toUpperCase()+' joined! Select their card to equip.':
            (w.polly.hp<=0?'KO':a.id==='lux'?a.count+'/4 spotlights':a.id==='iris'||a.id==='blitz'?'Missed the pattern':a.id==='rook'?a.count+'/2 charges':'Lane lost or too few hits')+' • '+gigs[a.id].tip);
        }
        return;
      }
      if(rehearsal){
        if(next==='MOVE1'||!w.polly.hp)reportPractice();
        return;
      }
      saves.record(next);
      if(w.punk?.capital&&w.club.finished&&!ended){
        ended=true;
        film.finale(w.punk.capital.choice,exitCity);
        return;
      }
      if(w.punk||w.glam)return;
      if(ended&&!w.club.finished&&w.polly.hp>0)ended=false;
      if(ended)return;
      if(w.club.finished||w.polly.hp<=0){
        ended=true;
        if(w.club.finished)speak('win');else if(duo&&w.lineup.drums.id==='jax')speak('retry');
        return;
      }
      if(next!==stage){
        stage=next;
        if(w.club.inside&&!w.club.encore&&w.club.bass&&w.club.delay){
          if(w.club.round===2)speak('vix');
          if(w.club.round===3)speak(w.lineup.rhythm==='vix'?'finn':w.lineup.rhythm);
        }
        if(stage==='MOVE1')speak('check');
        if(stage==='E3')speak('crowd');
      }
      if(uses!==w.jax.uses){
        uses=w.jax.uses;
        if(uses===1&&w.lineup.drums.id==='jax'&&caption.hidden)speak('cover');
      }
    },
    dispose(){disposeTrack();reel.dispose();film.dispose();audio.dispose();story.dispose();atlas.dispose();studio.dispose();session.dispose();garage.dispose();room.dispose();saves.dispose();lab.close();stop();window.removeEventListener('keydown',key,true);style.remove();drill.remove();caption.remove();title.remove();voiceButton.remove();}
  };
}
