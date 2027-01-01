import type {Actor} from './types.js';
import type {WorldState} from './world.js';
import { INPUT_BUFFER_MS } from './constants.js';

export function readiness(p:Actor){
  const a=p.attack,d=a?.definition;
  const total=d?d.startupMs+d.activeMs+d.recoveryMs:0;
  const left= Math.max(0,total-(a?.elapsedMs??0))+p.hitstopMs+p.hitstunMs;
  const phase=p.state==='KO'?'KO':p.hitstunMs>0?'STUN':p.hitstopMs>0?'IMPACT':
    a?.phase==='STARTUP'?'WIND UP':a?.phase==='ACTIVE'?'STRIKE':a?'RECOVER':'READY';
  return {left,phase,canQueue:left>0&&left<=(p.guided?310:INPUT_BUFFER_MS),progress:total?Math.min(1,(a?.elapsedMs??0)/total):left?0:1};
}

export const COVER_MS=1750, RECHARGE_MS=4400;
export function drummer(){
  return {enabled:false,target:'',until:0,ready:0,uses:0};
}
export function cover(w:WorldState){
  const j=w.jax,p=w.polly,t=w.elapsedMs;
  if(!j.enabled||p.hp<=0)return;
  const live=w.enemies.filter(e=>e.hp>0);
  const held=live.find(e=>e.id===j.target);
  if(!held||t>=j.until)j.target='';
  if(!live.length){j.ready=0;return;}
  if(t<j.ready||live.length<2)return;
  const dist=(a:Actor)=>Math.hypot(a.position.x-p.position.x,a.position.y-p.position.y);
  const close=live.filter(e=>dist(e)<245).sort((a,b)=>dist(a)-dist(b));
  if(close.length<2)return;
  // Leave the nearest rival available for the current combo.
  const other=close.find(e=>e!==close[0]&&e.state!=='HURT'&&e.state!=='KNOCKBACK'&&e.state!=='DOWN'&&e.state!=='GETUP');
  if(!other)return;
  j.target=other.id;j.until=t+COVER_MS;j.ready=t+RECHARGE_MS;j.uses++;
  w.tokens.release(other.id);other.tokenOwned=false;
  other.state='RECOVER';other.archetypeTimerMs=0;
}
