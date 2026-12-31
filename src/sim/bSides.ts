import type {Save} from './profile.js';
import type {WorldState} from './world.js';
import {createEnemy} from './enemies.js';
import {cast} from './foes.js';

export const gigs=[
  {
    name:'Spin Cycle', boss:'suds', song:'punk', genre:'Punk', hp:30, room:0, call:'JAX / Polly. We own one T-shirt. You’re wearing it.',
    clue:'Beat the Rat Hole bouncer. Check the pockets of Polly’s shirt.',
    speaker:'suds',turn:'Mind the spin cycle!',outro:'Your half. I kept it till you could afford a clutch.',
    item:'Laundry token', intro:'SUDS   /   You owe me six years of quarters.',
    story:'Jax found a laundry token sewn into Polly’s only tour shirt. Behind dryer six, Big Suds still runs the midnight gigs that paid for their first van. Tonight she wants her cut.',
    tip:'Slip the jab with DODGE. Back away from the spin.',
    ending:'Suds splits the coin box. “Your half. I kept it till you could afford a clutch.” The van starts on the first try. Inside the box is a spool marked AIR.'
  },{
    name:'Last Picture Show', boss:'stunt', song:'rust', genre:'Thrash', hp:38, room:3, call:'LUX / My insurance specifically excludes you.',
    clue:'Finish Rust. Follow the tyre marks past the last exit.',
    speaker:'crash',turn:'No stunt double this time!',outro:'Look at that. My name, bigger than the bloody car.',
    item:'Film leader', intro:'CRASH   /   Tell Lux I want my name in the credits.',
    story:'A drive-in is showing Lux’s first video. Blitz recognises the rider going through the burning billboard. Crash took the fall, Lux took the credit and the projector is chained to a bike.',
    tip:'Dodge across the lane. Close in after the skid.',
    ending:'Lux climbs the screen with a pot of paint. CRASH gets top billing. Blitz stays for both showings. The film leader carries a frequency scratched in by hand.'
  },{
    name:'Low Water', boss:'vesper', song:'pines', genre:'Black', hp:41, room:4, call:'ROOK / He’s tapping the rim with his ring.',
    clue:'Finish Frostmere. Listen beneath the ice at low tide.',
    speaker:'vesper',turn:'Listen. It tolls twice.',outro:'That was his handwriting. I never looked inside.',
    item:'Bell clapper', intro:'VESPER   /   One more knock and the roof comes down.',
    story:'The lake has drained into the nave. Rook hears Cal tapping on the door. Sable hears a loose bell clapper. Sister Vesper has spent six winters keeping that bell quiet.',
    tip:'Cross the first wave. Watch for a second toll at half health.',
    ending:'Sable was right about the clapper. Rook was right about Cal. Inside the bronze is his handwriting. “For the kids outside. Give them a station.”'
  },{
    name:'Dead Channel', boss:'relay', song:'seven', genre:'Prog', hp:52, room:7, call:'FINN / Can you sing the first line with me?',
    clue:'Finish Meridian and collect the other three keepsakes.',
    speaker:'relay',turn:'Switching frequencies.',outro:'You’re live, Finn. Take your time.',
    item:'On-air key', intro:'RELAY   /   Your seven seconds of dead air start now.',
    story:'Iris threads the spool, tunes to the numbers on the film and fits the clapper into a broken switch. Three roofs away, Relay starts jamming the signal. Finn has seven seconds to fill.',
    tip:'Leave the marked column, then slip between the side beams.',
    ending:'Finn opens his mouth. Nothing. Then the kids at Unit 13 count him in through the return feed. The station goes live with seven glorious seconds of Finn laughing.'
  }
] as const;

export function booked(s:Save,i:number):boolean{
  return [s.node===7,s.road.rust===5,s.road.pines===4,
    s.road.seven===4&&(s.road.sides&7)===7][i]??false;
}
export function collected(s:Save,i:number){return !!(s.road.sides&(1<<i));}
export function award(s:Save,i:number){
  if(!booked(s,i)||collected(s,i))return s;
  return {...s,road:{...s.road,sides:s.road.sides|(1<<i)}};
}
export function sideStep(w:WorldState,i:number,dt:number){
  const c=w.club;
  if(c.delay){
    c.delay=Math.max(0,c.delay-dt);
    if(c.delay)return;
    const e=createEnemy('PUNK'),gig=gigs[i];
    e.position={x:i===1?580:715,y:420};e.facing=-1;e.boss=true;
    e.hp=e.maxHp=gig.hp;cast(e,gig.boss);w.enemies.push(e);
  }
  const boss=w.enemies[0];
  if(boss&&boss.hp>0&&boss.hp<=boss.maxHp/2&&!w.punk!.interrupt)
    w.punk!.interrupt=w.elapsedMs+2750;
  if(w.enemies.length&&!w.enemies.some(e=>e.hp>0)){
    c.finished=w.sliceComplete=true;
  }
}
