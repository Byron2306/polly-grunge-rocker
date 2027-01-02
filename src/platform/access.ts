export const actions=['Left','Right','Up','Down','Run','Light','Heavy','Dodge','Use','Retry','Garage','Map','Player','Music','Encore'] as const;
export const defaults=['KeyA','KeyD','KeyW','KeyS','ShiftLeft','KeyJ','KeyK','Space','KeyL','KeyR','KeyG','KeyB','KeyP','KeyM','KeyE'];
export const buttons=['A','B','X','Y','LB','RB','LT','RT','View','Start','LS','RS','↑','↓','←','→'];
export const standard=[14,15,12,13,5,2,3,0,1,10,6,8,4,7,11];
export const settingsKey='polly.access.v1';
let preference:MediaQueryList|undefined;
export const systemMotion=()=>typeof matchMedia==='function'&&(preference??=matchMedia('(prefers-reduced-motion: reduce)')).matches;
export function options(raw:any={}){
  const number=(v:unknown,min:number,max:number,fallback:number)=>
    typeof v==='number'&&Number.isFinite(v)?Math.round(Math.max(min,Math.min(max,v))):fallback;
  function valid<T>(values:unknown,base:T[],test:(v:any)=>boolean):T[]{
    return Array.isArray(values)&&values.length===base.length&&values.every(test)&&new Set(values).size===base.length?[...values]:[...base];
  }
  return {
    keys:valid(raw?.keys,defaults,v=>typeof v==='string'&&allowed(v)),
    pad:valid(raw?.pad,standard,v=>Number.isInteger(v)&&v>=0&&v<16&&v!==9),
    delay:number(raw?.delay,-250,350,0),dead:number(raw?.dead,10,50,23),
    speech:number(raw?.speech,0,100,100),effects:number(raw?.effects,0,100,100),
    music:number(raw?.music,0,100,100),size:number(raw?.size,100,150,100),
    pause:number(raw?.pause,0,3000,420),contrast:raw?.contrast===true,
    calm:raw?.calm===true,soft:raw?.soft===true,steady:raw?.steady===true,
    toggle:raw?.toggle===true,read:raw?.read===true
  };
}
export const allowed=(code:string)=>/^(Key[A-Z]|Digit\d|Numpad\d|Shift(Left|Right)|Space|Comma|Period|Slash|Semicolon|Quote|Minus|Equal|BracketLeft|BracketRight|Backslash)$/.test(code);
export function assign<T>(list:T[],i:number,value:T){
  const j=list.indexOf(value);
  if(j>=0)list[j]=list[i];
  list[i]=value;
}
export const access=options();
export const motion={get matches(){return access.calm||systemMotion();}};
export const keyName=(code:string)=>code.replace(/^Key|^Digit/,'').replace('ShiftLeft','L Shift').replace('ShiftRight','R Shift');
export const inputMode={pad:false,paused:false,x:0,y:0};
export function label(code:string){
  const i=defaults.indexOf(code);
  return i<0?code:inputMode.pad?buttons[access.pad[i]]:keyName(access.keys[i]);
}
export function mapped(code:string){
  const index=access.keys.indexOf(code);
  if(index>=0)return defaults[index];
  if(code==='ShiftRight'&&access.keys[4]==='ShiftLeft')return code;
  return defaults.includes(code)||code==='ShiftRight'?'':code;
}
export function guideHints(s:string){
  // Replace the source tokens in one pass. A remapped letter can itself be a default.
  return s.replace(/\b(WASD|Shift|Space|J|K|L|P|M)\b/g,k=>{
    if(k==='WASD')return inputMode.pad?'Left stick':['KeyW','KeyA','KeyS','KeyD'].map(label).join(' ');
    return label(k==='Shift'?'ShiftLeft':k==='Space'?k:'Key'+k);
  });
}
export function gameHints(s:string){
  return s.replace(/\b(SPACE|JJJ|JJK|J|K|L|G|B|R|P|M)\b/g,k=>k==='SPACE'?label('Space'):[...k].map(x=>label('Key'+x)).join(''));
}
export function axis(v:number,dead=access.dead/100){
  return Math.sign(v)*Math.max(0,Math.min(1,(Math.abs(v)-dead)/(1-dead)));
}
export function calibrated(ms:number,rate=1,period=80000){
  if(!access.delay)return ms;
  const adjusted=ms-access.delay*rate;
  return ((adjusted%period)+period)%period;
}
export function estimate(samples:number[]){
  const median=(a:number[])=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
  const center=median(samples);
  const good=samples.filter(x=>Math.abs(x-center)<=85);
  if(good.length<6||good.length<samples.length*.7)return;
  return Math.round(Math.min(350,Math.max(-250,median(good))));
}

export const customKeys=()=>access.keys.some((code,i)=>code!==defaults[i]);
