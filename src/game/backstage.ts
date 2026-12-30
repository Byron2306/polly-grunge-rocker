import {bond,relation,cueFor} from '../sim/learning.js';
import {chemistry} from '../music/chemistry.js';
import {gigs,type Guest} from '../sim/visitors.js';
import type {installSaves} from './saves.js';
import {asset} from '../platform/asset.js';

const players=[
  ['jax','Jax','Punk','Long stun','band',0],
  ['rook','Rook','Death Metal','Twin interrupts','rook',1],
  ['blitz','Blitz','Thrash','Triple gallop','rivals14',0],
  ['lux','Lux','Glam','Starburst','rivals14',1],
  ['vix','Vix','Grunge','Lane sweep','band',2],
  ['sable','Sable','Black Metal','Tremolo barrage','visitors',0],
  ['iris','Iris','Prog','Heavy on K NOW','visitors',1]
] as const;

export function installBackstage(saves:ReturnType<typeof installSaves>,run:(id?:Guest)=>void,home:()=>void){
  const panel=document.createElement('section');
  panel.hidden=true;panel.id='greenroom';
  panel.innerHTML=`<style>
  #greenroom{position:fixed;inset:0;z-index:90;background:#0e0812ee;color:#fff3db;display:grid;place-items:center}
  #greenroom[hidden]{display:none}
  #wall{container-type:inline-size;width:min(98vw,174vh);background:linear-gradient(115deg,#271126,#110e19 62%,#281220);border:1px solid #e34975}
  #wall main{padding:2cqw 3cqw;font:bold 1.43cqw/1.35 monospace}
  #wall header,#wall footer,#wall article{display:flex;justify-content:space-between;gap:1cqw;align-items:center}
  #wall h2{margin:0;color:#ffce64;font:italic 1000 3cqw sans-serif}
  #wall output{display:block;color:#85ffe4;padding:1cqw 0;min-height:2cqw}
  #wall button{color:#fff4dc;background:#391e35;border:1px solid #ab506d;cursor:pointer;padding:.8cqw 1.15cqw;font:inherit}
  #wall button:focus-visible,#wall button:hover{outline:2px solid #ffde70}
  #wall .go{background:#ffcd5b;color:#211020}
  #wall article button{flex:1;min-width:0;font-size:1.12cqw;padding:1cqw .2cqw;background:#1e1422}
  #wall article button[aria-pressed=true]{border:2px solid #7bffda;background:#133132}
  #wall b,#wall small{display:block}
  #wall small{font-size:1.21cqw;color:#f8b2cb}
  #wall article strong{display:block;color:#ffd466;margin-top:.65cqw}
  #wall article i{width:11cqw;height:11cqw;display:block;margin:auto;background-repeat:no-repeat}
  #wall aside{background:#0f0a15;border-left:.4cqw solid #ff4276;padding:1.1cqw;margin:1.4cqw 0;min-height:4.8cqw}
  #wall #job{float:right;margin-left:.7cqw}
  #wall footer span{font-size:1.25cqw}
  </style><div id="wall"><main>
  <header><h2>BACKSTAGE / RAT HOLE</h2><button id="tourBack">TOUR MAP</button><button id="backBay">GARAGE</button><button id="backupTour">EXPORT SAVE ↓</button><button id="returnTitle">TITLE</button></header>
  <output></output><article></article><aside><button id="job" class="go">PLAY GIG ▶</button><div></div></aside>
  <output id="feud" style="color:#ffcd5b"></output><footer><span>POLLY · <em></em> · DEX · <em></em> · FINN</span><button id="glamGig" class="go">GLAM CITY ▶</button><button class="go" id="live">PLAY FINALE ▶</button></footer>
  </main></div>`;
  document.body.append(panel);
  const get=(selector:string)=>panel.querySelector<HTMLElement>(selector)!;
  let target:Guest='rook';
  function draw(note:string){
    const save=saves.saved()!;
    const duo=chemistry({kit:save.seats.drums,guitar:save.seats.rhythm});
    get('output').textContent=note;
    const {drums:d,rhythm:g}=save.seats;
    const stats=bond(save.learning,d,g);
    const together=cueFor(save.learning,{kit:d,guitar:g})==='duet';
    get('#feud').textContent=relation(save.learning,d,g).toUpperCase()+' • TRUST '+stats.trust+' / TENSION '+stats.tension+
      (duo.feud?'   J J K • '+duo.name.toUpperCase()+(together?' DUET • 6.2s':' RIVALRY • 8.5s'):
        together?'   AUTO DUETS':'   Jam together in Garage → Cross-train.');
    const slots=panel.querySelectorAll('em');
    slots[0].textContent=save.seats.drums.toUpperCase();
    slots[1].textContent=save.seats.rhythm.toUpperCase();
    const cards=get('article');cards.replaceChildren();
    for(const [id,name,genre,ability,sheet,row] of players){
      const card=document.createElement('button');
      const has=save.roster.includes(id),drum=id==='jax'||id==='rook'||id==='blitz';
      const active=id===save.seats[drum?'drums':'rhythm'];
      card.dataset.id=id;card.setAttribute('aria-pressed',String(active));
      card.innerHTML='<small>'+(drum?'DRUMS':'RHYTHM')+'</small><i></i><b>'+name+'</b><small>'+genre+'</small>'+ability+'<strong>'+(active?'ON STAGE':has?'EQUIP':'VIEW GIG')+'</strong>';
      const sprite=card.querySelector('i')!;
      sprite.style.backgroundImage='url("'+asset('assets/motion/'+sheet+'.png')+'")';
      sprite.style.backgroundSize=sheet==='rook'?'360% 300%':sheet==='band'?'480% 400%':'480% 200%';
      sprite.style.backgroundPosition='-1.1cqw '+(-11*row)+'cqw';
      card.onclick=()=>{
        if(id in gigs)target=id as Guest;
        if(has&&!active)saves.equip(id);
        draw(has?name+' on '+(drum?'drums':'rhythm guitar')+' • '+ability: name+' wants a tryout. Beat the challenge below.');
      };
      cards.append(card);
    }
    const job=gigs[target],owned=save.roster.includes(target);
    get('#job').textContent=(owned?'REPLAY ':'RECRUIT ')+target.toUpperCase()+' ▶';
    get('aside div').textContent=job.job+' • '+job.tip;
  }
  function open(note='Select a musician to swap seats or choose a gig.'){
    const save=saves.saved();if(save?.node!==7)return;
    panel.hidden=false;draw(note);get('#job').focus({preventScroll:true});
  }
  function close(){panel.hidden=true;}
  get('#job').onclick=()=>{close();run(target);};
  get('#live').onclick=()=>{close();run();};
  get('#returnTitle').onclick=()=>{close();home();};
  get('#backupTour').onclick=saves.download;
  return {open,close,visible:()=>!panel.hidden,dispose:()=>panel.remove()};
}
