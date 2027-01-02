import {asset} from '../platform/asset.js';
import {access,motion} from '../platform/access.js';

// Eight bars of Rent's Due. Keep the film independent of the combat clock.
const shots=[
  ['17:41  /  SOUTH BANK','The last bus went by without stopping.'],
  ['17:48  /  REHEARSAL ROOM','The landlord took the spare amp.'],
  ['17:49  /  POLLY','He missed the one under my bed.'],
  ['17:56  /  JAX','“I’ve got the van.”'],
  ['18:01  /  THREE BLOCKS LATER','Jax had the keys. The van was another story.'],
  ['18:03  /  THE RAT HOLE','Two names on the bill. Ten quid between us.'],
  ['TONIGHT ONLY','POLLY  +  JAX'],
  ['','']
];
export function openingNight(){
  const box=document.createElement('dialog');
  box.id='openingNight';box.setAttribute('aria-label','Opening Night • introduction');
  box.innerHTML=`<style>
  #openingNight{width:min(100vw,177.77dvh);height:min(56.25vw,100dvh);max-width:100vw;max-height:100dvh;border:0;padding:0;background:#100c19;color:#fff6da;overflow:hidden;container-type:inline-size}
  #openingNight::backdrop{background:#07060b}
  #openingNight canvas{width:100%;height:100%}
  #openingNight nav{position:absolute;right:2%;top:3%;display:flex;gap:1cqw}
  #openingNight button{background:#100917e6;border:1px solid #ffca55;font:bold max(12px,1.52cqw) monospace;color:#ffda78;min-height:36px;padding:.5em .9em}
  #openingNight button:focus-visible{outline:3px solid #87ffe8}
  #openingNight footer{position:absolute;left:5%;bottom:7%;max-width:88%;font:bold 2.6cqw/1.3 sans-serif;text-shadow:0 2px 4px black}
  #openingNight small{display:block;color:#ffcf57;font:bold 1.7cqw monospace;letter-spacing:.12em;margin-bottom:.6em}
  #openingNight progress{position:absolute;bottom:0;left:0;width:100%;height:.42cqw;accent-color:#ff447e}
  </style><canvas width="960" height="540" aria-hidden="true"></canvas>
  <footer aria-live="polite"><small></small><span></span></footer>
  <nav><button>PAUSE</button><button autofocus>SKIP »</button></nav><progress max="20" aria-label="Introduction"></progress>`;
  document.body.append(box);
  const [pause,skip]=Array.from(box.querySelectorAll('button'));
  const canvas=box.querySelector('canvas')!,g=canvas.getContext('2d')!;
  const bar=box.querySelector('progress')!,label=box.querySelector('small')!,line=box.querySelector('span')!;
  let finish:(advance?:boolean)=>void=()=>{},toggle=()=>{};
  function play(volume:number,done:()=>void){
    if(box.open)return;
    const images=['environment/rat-hole/production/zone1-far.png','garage.png','cast0.webp',
      'environment/rat-hole/production/zone1-mid.png','motion/polly.png','club.png','title.png'].map(file=>{
        const img=new Image();img.src=asset('assets/'+file);return img;
      });
    const song=new Audio();
    if(volume>0){song.volume=Math.min(1,volume*access.music/100);song.src=asset('assets/music/rent.mp3');}
    let frame=0,time=0,last=performance.now(),shot=-1,paused=false,closed=false;
    const calm=motion.matches;
    const available=(i:number)=>images[i].complete&&images[i].naturalWidth>0;
    const shade=g.createLinearGradient(0,240,0,540);
    shade.addColorStop(0,'#08051200');shade.addColorStop(1,'#080512f7');
    function paint(){
      const i=Math.min(7,Math.floor(time/2.5)),u=calm?.5:time/2.5-i;
      if(i!==shot){shot=i;[label.textContent,line.textContent]=shots[i];}
      bar.value=time;
      g.fillStyle='#130e20';g.fillRect(0,0,960,540);
      const bg=[0,1,1,1,3,3,5,6][i];
      const zoom=i===7?1:1.04+.09*(i%2?1-u:u);
      if(available(bg))g.drawImage(images[bg],(1-zoom)*480,(1-zoom)*270,960*zoom,540*zoom);
      if(i===2||i===3){
        g.fillStyle='#12091fa8';g.fillRect(0,0,960,540);
        const x=i===2?305-40*u:95+40*u;
        g.fillStyle=i===2?'#fa3977':'#ffc950';g.fillRect(x-12,0,555,540);
        if(available(2))g.drawImage(images[2],0,(i-2)*324,323,323,x,0,540,540);
      }
      if(i===4&&available(4)){
        const n=calm?0:Math.floor(time*10)%4;
        g.drawImage(images[4],n*192,160,192,160,-85+820*u,257,288,240);
      }
      if(i===0||i===4||i===5){
        g.strokeStyle='#a1ddff63';g.beginPath();
        for(let j=0;j<125;j++){
          const t=calm?0:time,x=((j*193+3000-t*110)%1000+1000)%1000,y=(j*91+t*(410+j%5*55))%570-30;
          g.moveTo(x,y);g.lineTo(x-4,y+19);
        }
        g.stroke();
      }
      if(i===6){
        for(let j=0;j<4;j++){
          const x=120+j*235,dx=calm?0:100*Math.sin(time*3+j);
          g.fillStyle=j%2?'#ff366638':'#ffcb5138';g.beginPath();g.moveTo(x,0);
          g.lineTo(x+dx-135,460);g.lineTo(x+dx+135,460);g.fill();
        }
      }
      if(i!==7){g.fillStyle=shade;g.fillRect(0,0,960,540);}
      if(!calm&&(time<.5||time>19.45)){
        g.fillStyle='rgba(8,5,17,'+Math.max(1-time*2,(time-19.45)/.55)+')';g.fillRect(0,0,960,540);
      }
    }
    function tick(now:number){
      const delta=Math.max(0,now-last)/1000;last=now;
      // Keep rolling even if the stream stalls or autoplay is refused.
      time=Math.max(time+delta,song.currentTime);
      if(time>=20){finish();return;}
      if(time>19&&volume>0)song.volume=Math.min(song.volume,1-time+19);
      paint();frame=requestAnimationFrame(tick);
    }
    function sync(){
      cancelAnimationFrame(frame);
      if(paused||document.hidden){song.pause();return;}
      if(song.src)void song.play().catch(()=>{});
      last=performance.now();frame=requestAnimationFrame(tick);
    }
    toggle=()=>{paused=!paused;pause.textContent=paused?'RESUME':'PAUSE';sync();};
    finish=(advance=true)=>{
      if(closed)return;
      closed=true;cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',sync);
      song.pause();song.removeAttribute('src');song.load();
      images.length=0;
      box.close();canvas.width=960;pause.onclick=skip.onclick=box.oncancel=null;finish=toggle=()=>{};
      if(advance)done();
    };
    pause.textContent='PAUSE';pause.onclick=toggle;skip.onclick=()=>finish();
    box.oncancel=e=>{e.preventDefault();finish();};
    document.addEventListener('visibilitychange',sync);
    box.showModal();paint();sync();
  }
  return {play,visible:()=>box.open,key(e:KeyboardEvent){
    if(e.code==='Escape'||e.code==='Space'){
      e.preventDefault();if(!e.repeat)(e.code==='Escape'?finish:toggle)();
    }
  },dispose(){finish(false);box.remove();}};
}
