import type {Actor} from './types.js';
import type {EnemyWorldView} from './enemies.js';

function fighter(name:string,move:string,color:number,speed:number,reach:number,wind:number,active:number,rest:number,damage:number){
  return {name,move,color,speed,reach,wind,active,rest,damage};
}
export const fighters={
  suds:fighter('Big Suds','Spin cycle',0x50fff4,144,117,735,470,1150,.85),
  stunt:fighter('Crash','Burnout',0xff9728,191,248,670,510,990,1.35),
  vesper:fighter('Sister Vesper','Double toll',0x85edff,125,235,870,855,1290,1),
  relay:fighter('Relay','Signal split',0xd5a1ff,151,302,770,810,880,1),
  censor:fighter('Censor','Shield train',0xf55847,131,205,630,540,900,1.2),
  flashbulb:fighter('Paparazzo','Exposure',0xffc437,162,274,735,260,810,.85),
  splicer:fighter('Splicer','Crosscut',0xc786ff,182,126,510,545,720,.85),
  voss:fighter('Damien Voss','Dead air',0xff3f77,163,193,680,600,790,1.25),
  dial:fighter('Minute Hand','Second thrust',0xff86f8,184,145,420,430,570,.85),
  prism:fighter('Prismist','Split beam',0x48edf7,127,271,665,460,820,.9),
  pendulum:fighter('Counterweight','Pendulum',0xffba43,102,149,690,580,890,1.35),
  maestro:fighter('Maestra Valez','Cut time',0xff4567,166,209,630,570,730,1.15),
  spray:fighter('Hairspray Assassin','Aerosol fan',0xff63b5,183,155,440,320,600,.65),
  leopard:fighter('Leopard Bruiser','Pounce',0xffb341,112,166,625,430,870,1.35),
  diva:fighter('Stage Diva','High C',0x84edff,119,173,630,480,750,.8),
  crust:fighter('Crust Punk','Flying knee',0xaaff42,209,99,355,225,490,.65),
  chain:fighter('Chain Swinger','Dead centre',0xff5353,136,153,510,320,700,1),
  skater:fighter('Skate Punk','Kickflip',0xff8c25,224,215,480,540,680,.8),
  shred:fighter('Denim Shredder','Triplet',0x66beff,129,254,535,690,810,.55),
  saw:fighter('Chainsaw Maniac','Rip cut',0xffce27,146,174,590,560,860,1.2),
  biker:fighter('Biker Enforcer','Shoulder check',0xff6136,164,145,430,320,740,1),
  butcher:fighter('Butcher','Meat hook',0xff3657,119,202,585,300,760,1),
  surgeon:fighter('Surgical Drummer','Three incisions',0x50ffce,152,246,610,790,830,.6),
  crusher:fighter('Bone Crusher','Fault line',0xffdda0,93,146,735,420,950,1.5),
  berserker:fighter('Corpsepaint Berserker','Split skull',0xe6ebf1,170,107,430,385,650,1),
  witch:fighter('Frost Witch','Ice needles',0x73e8ff,140,290,730,420,920,.95),
  cult:fighter('Hooded Cultist','Blood tithe',0xcc83ff,111,226,830,360,1220,.65),
  ratchet:fighter('Ratchet • Unit 13','Piston / rupture',0xffbc24,163,187,625,530,760,1.35)
};
export type FoeId=keyof typeof fighters;
export interface Foe {
  travel?:number;backing?:boolean;broken?:number;act?:number;
  id:FoeId;cycle:number;wind:number;x:number;y:number;start:number;hit:number;rage:boolean;link?:string;
}
export function cast(e:Actor,id:FoeId){
  e.foe={id,cycle:0,wind:fighters[id].wind,x:0,y:0,start:0,hit:-1,rage:false};
}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
export function rush(a:Actor){
  const f=a.foe!;
  switch(f.id){
    case 'stunt':return f.rage?310:243;
    case 'censor':return 203;
    case 'dial':return 94;
    case 'skater':return 304;
    case 'saw':return 165;
    case 'biker':return 137;
    case 'crust':return 65;
    case 'berserker':return f.rage?100:55;
    case 'leopard':return Math.abs(f.x-f.start);
    case 'ratchet':return f.cycle%2?0:146;
    default:return 0;
  }
}
// Once a headliner plants their feet, chip damage still counts but can't
// cancel the move. Polly can spend a heavy, counter, combo or break it.
export function braced(a:Actor){
  return !!(a.boss&&a.foe&&(a.foe.id==='stunt'||a.foe.rage)&&
    (a.state==='ATTACK'||a.state==='THREATEN'&&a.archetypeTimerMs>=a.foe.wind*.66));
}
export function falling(a:Actor){
  return !!a.foe&&(a.state==='KNOCKBACK'||a.state==='DOWN'||a.state==='GETUP');
}
export const recoveryMs=(f:Foe)=>fighters[f.id].rest*(f.rage?.7:1);
export const groundTime=(a:Actor)=>a.boss?104:Math.round(340-fighters[a.foe!.id].speed*.68);
export function updateFoe(a:Actor,v:EnemyWorldView,dt:number){
  const f=a.foe!,id=f.id,c=fighters[id],p=v.polly.position,b=a.position;
  const dx=p.x-b.x,dy=p.y-b.y,dist=Math.abs(dx),s=dt/1000;
  const set=(state:Actor['state'])=>{a.state=state;a.archetypeTimerMs=0;};
  a.archetypeTimerMs+=dt;
  if(a.state==='THREATEN'){
    if(a.archetypeTimerMs>=f.wind)set('ATTACK');
    return;
  }
  if(a.state==='ATTACK'){
    const u=Math.min(1,a.archetypeTimerMs/c.active);
    if(rush(a)) b.x=clamp(f.start+a.facing*rush(a)*(id==='leopard'?Math.min(1,u*1.5):u),50,910);
    if(u===1){
      if(id==='cult'&&f.link){
        const mate=v.pack?.find(e=>e.id===f.link&&e.hp>0);
        if(mate)mate.hp=Math.min(mate.maxHp,mate.hp+1);
      }
      v.tokens.release(a.id);a.tokenOwned=false;f.cycle++;set('RECOVER');
    }
    return;
  }
  if(a.state==='RECOVER'){
    if(a.archetypeTimerMs<recoveryMs(f)){
      if(id==='spray'||id==='skater'||id==='surgeon')b.x+=s*a.facing*(id==='skater'?85:-83);
      return;
    }
    set('APPROACH');
  }
  f.rage=(['suds','stunt','vesper','relay'].includes(id)||id==='voss'||id==='maestro'||id==='ratchet'||id==='berserker')&&a.hp<=a.maxHp/2;
  a.facing=dx<0?-1:1;
  const speed=c.speed*(f.rage?1.42:1)*(id==='saw'&&v.polly.attack?1.38:1);
  const ranged=['relay','flashbulb','prism','witch','surgeon','cult'].includes(id);
  const flank=id==='stunt'||id==='splicer'||id==='dial'||id==='skater'||id==='crust';
  const side=f.cycle%2?1:-1;
  const aim=ranged?0:dy+(flank&&dist>c.reach+65?side*48:0);
  const closeIn=(id==='spray'||id==='diva')&&f.cycle%2===1;
  const range=closeIn?65:id==='ratchet'&&f.cycle%2?132:c.reach;
  const back=id==='chain'?92:id==='shred'?143:id==='spray'?94:id==='diva'?80:ranged?135:0;
  const retreat=!closeIn&&dist<back&&b.x-a.facing*15>50&&b.x-a.facing*15<910&&a.archetypeTimerMs<1550;
  a.state='APPROACH';
  b.y+=clamp(aim,-speed*s*.84,speed*s*.84);
  if(dist>range||retreat){
    b.x+=a.facing*(retreat?-1:1)*speed*s;
    return;
  }
  if(Math.abs(aim)>17)return;
  if(!v.tokens.acquire(a.id,'NORMAL')){a.state='IDLE';return;}
  a.tokenOwned=true;
  f.wind=c.wind*(f.rage?.74:1)*(id==='biker'&&v.polly.attack?.phase==='RECOVERY'?.76:1);
  if(id==='voss')f.act=vossAct(a);
  f.start=b.x;f.hit=-1;
  f.x=clamp(p.x+(id==='witch'?v.polly.velocity.x*.26:0),50,910);
  f.y=clamp(p.y+(id==='witch'?v.polly.velocity.y*.26:0),360,485);
  f.link=id==='cult'?v.pack?.filter(e=>e!==a&&e.hp>0&&e.hp<e.maxHp).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0]?.id:undefined;
  set('THREATEN');
}

// Bounds in walk-band coordinates. The warning and the damage test use the same geometry.
export function zones(a:Actor){
  const f=a.foe!,c=fighters[f.id],d=a.facing,x=a.position.x,y=a.position.y;
  const warn=a.state==='THREATEN',u=warn?0:a.archetypeTimerMs/c.active;
  const box=(x:number,y:number,w:number,h:number,beat=0)=>({x,y,w,h,beat});
  const line=(lo:number,hi:number,h:number)=>box(x+d*(lo+hi)/2,y,(hi-lo)/2,h);
  const track=(reach:number,h:number)=>[line(-14,reach+(warn?rush(a):0),h)];
  const ring=(r:number,w:number,h:number)=>[-1,1].map(i=>box(x+i*r,y,w,h));
  switch(f.id){
    case 'suds':
      return f.rage||f.cycle%2?[box(x,y,146,39)]:[line(-5,135,25)];
    case 'stunt':return track(53,f.rage?32:23);
    case 'vesper':{
      if(warn)return [box(x,y,268,38)];
      const wave=u*(f.rage?2:1);
      return ring(26+211*(wave>1?2-wave:wave),30,38).map(z=>({...z,beat:Math.floor(wave)}));
    }
    case 'relay':{
      const first=(i:number)=>f.rage?i!==0:i===0;
      return [0,-1,1].filter(i=>warn||(first(i)?u<.45:u>.54)).map(i=>
        box(f.x+i*103,f.y,i?42:34,f.rage?70:43,first(i)?0:1));
    }
    case 'censor':return track(52,31);
    case 'flashbulb':return [box(f.x,f.y,69,32)];
    case 'splicer':return [0,1].filter(i=>warn||i===Number(u>.5)).map(i=>box(x+d*65,y+(i?19:-19),82,28,i));
    case 'voss':
      if(vossAct(a)===1)return [line(0,223,27)];
      if(vossAct(a)===2)return [box(f.x,f.y,54,76),box(f.x,f.y,159,17)];
      return warn?[box(x,y,265,35)]:ring(12+440*Math.min(u,1-u),33,35);
    case 'dial':return warn||u<.32||u>.61?track(67,20):[];
    case 'prism':return [box(f.x,f.y,36,75),box(f.x,f.y,115,17)];
    case 'pendulum':return warn?[box(x,y,189,34)]:[box(x+d*160*Math.cos(u*Math.PI),y,29,34)];
    case 'maestro':{
      const score=f.cycle%2?ring(131,104,f.rage?43:28):
        [-1,0,1].map(i=>box(f.x+i*89,f.y-i*32,f.rage?52:39,24));
      return warn||!f.rage?score:score.filter((_,i)=>i%2===Number(u>=.5));
    }
    case 'spray':return [line(0,64,17),line(64,122,27),line(122,176,39)];
    case 'leopard':return warn||u>=.63?[box(f.x,y,76,43)]:[];
    case 'diva':return warn?ring(112,93,40):ring(37+u*150,18,40);
    case 'chain':return ring(110,62,31);
    case 'crust':return track(48,22);
    case 'skater':return track(39,21);
    case 'shred':return warn?[line(-25,310,20)]:[box(x+d*285*((3*u)%1),y,25,20,Math.floor(3*u))];
    case 'saw':return track(73,25);
    case 'biker':return track(43,31);
    case 'butcher':return [line(0,218,20)];
    case 'surgeon':return [0,1,2].filter(i=>warn||i===Math.floor(3*u)).map(i=>box(f.x+(i===1?56:i===2?-56:0)*d,f.y,30,28,i));
    case 'crusher':return [box(x,y,161,37)];
    case 'berserker':return track(67,f.rage?36:23);
    case 'witch':return [-1,0,1].map(i=>box(f.x+i*54,f.y+i*29,28,25));
    case 'cult':return [box(f.x,f.y,61,33)];
    case 'ratchet':return f.cycle%2?(warn?[box(x,y,f.rage?204:155,46)]:
      ring(32+u*(f.rage?140:91),32,46)):track(68,28);
  }
}
export function contactBeat(a:Actor,x:number,y:number){
  return zones(a).find(z=>Math.abs(z.x-x)<=z.w&&Math.abs(z.y-y)<=z.h)?.beat;
}
export function displace(a:Actor,p:Actor){
  const id=a.foe!.id;
  if(id==='butcher')p.position.x=a.position.x+a.facing*42;
  if(id==='censor'||id==='biker'||id==='ratchet')p.position.x+=a.facing*(id==='biker'?68:46);
}

export function vossAct(a:Actor){
  return ((a.state==='THREATEN'||a.state==='ATTACK')&&a.foe?.act)||(a.hp>44?1:a.hp>22?2:3);
}
export function foeMove(a:Actor){
  const f=a.foe!;
  switch(f.id){
    case 'voss':return ['Dead air','Crossfade','Feedback'][vossAct(a)-1];
    case 'suds':return f.rage||f.cycle%2?'Spin cycle':'Backhand';
    case 'relay':return f.rage?'Sides → centre':'Centre → sides';
    case 'vesper':return f.rage?'Return toll':'Bell wave';
    case 'ratchet':return f.cycle%2?'Rupture':'Piston';
    case 'maestro':return f.cycle%2?'Hollow chord':'Cut time';
    default:return fighters[f.id].move;
  }
}
export function foeLabel(a:Actor,fallback:string){
  if(!a.foe)return fallback;
  const c=fighters[a.foe.id];
  return (a.state==='THREATEN'?foeMove(a):c.name).toUpperCase();
}
