import type {Pair} from './live.js';

export const setlist={
  glam:{title:'Glass Crown',bpm:96},
  punk:{title:'No Cover Charge',bpm:192},
  rust:{title:'Industrial Accident',bpm:192},
  noise:{title:'Nobody Owns the Noise',bpm:192},
  seven:{title:'The Seventh Hand',bpm:192},
  pines:{title:'Where the Pines Fall Silent',bpm:192},
  marrow:{title:'Marrow Engine',bpm:192},
  rent:{title:'Rent’s Due',bpm:96},
  backline:{title:'Backline',bpm:96},
  chainsaw:{title:'Chainsaw Diplomacy',bpm:192}
};
export type Song=keyof typeof setlist;
export const bars=(song:Song)=>setlist[song].bpm/3;
export const barTime=(song:Song)=>240/setlist[song].bpm;
export const kits=['jax','rook','blitz'],guitars=['vix','sable','iris','lux'];
export const styles=['Punk','Death','Thrash','Grunge','Black','Prog','Glam'];
export function chemistry(p:Pair){
  const d=kits.indexOf(p.kit),g=guitars.indexOf(p.guitar);
  const feud=(d===1&&g===1)||(d===2&&g===3);
  return {feud,style:styles[d]+(feud?' vs ':' × ')+styles[g+3],
    name:[['Alley Riot','Frostbite','Odd Jobs','Glitter Bomb'],
      ['Grave Shift','Black Ice','Fault Line','Graveyard Prom'],
      ['Pit Crew','Ash Storm','Split Second','Hair War']][d][g]};
}
export type Cue='kit'|'guitar'|'bass'|'lead'|'duet'|'trade';
export const span=2.5;
export type Clip={bank:'breaks'|'rivals';slot:number;strip:number};
export function signature(p:Pair,c:Exclude<Cue,'trade'>):Clip[]{
  const d=kits.indexOf(p.kit),g=guitars.indexOf(p.guitar);
  const clip=(slot:number,strip:number,extra=false):Clip=>({slot,strip,bank:extra?'rivals':'breaks'});
  switch(c){
    case 'kit':return [d===2?clip(0,0,true):clip(d,0)];
    case 'guitar':return [g===3?clip(1,1,true):clip(g+2,1)];
    case 'bass':return [clip(5,2)];
    case 'lead':return [clip(6,3)];
    case 'duet':{
      if(g<3&&d<2)return [clip(7+3*d+g,1),clip(13+3*d+g,0)];
      const slot=2+2*(g===3?3+d:g);
      return [clip(slot,1,true),clip(slot+1,0,true)];
    }
  }
}
export function trading(p:Pair):Exclude<Cue,'trade'>[]{
  return chemistry(p).feud?['kit','guitar','duet']:['guitar','kit','duet'];
}
export function highlight(p:Pair,c:Exclude<Cue,'trade'>){
  return ({kit:p.kit,guitar:p.guitar,bass:'Dex',lead:'Polly',duet:chemistry(p).name})[c].toUpperCase();
}
