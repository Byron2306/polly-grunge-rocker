import {asset} from '../platform/asset.js';
import {access} from '../platform/access.js';

export function titleTrack(button:HTMLButtonElement,eligible:()=>boolean,level:()=>number){
  const player=new Audio(),events=new AbortController(),{signal}=events;
  player.loop=true;player.preload='none';
  player.src=asset('assets/music/backline-blitz-lux.mp3');
  let muted=false,allowed=false,request=0;
  function draw(){
    const playing=!player.paused;
    button.textContent=(playing?'Ⅱ':'▶')+'  BACKLINE';
    button.setAttribute('aria-pressed',String(playing));
    button.setAttribute('aria-label',(playing?'Pause':'Play')+' title music · Backline · Blitz and Lux');
  }
  function sync(){
    const target=level()*.64*access.music/100;
    player.volume=target;
    const on=eligible()&&!document.hidden&&!muted&&target>0;
    if(on===allowed)return;
    allowed=on;
    const id=++request;
    if(!on){player.pause();draw();return;}
    void player.play().catch(()=>{if(request===id){allowed=false;draw();}});
  }
  player.onplaying=player.onpause=player.onerror=draw;
  button.onclick=()=>{muted=!player.paused;if(!muted)allowed=false;sync();};
  // The title remains mounted underneath the studio, tour and story dialogs.
  const observer=new MutationObserver(sync);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  const menus=new MutationObserver(sync);
  menus.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
  document.addEventListener('visibilitychange',sync,{signal});
  window.addEventListener('polly-mix',sync,{signal});
  document.addEventListener('click',sync,{signal});
  window.addEventListener('pageshow',sync,{signal});
  window.addEventListener('pagehide',()=>{allowed=false;request++;player.pause();},{signal});
  draw();sync();
  return ()=>{observer.disconnect();menus.disconnect();events.abort();player.pause();player.removeAttribute('src');player.load();};
}
