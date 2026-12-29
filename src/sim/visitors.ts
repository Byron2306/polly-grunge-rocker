import type {WorldState} from './world.js';
import type {PlayerIntent} from './types.js';
import {createEnemy} from './enemies.js';
import {enterClub} from './club.js';

export const gigs={
  rook:{style:'Death Metal',job:'Break two red charges',tip:'Face right. Press K when CHARGE flashes. Stop two rushes.',move:'Twin kick interrupts'},
  sable:{style:'Black Metal',job:'Hold the violet lane',tip:'Keep your boots in the stripe for 5 seconds and land two hits there.',move:'Three tremolo pulses'},
  iris:{style:'Prog',job:'Answer 7 + 7 + 2',tip:'Tap J, J, K on the three gold markers in one bar. Watch the cursor.',move:'Heavy finish on the last accent'}
};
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
  if(a.id==='iris'){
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
