import {pulseWindow} from './coach.js';
import {cast} from './foes.js';
import {createEnemy} from './enemies.js';
import {startPassage} from './passage.js';
import {resetChain} from './breakdown.js';
import type {Actor,PlayerIntent} from './types.js';
import type {WorldState} from './world.js';

export const crypts=['HEARSE ROW','TAPE VAULT','RED CHAPEL','THE BONE ORGAN'];
export const speech=[
  ['ROOK / Hear that kick? My brother Cal used to knock like that.',
   'POLLY / That’s him on the poster. How long’s he been gone?',
   'ROOK / Six years. Vale’s selling tickets to his comeback.',
   'SABLE / Then quit glaring at me and kick the bloody gate in.'],
  ['ROOK / Your name’s on the master. You sold Vale our demo.',
   'SABLE / I sold him my guitar to pay for the funeral.',
   'ROOK / You told me you hated that guitar.',
   'SABLE / I lied. Find the reel with the blue leader.'],
  ['CAL • TAPE / Little brother. Leave one bar empty for me.',
   'ROOK / I filled it with a blast. I couldn’t stand the quiet.',
   'SABLE / And I buried it under a tremolo. We’re both idiots.',
   'POLLY / Let’s put it back. Rook, count us in.'],
  ['VALE / Monolith owns every sound Cal made in this room.',
   'ROOK / He used to knock four times on the wall between our beds.',
   'SABLE / I thought you said death metal didn’t need atmosphere.',
   'ROOK / One bar, corpse paint. Then I’m burying you in kicks.']
];
export const outro=['CAL • TAPE / Still there, little brother?',
  'ROOK / Yeah.   SABLE / So am I.',
  'ROOK / You’re early on the last note.   SABLE / You’re slow.',
  'POLLY / Voss signed the transfer. Where’s he taking the other reels?'];
export const lineMs=2980;
export const patterns=['JJKJ','KKJK','JKJK'];
export function ossuary(){
  return {cycle:0,mark:0,ward:0,broken:0,link:0,until:0,reply:0,seen:undefined as Actor['attack']|undefined,
    index:0,round:0,errors:0,perfect:0,notice:'',fade:0,cue:'' as ''|'kit'|'guitar'|'duet'|'trade'};
}
function tell(w:WorldState,text:string){
  const d=w.punk!.death!;
  d.notice=text;d.fade=w.elapsedMs+1550;
}
function knock(w:WorldState,input:PlayerIntent,dt:number){
  const a=w.punk!,d=a.death!;
  if(d.round===3){
    if(w.elapsedMs>d.fade)startPassage(w,'organ');
    return;
  }
  d.cycle+=dt;
  const key=input.lightPressed?'J':input.heavyPressed?'K':'';
  if(!key)return;
  if(patterns[d.round][d.index]!==key){
    d.errors++;tell(w,'MISSED   /   TRY THE LIT NOTE AGAIN');return;
  }
  const clock=w.songMs??d.cycle;
  const onBeat=w.polly.guided?pulseWindow(clock).on:Math.abs(clock-Math.round(clock/312.5)*312.5)<85;
  if(onBeat)d.perfect++;
  d.fade=0;
  if(++d.index===4){
    d.index=0;
    d.cue=(['kit','guitar','duet'] as const)[d.round++];
    tell(w,['ROOK / There. Too fast for you?','SABLE / I had time to tune.','FOUR KNOCKS   /   '+d.perfect+' ON BEAT   •   BLACK ICE'][d.round-1]);
    if(d.round===3)d.fade=w.elapsedMs+4700;
  }
}
export function deathStep(w:WorldState,input:PlayerIntent,dt:number){
  const a=w.punk!,d=a.death!,p=w.polly,c=w.club;
  if(c.finished||w.passage||p.hp<=0)return;
  if(c.delay){
    c.delay=input.interactPressed?0:Math.max(0,c.delay-dt);
    if(c.delay)return;
    if(a.room===2)return;
    const pack=([['PUNK','PROG'],['PROG','GLAM','PUNK'],[],['PUNK','PROG']] as const)[a.room];
    pack.forEach((kind,i)=>{
      const e=createEnemy(kind);
      e.position={x:660+97*i,y:[420,360,470][i]};
      e.boss=e.vale=a.room===3&&i===0;
      e.hp=e.maxHp=e.boss?48:i?6:a.room?13:10;
      if(!e.vale)cast(e,i===1?'surgeon':i?'butcher':a.room?'crusher':'butcher');
      w.enemies.push(e);
    });
    if(a.room===3)d.ward=2;
  }
  if(a.room===2){knock(w,input,dt);return;}
  const time=w.elapsedMs;
  if(!d.ward&&!w.enemies.some(e=>e.hp>0)){
    if(a.room===3){c.finished=w.sliceComplete=true;a.clock=time;d.cue='trade';}
    else startPassage(w,a.room?'chapel':'vault');
    return;
  }
  const boss=w.enemies[0],attack=p.attack;
  if(d.link&&d.until<time)d.link=0;
  if(attack&&attack!==d.seen&&attack.hitVictimIds.size){
    d.seen=attack;
    const hand=attack.definition.id==='HEAVY'?2:1;
    if(d.link&&d.link!==hand){
      d.link=0;d.broken++;d.reply=time+2000;d.cue='duet';
      if(d.ward)d.ward--;
      a.lane=0;d.mark=0;
      if(boss.hp>0)boss.hp=Math.max(1,boss.hp-3);
      p.invulnerableMs=Math.max(p.invulnerableMs,540);
      p.hp=Math.min(p.maxHp,p.hp+1);
      tell(w,d.ward?'FIRST SEAL BROKEN   /   ANSWER AGAIN':d.broken===2?'SABLE / You left me space.   ROOK / Don’t get used to it.':'BLACK ICE   /   +1 HP   •   WAVE CUT');
    }else{
      d.link=hand;d.until=time+4300;
      if(time>=d.reply){d.cue=hand===1?'kit':'guitar';d.reply=time+1300;}
    }
  }
  // Each seal holds Vale above a health threshold. The next answer frees it.
  if(d.ward&&boss.hp<d.ward*12){
    boss.hp=d.ward*12;
    if(boss.state==='KO'){boss.state='RECOVER';boss.archetypeTimerMs=0;}
  }
  d.cycle+=dt;
  const period=a.room===3&&boss.hp<=24?2500:5000;
  const phase=(w.songMs??d.cycle)%period;
  if(!d.mark&&time>d.reply&&phase>period-1100&&phase<period-900){
    d.mark=time+(period-phase)/(w.playRate??1);a.lane=p.position.y;
  }
  if(d.mark&&time>=d.mark){
    const inLane=Math.abs(p.position.y-a.lane)<32;
    const struck=a.room===1?!inLane:inLane;
    if(struck&&p.invulnerableMs<=0&&!p.performance?.dodge){
      resetChain(p);p.hp=Math.max(0,p.hp-(a.patch?1:2));p.hitstunMs=180;
      p.attack=null;p.state=p.hp?'HURT':'KO';p.invulnerableMs=520;
    }else if(!struck&&a.room===1)p.hp=Math.min(p.maxHp,p.hp+1);
    a.lane=d.mark=0;
  }
}
