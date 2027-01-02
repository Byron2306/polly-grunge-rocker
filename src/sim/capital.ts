import {createEnemy} from './enemies.js';
import {cast,type FoeId} from './foes.js';
import {startPassage} from './passage.js';
import type {PlayerIntent} from './types.js';
import type {WorldState} from './world.js';

export const venues=['ROYAL MILE','MASTER VAULT','CHANNEL ZERO','DAWN STAGE'];
export const script=[
  ['VOSS • TV / Good evening, capital. Meet the thieves who stole your music.',
   'POLLY / He used my school photo.   JAX / That fringe was a crime.',
   'LUX / Those cameras go straight to his studio. Smile, Blitz.',
   'BLITZ / Which finger do I smile with?'],
  ['DEX / Vault’s open. Look at the dates on these reels.',
   'ROOK / Cal’s first take. Before the funeral. Before the splice.',
   'SABLE / I can hear him asking if we want tea.',
   'POLLY / We can air the takes they cleared, or send the tapes home.',
   'ROOK / Keep the bit about tea for us.'],
  ['FINN / We’ve got a camera. We need a transmitter.',
   'IRIS / See the red tally light? Hold the shot until it goes gold.',
   'JAX / All the kids from Unit 13 are watching.',
   'POLLY / Then let’s give them the best seats in the house.'],
  ['VOSS / First rule of this business. Whoever owns the mic owns the room.',
   'POLLY / My first gig paid half the rent. You took a cut of that too.',
   'VOSS / I gave you a stage.   POLLY / You gave us a bill.',
   'VOSS / Kill the feed.',
   'JAX / Polly? The crowd’s counting us in.']
];
export const beatLine=2800;
export const endings=[
  ['FINN / Every station’s playing the takes. Names first, just like Iris said.',
   'ROOK / Hear that space before the snare? That’s Cal letting me catch up.'],
  ['DEX / The last courier’s gone. Every reel goes home tonight.',
   'SABLE / No backing track.   ROOK / Good. I know my brother’s part.']
];
export const credits=['VOSS / You can’t play here again.   POLLY / We’re booked elsewhere.',
  'JAX / Unit 13. All ages. No cover charge.',
  'LUX / I’m riding with Blitz.   BLITZ / You’re buying the petrol.',
  'IRIS / Who gets the last note?   POLLY / Let them sing it.',
  'GAME DESIGN  •  BYRON     +     MUSIC  •  SONORIS',
  'BUILT WITH PHASER  •  PHASER STUDIO INC.',
  'POLLY GRUNGE ROCKER    ★    END OF THE WORLD TOUR'];
export const shots=[[690,465],[318,378],[518,429]];
export const voices=['VIX','JAX','LUX','BLITZ','ROOK','SABLE','IRIS'];
export function capital(choice=0){
  return {choice,decision:0,shot:0,hold:0,finish:0,clock:0,cut:-1,phase:0,voice:-1,notice:'',until:0};
}
const packs:FoeId[][]=[['censor','flashbulb'],['splicer','censor'],['flashbulb','splicer'],['voss']];
export function capitalStep(w:WorldState,input:PlayerIntent,dt:number){
  const a=w.punk!,m=a.capital!,p=w.polly,c=w.club,t=w.elapsedMs;
  if(w.passage||!p.hp)return;
  if(c.finished)return;
  const say=(msg:string)=>{m.notice=msg;m.until=t+1350;};
  m.clock=(w.songMs??m.clock+dt)%80000;
  if(c.delay){
    c.delay=input.interactPressed?0:Math.max(0,c.delay-dt);
    if(c.delay)return;
    packs[a.room].forEach((id,i)=>{
      const e=createEnemy(i?'PROG':'GLAM');
      e.position={x:666+i*138,y:i?373:425};e.boss=id==='voss';
      e.hp=e.maxHp=e.boss?66:i?9:15;cast(e,id);w.enemies.push(e);
    });
    return;
  }
  const alive=w.enemies.some(e=>e.hp>0);
  if(a.room===2&&m.shot<3){
    const [x,y]=shots[m.shot];
    const framed=Math.abs(p.position.x-x)<70&&Math.abs(p.position.y-y)<34;
    m.hold=Math.max(0,m.hold+(framed?dt:-dt*.35));
    if(m.hold>=620){
      m.voice=[1,3,6][m.shot++];m.hold=0;
      p.hp=Math.min(p.maxHp,p.hp+2);
      say('CAMERA '+m.shot+' LIVE    /    '+voices[m.voice]+' JOINS    +2 HP');
    }
    return;
  }
  if(!alive){
    if(a.room===1&&!m.choice){
      if(!m.decision)m.decision=t+650;
      if(t>=m.decision&&(input.lightPressed||input.heavyPressed)){
        m.choice=input.lightPressed?1:2;m.voice=m.choice===1?4:5;
        say(m.choice===1?'ROOK / Roll it. Leave my brother’s name on it.':'SABLE / I’ll take these back to Ylva.');
      }
      return;
    }
    if(m.until>t)return;
    if(a.room===3){c.finished=w.sliceComplete=true;m.finish=t;m.voice=m.choice===1?7:8;}
    else startPassage(w,(['masters','channel','dawn'] as const)[a.room]);
    return;
  }
  if(a.room!==3)return;
  const v=w.enemies[0];
  const phase=v.hp>44?1:v.hp>22?2:3;
  if(phase!==m.phase){
    m.phase=phase;m.voice=[-1,0,2,5][phase];
    say(['','VOSS / Security. Take her off my stage.','VOSS / Cut the guitars!','POLLY / Sing it back!'][phase]);
  }
  // A new call on each two-bar phrase. A late answer never costs progress.
  const phrase=Math.floor(m.clock/2500);
  if(m.cut!==phrase&&m.clock%2500>=1680&&(input.lightPressed||input.heavyPressed)){
    const id=phrase%voices.length;
    if(id%2===0?input.lightPressed:input.heavyPressed){
      m.cut=phrase;m.voice=id;
      w.tokens.release(v.id);v.tokenOwned=false;
      v.hp=Math.max(1,v.hp-3);v.state='HURT';v.archetypeTimerMs=0;v.hitstunMs=430;
      p.hp=Math.min(p.maxHp,p.hp+.6);
      say(voices[id]+'   /   FEED RESTORED   •   VOSS STAGGERED');
    }
  }
}
