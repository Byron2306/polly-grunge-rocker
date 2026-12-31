import {learning,readLearning} from './learning.js';
import {booked,collected} from "./bSides.js";
import {road,ledger} from './road.js';
import {workshop,lesson,rigs,type Musician} from './garage.js';
import {loadout} from './roster.js';
import {gigs,type Guest} from './visitors.js';
import {enterClub,follower} from './club.js';
import type {EncounterState} from './encounters.js';
import type {WorldState} from './world.js';

export const chapters=['First blood','Street duo','Street finale','Inside the club','Repeat the riff','Call and response','Full band finale','Rat Hole cleared'];
export const members=['polly','jax','dex','vix','finn'];
const seats=['lead','drums','bass','rhythm','vocals'];
export type Settings={music:boolean,voices:boolean,volume:number};
export type Lessons={riff:boolean,reply:boolean};
export function profile(node:number,settings:Settings,lessons:Lessons){
  const roster=members.slice(0,Math.min(5,2+Math.max(0,node-3)));
  return {game:'Polly Grunge Rocker',version:3,tapes:Array<number>(8).fill(0),learning:learning(),road:road(),glam:0,workshop:workshop(),node,roster,
    seats:Object.fromEntries(roster.map((id,i)=>[seats[i],id])),
    settings:{music:settings.music,voices:settings.voices,volume:settings.volume},
    lessons:{riff:lessons.riff,reply:lessons.reply}};
}
export type Save=ReturnType<typeof profile>;
export function parseSave(raw:string):Save{
  if(raw.length>16384)throw Error('Oversize');
  const v=JSON.parse(raw);
  if(![1,2,3].includes(v?.version)||v.game!=='Polly Grunge Rocker'||!Number.isInteger(v.node)||v.node<0||v.node>=chapters.length)throw Error('Unsupported save');
  const s=v.settings,l=v.lessons;
  if(!s||!l||![s.music,s.voices,l.riff,l.reply].every(x=>typeof x==='boolean')||!Number.isFinite(s.volume)||s.volume<0||s.volume>1)throw Error('Bad settings');
  if((v.node<5&&l.riff)||(v.node<6&&l.reply))throw Error('Impossible lessons');
  const ok=profile(v.node,s,l);
  if(v.version>=2&&v.node===7){
    if(!Array.isArray(v.roster)||v.roster.length>members.length+Object.keys(gigs).length)throw Error('Invalid roster');
    for(const id of v.roster.slice(5)){
      if(!Object.keys(gigs).includes(id)||ok.roster.includes(id))throw Error('Unknown or duplicate guest');
      ok.roster.push(id);
    }
    const drums=v.seats?.drums,rhythm=v.seats?.rhythm;
    if(!ok.roster.includes(drums)||!ok.roster.includes(rhythm))throw Error('Unowned musician');
    loadout([drums],rhythm);
    ok.seats.drums=drums;ok.seats.rhythm=rhythm;
  }
  if(JSON.stringify(v.roster)!==JSON.stringify(ok.roster)||!v.seats||Array.isArray(v.seats)||
    Object.keys(v.seats).length!==Object.keys(ok.seats).length||Object.entries(ok.seats).some(([k,id])=>v.seats[k]!==id))throw Error('Invalid lineup');
  if(v.version===3){
    if(v.tapes!==undefined){
      if(!Array.isArray(v.tapes)||v.tapes.length!==8||v.tapes.some((n:unknown)=>n!==0&&n!==1&&n!==2))throw Error('Invalid story choices');
      ok.tapes=v.tapes.slice();
    }
    ok.learning=readLearning(v.learning,ok.roster);
    if(v.glam!==undefined){
      if(!Number.isInteger(v.glam)||v.glam<0||v.glam>3||(v.glam&&v.node!==7))throw Error('Invalid Glam checkpoint');
      ok.glam=v.glam;
    }
    if(v.road!==undefined){
      const {punk,patch,benefit}=v.road;
      if(!Number.isInteger(punk)||punk<0||punk>3||(punk&&ok.glam!==3)||typeof patch!=="boolean"||typeof benefit!=="boolean"||(benefit&&punk<2))throw Error("Invalid tour");
      const rust=v.road.rust===undefined?0:v.road.rust;
      if(!Number.isInteger(rust)||rust<0||rust>5||(rust&&punk!==3))throw Error('Invalid Rust checkpoint');
      const marrow=v.road.marrow===undefined?0:v.road.marrow;
      if(!Number.isInteger(marrow)||marrow<0||marrow>4||(marrow&&rust!==5))throw Error('Invalid Ossuary checkpoint');
      const {pines=0,encore=0}=v.road;
      if(!Number.isInteger(pines)||pines<0||pines>4||(pines&&marrow!==4)||
        (pines>=3?![1,2].includes(encore):encore!==0))throw Error('Invalid Frostmere checkpoint');
      const {seven=0}=v.road;
      if(!Number.isInteger(seven)||seven<0||seven>4||(seven&&pines!==4))throw Error('Invalid Meridian checkpoint');
      const {noise=0,masters=0}=v.road;
      if(!Number.isInteger(noise)||noise<0||noise>4||(noise&&seven!==4)||
        (noise>=2?![1,2].includes(masters):masters!==0))throw Error('Invalid Capital checkpoint');
      const {sides=0}=v.road;
      ok.road={sides,noise,masters,seven,pines,encore,marrow,rust,punk,patch,benefit};
      if(!Number.isInteger(sides)||sides<0||sides>15||[0,1,2,3].some(i=>collected(ok,i)&&!booked(ok,i)))
        throw Error('Invalid B-side keepsakes');
      if(ledger(ok).cash<0)throw Error("Overdrawn");
    }
    const a=v.workshop;
    if(typeof a?.rig!=='string'||!Object.hasOwn(rigs,a.rig)||!Array.isArray(a.training)||
      a.training.length>ok.roster.length||new Set(a.training).size!==a.training.length||
      !a.training.every((k:unknown)=>ok.roster.some(id=>lesson(id as Musician)===k)))throw Error('Invalid garage');
    ok.workshop={rig:a.rig,training:a.training};
  }
  return ok;
}
export function checkpoint(w:WorldState,stage:string){
  const c=w.club;
  if(!w.jax.enabled||c.encore)return -1;
  if(c.inside)return c.finished?7:3+Math.max(0,c.round-(c.delay?0:1));
  if(stage==='MOVE2'||stage==='E3'||stage==='COMPLETE')return 2;
  if(stage==='MOVE1'||stage==='E2')return 1;
  return 0;
}
export function resume(w:WorldState,e:EncounterState,save:Save){
  const n=Math.min(6,save.node);
  w.workshop=save.workshop;
  w.owned=save.roster.slice(1);
  w.lineup=loadout([save.seats.drums],save.seats.rhythm);
  if(n>=3){
    enterClub(w);
    w.club.round=n-3;w.club.bass=n>=4;
    w.club.bassist=follower(55,480);
    w.club.delay=3200;
  }else if(n){
    e.stage=n===1?'E2':'E3';
    w.polly.position={x:n===1?910:1660,y:410};
    w.club.drummer=follower(w.polly.position.x-100,380);
  }
  Object.assign(w.club.stage,save.lessons);
}

export function recruit(s:Save,id:Guest){
  if(s.node!==7||!Object.hasOwn(gigs,id))throw Error('Finish Rat Hole first');
  return parseSave(JSON.stringify({...s,roster:[...new Set([...s.roster,id])]}));
}
export function equip(s:Save,id:string){
  if(s.node!==7||!s.roster.includes(id))throw Error('Recruit first');
  const role=['jax','rook','blitz'].includes(id)?'drums':'rhythm';
  return parseSave(JSON.stringify({...s,seats:{...s.seats,[role]:id}}));
}
