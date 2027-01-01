import type {Prop} from './scenery.js';
import {stageState} from './stage.js';
import type {WorldState} from './world.js';
import {bandState} from './band.js';
import {createEnemy} from './enemies.js';
import {createPolly} from './player.js';
import {createPickup} from './pickups.js';
import {WALKABLE_Y_MIN,WALKABLE_Y_MAX} from './constants.js';

export function follower(x:number,y:number){
  return {x,y,steps:0,walking:false,left:false};
}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
export function follow(f:ReturnType<typeof follower>,w:WorldState,slot:number,dt:number){
  const p=w.polly.position;
  const limit=w.club.inside?905:2535;
  const home=slot===0?100:185;
  const targetX=w.passage?p.x-home:clamp(p.x-home,slot===0?60:48,limit);
  const targetY=clamp(p.y+(slot===1&&p.x<240?65:slot===0?-30:-52),WALKABLE_Y_MIN,WALKABLE_Y_MAX);
  const dx=targetX-f.x,dy=targetY-f.y;
  const gap=Math.hypot(dx,dy);
  f.walking=gap>3;
  if(!f.walking){f.left=p.x<f.x;return;}
  const distance=Math.min(gap,dt*(gap>80?.34:.245));
  f.x+=dx/gap*distance; f.y=clamp(f.y+dy/gap*distance,WALKABLE_Y_MIN,WALKABLE_Y_MAX);
  f.steps+=distance;
  if(Math.abs(dx)>2)f.left=dx<0;
}
export function clubState(){
  return {scenery:{room:-1,props:[] as Prop[]},stage:stageState(),attacks:bandState(),encore:false,inside:false,round:0,delay:0,finished:false,bass:false,groove:0,healUntil:0,
    drummer:follower(60,360),bassist:follower(310,385),lastStrike:null as WorldState['polly']['attack']};
}
export function enterClub(w:WorldState){
  w.club=clubState();
  w.club.inside=true;
  w.club.delay=2200;
  w.sliceComplete=false;
  w.polly=createPolly(); w.polly.position={x:205,y:420};
  w.club.drummer=follower(105,390);
  w.pickups=[createPickup('MIC_STAND',465,435)];
  w.enemies=[]; w.tokens.clear(); w.jax.target='';w.jax.ready=0;
}
export function encore(w:WorldState){
  enterClub(w);
  w.club.encore=true;
  w.club.bass=w.jax.enabled;
  w.polly.position.x=300;
  w.club.drummer=follower(200,390);
  w.club.bassist=follower(115,368);
}
export function clubStep(w:WorldState,dt:number){
  const c=w.club;
  if(w.passage||!c.inside||c.finished||w.polly.hp<=0)return;
  if(c.delay>0){
    c.delay=Math.max(0,c.delay-dt);
    if(c.delay>0)return;
    c.round++;
    const x=w.polly.position.x<480?775:185;
    const side=x>480?1:-1;
    const add=(kind:'GLAM'|'PUNK'|'PROG',dx:number,y:number)=>{
      const e=createEnemy(kind);e.position={x:x+dx*side,y};w.enemies.push(e);return e;
    };
    if(c.encore){
      if(c.round===1){add('GLAM',0,385);add('PUNK',85,465);add('PUNK',-90,420);}
      if(c.round===2){add('PROG',0,365);add('GLAM',100,430);add('PUNK',-105,480);add('GLAM',-175,395);}
      if(c.round===3){
        const boss=add('GLAM',0,420);
        boss.boss=true;boss.hp=boss.maxHp=24;boss.staggerResistance=8;
        add('PUNK',-90,475);add('PROG',100,370);
      }
      return;
    }
    if(c.round===1){add('GLAM',0,375);add('PUNK',70,470);}
    if(c.round===2){add('PROG',0,452);add('GLAM',80,372);add('PUNK',-85,407);}
    if(c.round===3&&c.bass){add('PUNK',0,380);add('PROG',70,455);add('GLAM',-90,425);}
    if(c.round===(c.bass?4:3)){
      if(c.bass){add('PUNK',75,480);add('GLAM',-90,365);}
      const boss=add('GLAM',0,420);
      boss.boss=true;boss.hp=boss.maxHp=18;boss.staggerResistance=7;
    }
    return;
  }
  if(w.enemies.some(e=>e.hp>0))return;
  w.enemies=[];w.tokens.clear();w.jax.target='';w.jax.ready=0;
  if(c.round===(!c.encore&&c.bass?4:3)){c.finished=true;w.sliceComplete=true;return;}
  if(!c.encore&&w.jax.enabled){
    const recruit=['','dex','vix','finn'][c.round];
    if(recruit&&!w.owned.includes(recruit))w.owned.push(recruit);
    c.stage.call=0;c.stage.lights=0;c.stage.answer=0;
  }
  if(!c.encore&&c.round===1&&w.jax.enabled){
    c.bass=true;
    c.bassist=follower(clamp(w.polly.position.x-185,60,900),385);
  }
  c.delay=3200;
  w.polly.hp=Math.min(w.polly.maxHp,w.polly.hp+2);
}
export function groove(w:WorldState,timed:boolean){
  const c=w.club,a=w.polly.attack;
  if(!c.bass||!a?.hitVictimIds.size||a===c.lastStrike||w.polly.hp<=0)return;
  c.lastStrike=a;c.groove+=timed?2:1;
  if(c.groove>=4){
    c.groove=0;
    w.polly.hp=Math.min(w.polly.maxHp,w.polly.hp+1);
    c.healUntil=w.elapsedMs+850;
  }
}
