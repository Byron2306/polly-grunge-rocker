export const drummers={
  jax:{id:'jax',role:'drums',name:'JAX',sheet:'band',portrait:0,voice:'intro',move:'STUN',mix:'backline-jax',cooldown:3250},
  blitz:{id:'blitz',role:'drums',name:'BLITZ',sheet:'rivals14',portrait:0,voice:'blitz',move:'Gallop',mix:'backline-blitz',cooldown:3550},
  rook:{id:'rook',role:'drums',name:'ROOK',sheet:'rook',portrait:3,voice:'rook',move:'DOUBLE KICK',mix:'backline-rook',cooldown:3700}
} as const;
export type DrummerId=keyof typeof drummers;
export type Rhythm='vix'|'lux'|'sable'|'iris';
export function loadout(ids:unknown,rhythm:string='vix'){
  if(!['vix','lux','sable','iris'].includes(rhythm))throw Error('Unknown guitarist');
  if(!Array.isArray(ids)||ids.length!==1||!['jax','rook','blitz'].includes(ids[0]))throw Error('Choose one drummer');
  return {rhythm:rhythm as Rhythm,drums:drummers[ids[0] as DrummerId]};
}
export function practiceDrummer(mix:string):DrummerId{
  return mix==='blitz'?'blitz':mix==='death'||mix==='rook'?'rook':'jax';
}
