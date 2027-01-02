import type {WorldState} from './world.js';
import type {EncounterState} from './encounters.js';

// The lesson follows the move that actually connected, including missed
// swings, interruptions and impatient players who skip straight to heavy.
export function lesson(w:WorldState,enc:EncounterState,touch:boolean,action:string){
  const p=w.polly,f=p.performance,c=w.club;
  const light=touch?'LIGHT':'J',heavy=touch?'HEAVY':'K';
  if(!p.hp)return 'RETRY  /  '+(touch?'TAP THE STAGE':'PRESS R');
  if(!c.inside&&!p.engaged&&(enc.stage==='OPENING'||enc.stage==='E1'))
    return touch?'DRAG STICK RIGHT →':'MOVE RIGHT  /  D OR →';
  if(!c.inside&&enc.stage.startsWith('MOVE'))return 'HEAD RIGHT  >>>';
  if(action.includes('DODGE'))return (touch?'DODGE':'SPACE')+' NOW  /  EVADE';
  if(action==='STEP ASIDE'||action==='DANGER')return 'RED  /  STEP UP OR DOWN';
  if(action==='STUNNED')return 'HURT  /  WATCH THE RED';
  if(action==='DODGING')return 'DODGING…';
  if(action.endsWith('COUNTER'))return light+' NOW  /  COUNTER';
  if(action.startsWith('QUEUED'))return 'LOCKED IN  /  WAIT';
  if(f?.notice&&f.verdict.includes('BREAKDOWN')&&!f.lights)return 'BREAKDOWN!';
  if(f?.notice&&f.verdict.includes('RIPOSTE')&&!f.lights)return 'COUNTER HIT!';
  if(action==='MOVE UP'||action==='MOVE DOWN')return action+'  /  LINE UP';
  if(action==='MOVE LEFT'||action==='MOVE RIGHT')return action+'  /  CLOSE IN';
  if(action==='WAIT')return 'RECOVERING…';
  if(action.endsWith('SMASH'))return heavy+' NOW  /  FINISH';
  if(action.endsWith('AGAIN'))return light+' AGAIN  /  SECOND HIT';
  if(action.startsWith('QUEUE'))return 'TAP '+light+' TO QUEUE';
  if(action)return 'TAP '+light+'  /  STRIKE';
  return c.inside?'BAND ON STAGE':'GET READY';
}

export function bandTip(w:WorldState,enc:EncounterState,touch:boolean){
  const c=w.club,f=w.polly.performance,drums=w.lineup.drums.name;
  if(!w.polly.hp)return 'Leave red before the hit';
  if(!c.inside&&enc.stage.startsWith('MOVE'))return enc.recovered?'Wave clear • HP restored':'Wave clear • keep moving';
  if(!c.inside&&(enc.stage==='OPENING'||enc.stage==='E1')&&!w.polly.engaged)return 'Your move starts the fight';
  if(f?.notice&&f.verdict.startsWith('♪'))return 'On beat • brief shield';
  if(f?.counter)return 'Hit back after a dodge';
  if(w.jax.target)return drums+' holds the other one';
  if(f?.lights===2)return w.jax.enabled&&!f.lock?'Finisher calls the band':'Heavy hits harder now';
  if(f?.lights===1)return 'One tap per hit';
  if(c.inside){
    if(w.enemies.some(e=>e.boss))return 'Dodge • counter • repeat';
    if(c.round===2)return 'DEX • 4 groove heals 1 HP';
    if(c.round===3&&w.owned.includes(w.lineup.rhythm))return w.lineup.rhythm.toUpperCase()+' • two hits cue a riff';
  }
  if(!c.inside&&enc.stage==='E3')return 'Sidestep the charge';
  if(!c.inside&&enc.stage==='E2')return touch?'Red lane? Tap DODGE':'Red lane? Press SPACE';
  if(w.jax.enabled&&c.attacks.jax.shot)return drums+' attacks automatically';
  return w.songMs===undefined?'Strike whenever in reach':'Time a hit in green • shield';
}
