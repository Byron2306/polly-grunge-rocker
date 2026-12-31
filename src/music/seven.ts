// Each 2.5-second phrase occupies sixteen eighth notes on the shared transport.
const patterns=[[7,9],[7,9],[5,5,6],[11,5],[7,9],[5,5,6],[11,5],[7,9]];
export const grouping=(ms:number)=>patterns[Math.floor(ms/10000)%8];
export const group=(ms:number)=>grouping(ms).join(' + ');
export function measure(ms:number){
  const n=Math.floor(ms/2500)%32;
  let bar=1;
  for(let i=0;i<n;i++)bar+=grouping(i*2500).length;
  let tick=Math.floor(ms/156.25)%16;
  for(const count of grouping(ms)){
    if(tick<count)return bar+' / 72   •   '+count+'/8';
    tick-=count;bar++;
  }
  return '';
}
