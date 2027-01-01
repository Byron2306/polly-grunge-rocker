// Local device preferences stay separate from portable tour saves.
export function installPocket(title:HTMLElement){
  const poster=title.querySelector<HTMLElement>('#poster')!;
  poster.insertAdjacentHTML('beforeend',`
    <button id="thumbs">✥ CONTROLS</button>
    <dialog id="pocket" aria-label="Touch controls">
      <header>POCKET METAL <button id="donePocket">DONE ✓</button></header>
      <label>Move pad<select id="hand"><option value="left">Left thumb</option><option value="right">Right thumb</option></select></label>
      <label>Button size<select id="sizePad"><option value=".86">Compact</option><option value="1">Standard</option><option value="1.16">Large</option></select></label>
      <label>Visibility<input type="range" id="alphaPad" min="45" max="100" step="5" value="90"></label>
      <label>Run at stick edge<input type="checkbox" id="edgeRun"></label>
      <button id="fullPad">FULLSCREEN</button>
    </dialog>`);
  const dialog=poster.querySelector('dialog')!;
  const hand=dialog.querySelector('select')!;
  const size=dialog.querySelector<HTMLSelectElement>('#sizePad')!;
  const alpha=dialog.querySelector<HTMLInputElement>('#alphaPad')!;
  const edge=dialog.querySelector<HTMLInputElement>('#edgeRun')!;
  const controls=document.getElementById('touch-controls')!;
  const key='polly.pocket.v1';
  try{
    const s=JSON.parse(localStorage.getItem(key)||'{}');
    hand.value=s.right?'right':'left';
    size.value=['.86','1.16'].includes(s.size)?s.size:'1';
    alpha.value=s.alpha??90;
    edge.checked=s.auto===true;
  }catch{}
  function apply(){
    controls.classList.toggle('reverse',hand.value==='right');
    controls.style.setProperty('--size',size.value);
    controls.style.opacity=String(alpha.valueAsNumber/100);
    document.body.classList.toggle('edge-run',edge.checked);
  }
  apply();
  dialog.oninput=apply;
  dialog.onclose=()=>{
    apply();
    try{localStorage.setItem(key,JSON.stringify({right:hand.value==='right',size:size.value,auto:edge.checked,alpha:alpha.value}));}catch{}
  };
  const full=dialog.querySelector<HTMLButtonElement>('#fullPad')!;
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      dialog.close();
    }catch{full.textContent='FULLSCREEN UNAVAILABLE';}
  };
  poster.querySelector<HTMLButtonElement>('#thumbs')!.onclick=()=>{
    full.textContent=document.fullscreenElement?'EXIT FULLSCREEN':'FULLSCREEN';
    dialog.showModal();
    dialog.scrollTop=0;
  };
  dialog.querySelector<HTMLButtonElement>('#donePocket')!.onclick=()=>dialog.close();
  title.querySelector("#guide p:nth-of-type(2)")!.textContent="2 • FOLLOW UP  Tap LIGHT again, then HEAVY. Dashed rings mean recovery. Gold means tap to queue. Mint rings mean your next hit is queued.";
  title.querySelector('#guide p:last-of-type')!.textContent='Drag to move. Hold RUN to sprint. Tap USE to grab or drop. Tap the song to open Sonoris. J = LIGHT, K = HEAVY, Space = DODGE.';
}
