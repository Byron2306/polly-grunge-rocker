// npm run build && node scripts/guided-tour.mjs [decision frames] [beat offset ms] [no-dodge]
// Replay the campaign simulation at 60 Hz. No stage skips or injected damage.
// PACE=guided|practice|classic ENDING=1|2. Uses game rules with a scripted player.
import {readFileSync} from 'node:fs';
import {parsePatternMapJson} from '../dist/music/patternMap/load.js';
import {judgeImpact} from '../dist/music/rehearsal.js';
import assert from 'node:assert/strict';
import {createWorld,stepWorld} from '../dist/sim/world.js';
import {createRatHoleEncounter,updateEncounter} from '../dist/sim/encounters.js';
import {AttackTokenPool} from '../dist/sim/tokens.js';
import {clubStep,groove} from '../dist/sim/club.js';
import {instruction,pulseWindow} from '../dist/sim/coach.js';
import {startPassage} from '../dist/sim/passage.js';
import {checkpoint,profile,parseSave} from '../dist/sim/profile.js';
import * as road from '../dist/sim/road.js';
import {beginGlam,glamStep} from '../dist/sim/glam.js';
import {beginPunk,punkStep} from '../dist/sim/punk.js';
import {rideStep} from '../dist/sim/rust.js';
import {deathStep,patterns} from '../dist/sim/ossuary.js';
import {winterStep,bells} from '../dist/sim/frost.js';
import {meridianStep,password} from '../dist/sim/meridian.js';
import {capitalStep,shots} from '../dist/sim/capital.js';

const dt=1000/60, cadence=Number(process.argv[2]||10),offset=Number(process.argv[3]||0);
const pace=process.env.PACE??'guided',ending=Number(process.env.ENDING??1);
assert.ok(['guided','practice','classic'].includes(pace)&&[1,2].includes(ending));
const choice=ending===1?'J':'K';
const settings={music:true,voices:true,volume:.7};
console.log('district room seconds minimumHP damage swings contacts bonuses');
let save=profile(0,settings,{riff:false,reply:false});
const sign=(n,limit)=>Math.abs(n)>limit?Math.sign(n):0;
function decide(w,stage){
  const p=w.polly,a=w.punk,r=a?.room,d=a?.death,b=a?.rust;
  const {x,y}=p.position,guide=instruction(w,false);
  const input={moveX:0,moveY:0,lightPressed:false,heavyPressed:false,dodgePressed:false,sprint:false,interactPressed:false};
  function aim([tx,ty],gap=15){input.moveX=sign(tx-x,gap);input.moveY=sign(ty-y,12);}
  function tap(key){input.lightPressed=key==='J';input.heavyPressed=key==='K';}
  if(w.passage||w.club.delay&&!b?.ride)return input;
  if(b?.ride){
    input.dodgePressed=b.traffic.some(o=>o.x-b.x<190&&o.x>b.x&&Math.abs(o.y-b.y)<35);
    if(!input.dodgePressed)tap(!b.ready?'K':'J');
  }else if(d&&r===2)tap(patterns[d.round]?.[d.index]);
  else if(a?.winter&&r===1){
    const bell=bells[a.winter.next];if(bell){aim(bell);if(!input.moveX&&!input.moveY)tap('J');}
  }else if(a?.winter&&r===2)tap(choice);
  else if(a?.prog&&r===1)tap(password[a.prog.notes]);
  else if(a?.capital&&r===2&&a.capital.shot<3)aim(shots[a.capital.shot]);
  else if(a?.prog&&r===2&&a.prog.signal<3)aim([[320,460],[700,378],[490,420]][a.prog.signal]);
  else{
    const dist=e=>Math.abs(e.position.x-x)+1.5*Math.abs(e.position.y-y);
    const enemy=w.enemies.filter(e=>e.hp>0).sort((l,r)=>dist(l)-dist(r))[0];
    if(!enemy){
      if(!w.club.inside&&stage.startsWith('MOVE')){input.moveX=1;input.sprint=true;}
      if(a?.capital&&r===1)tap(choice);
    }else{
      aim([enemy.position.x,enemy.position.y],48);
      if(guide==='SPACE DODGE'&&process.argv[4]!=='no-dodge')input.dodgePressed=true;
      else if(guide==='MOVE UP/DOWN'||guide==='LEAVE RED')input.moveY=y<420?1:-1;
      else if(guide==='STAY CYAN')input.moveY=sign(a.lane-y,10);
      else if(!input.moveX&&!input.moveY&&!/WAIT|QUEUED|DODGING|STUNNED/.test(guide))tap(guide.startsWith('K')?'K':'J');
    }
  }
  return input;
}
for(const song of road.tourOrder){
  assert.equal(road.routeState(save).destination,song);
  const pattern=id=>parsePatternMapJson(readFileSync(new URL('../data/pattern-maps/'+id+'.json',import.meta.url),'utf8'));
  const map=pattern(song==='rat'?'rent':song),club=song==='rat'?pattern('backline'):map;
  const w=createWorld(),enc=createRatHoleEncounter();let p=w.polly;
  w.tokens=new AttackTokenPool(1);w.jax.enabled=true;
  const pair={rust:['blitz','lux'],marrow:['rook','sable'],pines:['rook','sable'],seven:['rook','iris']}[song];
  if(song==='glam')beginGlam(w,save);
  else if(song!=='rat')beginPunk(w,pair?{...save,seats:{...save.seats,drums:pair[0],rhythm:pair[1]}}:save,0,false,false,song);
  let input,last,room='',start=0,low=p.hp,damage=0,swings=0,hits=0,bonus=0;
  function report(){
    if(room)console.log(song,room,((w.elapsedMs-start)/1000).toFixed(1),low.toFixed(1),damage.toFixed(1),swings,hits,bonus);
    start=w.elapsedMs;low=p.hp;damage=swings=hits=bonus=0;
  }
  for(let frame=0;!w.club.finished;frame++){
    p=w.polly;const a=w.punk,c=w.club;
    const now=String(a?.room??w.glam?.room??(c.inside?'club'+c.round:enc.stage));
    if(now!==room){report();room=now;}
    if(!p.hp||w.elapsedMs-start>150000){
      report();console.log('stalled',p.position,instruction(w,false),w.enemies.map(e=>[e.kind,e.hp,e.position]),a);process.exit(1);
    }
    const track=c.inside?club:map;
    w.playRate=pace==='practice'?.8:1;
    w.songMs=(frame*dt*w.playRate+offset)%track.durationMs;
    p.guided=pace!=='classic';
    if(frame%cadence===0)input=decide(w,enc.stage);
    else input={...input,lightPressed:false,heavyPressed:false,dodgePressed:false};
    const before=p.hp,prior=p.attack;
    if(a?.rust?.ride&&!w.passage){w.elapsedMs+=dt;rideStep(w,input,dt);}
    else{
      stepWorld(w,input,dt);
      if(p.attack&&prior!==p.attack)swings++;
      let timed=false;
      if(p.attack?.hitVictimIds.size&&last!==p.attack){
        last=p.attack;hits++;
        timed=p.guided?last.tapMs!==undefined&&pulseWindow(last.tapMs).on:
          ['IN TIME','BAND LOCK'].includes(judgeImpact(track,w.songMs,last.definition.id==='HEAVY'));
        if(timed){bonus++;p.invulnerableMs=Math.max(p.invulnerableMs,230);}
      }
      groove(w,timed);
      if(a?.capital)capitalStep(w,input,dt);
      else if(a?.prog)meridianStep(w,input,dt);
      else if(a?.winter)winterStep(w,input,dt);
      else if(a?.death)deathStep(w,input,dt);
      else if(a)punkStep(w,dt);
      else if(w.glam)glamStep(w,dt);
      else if(c.inside)clubStep(w,dt);
      else{updateEncounter(w,enc,dt);if(w.sliceComplete&&!w.passage&&p.hp>0)startPassage(w,'club');}
    }
    low=Math.min(low,p.hp);damage+=Math.max(0,before-p.hp);
    if(a&&(c.finished||w.passage)){
      const n=a.room+Number(c.finished||!w.passage?.crossed);
      save=a.capital?road.stampCapital(save,n,a.capital.choice):a.prog?road.stampSeven(save,n):a.winter?road.stampPines(save,n,a.winter.choice):a.death?road.stampMarrow(save,n):a.rust?road.stampRust(save,n):road.stamp(save,n,false);
    }else if(w.glam)save.glam=c.finished?3:w.glam.room;
    else if(!a){
      const n=checkpoint(w,enc.stage);
      if(n>save.node)save=profile(n,settings,{riff:c.stage.riff||save.lessons.riff,reply:c.stage.reply||save.lessons.reply});
    }
  }
  report();save=parseSave(JSON.stringify(save));
}
assert.equal(road.routeState(save).destination,'replay');
assert.equal(save.road.masters,ending);
console.log('Tour complete',pace,ending,road.routeState(save).counts);
