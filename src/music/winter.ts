// Additive organ and struck strings for the clean passages. A wavetable keeps
// the cost of overlapping the long releases down on phones.
const cycle=8192;
const sine=Float32Array.from({length:cycle},(_,i)=>Math.sin(i*Math.PI*2/cycle));
const sin=(x:number)=>sine[x&8191];
export function winterVoice(out:Float32Array,start:number,n:number,notes:number[],pluck:boolean,side:number){
  const len=Math.min(n,out.length-start);
  for(const pitch of notes){
    const freq=cycle*73.4162*2**(pitch/12)/32000*(side?1.001:.999);
    let phase=0,env=1,attack=1;
    for(let i=0;i<len;i++){
      phase+=freq;
      if(pluck){
        env*=.999916;attack*=.99962;
        out[start+i]+=.106*env*Math.min(1,i/30,(len-i)/500)*
          (sin(phase)+.5*sin(phase*2.001)+.21*sin(phase*3.004)+attack*.28*sin(phase*5.01));
      }else{
        const swell=Math.min(1,i/19000,(len-i)/28000);
        out[start+i]+=.028*swell*(sin(phase)+.59*sin(phase*1.995)+.38*sin(phase*3.006)+.26*sin(phase*4));
      }
    }
  }
}
// Parallel reflections with different prime delays on each side. Damping
// keeps the pick transients up front and the returning sound dark.
export function winterHall(out:Float32Array,right:boolean){
  const taps=right?[1693,2671,3701,5303]:[1801,2539,3911,4967];
  const tail=new Float32Array(5500*4),state=[0,0,0,0];
  for(let i=0;i<out.length;i++){
    let sum=0;
    for(let j=0;j<4;j++){
      const index=j*5500+i%taps[j];
      const sample=state[j]+.36*(tail[index]-state[j]);
      state[j]=sample;
      tail[index]=out[i]+sample*(.84-j*.046);
      sum+=sample;
    }
    out[i]=(out[i]+sum*.153)*Math.min(1,(out.length-i)/2300);
  }
}
