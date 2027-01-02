import {supportDamage} from './supportDamage.js';
import type {Learning} from './learning.js';
import type {WorldState} from './world.js';

export const genres=['Punk','Death','Black','Prog','Thrash','Glam','Grunge'] as const;
export type Genre=typeof genres[number];
export const home:Record<string,Genre>={jax:'Punk',rook:'Death',sable:'Black',iris:'Prog',blitz:'Thrash',lux:'Glam',polly:'Grunge',vix:'Grunge',dex:'Death',finn:'Glam'};
export const techniques=['Pit shove','Double strike','Cold snap','Countertime','Chain hit','Spotlight','Feedback'];
export const rhythms=['JJJK','KKJK','JKKJ','JKKK','JJKJ','KJKJ','JKJK'];
export const phrases=['Base part','Accent','Offbeat reply','Break fill','Counterline','Full flourish'];
export const score=(l:Learning,id:string,g:Genre)=>l.genres[id+'/'+g]??0;
export const tier=(value:number)=>Math.min(5,Math.floor(value/20));
export function study(l:Learning,id:string,g:Genre,amount:number){
  const n=Math.min(100,score(l,id,g)+amount);
  return {...l,genres:{...l.genres,[id+'/'+g]:n}};
}
export function strongest(l:Learning,id:string){
  const focus=l.focus[id];
  let g=focus??home[id]??'Grunge';
  if(!focus)for(const choice of genres)if(score(l,id,choice)>score(l,id,g))g=choice;
  return {genre:g,level:tier(score(l,id,g))};
}
export function lineUp(w:WorldState){
  return ['polly',...(w.jax.enabled?[w.lineup.drums.id]:[]),...(w.club.bass?['dex',w.lineup.rhythm,'finn'].filter(id=>w.owned.includes(id)):[])];
}
// A successful heavy after the band answers rotates the featured musician.
export function flourish(w:WorldState){
  const l=w.musicSkills,p=w.polly,s=w.club.stage;
  if(!l||s.featureAt>w.elapsedMs)return;
  const ready=lineUp(w).map(id=>({id,...strongest(l,id)})).filter(x=>x.level);
  if(!ready.length)return;
  const {genre,level,id}=ready[s.featureIndex++%ready.length];
  const foes=w.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.abs(a.position.x-p.position.x)-Math.abs(b.position.x-p.position.x));
  if(!foes.length)return;
  const power=.25*level;
  const hit=(e:typeof foes[number],damage:number)=>{
    supportDamage(w,e,damage);
    if(!e.hp){e.state='KO';e.tokenOwned=false;w.tokens.release(e.id);}
  };
  const first=foes[0];
  if(genre==='Punk'){
    if(!first.boss)first.position.x+=Math.sign(first.position.x-p.position.x)*(24+level*9);
    hit(first,power);
  }else if(genre==='Death'){hit(first,power+.5);}
  else if(genre==='Black'){
    if(!first.boss){w.tokens.release(first.id);first.tokenOwned=false;first.state='HURT';first.archetypeTimerMs=-level*65;}
    hit(first,power);
  }else if(genre==='Prog')p.invulnerableMs=Math.max(p.invulnerableMs,850+level*150);
  else if(genre==='Thrash')foes.slice(0,1+Math.ceil(level/2)).forEach(e=>hit(e,power));
  else if(genre==='Glam')p.hp=Math.min(p.maxHp,p.hp+power);
  else for(const e of foes)if(Math.abs(e.position.y-p.position.y)<32+level*7)hit(e,power);
  // Higher ranks retain each prior unlock.
  if(level>=2&&first.state==='THREATEN'&&!first.boss){
    w.tokens.release(first.id);first.tokenOwned=false;first.state='RECOVER';first.archetypeTimerMs=0;
  }
  if(level>=3)p.invulnerableMs=Math.max(p.invulnerableMs,1100);
  if(level>=4&&p.hp<p.maxHp*.5)p.hp=Math.min(p.maxHp,p.hp+.75);
  if(level===5)for(const foe of foes)if(foe.hp>0)hit(foe,.5);
  s.featureAt=w.elapsedMs+8000-level*800;
  w.flash={text:id.toUpperCase()+' · '+techniques[genres.indexOf(genre)].toUpperCase()+' '+level,until:w.elapsedMs+1300};
}
