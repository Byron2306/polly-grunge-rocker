import type {WorldState} from './world.js';

export const rigs={
  stock:{name:'House axe',rangeX:86,recoveryMs:420},
  short:{name:'Short scale',rangeX:69,recoveryMs:275},
  long:{name:'Baritone',rangeX:110,recoveryMs:565}
};
export type Rig=keyof typeof rigs;
export const moves={
  jax:['Drums','Crash reply','JJKJ','Every second drum hit deals +1 damage.'],
  polly:['Lead','Steel guard','JKJK','Land a heavy for 0.6 s of protection.'],
  dex:['Bass','Low tide','KJJK','Every third bass hit deals +2 damage.'],
  vix:['Rhythm','Ripcord','JJJK','Two light hits trigger a sweep with +1 damage.'],
  finn:['Vocals','Howl back','KJKJ','Answer the call with a heavy for +1 shout damage.'],
  rook:['Drums','Bone mill','KKJK','The second kick hits for +1 damage.'],
  sable:['Rhythm','Frostbite','JKKJ','Tremolo fires four pulses instead of three.'],
  blitz:['Drums','Pit Stop','JJKJ','The third gallop strike hits for +1.5 damage.'],
  lux:['Rhythm','Mirror Ball','KJKK','Starburst ricochets for one extra hit, even against a lone boss.'],
  iris:['Rhythm','Odd orbit','JKKK','The heavy accent window grows from 1.2 to 1.9 s.']
} as const;
export type Musician=keyof typeof moves;
export function lesson(id:Musician){return id+':'+moves[id][1]+':backline';}
export function workshop(){return {rig:'stock' as Rig,training:[] as string[]};}
export function trigger(w:WorldState,id:Musician){
  if(!w.workshop.training.includes(lesson(id)))return false;
  w.flash={text:id.toUpperCase()+' · '+moves[id][1],until:w.elapsedMs+1100};
  return true;
}
export const beat=625;
export function judge(pattern:string,index:number,key:string,time:number){
  return index<pattern.length && pattern[index]===key && Math.abs(time-(4+index)*beat)<=215;
}
