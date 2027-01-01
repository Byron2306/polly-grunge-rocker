import {foeLabel} from '../sim/foes.js';
import {crypts,speech,lineMs,patterns,outro} from '../sim/ossuary.js';
import type {WorldState} from '../sim/world.js';

export function ossuaryHud(w:WorldState,h:any){
  const g=h.graphics,a=w.punk!,d=a.death!,p=w.polly,t=w.elapsedMs,c=w.club;
  const small=Math.min(window.innerHeight,window.innerWidth*9/16)<480;
  const y=small?200:146;
  const status=(text:string,color='#9cffe8')=>{
    g.fillStyle(0x090918,.95);g.fillRoundedRect(67,y,826,37,5);
    g.fillStyle(0x42e6db);g.fillRect(67,y,4,37);
    h.moveText.setOrigin(.5,0).setPosition(480,y+9).setFontSize(16).setColor(color).setText(text).setVisible(true);
  };
  h.text.setText('DEATH '+(a.room+1)+'/4  '+crypts[a.room]);
  h.hpText.setText((a.practice?'PRACTICE':'THE OSSUARY')+'   /   B MAP');
  if(!p.hp)return status('KO   /   TAP OR R TO RETRY   •   B MAP','#ffaf73');
  if(c.finished)return status(outro[Math.floor((t-a.clock)/3400)%outro.length]+'   •   ENTER / MAP');
  if(c.delay){
    h.bandText.setText('L / USE   •   SKIP DIALOGUE');
    const line=speech[a.room][4-Math.ceil(c.delay/lineMs)];
    return status(line,line.startsWith('SABLE')?'#e1afff':line.startsWith('ROOK')?'#ffa673':'#9cffe8');
  }
  if(a.room===2){
    h.guide.setVisible(false);

    h.chain.setVisible(false);h.meter.setVisible(false);
    h.status.setText('NO TIMER   /   BONUS '+d.perfect+' of 12');
    h.bandText.setText('J LIGHT   •   K HEAVY');
    if(d.round===3)return status(d.notice);
    const beat=p.guided?625:312.5;
    const row=patterns[d.round],pulse=((w.songMs??d.cycle)%beat)/beat;
    status(d.fade>t?d.notice:['ROOK   /   PLAY THE FOUR LIT NOTES IN ORDER','SABLE   /   ANSWER THE KICKS','BLACK ICE   /   PLAY TOGETHER'][d.round]);
    g.fillStyle(0x070716,.95);g.fillRoundedRect(315,y+51,330,87,8);
    for(let j=0;j<4;j++){
      const x=333+75*j,color=row[j]==='J'?0xff8943:0xcd83ff;
      g.fillStyle(j<d.index?0x58ffe0:color,j===d.index?1:.34);
      g.fillRoundedRect(x,y+61,66,58,5);
      g.lineStyle(5,j===d.index?0x0b091b:0xffffff);
      const line=(u:number,v:number,z:number,b:number)=>g.lineBetween(x+u,y+v,x+z,y+b);
      if(row[j]==='J'){line(21,75,45,75);line(39,75,39,105);line(39,105,25,105);line(25,105,20,99);}
      else{line(22,73,22,106);line(22,91,44,73);line(22,91,44,107);}
    }
    g.fillStyle(0x6cffe1);g.fillRect(333,y+126,291*(1-pulse),4);
    return;
  }
  const foe=w.enemies.find(e=>e.hp>0);
  if(foe)h.status.setText(foeLabel(foe,foe.vale?'VALE':'CREW')+' '+Math.ceil(foe.hp)+' HP   /   '+(d.ward?'SEALS '+d.ward:'LINKS '+d.broken));
  const safe=a.room===1;
  if(a.lane){
    const ink=safe?0x4affde:0xff435a;
    g.fillStyle(ink,.24);g.fillRect(0,a.lane-32,960,64);
    g.lineStyle(3,ink);g.strokeRect(0,a.lane-32,960,64);
    const x=Math.max(0,d.mark-t)*.44;
    for(const i of [-1,1])g.fillRect(480+i*x,a.lane-32,8,64);
  }
  if(d.ward&&foe){
    const {x,y}=foe.position;
    g.lineStyle(3,0x71ffd3,.8);
    for(let j=0;j<d.ward;j++){
      const angle=t*.002+j*Math.PI;
      g.strokeCircle(x,y-81,81+j*8);
      g.fillStyle(0xffc56f);g.fillCircle(x+Math.cos(angle)*(81+j*8),y-81+Math.sin(angle)*(81+j*8),7);
    }
  }
  if(a.lane)return status(safe?'SABLE   /   STAY IN CYAN FOR +1 HP':'ROOK   /   GET OFF RED OR FINISH A LINK',safe?'#6affe5':'#ffae69');
  if(d.fade>t)return status(d.notice);
  if(d.link)return status((d.link===1?'ROOK CALLS   /   LAND K FOR SABLE':'SABLE CALLS   /   LAND J FOR ROOK')+'   '+((d.until-t)/1000).toFixed(1)+'s',d.link===1?'#dfa3ff':'#ffb363');
  status(d.ward?'BREAK EACH SEAL   /   LAND J THEN K OR K THEN J':'CHAIN J AND K HITS   /   BLACK ICE   •   +1 HP');
}
