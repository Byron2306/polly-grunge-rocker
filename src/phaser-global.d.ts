declare const Phaser: {
  AUTO:number;
  CANVAS:number;
  Scale:{ FIT:number; CENTER_BOTH:number; };
  Game:new(config:GameConfig)=>unknown;
};
interface GameConfig {
  type?:number;
  loader?:{maxParallelDownloads:number};
  render?:{batchSize:number;antialias:boolean;antialiasGL:boolean;preserveDrawingBuffer:boolean};
  width:number;
  height:number;
  pixelArt:boolean;
  backgroundColor?:string;
  scene:unknown[];
  physics?:unknown;
  parent?:string;
  scale?:{ mode:number; autoCenter:number; width:number; height:number; };
}
