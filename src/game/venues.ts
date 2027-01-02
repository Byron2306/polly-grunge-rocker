import type {WorldState} from '../sim/world.js';
import type {FoeId} from '../sim/foes.js';
import {asset,foeArt} from '../platform/asset.js';
import {RAT_HOLE_LAYERS} from '../render/ratHoleProductionBackdrop.js';

const casts={
  hidden:['suds','stunt','vesper','relay'],street:[],club:[],glam:['spray','leopard','diva'],tour:['crust','chain','skater','ratchet'],
  rust:['shred','saw','biker'],ossuary:['butcher','surgeon','crusher'],frost:['berserker','witch','cult'],
  spire:['dial','prism','pendulum','maestro'],capital:['censor','flashbulb','splicer','voss']
} satisfies Record<string,FoeId[]>;
export type Venue=keyof typeof casts;
export function venueFor(w:WorldState):Venue{
  const a=w.punk;
  if(a?.secret!==undefined)return 'hidden';
  if(a)return a.capital?'capital':a.prog?'spire':a.winter?'frost':a.death?'ossuary':a.rust?'rust':'tour';
  return w.glam?'glam':w.club.inside?'club':'street';
}
type Art={key:string;path:string;width?:number;height?:number};
export function venueFiles(id:Venue,secret?:number):Art[]{
  if(id==='street')return RAT_HOLE_LAYERS.map(l=>({key:l.assetKey,path:l.path}));
  if(id==='club')return [];
  const list:Art[]=casts[id].filter((_,i)=>id!=='hidden'||secret===undefined||i===secret).map(key=>({key:'foe-'+key,path:'assets/foes/'+key+'.webp',width:192,height:160}));
  if(id==='glam'){
    for(let i=0;i<3;i++)list.push({key:'glam'+i,path:'assets/glam'+i+'.png'});
  }else list.push({key:id,path:'assets/'+id+(id==='tour'?'.png':'.webp'),width:836,height:470});
  if(id==='rust')list.push({key:'riders',path:'assets/riders.webp',width:320,height:320});
  return list;
}

// Only one venue owns textures at a time. Changing scenes during a fetch
// discards the completed pack before allowing the next simulation tick.
export class VenueLoader{
  private current?:Venue;
  private secret?:number;
  private pending=false;
  private failed=false;
  private panel=document.createElement('section');
  private message=document.createElement('span');
  private retry=document.createElement('button');
  constructor(private scene:any,private detach:()=>void){
    this.panel.id='soundcheckLoad';
    this.panel.hidden=true;
    this.message.setAttribute('role','status');
    this.retry.textContent='RETRY';
    this.retry.onclick=()=>{this.failed=false;this.load();};
    this.panel.append(this.message,this.retry);document.body.append(this.panel);
    scene.events.once('shutdown',()=>this.panel.remove());
  }
  private load(){
    const {load,textures}=this.scene;
    const missing=()=>venueFiles(this.current!,this.secret).filter(f=>!textures.exists(f.key));
    const files=missing();
    if(!files.length)return;
    this.pending=true;
    this.message.textContent='SETTING THE STAGE…';
    this.retry.hidden=true;
    for(const f of files){
      if(f.width)load.spritesheet(f.key,f.key.startsWith('foe-')?foeArt(f.path):asset(f.path),{frameWidth:f.width,frameHeight:f.height});
      else load.image(f.key,asset(f.path));
    }
    load.once('complete',()=>{
      this.pending=false;
      if(missing().length){
        this.failed=true;
        this.message.textContent='STAGE ART UNAVAILABLE';
        this.retry.hidden=false;
      }
    });
    load.start();
  }
  ready(id?:Venue,secret?:number){
    if(!this.pending&&(id!==this.current||secret!==this.secret)){
      if(this.current){
        this.detach();
        const textures=this.scene.textures;
        for(const {key} of venueFiles(this.current)){
          if(!textures.exists(key))continue;
          const source=textures.get(key).getSourceImage();
          textures.remove(key);
          // Explicitly drop decoded images on rapid map hops, before the next GC.
          if(source instanceof HTMLImageElement)source.removeAttribute('src');
          else source?.close?.();
        }
      }
      this.current=id;this.secret=secret;this.failed=false;
      if(id)this.load();
    }
    const ok=!this.pending&&!this.failed;
    this.panel.hidden=!id||ok;
    return ok;
  }
}
