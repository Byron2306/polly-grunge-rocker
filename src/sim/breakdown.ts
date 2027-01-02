import {supportDamage} from './supportDamage.js';
import {falling} from './foes.js';
import type {Actor,PlayerIntent} from './types.js';
import type {WorldState} from './world.js';
import {guitar,singer} from './stage.js';

export const SLIP=180, REARM=950;
export function performanceState(){
  return {slipUntil:0,victory:false,avoidX:0,avoidY:0,attacker:'',dodge:0,ready:0,dx:0,dy:0,counter:0,lights:0,window:0,hits:0,best:0,
    verdict:'',notice:0,lock:0,show:0,started:0,
    parts:[] as {id:string;at:number;target:string;x:number;y:number;landed:boolean;missed?:boolean}[]};
}
export type PerformanceState=ReturnType<typeof performanceState>;
export function track(p:Actor){return p.performance??=performanceState();}
export function resetChain(p:Actor){
  const f=track(p);
  f.window=f.notice=f.hits=f.lights=f.counter=p.comboIndex=0;
  p.queuedTapMs=p.finishTapMs=undefined;
  p.buffered=undefined;p.queuedLight=false;
}
export function slip(p:Actor,input:PlayerIntent,dt:number){
  const f=track(p);
  for(const k of ['slipUntil','ready','window','counter','notice','lock','show'] as const)f[k]=Math.max(0,f[k]-dt);
  if(!f.window)f.lights=f.hits=0;
  if(input.dodgePressed&&!f.ready&&!p.hitstunMs&&!p.hitstopMs&&(!p.attack||p.attack.phase==='RECOVERY')){
    const norm=Math.hypot(input.moveX,input.moveY);
    f.dx=norm?input.moveX/norm:-p.facing;f.dy=norm?input.moveY/norm:0;
    f.avoidX=p.position.x;f.avoidY=p.position.y;
    f.slipUntil=p.guided?445:SLIP;
    f.ready=p.guided?700:REARM;f.dodge=SLIP;p.invulnerableMs=Math.max(p.invulnerableMs,p.guided?445:SLIP+30);
    p.attack=null;p.state='IDLE';p.queuedLight=false;p.buffered=undefined;
    p.velocity.x=p.velocity.y=0;
  }
  if(!f.dodge)return false;
  const prev=f.dodge;f.dodge=Math.max(0,prev-dt);
  const distance=59*(prev**2-f.dodge**2)/SLIP**2;
  p.position.x+=distance*f.dx;p.position.y+=distance*f.dy;
  p.invulnerableMs=Math.max(0,p.invulnerableMs-dt);
  if(input.lightPressed||input.heavyPressed)p.buffered=input.heavyPressed?'K':'J';
  return true;
}
export function evade(w:WorldState,enemy:Actor){
  const p=w.polly,f=track(p);
  if((!f.dodge&&!f.slipUntil)||f.counter)return;
  f.slipUntil=0;
  f.attacker=enemy.id;f.counter=760;f.verdict='SLIP!   J / K';f.notice=760;
  p.facing=enemy.position.x>=p.position.x?1:-1;
}
export function arm(p:Actor){
  const f=track(p),a=p.attack!;
  if(a.armed)return;
  a.armed=true;
  if(f.counter>0){
    a.special='counter';f.counter=0;
    a.definition={...a.definition,startupMs:75,rangeX:135,laneTolerance:72,damage:a.definition.damage+1.5,hitstopMs:95,knockback:145};
  }else if(f.lights>=2&&a.definition.id==='HEAVY'){
    a.special='breakdown';
    a.definition={...a.definition,damage:a.definition.damage+.8,rangeX:a.definition.rangeX+22,laneTolerance:49,knockback:195,hitstopMs:124};
  }else if(f.lights>=2&&a.definition.id==='L3'){
    a.special='sweep';
    a.definition={...a.definition,rangeX:77,laneTolerance:51,damage:2.2,knockback:160,hitstopMs:86};
  }
}
export function contact(w:WorldState,e:Actor){
  const p=w.polly,a=p.attack!,f=track(p);
  if(a.hitVictimIds.size!==1)return;
  f.hits++;f.best=Math.max(f.best,f.hits);f.window=1320;
  f.lights=['L1','L2'].includes(a.definition.id)?Math.min(2,f.lights+1):0;
  f.notice=860;
  f.verdict=a.special==='counter'?'RIPOSTE':a.special==='sweep'?'PIT SWEEP':
    a.special==='breakdown'?'BREAKDOWN':f.lights===2?(!w.jax.enabled||f.lock?'J SWEEP  K CRUSH':'J SWEEP   K BAND'):a.definition.id==='HEAVY'?'CRUSH':a.definition.id==='L3'?'KICK':'J FOLLOW UP';
  if(a.special!=='breakdown'||f.lock||!w.jax.enabled||w.gig)return;
  const ids=[w.lineup.drums.id as string];
  if(w.club.bass)ids.push('dex');
  if(guitar(w))ids.push(w.lineup.rhythm);
  if(singer(w))ids.push('finn');
  f.started=w.elapsedMs;f.lock=4900;f.show=1100;
  // A sixteenth at 96 BPM or eighth at 192. Keep the cadence if muted.
  const step=156.25,first=step-((w.songMs??0)%step);
  f.parts=ids.map((id,i)=>({id,at:(first+(first<90?step:0)+i*step)/(w.playRate??1),target:e.id,x:e.position.x,y:e.position.y,landed:false}));
  f.verdict=ids.length===4?'FULL BAND!':'BREAKDOWN!';
  p.invulnerableMs=Math.max(p.invulnerableMs,420);
}
export function answers(w:WorldState){
  const p=w.polly,f=track(p),age=w.elapsedMs-f.started;
  if(!f.show||p.hp<=0||w.club.delay||w.club.finished){if(f.parts.length)f.parts=[];return;}
  for(const q of f.parts){
    if(q.landed)continue;
    const candidates=w.enemies.filter(e=>e.hp>0&&e.invulnerableMs<=0&&!(w.glam?.guard&&e===w.enemies[0])&&Math.hypot(e.position.x-p.position.x,e.position.y-p.position.y)<360);
    const v=candidates.find(e=>e.id===q.target)??candidates.find(e=>e.state==='THREATEN'||e.state==='ATTACK')??
      candidates.sort((a,b)=>Math.hypot(a.position.x-q.x,a.position.y-q.y)-Math.hypot(b.position.x-q.x,b.position.y-q.y))[0];
    if(v){q.x=v.position.x;q.y=v.position.y;q.target=v.id;}
    if(age<q.at)continue;
    q.landed=true;
    if(!v){q.missed=true;continue;}
    const voice=q.id==='finn',damage=q.id==='dex'?.85:voice?.55:q.id==='rook'?1.1:.75;
    if(voice)p.invulnerableMs=Math.max(p.invulnerableMs,550);
    supportDamage(w,v,damage);
    w.tokens.release(v.id);v.tokenOwned=false;
    if(!v.hp)v.state='KO';
    else if(!falling(v)&&(!v.boss||v.state!=='RECOVER')){
      v.state='HURT';v.archetypeTimerMs=0;v.hitstunMs=145;
      v.velocity.x=Math.sign(v.position.x-p.position.x)*(q.id==='dex'?108:34);
    }
    f.hits++;f.best=Math.max(f.best,f.hits);f.window=1320;f.notice=680;
  }
}
