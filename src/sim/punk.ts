import {sideStep} from './bSides.js';
import {meridian,scenes,lineTime} from './meridian.js';
import {capital,script,beatLine} from './capital.js';
import {cast} from './foes.js';
import {frost,lines,speechMs} from './frost.js';
import {ossuary,lineMs} from './ossuary.js';
import {rustState,story,type Rust} from './rust.js';
import {evade,resetChain} from './breakdown.js';
import {enterClub,follower} from './club.js';
import {createEnemy} from './enemies.js';
import {startPassage} from './passage.js';
import type {Save} from './profile.js';
import {loadout} from './roster.js';
import type {WorldState} from './world.js';

export const stops=['PASTE-UP ROW','THE BOWL','UNIT 13'];
export const dialogue=[
  'JAX / We built an all-ages room. Ratchet put a price on the door.',
  'JAX / I took his gig money. These kids had to listen from the fence.',
  'RATCHET / You signed the deal, Jax.   JAX / Then I’ll tear it up.',
  'JAX / This one’s for the kids outside. Every cent buys them a kit.'
];
export function beginPunk(w:WorldState,s:Save,room:number,practice=false,side=false,district:boolean|'noise'|'seven'|'pines'|'punk'|'marrow'|'rust'='punk'){
  enterClub(w);
  w.owned=s.roster.slice(1);
  w.lineup=loadout([s.seats.drums],s.seats.rhythm);
  w.workshop=s.workshop;
  w.jax.enabled=w.club.bass=true;
  w.club.bassist=follower(65,475);
  w.club.round=4;
  w.punk={capital:district==='noise'?capital(room>=2?s.road.masters:0):undefined,prog:district==='seven'?meridian():undefined,winter:district==='pines'?frost(room>=3?s.road.encore:0):undefined,death:district==='marrow'?ossuary():undefined,rust:district==='rust'||district===true?rustState(room):undefined,room,practice,side,amp:true,clock:0,lane:0,blast:0,interrupt:0,
    ally:s.road.benefit&&s.seats.drums==='jax',patch:s.road.patch};
  preparePunk(w);
}
export interface Punk {
  secret?:number;pollyHit?:boolean;
  capital?:ReturnType<typeof capital>;prog?:ReturnType<typeof meridian>;winter?:ReturnType<typeof frost>;death?:ReturnType<typeof ossuary>;rust?:Rust;
  room:number;practice:boolean;side:boolean;amp:boolean;clock:number;lane:number;
  blast:number;interrupt:number;ally:boolean;patch:boolean;
}
export function preparePunk(w:WorldState){
  const a=w.punk!,p=w.polly;
  w.enemies=[];w.tokens.clear();w.jax.target='';
  w.pickups=[];p.heldPickupId=null;
  w.club.delay=4200;
  if(a.capital){a.capital=capital(a.capital.choice);w.club.delay=script[a.room].length*beatLine;}
  if(a.prog){a.prog=meridian();w.club.delay=scenes[a.room].length*lineTime;}
  if(a.winter){
    a.winter=frost(a.winter.choice);
    w.club.delay=lines[a.room].length*speechMs;
  }
  if(a.death){
    a.death=ossuary();
    w.club.delay=lineMs*4;
  }
  if(a.rust){
    a.rust=rustState(a.room);
    w.club.delay=a.rust.ride?0:story[a.room].length*2550;
  }
  w.club.stage.duelUntil=w.club.stage.duelReady=w.club.stage.lights=0;
  p.position={x:220,y:420};p.facing=1;p.state='IDLE';p.attack=null;
  p.hp=p.maxHp;p.invulnerableMs=p.hitstunMs=0;
  a.amp=!a.capital&&!a.prog&&!a.death&&!a.winter;a.lane=a.blast=a.interrupt=a.clock=0;
}
export function punkStep(w:WorldState,dt:number){
  const a=w.punk!,p=w.polly,c=w.club;
  if(a.rust?.ride||c.finished||p.hp<=0||w.passage)return;
  if(a.secret!==undefined)return sideStep(w,a.secret,dt);
  if(c.delay){
    c.delay=Math.max(0,c.delay-dt);
    if(c.delay)return;
    for(let i=0;i<(a.side||a.rust&&a.room===2?3:2);i++){
      const e=createEnemy(i===1&&(a.room===1||a.rust)?'PROG':a.rust&&i===2?'GLAM':'PUNK');
      e.position={x:690+i*95,y:[420,370,462][i]};
      e.boss=!i&&a.room===(a.rust?4:2);
      if(e.boss&&a.rust)e.axel=true;
      e.hp=e.maxHp=i?6:a.rust?[12,0,15,0,42][a.room]:a.side?14:[10,15,32][a.room];
      if(!e.axel)cast(e,a.rust?(i===2?'shred':i?'biker':a.room?'saw':'shred'):e.boss?'ratchet':i===2?'crust':i?a.room?'skater':'chain':a.room?'chain':'crust');
      w.enemies.push(e);
    }
  }
  if(!w.enemies.some(e=>e.hp>0)){
    if(a.side||a.room===(a.rust?4:2)){a.clock=w.elapsedMs;c.finished=w.sliceComplete=true;return;}
    startPassage(w,a.rust?(a.room?'freight':'redline'):a.room===0?'park':'warehouse');return;
  }
  const time=w.elapsedMs;
  if(a.rust&&a.room===2&&a.amp){
    for(const actor of [p,...w.enemies]){
      if(Math.abs(actor.position.y-420)<28)
        actor.position.x=Math.max(50,actor.position.x-dt*.083);
    }
  }
  const hit=p.attack?.phase==='ACTIVE'&&p.attack.definition.id==='HEAVY';
  if(a.amp&&hit&&Math.abs(p.position.x-485)<=105&&Math.abs(p.position.y-424)<48){
    a.amp=false;a.lane=0;a.interrupt=time+980;
    for(const e of w.enemies)if(e.hp>0){
      e.hp=Math.max(1,e.hp-3);e.state='KNOCKBACK';e.archetypeTimerMs=0;
    }
    p.hp=Math.min(p.maxHp,p.hp+2);
  }
  if(!a.room)return;
  const boss=w.enemies[0];
  const period=boss.boss&&boss.hp<=boss.maxHp/2?2500:5000;
  a.clock=w.songMs??a.clock+dt;
  const phase=a.clock%period;
  if(!a.lane&&phase>=period-938&&phase<period-730&&a.interrupt<time)a.lane=p.position.y;
  if(a.lane&&!a.blast&&hit&&p.attack!.hitVictimIds.size){
    a.interrupt=time+740;a.lane=0;
    if(a.ally)p.hp=Math.min(p.maxHp,p.hp+1);
  }
  if(a.lane&&phase<period-938&&!a.blast){
    if(phase<300){
      a.blast=time+220;
      if(p.performance?.dodge&&Math.min(Math.abs(p.position.y-a.lane),Math.abs(p.performance.avoidY-a.lane))<30)evade(w,boss);
      if(Math.abs(p.position.y-a.lane)<30&&p.invulnerableMs<=0){
        resetChain(p);
        p.hp=Math.max(0,p.hp-(a.patch?1:2));p.invulnerableMs=500;
        p.attack=null;p.state=p.hp?'HURT':'KO';p.hitstunMs=200;
      }
    }else a.lane=0;
  }
  if(a.blast&&time>a.blast){a.blast=a.lane=0;}
}
