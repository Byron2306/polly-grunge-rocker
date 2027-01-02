import type {WorldState} from './world.js';
import type {Actor} from './types.js';

// A secret headliner can be finished by any bandmate once Polly has connected.
export function supportDamage(w:WorldState,target:Actor,damage:number){
  const floor=w.punk?.secret!==undefined&&!w.punk.pollyHit&&target.boss?1:0;
  if(target.foe?.id==="voss"&&target.hp<=44)damage*=target.hp<=22?.65:.8;
  const before=target.hp;
  target.hp=Math.min(before,Math.max(floor,Math.round((before-damage)*100)/100));
  return Math.round((before-target.hp)*100)/100;
}
