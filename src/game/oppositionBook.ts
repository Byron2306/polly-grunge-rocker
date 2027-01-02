import {motion,access} from '../platform/access.js';
import {foeArt} from '../platform/asset.js';
import {opposition} from '../render/opposition.js';
import {createEnemy} from '../sim/enemies.js';
import {cast,fighters,foeMove,groundTime,recoveryMs,rush,zones,type FoeId} from '../sim/foes.js';
import type {ActorState} from '../sim/types.js';

const notes:Record<FoeId,string>={
  suds:'Get behind the backhand. When she spins, dodge across lanes instead.',
  stunt:'Light hits build pressure but Crash keeps charging. Stop him with a heavy.',
  vesper:'Step out of the bell wave. The second toll brings it back in.',
  relay:'Leave the centre, then cut back in. In the second act, reverse the order.',
  censor:'Let the shield train pass one lane over. Chase it down during recovery.',
  flashbulb:'When the camera locks on, move away from the marked spot.',
  splicer:'The second blade cuts lower down the street. Step up past the first.',
  voss:'Leave the lane, clear the cross, then watch for the returning feedback.',
  dial:'That pause is a feint. Let the second thrust go by before you commit.',
  prism:'Cut diagonally out of the cross. The corners are clear.',
  pendulum:'The weight sweeps through to the back. Clear the lane on either side.',
  maestro:'Cut time marks a diagonal. For Hollow chord, hug the conductor.',
  spray:'The fan gets wider at range. Slip behind her before the spray.',
  leopard:'The landing hurts. Leave the marked spot while he’s in the air.',
  diva:'Stay close as the note expands. Hit back from inside the ring.',
  crust:'Slip past the knee early. His recovery is short.',
  chain:'Get right inside the swing. The first 48 pixels are clear.',
  skater:'Sidestep the board. He keeps rolling after the kickflip.',
  shred:'Three notes down one lane. Move across it and wait out the third.',
  saw:'He speeds up when you swing. Save the heavy for after the cut.',
  biker:'He charges faster during your recovery. Avoid swinging at empty space.',
  butcher:'The hook pulls you in. Change lanes as soon as he winds up.',
  surgeon:'Centre, forward, back. Step out of the entire row of strikes.',
  crusher:'The ground breaks on both sides. Step up or down, then close in.',
  berserker:'At half health the rush gets wider and longer. Give him extra room.',
  witch:'She aims ahead of you. Reverse direction once the needles lock.',
  cult:'Follow the tether. Interrupt the cast before the wounded fighter heals.',
  ratchet:'Cross the lane for Piston. Rupture rolls outward on both sides.'
};
const bosses=new Set(['suds','stunt','vesper','relay','voss','maestro','ratchet']);
const ids=Object.keys(fighters) as FoeId[];
export function installBook(route:HTMLElement){
  const panel=document.createElement('section');
  panel.hidden=true;panel.id='scout';
  panel.innerHTML=`<style>
  #scout{position:absolute;inset:0;background:#130e1e;color:#fff3d8;font:bold 1.55cqw monospace;padding:2cqw;display:grid;grid-template-rows:5cqw 31cqw 6cqw 5cqw;gap:1.1cqw}
  #scout div{display:flex;align-items:center;gap:1cqw}
  #scout strong{font:italic 1000 3cqw sans-serif;letter-spacing:-.13cqw;margin-right:auto;text-shadow:.22cqw .22cqw #e6265a}
  #scout select{font:inherit;color:#fff3d8;background:#2b1b30;padding:.85cqw;border:.14cqw solid var(--ink)}
  #scout canvas{width:100%;height:100%;background:#1b1427;image-rendering:pixelated}
  #scout output{color:var(--ink);white-space:nowrap;border-left:.4cqw solid;padding:.6cqw 1cqw;min-width:19cqw}
  #scout p{font-size:1.65cqw;line-height:1.38;margin:0}
  #scout input{flex:1;accent-color:var(--ink);cursor:pointer}
  #scout button{min-width:5cqw}
  #scout #roll{min-width:9cqw;background:var(--ink);color:#120e1a}
  </style>
  <div><strong>THE OPPOSITION</strong><button aria-label="Previous enemy">◀</button>
  <select aria-label="Enemy">${ids.map((id,i)=>'<option value="'+id+'">'+String(i+1).padStart(2,'0')+' / '+fighters[id].name+'</option>').join('')}</select>
  <button aria-label="Next enemy">▶</button><button>MAP ×</button></div>
  <canvas width="960" height="310" aria-label="Attack demonstration"></canvas>
  <div><output></output><p></p></div>
  <div><button id="roll">PAUSE</button><input type="range" min="0" step="1" aria-label="Fight timeline"><button>1×</button><button>MOVE 1</button><button>ACT 1</button></div>`;
  route.append(panel);
  const [prev,next,exit,roll,speed,move,phase]=Array.from(panel.querySelectorAll('button'));
  const select=panel.querySelector('select')!,slider=panel.querySelector('input')!;
  const label=panel.querySelector('output')!,canvas=panel.querySelector('canvas')!,g=canvas.getContext('2d')!;
  const open=route.querySelector<HTMLButtonElement>('#opposition')!,main=route.querySelector('main')!;
  const image=new Image();
  let actor:ReturnType<typeof createEnemy>,time=0,last=0,rate=1,cycle=0,act=1,request=0,playing=true;
  let sequence:[ActorState,number,string][];
  function choose(){
    const id=select.value as FoeId,c=fighters[id];
    actor=createEnemy('PUNK');cast(actor,id);actor.facing=1;actor.boss=bosses.has(id);
    const f=actor.foe!;
    actor.hp=[66,40,20][act-1];
    f.act=act;f.rage=act>1&&(id!=='voss'||act===3);
    f.wind=c.wind*(f.rage?.74:1);f.start=355;f.x=355+Math.min(c.reach,190);f.y=235;
    move.hidden=!(id==='ratchet'||id==='maestro'||(id==='suds'&&act===1));
    f.cycle=cycle;move.textContent='MOVE '+(cycle+1);
    phase.hidden=!actor.boss&&id!=='berserker';phase.textContent='ACT '+act;
    panel.style.setProperty('--ink','#'+c.color.toString(16).padStart(6,'0'));
    panel.querySelector('p')!.textContent=notes[id];
    image.src=foeArt('assets/foes/'+id+'.webp');
    sequence=[['APPROACH',1100,'APPROACH'],['THREATEN',f.wind,'WINDUP'],['ATTACK',c.active,'STRIKE'],
      ['RECOVER',recoveryMs(f),'PUNISH'],['HURT',180,'HIT'],['KNOCKBACK',260,'LAUNCH'],
      ['DOWN',groundTime(actor),'DOWN'],['GETUP',155,'GET UP'],['IDLE',720,'READY']];
    slider.max=String(Math.ceil(sequence.reduce((n,s)=>n+s[1],0))-1);
    time=0;refresh();
  }
  function frame(now:number){
    if(panel.hidden||!panel.isConnected)return;

    if(playing)time=(time+Math.min(75,now-last)*rate)%(Number(slider.max)+1);
    last=now;slider.value=String(Math.floor(time));
    let t=time,index=0;
    while(index<sequence.length-1&&t>=sequence[index][1])t-=sequence[index++][1];
    const [state,ms,title]=sequence[index],u=t/ms,f=actor.foe!,c=fighters[f.id];
    actor.state=state;actor.archetypeTimerMs=t;f.travel=Math.min(time,1100)*c.speed/1000;
    const progress=index<2?0:index>2?1:Math.min(1,u*(f.id==='leopard'?1.5:1));
    actor.position.x=f.start+rush(actor)*progress-(index===0?(1-u)*c.speed*1.1:0)-(index>=5?50*(index===5?u:1):0);
    actor.position.y=f.y;
    const ink=panel.style.getPropertyValue('--ink'),live=state==='ATTACK';
    g.fillStyle='#1b1427';g.fillRect(0,0,960,310);
    g.strokeStyle='#3a2a45';g.lineWidth=1;
    for(let y=180;y<310;y+=30){g.beginPath();g.moveTo(0,y);g.lineTo(960,y);g.stroke()}
    for(let x=-150;x<1150;x+=60){g.beginPath();g.moveTo(480+(x-480)*.74,180);g.lineTo(x,310);g.stroke()}
    if(live||state==='THREATEN')for(const z of zones(actor)){
      g.strokeStyle=live?'#ff4061':'#ffcb59';g.fillStyle=g.strokeStyle+(live?'55':'22');g.lineWidth=3;
      g.fillRect(z.x-z.w,z.y-z.h,z.w*2,z.h*2);g.strokeRect(z.x-z.w,z.y-z.h,z.w*2,z.h*2);
    }
    g.fillStyle='#0b0918';g.beginPath();g.ellipse(actor.position.x,f.y,66,10,0,0,Math.PI*2);g.fill();
    const pose=opposition(actor,t);
    g.imageSmoothingEnabled=false;
    if(image.complete&&image.naturalWidth)g.drawImage(image,pose.frame%4*192,Math.floor(pose.frame/4)*160,192,160,Math.round(actor.position.x+pose.x-138),Math.round(f.y+pose.y-230),276,230);
    g.fillStyle=ink;g.font='bold 18px monospace';g.fillText(actor.boss?'HEADLINER':'CREW',22,32);
    g.font='italic 900 32px sans-serif';g.textAlign='right';g.fillText(foeMove(actor).toUpperCase(),936,44);
    g.fillStyle='#ffefda';g.font='bold 17px monospace';g.fillText('TELL '+Math.round(f.wind)+' ms   /   ACTIVE '+c.active+' ms',936,74);
    g.textAlign='left';g.fillStyle=ink;g.fillRect(0,305,960*u,5);
    label.textContent=title+' '+((ms-t)/1000).toFixed(2)+'s';
    if(playing)request=requestAnimationFrame(frame);
  }
  function refresh(){
    if(panel.hidden)return;
    cancelAnimationFrame(request);last=performance.now();frame(last);
  }
  image.onload=refresh;
  function play(value:boolean){playing=value;roll.textContent=playing?'PAUSE':'PLAY';refresh()}
  function close(){cancelAnimationFrame(request);panel.hidden=true;main.hidden=false;open.focus()}
  open.onclick=()=>{main.hidden=true;panel.hidden=false;choose();play(!motion.matches);select.focus()};
  exit.onclick=close;
  select.onchange=()=>{act=1;cycle=0;choose()};
  [prev,next].forEach((button,i)=>button.onclick=()=>{select.selectedIndex=(select.selectedIndex+ids.length+(i?1:-1))%ids.length;act=1;cycle=0;choose()});
  roll.onclick=()=>play(!playing);
  slider.oninput=()=>{time=Number(slider.value);play(false)};
  speed.onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;speed.textContent=rate+'×'};
  move.onclick=()=>{cycle=1-cycle;choose()};
  phase.onclick=()=>{act=act%(select.value==='voss'?3:2)+1;choose()};
  return {close,visible:()=>!panel.hidden};
}
