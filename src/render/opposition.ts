import type {Actor} from '../sim/types.js';
import {fighters,recoveryMs,groundTime,type FoeId} from '../sim/foes.js';

// Four foot contacts, distance per cycle, spring, anticipation, reach and recoil.
// Contacts are indexed by distance so a stalled fighter never runs in place.
type Style=[string,number,number,number,number,number];
const styles:Record<FoeId,Style>={
  suds:['1832',76,4,.48,12,6], stunt:['1238',84,6,.61,15,10],
  vesper:['1023',72,1,.39,6,8], relay:['1823',64,4,.54,9,9],
  censor:['1283',58,2,.71,7,3], flashbulb:['1328',70,5,.32,5,12],
  splicer:['1823',82,6,.52,14,11], voss:['1203',80,2,.64,10,5],
  dial:['1323',78,3,.58,17,10], prism:['1023',68,2,.41,5,9],
  pendulum:['1828',96,4,.67,14,4], maestro:['1230',86,3,.46,11,7],
  spray:['1328',65,5,.56,10,11], leopard:['8183',92,5,.68,9,6],
  diva:['1230',73,2,.33,5,8], crust:['1382',83,7,.42,16,13],
  chain:['1238',81,4,.53,11,7], skater:['1388',151,1,.72,13,14],
  shred:['1832',60,3,.38,8,8], saw:['8123',62,5,.62,12,7],
  biker:['1283',85,4,.69,15,5], butcher:['1383',79,3,.52,18,6],
  surgeon:['1232',66,3,.49,7,10], crusher:['1838',100,6,.73,10,3],
  berserker:['8132',90,7,.55,16,12], witch:['1023',109,1,.36,5,10],
  cult:['1830',70,2,.43,6,9], ratchet:['1823',96,5,.66,18,4]
};
const arc=(u:number)=>Math.sin(Math.PI*Math.min(1,u));
export function opposition(a:Actor,age:number){
  const f=a.foe!,id=f.id,c=fighters[id],t=a.archetypeTimerMs;
  const [feet,stride,bounce,commit,reach,recoil]=styles[id];
  const pose=(frame:number,x=0,y=0)=>({sheet:'foe-'+id,frame,x:x*a.facing,y});
  switch(a.state){
    case 'KO':return pose(7);
    case 'HURT':
      if(f.broken)return pose(f.broken<155?15:t<100?12:14);
      return pose(t<48?6:t<121?12:8,-recoil*arc(t/180));
    case 'KNOCKBACK':return pose(t<62?12:13,-recoil*arc(t/200),-recoil*arc(t/200));
    case 'DOWN':return pose(t<groundTime(a)*.65?7:14);
    case 'GETUP':return pose(t<95?15:8,2*arc(t/155));
    case 'THREATEN':{
      const u=t/f.wind;
      const tremor=id==='saw'||id==='berserker'||id==='ratchet'?2*Math.sin(t*.15):0;
      return pose(u<commit?4:9,-reach*.61*u+tremor,-bounce*arc(u));
    }
    case 'ATTACK':{
      const u=t/c.active;
      let v=u;
      if(id==='surgeon'||id==='shred')v=u*3%1;
      if(id==='splicer'||(f.rage&&(id==='vesper'||id==='maestro'||(id==='voss'&&f.act===3))))v=u*2%1;
      if(id==='dial'||id==='relay'){
        const [off,on]=id==='dial'?[.32,.61]:[.45,.54];
        if(u>=off&&u<on)return pose(9,-5);
        v=u<off?u/off:(u-on)/(1-on);
      }
      if(id==='leopard')return u<.63?pose(5,7,-48*arc(u/.63)):pose(u<.88?10:11,10);
      const lift=id==='crust'?32:id==='skater'?23:id==='witch'?14:id==='stunt'?6:0;
      const sweep=id==='pendulum'||id==='chain'||id==='suds';
      const thrust=sweep?Math.cos(v*Math.PI):arc(.17+.83*v);
      const frame=v<.27?5:v<.79?10:11;
      return pose(frame,reach*thrust,-lift*arc(u));
    }
    case 'RECOVER':{
      const u=t/recoveryMs(f);
      return pose(u<.28?11:u<.66?8:0,reach*.45*Math.max(0,1-u*4)-arc(u)*3);
    }
    case 'APPROACH':case 'ALIGN':{
      const phase=(f.travel??0)/stride%1;
      const step=Math.floor(phase*4);
      const rise=id==='witch'?5+4*Math.sin(age/180):bounce*Math.sin(phase*2*Math.PI)**2;
      return pose(Number(feet[f.backing?3-step:step]),Math.sin(phase*2*Math.PI)*bounce*.55,-rise);
    }
    default:return pose(age%1900>1640?8:0,0,-1.6*Math.sin(age/192));
  }
}
