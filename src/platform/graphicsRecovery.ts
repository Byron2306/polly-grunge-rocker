// A lost context can recover in-place. Never reload a running fight on a timer.
const flag='polly.graphics.lost';
export function useCanvas(){
  const mode=new URLSearchParams(location.search).get('renderer');
  if(mode==='canvas'||mode==='webgl')return mode==='canvas';
  try{return sessionStorage.getItem(flag)==='1';}catch{return false;}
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
