import {access} from '../platform/access.js';
// Short non-musical noise and low percussion transients. Reuse Phaser's context.
export class Foley {
  private engineUntil=0;
  rev(speed:number){
    const c=this.context;
    if(!c||!access.effects||this.muted||c.state!=='running'||c.currentTime<this.engineUntil)return;
    const t=c.currentTime,engine=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain();
    this.engineUntil=t+.15;
    engine.type='sawtooth';
    engine.frequency.value=23+speed*.9+Math.sin(t*8)*3;
    engine.frequency.linearRampToValueAtTime(engine.frequency.value+6,t+.19);
    filter.frequency.value=speed*7;
    gain.gain.value=0;
    gain.gain.linearRampToValueAtTime(.053*access.effects/100,t+.04);
    gain.gain.setValueAtTime(.053*access.effects/100,t+.15);
    gain.gain.linearRampToValueAtTime(0,t+.19);
    engine.connect(filter).connect(gain).connect(c.destination);
    engine.onended=()=>{engine.disconnect();filter.disconnect();gain.disconnect();};
    engine.start(t);engine.stop(t+.2);
  }
  private noise?:AudioBuffer;
  private button=document.createElement('button');
  private muted=false;
  constructor(private context?:AudioContext){
    const b=this.button;
    b.textContent='FX ON';
    b.style.whiteSpace='nowrap';
    b.title='Toggle combat sounds and venue ambience';
    b.onclick=()=>{
      this.muted=!this.muted;
      window.dispatchEvent(new CustomEvent('polly-fx',{detail:!this.muted}));
      b.textContent=this.muted?'FX OFF':'FX ON';
      if(!this.muted)this.play('swish');
      b.blur();
    };
    if(context){
      document.querySelector('#deck select')?.after(b);
      window.addEventListener('keydown',this.unlock);
      window.addEventListener('pointerdown',this.unlock);
    }
  }
  private unlock=()=>{
    if(this.context?.state==='suspended')void this.context.resume().catch(()=>{});
  };
  dispose(){
    window.removeEventListener('keydown',this.unlock);
    window.removeEventListener('pointerdown',this.unlock);
    this.button.remove();
  }
  play(kind:'swish'|'slam'|'hit'|'swing'|'down'|'snare'|'bass'|'kick1'|'kick2'){
    const c=this.context;
    if(!c||!access.effects||this.muted||c.state!=='running')return;
    const now=c.currentTime,miss=kind==='swish'||kind==='swing';
    const hard=kind.startsWith('kick')||kind==='bass'||kind==='slam'||kind==='down'||kind==='swing';
    const duration=kind==='down'?.36:hard?.21:.105;
    if(!this.noise){
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
    }
    const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    n.buffer=this.noise;
    f.type=miss?'bandpass':'lowpass';
    f.frequency.setValueAtTime(kind==='kick1'?1250:kind==='kick2'?2100:kind==='bass'?430:miss?2800:5800,now);
    f.frequency.exponentialRampToValueAtTime(hard?150:420,now+duration);
    g.gain.setValueAtTime(0,now);
    g.gain.linearRampToValueAtTime((miss?.13:.32)*access.effects/100,now+(miss?.033:.003));
    g.gain.exponentialRampToValueAtTime(.0001,now+duration);
    n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};
    n.connect(f).connect(g).connect(c.destination);
    n.start(now,Math.random()*.5,duration);
    if(miss)return;
    const thump=c.createOscillator(),env=c.createGain();
    thump.frequency.setValueAtTime(kind==='kick1'?128:kind==='kick2'?185:kind==='bass'?108:kind==='snare'?360:hard?164:240,now);
    thump.frequency.exponentialRampToValueAtTime(hard?42:68,now+duration*.75);
    env.gain.setValueAtTime((hard?.32:.19)*access.effects/100,now);
    env.gain.exponentialRampToValueAtTime(.0001,now+duration);
    thump.connect(env).connect(c.destination);
    thump.onended=()=>{thump.disconnect();env.disconnect();};
    thump.start(now);thump.stop(now+duration);
  }
}
