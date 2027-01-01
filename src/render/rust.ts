import {plant} from './contact.js';
import {jumpCue,yards,story,ending,type Rust} from '../sim/rust.js';
import type {WorldState} from '../sim/world.js';

export function banner(w:WorldState){
  const a=w.punk!,r=a.rust!,lines=story[a.room];
  if(!w.polly.hp)return 'WIPED OUT   /   TAP OR R TO RETRY   •   B MAP';
  if(w.club.finished)return ending[Math.floor((w.elapsedMs-a.clock)/3500)%3]+'   •   ENTER / MAP';
  if(r.ride&&w.polly.guided&&jumpCue(r))return document.body.classList.contains('touch-capable')?'DODGE   •   JUMP NOW':'SPACE   •   JUMP NOW';
  if(r.ride)return lines[Math.floor(r.time/3300)]??'J HIT BIKERS   •   DODGE BARRIERS   •   GREEN = REPAIR';
  if(w.club.delay)return lines[lines.length-Math.ceil(w.club.delay/2550)];
  if(a.lane)return a.room===4?'CHAIN SWEEP   /   STEP OFF RED OR HIT AXEL WITH K':'PIT SURGE   /   SIDESTEP OR LAND K';
  if(a.interrupt>w.elapsedMs)return 'BREAKER TRIPPED   /   RUSH CUT';
  if(a.amp)return 'K  •  SMASH THE '+['FUEL CELL','','BELT DRIVE','','SPEAKER'][a.room]+'   /   +2 HP & STAGGER';
  return a.room===4?'KIT / Hit him on the downbeat!':a.room?'BLITZ / I heard her. Why didn’t I stop playing?':'LUX / Shotgun!   BLITZ / It’s a bike.   LUX / I stand by it.';
}

export function rideArt(scene:any,h:any,r?:Rust){
  const sprites:any[]=h.bikes??=[];
  h.panorama?.setVisible(false);
  h.venue.setPosition?.(0,0);
  for(const b of sprites)b.setVisible(false);
  if(!r)return;
  const w:WorldState=h.world,g=h.graphics,t=r.time,scroll=r.metres*11;
  const off=scroll*.19%960;
  h.panorama??=scene.add.image(0,0,'rust',1).setOrigin(0,0).setDisplaySize(960,540).setDepth(9700);
  h.panorama.setVisible(true).setPosition(960-off,0);
  h.venue.setPosition(-off,0);
  h.guide.setVisible(false);h.meter.setVisible(false);h.chain.setVisible(false);
  h.text.setText(yards[w.punk!.room]+'   /   '+Math.ceil(Math.max(0,r.target-r.metres))+' m');
  h.hpText.setText('↑↓ STEER   J HIT   K BOOST   DODGE JUMP');
  h.status.setText(Math.round(r.speed*3.6)+' KM/H   •   '+r.score+' BIKERS DOWN');
  h.bandText.setText('NITRO '+(r.ready?(r.ready/1000).toFixed(1)+'s':'READY')+'    /    B MAP');
  g.fillStyle(0x291826);g.fillRect(12,130,288,5);
  g.fillStyle(0xffce44);g.fillRect(12,130,288*Math.min(1,r.metres/r.target),5);
  g.fillStyle(0x151629,.65);g.fillRect(0,314,960,226);
  for(let i=0;i<10;i++){
    const x=120*i-scroll%120;
    g.fillStyle(0xffb538);g.fillRect(x,314,100,5);
    g.fillStyle(0xf2dcac,.53);g.fillRect(x,369,65,3);g.fillRect(x,448,65,3);
    g.fillStyle(0xff5632,.65);g.fillRect(x,519,98,8);
  }
  for(let i=0;i<36;i++){
    g.fillStyle(i%2?0xff9b37:0xffdd98,.62);
    g.fillRect(1060-(scroll*(i%3+1)*.37+i*197)%1160,225+i*83%303,r.boost?59:13,2);
  }
  let count=0;
  function bike(frame:number,x:number,y:number,size:number,z=0){
    const b=sprites[count]??=scene.add.image(0,0,'riders').setOrigin(.5,1);
    count++;
    g.fillStyle(0x090714,.7);g.fillEllipse(x,y,size*.94,14);
    b.setFrame(frame).setVisible(true).setDisplaySize(size,size*(.86+.006*Math.sin(x+t*.034)))
      .setPosition(x,y-z).setDepth(9910+y/10)
      .setAngle(z?-12:0).clearTint();
    plant(b,y-z);
    return b;
  }
  bike(1,115+Math.sin(t*.003)*26,331,116);
  for(const o of r.traffic){
    const {x,y,kind}=o;
    if(kind>=2){bike(kind,x,y,120);continue;}
    if(kind===1){
      g.fillStyle(0x073a3e);g.fillRect(x-18,y-40,36,36);
      g.fillStyle(0x6affb8);g.fillRect(x-12,y-26,24,8);g.fillRect(x-4,y-34,8,24);
    }else{
      g.fillStyle(0x160f1b);g.fillRect(x-38,y-48,76,47);
      g.fillStyle(0xff481b);g.fillRect(x-37,y-47,74,6);
      g.lineStyle(8,0xffc543);for(let i=-31;i<26;i+=17)g.lineBetween(x+i,y-10,x+i+12,y-35);
    }
  }
  if(r.boost){
    g.fillStyle(0xff4817);g.fillTriangle(r.x-53,r.y-36,r.x-53,r.y-13,r.x-175,r.y-15);
    g.fillStyle(0xffdb63);g.fillTriangle(r.x-54,r.y-31,r.x-54,r.y-18,r.x-134,r.y-18);
  }
  const z=Math.sin(r.jump*Math.PI/650)*87;
  const hero=bike(0,r.x,r.y,146,z);
  if(t<r.hit)hero.setTint(0xff7568);
  if(r.swing>110){
    g.lineStyle(7,0x66ffdf);g.beginPath();g.arc(r.x+46,r.y-58-z,93,-1.13,1.1);g.strokePath();
  }
}
