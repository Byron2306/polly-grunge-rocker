import {barAt} from './meter.js';
import {barTime,setlist,kits,guitars,type Song,type Cue} from './chemistry.js';
import {genres,home,type Genre} from '../sim/mastery.js';
import {learning,lessons,code,bond,key,readLearning,type Learning} from '../sim/learning.js';
import type {Pair} from './live.js';
import type {Reaction,Variation} from './director.js';

export const voices:Record<string,[string,Reaction|Cue,number]>={
  jax:['Pushes the pace','rush',65],rook:['Blasts through gaps','blast',77],blitz:['Starts a duel','trade',82],
  vix:['Holds the riff','guitar',42],sable:['Builds tension','swell',64],iris:['Bends the meter','seven',71],
  lux:['Steals the spotlight','victory',84],dex:['Answers the kick','bass',43],polly:['Leads the hook','lead',61],
  finn:['Calls the band in','duet',38]
};
export type Setup={song:Song;pair:Pair;jam:boolean;auto:boolean;room:boolean;trained:boolean;
  drive:Record<string,number>;mix:Record<Genre,number>;data:Learning};
export function setup(song:Song,pair:Pair,data=learning()):Setup{
  return {song,pair:{...pair},jam:false,auto:true,room:true,trained:true,data:structuredClone(data),
    drive:Object.fromEntries(Object.entries(voices).map(([id,v])=>[id,v[2]])),
    mix:Object.fromEntries(genres.map(g=>[g,0])) as Record<Genre,number>};
}
export function cast(p:Pair){return [p.kit,p.guitar,'dex','polly','finn'];}
export function changeBond(s:Setup,trust:number,tension:number){
  const {kit:a,guitar:b}=s.pair;
  s.data.bonds[key(a,b)]={...bond(s.data,a,b),trust,tension};
}
export function simulate(s:Setup,mode:string){
  const {kit:a,guitar:b}=s.pair,old=bond(s.data,a,b);
  const friction=mode==='trade';
  const together=mode==='duet'||mode==='anticipate';
  if(!friction&&!together)return;
  changeBond(s,Math.min(100,old.trust+(together?5:2)),Math.max(0,old.tension-(friction?6:3)));
}
export type Decision={name:string;mode:Reaction|Cue|Variation|'hold'};
export function decideJam(s:Setup,turn:number,previous=''):Decision{
  const p=s.pair,b=bond(s.data,p.kit,p.guitar);
  if(turn%3===0&&b.tension>=60)return {name:'Rival exchange',mode:'trade'};
  if(turn%3===0&&b.trust>=50)return {name:'Shared pickup',mode:'anticipate'};
  const players=cast(p);
  const colors=genres.filter(g=>s.mix[g]>0);
  if(turn%2&&colors.length){
    const genre=colors[Math.floor(turn/2)%colors.length],id=players.find(id=>home[id]===genre)??(['Punk','Thrash','Death'].includes(genre)?p.kit:p.guitar);
    return {name:id+' • '+genre,mode:{id,genre,level:Math.ceil(s.mix[genre]/20)}};
  }
  const pool=players.filter(id=>id!==previous&&s.drive[id]>0);
  if(!pool.length)pool.push(...players.filter(id=>s.drive[id]>0));
  if(!pool.length)return {name:'Band holds groove',mode:'hold'};
  let pick=((turn*.61803398875+.08)%1)*pool.reduce((n,id)=>n+s.drive[id],0);
  const id=pool.find(id=>(pick-=s.drive[id])<0)??pool[0];
  return {name:id+' • '+voices[id][0],mode:voices[id][1]};
}
export const slotLength=(s:Setup)=>Math.max(5,barTime(s.song)*2);
export function courses(p:Pair){return lessons.flatMap(([student],i)=>cast(p).includes(student)?[code(i)]:[]);}
export type Take={title:string;stamp:number;settings:Setup;bar:number;seconds?:number};
export const shelfKey='polly.sonoris.stage.v1';
export function readShelf(raw:string){
  const empty={history:[] as Take[],stars:[] as Take[]};
  try{
    const parsed=JSON.parse(raw);
    for(const list of ['history','stars'] as const){
      if(!Array.isArray(parsed[list]))continue;
      for(const take of parsed[list].slice(0,list==='history'?40:16)){
        try{
          const s=take.settings as Setup;
          if(!Object.hasOwn(setlist,s.song)||!kits.includes(s.pair.kit)||!guitars.includes(s.pair.guitar)||
            ![s.jam,s.auto,s.room,s.trained].every(x=>typeof x==='boolean')||
            typeof take.title!=='string'||!Number.isFinite(take.stamp)||!Number.isInteger(take.bar)||take.bar<1||(take.seconds===undefined?take.bar>64:!Number.isFinite(take.seconds)||take.seconds<0||take.seconds>=80||barAt(s.song,take.seconds)!==take.bar))continue;
          const clean=setup(s.song,s.pair,readLearning(s.data,Object.keys(home)));
          if(![...genres.map(g=>s.mix[g]),...Object.keys(voices).map(id=>s.drive[id])].every(n=>Number.isInteger(n)&&n>=0&&n<=100))continue;
          for(const g of genres)clean.mix[g]=s.mix[g];
          for(const id of Object.keys(voices))clean.drive[id]=s.drive[id];
          empty[list].push({title:take.title.slice(0,60),bar:take.bar,...(take.seconds===undefined?{}:{seconds:take.seconds}),stamp:take.stamp,settings:{...clean,room:s.room,auto:s.auto,trained:s.trained,jam:s.jam}});
        }catch{/* Isolate a damaged entry. */}
      }
    }
  }catch{/* No saved takes yet. */}
  return empty;
}
