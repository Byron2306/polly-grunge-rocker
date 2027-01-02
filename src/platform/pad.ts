import {access,axis,defaults,inputMode,mapped} from './access.js';

const virtual=new WeakSet<KeyboardEvent>();
const held=new Map<string,string>();
function send(code:string,down:boolean){
  const e=new KeyboardEvent(down?'keydown':'keyup',{code,key:code==='Space'?' ':code.replace(/^Key/,''),bubbles:true,cancelable:true});
  virtual.add(e);
  window.dispatchEvent(e);
}
function release(){
  for(const code of held.values())send(code,false);
  held.clear();
}
function route(key:string,code:string,down:boolean){
  if(down&&!held.has(key)){
    held.set(key,code);
    if(Array.from(held.values()).filter(k=>k===code).length===1)send(code,true);
  }else if(!down&&held.has(key)){
    const old=held.get(key)!;
    held.delete(key);
    if(!Array.from(held.values()).includes(old))send(old,false);
  }
}
function menu():HTMLElement|null{
  const top=document.querySelector<HTMLElement>('dialog[open]');
  if(top)return top;
  for(const id of ['scoreBlood','audition','studio','school','garage','greenroom','atlas','title']){
    const node=document.getElementById(id);
    if(node&&!node.hidden&&node.style.display!=='none'){
      if(id==='title'&&!document.body.classList.contains('opening'))continue;
      if(id==='title') {const book=node.querySelector<HTMLElement>('#case:not([hidden])');if(book)return book;}
      return node.querySelector<HTMLElement>('#tour:not([hidden]),#guide:not([hidden]),#case:not([hidden]),#labE:not([hidden]),#sleeve:not([hidden])')??node;
    }
  }
  return null;
}
function navigate(root:HTMLElement,k:number){
  const items=Array.from(root.querySelectorAll<HTMLElement>('button:enabled,select:enabled,input:enabled,a[href]'))
    .filter(b=>b.getClientRects().length&&!b.closest('[inert]')&&getComputedStyle(b).visibility!=='hidden');
  const current=items.find(b=>b===document.activeElement);
  if(k===1){
    const exit=root.querySelector<HTMLElement>('#doneAccess,#back,#closeMore,#leaveBlood,#tourBack,#mixE,#toMap,#closeCase,#closeAccess');
    if(exit?.getClientRects().length)exit.click();
    else if(root instanceof HTMLDialogElement){
      if(root.dispatchEvent(new Event('cancel',{cancelable:true})))root.close();
    }
    else send('Escape',true);
    return;
  }
  const first=items.find(b=>b.id==='start')??items[0];
  if(!first)return;
  if(k===0){
    const item=current??first;
    if(item instanceof HTMLSelectElement){
      item.selectedIndex=(item.selectedIndex+1)%item.length;
      item.dispatchEvent(new Event('change',{bubbles:true}));
    }else item.click();
    return;
  }
  if(!current){first.focus();return;}
  if(k===4||k===5){
    items[(items.indexOf(current)+(k===4?-1:1)+items.length)%items.length].focus();
    return;
  }
  if(k<12||k>15)return;
  if(k>=14&&current instanceof HTMLInputElement&&current.type==='range'){
    if(k===14)current.stepDown();else current.stepUp();
    for(const type of ['input','change'])current.dispatchEvent(new Event(type,{bubbles:true}));
    return;
  }
  const a=current.getBoundingClientRect();
  let best=Infinity,next:HTMLElement|undefined;
  for(const item of items){
    const b=item.getBoundingClientRect();
    const x=(b.left+b.right-a.left-a.right)/2,y=(b.top+b.bottom-a.top-a.bottom)/2;
    const forward=[-y,y,-x,x][k-12],side=Math.abs(k<14?x:y);
    const score=forward+side*2;
    if(forward>3&&score<best){best=score;next=item;}
  }
  next?.focus();
}
export function installPad(panel:HTMLDialogElement,open:()=>void,capture:(code:string|number)=>boolean){
  let last=new Set<number>(),repeat=0,connected=-1;
  const status=panel.querySelector<HTMLElement>('#padStatus')!;
  function reset(){inputMode.x=inputMode.y=0;release();window.dispatchEvent(new Event('polly-reset'));}
  function keyboard(e:KeyboardEvent){
    if(virtual.has(e)||e.isComposing)return;
    const down=e.type==='keydown';
    if(!down&&held.has(e.code)){route(e.code,'',false);e.stopImmediatePropagation();return;}
    if(down){inputMode.pad=false;document.body.classList.remove('pad-nav');}
    if(panel.open){
      e.stopImmediatePropagation();
      if(down&&!e.repeat&&capture(e.code))e.preventDefault();
      return;
    }
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='F1'){
      e.preventDefault();e.stopImmediatePropagation();
      if(down&&!e.repeat&&(!menu()||menu()?.id==='title'))open();
      return;
    }
    const root=menu();
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
    if(root&&!['garage','school','tape'].includes(root.id))return;
    if(root&&!['KeyJ','KeyK'].includes(mapped(e.code))&&!['KeyJ','KeyK'].includes(e.code))return;
    if(e.code==='Escape'&&!document.querySelector('#deck:not(.compact),#drill:not([hidden])')){
      if(down&&!e.repeat)open();
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    const code=mapped(e.code);
    if(code===e.code&&!defaults.includes(code))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(code&&!e.repeat)route(e.code,code,down);
  }
  for(const ev of ['keydown','keyup'] as const)window.addEventListener(ev,keyboard,true);
  for(const ev of ['blur','pagehide','polly-pause','gamepaddisconnected'])window.addEventListener(ev,reset);
  document.addEventListener('visibilitychange',reset);
  window.addEventListener('pointerdown',()=>{inputMode.pad=false;document.body.classList.remove('pad-nav');},true);
  function poll(now:number){
    requestAnimationFrame(poll);
    if(document.hidden||!document.hasFocus())return;
    let pad:Gamepad|undefined;
    try{pad=Array.from(navigator.getGamepads?.()??[]).find((p):p is Gamepad=>!!p&&p.connected);}
    catch{return;}
    if((pad?.index??-1)!==connected){
      reset();connected=pad?.index??-1;
      status.textContent=pad?'Connected • '+pad.id:'Press a controller button to connect';
    }
    if(!pad)return;
    const keys=new Set<number>();
    pad.buttons.forEach((b,i)=>{if(i<16&&(b.pressed||b.value>.55))keys.add(i);});
    const x=axis(pad.axes[0]||0),y=axis(pad.axes[1]||0);
    if(x)keys.add(x<0?16:17);
    if(y)keys.add(y<0?18:19);
    for(const i of last)if(!keys.has(i))route('pad'+i,'',false);
    for(const i of keys){
      const fresh=!last.has(i);
      if(!fresh&&(i<12||now<repeat))continue;
      if(fresh){inputMode.pad=true;document.body.classList.add('pad-nav');}
      const root=menu();
      if(root){
        if(!fresh&&i<12)continue;
        if(panel.open&&fresh&&i<16&&capture(i))continue;
        if(i===9&&fresh&&panel.open){panel.close();continue;}
        const training=(root.id==='garage'||root.id==='school')&&root.querySelector('#pads:not([hidden]),#pad16:not([hidden])');
        if(fresh&&(training||(root.id==='tape'&&i>1))&&[access.pad[5],access.pad[6]].includes(i)){
          send(i===access.pad[5]?'KeyJ':'KeyK',true);continue;
        }
        navigate(root,i>=16?[14,15,12,13][i-16]:i);
        repeat=now+(fresh?350:130);
      }else if(fresh){
        if(i===9){open();break;}
        const code=defaults[i>=16?i-16:access.pad.indexOf(i)];
        if(code)route('pad'+i,code,true);
      }
    }
    inputMode.x=held.has('pad16')||held.has('pad17')?x:0;
    inputMode.y=held.has('pad18')||held.has('pad19')?y:0;
    last=keys;
  }
  requestAnimationFrame(poll);
}
