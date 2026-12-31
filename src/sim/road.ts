import type {Save} from './profile.js';

export function road(){
  return {sides:0,noise:0,masters:0,seven:0,pines:0,encore:0,marrow:0,rust:0,punk:0,patch:false,benefit:false};
}
// Derive the ledger from high water marks, including pre-tour saves.
export function ledger(s:Save){
  const {punk,patch,benefit}=s.road;
  const bonus=[1,2,4,8].filter(bit=>s.road.sides&bit).length;
  const stops=Number(s.node===7)+s.glam+punk+s.road.rust+s.road.marrow+s.road.pines+s.road.seven+s.road.noise;
  return {cash:bonus*50+stops*60+Number(benefit)*40-Number(patch)*100,
    rep:bonus*10+stops*10+Number(benefit)*15};
}
export function stampCapital(s:Save,n:number,choice:number){
  if(s.road.seven!==4||n!==s.road.noise+1||n>4||!Number.isInteger(n))return s;
  if(n>=2&&choice!==1&&choice!==2)return s;
  return {...s,road:{...s.road,noise:n,masters:n>=2?choice:0}};
}
export function stampSeven(s:Save,n:number){
  if(s.road.pines!==4||n!==s.road.seven+1||n>4)return s;
  return {...s,road:{...s.road,seven:n}};
}
export function stampPines(s:Save,n:number,choice:number){
  if(s.road.marrow!==4||n!==s.road.pines+1||n>4)return s;
  if(n>=3&&choice!==1&&choice!==2)return s;
  return {...s,road:{...s.road,pines:n,encore:n>=3?choice:0}};
}
export function stampMarrow(s:Save,n:number){
  if(s.road.rust!==5||n!==s.road.marrow+1||n>4)return s;
  return {...s,road:{...s.road,marrow:n}};
}
export function stampRust(s:Save,n:number){
  if(s.road.punk!==3||n!==s.road.rust+1||n>5)return s;
  return {...s,road:{...s.road,rust:n}};
}
export function stamp(s:Save,cleared:number,side:boolean){
  if(s.glam!==3)return s;
  if(side){
    if(s.road.punk<2||s.road.benefit)return s;
    return {...s,road:{...s.road,benefit:true}};
  }
  if(cleared!==s.road.punk+1||cleared>3)return s;
  return {...s,road:{...s.road,punk:cleared}};
}
export function buyPatch(s:Save){
  if(s.road.patch||ledger(s).cash<100)return s;
  return {...s,road:{...s.road,patch:true}};
}

// Continue and the tour van always point to the same unfinished district.
export const tourOrder=['rat','glam','punk','rust','marrow','pines','seven','noise'] as const;
export const roomCounts=[1,3,3,5,4,4,4,4] as const;
export function routeState(s:Save){
  const r=s.road;
  const counts=[Number(s.node===7),s.glam,r.punk,r.rust,r.marrow,r.pines,r.seven,r.noise];
  const next=counts.findIndex((n,i)=>n<roomCounts[i]);
  return {counts,selected:next<0?tourOrder.length-1:next,destination:next<0?'replay' as const:tourOrder[next]};
}
