import type {PlayerIntent} from './types.js';
import type {WorldState} from './world.js';
import {startPassage} from './passage.js';

export const yards=['SCRAP ROW','REDLINE RUN','THE FOUNDRY','LAST FREIGHT','THE CHAIN PIT'];
export const story=[
 ['AXEL / You ran when the rig crushed Kit’s hand, Blitz.','BLITZ / I rode with her in the ambulance. You played the encore.','LUX / Boys, the welcoming committee brought tyre irons.'],
 ['BLITZ / Kit says the stage recorder’s still at the mill.','LUX / My insurance specifically excludes you.','BLITZ / Lean into it!','LUX / I AM PHYSICALLY INSIDE YOUR JACKET.'],
 ['LUX / Is that fucking asbestos?', 'BLITZ / That’s atmosphere.', 'LUX / THAT’S MESOTHELIOMA.', 'KIT • TAPE / Axel, kill the lights! The truss is coming down!','AXEL • TAPE / Voss wants this shot. Keep playing.'],
 ['POLLY / Get that tape to Kit before Axel hits the stage.','BLITZ / I never called her after the hospital. What do I say?','LUX / Start with “I’m sorry.” Then shut up and listen.','BLITZ / Since when do you know how to shut up?', 'LUX / I’ve read about it.'],
 ['AXEL / Monolith paid for that silence. How much for yours?','BLITZ / Kit, I let you face them alone. I’m sorry.','KIT / Give me the tape. Then give me four clicks. I wrote this riff.']
];
export const ending=['KIT / Hear that? Left-handed now. Still faster than you.',
 'BLITZ / Can I sit in?    KIT / Only if you can keep up.',
 'LUX / Cute reunion. Why’s Damien Voss sent us separate contracts?'];
export interface Traffic {cleared?:boolean;x:number;y:number;kind:number}
export function rustState(room:number){
  return {ride:room%2===1,time:0,metres:0,speed:0,x:214,y:415,boost:0,ready:0,jump:0,hit:0,
    swing:0,score:0,next:35,count:0,traffic:[] as Traffic[],target:room===1?920:1220};
}
export type Rust=ReturnType<typeof rustState>;
export function jumpCue(r:Rust){
  return !r.jump&&r.traffic.some(o=>!o.cleared&&o.kind!==1&&Math.abs(o.y-r.y)<=34&&
    o.x-r.x>=70&&o.x-r.x<83+r.speed*(o.kind===0?11:8)*.49&&
    (o.kind===0||(!r.boost&&!r.swing)));
}
export function rideStep(w:WorldState,input:PlayerIntent,dt:number){
  const a=w.punk!,r=a.rust!,p=w.polly;
  if(!p.hp||w.passage)return;
  const hard=a.room===3,t=r.time+=dt;
  r.boost=Math.max(0,r.boost-dt);r.ready=Math.max(0,r.ready-dt);
  r.jump=Math.max(0,r.jump-dt);r.swing=Math.max(0,r.swing-dt);
  if(input.heavyPressed&&!r.ready){r.boost=1200;r.ready=4050;}
  if(input.dodgePressed&&!r.jump)r.jump=650;
  if(input.lightPressed&&!r.swing)r.swing=415;
  r.x=Math.min(410,Math.max(105,r.x+input.moveX*dt*.26));
  r.y=Math.min(500,Math.max(346,r.y+input.moveY*dt*.23));
  r.speed=r.boost?66:r.hit>t?25:hard?46:41;
  const d=dt*r.speed/1000;
  r.metres+=d;
  if(r.metres>=r.next&&r.next<r.target-85){
    const n=r.count++,lane=[1,0,2,1,2,0,1,0,2,1,0][n%11];
    r.traffic.push({x:1060,y:350+lane*72,kind:n%3===0?0:2+n%2});
    if(hard&&n%3===1)r.traffic.push({x:1060,y:350+((lane+1)%3)*72,kind:0});
    if(n%4===2)r.traffic.push({x:1170,y:350+((lane+2)%3)*72,kind:1});
    r.next+=hard?52:62;
  }
  for(const o of r.traffic){
    o.x-=d*(o.kind<2?11:8);
    const dx=o.x-r.x;
    if(o.cleared||Math.abs(o.y-r.y)>34||dx< -53||dx>165)continue;
    if(o.kind===1&&dx<70){p.hp=Math.min(p.maxHp,p.hp+2);r.ready=0;o.x=-250;}
    else if(o.kind>=2&&(r.swing>110||r.boost)){r.score++;o.x=-250;}
    // Once the bike clears the front edge, landing over the trailing
    // sprite must not count as a second collision in assisted play.
    else if(p.guided&&dx<83&&o.kind!==1&&r.jump>=90)o.cleared=true;
    else if(!o.cleared&&dx<83&&o.kind!==1&&r.jump<90&&t>=r.hit){
      r.hit=t+1120;o.x=-250;r.boost=0;p.hp=Math.max(0,p.hp-(p.guided?(hard?1.5:1):2));
      if(!p.hp){p.state='KO';return;}
    }
  }
  r.traffic=r.traffic.filter(o=>o.x> -140);
  if(r.metres>=r.target)startPassage(w,hard?'pit':'mill');
}
