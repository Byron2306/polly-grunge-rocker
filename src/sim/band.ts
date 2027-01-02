import {supportDamage} from './supportDamage.js';
import {falling,braced} from './foes.js';
import {trigger} from './garage.js';
import type {WorldState} from './world.js';

export type Shot={
  target:string; start:number; x:number; y:number; tx:number; ty:number;
  hit:number; ko:boolean; beat?:number; second?:boolean; interrupted?:boolean;
};
function weapon(){
  return {ready:0,shot:null as Shot|null,hits:0,kills:0,interrupts:0,damage:0};
}
export function bandState(){
  return {jax:weapon(),bass:weapon()};
}
export const WINDUP=230, CONTACT=560;
export function bandStep(w:WorldState){
  const now=w.elapsedMs;
  const live=w.enemies.filter(e=>e.hp>0);
  for(const name of ['jax','bass'] as const){
    const gun=w.club.attacks[name];
    const bass=name==='bass';
    const blitz=!bass&&w.lineup.drums.id==='blitz';
    const rook=!bass&&w.lineup.drums.id==='rook';
    const f=bass?w.club.bassist:w.club.drummer;
    if(!w.jax.enabled||(bass&&!w.club.bass)||w.polly.hp<=0){gun.shot=null;continue;}
    const s=gun.shot;
    if(s){
      const age=now-s.start;
      if(blitz&&s.hit&&(s.beat??1)<3&&age>=CONTACT+65){
        const targets=live.filter(e=>e.hp>0&&Math.hypot(e.position.x-f.x,e.position.y-f.y)<575);
        const next=targets.find(e=>e.id!==s.target)??targets[0];
        gun.shot=next?{target:next.id,beat:(s.beat??1)+1,start:now-CONTACT+125,x:f.x,y:f.y-62,tx:next.position.x,ty:next.position.y-68,hit:0,ko:false}:null;
        continue;
      }
      if(rook&&s.hit&&!s.ko&&!s.second&&age>=CONTACT+110){
        const alternatives=live.filter(e=>e.id!==s.target&&e.hp>0&&Math.hypot(e.position.x-f.x,e.position.y-f.y)<575);
        const next=alternatives.find(e=>e.state==='THREATEN'||e.state==='ATTACK')??live.find(e=>e.id===s.target&&e.hp>0);
        if(next)gun.shot={target:next.id,start:now-WINDUP,x:f.x,y:f.y-58,tx:next.position.x,ty:next.position.y-68,hit:0,ko:false,second:true};
        else gun.shot=null;
        continue;
      }
      if(s.hit){
        if(age>CONTACT+760)gun.shot=null;
        continue;
      }
      const victim=live.find(e=>e.id===s.target&&e.hp>0);
      if(!victim){gun.shot=null;gun.ready=now+240;continue;}
      s.tx=victim.position.x;s.ty=victim.position.y-68;
      if(age<CONTACT)continue;
      const boost=bass?(gun.hits%3===2&&trigger(w,'dex')):blitz?(s.beat===3&&trigger(w,'blitz')):rook?(s.second&&trigger(w,'rook')):(gun.hits%2===1&&trigger(w,'jax'));
      s.hit=Math.min(victim.hp,(bass?1.5:blitz ? .55 : rook ? .75 : 1)+(boost?(bass?2:blitz?1.5:1):0));
      s.hit=supportDamage(w,victim,s.hit);
      if(!s.hit){gun.shot=null;continue;}
      gun.damage+=s.hit;
      gun.hits++;
      s.ko=victim.hp===0;
      if(s.ko)gun.kills++;
      if(!s.ko&&(falling(victim)||braced(victim)||
        w.polly.guided&&victim.foe?.id==='voss'&&['THREATEN','ATTACK'].includes(victim.state)))continue;
      w.tokens.release(victim.id);victim.tokenOwned=false;
      if(rook&&!s.ko&&victim.boss&&victim.state==='RECOVER')continue;
      if(victim.state==='ATTACK'||victim.state==='THREATEN'){gun.interrupts++;s.interrupted=true;}
      victim.archetypeTimerMs=0;
      victim.state=s.ko?'KO':'HURT';
      if(s.ko&&w.jax.target===victim.id)w.jax.target='';
      continue;
    }
    if(!live.length){gun.ready=0;continue;}
    if(now<gun.ready)continue;
    const p=w.polly.position;
    const distance=(v:typeof p)=>Math.hypot(v.x-p.x,v.y-p.y);
    const near=live.filter(e=>e.hp>0&&distance(e.position)<330&&Math.hypot(e.position.x-f.x,e.position.y-f.y)<575);
    near.sort((a,b)=>distance(a.position)-distance(b.position));
    const target=rook?(near.find(e=>e.state==='THREATEN'||e.state==='ATTACK')??near[0]):bass?near[0]:near.find(e=>e.id===w.jax.target)??near[near.length-1];
    if(!target)continue;
    // Stagger the two instrument cues so both hits are legible.
    const other=w.club.attacks[bass?'jax':'bass'].shot;
    if(other&&now-other.start<720)continue;
    gun.shot={target:target.id,start:now,x:f.x,y:f.y-65,tx:target.position.x,ty:target.position.y-68,hit:0,ko:false};
    gun.ready=now+(bass?4350:w.lineup.drums.cooldown);
  }
}
