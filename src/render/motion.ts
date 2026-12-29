import type {Actor} from '../sim/types.js';

export const sheets=['polly','react','band','strike','crew','vice','bouncer','rook','visitors'];
export function pose(a:Actor,age:number) {
  const row=['POLLY','GLAM','PUNK','PROG'].indexOf(a.kind)*4;
  const pick=(sheet:string,frame:number,x=0,y=0)=>({sheet,frame,x:x*a.facing,y});
  if(a.boss)return pick(a.vice?'vice':'bouncer',a.state==='KO'?7:a.state==='HURT'||a.state==='KNOCKBACK'?6:
    a.state==='ATTACK'?5:a.state==='THREATEN'?4:a.state==='APPROACH'||a.state==='ALIGN'?[1,2,3,2][Math.floor(age/116)%4]:0);
  if(a.state==='KO')return pick('react',row+3);
  if(a.state==='KNOCKBACK'||a.state==='HURT'){
    const lean=Math.min(1,age/70)*Math.max(0,1-age/215);
    return pick('react',row+(age<102?1:2),-16*lean);
  }
  if(a.kind==='POLLY'){
    const atk=a.attack;
    if(atk){
      const def=atk.definition;
      const heavy=def.id==='HEAVY';
      const t=atk.elapsedMs-def.startupMs;
      if(t<0)return heavy?pick('polly',t< -160?12:13,-5):pick('polly',8,-4);
      const back=t-def.activeMs;
      if(back<0){
        const index=heavy?14:def.id==='L1'?9:def.id==='L2'?10:11;
        return pick('polly',index,heavy?18:9);
      }
      if(heavy)return pick('polly',back<210?15:12,Math.max(0,14-back/16));
      return pick('polly',back<65?8:12);
    }
    const speed=Math.hypot(a.velocity.x,a.velocity.y);
    if(speed>1){
      const run=speed>185;
      const cycle=age/(run?88:123),frame=Math.floor(cycle)%4;
      return pick('polly',(run?4:0)+frame,0,Math.round(-(run?12:3)*Math.sin(cycle*Math.PI/2)**2));
    }
    return pick('polly',12,0,Math.round(1.35*Math.sin(age/220)));
  }
  const timer=a.archetypeTimerMs;
  if(a.state==='THREATEN')return pick('strike',row-4,-4);
  if(a.state==='ATTACK'){
    const ram=a.kind==='PUNK';
    const phase=ram?Math.floor(timer/85)%2:timer<32?0:1;
    return pick('strike',row-3+phase,ram?4:10);
  }
  if(a.state==='RECOVER'&&timer<185)return pick('strike',row-1);
  return null;
}
