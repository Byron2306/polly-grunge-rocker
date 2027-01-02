import {motion,access} from '../platform/access.js';
import {correction} from '../render/contact.js';
import {asset} from '../platform/asset.js';
import type {Actor} from '../sim/types.js';
import type {WorldState} from '../sim/world.js';
import {headliner,moveName} from '../sim/headliners.js';
import type {installRehearsal} from '../music/rehearsal.js';
import {readBanner,type StageAudio} from '../music/voices.js';
import {credits,endings} from '../sim/capital.js';
import {cast,stroke,cheerFrame} from '../render/living.js';
import {inks} from '../render/ensemble.js';
import {crowdPose} from '../render/livingWorld.js';

const ids=['bouncer','vice','axel','vale','ylva','ratchet','maestro','voss','suds','stunt','vesper','relay'];
const bills=[
  ['THE RAT HOLE','Last call. Everybody out.'],
  ['THE STAR PIT','There’s only room for one name in lights.'],
  ['THE CHAIN PIT','You came all this way for a scrap of tape?'],
  ['THE BONE ORGAN','Your brother sounds better my way.'],
  ['ECLIPSE','You kept one message. I kept every harmony.'],
  ['UNIT 13','No ticket? Then stay behind the fence.'],
  ['LAST MOVEMENT','Even the silence belongs to my score.'],
  ['DAWN STAGE','I gave you a stage.'],
  ['SPIN CYCLE','Six years of quarters. Pay up.'],
  ['LAST PICTURE SHOW','Stay in frame. I only do one take.'],
  ['LOW WATER','Listen for the bell on its way back.'],
  ['DEAD CHANNEL','Let’s see who’s still listening.']
];
export function billing(e:Actor){
  const key=e.foe?.id??(e.vice?'vice':e.axel?'axel':e.vale?'vale':e.ylva?'ylva':'bouncer');
  const n=ids.indexOf(key);
  return {n,venue:bills[n][0],quote:bills[n][1],name:headliner(e),move:moveName(e)};
}
export function setlist(choice:number){
  return [...endings[choice===1?0:1],...credits];
}
const events=[7,1,0,4,5,6,2,3,8];
const colors=['#ffad46','#ff559f','#ff7e38','#ff5267','#82dcff','#ffcc56','#61ffe1','#ff5379'];
const seats=[[480,358],[210,285],[295,352],[660,352],[560,361],[392,275],[116,350],[591,276],[758,284],[843,353]];
const hex=(id:string)=>'#'+(inks[id]??0xff6b87).toString(16).padStart(6,'0');

export function cinema(deck:ReturnType<typeof installRehearsal>,audio:StageAudio,voices:()=>boolean){
  const el=document.createElement('dialog');
  el.id='cinema';el.setAttribute('aria-label','World Tour cinema');
  el.innerHTML=`<style>
  #cinema{width:min(100vw,177.77dvh);max-width:100vw;max-height:100dvh;aspect-ratio:16/9;container-type:inline-size;background:#0a0711;color:#fff1d6;border:0;padding:0;overflow:hidden}
  #cinema::backdrop{background:#06040a}
  #cinema [hidden]{display:none}
  #cinema section,#cinema canvas{position:absolute;inset:0;width:100%;height:100%}
  #cinema section{background:repeating-linear-gradient(-12deg,#100916 0 6px,#231328 7px 8px);font:900 italic 2cqw sans-serif}
  #cinema figure{position:absolute;margin:0;inset:2% auto 2% 0;width:54%;background-size:400% 300%;clip-path:polygon(0 0,100% 0,80% 100%,0 100%)}
  #cinema article{position:absolute;top:12%;right:4%;width:49%;transform:rotate(-3deg);text-align:right}
  #cinema b{display:block;font:italic 1000 6.6cqw/.94 sans-serif;text-transform:uppercase;letter-spacing:-.32cqw;text-shadow:.4cqw .4cqw #100513,.65cqw .65cqw var(--ink);margin:2cqw 0}
  #cinema em{background:var(--ink);color:#130b19;padding:.4cqw 1cqw}
  #cinema p{font:700 2.45cqw/1.25 sans-serif;text-wrap:balance;text-shadow:0 2px black}
  #cinema small{color:var(--ink);font:bold 1.8cqw monospace}
  #cinema button{position:absolute;bottom:2.4%;right:2%;font:bold 1.6cqw monospace;color:#fff1d6;background:#110b1aed;padding:1.1cqw 1.6cqw;border:.15cqw solid #ffcf6a;cursor:pointer}
  #cinema button:focus-visible{outline:2px solid #fff}
  #cinema i{position:absolute;bottom:0;left:0;height:.45cqw;background:var(--ink);transform-origin:left;width:100%}
  </style><section><figure></figure><article><em></em><b></b><p></p><small></small></article></section>
  <canvas width="960" height="540"></canvas><i></i><button></button>`;
  document.body.append(el);
  const canvas=el.querySelector('canvas')!,g=canvas.getContext('2d')!;
  const scene=el.querySelector('section')!,portrait=el.querySelector('figure')!,button=el.querySelector('button')!;
  const bar=el.querySelector('i')!,reduced=motion;
  portrait.style.backgroundImage='url("'+asset('assets/headliners.webp')+'")';
  const seen=new WeakSet<Actor>();
  let raf=0,complete=()=>{},concert=false;
  function close(){
    if(!el.open)return;
    cancelAnimationFrame(raf);el.close();
    if(concert)audio.stop();
    window.dispatchEvent(new Event('blur'));
    const done=complete;complete=()=>{};done();
  }
  button.onclick=close;
  el.oncancel=e=>{e.preventDefault();close()};
  function mount(show:boolean,done:()=>void){
    concert=show;complete=done;
    canvas.hidden=!show;scene.hidden=show;
    button.textContent=show?'CONTINUE ▶':'L  SKIP »';
    window.dispatchEvent(new Event('blur'));el.showModal();button.focus();
  }
  function loop(draw:(dt:number)=>void){
    let last=performance.now();
    function frame(now:number){
      const dt=Math.max(0,Math.min(150,now-last));last=now;
      if(!document.hidden)draw(dt);
      if(el.open)raf=requestAnimationFrame(frame);
    }
    raf=requestAnimationFrame(frame);
  }
  function entrance(w:WorldState){
    if(el.open)return true;
    if(w.club.finished||w.club.delay||w.passage||!w.polly.hp)return false;
    const boss=w.enemies.find(e=>e.boss&&e.hp>0&&!seen.has(e));
    if(!boss)return false;
    seen.add(boss);
    const {n,name,quote,venue,move}=billing(boss);
    el.style.setProperty('--ink',colors[n%8]);
    portrait.style.backgroundPosition=(n%4*100/3)+'% '+Math.floor(n/4)*50+'%';
    scene.querySelector('em')!.textContent=venue;
    scene.querySelector('b')!.textContent=name;
    scene.querySelector('p')!.textContent='“'+quote+'”';
    scene.querySelector('small')!.textContent='WATCH FOR  /  '+move.toUpperCase();
    mount(false,()=>{});
    if(!reduced.matches){
      portrait.animate([{translate:'-60% 0'},{translate:'0 0'}],{duration:350,easing:'ease-out'});
      scene.querySelector('article')!.animate([{translate:'70% 0'},{translate:'0 0'}],{duration:440,easing:'ease-out'});
    }
    let elapsed=0;
    loop(dt=>{elapsed+=dt;bar.style.transform='scaleX('+Math.max(0,1-elapsed/2450)+')';if(elapsed>=2450)close()});
    return true;
  }
  function finale(choice:number,done:()=>void){
    const images=['capital','living','world25','cast0','cast1'].map(file=>{
      const img=new Image();img.src=asset('assets/'+file+'.webp');return img;
    });
    const ready=(i:number)=>images[i].complete&&images[i].naturalWidth>0;
    const script=setlist(choice);
    let time=0,line=-1,voiceDone=true,started=0,cue=-1;
    audio.stop();audio.ambience(-1);
    mount(true,done);
    const text=(value:string,x:number,y:number,size:number,color:string)=>{
      g.fillStyle=color;g.font='italic 900 '+size+'px sans-serif';g.textAlign='center';
      g.fillText(value,x,y,y>470?655:900);
    };
    loop(dt=>{
      time+=dt;
      deck.frame(true,true);
      const pulse=deck.performance(time),beat=Math.max(0,pulse.beat);
      const motion=reduced.matches?0:beat;
      const act=Math.min(events.length-1,Math.floor(time/5000));
      if(cue!==act&&deck.live.running){
        cue=act;
        deck.live.rally(act===0&&choice!==1?8:events[act]);
      }
      const feature=pulse.featured[0]??['polly','jax','vix','rook','sable','iris','lux','blitz','finn'][act];
      const ink=hex(feature in inks?feature:'polly');
      el.style.setProperty('--ink',ink);
      const end=time>=45000;
      if(time>=4500&&line<script.length-1&&(line<0||time-started>=4900&&(voiceDone||time-started>10500))){
        line++;started=time;
        const words=readBanner(script[line]);
        if(words.length&&voices()){
          voiceDone=false;const index=line;
          audio.play(words,true,false,()=>{if(index===line)voiceDone=true});
        }
      }
      g.imageSmoothingEnabled=false;g.fillStyle='#100819';g.fillRect(0,0,960,540);
      if(ready(0))g.drawImage(images[0],836,470,836,470,0,0,960,540);
      g.fillStyle='#11072869';g.fillRect(0,0,960,540);
      for(let j=0;j<7;j++){
        const x=48+144*j,target=x+120*Math.sin(motion*.23+j*2);
        g.fillStyle=(j%2?ink:'#ffd369')+'30';
        g.beginPath();g.moveTo(x,0);g.lineTo(target-65,360);g.lineTo(target+65,360);g.fill();
      }
      g.fillStyle='#150c20';g.fillRect(0,274,960,156);
      g.fillStyle=ink;g.fillRect(0,274,960,4);g.fillRect(0,359,960,6);
      const wide=end||act===0||act===8;
      for(const n of [1,5,7,8,6,2,3,9,4,0]){
        const id=cast[n],[x,y]=seats[n],hot=id===feature;
        const size=hot?1.09:n===0?.96:.76;
        const frame=end?cheerFrame(id,motion):stroke(id,reduced.matches?{beat:Math.floor(beat/2),hits:{},featured:[]}:pulse);
        g.fillStyle='#06030c';g.beginPath();g.ellipse(x,y,52,7,0,0,Math.PI*2);g.fill();
        if(ready(1)){
          g.save();g.translate(x,y+correction('living',frame,size,size,0,false));if(x>500)g.scale(-1,1);
          g.drawImage(images[1],frame%8*192,Math.floor(frame/8)*160,192,160,-96*size,-160*size,192*size,160*size);g.restore();
        }
      }
      if(ready(2))for(let i=0;i<12;i++){
        const frame=crowdPose(motion,i,true)+4*(i%2);
        g.drawImage(images[2],frame%4*192,Math.floor(frame/4)*192,192,192,i*84-20,372,94,94);
      }
      if(!reduced.matches)for(let i=0;i<78;i++){
        g.fillStyle=i%2?ink:'#ffc96e';g.fillRect((i*151+28*Math.sin(beat*.36+i))%960,(i*71+time*.072)%456,4,6);
      }
      g.fillStyle='#0c0616eb';g.fillRect(0,0,960,64);g.fillRect(0,442,960,98);
      text(end?'UNIT 13   /   ALL AGES   /   NO COVER CHARGE':'NOBODY OWNS THE NOISE',480,43,33,ink);
      const n=cast.indexOf(feature),sheet=3+Math.floor(n/5);
      if(!wide&&n>=0&&ready(sheet)){
        const x=act%2?20:766;
        g.fillStyle=ink;g.fillRect(x-4,76,182,182);
        g.drawImage(images[sheet],324,n%5*324,320,320,x,80,174,174);
        g.fillStyle='#110818';g.fillRect(x,254,174,34);
        text(feature.toUpperCase(),x+87,279,23,ink);
      }
      const lines=line<0?[choice===1?'THE MASTERS   /   ON AIR':'LIVE FROM THE ROOF']:script[line].replace('★','/').split(/ {3,}(?=[A-Z]+ \/)/).filter(Boolean);
      lines.forEach((msg,i)=>text(msg,480,lines.length===1?480:468+i*26,22,'#fff0d5'));
      bar.style.transform='scaleX('+Math.min(1,time/45000)+')';
      if(end&&line===script.length-1)button.textContent='AFTER SHOW ▶';
    });
  }
  return {entrance,finale,visible:()=>el.open,key(e:KeyboardEvent){
    if(['Escape','Enter','Space','KeyL','KeyB'].includes(e.code)){
      e.preventDefault();if(!e.repeat)close();
    }
  },dispose(){cancelAnimationFrame(raf);el.remove()}};
}
