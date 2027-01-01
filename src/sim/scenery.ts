import type {WorldState} from './world.js';
import {zones} from './foes.js';

export type Prop={x:number;y:number;kind:number;broken?:number;dir:number};
export function roomNumber(w:WorldState){
  return w.punk?.secret??w.punk?.room??w.glam?.room??0;
}
export function furniture(w:WorldState):Prop[]{
  const room=roomNumber(w),a=w.punk;
  if(a?.rust?.ride||a?.winter&&[1,2].includes(room))return [];
  const prop=(x:number,y:number,kind:number):Prop=>({x,y,kind,dir:1});
  if(!w.club.inside)return [prop(365,378,1),prop(798,462,2),prop(1190,389,0),prop(1605,460,1),prop(2140,378,2),prop(2350,462,0)];
  const kinds=a?.secret!==undefined?[[1,0],[2,1],[3,3],[0,2]][room]:
    a?.death||a?.winter?[3,3]:a?.rust?[2,1]:a?.prog||a?.capital?[0,0]:a?[1,2]:[0,1];
  return [prop(310+room*19,room%2?462:380,kinds[0]),prop(803-room*17,room%2?380:462,kinds[1])];
}

// Props never occupy an attack token or count as a combo victim.
export function sceneryStep(w:WorldState){
  const set=w.club.scenery,room=roomNumber(w);
  if(set.room!==room){
    set.room=room;set.props=furniture(w);
  }
  if(w.club.finished||w.passage||w.club.delay>0||w.polly.hp<=0)return;
  const p=w.polly,attack=p.attack;
  for(const item of set.props){
    if(item.broken!==undefined)continue;
    const dx=(item.x-p.position.x)*p.facing;
    let dir=0;
    if(attack?.phase==='ACTIVE'&&(attack.definition.id==='HEAVY'||attack.special)&&
       dx>=-8&&dx<=attack.definition.rangeX+15&&Math.abs(item.y-p.position.y)<=attack.definition.laneTolerance+12)dir=p.facing;
    if(!dir)for(const e of w.enemies){
      if(e.hp<=0)continue;
      if(e.state==='KNOCKBACK'&&Math.abs(e.velocity.x)>20&&Math.abs(e.position.x-item.x)<36&&Math.abs(e.position.y-item.y)<28){
        dir=Math.sign(e.velocity.x);break;
      }
      if(e.boss&&e.foe&&e.state==='ATTACK'&&zones(e).some(z=>Math.abs(item.x-z.x)<z.w&&Math.abs(item.y-z.y)<z.h)){
        dir=e.facing;break;
      }
    }
    if(dir){item.broken=w.elapsedMs;item.dir=dir;}
  }
}
