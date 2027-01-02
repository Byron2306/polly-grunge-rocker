import {motion,access} from '../platform/access.js';
import {plant} from './contact.js';
import {venueFor,type Venue} from '../game/venues.js';
import {roomNumber,type Prop} from '../sim/scenery.js';
import type {WorldState} from '../sim/world.js';
import type {Pulse} from './living.js';
import {inks} from './ensemble.js';

type Air='rain'|'ash'|'snow'|'foil'|'dust'|'sparks'|'mist';
type SetList={hue:number;air:Air[];floor:number[];wings:number[];live:number[]};
// Y measured at the back edge of the playable surface in 960 × 540 space.
// For raised stages use the apron itself. Portable risers reach down to this line.
const sets:Record<Venue,SetList>={
  street:{hue:0xff474f,air:['rain'],floor:[350],wings:[310],live:[0]},
  club:{hue:0xffad51,air:['dust'],floor:[278],wings:[329],live:[0]},
  glam:{hue:0xff58b7,air:['rain','dust','foil'],floor:[340,325,354],wings:[305,288,320],live:[0,2]},
  tour:{hue:0xff5059,air:['rain','dust','sparks'],floor:[362,362,311],wings:[273,305,324],live:[0,1,2]},
  rust:{hue:0xff8a34,air:['ash','sparks','sparks','ash','sparks'],floor:[364,350,347,350,348],wings:[294,286,265,286,302],live:[0,2,4]},
  ossuary:{hue:0xff5845,air:['rain','dust','ash','mist'],floor:[361,365,304,351],wings:[265,297,325,269],live:[2,3]},
  frost:{hue:0x82e5ff,air:['snow','snow','dust','snow'],floor:[359,321,377,377],wings:[281,275,246,291],live:[3]},
  spire:{hue:0xffbd57,air:['dust','mist','dust','foil'],floor:[399,398,346,351],wings:[293,290,314,278],live:[1,3]},
  capital:{hue:0x75e4ff,air:['rain','dust','sparks','foil'],floor:[384,397,367,392],wings:[282,294,290,307],live:[0,2,3]},
  hidden:{hue:0xc79aff,air:['mist','dust','mist','rain'],floor:[391,371,362,378],wings:[253,307,292,302],live:[0,1,2,3]}
};
export function layout(w:WorldState){
  const id=venueFor(w),set=sets[id],room=roomNumber(w);
  const horizon=set.floor[room]??set.floor[0];
  const floor=Math.min(350,horizon);
  // Enlarge from the bottom edge so the painted floor spans the entire walk band.
  const height=540*(540-floor)/(540-horizon);
  const wing=set.wings[room]??set.wings[0];
  return {id,room,floor,horizon,wing,height,wet:['rain','snow','mist','foil'].includes(set.air[room]??set.air[0]),deck:Math.min(321,floor-22),air:set.air[room]??set.air[0],
    live:set.live.includes(room),hue:set.hue};
}
export function crowdPose(beat:number,i:number,cheer:boolean){
  const tick=Math.floor(beat*2+i%3*.32);
  return (cheer?[1,2,2,3]:[0,1,3,1,0,1,2,1])[tick%(cheer?4:8)];
}
const wrap=(x:number,n:number)=>(x%n+n)%n;
export class LivingWorld{
  private sky:any;
  private front:any;
  private rail:any;
  private fans:any[]=[];
  private props:any[]=[];
  private reduced=motion;
  private compact=matchMedia('(pointer: coarse), (max-width: 820px)');
  private sounded=new WeakSet<Prop>();
  constructor(scene:any){
    this.sky=scene.add.graphics().setDepth(-80);
    this.front=scene.add.graphics().setDepth(8100);
    this.rail=scene.add.graphics().setDepth(-10);
    for(let i=0;i<8;i++)this.fans.push(scene.add.image(0,0,'world25',0).setOrigin(.5,1).setDepth(-30).setVisible(false));
    for(let i=0;i<6;i++)this.props.push(scene.add.image(0,0,'world25',8).setOrigin(.5,1).setDepth(22).setVisible(false));
  }
  draw(w:WorldState,offset:number,music:Pulse,sound:()=>void){
    const g=this.sky,r=this.rail,h=this.front;
    g.clear();r.clear();h.clear();
    const {id,room,floor,air,live,hue,height,wing}=layout(w),ride=w.punk?.rust?.ride;
    const slow=this.reduced.matches,t=slow?0:w.elapsedMs/1000;
    const beat=slow?0:Math.max(0,music.beat),solo=music.featured[0];
    const color=inks[solo]??hue;
    const accent=slow?0:(1-beat%1)**3;
    const combo=(w.polly.performance?.hits??0)>=4;
    const cheer=combo||!!solo||w.club.finished||w.enemies.some(e=>e.state==='DOWN');
    const street=id==='street',dark=id==='frost'||id==='ossuary'||id==='hidden'&&room===2;
    const haze=air==='mist'||air==='snow';
    h.setDepth(ride?9840:8100);
    if(!ride){
      if(haze)for(let j=0;j<7;j++){
        g.fillStyle(hue,.065);g.fillEllipse(wrap(j*252+t*(14+j)-offset,1310)-175,floor-4+12*Math.sin(t+j),340,31);
      }
      // Moving light cones stop at the backline. No full-screen flashes.
      if(live&&!street)for(let j=0;j<3;j++){
        const x=145+j*335,end=x+Math.sin(beat*Math.PI/8+j*2)*140;
        g.fillStyle(j===1?color:hue,.045+accent*.042+(solo?.035:0));
        g.fillTriangle(x,0,end-85,floor,end+85,floor);
        g.fillStyle(color,.08+accent*.08);g.fillEllipse(end,floor,166,16);
      }
      if(air==='rain'||air==='foil'||haze)for(let j=0;j<21;j++){
        const x=wrap(j*317-offset,960),y=380+j*53%154;
        g.fillStyle(j%2?color:0x62cdef,.12+.055*Math.sin(t*3+j));
        g.fillRect(x+Math.sin(t*2+j)*4,y,12+j%4*8,2);
      }
    }
    this.fans.forEach((fan,i)=>{
      const right=i%2,count=street?2:live?3:0;
      const x=street?70+right*685+Math.floor(i/2)*103+Math.round(offset/850)*850-offset:
        right?915-83*Math.floor(i/2):45+83*Math.floor(i/2);
      const y=floor-3;
      const show=!ride&&i<count*2&&x>-55&&x<1015;
      fan.setVisible(show);
      if(!show)return;
      const frame=(dark||id==='rust'&&i%3===0?4:0)+crowdPose(beat,i,cheer&&!slow);
      fan.setFrame(frame).setDisplaySize(90,76).setFlipX(!!right).setPosition(x,y).setAlpha(dark?.72:.86);
      plant(fan,y);
      r.fillStyle(0x140f1b,.98);r.fillRect(x-45,y-9,90,16);
      r.fillStyle(color,.53+accent*.23);r.fillRect(x-45,y-9,90,2);
      for(let k=0;k<12;k++){
        const n=k+12*i;
        const score=music.hits[solo??(right?w.lineup.rhythm:w.lineup.drums.id)]??0;
        const level=slow?3:2+Math.floor(8*Math.abs(Math.sin(n*.36+beat*.8+score*.2))*(cheer?1:.65));
        r.fillStyle(k%3?color:0xffce83,.8);r.fillRect(x-42+k*7,y+5-level,4,level);
      }
    });
    this.props.forEach((sprite,i)=>{
      const p=w.club.scenery.props[i];
      sprite.setVisible(false);
      if(!p||ride)return;
      const x=p.x-offset,y=p.y;
      if(x< -60||x>1020)return;
      const broken=p.broken!==undefined,age=w.elapsedMs-(p.broken??0);
      const close=Math.abs(w.polly.position.x-p.x)<120&&Math.abs(y-w.polly.position.y)<46;
      g.fillStyle(0x060514,.56);g.fillEllipse(x,y,72,13);
      sprite.setVisible(true).setFrame((broken?12:8)+p.kind).setDisplaySize(82,82).setPosition(x,y).setAlpha(broken?.76:1);
      plant(sprite,y);
      sprite.setDepth(y<410?340:y-.8);
      if(!broken){
        const overlap=Math.abs(p.x-w.polly.position.x)<56&&w.polly.position.y<y;
        const overLabel=y<410&&Math.abs(Math.abs(x-480)-(480-wing))<95;
        if(overlap||overLabel)sprite.setAlpha(overlap?.37:.66);
      }
      if(!broken&&close){
        g.lineStyle(2,0xffcd59,.85);g.strokeEllipse(x,y,77,15);
      }
      if(!broken||age>=620)return;
      if(!this.sounded.has(p)){this.sounded.add(p);sound();}
      if(slow)return;
      const u=age/620;
      for(let k=0;k<12;k++){
        const dx=p.dir*(k*24%165-50)*u,dy=(50+k*37%90)*4*u*(1-u);
        h.fillStyle(k%2?color:0xffca74,1-u);h.fillRect(x+dx,y-32*(1-u)-dy,3+k%6,2+k%4);
      }
      g.lineStyle(3,color,1-u);g.strokeEllipse(x,y,162*u,32*u);
    });
    if(!ride){
      const pan=slow?0:street?offset:(w.polly.position.x-480)*.10;
      // Footlights and coiled leads along the near edge. Leave the centre open for HUD and touch.
      const near=this.compact.matches?8:0;
      for(const side of [-1,1]){
        const x=480+side*408-(street?Math.sin(pan/120)*48:pan);
        const y=510+near;
        h.fillStyle(0x070611,.54);h.fillEllipse(x,y+18,166,19);
        h.lineStyle(5,0x0b0810,.95);
        for(let k=0;k<16;k++){
          const cable=(u:number)=>y+13+Math.sin(u*.36)*7;
          h.lineBetween(x+side*k*9,cable(k),x+side*(k+1)*9,cable(k+1));
        }
        if(live||id==='club'||id==='glam'){
          h.fillStyle(0x0d0b18,1);h.fillRoundedRect(x-53,y-4,106,32,4);
          h.fillStyle(0x423444,1);h.fillRect(x-50,y-2,100,14);
          for(let j=0;j<23;j++){
            h.fillStyle(0x12101b,1);h.fillRect(x-46+j*4,y,2,10);
          }
          h.fillStyle(color,.7+accent*.25);h.fillRect(x-46,y+16,92,2);
          for(let j=0;j<5;j++){
            h.fillStyle(0xffdc96,.85);h.fillRect(x-44+j*5,y+21,3,2);
          }
        }else{
          h.lineStyle(3,0x0d0916,.94);
          for(let j=0;j<4;j++)h.strokeEllipse(x+side*j*6,y+13-j*2,58-j*4,13);
          h.fillStyle(hue,.78);h.fillRect(x-15,y+7,8,7);
        }
      }
      // Two planes of travelling light, with venue-specific silhouettes.
      if(id==='spire'&&room===0){
        const x=633*984/960-12-12*Math.max(-1,Math.min(1,pan/42));
        const y=540-(540-62)*height/540;
        g.lineStyle(3,0x291526,.9);
        g.lineBetween(x,y,x+67*Math.sin(t*.105),y-67*height/540*Math.cos(t*.105));
        g.fillStyle(hue,.92);g.fillCircle(x,y,5);
      }
      if(id==='frost'&&room!==2){
        for(let i=0;i<64;i++){
          const x=i*16-pan*.36,y=72+24*Math.sin(i*.13+t*.24);
          g.fillStyle(i%2?0x61ffdf:0x8a9fff,.055+.04*Math.sin(t*.6+i*.18));
          g.fillTriangle(x,y,x+21,y+2,x+35,y+84+32*Math.cos(i*.15+t*.4));
        }
      }
      if(id==='rust'||id==='ossuary'){
        for(let i=0;i<10;i++){
          const x=wrap(105*i+Math.sin(t*.46+i)*29-pan,960);
          g.fillStyle(id==='rust'?0xff842c:0x8859a0,.07);
          g.fillEllipse(x,floor-17+Math.sin(i+t)*8,176,20+8*Math.cos(i+t));
        }
      }
    }
    if(slow)return;
    const rain=air==='rain',snow=air==='snow',confetti=air==='foil'||w.club.finished;
    const count=this.compact.matches?32:68;
    for(let i=0;i<count;i++){
      const speed=.65+(i*37%47)/50;
      const y=wrap(i*157+t*speed*(confetti?77:rain?430:snow?58:-45),550);
      const drift=ride?-490:rain?-120:snow?34:13;
      const x=wrap(i*253+t*drift*speed-offset*(.55+i%3*.2)+(rain?0:Math.sin(t+i)*14),980)-10;
      const pen=i%5&&!ride?g:h;
      if(confetti){
        pen.fillStyle(i%3?color:0xffcf5a,.68);pen.fillRect(x,y,2+3*Math.abs(Math.sin(i+t*5)),2);
      }else if(rain){
        pen.lineStyle(1,0xace4ff,.34);pen.lineBetween(x,y,x-3,y+11);
        if(i%5===0&&y>419){g.lineStyle(1,0xaadaff,.3);g.strokeEllipse(x,415+i%95,3+(y-419)*.13,3);}
      }else if(ride){
        h.lineStyle(2,hue,.48);h.lineBetween(x,y,x+21*speed,y-2);
      }else{
        const spark=air==='sparks'||air==='ash';
        pen.fillStyle(snow?0xd6efff:spark?0xffab4f:color,(spark?.72:.44)*(.7+.3*Math.sin(t*2+i)));
        pen.fillRect(x,y,snow?3:2,spark?4:2);
      }
    }
  }
}
