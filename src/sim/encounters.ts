import type { WorldState } from './world.js';
import { createEnemy } from './enemies.js';

export type EncounterStage = 'OPENING'|'E1'|'MOVE1'|'E2'|'MOVE2'|'E3'|'COMPLETE';
export interface EncounterState { stage:EncounterStage; stageMs:number; spawnedE1:boolean; spawnedE2Prog:boolean; spawnedE2Glam:boolean; spawnedE3:boolean; reinforcements:number; recovered:number; completionEmitted:boolean; }
export type EncounterEvent = {type:'SPAWN'; kind:'GLAM'|'PROG'|'PUNK'} | {type:'SLICE_COMPLETE'};
export function createRatHoleEncounter():EncounterState { return {stage:'OPENING',stageMs:0,spawnedE1:false,spawnedE2Prog:false,spawnedE2Glam:false,spawnedE3:false,reinforcements:0,recovered:0,completionEmitted:false}; }
function living(world:WorldState){ return world.enemies.filter(e=>e.state!=='KO'); }
function clearEnemies(world:WorldState){ for(const e of world.enemies) world.tokens.release(e.id); world.enemies=[]; }
function spawn(world:WorldState,kind:'GLAM'|'PROG'|'PUNK',x:number,y:number,events:EncounterEvent[]){ const e=createEnemy(kind);e.position={x,y};world.enemies.push(e);events.push({type:'SPAWN',kind}); }
export function updateEncounter(world:WorldState, encounter:EncounterState, dtMs:number):EncounterEvent[] {
  const events:EncounterEvent[]=[]; encounter.stageMs+=dtMs;
  const p=world.polly;
  if(p.guided&&!p.streetWave)p.streetWave=1;
  const recover=()=>{
    if(!p.guided||!p.hp)return;
    encounter.recovered=Math.min(2,Math.ceil(p.maxHp-p.hp));
    p.hp=Math.min(p.maxHp,p.hp+encounter.recovered);
  };
  if(encounter.stage==='OPENING' && encounter.stageMs>=1000){ encounter.stage='E1';encounter.stageMs=0; }
  if(encounter.stage==='E1'){
    if(!encounter.spawnedE1){spawn(world,'GLAM',620,320,events);encounter.spawnedE1=true;}
    else if(living(world).length===0){recover();clearEnemies(world);encounter.stage='MOVE1';encounter.stageMs=0;}
  }
  if(encounter.stage==='MOVE1'){
    if(world.polly.position.x>=900){encounter.stage='E2';encounter.stageMs=0;}
    else return events;
  }
  if(encounter.stage==='E2'){
    if(!encounter.spawnedE2Prog){p.streetWave=2;spawn(world,'PROG',1250,300,events);encounter.spawnedE2Prog=true;encounter.stageMs=0;}
    const prog=world.enemies.find(e=>e.kind==='PROG'&&e.state!=='KO');
    const reinforce=p.guided
      ? !prog || encounter.stageMs>=3400 || (encounter.stageMs>=1800 && prog.hp<=3)
      : encounter.stageMs>=1200 || (!!prog && prog.hp<=3);
    if(!encounter.spawnedE2Glam&&reinforce){
      spawn(world,'GLAM',1340,350,events);
      encounter.spawnedE2Glam=true;
    }
    if(encounter.spawnedE2Glam && living(world).length===0){recover();clearEnemies(world);encounter.stage='MOVE2';encounter.stageMs=0;}
  }
  if(encounter.stage==='MOVE2'){
    if(world.polly.position.x>=1650){encounter.stage='E3';encounter.stageMs=0;}
    else return events;
  }
  if(encounter.stage==='E3'){
    if(!encounter.spawnedE3){
      p.streetWave=3;
      spawn(world,'PUNK',2000,320,events);
      encounter.spawnedE3=true;
    }
    // Introduce the charge before bringing in the flanks. Empty waves
    // advance immediately so a quick knockout never leaves a dead arena.
    if(encounter.reinforcements===0&&(!p.guided||encounter.stageMs>=1700||!living(world).length)){
      spawn(world,'GLAM',2080,280,events);
      encounter.reinforcements++;
    }
    if(encounter.reinforcements===1&&(!p.guided||encounter.stageMs>=3500||!living(world).length)){
      spawn(world,'PROG',2160,360,events);
      encounter.reinforcements++;
    }
    if(encounter.reinforcements<2)return events;
    if(living(world).length===0){clearEnemies(world);encounter.stage='COMPLETE';world.sliceComplete=true;if(!encounter.completionEmitted){events.push({type:'SLICE_COMPLETE'});encounter.completionEmitted=true;}}
  }
  return events;
}
