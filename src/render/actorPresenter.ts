import {access} from '../platform/access.js';
import {plant,perspective,reflection,reduced} from './contact.js';
import type {Pulse} from './living.js';
import {pose} from './motion.js';
import type { Actor } from '../sim/types.js';
import { visualStateForActor } from './visualState.js';
import { framesForVisualState } from './spriteManifest.js';

export interface ActorPresentation {
  id:string;
  x:number;
  y:number;
  depth:number;
  flipX:boolean;
  fallback:boolean;
  assetKey:string|null;
  visualKey:string;
}

export function presentationForActor(actor:Actor,cameraOffsetX:number,assetAvailable:boolean):ActorPresentation {
  const visual=visualStateForActor(actor);
  const frame=framesForVisualState(visual.key).frames[0];
  const hasFrame=!!frame?.path;
  const useSprite=hasFrame && assetAvailable;
  const authoredFacing=actor.foe?1:frame?.authoredFacing ?? 1;
  return {
    id:actor.id,
    x:actor.position.x-cameraOffsetX,
    y:actor.position.y,
    depth:actor.position.y,
    flipX:actor.facing!==authoredFacing,
    fallback:!useSprite,
    assetKey:useSprite?frame.assetKey:null,
    visualKey:visual.key
  };
}

export function rivalFrame(key:string, elapsed:number):number|null {
  const [family,state]=key.split('.');
  const row=['glam','punk','prog'].indexOf(family);
  if(row<0 || state==='ko') return null;
  const step=Math.floor(elapsed/115)%4;
  const column=state==='walk'?[1,2,3,2][step]:state==='attack'?5:
    state==='threaten'||state==='hurt'?4:0;
  return row*6+column;
}

export class ActorPresenter {
  private sprites=new Map<string,any>();
  private phases=new Map<string,{key:string,start:number}>();
  private debugGeometry=false;

  constructor(private readonly scene:any){}

  syncActor(actor:Actor,cameraOffsetX:number,music?:Pulse,win=false,wet=false,hue=0xffffff):ActorPresentation {
    const visual=visualStateForActor(actor);
    const anim=framesForVisualState(visual.key);
    const desired=anim.frames.length
      ? anim.frames[Math.floor(Date.now()/Math.max(1,anim.frameMs))%anim.frames.length]
      : undefined;
    const available=!!desired?.path && !!this.scene?.textures?.exists?.(desired.assetKey);
    const presentation=presentationForActor(actor,cameraOffsetX,available);

    if(!desired || !available){
      const old=this.sprites.get(actor.id);
      old?.setVisible?.(false);if(old)reflection(old,0,false,0);
      return presentation;
    }

    let sprite=this.sprites.get(actor.id);
    if(!sprite){
      sprite=this.scene.add.sprite(presentation.x,presentation.y,desired.assetKey);
      sprite.setOrigin?.(.5,1);
      this.sprites.set(actor.id,sprite);
    }

    sprite.setVisible?.(true);
    sprite.setPosition?.(presentation.x,presentation.y);
    sprite.setDepth?.(presentation.depth);
    sprite.setFlipX?.(presentation.flipX);
    const now=this.scene.time?.now ?? 0;
    let phase=this.phases.get(actor.id);
    if(!phase || phase.key!==visual.key){
      phase={key:visual.key,start:now};
      this.phases.set(actor.id,phase);
    }
    const age=now-phase.start;
    const action=pose(actor,age,music,win);
    const d=actor.facing,atk=actor.attack,slip=actor.performance?.dodge??0;
    const fly=actor.state==='KNOCKBACK'?Math.sin(Math.min(1,actor.archetypeTimerMs/235)*Math.PI):0;
    const tilt=slip?18*Math.sin(slip/180*Math.PI):atk?.special==='sweep'?12:
      atk?.special==='breakdown'?(atk.phase==='STARTUP'?-9:atk.phase==='ACTIVE'?8:0):0;
    const swing=atk&&!atk.special?(atk.definition.id==='HEAVY'?8:atk.definition.id==='L2'?-5:4):0;
    const lean=atk?(atk.phase==='STARTUP'?-swing*atk.elapsedMs/atk.definition.startupMs:
      atk.phase==='ACTIVE'?swing:swing*Math.max(0,1-(atk.elapsedMs-atk.definition.startupMs-atk.definition.activeMs)/145)):
      actor.state==='ATTACK'?5:actor.state==='THREATEN'?-4:actor.state==='HURT'?-8*Math.max(0,1-age/160):0;
    sprite.setAngle?.(d*(tilt+lean-fly*16));
    const frame=rivalFrame(visual.key,age);
    const usePose=action && this.scene.textures.exists(action.sheet);
    const useRival=frame!==null && this.scene.textures.exists('rivals');
    const key=usePose?action.sheet:useRival?'rivals':desired.assetKey;
    if(sprite.texture?.key!==key) sprite.setTexture?.(key);
    sprite.setFrame?.(usePose?action.frame:useRival?frame:desired.frameIndex);
    const scale=(actor.boss?1:usePose?.82:1)*perspective(presentation.y);
    // Weight shifts compress the stance. Only authored leaps and impacts leave the lane.
    const lift=usePose?action.y:0;
    const air=actor.state==='KNOCKBACK'||actor.state==='ATTACK'&&(
      !!actor.foe||atk?.special==='breakdown'||atk?.definition.id==='L3');
    const idle=!reduced()&&!atk&&actor.hp>0&&actor.state==='IDLE';
    const breath=idle?Math.sin(now/(actor.hp<actor.maxHp*.32?135:302)+presentation.x*.014)*.012:0;
    const weight=air?0:Math.max(-.055,Math.min(.055,-lift/155));
    sprite.setScale?.(scale*(1-breath*.35),scale*(1+weight+breath));
    if(usePose)sprite.x=presentation.x+action.x;
    plant(sprite,presentation.y+(air?Math.min(0,lift):0)-fly*13);
    if(actor.kind!=='POLLY'&&actor.state==='KO')sprite.setVisible(false);
    if(!access.soft&&(actor.state==='HURT'||actor.state==='KNOCKBACK')&&age<62)sprite.setTint?.(0xff877e);
    else sprite.clearTint?.();
    reflection(sprite,presentation.y,wet,hue);
    return presentation;
  }

  removeMissing(actorIds:Iterable<string>):void {
    const keep=new Set(actorIds);
    for(const [id,s] of this.sprites){
      if(!keep.has(id)){s.destroy?.();this.sprites.delete(id);this.phases.delete(id);}
    }
  }

  setDebugGeometry(enabled:boolean):void { this.debugGeometry=enabled; }
  isDebugGeometryEnabled():boolean { return this.debugGeometry; }

  destroy():void {
    for(const s of this.sprites.values()) s.destroy?.();
    this.sprites.clear();this.phases.clear();
  }
}
