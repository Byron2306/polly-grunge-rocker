import {script,venues,beatLine,shots,voices,endings,credits} from '../sim/capital.js';
import {foeLabel} from '../sim/foes.js';
import type {WorldState} from '../sim/world.js';

export function capitalHud(w:WorldState,h:any){
  const a=w.punk!,m=a.capital!,g=h.graphics,t=w.elapsedMs,room=a.room;
  const top=Math.min(window.innerHeight,window.innerWidth*9/16)<480?192:146;
  function banner(s:string,color='#ffe09e'){
    g.fillStyle(0x100a19,.94);g.fillRoundedRect(72,top,816,37,6);
    g.fillStyle(0xf4416f);g.fillRect(72,top,5,37);
    h.moveText.setOrigin(.5,0).setPosition(480,top+9).setFontSize(16).setColor(color).setText(s).setVisible(true);
  }
  const e=w.enemies.find(e=>e.hp>0);
  h.text.setText('FINAL '+(room+1)+'/4  '+venues[room]);
  h.hpText.setText((a.practice?'PRACTICE':'THE CAPITAL')+'   /   B MAP');
  h.status.setText(e?foeLabel(e,'')+'  '+Math.ceil(e.hp)+' HP'+(room===3?'  /  ACT '+m.phase:''):room===2?'ON AIR   '+m.shot+'/3':'NOBODY OWNS THE NOISE');
  if(!w.polly.hp)return banner('KO   •   TAP OR R TO RETRY   /   B MAP');
  if(w.club.finished){
    const lines=[...endings[m.choice===1?0:1],...credits];
    for(let i=0;i<74;i++){
      g.fillStyle([0xffce55,0x67ffeb,0xff5484][i%3],.76);
      g.fillRect((i*139+22*Math.sin(i+t*.002))%960,(i*79+t*.063)%535,6,3);
    }
    h.hpText.setText('TOUR COMPLETE   /   ENTER FOR MAP');
    return banner(lines[Math.floor((t-m.finish)/3760)%lines.length]);
  }
  if(w.club.delay)return banner(script[room][Math.max(0,script[room].length-Math.ceil(w.club.delay/beatLine))]+'  / L SKIP');
  if(m.until>t)return banner(m.notice,'#82ffdf');
  if(room===1&&!e)return banner(t<m.decision?'VAULT OPEN   /   CHOOSE THE FATE OF THE MASTERS':'J   AIR THE CLEARED TAKES      /      K   SEND THE MASTERS HOME');
  if(room===2&&m.shot<3){
    const [x,y]=shots[m.shot];
    g.fillStyle(0xff4f60,.15);g.fillRect(x-70,y-34,140,68);
    g.lineStyle(3,0xff4660);g.strokeRect(x-70,y-34,140,68);
    g.fillStyle(0xffc74e);g.fillRect(x-70,y+34,140*m.hold/620,7);
    return banner('CAMERA '+(m.shot+1)+'/3    •    STAND IN THE RED FRAME UNTIL GOLD');
  }
  if(room===3){
    const beat=Math.floor(m.clock/2500),id=beat%7,u=m.clock%2500;
    const key=id%2?'K':'J';
    g.fillStyle(0x110e21,.94);g.fillRect(259,top+38,442,13);
    g.fillStyle(0x216453);g.fillRect(556,top+40,143,9);
    g.fillStyle(u>=1680?0x75ffcf:0xffc36f);g.fillRect(261,top+40,438*u/2500,9);
    return banner(voices[id]+'   /   '+key+(u>=1680?' NOW!':' WHEN GREEN')+'    •    BREAK THE CUT',u>=1680?'#68ffe4':'#ffe3a6');
  }
  banner(['DODGE THE SHIELD   •   WATCH THE CAMERA','CLEAR THE VAULT   •   PROTECT THE MASTERS','TAKE THE STUDIO   •   CLEAR THE FLOOR'][room]);
}
