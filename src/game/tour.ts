import {venues as capitalVenues} from '../sim/capital.js';
import {halls} from '../sim/meridian.js';
import {places} from '../sim/frost.js';
import {crypts} from '../sim/ossuary.js';
import {yards} from '../sim/rust.js';
import {asset} from '../platform/asset.js';
import {ledger,routeState,roomCounts} from '../sim/road.js';
import {stops} from '../sim/punk.js';
import type {installSaves} from './saves.js';

export function installTour(saves:ReturnType<typeof installSaves>,actions:{
  archive:()=>void;depart:(i:number,start:()=>void)=>void;home:()=>void;garage:()=>void;band:()=>void;rat:()=>void;glam:()=>void;rust:()=>void;marrow:()=>void;pines:()=>void;seven:()=>void;noise:()=>void;punk:(side:boolean)=>void;
}){
  const el=document.createElement('section');
  el.hidden=true;el.id='atlas';
  el.innerHTML=`<style>
  #atlas{position:fixed;inset:0;display:grid;place-items:center;background:#0c0b13;z-index:96;color:#fff5db}
  #atlas[hidden],#atlas [hidden]{display:none}
  #route{container-type:inline-size;width:min(100vw,177.77vh);aspect-ratio:16/9;background:#110c19}
  #route main{height:100%;position:relative;font:bold 1.45cqw monospace}
  #route header,#route footer{position:absolute;left:0;right:0;display:flex;align-items:center;padding:0 2cqw;height:12%;gap:1.4cqw;background:#130e1e}
  #route footer{bottom:0;border-top:.18cqw solid #70344d}
  #route header b,#route h2{font:italic 1000 3.3cqw sans-serif;letter-spacing:-.15cqw;text-shadow:.2cqw .2cqw #d6275e;margin:0 auto 0 0}
  #route header span,#route small{color:#77ffda;font-size:1.46cqw}
  #route button{font:inherit;cursor:pointer;padding:.85cqw 1.2cqw;background:#261828;color:#ffeac8;border:.14cqw solid #a66676;box-shadow:0 .28cqw #080511}
  #route button:hover,#route button:focus-visible{outline:.21cqw solid white}
  #route button:disabled{opacity:.62;cursor:default}
  #streets{position:absolute;top:12%;width:64%;height:76%;background-size:100% 100%}
  #route .pin{position:absolute;transform:translate(-50%,-50%) skew(-5deg);white-space:nowrap;background:#100a1af7;padding:.75cqw;font-size:1.35cqw;border-color:#ffc78e}
  #route .pin.clear{color:#75ffdc;border-color:currentColor}
  #route .pin[aria-pressed=true],#route #drive{background:#ffcc48;color:#170c22;border-color:#ffce58}
  #route svg{position:absolute;width:100%;height:100%;pointer-events:none}
  #van{position:absolute;width:6cqw;height:3.45cqw;transform:translate(-50%,-158%);transition:left .48s,top .48s;filter:drop-shadow(0 .4cqw .2cqw #000)}
  @media(prefers-reduced-motion:no-preference){#streets>svg path:last-child{animation:miles 1s linear infinite}}
  @media(prefers-reduced-motion:reduce){#van{transition:none}}
  @keyframes miles{to{stroke-dashoffset:-26}}
  #route aside{position:absolute;top:12%;right:0;width:36%;height:76%;padding:2cqw;display:flex;flex-direction:column;border-left:.45cqw solid #ee305b}
  #route figure{margin:-2cqw -2cqw 1.4cqw;height:12cqw;background-position:center;border-bottom:.2cqw solid #b75469}
  #route h2{margin:.45cqw 0;font-size:2.95cqw}
  #route p{margin:.35cqw 0 auto;font:600 1.55cqw/1.28 sans-serif}
  #route aside button{width:100%;margin-top:.7cqw}
  #route footer span{margin-left:auto;font-size:1.3cqw;color:#89ffd5}
  </style><div id="route"><main>
  <section id="streets" aria-label="Tour stops">
  <svg viewBox="0 0 1000 700" preserveAspectRatio="none"><path d="M125 602H875L962 518V403L900 350H96L40 306L125 259H875" stroke="#12091f" stroke-width="13" fill="none"/><path d="M125 602H875L962 518V403L900 350H96L40 306L125 259H875" stroke="#ffcb47" stroke-width="6" fill="none" stroke-dasharray="15 11"/></svg>
  <div id="van"><svg viewBox="0 0 84 48"><path fill="#ffbc32" stroke="#180d1a" stroke-width="3" d="M3 38V7H59L76 21L80 38Z"/><path fill="#24142c" d="M51 11H58L70 22H51ZM7 11H27V22H7ZM31 11H47V22H31Z"/><path d="M5 29H78" stroke="#e92752" stroke-width="5"/><g fill="#ffe3af" stroke="#1b101e" stroke-width="5"><circle cx="18" cy="38" r="7"/><circle cx="65" cy="38" r="7"/></g></svg></div>
  </section><header><b>WORLD TOUR</b><span></span><button id="tapes">TOUR TAPES</button><button id="leaveMap">TITLE ×</button></header>
  <aside><figure></figure><small></small><h2></h2><p></p><button id="drive"></button><button id="benefit"></button></aside>
  <footer><button id="pit">GARAGE</button><button id="crew">BAND</button><button id="patch"></button><span></span></footer>
  </main></div>`;
  document.body.append(el);
  const get=(q:string)=>el.querySelector<HTMLElement>(q)!;
  const btn=(id:string)=>get('#'+id) as HTMLButtonElement;
  get('#streets').style.backgroundImage='url("'+asset('assets/districts.webp')+'")';
  const names=['RAT HOLE','GLAM CITY','PUNK DISTRICT','RUST NEVER SLEEPS','THE OSSUARY','FROSTMERE','MERIDIAN','THE CAPITAL'];
  const coords=names.map((_,i)=>[12.5+25*(i%4),i<4?86:37]);
  const covers=['club.png','glam0.png','tour.png','rust.webp','ossuary.webp','frost.webp','spire.webp','capital.webp'];
  let selected=0;
  const pins=names.map((name,i)=>{
    const pin=document.createElement('button');
    pin.className='pin';pin.setAttribute('aria-label',name);
    pin.style.left=coords[i][0]+'%';pin.style.top=coords[i][1]+'%';
    pin.onclick=()=>draw(i);get('#streets').append(pin);return pin;
  });
  function draw(i:number){
    selected=i;
    const s=saves.tour(),{cash,rep}=ledger(s),r=s.road;
    const {counts,selected:furthest}=routeState(s);
    const progress=counts[i],locked=i>furthest,done=progress===roomCounts[i];
    pins.forEach((pin,j)=>{
      const clear=counts[j]===roomCounts[j];
      pin.classList.toggle('clear',clear);
      pin.textContent=(clear?'✓':'0'+(j+1))+' '+(j===2?'PUNK':j===3?'RUST':names[j]);
      pin.setAttribute('aria-pressed',String(i===j));
    });
    Object.assign(get('figure').style,{backgroundImage:'url("'+asset('assets/'+covers[i])+'")',
      backgroundSize:i<2?'cover':'200% 200%',backgroundPosition:i<2?'center':'left top'});
    get('#van').style.left=coords[i][0]+'%';get('#van').style.top=coords[i][1]+'%';
    get('header span').textContent='$'+cash+' CASH   /   '+rep+' REP';
    get('small').textContent=locked?'PRACTICE ONLY':done?'✓ CLEARED':i?'STOP '+(progress+1)+' / '+roomCounts[i]+'   +$60   +10 REP':'FIRST CLEAR   +$60   +10 REP';
    get('h2').textContent=names[i];
    get('p').textContent=i===7?((locked?'Clear Meridian to save. ':'')+(done?(r.masters===1?'TOUR COMPLETE   /   Every voice on the air. Every name on the sleeve.':'TOUR COMPLETE   /   Every master returned. One last show at Unit 13.'):'FINAL SHOW   /   Voss has the cameras. Polly has the crowd.')):i===6?((locked?'Clear Frostmere to save. ':'')+(done?'IRIS / All our names. Even mine. Next stop, the capital.':'PROG METAL   /   Six reels, seven tracks. Iris knows who kept the count-in.')):i===5?((locked?'Clear the Ossuary to save. ':'')+(done?(r.encore===1?'SABLE / Our first take is finally ours.':'SABLE / We played it together. Six years late.'):'BLACK METAL   /   The stolen tapes are heading north. Sable recognises the guitar on the poster.')):i===4?((locked?'Clear Rust to save. ':'')+(done?'ROOK / That empty bar stays. It belongs to Cal.':'DEATH METAL   /   Rook’s brother is headlining a gig six years after his funeral. Sable knows who cut the tape.')):i===3?((locked?'Clear Punk to save. ':'')+(done?'KIT / Voss offered us solo deals. All of us.':'BLITZ / My old band wants blood. Two bikes, one tape and a very expensive passenger.')):i===0?'Gather your band. Beat the bouncer to book Glam City and unlock the band room.':
      i===1?(locked?'Finish Rat Hole first to earn cash and save your spot.':'Beat Velvet Vice to book Jax’s hometown. Watch for the cyan stripe.'):
      locked?'Beat Rat Hole and Glam City to save Punk progress. Try the entire district now.':
      ['JAX / Ratchet locked the kids out of our free gigs. I signed the deal. I owe them a show.',
       'JAX / The kids kept the flyers. Meet me at the skatepark. We’ll get our room back.',
       'JAX / Ratchet’s in Unit 13. We can face him now or play a benefit for the kids first.',
       r.benefit?'JAX / The doors are open and the kids have a kit. Hear that awful racket? I taught them that.':'JAX / We got our room back. One more gig could buy the kids a drum kit.'][r.punk];
    btn('drive').textContent=(locked?'PRACTICE':done?'REPLAY':i===7?capitalVenues[r.noise]:i===6?halls[r.seven]:i===5?places[r.pines]:i===4?crypts[r.marrow]:i===3?yards[r.rust]:i===2?stops[r.punk]:progress||(!i&&s.node)?'CONTINUE':'PLAY')+' ▶';
    btn('benefit').hidden=i!==2||locked;
    btn('benefit').disabled=rep<60;
    btn('benefit').textContent=r.benefit?'✓ JAX BOND  /  REPLAY':rep<60?'BENEFIT · NEED 60 REP':'BENEFIT  +$40 / +15 REP';
    btn('crew').disabled=s.node<7;
    btn('patch').disabled=r.patch||cash<100;
    btn('patch').textContent=r.patch?'✓ PIT ARMOR':'PIT ARMOR  $100';
    get('footer span').textContent=r.benefit?'JAX · +1 HP ON RUSH CUT':'PIT ARMOR · HALF RUSH DAMAGE';
  }
  function close(){el.hidden=true;}
  btn('tapes').onclick=actions.archive;
  btn('drive').onclick=()=>actions.depart(selected,()=>{close();[actions.rat,actions.glam,()=>actions.punk(false),actions.rust,actions.marrow,actions.pines,actions.seven,actions.noise][selected]();});
  btn('benefit').onclick=()=>{close();actions.punk(true);};
  btn('pit').onclick=actions.garage;
  btn('patch').onclick=()=>{saves.patch();draw(selected);};
  btn('crew').onclick=()=>{close();actions.band();};
  btn('leaveMap').onclick=()=>{close();actions.home();};
  return {visible:()=>!el.hidden,dispose:()=>el.remove(),back:()=>btn('leaveMap').click(),
    open(){const s=saves.tour();el.hidden=false;draw(routeState(s).selected);btn('drive').focus({preventScroll:true});}};
}
