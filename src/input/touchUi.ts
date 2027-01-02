import {access} from '../platform/access.js';
import { TouchController } from './touch.js';

// Work in pad radii. Filter thumb jitter before the simulation normalises direction.
export function stickVector(x:number, y:number, running:boolean) {
  const length = Math.hypot(x,y);
  if (length < .14) return {x:0,y:0,outer:false};
  if (Math.abs(x)<Math.abs(y)*.13) x=0;
  if (Math.abs(y)<Math.abs(x)*.13) y=0;
  const scale = Math.min(1,(length-.14)/.86)/Math.hypot(x,y);
  return {x:x*scale,y:y*scale,outer:length >= (running ? .72 : .92)};
}

export function installTouchControls(controller: TouchController, doc: Document = document): () => void {
  const pad = doc.getElementById('move-pad');
  const stick = doc.getElementById('move-stick');
  const sprint = doc.getElementById('touch-sprint');
  if (!pad || !stick || !sprint) return () => {};
  const abort = new AbortController();
  const options = { signal: abort.signal };
  let owner:number|null=null, cx=0, cy=0, radius=1, outer=false;
  const runners=new Set<number>();
  function syncRun(){
    const active=outer||runners.size>0;
    controller.setSprint(active);
    sprint!.classList.toggle('held',active);
  }
  function center(){
    owner=null;
    outer=false;
    controller.resetMove();
    stick!.style.transform='';
    syncRun();
  }
  function reset(){
    runners.clear();
    center();
    controller.consumeIntent();
  }
  function move(e:PointerEvent){
    if(owner!==e.pointerId)return;
    const v=stickVector((e.clientX-cx)/radius,(e.clientY-cy)/radius,outer);
    controller.setMove(v.x,v.y);
    const auto=v.outer && doc.body.classList.contains('edge-run');
    if(auto!==outer){outer=auto;syncRun();}
    stick!.style.transform='translate('+v.x*radius*.46+'px,'+v.y*radius*.46+'px)';
  }
  pad.addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(owner!==null)return;
    owner=e.pointerId;
    const rect=pad.getBoundingClientRect();
    cx=rect.left+rect.width/2;
    cy=rect.top+rect.height/2;
    radius=Math.max(1,Math.min(rect.width,rect.height)/2);
    pad.setPointerCapture(e.pointerId);
    move(e);
  },options);
  pad.addEventListener('pointermove',move,options);
  sprint.addEventListener('pointerdown',e=>{
    e.preventDefault();
    sprint.setPointerCapture(e.pointerId);
    if(access.toggle&&runners.size)runners.clear();
    else runners.add(e.pointerId);
    syncRun();
  },options);
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const){
    pad.addEventListener(type,e=>{if(e.pointerId===owner)center();},options);
    sprint.addEventListener(type,e=>{if(!access.toggle&&runners.delete(e.pointerId))syncRun();},options);
  }
  const actions={
    dodge:()=>controller.pressDodge(), light:()=>controller.pressLight(),
    heavy:()=>controller.pressHeavy(), use:()=>controller.pressInteract()
  };
  for(const [name,action] of Object.entries(actions)){
    doc.getElementById('touch-'+name)?.addEventListener('pointerdown',e=>{
      e.preventDefault();
      action();
    },options);
  }
  for(const event of ['polly-reset','blur','pagehide','resize','orientationchange']){
    doc.defaultView?.addEventListener(event,reset,options);
  }
  doc.addEventListener('visibilitychange',reset,options);
  doc.addEventListener('webglcontextlost',reset,{...options,capture:true});
  return ()=>{abort.abort();reset();};
}
