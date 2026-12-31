import type {Pulse} from '../render/living.js';
import type {Pair} from './live.js';
export type Score=Record<string,number[]>;
export type Feature={at:number;end:number;voices?:{id:string;key?:string}[]};
export function attacks(chart:Record<string,[number,...unknown[]][]>){
  const score:Score={};
  for(const [key,notes] of Object.entries(chart))
    score[key]=[...new Set(notes.map(n=>n[0]))].sort((a,b)=>a-b);
  return score;
}
function hit(times:number[],seconds:number){
  let lo=0,hi=times.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(times[mid]<=seconds*32000)lo=mid+1;else hi=mid;
  }
  return lo;
}
// Bar cues are scheduled ahead. Only animate them when the audio starts.
export function pulse(score:Score,pair:Pair,beat:number,seconds:number,now:number,events:Feature[]):Pulse{
  const hits:Record<string,number>={},featured:string[]=[];
  for(const [id,key] of [[pair.kit,pair.kit==='jax'?'drums':pair.kit],[pair.guitar,pair.guitar==='vix'?'guitars':pair.guitar],['polly','lead'],['dex','bass']]){
    if(score[key])hits[id]=hit(score[key],seconds);
  }
  for(const event of events){
    if(now<event.at||now>=event.end)continue;
    for(const {id,key} of event.voices??[]){
      if(!featured.includes(id))featured.push(id);
      hits[id]=key&&score[key]?hit(score[key],now-event.at):0;
    }
  }
  return {beat,hits,featured};
}
