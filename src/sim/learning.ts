import {genres,home,study,type Genre} from './mastery.js';
import type {Pair} from '../music/live.js';

// Each entry describes a direction. The bond underneath is shared both ways.
export const lessons=[
  ['jax','rook','Death','Double kick','KKJK','Fast twin pedals under Jax’s backbeat.'],
  ['jax','blitz','Thrash','Pit gallop','JJKJ','Short, long, short kicks between snare hits.'],
  ['rook','blitz','Thrash','Breakaway','KJJK','A galloping kick and a bright hat accent.'],
  ['blitz','iris','Prog','Odd cuts','JKKK','Three drum accents grouped 7 + 7 + 2.'],
  ['lux','sable','Black','Cold glitter','JKKJ','Tremolo picking under Lux’s ringing chords.'],
  ['sable','lux','Glam','Halo','KJKK','Bright chord harmonies behind the tremolo.'],
  ['vix','iris','Prog','Fault lines','JKJK','Answer the riff in groups of 7 + 7 + 2.'],
  ['iris','vix','Grunge','Dirty octave','JJJK','Power chords punch through the odd meter.'],
  ['rook','jax','Punk','Street beat','JKJJ','Snare backbeats and open hats over the blast.'],
  ['blitz','lux','Glam','Flash crash','KJKJ','Arena claps and crashes against the gallop.']
] as const;
export const code=(i:number)=>lessons[i][0]+'-'+lessons[i][1];
export const key=(a:string,b:string)=>[a,b].sort().join('/');
export const rivals=(a:string,b:string)=>['rook/sable','blitz/lux'].includes(key(a,b));
export type Bond={trust:number;respect:number;friendship:number;tension:number};
export function learning(){
  return {genres:{} as Record<string,number>,focus:{} as Record<string,Genre>,skills:{} as Record<string,number>,bonds:{} as Record<string,Bond>};
}
export type Learning=ReturnType<typeof learning>;
export function bond(l:Learning,a:string,b:string):Bond{
  return l.bonds[key(a,b)]??{friendship:0,trust:10,respect:10,tension:rivals(a,b)?80:10};
}
export function relation(l:Learning,a:string,b:string){
  const bnd=bond(l,a,b);
  if(bnd.tension>=60)return 'Rivals';
  if(bnd.tension<=30&&bnd.trust>=50&&rivals(a,b))return 'Reconciled';
  if(bnd.friendship>=60)return 'Friends';
  if(bnd.trust>=45)return 'In sync';
  if(bnd.respect>=30)return 'Respect';
  return 'Getting started';
}
export function rank(v:number){
  return ['Unfamiliar','Apprentice','Competent','Proficient','Virtuoso','Master'][Math.floor(v/20)];
}
const clamp=(x:number)=>Math.max(0,Math.min(100,x));
const changes={
  lesson:[15,20,10,-10],jam:[20,10,20,-25],win:[10,8,12,-6],
  clash:[2,12,0,8],loss:[-4,0,0,12],combo:[5,3,2,-3]
};
export function connect(l:Learning,a:string,b:string,event:keyof typeof changes){
  const old=bond(l,a,b),[t,r,f,x]=changes[event];
  const next={trust:clamp(old.trust+t),respect:clamp(old.respect+r),
    friendship:clamp(old.friendship+f),tension:clamp(old.tension+x)};
  if(event==='jam'){
    l=study(study(l,a,home[b],10),b,home[a],10);
  }
  return {...l,bonds:{...l.bonds,[key(a,b)]:next}};
}
export function teach(l:Learning,i:number){
  const [a,b]=lessons[i],id=code(i);
  return {...study(connect(l,a,b,'lesson'),a,lessons[i][2],20),skills:{...l.skills,[id]:clamp((l.skills[id]||0)+20)}};
}
export function gig(l:Learning,p:Pair,event:'loss'|'win'|'combo'|'clash'){
  const next=connect(l,p.kit,p.guitar,event);
  if(event!=='win')return next;
  const skills={...l.skills};
  for(const k of Object.keys(skills))if([p.kit,p.guitar].includes(k.split('-')[0]))skills[k]=clamp(skills[k]+5);
  return {...next,skills};
}
export function cueFor(l:Learning,p:Pair){
  const b=bond(l,p.kit,p.guitar);
  if(b.tension>=60)return 'trade';
  if(b.trust>=50)return 'duet';
  return undefined;
}
export function readLearning(v:any,roster:string[]){
  const out=learning();
  if(v===undefined)return out;
  const valid=(x:unknown):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<=100;
  if(!v||![v.bonds,v.skills].every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw Error('Invalid band data');
  for(const [id,b] of Object.entries<any>(v.bonds)){
    const [a,c]=id.split('/');
    if(!roster.includes(a)||!roster.includes(c)||a===c||key(a,c)!==id||!b||
      ![b.trust,b.respect,b.friendship,b.tension].every(valid))throw Error('Invalid bond');
    out.bonds[id]={trust:b.trust,respect:b.respect,friendship:b.friendship,tension:b.tension};
  }
  for(const [id,vv] of Object.entries(v.skills)){
    if(!lessons.some(([a,b],i)=>code(i)===id&&roster.includes(a)&&roster.includes(b))||
      !valid(vv)||vv<20||vv%5!==0)throw Error('Invalid technique');
    out.skills[id]=vv;
  }
  if(v.genres===undefined){
    lessons.forEach(([id,,genre],i)=>{
      const value=out.skills[code(i)];
      if(value)out.genres[id+'/'+genre]=value;
    });
  }else{
    if(!v.genres||typeof v.genres!=='object'||Array.isArray(v.genres))throw Error('Invalid mastery');
    for(const [k,n] of Object.entries(v.genres)){
      const [id,g]=k.split('/');
      if(!roster.includes(id)||!genres.some(x=>x===g)||k!==id+'/'+g||!valid(n))throw Error('Invalid genre score');
      out.genres[k]=n;
    }
  }
  if(v.focus!==undefined){
    if(!v.focus||typeof v.focus!=='object'||Array.isArray(v.focus))throw Error('Invalid focus');
    for(const [id,g] of Object.entries(v.focus)){
      if(!roster.includes(id)||!genres.some(x=>x===g)||!(out.genres[id+'/'+g] >=20))throw Error('Invalid focus');
      out.focus[id]=g as Genre;
    }
  }
  return out;
}
