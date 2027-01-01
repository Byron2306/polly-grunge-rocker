// Phaser redraws a text canvas on every style setter, even for the same value.
export function tintLabel(label:any,color:string){
  if(label.style?.color!==color)label.setColor(color);
  return label;
}
export function sizeLabel(label:any,px:number){
  if(label.style?.fontSize!==px+'px')label.setFontSize(px);
  return label;
}

// District overlays can overwrite the base HUD several times during a frame.
// Keep the final text and style, and rasterize only what actually changed.
export class HudLabel {
  text:string;
  readonly style:{color:string;fontSize:string};
  constructor(private label:any){
    this.text=label.text;
    this.style={color:label.style.color,fontSize:label.style.fontSize};
  }
  get visible(){return this.label.visible;}
  setText(s:string){this.text=s;return this;}
  setFontSize(px:number){this.style.fontSize=px+'px';return this;}
  setColor(color:string){this.style.color=color;return this;}
  setVisible(on:boolean){this.label.setVisible(on);return this;}
  setPosition(x:number,y:number){this.label.setPosition(x,y);return this;}
  setOrigin(x:number,y=x){
    if(x!==this.label.originX||y!==this.label.originY)this.label.setOrigin(x,y);
    return this;
  }
  flush(){
    const label=this.label;
    if(!label.visible)return;
    if(label.style.color!==this.style.color)label.setColor(this.style.color);
    if(label.style.fontSize!==this.style.fontSize)label.setFontSize(this.style.fontSize);
    if(label.text!==this.text)label.setText(this.text);
  }
}
