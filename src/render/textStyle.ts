// Phaser redraws a text canvas on every style setter, even for the same value.
export function tintLabel(label:any,color:string){
  if(label.style?.color!==color)label.setColor(color);
  return label;
}
export function sizeLabel(label:any,px:number){
  if(label.style?.fontSize!==px+'px')label.setFontSize(px);
  return label;
}
