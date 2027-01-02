// A lost context can recover in-place. Never reload a running fight on a timer.
const flag='polly.graphics.lost';
export function useCanvas(){
  const mode=new URLSearchParams(location.search).get('renderer');
  const active='polly.graphics.active';
  let recover=!!(document as Document & {wasDiscarded?:boolean}).wasDiscarded;
  try{
    recover ||= sessionStorage.getItem(active)==='1'||sessionStorage.getItem(flag)==='1';
  }catch{}
  const canvas=mode==='canvas'||(mode!=='webgl'&&recover);
  // A renderer crash skips pagehide. Keep the next launch in Canvas for
  // this tab, while allowing an explicit WebGL retry.
  function mark(running:boolean){
    try{
      if(running&&!canvas)sessionStorage.setItem(active,'1');
      else sessionStorage.removeItem(active);
    }catch{}
  }
  try{
    if(mode==='webgl')sessionStorage.removeItem(flag);
    else if(recover)sessionStorage.setItem(flag,'1');
  }catch{}
  mark(true);
  window.addEventListener('pagehide',()=>mark(false));
  window.addEventListener('pageshow',()=>mark(true));
  return canvas;
}
export function watchGraphics(canvas:HTMLCanvasElement,signal:AbortSignal,block:(on:boolean)=>void){
  let panel:HTMLDivElement|undefined;
  let timer:number|undefined;
  function clear(){
    clearTimeout(timer);
    panel?.remove();panel=undefined;
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    if(panel)return;
    try{sessionStorage.setItem(flag,'1');}catch{}
    block(true);
    const box=panel=document.createElement('div');
    box.setAttribute('role','status');
    box.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;gap:20px;background:#110c1e;color:#ffdc76;text-align:center;font:bold 17px monospace';
    box.textContent='SHOW PAUSED  •  Restoring graphics…';
    document.body.append(box);
    timer=window.setTimeout(()=>{
      const button=document.createElement('button');
      button.textContent='RELOAD IN CANVAS MODE  •  Last saved checkpoint';
      button.style.cssText='background:#82ffdb;color:#140919;padding:14px;font:inherit;cursor:pointer';
      button.onclick=()=>{
        const url=new URL(location.href);
        url.searchParams.set('renderer','canvas');
        location.replace(url.href);
      };
      box.append(button);
    },5000);
  },{signal});
  canvas.addEventListener('webglcontextrestored',()=>{
    if(!panel)return;
    clear();
    try{sessionStorage.removeItem(flag);}catch{}
    block(false);
  },{signal});
  signal.addEventListener('abort',clear,{once:true});
}
