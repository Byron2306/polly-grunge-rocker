import {grouping} from '../music/seven.js';
import {createEnemy} from './enemies.js';
import {cast,type FoeId} from './foes.js';
import {startPassage} from './passage.js';
import {resetChain} from './breakdown.js';
import type {PlayerIntent} from './types.js';
import type {WorldState} from './world.js';

export const halls=['ZERO HOUR','RELAY ORGAN','THE ORRERY','LAST MOVEMENT'];
export const scenes=[
  ['POLLY / Six reels from Ylva. You said there were seven.',
   'IRIS / Track seven was the click. I played it on a broken watch.',
   'ROOK / You got paid for that?   IRIS / I was eleven.',
   'IRIS / My mother conducted. Voss used the click to line up every take.',
   'POLLY / And he cut the players out of the credits.'],
  ['IRIS / Mum let me sit inside the organ when the hall was empty.',
   'IRIS / Three little knocks, two big ones, then two little ones.',
   'POLLY / A password?   IRIS / How I told her I was still awake.',
   'ROOK / She kept your rhythm in the lock.'],
  ['TAPE • IRIS / Take seven. Cal on the floor tom. Sable on guitar.',
   'TAPE • MAESTRA / Say your own name too, sweetheart.',
   'IRIS / I thought she erased this.',
   'POLLY / The names are on the count-in. Send it to every radio tower.',
   'IRIS / First we need to keep the transmitter alive.'],
  ['MAESTRA / Voss owns the performance. Broadcast it and he owns you.',
   'IRIS / So we only send the count-in. Then we play it ourselves.',
   'MAESTRA / You still rush the seventh beat.',
   'IRIS / You still leave me room for it.',
   'ROOK / Family therapy in eleven-eight. Here we go.']
];
export const finale=['IRIS • AGE 11 / And me. Iris Valez. I made the clock.',
 'MAESTRA / There. Every station in the city. Every name.',
 'IRIS / Mum?   MAESTRA / I’m still awake.',
 'VOSS • ON AIR / You wanted a live audience, Polly? Come to the capital.'];
export const lineTime=2700;
export const password='JJJKKJJ';
export function meridian(){
  return {notes:0,wrong:0,clock:0,cycle:-1,lane:0,lock:false,signal:0,reply:0,finish:0,
    cue:'' as ''|'kit'|'guitar'|'duet',notice:'',until:0};
}
const packs:FoeId[][]=[['dial','prism'],[],['pendulum','prism','dial'],['maestro']];
export function meridianStep(w:WorldState,input:PlayerIntent,dt:number){
  const a=w.punk!,m=a.prog!,p=w.polly,c=w.club,t=w.elapsedMs;
  if(w.passage||c.finished||!p.hp)return;
  const say=(msg:string)=>{m.notice=msg;m.until=t+1150;};
  m.clock=(w.songMs??m.clock+dt)%80000;
  if(c.delay){
    c.delay=input.interactPressed?0:Math.max(0,c.delay-dt);
    if(c.delay)return;
    packs[a.room].forEach((id,i)=>{
      const e=createEnemy(i===0?'GLAM':'PROG');
      e.position={x:668+99*i,y:[419,370,472][i]};e.boss=id==='maestro';
      e.hp=e.maxHp=e.boss?52:i?7:14;cast(e,id);w.enemies.push(e);
    });
    return;
  }
  if(a.room===1){
    if(m.notes===7){
      if(t>=m.reply)startPassage(w,'orrery');
    }else if(input.lightPressed||input.heavyPressed){
      if((input.lightPressed?'J':'K')===password[m.notes]){
        m.notes++;m.wrong=0;
        if(m.notes===7){m.cue='duet';m.reply=t+1550;say('IRIS / Still awake.');}
      }else{m.wrong=t+480;say('ROOK / Keep going. Try that note again.');}
    }
    return;
  }
  const alive=w.enemies.some(e=>e.hp>0);
  if(!alive&&(a.room!==2||m.signal>=3)){
    if(a.room===3){c.finished=w.sliceComplete=true;m.finish=t;}
    else startPassage(w,a.room?'podium':'relay');
    return;
  }
  const phase=m.clock%2500,cycle=Math.floor(m.clock/2500);
  if(m.cycle!==cycle){
    m.cycle=cycle;
    if(m.lock&&phase<350&&Math.abs(p.position.y-m.lane)<27&&p.invulnerableMs<=0&&!p.performance?.dodge){
      resetChain(p);p.hp=Math.max(0,p.hp-(a.patch?1:1.6));p.invulnerableMs=680;
      p.state=p.hp?'HURT':'KO';p.hitstunMs=190;p.attack=null;
    }
    m.lock=false;
  }
  if(a.room===2&&m.signal<3){
    const x=[320,700,490][m.signal],y=[460,378,420][m.signal];
    if(Math.abs(p.position.x-x)<64&&Math.abs(p.position.y-y)<36){
      m.signal++;m.cue=m.signal===3?'duet':'guitar';
      p.hp=Math.min(p.maxHp,p.hp+1);say('TRANSMITTER '+m.signal+'/3   •   +1 HP');
    }
  }
  if(a.room!==3)return;
  const boss=w.enemies[0];
  const split=grouping(m.clock)[0]*156.25;
  if(!m.lock&&phase>=split&&phase<split+260&&t>=m.reply){
    m.lock=true;m.lane=p.position.y;
  }
  if(m.lock&&input.heavyPressed&&phase>=2060){
    m.lock=false;m.reply=t+850;m.cue='duet';boss.hp=Math.max(1,boss.hp-4);
    boss.state='HURT';boss.archetypeTimerMs=0;boss.hitstunMs=470;say('IRIS / That beat is mine.   •   COUNTER');
  }
}
