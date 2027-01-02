import {grouping} from './seven.js';
import {barTime,bars,type Song} from './chemistry.js';

// The shared transport is in seconds. The two changing meters have different
// bar numbers even when their underlying eighth-note clock is identical.
function starts(song:'seven'|'noise'){
  const out:number[]=[];
  for(let phrase=0;phrase<32;phrase++){
    const groups=song==='seven'?grouping(phrase*2500):phrase>=24&&phrase<28?[7,7,2]:[8,8];
    let t=phrase*2.5;
    for(const n of groups){out.push(t);t+=n*.15625;}
  }
  return out;
}
const cuts={seven:starts('seven'),noise:starts('noise')};
export function barCount(song:Song){
  return song==='seven'||song==='noise'?cuts[song].length:bars(song);
}
export function barAt(song:Song,time:number){
  const t=((time%80)+80)%80;
  if(song!=='seven'&&song!=='noise')return 1+Math.floor(t/barTime(song));
  const next=cuts[song].findIndex(start=>start>t);
  return next<0?cuts[song].length:next;
}
