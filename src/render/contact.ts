import {soles} from './soles.js';

// The projected lowest opaque pixel is the pivot, even when leaning or mirrored.
export function correction(key:string,frame:number,sx:number,sy:number,degrees:number,flip:boolean){
  const hull=soles[key]?.[frame];
  if(!hull?.length)return 0;
  const rad=degrees*Math.PI/180,dx=Math.sin(rad)*sx*(flip?-1:1),dy=Math.cos(rad)*sy;
  let gap=Infinity;
  for(let i=0;i<hull.length;i+=2)gap=Math.min(gap,hull[i+1]*dy-hull[i]*dx);
  return gap;
}
export function plant(s:any,y:number){
  if(!s.frame||!s.texture)return;
  s.y=y+correction(s.texture.key,Number(s.frame.name),s.scaleX,s.scaleY,s.angle,s.flipX);
}
export const perspective=(y:number)=>1+Math.max(-.052,Math.min(.055,(y-420)*.00085));
let preference:MediaQueryList|undefined;
export const reduced=()=>typeof matchMedia==="function"&&(preference??=matchMedia("(prefers-reduced-motion: reduce)")).matches;

// Reuse one mirrored image per performer and release with the parent sprite.
const mirrors=new WeakMap<object,any>();
export function reflection(s:any,y:number,wet:boolean,light:number){
  let m=mirrors.get(s);
  if(!wet||!s.visible||s.alpha<.1||!s.scene){m?.setVisible(false);return;}
  if(!m){
    m=s.scene.add.image(0,0,s.texture.key).setOrigin(.5,1).setDepth(-3);
    mirrors.set(s,m);
    s.once('destroy',()=>{if(m.scene)m.destroy();});
  }
  if(m.texture.key!==s.texture.key||m.frame.name!==s.frame.name)m.setTexture(s.texture.key,s.frame.name);
  m.setVisible(true).setTint(light)
    .setPosition(s.x,y+(y-s.y)*.32).setScale(s.scaleX,-s.scaleY*.32)
    .setFlipX(s.flipX).setAngle(-s.angle*.32).setAlpha(.23*s.alpha);
}
