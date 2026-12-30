import type {WorldState} from './world.js';
import type {PlayerIntent} from './types.js';
import {createEnemy} from './enemies.js';
import {enterClub} from './club.js';

export const gigs={
  rook:{style:'Death Metal',job:'Break two red charges',tip:'Face right. Press K when CHARGE flashes. Stop two rushes.',move:'Twin kick interrupts'},
  sable:{style:'Black Metal',job:'Hold the violet lane',tip:'Keep your boots in the stripe for 5 seconds and land two hits there.',move:'Three tremolo pulses'},
  blitz:{style:'Thrash',job:'Play the gallop J J K J',tip:'Green is J, gold is K. Missed it? Try the next pass.',move:'Triple gallop'},
  lux:{style:'Glam',job:'Own both spotlights',tip:'Move up into pink and tap J, then down into gold and tap K. Repeat twice total.',move:'Starburst'},
  iris:{style:'Prog',job:'Answer 7 + 7 + 2',tip:'Tap J, J, K on the three gold markers in one bar. Watch the cursor.',move:'Heavy finish on the last accent'}
};
export const gallop=[312.5,625,1250,1875];
export const spotY=(count:number)=>count%2?470:374;
export type Guest=keyof typeof gigs;
export function audition(id:Guest){
  return {id,count:0,hold:0,time:0,cursor:0,bar:-1,blocked:false,done:false,won:false,feedback:'',flash:0};
}
export type Gig=ReturnType<typeof audition>;
export function beginGig(w:WorldState,id:Guest){
  enterClub(w);w.jax.enabled=false;w.club.delay=0;w.pickups=[];
  w.gig=audition(id);w.polly.position={x:350,y:420};
}
function challenger(w:WorldState){
  const a=w.gig!;
  const e=createEnemy(a.id==='rook'?'PUNK':'GLAM');
  e.position={x:510,y:420};
  if(a.id==='rook'){e.state='THREATEN';e.archetypeTimerMs=-600;}
  w.enemies=[e];
}
export function checkContact(w:WorldState,attackState:string){
  const a=w.gig;
  if(!a||a.done)return;
  if(a.id==='rook'&&attackState==='ATTACK'){
    a.count++;a.feedback='CHARGE BROKEN';a.flash=a.time+600;
  }
  if(a.id==='sable'&&Math.abs(w.polly.position.y-420)<=29)a.count++;
}
export function gigStep(w:WorldState,input:PlayerIntent,dt:number,clock?:number){
  const a=w.gig;if(!a||a.done)return;
  a.time+=dt;
  if(a.time<1500)return;
  if(a.id==='lux'){
    if(input.lightPressed||input.heavyPressed){
      const inside=Math.abs(w.polly.position.y-spotY(a.count))<=24;
      const match=a.count%2?input.heavyPressed:input.lightPressed;
      if(inside&&match){a.count++;a.feedback='ENCORE!';}
      else a.feedback=inside?'WRONG KEY':'STEP INTO THE LIGHT';
      a.flash=a.time+320;
    }
    a.won=a.count===4;
  }else if(a.id==='blitz'){
    const ms=clock??a.time,bar=Math.floor(ms/2500);
    if(a.bar!==bar){a.bar=bar;a.count=0;a.blocked=false;}
    a.cursor=ms%2500;
    if(!a.blocked&&(input.lightPressed||input.heavyPressed)){
      const diff=a.cursor-gallop[a.count];
      if(Math.abs(diff)<=150&&(a.count===2?input.heavyPressed:input.lightPressed)){
        a.count++;a.feedback='LOCKED';
      }else{a.blocked=true;a.feedback=Math.abs(diff)<=150?'WRONG KEY':diff<0?'EARLY':'LATE';}
      a.flash=a.time+195;
    }
    a.won=a.count===4;
  }else if(a.id==='iris'){
    const ms=clock??a.time;
    const bar=Math.floor(ms/2500);
    a.cursor=ms%2500;
    if(a.bar!==bar){a.count=0;a.blocked=false;a.bar=bar;}
    if(!a.blocked&&(input.lightPressed||input.heavyPressed)){
      const mark=[0,1093.75,2187.5][a.count];
      const d=a.cursor-mark;
      if(d>=-235&&d<=265&&(a.count===2?input.heavyPressed:input.lightPressed)){
        a.count++;a.feedback='LOCKED';
      }else{
        a.blocked=true;
        a.feedback=d< -235?'EARLY':d>265?'LATE':'WRONG KEY';
      }
      a.flash=a.time+400;
    }
    a.won=a.count===3;
  }else{
    const e=w.enemies[0];
    if(!e)challenger(w);
    else if(e.hp<=0||(a.id==='rook'&&(e.state==='RECOVER'||e.state==='HURT'||e.state==='KNOCKBACK'))){
      w.tokens.release(e.id);w.enemies=[];
      if(a.id==='rook'){w.polly.position={x:350,y:420};w.polly.facing=1;}
    }
    if(a.id==='sable'){
      if(Math.abs(w.polly.position.y-420)<=29)a.hold+=dt;
      else{a.hold=0;a.count=0;}
    }
    a.won=a.count>=2&&(a.id==='rook'||a.hold>=5000);
  }
  if(w.polly.hp<=0)a.won=false;
  a.done=a.won||a.time>=26500||w.polly.hp<=0;
}
