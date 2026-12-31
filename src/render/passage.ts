import {curtain,holdMs,type Passage} from '../sim/passage.js';

const signs={
  masters:['THE CAPITAL   /   02','MASTER VAULT','Who keeps the originals?'],
  channel:['THE CAPITAL   /   03','CHANNEL ZERO','Get the band on air.'],
  dawn:['THE CAPITAL   /   HEADLINER','DAWN STAGE','Damien Voss   ★   Nobody Owns the Noise'],
  relay:['MERIDIAN   /   02','RELAY ORGAN','The lock remembers a lullaby.'],
  orrery:['MERIDIAN   /   03','THE ORRERY','Route the signal through three relays.'],
  podium:['MERIDIAN   /   HEADLINER','LAST MOVEMENT','Maestra Valez   ★   The seventh hand'],
  lake:['FROSTMERE   /   02','MIRROR LAKE','Find the three bells. Follow their sound.'],
  bothy:['FROSTMERE   /   03','THE BOTHY','The fire is lit. Someone’s been waiting.'],
  eclipse:['FROSTMERE   /   HEADLINER','ECLIPSE','Ylva   ★   The elder sister'],

  vault:['THE OSSUARY   /   02','TAPE VAULT','Find Cal’s last take. Hold the cyan lane.'],
  chapel:['THE OSSUARY   /   03','RED CHAPEL','J for Rook. K for Sable. Let them answer.'],
  organ:['THE OSSUARY   /   HEADLINER','THE BONE ORGAN','Cantor Vale   ★   Break both seals'],

  redline:['RUST NEVER SLEEPS   /   02','REDLINE RUN','Steer ↑ ↓   •   J strike   •   K boost   •   Dodge jumps'],
  mill:['RUST NEVER SLEEPS   /   03','THE FOUNDRY','Break the belt drive. Find Kit’s recording.'],
  freight:['RUST NEVER SLEEPS   /   04','LAST FREIGHT','Jump the barricades. Get the tape to Kit.'],
  pit:['RUST NEVER SLEEPS   /   HEADLINER','THE CHAIN PIT','Axel Chains   ★   One last encore'],

  park:['PUNK DISTRICT   /   02','THE BOWL','Jax’s old crew kept the original gig flyers.'],
  warehouse:['PUNK DISTRICT   /   HEADLINER','UNIT 13','Tonight only   ★   RATCHET'],
  club:['RAT HOLE   /   SIDE ENTRANCE','INSIDE THE CLUB','Through the fire door. The crowd is waiting.'],
  mirrors:['GLAM CITY   /   02','DRESSING ROOM','Follow the sound of breaking glass.'],
  vice:['GLAM CITY   /   HEADLINER','THE STAR PIT','On stage tonight   ★   VELVET VICE']
};
export class PassageArt {
  private ink:any;
  private labels:any[];
  constructor(scene:any){
    this.ink=scene.add.graphics().setDepth(11000);
    this.labels=[18,47,20].map((size,i)=>scene.add.text(480,[206,258,311][i],'',{
      fontFamily:i===1?'sans-serif':'monospace',fontStyle:i===1?'bold italic':'bold',
      fontSize:size+'px',color:['#7bffea','#fff4d5','#ffcc68'][i],
      stroke:'#160b20',strokeThickness:4
    }).setOrigin(.5).setDepth(11001).setVisible(false));
  }
  draw(a?:Passage){
    const g=this.ink;g.clear();
    if(!a){for(const label of this.labels)label.setVisible(false);return;}
    const t=a.elapsed-a.exit,f=curtain(a),cover=f*f*(3-2*f);
    const sign=signs[a.to],boss=a.to==='vice';
    const alpha=Math.min(1,(t+115)/180,(holdMs+115-t)/180);
    this.labels.forEach((label,i)=>{
      label.setVisible(alpha>0);
      if(alpha>0)label.setText(sign[i]).setAlpha(alpha);
    });
    if(!cover){
      if(t<0){
        g.fillStyle(0x12091a,.91);g.fillRoundedRect(840,255,92,50,6);
        for(let i=0;i<3;i++){
          const x=850+i*23;
          g.lineStyle(5,0xffcc5c,i===Math.floor(a.elapsed/135)%3?1:.45);
          g.lineBetween(x,266,x+14,280);g.lineBetween(x+14,280,x,294);
        }
      }
      return;
    }
    // Opposing velvet curtains completely occlude the scene before it changes.
    g.fillStyle(0x100714,cover*.56);g.fillRect(0,0,960,540);
    for(const side of [-1,1]){
      const edge=side===1?960-482*cover:482*cover;
      for(let i=0;i<24;i++){
        const x=edge+side*i*21;
        g.fillStyle(boss?0x500d38:0x2d1036);g.fillRect(x-(side<0?22:0),0,22,540);
        g.fillStyle(boss?0xa71c50:0x672061,.69);g.fillRect(x-(side<0?12:0),0,10,540);
        g.fillStyle(0xff78a8,.18);g.fillRect(x-(side<0?6:0),0,3,540);
      }
      g.fillStyle(0xffbe59);g.fillRect(edge-2,0,4,540);
    }
    if(alpha>0){
      g.fillStyle(0x0f0818,alpha);g.fillRect(0,169,960,190);
      for(const y of [172,353]){
        g.fillStyle(0xffbc59,alpha);g.fillRect(0,y,960,2);
        for(let i=0;i<40;i++){
          g.fillStyle(0xffdf80,(i+Math.floor(t/100))%3===0?alpha:alpha*.33);
          g.fillCircle(12+24*i,y===172?185:341,3);
        }
      }
    }
  }
}
