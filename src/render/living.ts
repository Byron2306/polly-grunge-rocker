// All sequences are sampled from absolute audio time. No timer survives a seek.
export const cast=['polly','jax','dex','vix','finn','rook','sable','iris','blitz','lux'];
export type Gesture='step'|'react'|'win'|'play';
const rows={step:0,react:4,win:8,play:12};
const riffs:Record<string,number[]>={
  polly:[0,1,2,3,2,1,0,3],jax:[0,1,0,3,2,1,2,3],
  dex:[0,1,2,1,0,3,2,1],vix:[0,2,3,1,0,1,3,2],
  finn:[0,1,2,3,3,2,1,0],rook:[0,1,2,3,0,1,2,1],
  sable:[0,1,2,3,2,1,0,1],iris:[0,1,2,1,3,1,2,0,1,2,1,3,1,2,0,3],
  blitz:[0,1,3,0,2,3,1,2],lux:[0,1,3,2,1,2,3,1]
};
export function drawing(id:string,gesture:Gesture,frame:number){
  return cast.indexOf(id)*16+rows[gesture]+frame;
}
export function performFrame(id:string,beat:number,solo=false){
  const seq=riffs[id];
  const speed=id==='rook'||id==='sable'||id==='iris'?4:id==='finn'||id==='dex'?1:2;
  const tick=Math.floor(Math.max(0,beat)*(solo?Math.min(6,speed*2):speed));
  return drawing(id,'play',seq[tick%seq.length]);
}
export function cheerFrame(id:string,beat:number){
  const order=[0,1,2,3,3,3,2,1];
  return drawing(id,'win',order[Math.floor(Math.max(0,beat)*2)%8]);
}

export type Pulse={beat:number;featured:string[];hits:Record<string,number>};
export function stroke(id:string,p:Pulse){
  const hit=p.hits[id];
  if(!hit)return performFrame(id,p.beat,p.featured.includes(id));
  const seq=riffs[id];
  return drawing(id,'play',seq[(hit-1)%seq.length]);
}
export function reactionFrame(id:string,age:number){
  return drawing(id,'react',age<80?0:age<165?1:age<290?2:3);
}
export function positionFrame(node:HTMLElement,frame:number){
  node.style.backgroundPosition=(frame%8)*100/7+'% '+Math.floor(frame/8)*100/19+'%';
}
