import {group,grouping} from '../music/seven.js';
import {halls,scenes,lineTime,finale,password} from '../sim/meridian.js';
import type {WorldState} from '../sim/world.js';
import {foeLabel} from '../sim/foes.js';

export function meridianHud(w:WorldState,h:any){
  const a=w.punk!,m=a.prog!,g=h.graphics,t=w.elapsedMs,room=a.room,phase=m.clock%2500;
  const top=Math.min(window.innerHeight,window.innerWidth*9/16)<480?193:145;
  const show=(text:string)=>{
    g.fillStyle(0x100a22,.95);g.fillRoundedRect(69,top,822,36,6);
    g.fillStyle(0xfbb15a);g.fillRect(69,top,4,36);
    h.moveText.setOrigin(.5,0).setPosition(480,top+9).setFontSize(16).setColor('#ffdf95').setText(text).setVisible(true);
  };
  h.text.setText('PROG '+(room+1)+'/4  '+halls[room]);
  h.hpText.setText((a.practice?'PRACTICE':'MERIDIAN')+'  /  B MAP');
  const e=w.enemies.find(e=>e.hp>0);
  h.status.setText(e?foeLabel(e,'')+'  '+Math.ceil(e.hp)+' HP':room===1?'TRACK SEVEN   '+m.notes+'/7':'IRIS   /   '+group(m.clock));
  if(!w.polly.hp)return show('KO   •   TAP OR R TO RETRY   /   B MAP');
  if(w.club.finished)return show(finale[Math.floor((t-m.finish)/3600)%4]+'   •   ENTER / MAP');
  if(w.club.delay)return show(scenes[room][Math.max(0,scenes[room].length-Math.ceil(w.club.delay/lineTime))]+'   / L SKIP');
  if(room===1){
    for(let i=0;i<7;i++){
      const x=267+56*i+(i>=3?26:0)+(i>=5?26:0),next=i===m.notes;
      g.fillStyle(0x100c23,.95);g.fillRoundedRect(x-23,top+66,48,79,6);
      g.lineStyle(next?4:2,next?(m.wrong>t?0xff5476:0xffcc5d):i<m.notes?0x67ffdf:0x826498);
      g.strokeRect(x-22,top+67,46,77);
      const y=top+91;
      g.lineStyle(5,i<m.notes?0x67ffdf:0xffedcf);
      g.lineBetween(x,y,x,y+27);
      if(password[i]==='J'){g.lineBetween(x,y+27,x-10,y+27);g.lineBetween(x-10,y+27,x-10,y+19);}
      else{g.lineBetween(x,y+13,x+12,y);g.lineBetween(x,y+13,x+12,y+27);}
    }
    return show(m.until>t?m.notice:'PLAY THE LOCK   /   J LIGHT ×3    K HEAVY ×2    J LIGHT ×2');
  }
  if(room===2&&m.signal<3){
    const x=[320,700,490][m.signal],y=[460,378,420][m.signal];
    g.lineStyle(3,0x66ffed,1);g.strokeEllipse(x,y,126,65);
    g.fillStyle(0x66ffed,.18);g.fillEllipse(x,y,126,65);
    for(let i=-1;i<=1;i++)g.fillRect(x+10*i-3,y-43,6,18+10*Math.cos(t*.008+i));
  }
  if(m.lock){
    g.fillStyle(0xff466a,.26);g.fillRect(0,m.lane-27,960,54);
    g.lineStyle(3,0xff5267);g.strokeRect(0,m.lane-27,960,54);
  }
  const split=grouping(m.clock);
  for(let i=0;i<16;i++){
    const down=i===0||i===split[0]||i===split[0]+split[1];
    g.fillStyle(i===Math.floor(phase/156.25)?0xffcc56:down?0x6bf8fc:0x664794);
    g.fillRect(319+i*20,top+40,16,down?11:6);
  }
  show(m.until>t?m.notice:room===2&&m.signal<3?'RUN TO THE CYAN RELAY   /   SIGNAL '+m.signal+'/3':
    m.lock?(phase>=2060?'K NOW   /   CUT THE DOWNBEAT':'STEP OFF RED   /   OR WAIT FOR K'):
    'IRIS   /   '+group(m.clock)+'    •    '+(room===3?'COUNTER THE CONDUCTOR':'FOLLOW THE GOLD PULSE'));
}
