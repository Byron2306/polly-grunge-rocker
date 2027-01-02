import {motion,access} from '../platform/access.js';
import {tintLabel} from './textStyle.js';
import type {WorldState} from '../sim/world.js';
import type {Actor} from '../sim/types.js';
import {BREAK,OPEN_MS,headliner,act,moveName,threatZones} from '../sim/headliners.js';
import {windup} from '../sim/enemies.js';
import {braced,fighters,recoveryMs} from '../sim/foes.js';

const clamp=(n:number)=>Math.max(0,Math.min(n,1));
const rose=0xff4266,gold=0xffc950,mint=0x6affde,night=0x100918;
function tone(e:Actor){
  return e.foe?fighters[e.foe.id].color:e.vale?0x67ffd4:e.ylva?0x91dfff:e.axel?0xff6826:e.vice?0xff63bd:gold;
}
function clock(e:Actor,w:WorldState){
  return e.vice?clamp(((w.glam?.phase??0)-1875)/625):clamp(e.archetypeTimerMs/windup(e));
}
// Leave room for the wider two-line district cue on short screens.
export function cueFloor(w:WorldState){
  return w.punk&&Math.min(window.innerHeight,window.innerWidth*9/16)<480?256:204;
}
export class Ringside{
  private title:any;
  private detail:any;
  private signs:any[]=[];
  private ghosts:any[]=[];
  private reduced=motion;
  constructor(scene:any){
    const text=(y:number,size:number)=>scene.add.text(320,y,'',{fontFamily:'monospace',fontSize:size+'px',fontStyle:'bold'}).setDepth(10010);
    this.title=text(76,14);this.detail=text(110,12);
    for(let i=0;i<3;i++){
      this.signs.push(text(0,13).setOrigin(.5,.5).setDepth(9040));
      this.ghosts.push(scene.add.sprite(0,0,'polly',5).setOrigin(.5,1).setScale(.82).setVisible(false));
    }
  }
  private board(w:WorldState,g:any,e:Actor){
    const left=(e.openUntil??0)-w.elapsedMs,open=left>0;
    const call=e.state==='THREATEN'&&(!e.vice||w.glam?.locked);
    const color=open?mint:tone(e),phase=act(e);
    const label=headliner(e).toUpperCase()+'  /  ACT '+phase;
    const punish=e.foe?'PUNISH '+(Math.max(0,recoveryMs(e.foe)-e.archetypeTimerMs)/1000).toFixed(1)+'s':'PUNISH NOW';
    const cue=open?'BROKEN  +1 DMG  '+(left/1000).toFixed(1)+'s':call?(braced(e)?'BRACED • K / DODGE':moveName(e).toUpperCase()):e.state==='RECOVER'?punish:phase>1?'ENRAGED':'BUILD BREAK';
    tintLabel(this.title.setText(label.padEnd(27)+Math.ceil(e.hp)+' HP'),'#fff1d5').setVisible(true);
    tintLabel(this.detail.setText(cue.padEnd(21)+(open?'':'BREAK '+(e.pressure??0)+'/'+BREAK)),open?'#76ffdb':call?'#ffbb76':'#ffdc8e').setVisible(true);
    g.fillStyle(night,.95);g.fillRect(310,72,314,57);
    g.fillStyle(color);g.fillRect(310,72,4,57);
    g.fillStyle(0x482438);g.fillRect(320,96,294,8);
    g.fillStyle(color);g.fillRect(320,96,294*clamp(e.hp/e.maxHp),8);
    const phases=e.foe?.id==='voss'?3:2;
    g.fillStyle(night);for(let i=1;i<phases;i++)g.fillRect(319+294*i/phases,96,3,8);
    if(open){g.fillStyle(mint);g.fillRect(476,114,138*left/OPEN_MS,5);}
    else for(let i=0;i<BREAK;i++){
      g.fillStyle(i<(e.pressure??0)?gold:0x574251);g.fillRect(548+i*8,114,6,6);
    }
  }
  draw(w:WorldState,offset:number,base:any,g:any){
    const p=w.polly;
    this.title.setVisible(false);this.detail.setVisible(false);
    for(const sign of this.signs)sign.setVisible(false);
    const f=p.performance;
    this.ghosts.forEach((s,i)=>{
      s.setVisible(false);
      if(!f?.dodge||this.reduced.matches)return;
      const v=(i+1)*.23,dx=p.position.x-f.avoidX,dy=p.position.y-f.avoidY;
      s.setFrame(i===1?7:5).setPosition(p.position.x-offset-dx*v,p.position.y-dy*v)
        .setFlipX(p.facing===-1).setTint(i===2?rose:mint).setDepth(p.position.y-1-i)
        .setAlpha((.48-.11*i)*Math.min(1,f.dodge/60)).setVisible(true);
    });
    if(w.passage||w.club.finished||!p.hp)return;
    let n=0;
    const placed:{x:number;y:number}[]=[];
    for(const e of w.enemies){
      if(!e.hp)continue;
      if(e.boss)this.board(w,g,e);
      const x=e.position.x-offset,y=e.position.y;
      const open=(e.openUntil??0)>w.elapsedMs;
      const tell=e.state==='THREATEN'&&(!e.vice||w.glam?.locked);
      const live=e.state==='ATTACK';
      if(!open&&!tell&&!live)continue;
      if(open){
        const spin=this.reduced.matches?0:w.elapsedMs/170;
        for(let i=0;i<3;i++){
          const a=spin+i*Math.PI*2/3,px=x+31*Math.cos(a),py=y-122+7*Math.sin(a);
          g.fillStyle(mint,.96);
          g.fillTriangle(px-6,py,px+6,py,px,py-8);
          g.fillTriangle(px-6,py,px+6,py,px,py+8);
        }
      }
      const u=clock(e,w),color=open?mint:live?rose:u>.72?gold:tone(e);
      const areas=open?[]:threatZones(e,!w.punk);
      let danger=e.vice&&w.glam&&Math.abs(p.position.y-w.glam.lane)<(act(e)>1?36:26);
      for(const z of areas){
        const l=z.x-z.w-offset,r=l+z.w*2,t=z.y-z.h,b=t+2*z.h;
        const inZone=Math.abs(z.x-p.position.x)<=z.w&&Math.abs(z.y-p.position.y)<=z.h;
        danger||=inZone;
        const ink=inZone?0xff5960:color;
        base.fillStyle(ink,live?.27:inZone?.17:.085);base.fillRect(l,t,r-l,b-t);
        base.lineStyle(4,night,.82);base.strokeRect(l,t,r-l,b-t);base.lineStyle(2,ink,.92);base.strokeRect(l,t,r-l,b-t);
        base.lineStyle(3,ink,.96);
        for(const edge of [l,r]){
          const dir=edge===l?1:-1;
          base.lineBetween(edge,t,edge+dir*10,t);base.lineBetween(edge,b,edge+dir*10,b);
          base.lineBetween(edge,t,edge,t+9);base.lineBetween(edge,b,edge,b-9);
        }
        if(tell){
          base.lineStyle(2,ink,.36);
          for(let i=l+11;i<r-4;i+=17)base.lineBetween(i,b-10,i-6,b-3);
          base.lineStyle(3,gold,.95);base.lineBetween(l,t,l+(r-l)*u,t);
        }
        if(live&&e.boss&&!e.foe){
          for(let i=0;i<8;i++){
            const px=l+(r-l)*(i+.5)/8,h=(16+Math.sin(i*37)*11)*(e.ylva?2:1);
            g.fillStyle(tone(e),.65);g.fillTriangle(px-5,z.y,px+5,z.y,px+e.facing*9,z.y-h);
          }
        }
      }
      if(live||n>=this.signs.length||x<0||x>960)continue;
      const sign=this.signs[n++];
      const msg=open?'BREAK!':(danger?'! ':'')+moveName(e).toUpperCase();
      const width=msg.length*8+18;
      let cx=Math.max(width/2,Math.min(960-width/2,x));
      const floor=cueFloor(w),px=Math.max(72,Math.min(888,p.position.x-offset));
      const guide=Math.max(floor,p.position.y-165);
      let cy=Math.max(floor,y-(e.boss?155:152));
      const overlap=()=>Math.abs(cx-px)<width/2+72&&Math.abs(cy-guide)<28;
      if(overlap()&&guide-32>=floor)cy=guide-32;
      if(overlap()){
        const gap=width/2+76;
        const right=px+gap,left=px-gap;
        cx=left<width/2||(x>px&&right<=960-width/2)?right:left;
        g.lineStyle(2,night,.94);g.lineBetween(cx,cy+10,x,y-116);
        g.lineStyle(1,gold,.9);g.lineBetween(cx,cy+10,x,y-116);
      }
      while(overlap()||placed.some(a=>Math.abs(cx-a.x)<155&&Math.abs(cy-a.y)<26))cy+=27;
      placed.push({x:cx,y:cy});
      g.fillStyle(night,.96);g.fillRoundedRect(cx-width/2,cy-11,width,22,4);
      g.fillStyle(open?mint:danger?rose:gold);g.fillRect(cx-width/2,cy+8,width*(open?clamp(((e.openUntil??0)-w.elapsedMs)/OPEN_MS):u),3);
      tintLabel(sign.setPosition(cx,cy-2).setText(msg),open?'#76ffdc':danger?'#ffad9a':'#ffd078').setVisible(true);
      if(danger&&!open){
        const px=p.position.x-offset,py=p.position.y;
        base.lineStyle(3,rose,.85);base.strokeEllipse(px,py,54,16);
        if(u>.72)for(const d of [-1,1]){
          base.fillStyle(gold);base.fillTriangle(px+d*9,py+14*d,px-d*9,py+14*d,px,py+22*d);
        }
      }
    }
  }
}
