import {trigger} from './garage.js';
import type {WorldState} from './world.js';
import type {Actor} from './types.js';

export function stageState(){
  return {pulses:0,nextPulse:0,accent:-1,weakUntil:0,riff:false,reply:false,lights:0,nextLight:0,last:null as Actor['attack'],
    strum:0,call:0,answer:0,lane:0,burst:0,shout:0,bonus:0,
    guitarHits:0,interrupts:0};
}
export function guitar(w:WorldState){return w.club.bass&&!w.club.encore&&w.owned.includes(w.lineup.rhythm);}
export function singer(w:WorldState){return w.club.bass&&!w.club.encore&&w.owned.includes('finn');}
export function stageStep(w:WorldState){
  const c=w.club,p=w.polly,t=w.elapsedMs,s=c.stage;
  if(!c.inside||c.delay||c.finished||c.encore||!c.bass||p.hp<=0)return;
  const live=w.enemies.filter(e=>e.hp>0);
  if(!live.length)return;
  const attack=p.attack;
  const landed=!!attack?.hitVictimIds.size&&s.last!==attack;
  if(landed)s.last=attack;
  let riff=false,reply=false;
  if(t>s.nextLight)s.lights=0;
  if(landed&&attack?.definition.id.startsWith('L')){
    s.nextLight=t+1900;
    if(++s.lights===2){s.lights=0;s.riff=riff=true;}
  }
  if(c.round>=3&&t>=s.call){
    s.call=t+5200;s.answer=t+2450;
  }
  if(landed&&attack?.definition.id==='HEAVY'&&t<s.answer){
    s.answer=0;s.reply=reply=true;
  }
  if(riff||reply){
    s.bonus=t+900;
    p.invulnerableMs=Math.max(p.invulnerableMs,750);
  }
  const interrupt=(e:Actor,damage:number)=>{
    w.tokens.release(e.id);e.tokenOwned=false;
    e.hp=Math.max(0,Math.round((e.hp-damage)*100)/100);
    if(!e.hp)e.state='KO';
    else if(!e.boss||e.state!=='RECOVER'){
      e.state='HURT';e.archetypeTimerMs=0;
    }
  };
  if(guitar(w)&&w.lineup.rhythm==='iris'){
    const clock=w.songMs??t,bar=Math.floor(clock/2500);
    if(clock%2500>=2187.5&&s.accent!==bar){
      s.accent=bar;s.weakUntil=t+(trigger(w,'iris')?1900:1200);
    }
    if(s.weakUntil>t&&landed&&attack?.definition.id==='HEAVY'){
      for(const e of live.filter(e=>attack.hitVictimIds.has(e.id))){
        interrupt(e,2.25);s.guitarHits++;s.lane=e.position.y;s.burst=t+500;
      }
      s.weakUntil=0;
    }
  }else if(guitar(w)&&w.lineup.rhythm==='sable'){
    if(t>=s.strum&&live.some(e=>Math.abs(e.position.y-p.position.y)<32)){
      s.lane=p.position.y;s.pulses=trigger(w,'sable')?4:3;s.nextPulse=t;s.strum=t+4500;
    }
    if(s.pulses>0&&t>=s.nextPulse){
      s.pulses--;s.nextPulse=t+440;s.burst=t+380;
      for(const e of live.filter(e=>Math.abs(e.position.y-s.lane)<32)){
        interrupt(e,.45);s.guitarHits++;
      }
    }
  }else if(guitar(w)&&(t>=s.strum||riff)){
    const near=live.filter(e=>Math.abs(e.position.y-p.position.y)<36&&Math.abs(e.position.x-p.position.x)<300);
    if(near.length){
      s.lane=p.position.y;s.burst=t+500;s.strum=t+5400;
      for(const e of near){interrupt(e,riff?(trigger(w,'vix')?2.25:1.25):.75);s.guitarHits++;}
    }
  }
  if(singer(w)){
    const danger=live.filter(e=>e.hp>0&&(e.state==='ATTACK'||e.state==='THREATEN'));
    if(reply||(danger.length&&t>=s.shout+5500)){
      s.shout=t;
      for(const e of reply?live.filter(e=>e.hp>0):danger){
        interrupt(e,reply?(trigger(w,'finn')?2:1):.25);s.interrupts++;
      }
    }
  }
}
