import {cheerFrame,reactionFrame,stroke,type Pulse} from './living.js';
import {windup} from '../sim/enemies.js';
import {fighters} from '../sim/foes.js';
import type {Actor} from '../sim/types.js';

export const sheets=['polly','react','band','strike','crew','vice','axel','vale','ylva','bouncer','rook','visitors'];
export function pose(a:Actor,age:number,music?:Pulse,win=false) {
  const row=['POLLY','GLAM','PUNK','PROG'].indexOf(a.kind)*4;
  const pick=(sheet:string,frame:number,x=0,y=0)=>({sheet,frame,x:x*a.facing,y});
  if(a.foe){
    const f=a.foe,id=f.id,c=fighters[id],sheet='foe-'+id;
    const t=a.archetypeTimerMs;
    if(a.state==='KO')return pick(sheet,7);
    if(a.state==='HURT'||a.state==='KNOCKBACK')return pick(sheet,6,-6);
    if(a.state==='THREATEN')return pick(sheet,4,-6*t/f.wind,id==='saw'?Math.sin(t*.16)*2:0);
    if(a.state==='ATTACK'){
      const u=t/c.active;
      const pulse=id==='surgeon'||id==='shred'?3:id==='berserker'?2:1;
      const v=u*pulse%1;
      const lift=id==='leopard'?47*Math.sin(Math.PI*Math.min(1,u*1.5)):
        id==='crust'||id==='skater'?24*Math.sin(u*Math.PI):id==='witch'?13*Math.sin(u*Math.PI):0;
      return pick(sheet,pulse>1&&v>.71?4:5,(id==='ratchet'?18:8)*Math.sin(v*Math.PI),-lift);
    }
    if(a.state==='APPROACH'||a.state==='ALIGN'){
      const stride=age*c.speed/18200;
      return pick(sheet,[1,2,3,2][Math.floor(stride)%4],0,id==='skater'?0:-3*Math.sin(Math.PI*stride)**2);
    }
    return pick(sheet,0,0,-Math.sin(age/192)*1.5);
  }
  if(a.boss){
    const sheet=a.ylva?'ylva':a.vale?'vale':a.axel?'axel':a.vice?'vice':'bouncer';
    const t=a.archetypeTimerMs;
    if(a.state==='THREATEN'){
      const load=a.vice?Math.min(1,age/620):Math.min(1,t/windup(a));
      return pick(sheet,4,-12*load,3*load);
    }
    if(a.state==='ATTACK')return pick(sheet,5,16-7*Math.min(t/120,1),a.axel?-3*Math.sin(t/33):0);
    if(a.state==='RECOVER')return pick(sheet,t<110?5:0,9*Math.max(0,1-t/125));
    const walk=a.state==='APPROACH'||a.state==='ALIGN';
    return pick(sheet,a.state==='KO'?7:a.state==='HURT'||a.state==='KNOCKBACK'?6:walk?[1,2,3,2][Math.floor(age/116)%4]:0,0,walk?-3*Math.sin(age/116*Math.PI)**2:0);
  }
  if(a.state==='KO')return pick('react',row+3);
  if(a.state==='KNOCKBACK'||a.state==='HURT'){
    if(a.kind==='POLLY')return pick('living',reactionFrame('polly',age),-9*Math.sin(Math.PI*Math.min(1,age/240)));
    if(a.state==='KNOCKBACK'&&a.archetypeTimerMs>100){
      return pick('react',row+(a.archetypeTimerMs<185?3:2));
    }
    const lean=Math.min(1,age/70)*Math.max(0,1-age/215);
    return pick('react',row+(age<102?1:2),-16*lean);
  }
  if(a.kind==='POLLY'){
    if(win||a.performance?.victory)return pick('living',cheerFrame('polly',music?.beat??age/625));
    if(a.performance?.dodge){
      const u=1-a.performance.dodge/180;
      return pick('polly',[5,7,5,4][Math.floor(u*4)],0,-5*Math.sin(u*Math.PI));
    }
    const atk=a.attack;
    if(atk){
      const def=atk.definition;
      const heavy=def.id==='HEAVY';
      const t=atk.elapsedMs-def.startupMs;
      if(atk.special==='counter')return pick('polly',t<0?5:t<def.activeMs?(heavy?14:10):8,t<0?0:t<def.activeMs?36:7);
      if(atk.special==='sweep')return pick('polly',t< -55?5:t<0?7:t<def.activeMs?11:8,t<0?-5:13,t>=0&&t<def.activeMs?-9:0);
      if(heavy){
        const slam=atk.special==='breakdown';
        const frame=t<0?Math.floor(5*atk.elapsedMs/def.startupMs):
          t<def.activeMs?5:6+Math.min(1,Math.floor(2*(t-def.activeMs)/def.recoveryMs));
        const drive=t<0?-10*atk.elapsedMs/def.startupMs:
          (slam?26:16)*Math.max(0,1-Math.max(0,t-def.activeMs)/def.recoveryMs);
        return pick('fullmotion',frame,drive,slam&&t<0?-14*Math.sin(Math.PI*atk.elapsedMs/def.startupMs):0);
      }
      if(t<0){
        const load=atk.elapsedMs/def.startupMs;
        return pick('polly',8,-(def.id==='L2'?9:5)*load,3*load);
      }
      const back=t-def.activeMs;
      if(back<0){
        const index=def.id==='L1'?9:def.id==='L2'?10:11;
        const arc=Math.sin(Math.PI*t/def.activeMs);
        return pick('polly',index,8+5*arc,index===11?-10*arc:-2*arc);
      }
      return pick('polly',back<65?8:12);
    }

    const speed=Math.hypot(a.velocity.x,a.velocity.y);
    if(speed>1){
      const run=speed>185;
      const cycle=age/(run?88:123),frame=Math.floor(cycle)%4;
      return pick(run?'polly':'living',(run?4:0)+frame,0,Math.round(-(run?12:3)*Math.sin(cycle*Math.PI/2)**2));
    }
    if(music)return pick('living',stroke('polly',music));
    return pick('polly',12,0,Math.round(1.35*Math.sin(age/220)));
  }
  const timer=a.archetypeTimerMs;
  if(a.state==='THREATEN')return pick('strike',row-4,-9*timer/windup(a),3*timer/windup(a));
  if(a.state==='ATTACK'){
    const ram=a.kind==='PUNK';
    const phase=ram?Math.floor(timer/85)%2:timer<32?0:1;
    return pick('strike',row-3+phase,ram?4:10);
  }
  if(a.state==='RECOVER'&&timer<185)return pick('strike',row-1);
  return null;
}
