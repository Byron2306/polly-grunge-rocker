import {motion,access} from '../platform/access.js';
import {tintLabel} from './textStyle.js';
import {plant,reflection} from './contact.js';
import {LivingWorld,layout} from './livingWorld.js';
import {stroke,type Pulse} from './living.js';
import {Ringside} from './ringside.js';
import {fighters,zones} from '../sim/foes.js';
import {animateMember,answerFX} from './ensemble.js';
import {guitar,singer} from '../sim/stage.js';
import {CONTACT,WINDUP,type Shot} from '../sim/band.js';
import {Foley} from './foley.js';
import type {Actor} from '../sim/types.js';
import type {WorldState} from '../sim/world.js';

type Burst={x:number;y:number;dir:number;born:number;power:number;color:number;ko:boolean;row:number;hit:string;damage:number;boss:boolean};
const ink={POLLY:0xff3867,GLAM:0xff47b0,PUNK:0xff6931,PROG:0x47f5dc};
const rows=['POLLY','GLAM','PUNK','PROG'];
const tau=Math.PI*2;
function districtFX(a:Actor,w:WorldState,base:any,g:any,offset:number){
  const f=a.foe!,id=f.id,c=fighters[id],color=c.color,d=a.facing;
  const x=a.position.x-offset,y=a.position.y,t=a.archetypeTimerMs;
  const warn=a.state==='THREATEN';
  if(!warn&&a.state!=='ATTACK')return;
  const u=Math.min(1,t/(warn?f.wind:c.active));
  const areas=zones(a);
  if(f.link){
    const ally=w.enemies.find(e=>e.id===f.link&&e.hp>0);
    if(ally){
      g.lineStyle(2,color,.74);g.lineBetween(x,y-80,ally.position.x-offset,ally.position.y-80);
    }
  }
  if(warn)return;
  if(id==='vesper'||id==='relay'){
    for(const z of areas){
      const X=z.x-offset;
      g.lineStyle(3,color,.85);
      if(id==='vesper'){
        g.strokeEllipse(X,z.y,2*z.w,1.5*z.h);
        g.strokeEllipse(X,z.y-34,2*z.w,1.5*z.h);
      }else{
        g.fillStyle(color,.18);g.fillRect(X-z.w,z.y-246,2*z.w,246);
        for(let i=0;i<8;i++)g.lineBetween(X-z.w,z.y-i*31,X+z.w,z.y-i*31);
      }
    }
  }else if(id==='suds'){
    sweep(g,x,y-60,d,134,43,u*6,u*6+3,color,.9);
  }else if(id==='stunt'){
    g.lineStyle(3,color,.8);for(let j=0;j<6;j++)g.lineBetween(x-d*18,y-18-j*12,x-d*(55+60*u),y-18-j*12);
  }else if(id==='flashbulb'){
    const z=areas[0],tx=z.x-offset;
    g.fillStyle(color,(access.soft?.05:.22)*(1-u));g.fillTriangle(x,y-93,tx-z.w,z.y,tx+z.w,z.y);
    g.lineStyle(2,color,1-u);g.strokeCircle(tx,z.y-63,17+u*25);
  }else if(id==='splicer'){
    for(const s of [-1,1])sweep(g,x,y-65,d,99,63,s*(u*2-1),s*(u*2+.3),color,.8);
  }else if(id==='voss'){
    for(const z of areas){
      g.lineStyle(3,color,.9);
      for(let i=-4;i<=4;i++){
        const h=12+43*Math.abs(Math.sin(i*1.4+u*9)),X=z.x-offset+i*z.w/5;
        g.lineBetween(X,z.y-45-h,X,z.y-45+h*.6);
      }
    }
  }else if(id==='pendulum'){
    const X=x+d*160*Math.cos(u*Math.PI);
    g.lineStyle(4,color,1);g.lineBetween(x,y-100,X,y-35);
    g.fillStyle(color,.84);g.fillCircle(X,y-35,18);
  }else if(id==='prism'||id==='maestro'){
    for(const z of areas){
      g.fillStyle(color,.43);g.fillTriangle(z.x-offset-z.w,z.y,z.x-offset+z.w,z.y,z.x-offset,y-176);
      flare(g,z.x-offset,z.y-55,39,3,u*6,color,.92);
    }
  }else if(id==='chain'||id==='butcher'){
    const len=id==='chain'?166*Math.sin(u*tau):215*Math.sin(u*Math.PI);
    for(let i=0;i<=21;i++){
      g.lineStyle(2,i===21?color:0xebe3ce,.92);
      g.strokeEllipse(x+d*len*i/21,y-68+14*Math.sin(i*.15),i===21?22:10,6+i%2*4);
    }
  }else if(id==='diva'||id==='shred'){
    for(const z of areas){
      g.lineStyle(4,color,.9);g.strokeEllipse(z.x-offset,y-64,21,40+u*60);
      g.lineStyle(2,0xf2f9ff,.85);g.strokeEllipse(z.x-offset,y-64,12,27+u*55);
    }
  }else if(id==='witch'||id==='surgeon'||id==='cult'){
    for(const z of areas){
      const h=id==='surgeon'?90:98*Math.sin(Math.PI*u);
      const X=z.x-offset;
      g.fillStyle(color,.64);g.fillTriangle(X-z.w,z.y,X+z.w,z.y,X,z.y-h);
      g.lineStyle(2,color,1);g.strokeEllipse(X,z.y,z.w*2,19);
      flare(g,X,z.y-h,22,3,u*5,color,.93);
    }
  }else if(id==='spray'){
    for(let i=0;i<25;i++){
      const v=(i*.19+u)%1;
      g.fillStyle(color,.62*(1-v));g.fillCircle(x+d*(53+120*v),y-80+Math.cos(i*24)*v*28,2+9*v);
    }
  }else if(id==='ratchet'&&f.cycle%2){
    for(const z of areas){
      const X=z.x-offset;
      g.lineStyle(3,color,.9);g.strokeEllipse(X,y,z.w*2,z.h);
      for(let i=-2;i<=2;i++)g.fillStyle(color,.65).fillTriangle(X+i*12-6,y,X+i*12+6,y,X+i*14,y-42+Math.abs(i)*12);
    }
  }else if(id==='dial'){
    if(!areas.length)return;
    for(let j=-1;j<=1;j++)g.lineStyle(2,color,j?.4:.95).lineBetween(x,y-60,x+d*69,y-62+j*7);
  }else if(id==='censor'||id==='biker'||id==='ratchet'){
    const reach=id==='ratchet'?68:id==='biker'?43:52;
    for(let j=0;j<3;j++){
      const tip=x+d*(reach-j*14),height=id==='censor'?44:27;
      g.lineStyle(4-j,color,.85-j*.2);
      for(const s of [-1,1])g.lineBetween(tip,y-55,tip-d*17,y-55+s*height);
    }
  }else if(id==='skater'||id==='crust'){
    const h=(id==='skater'?23:32)*Math.sin(Math.PI*u);
    sweep(g,x,y-h-30,d,52,34,u*tau-2,u*tau,color,.87);
    for(let i=0;i<5;i++){
      const v=(i/5+u*2)%1;
      g.fillStyle(color,1-v);g.fillCircle(x-d*64*v,y-15*Math.sin(v*Math.PI),3*(1-v));
    }
  }else if(id==='leopard'||id==='crusher'){
    if(!areas.length)return;
    const z=areas[0];
    for(let i=0;i<3;i++){
      const v=(u+i*.18)%1;
      g.lineStyle(5-i,color,1-v);g.strokeEllipse(z.x-offset,z.y-4,z.w*2*v,z.h*v);
    }
  }else{
    const low=id==='saw';
    sweep(g,x,y-(low?32:73),d,id==='saw'?89:69,low?32:51,-1.2+u,.65+u,color,.89);
    for(let i=0;i<7;i++)flare(g,x+d*(48+18*Math.sin(i*7+u*12)),y-(low?24:69)+i*4,18,2,i+u*5,color,.94);
  }
}

// A swept strip with a sharp tail. Two extra narrow contours leave a hot core.
function sweep(g:any,x:number,y:number,d:number,r:number,ry:number,start:number,end:number,color:number,a:number){
  for(const [radius,w,c,opacity] of [[1,14,color,.28],[1,7,color,.95],[1.07,2,0xfff8ba,.9],[.99,2,0xffffff,.98],[.82,1,color,.8]]){
    const pts=[];
    for(const side of [1,-1])for(let i=0;i<=20;i++){
      const t=side===1?i/20:1-i/20;
      const angle=start+(end-start)*t;
      const width=side*w*Math.sin(Math.PI*t)*(.25+t);
      pts.push({x:x+d*(radius*r+width)*Math.cos(angle),y:y+(radius*ry+width)*Math.sin(angle)});
    }
    g.fillStyle(c,a*opacity);g.fillPoints(pts,true);
  }
}

function flare(g:any,x:number,y:number,len:number,width:number,angle:number,color:number,a:number){
  const u=Math.cos(angle),v=Math.sin(angle);
  g.fillStyle(color,a);
  g.fillTriangle(x-v*width,y+u*width,x+v*width,y-u*width,x+u*len,y+v*len);
}

export function visibleBurst(now:number,born:number){
  const age=now-born;
  return age>=0&&age<390;
}
export class ImpactLayer {
  private quiet=motion;
  private cast?:WorldState['polly'];
  private lastTime=-1;
  private recoil=-Infinity;
  clearVenue(){
    for(const c of this.corpses.values())c.sprite.destroy();
    this.corpses.clear();this.bursts=[];this.hp.clear();this.previous=null;
    this.recoil=-Infinity;this.lastBurst=this.lastShout=0;
  }
  private sync(w:WorldState){
    if(this.cast!==w.polly||w.elapsedMs<this.lastTime){
      this.cast=w.polly;
      this.clearVenue();
    }
    this.lastTime=w.elapsedMs;
  }
  bursts:Burst[]=[];
  private hp=new Map<string,number>();
  private corpses=new Map<string,{sprite:any,born:number,x:number}>();
  private front:any;
  private ground:any;
  private band:any[]=[];
  private stageBand:any[]=[];
  private lastBurst=0;
  private lastShout=0;
  private jax:any;
  private bassist:any;
  private foley:Foley;
  private slipping=false;
  private hits=new WeakSet<Actor>();
  private played=new WeakSet<object>();
  private previous:Actor['attack']=null;
  private labels:any[]=[];
  private cues=new WeakSet<Shot>();
  private drawAttack(w:WorldState,offset:number,bass:boolean){
    const gun=w.club.attacks[bass?'bass':'jax'],s=gun.shot;
    const label=this.labels[bass?1:0],g=this.front;
    label.setVisible(false);
    if(!s||s.start>w.elapsedMs)return;
    const blitz=!bass&&w.lineup.drums.id==='blitz';
    const rook=!bass&&w.lineup.drums.id==='rook';
    const age=w.elapsedMs-s.start, color=bass?0xffbd37:blitz?0xbfff28:rook?0xff533e:0x44ffde;
    if(!bass)tintLabel(label,blitz?'#bcff38':rook?'#ff9672':'#70ffe8');
    const x=s.x-offset,y=s.y,tx=s.tx-offset,ty=s.ty;
    if(age<CONTACT){
      const sprite=bass?this.bassist:this.jax;
      sprite.setFlipX(tx<x);
      if(age<WINDUP){
        g.lineStyle(3,color,.95);g.strokeCircle(x,y,36-26*age/WINDUP);
        for(let i=0;i<6;i++)flare(g,x,y,14+age/14,2,i*tau/6+age*.006,color,.85);
        return;
      }
      const t=(age-WINDUP)/(CONTACT-WINDUP);
      const point=(u:number)=>({x:x+(tx-x)*u,y:y+(ty-y)*u-(bass?15:blitz?(s.beat??1)*10:rook?(s.second?36:5):65)*Math.sin(u*Math.PI)});
      for(let i=12;i>=0;i--){
        const u=Math.max(0,t-i*.026),p=point(u),q=point(Math.min(t,u+.026));
        g.lineStyle(13-i*.85,color,(1-i/13)*.66);g.lineBetween(p.x,p.y,q.x,q.y);
        g.lineStyle(3,0xffffed,1-i/13);g.lineBetween(p.x,p.y,q.x,q.y);
        if(bass&&i%4===0&&u>0){g.lineStyle(3,color,1-i/16);g.strokeEllipse(p.x,p.y,16,56-i*2);}
      }
      const p=point(t);
      g.fillStyle(color);g.fillCircle(p.x,p.y,11);
      g.fillStyle(0xffffff);g.fillCircle(p.x,p.y,6);
      return;
    }
    if(!s.hit)return;
    const t=(age-CONTACT)/760;
    if(t<.45){
      g.lineStyle(4,color,1-t/.45);g.strokeCircle(tx,ty,16+t*145);
      for(let i=0;i<9;i++)flare(g,tx,ty,52+t*60,5,i*tau/9,color,1-t/.45);
    }
    label.setVisible(true).setText((bass?'BASS ':blitz?'BLITZ '+(s.beat??1)+' ':rook?(s.second?'ROOK II ':'ROOK I '):'JAX ')+(s.ko?'KO':s.interrupted?'BREAK':'−'+Number(s.hit.toFixed(2))))
      .setPosition(Math.max(55,Math.min(905,tx)),ty-88-t*32).setAlpha(Math.min(1,(1-t)*4));
  }
  private ringside:Ringside;
  private environment:LivingWorld;
  private numbers:any[]=[];
  constructor(private scene:any){
    this.ringside=new Ringside(scene);
    this.environment=new LivingWorld(scene);
    for(let i=0;i<6;i++)this.numbers.push(scene.add.text(0,0,'',{fontFamily:'monospace',fontSize:'16px',fontStyle:'bold',stroke:'#130920',strokeThickness:4}).setOrigin(.5).setDepth(8990).setVisible(false));
    this.labels=['#70ffe8','#ffd067'].map(color=>scene.add.text(0,0,'',{fontFamily:'monospace',fontSize:'17px',fontStyle:'bold',color,stroke:'#150c1c',strokeThickness:5}).setOrigin(.5).setDepth(9000));
    this.foley=new Foley(scene.sound?.context);
    scene.events.once('shutdown',()=>this.foley.dispose());
    this.front=scene.add.graphics().setDepth(8500);
    this.ground=scene.add.graphics().setDepth(1);
    this.bassist=scene.add.sprite(0,0,"band",4).setOrigin(.5,1).setScale(.73);
    this.jax=scene.add.sprite(0,0,'band',0).setOrigin(.5,1).setScale(.73).setDepth(60);
    this.stageBand=[326,634].map((x,i)=>({
      sprite:scene.add.sprite(x,277,'band',8+i*4).setOrigin(.5,1).setScale(.78).setFlipX(i===1).setDepth(18).setVisible(false),
      name:scene.add.text(x,282,i?'FINN / VOX':'VIX / RIFF',{fontFamily:'monospace',fontSize:'12px',fontStyle:'bold',color:i?'#ffcd75':'#e7a6ff',stroke:'#1c0914',strokeThickness:4}).setOrigin(.5,0).setDepth(350).setVisible(false)
    }));
    this.band=[310,735,1190,1530,1880,1990,2250,2350].map((x,i)=>{
      const sprite=scene.add.sprite(x,300,'band',0).setOrigin(.5,1).setScale(.59).setDepth(15).setTint(0xbda6bc);
      sprite.setFlipX(i%2===1);
      return {sprite,x,index:i%4};
    });
  }
  // Called after damage, before the encounter can remove the last victim.
  capture(w:WorldState){
    this.sync(w);
    const f=w.polly.performance;
    if(f?.dodge&&!this.slipping)this.foley.play('swish');
    this.slipping=!!f?.dodge;
    for(const q of f?.parts??[])if(q.landed&&!q.missed&&!this.played.has(q)){
      this.played.add(q);
      this.foley.play(q.id==='dex'?'bass':q.id==='finn'?'slam':q.id===w.lineup.rhythm?'swing':q.id==='rook'?'kick2':'snare');
    }
    for(const key of ['jax','bass'] as const){
      const s=w.club.attacks[key].shot;
      if(s&&w.elapsedMs-s.start>=WINDUP&&!this.cues.has(s)){
        this.foley.play(key==='bass'?'bass':w.lineup.drums.id==='blitz'?(s.beat===3?'snare':'kick1'):w.lineup.drums.id==='rook'?(s.second?'kick2':'kick1'):'snare');
        this.cues.add(s);
      }
    }
    const attack=w.polly.attack;
    if(attack!==this.previous&&attack?.phase==='ACTIVE'){
      this.previous=attack;this.hits=new WeakSet<Actor>();
      this.foley.play(attack.definition.id==='HEAVY'?'swing':'swish');
    }
    const seen=new Set<string>();
    for(const actor of [w.polly,...w.enemies]){
      seen.add(actor.id);
      const old=this.hp.get(actor.id)??actor.maxHp;
      this.hp.set(actor.id,actor.hp);
      if(actor.hp>=old)continue;
      const ko=actor.hp<=0,player=actor.kind==='POLLY';
      if(player)this.recoil=w.elapsedMs;
      const power=ko?1.6:old-actor.hp>2?1.38:old-actor.hp>1.3?1:.72;
      this.foley.play(ko?'down':power>1?'slam':'hit');
      const dir=player?-actor.facing:w.polly.facing;
      const row=rows.indexOf(actor.kind);
      const x=actor.position.x,y=actor.position.y;
      const direct=!player&&attack?.phase==='ACTIVE'&&attack.hitVictimIds.has(actor.id)&&!this.hits.has(actor);
      if(direct)this.hits.add(actor);
      const hit=direct?(attack!.special??attack!.definition.id):'';
      const color=hit==='counter'?0x55dfff:hit==='sweep'?0x76ffce:hit==='breakdown'?0xff3470:hit==='HEAVY'?0xffad27:ink[actor.kind];
      this.bursts.push({x,y:y-73,dir,power,color,born:w.elapsedMs,ko,row,hit,damage:old-actor.hp,boss:!!actor.boss});
      if(ko&&!player){
        const sprite=this.scene.add.sprite(x,y,actor.foe?'foe-'+actor.foe.id:actor.ylva?'ylva':actor.vale?'vale':actor.axel?'axel':actor.vice?'vice':actor.boss?'bouncer':'react',actor.foe||actor.boss?7:row*4+3).setOrigin(.5,1).setDepth(y).setScale(actor.boss?1:.82).setFlipX(dir>0);
        this.corpses.set(actor.id,{sprite,born:w.elapsedMs,x});
      }
      if(power>1&&!access.steady&&!motion.matches)
        this.scene.cameras.main.shake(90,.003*power);
    }
    for(const id of this.hp.keys())if(!seen.has(id))this.hp.delete(id);
  }
  roadSound(speed:number,impact:boolean,swipe:boolean){
    this.foley.rev(speed);
    if(impact)this.foley.play('slam');
    else if(swipe)this.foley.play('swish');
  }
  draw(w:WorldState,offset:number,music:Pulse){
    const beat=music.beat,reaction=w.elapsedMs-this.recoil;
    this.sync(w);
    const g=this.front,base=this.ground;
    g.clear();base.clear();
    this.environment.draw(w,offset,music,()=>this.foley.play('slam'));
    const stage=layout(w);
    this.ringside.draw(w,offset,base,g);
    for(const {sprite,x,index} of this.band){
      sprite.setVisible(!w.club.inside&&index!==0&&(x<1800?w.polly.position.x<1650:w.polly.position.x>=1650));
      const feet=360+index%2*4;
      sprite.setPosition(x-offset,feet);
      if(sprite.visible){
        base.fillStyle(0x080513,.7);base.fillEllipse(x-offset,feet,64,10);
      }
      sprite.setTexture('living',stroke(['jax','dex','vix','finn'][index],music));
      plant(sprite,feet);
    }
    const s=w.club.stage,t=w.elapsedMs;
    this.stageBand.forEach(({sprite,name},i)=>{
      const guest=w.gig?.id;
      const id=guest??w.lineup.rhythm;
      const on=guest?!i:i?singer(w):guitar(w);
      sprite.setVisible(on);name.setVisible(on);
      if(!on)return;
      const x=guest?163:i?960-stage.wing:stage.wing;
      const y=stage.deck,foot=stage.floor+10;
      sprite.x=x;sprite.y=y;name.x=x;name.y=y+4;
      const trim=i?0xffc365:stage.hue;
      // The front fascia extends all the way from the deck to the floor.
      base.fillStyle(0x070511,.63);base.fillEllipse(x,foot,164,14);
      base.fillStyle(0x100d19,.98);base.fillRect(x-71,y,142,foot-y);
      for(let yy=y+21;yy<foot-3;yy+=4){
        base.fillStyle(0x332a38,.85);base.fillRect(x-60,yy,120,1);
      }
      base.fillStyle(0x64556a,.9);base.fillRect(x-71,foot-3,142,3);
      base.fillStyle(0x43394a,1);base.fillRect(x-71,y-6,142,8);
      base.fillStyle(trim,.78);base.fillRect(x-71,y+1,142,2);
      for(const side of [-1,1]){
        base.fillStyle(0x746473,.9);base.fillRect(x+side*65-2,y+4,4,foot-y-4);
        base.fillStyle(trim,.52);base.fillRect(x+side*65-2,y+6,4,3);
      }
      base.fillStyle(0x07050c,.92);base.fillEllipse(x,y-1,86,8);
      const hot=i?s.answer>t:s.burst>t;
      sprite.setFlipX(i===1);
      animateMember(w,i?'finn':id,sprite,music,reaction,offset);
      const move=id==='lux'?'STAR':id==='iris'?(s.weakUntil>t?'K NOW':'7 + 7 + 2'):id==='sable'?'TREMOLO':'RIFF';
      if(name.style.backgroundColor!=='#100d19')name.setBackgroundColor('#100d19');
      name.setText(i?(hot?'CALL!  K NOW':'FINN / VOX'):guest?guest.toUpperCase():id.toUpperCase()+' / '+move);
      base.fillStyle(i?0xffb963:0xcb6bff,hot?.28:.09);
      base.fillTriangle(sprite.x,128,sprite.x-67,sprite.y,sprite.x+67,sprite.y);
    });
    if(guitar(w)&&s.burst>t){
      if(this.lastBurst!==s.burst){this.foley.play('swish');this.lastBurst=s.burst;}
      const a=(s.burst-t)/500;
      if(w.lineup.rhythm==='lux'){
        const x=s.starX,y=s.starY-64;
        g.lineStyle(5,0xff55bc,a);g.lineBetween(this.stageBand[0].sprite.x,this.stageBand[0].sprite.y-70,x,y);
        for(let j=0;j<10;j++)flare(g,x,y,(j%2?38:82)*(1.4-a),5,j*tau/10+a, j%2?0xff5bc9:0xffde58,a);
        g.lineStyle(3,0xfff1c2,a);g.strokeCircle(x,y,75*(1-a)+12);
        if(s.bounceX&&a<.8){
          const bx=s.bounceX,by=s.bounceY-64,mx=(x+bx)/2+36;
          g.lineStyle(3,0xffda62,a);g.lineBetween(x,y,mx,y-82);g.lineBetween(mx,y-82,bx,by);
          for(let j=0;j<6;j++)flare(g,bx,by,35,4,j*tau/6-a,0xffe855,a);
        }
      }else{
        g.lineStyle(3,w.lineup.rhythm==='iris'?0x4bfcff:w.lineup.rhythm==='sable'?0xff345d:0xee91ff,.8*a);
        g.lineBetween(this.stageBand[0].sprite.x,this.stageBand[0].sprite.y-59,w.polly.position.x,s.lane-24);
        for(let j=-1;j<=1;j++)g.strokeEllipse(w.polly.position.x,s.lane-24,600*(1-a)+15,48+j*17);
      }
    }
    if(s.duelUntil>t){
      const u=1-(s.duelUntil-t)/1100,x=w.polly.position.x,y=w.polly.position.y-65;
      const ice=s.duelName==='Black Ice',color=ice?0x9dfaff:0xff50b0;
      g.lineStyle(5,color,1-u);
      if(ice){
        for(let j=-7;j<=7;j++){
          const sx=x+j*64,sy=y+57;
          g.fillStyle(j%2?0x997bff:color,.55*(1-u));
          g.fillTriangle(sx-20,sy,sx+17,sy,sx+32,sy-(j%2?140:90)*Math.sin(u*Math.PI));
        }
      }else{
        g.strokeEllipse(x,y,154,170);
        for(let j=0;j<22;j++){
          const theta=tau*j/22+u*.65;
          flare(g,x+500*u*Math.cos(theta),y+150*u*Math.sin(theta),84,6,theta,j%2?0xcfff29:color,1-u);
        }
      }
    }
    if(singer(w)&&s.shout>0&&t-s.shout<600){
      if(this.lastShout!==s.shout){this.foley.play('slam');this.lastShout=s.shout;}
      const a=(t-s.shout)/600;
      g.lineStyle(4,0xffc365,1-a);
      for(let j=0;j<3;j++)g.strokeCircle(this.stageBand[1].sprite.x,this.stageBand[1].sprite.y-76,12+380*a+18*j);
    }
    if(s.bonus>t){
      g.lineStyle(3,0x81ffdb,.8);g.strokeEllipse(w.polly.position.x,w.polly.position.y-62,120,148);
    }
    this.bassist.setVisible(w.club.bass);
    if(w.club.bass){
      const f=w.club.bassist,x=f.x-offset,y=f.y;
      this.bassist.setPosition(x,y).setAlpha(Math.abs(f.x-w.polly.position.x)<51?.42:1).setFlipX(f.left).setDepth(y-.6);
      base.fillStyle(0x100918,.63);base.fillEllipse(x,y,68,12);
      base.lineStyle(2,0xffca58,.7);base.strokeEllipse(x,y,66,12);
    }
    const j=w.jax;
    this.jax.setVisible(j.enabled);
    if(j.enabled){
      const f=w.club.drummer,x=f.x-offset,y=f.y;
      base.fillStyle(0x100918,.63);base.fillEllipse(x,y,68,12);
      const held=w.enemies.find(e=>e.id===j.target);
      this.jax.setPosition(x,y).setAlpha(Math.abs(f.x-w.polly.position.x)<51?.42:1).setFlipX(f.left).setDepth(y-.5);
      const rook=w.lineup.drums.id==='rook';
      const blitz=w.lineup.drums.id==='blitz';
      base.lineStyle(2,blitz?0xcfff29:rook?0xff533e:0x4feacc,.7);base.strokeEllipse(x,y,66,12);
      if(held){
        const tx=held.position.x-offset,ty=held.position.y;
        const age=w.elapsedMs-(j.until-1750);
        if(age<380){
          const t=age/380;
          g.lineStyle(3,0x4feacc,1-t);g.strokeCircle(x,y-55,10+70*t);
          g.lineBetween(x,y-55,tx,ty-70);
        }
        for(let i=0;i<3;i++){
          const theta=i*tau/3+age/175;
          const sx=tx+Math.cos(theta)*31,sy=ty-122+Math.sin(theta)*7;
          for(let n=0;n<4;n++)flare(g,sx,sy,7,2,n*tau/4,0xffe86f,1);
        }
      }
    }
    this.drawAttack(w,offset,false);
    this.drawAttack(w,offset,true);
    if(j.enabled)animateMember(w,w.lineup.drums.id,this.jax,music,reaction,offset,w.club.drummer.walking?w.club.drummer.steps:undefined);
    if(w.club.bass)animateMember(w,'dex',this.bassist,music,reaction,offset,w.club.bassist.walking?w.club.bassist.steps:undefined);
    reflection(this.jax,w.club.drummer.y,stage.wet,stage.hue);
    reflection(this.bassist,w.club.bassist.y,stage.wet,stage.hue);
    answerFX(w,g,offset,this.stageBand,this.jax,this.bassist);
    for(const [id,c] of this.corpses){
      const p=(w.elapsedMs-c.born)/850;
      if(p<0||p>=1){c.sprite.destroy();this.corpses.delete(id);continue;}
      const fall=Math.min(1,p*2.7),dir=c.sprite.flipX?1:-1;
      if(c.sprite.texture?.key?.startsWith("foe-"))c.sprite.setFrame(fall<.19?12:fall<.92?13:7);
      c.sprite.setX(c.x-offset+dir*(1-(1-fall)**2)*43).setY(c.sprite.depth-28*Math.sin(fall*Math.PI)).setAngle(dir*(1-fall)*28).setAlpha(Math.min(1,2-2*p));
      plant(c.sprite,c.sprite.depth-28*Math.sin(fall*Math.PI));
      base.fillStyle(0x080414,.57*(1-p));base.fillEllipse(c.sprite.x,c.sprite.depth,104,14);
    }
    for(const item of w.pickups){
      if(item.broken)continue;
      const x=item.x-offset+(item.heldBy?w.polly.facing*32:0),y=item.y-(item.heldBy?45:0);
      const pen=item.heldBy?g:base;
      if(!item.heldBy){
        base.fillStyle(0xffda56,.24);base.fillEllipse(x,y,29,7);
        base.lineStyle(1,0xffdf81,.9);base.strokeEllipse(x,y,23+Math.cos(beat*tau)*5,6);
      }
      if(item.kind==='BOTTLE'){
        pen.fillStyle(0x125139);pen.fillRect(x-5,y-22,10,22);pen.fillRect(x-2,y-31,4,10);
        pen.fillStyle(0x76e095);pen.fillRect(x-4,y-21,2,18);
        pen.fillStyle(0xfff5b7);pen.fillRect(x-5,y-15,10,8);pen.fillRect(x-3,y-31,6,2);
      }else{
        pen.lineStyle(3,0xc2bdc1);pen.lineBetween(x,y,x,y-81);pen.lineBetween(x-11,y-81,x+10,y-81);
        pen.fillStyle(0x27212e);pen.fillEllipse(x,y,33,6);pen.fillCircle(x+10,y-81,7);
        pen.lineStyle(2,0xfce0ab);pen.strokeCircle(x+10,y-81,6);
      }
    }
    for(const a of [w.polly,...w.enemies]){
      if(a.state==='KO')continue;
      const x=a.position.x-offset,y=a.position.y,d=a.facing;
      const down=a.state==='DOWN';
      const span=down?108:a.boss?95:76;
      const cast=(x-480)*.067;
      base.fillStyle(0x070512,.28);base.fillEllipse(x+cast,y+4,span+Math.abs(cast),16);
      base.fillStyle(0x070512,.72);base.fillEllipse(x,y,span,9);
      const speed=Math.hypot(a.velocity.x,a.velocity.y);
      if(speed>26&&!this.quiet.matches){
        const phase=(t/310+x*.001)%1,trail=x-a.velocity.x*.09;
        if(stage.wet){
          base.lineStyle(1,0xa5eafa,.66*(1-phase));
          base.strokeEllipse(trail,y+2,16+phase*54,4+phase*9);
        }
        for(let j=0;j<5;j++){
          const u=(phase+j*.23)%1;
          base.fillStyle(stage.wet?0x93dffa:stage.hue,.68*(1-u));
          base.fillRect(trail+(j-2)*6-a.velocity.x*.08*u,y-36*u*(1-u),3,2);
        }
      }
      if(a.kind!=='POLLY'&&!a.boss&&a.hp<a.maxHp){
        g.fillStyle(0x140c1d,.88);g.fillRect(x-24,y-134,48,6);
        g.fillStyle(ink[a.kind],1);g.fillRect(x-23,y-133,46*a.hp/a.maxHp,4);
      }
      const atk=a.attack;
      if(atk && a.state==='ATTACK'){
        const def=atk.definition,h=def.id==='HEAVY',kick=def.id==='L3';
        const t=(atk.elapsedMs-def.startupMs)/def.activeMs;
        if(h&&t<0){
          const charge=atk.elapsedMs/def.startupMs;
          for(let i=0;i<8;i++){
            const angle=tau*i/8+charge,r=55-32*charge;
            flare(g,x-d*16+Math.cos(angle)*r,y-104+Math.sin(angle)*r,12*charge,1.8,angle,0xffcf54,charge);
          }
        }
        if(t>=0&&t<1.45){
          const p=Math.min(t,1),alpha=Math.min(1,(1.45-t)*2.2);
          const cross=def.id==='L2';
          const end=h?-.36+1.44*p:kick?.44-1.1*p:cross?.35-1.06*p:-.38+.79*p;
          const span=(h?2.2:kick?-1.38:cross?-1.22:.92)*(.55+.45*p);
          sweep(g,x,y-(h?73:kick?59:79),d,h?def.rangeX+5:def.rangeX+10,h?75:kick?49:32,end-span,end,h?0xffad21:kick?0x51fbff:cross?0xca76ff:0xff3781,alpha);
          if(atk.special==='counter'){
            for(let i=-2;i<=2;i++){
              g.lineStyle(i?2:5,0x7cffff,alpha*.84);
              g.lineBetween(x+d*(i*i*5-26),y-70+9*i,x+d*(def.rangeX-9*i*i),y-70+i*3);
            }
          }
          if(atk.special==='sweep'){
            base.lineStyle(3,0x51ffce,alpha);base.strokeEllipse(x+d*27,y,75+p*112,14+p*45);
          }
          if(atk.special){
            const tint=atk.special==='sweep'?0x48ffd8:atk.special==='counter'?0x66caff:0xff4d92;
            sweep(g,x,y-(kick?28:74),d,def.rangeX+12,kick?23:65,end-span-.44,end-.25,tint,alpha*.88);
          }
          if(!h)for(let i=0;i<3;i++)flare(g,x+d*(38+i*7),y-68-i*7,29,1.8,d>0?Math.PI:0,0xffebe0,alpha*.85);
        }
      }
      if(a.kind==='POLLY')continue;
      if(a.foe){districtFX(a,w,base,g,offset);continue;}
      const color=ink[a.kind],ms=a.archetypeTimerMs;
      if(a.state==='THREATEN'){
        const head=x+d*18;
        for(let i=0;i<4;i++)flare(g,head,y-108,5+t*10,2,tau*i/4+t,color,.95);
        base.fillStyle(color,.15+t*.3);base.fillEllipse(x+d*35,y,92*t,9);
      }
      if(a.state!=='ATTACK'&&!(a.state==='RECOVER'&&ms<95))continue;
      const alpha=a.state==='RECOVER'?1-ms/95:1;
      if(a.kind==='GLAM')sweep(g,x,y-76,d,67,42,-1.15,.65,color,alpha);
      if(a.kind==='PROG'){
        for(let i=0;i<3;i++){
          const u=x+d*(32+16*i+Math.min(ms,90)*.15);
          g.lineStyle(3-i*.6,i===1?0xffffff:color,alpha);
          g.lineBetween(u,y-97,u+12*d,y-75);g.lineBetween(u+12*d,y-75,u,y-53);
        }
      }
      if(a.kind==='PUNK'){
        for(let i=0;i<10;i++)flare(g,x-d*14,y-30-6*i,36+(i*37+ms*.6)%64,1.6,d>0?Math.PI:0,i%3?color:0xffffce,alpha*.82);
      }
    }
    this.bursts=this.bursts.filter(b=>visibleBurst(w.elapsedMs,b.born));
    let count=0;
    for(const text of this.numbers)text.setVisible(false);
    for(const b of this.bursts){
      const p=(w.elapsedMs-b.born)/390,x=b.x-offset,y=b.y,k=b.power;
      const radius=(1-(1-p)**3)*60*k;
      const slam=b.hit==='breakdown'||b.hit==='HEAVY';
      if((b.hit||!b.row||b.ko)&&count<this.numbers.length){
        const text=this.numbers[count++];
        const label=b.ko?(b.boss?'HEADLINER KO':'KO'):b.hit==='counter'?'RIPOSTE':b.hit==='breakdown'?'SMASH':'';
        const value=Number(b.damage.toFixed(2));
        tintLabel(text.setText(label+(label?' ':'')+'−'+value),!b.row?'#ff8e8e':b.ko||slam?'#ffdc6b':'#93ffed')
          .setPosition(Math.max(65,Math.min(895,x+b.dir*(28+p*21))),y-19-43*p)
          .setScale(1+Math.max(0,.28-p)).setAlpha(Math.min(1,4*(1-p))).setVisible(true);
      }
      if(access.soft||motion.matches)continue;
      if(slam||b.ko){
        const r=radius*(b.boss&&b.ko?1.62:1.11),floor=y+73;
        base.lineStyle(4-3*p,b.color,.97*(1-p));base.strokeEllipse(x,floor,r*2,r*.56);
        for(let i=0;i<12;i++){
          const a=i*tau/12+.31,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.28;
          base.lineStyle(i%2?2:3,i%2?0xffdb62:b.color,1-p);
          base.lineBetween(x+dx*.18,floor+dy*.18,x+dx*.57+6,floor+dy*.52);
          base.lineBetween(x+dx*.57+6,floor+dy*.52,x+dx,floor+dy);
          const h=(1-p)*Math.sin(Math.PI*p)*(i%2?43:81);
          g.fillStyle(i%2?b.color:0xffcb5c,.85*(1-p));
          g.fillTriangle(x+dx-4,floor+dy,x+dx+5,floor+dy,x+dx*1.2,floor+dy-h);
        }
      }
      if(b.hit==='counter'||b.hit==='sweep'||b.hit==='breakdown'){
        for(const s of [-1,1]){
          const v=s*radius*.8;
          g.lineStyle(3,b.color,1-p);g.lineBetween(x-v,y-radius*.58,x+v,y+radius*.58);
        }
      }
      if(p<.56){
        g.lineStyle(4*(1-p),b.color,1-p/.56);g.strokeCircle(x,y,radius*.7);
      }
      for(let i=0;i<18;i++){
        const angle=i*2.4,dist=radius*(.55+(i*13%17)/19);
        const u=x+dist*Math.cos(angle)+b.dir*radius*.32,v=y+dist*Math.sin(angle)+p*p*41;
        flare(g,u,v,k*(1-p)*(i%3?19:32),k*(1-p)*2.8,angle,i%2?0xffda64:b.color,1-p);
      }
      if(p<.27){
        for(let i=0;i<10;i++)flare(g,x,y,tau*k*(i%2?3:5)*(1-p*2),4*k,i*tau/10+.22,i%2?0xffbb55:b.color,.68*(1-p));
        g.lineStyle(2,b.color,.75*(1-p));g.strokeCircle(x,y,7*k*(1-p));
      }
    }
  }
}
