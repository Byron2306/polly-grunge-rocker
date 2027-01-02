import {motion,access} from '../platform/access.js';
import {correction} from '../render/contact.js';
import {asset} from '../platform/asset.js';
import {positionFrame,stroke,drawing,cheerFrame,type Pulse} from '../render/living.js';
import type {Pair} from './live.js';

export function concert(host:HTMLElement){
  const stage=document.createElement('section');
  stage.id='concert';
  stage.innerHTML=`<style>
  #concert{position:relative;isolation:isolate;overflow:hidden;height:24cqw;border:1px solid #a74b80;
    background:center 55%/cover;display:none;box-shadow:inset 0 -3cqw 4cqw #100a20}
  #console.watch #concert{display:block}
  #console.watch main>article:not(#calls),#console.watch #chem,#console.watch main>p{display:none}
  #concert:before{content:"";position:absolute;inset:0;background:linear-gradient(#0b082488,#180d2c44 72%,#130820ea)}
  #concert:after{content:"";position:absolute;inset:auto 0 0;height:3.5cqw;background:#150e1d;border-top:.15cqw solid #a74b80;z-index:-1}
  #concert div:after{content:"";position:absolute;bottom:2.9cqw;left:14%;width:72%;height:1.1cqw;background:#06030ed9;border-radius:50%;z-index:-1}
  #concert div{position:absolute;width:20%;height:100%;bottom:0;text-align:center}
  #concert i{position:absolute;transform-origin:bottom center;bottom:3.5cqw;left:-10%;width:120%;aspect-ratio:1.2;background-size:800% 2000%;image-rendering:pixelated;filter:drop-shadow(0 .5cqw .2cqw #100616)}
  #concert div:before{content:"";position:absolute;inset:0 -10% 3cqw;background:linear-gradient(#fff5ae09,#ffc07448);
    clip-path:polygon(36% 0,64% 0,100% 100%,0 100%);opacity:var(--power)}
  #concert div[data-solo=true]:before{background:linear-gradient(#93ffea11,#4affd4ab)}
  #concert img{position:absolute;width:99%;left:3%;bottom:3.4cqw;image-rendering:pixelated}
  #concert b{position:absolute;bottom:.7cqw;left:15%;width:70%;padding:.45cqw;background:#100916ed;border-bottom:2px solid #ff558c}
  #concert div[data-solo=true] b,#console #watch[aria-pressed=true]{background:#82ffe3;color:#131326}
  #console #watch{color:#85ffe5}
  #console header{gap:.5cqw}
  #console header h1{font-size:2.7cqw}
  #console header button{padding:.7cqw;font-size:1.25cqw}
  </style>`;
  stage.style.backgroundImage='url("'+asset('assets/club.png')+'")';
  const reduced=motion;
  const slots=[0,2,3,1,-1].map((strip,i)=>{
    const box=document.createElement('div'),sprite=document.createElement('i'),label=document.createElement('b');
    box.style.left=i*20+'%';box.append(sprite,label);stage.append(box);
    sprite.style.backgroundImage='url("'+asset('assets/living.webp')+'")';
    if(i===0){
      const kit=new Image();kit.alt='';kit.src=asset('assets/kit25.webp');sprite.after(kit);
    }
    sprite.style.transform=i>2?'scaleX(-1)':'';
    return {strip,sprite,box,label};
  });
  host.querySelector('header')!.after(stage);
  const toggle=host.querySelector<HTMLButtonElement>('#watch')!;
  const trade=host.querySelector<HTMLButtonElement>('#stageTrade')!;
  function show(on:boolean){
    host.classList.toggle('watch',on);
    toggle.textContent=on?'MIXER':'STAGE';
    toggle.setAttribute('aria-pressed',String(on));trade.hidden=!on;
  }
  show(false);
  toggle.onclick=()=>show(!host.classList.contains('watch'));
  trade.onclick=()=>host.querySelector<HTMLButtonElement>('#trade')!.click();
  return {
    show,
    draw(p:Pulse,pair:Pair,levels:number[],isolate:number,loaded:boolean){
      if(!host.classList.contains('watch'))return;
      const ids=[pair.kit,'dex','polly',pair.guitar,'finn'];
      slots.forEach(({strip,sprite,box,label},i)=>{
        const id=ids[i],solo=p.featured.includes(id);
        const power=strip<0?.35:levels[strip];
        const silent=isolate>=0&&isolate!==strip;
        const entrance=p.beat<1&&loaded;
        const frame=!loaded?drawing(id,'step',1):reduced.matches?drawing(id,'play',0):
          entrance?drawing(id,'step',Math.floor(p.beat*4)):
          p.beat%32>=30&&!solo?cheerFrame(id,p.beat):stroke(id,p);
        positionFrame(sprite,frame);
        sprite.dataset.frame=String(frame);
        sprite.style.opacity=silent?'.44':'1';
        const bounce=Math.abs(Math.sin(Math.PI*p.beat));
        sprite.style.bottom=3.5-correction('living',frame,1,1,0,false)*.125+'cqw';
        sprite.style.transform=reduced.matches?'':`scaleY(${1-bounce*(solo?.038:.014)})`;
        if(strip===0){
          const kit=box.querySelector('img')!;
          kit.style.opacity=silent?'.45':'1';
          kit.style.transform=reduced.matches?'':`scaleY(${1-.03*power})`;
          kit.style.transformOrigin='bottom';
        }
        box.dataset.solo=String(solo&&!silent);
        box.style.setProperty('--power',String(reduced.matches?.5:silent?.1:solo?1:.18+power*.67));
        label.textContent=(solo?'★ ':'')+id.toUpperCase();
      });
    }
  };
}
