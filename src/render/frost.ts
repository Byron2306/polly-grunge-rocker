import {foeLabel} from '../sim/foes.js';
import {curtainX,places,lines,endings,bells,speechMs} from '../sim/frost.js';
import type {WorldState} from '../sim/world.js';

export function frostHud(w:WorldState,h:any){
  const a=w.punk!,f=a.winter!,g=h.graphics,p=w.polly,c=w.club,t=w.elapsedMs;
  const top=Math.min(window.innerHeight,window.innerWidth*9/16)<480?196:147;
  const mint=0x79fbe3,pink=0xff6680;
  function banner(text:string,color='#bcf7ff'){
    g.fillStyle(0x080f21,.93);g.fillRoundedRect(80,top,800,39,5);
    g.fillStyle(0x95bbff);g.fillRect(80,top,3,39);
    h.moveText.setOrigin(.5,0).setPosition(480,top+10).setFontSize(16).setColor(color).setText(text).setVisible(true);
  }
  h.text.setText('BLACK '+(a.room+1)+'/4  '+places[a.room]);
  h.hpText.setText((a.practice?'PRACTICE':'FROSTMERE')+'   /   B MAP');
  if(a.room!==2){
    for(let i=0;i<96;i++){
      const z=1+i%3;
      const x=(i*211+t*.018*z+18*Math.sin(t*.001+i))%960;
      const y=(i*73+t*.023*z)%540;
      if(y<135||Math.abs(y-top-19)<23)continue;
      g.fillStyle(0xd5faff,.18+.105*z);g.fillRect(x,y,z,z);
    }
  }
  if(p.hp<=0)return banner('KO   •   TAP OR R TO RETRY   /   B MAP','#ffc180');
  if(c.finished){
    const close=[...endings[f.choice-1],'ROOK / That was beautiful.   SABLE / Tell anyone and I’ll deny it.',
      'YLVA / Voss sent six more reels to Iris. Ask her about track seven.'];
    return banner(close[Math.floor((t-a.clock)/3700)%4]+'   •   ENTER / MAP');
  }
  if(c.delay){
    const row=lines[a.room],s=row[row.length-Math.ceil(c.delay/speechMs)];
    h.bandText.setText('L / USE   •   SKIP DIALOGUE');
    return banner(s,s.startsWith('ROOK')?'#ffbd85':s.startsWith('SABLE')?'#eac5ff':'#afffea');
  }
  if(a.room===2){
    h.guide.setVisible(false);
    h.status.setText('SABLE  /  THE MASTER TAPE');
    h.bandText.setText('J LIGHT   •   K HEAVY');
    if(f.flash)return banner(f.choice===1?'SABLE / Let them hear us before we knew what a contract was.':'SABLE / Kill the tape. I want her to hear what I play now.');
    banner('CHOOSE THE ENCORE   /   HOW WILL YOU FACE YLVA?');
    for(let i=0;i<2;i++){
      const x=218+i*269;
      g.fillStyle(0x0c0a19,.94);g.fillRoundedRect(x,top+48,255,70,6);
      g.lineStyle(2,i?0xdaa0ff:mint);g.strokeRoundedRect(x,top+48,255,70,6);
    }
    h.chain.setPosition(346,top+60).setOrigin(.5,0).setColor('#85ffdd').setText('J  /  AIR THE TAPE\nHold the ring to heal').setVisible(true);
    h.meter.setPosition(615,top+60).setOrigin(.5,0).setColor('#e1beff').setText('K  /  PLAY LIVE\nEvade to hit back').setVisible(true);
    h.frostChoice=true;
    return;
  }
  if(a.room===1){
    h.status.setText('LAKE BELLS   '+f.next+' / 3');
    h.bandText.setText('MOVE CLOSE   •   J OR K TO RING');
    bells.forEach(([x,y],i)=>{
      const active=i===f.next,col=active?0xffd483:i<f.next?mint:0x7f8fa6;
      g.fillStyle(col,active?.17:.07);g.fillEllipse(x,y,134,68);
      g.lineStyle(2,col);g.strokeEllipse(x,y,134,68);
      g.fillStyle(0x211b26);g.fillRect(x-21,y-90,7,91);g.fillRect(x-21,y-91,45,7);
      g.lineStyle(2,col);g.lineBetween(x,y-84,x,y-68);
      const sway=i===f.next-1&&t<f.flash?Math.sin(t*.028)*7:0;
      g.fillStyle(col);g.fillCircle(x+sway,y-62,9);g.fillTriangle(x-14+sway,y-43,x+sway,y-73,x+14+sway,y-43);
      g.fillCircle(x+sway,y-40,3);
      if(active){g.lineStyle(2,col,.62);g.strokeCircle(x,y-57,24+6*Math.sin(t*.006));}
    });
  }else{
    const foe=w.enemies.find(e=>e.hp>0);
    if(foe)h.status.setText(foeLabel(foe,foe.ylva?'YLVA':'WARDEN')+'   '+Math.ceil(foe.hp)+' HP'+(foe.ylva&&foe.hp<=27?'   /   ECLIPSE':''));
  }
  if(f.wave){
    const age=t-f.wave,x=curtainX(f.edge,age);
    g.fillStyle(0x9862f0,.22);g.fillRect(x-27,310,54,191);
    for(let j=0;j<9;j++){
      g.lineStyle(2,j%2?0xcea5ff:0x88f7ff,.79);
      const u=x+j*6-24;
      g.lineBetween(u,499,u+12*Math.sin(j+t*.006),320+32*Math.sin(j+t*.003));
    }
    if(age<=850){
      g.fillStyle(0xc2acff,.78);g.fillRect(f.edge===1?925:0,332,35,154);
    }
  }
  if(f.watch||f.burst>t){
    const good=a.room===3&&f.choice===1,col=good?mint:pink;
    const r=f.watch?Math.max(0,(f.watch-t)/1290):0;
    g.fillStyle(col,f.watch?.12:.23);g.fillEllipse(f.x,f.y,178,88);
    g.lineStyle(3,col);g.strokeEllipse(f.x,f.y,178,88);
    if(r)g.strokeEllipse(f.x,f.y,178*r,88*r);
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6;
      g.lineBetween(f.x+90*Math.cos(angle),f.y+44*Math.sin(angle),f.x+104*Math.cos(angle),f.y+54*Math.sin(angle));
    }
    return banner(good?'AURORA   /   HOLD THE RING   •   +2 HP':'ICE FRACTURE   /   LEAVE THE RING OR DODGE',good?'#82ffdf':'#ffb99f');
  }
  if(f.wave)return banner('ECLIPSE   /   DODGE THROUGH THE VIOLET VEIL','#e7baff');
  if(f.until>t)return banner(f.notice);
  banner(a.room===1?'FOLLOW THE GOLD BELLS   /   STRIKE INSIDE THE CIRCLE':
    a.room===3?(f.choice===1?'TAPE   /   STAY INSIDE GREEN':'LIVE   /   ESCAPE RED TO TURN THE ECHO ON YLVA'):
    'SABLE / I leave for six years and they put a cover charge on the woods.');
}
