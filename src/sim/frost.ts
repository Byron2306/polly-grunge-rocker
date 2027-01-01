import {cast} from './foes.js';
import type {WorldState} from './world.js';
import type {PlayerIntent} from './types.js';
import {createEnemy} from './enemies.js';
import {startPassage} from './passage.js';
import {resetChain} from './breakdown.js';

export const places=['NORTHBOUND','MIRROR LAKE','THE BOTHY','ECLIPSE'];
export const lines=[
  ['ROOK / You said the train stopped here.','SABLE / It did. In 1987.',
   'ROOK / Incredible. Even your public transport is dead.',
   'SABLE / That guitar on the station poster. I carved those pines.',
   'POLLY / The one you sold for Cal’s funeral? Who’s playing it?',
   'SABLE / Ylva. My sister. She’s got the rest of the tapes.'],
  ['SABLE / We strung bells across the lake to find home in a whiteout.',
   'ROOK / And if the ice cracks?','SABLE / Try to drown in D minor.',
   'ROOK / See, this is why nobody asks you to write a love song.'],
  ['ROOK / Your guitar’s here. There’s a pawn ticket in the case.',
   'YLVA • TAPE / I bought it back the same day. You never came home.',
   'SABLE / She kept every demo. Even the awful one with the flute.',
   'ROOK / I liked the flute.   SABLE / We take that to our graves.',
   'POLLY / Voss bought the archive. Ylva signed for both of you.',
   'SABLE / We can air our original take, or cut the feed and play it live.'],
  ['YLVA / You walked out. Those royalties kept the roof on this place.',
   'SABLE / You signed my name. Did you ever think to ask me?',
   'YLVA / I rang every night for a year.',
   'SABLE / I know. I let it ring.',
   'ROOK / Want me to count you in?   SABLE / Just stay beside me.']
];
export const endings=[
  ['YLVA / That laugh at the end. I’d forgotten we left it on the reel.',
   'SABLE / They heard us before Voss got to us. Both of us.'],
  ['YLVA / You still leave the second verse open.','SABLE / It was always yours. Get up here.']
];
export const bells=[[395,380],[610,460],[822,393]];
export const speechMs=2760;
export function frost(choice=0){
  return {choice,next:0,elapsed:0,wave:0,edge:0,crossed:false,watch:0,x:0,y:0,burst:0,ready:0,reply:0,flash:0,
    notice:'',until:0,cue:'' as ''|'guitar'|'kit'|'duet'|'trade'};
}
function say(w:WorldState,msg:string){
  const f=w.punk!.winter!;
  f.notice=msg;f.until=w.elapsedMs+1750;
}
function strike(w:WorldState){
  const p=w.polly;
  if(p.invulnerableMs>0||p.performance?.dodge)return false;
  resetChain(p);p.hp=Math.max(0,p.hp-(w.punk!.patch?1:2));p.invulnerableMs=760;
  p.attack=null;p.state=p.hp?'HURT':'KO';p.hitstunMs=200;return true;
}
export function winterStep(w:WorldState,input:PlayerIntent,dt:number){
  const a=w.punk!,f=a.winter!,c=w.club,p=w.polly,t=w.elapsedMs,{x,y}=p.position;
  if(c.finished||w.passage||!p.hp)return;
  if(c.delay){
    c.delay=input.interactPressed?0:Math.max(0,c.delay-dt);
    if(c.delay)return;
    if(a.room===1||a.room===2)return;
    const pack=a.room===3?['GLAM' as const]:['PUNK','PROG','GLAM'] as const;
    pack.forEach((kind,i)=>{
      const e=createEnemy(kind);e.position={x:695+i*96,y:[420,374,469][i]};
      e.boss=e.ylva=a.room===3;e.hp=e.maxHp=e.boss?54:i?7:12;
      if(!e.ylva)cast(e,i===2?'cult':i?'witch':'berserker');
      w.enemies.push(e);
    });
    if(a.room===3){
      f.cue=f.choice===1?'guitar':'duet';
      say(w,f.choice===1?'THE ORIGINAL REEL   /   STAY IN THE AURORA TO HEAL':'LIVE TAKE   /   DODGE THE ECHO TO STUN YLVA');
    }
    return;
  }
  f.elapsed+=dt;
  if(a.room===2){
    if(f.flash){
      if(t>=f.flash)startPassage(w,'eclipse');
    }else if(input.lightPressed||input.heavyPressed){
      f.choice=input.lightPressed?1:2;f.flash=t+3100;
      f.cue=f.choice===1?'guitar':'duet';
    }
    return;
  }
  if(a.room===1){
    if(f.next===bells.length){
      if(t>f.flash)startPassage(w,'bothy');
      return;
    }
    const [bx,by]=bells[f.next];
    if((input.heavyPressed||input.lightPressed)&&Math.abs(bx-x)<74&&Math.abs(by-y)<38){
      f.cue=(['guitar','kit','duet'] as const)[f.next++];
      f.flash=t+1500;f.watch=0;f.ready=t+1900;
      say(w,['SABLE / First bell. Hear it carry?','ROOK / That one’s flat.   SABLE / So’s the lake.','ROOK / I can see a light!'][f.next-1]);
      p.hp=Math.min(p.maxHp,p.hp+2);return;
    }
  }else if(!w.enemies.some(e=>e.hp>0)){
    if(a.room===0)startPassage(w,'lake');
    else{a.clock=t;f.cue='trade';w.sliceComplete=c.finished=true;}
    return;
  }
  // Capture the shadow once. Resolve from simulation time even if audio is paused.
  const period=a.room===3&&w.enemies[0].hp<=27?2500:5000;
  const phase=(w.songMs??f.elapsed)%period;
  if(!f.watch&&phase>=period-1290&&phase<period-950&&t>f.ready){
    f.x=x;f.y=y;f.watch=t+(period-phase)/(w.playRate??1);
  }
  if(f.watch&&t>=f.watch){
    const inside=Math.hypot((x-f.x)/89,(y-f.y)/44)<1;
    f.watch=0;f.burst=t+360;f.ready=t+800;
    if(a.room===3&&f.choice===1){
      if(inside){p.hp=Math.min(p.maxHp,p.hp+2);f.cue='guitar';say(w,'SABLE / Stay in my light.   •   +2 HP');}
    }else if(inside&&!p.performance?.dodge){
      if(strike(w))say(w,a.room===1?'THIN ICE   /   GET CLEAR OF THE CRACKS':'FROSTBITE   /   LEAVE THE RING');
    }else if(a.room===3){
      const boss=w.enemies[0];boss.state='HURT';boss.archetypeTimerMs=0;
      w.tokens.release(boss.id);boss.tokenOwned=false;
      boss.hp=Math.max(1,boss.hp-4);f.cue='duet';
      say(w,'ROOK / That was almost graceful.   •   YLVA −4 HP');
    }
  }
  if(a.room!==3||w.enemies[0].hp>27)return;
  if(!f.reply){
    f.reply=t+2700;
    say(w,'YLVA / Let’s hear your drummer keep up with this.');
    f.cue='trade';
  }
  // The twins of the eclipse cross the stage in alternating directions.
  if(!f.wave&&t>=f.reply){
    f.wave=t;f.edge=f.crossed?1:-1;f.crossed=!f.crossed;
  }
  if(f.wave){
    const age=t-f.wave;
    if(age>2850){f.wave=0;f.reply=t+2400;return;}
    if(age>850&&Math.abs(x-curtainX(f.edge,age))<27){
      if(p.performance?.dodge){
        p.invulnerableMs=Math.max(p.invulnerableMs,340);
        f.cue='kit';say(w,'ROOK / Look at you, dancing to black metal.');
        f.wave=0;f.reply=t+2400;
      }else if(strike(w))say(w,'ECLIPSE   /   DODGE THROUGH THE VEIL');
    }
  }
}
export function curtainX(edge:number,age:number){
  return 480+edge*(480-Math.max(0,age-850)*.48);
}
