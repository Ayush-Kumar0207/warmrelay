import {optimize,placement,free} from './optimizer.mjs';
import {seed,generatedScenario} from './seed.mjs';
export class DomainError extends Error{constructor(status,message){super(message);this.status=status}}
const fail=(s,m)=>{throw new DomainError(s,m)};
const check=(v,m)=>{if(!v)fail(400,m)};
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const coord=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100;
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const find=(xs,id)=>xs.find(x=>x.id===id)||fail(404,'Record not found');
const permit=(role,...allowed)=>{if(!allowed.includes(role))fail(403,'This role cannot perform the action')};
const audit=(s,actor,action,detail,now)=>{s.audits.unshift({actor,action,detail,at:now});s.audits=s.audits.slice(0,80)};
const id=()=>globalThis.crypto.randomUUID();
const active=x=>['reserved','checked_in'].includes(x.status);
function release(s,f,status,now,actor){
 const sh=find(s.shelters,f.shelterId),r=find(s.requests,f.requestId);
 if(f.status==='reserved'){sh.reservedOrdinary-=f.ordinary;sh.reservedAccessible-=f.accessible}
 else if(f.status==='checked_in'){sh.occupiedOrdinary-=f.ordinary;sh.occupiedAccessible-=f.accessible}
 else fail(409,'Referral already closed');
 f.status=status;f.closedAt=now;r.status=status==='completed'?'completed':'waiting';
 audit(s,actor,status,f.id,now);
}
export function reconcile(s,now=Date.now()){
 let changed=false;
 for(const f of s.referrals){if(f.status==='reserved'&&f.expiresAt<=now){release(s,f,'expired',now,'system');changed=true}}
 return changed
}
export function assertState(s){
 for(const sh of s.shelters){for(const k of ['ordinary','accessible','reservedOrdinary','reservedAccessible','occupiedOrdinary','occupiedAccessible'])if(!integer(sh[k],0,10000))throw new Error('Invalid capacity ledger');const c=free(sh);if(c.ordinary<0||c.accessible<0)throw new Error('Capacity invariant violated');
  for(const [status,prefix] of [['reserved','reserved'],['checked_in','occupied']])for(const type of ['ordinary','accessible']){const total=s.referrals.filter(f=>f.shelterId===sh.id&&f.status===status).reduce((n,f)=>n+f[type],0);if(total!==sh[prefix+type[0].toUpperCase()+type.slice(1)])throw new Error('Ledger mismatch')}}
 for(const r of s.requests){const fs=s.referrals.filter(f=>f.requestId===r.id&&active(f));if(fs.length>1)throw new Error('Duplicate active referral');if(['reserved','checked_in'].includes(r.status)!==(fs.length===1)||fs.length&&r.status!==fs[0].status)throw new Error('Request/referral status mismatch')}
}
export function publicState(s,role){
 const {operations,...safe}=s;
 // All records are synthetic and the single deployment is one authorized demo tenant.
 return {...safe,audits:role==='coordinator'?safe.audits:[]}
}
function validateRequest(p){
 check(text(p.label,70),'Enter a short anonymous group label');check(integer(p.size,1,20),'Group size must be 1–20');check(integer(p.accessible,0,p.size),'Accessible requirement must fit group size');check(coord(p.x)&&coord(p.y),'Coordinates must be finite demo kilometre values');check(['standard','urgent'].includes(p.priority),'Invalid operator priority');check(typeof p.eligible==='boolean','Confirm eligibility')
}
function validateShelter(p){
 check(text(p.name,70),'Facility name is required');check(integer(p.ordinary,0,500)&&integer(p.accessible,0,500),'Each capacity must be 0–500');check(coord(p.x)&&coord(p.y),'Invalid coordinates');check(['all','attendants'].includes(p.eligibility),'Invalid eligibility');check(typeof p.open==='boolean','Select availability status')
}
const fingerprint=(p)=>JSON.stringify(p,Object.keys(p).sort());
export function readAction(s,action,p,ctx){
 const now=ctx.now??Date.now(),role=ctx.role;
 switch(action){
 case 'state':return publicState(s,role);
 case 'allocate':permit(role,'coordinator','viewer');return {...optimize(s.requests,s.shelters,{now}),revision:s.revision};
 case 'benchmark':{
  const count=p.count??null;check(count===null||integer(count,3,70),'Benchmark size: 3–70');const source=count?generatedScenario(count,p.seed??42,now):s;
  return {synthetic:true,scenario:count?'Seeded generated workload':'Current demo snapshot',results:['first','nearest','scarcity','optimized'].map(mode=>optimize(source.requests,source.shelters,{now,mode}))}
 }
 default:fail(404,'Unknown read action')
 }
}
export function mutate(original,action,p,ctx){
 const now=ctx.now??Date.now(),role=ctx.role,actor=ctx.actor??role;
 permit(role,'coordinator','operator','volunteer');
 check(text(ctx.operationId,100),'Operation ID required');
 const s=structuredClone(original);
 const key=actor+':'+ctx.operationId,fp=action+':'+fingerprint(p);
 let prior=s.operations.find(o=>o.key===key);
 if(prior){if(prior.fp!==fp)fail(409,'Operation ID reused with different input');return {state:original,result:prior.result,replayed:true}}
 reconcile(s,now);
 let result;
 switch(action){
 case 'addRequest':
  permit(role,'coordinator','volunteer');validateRequest(p);
  if(role==='volunteer'&&p.priority==='urgent')fail(403,'Only a coordinator may classify a group as urgent');
  if(s.requests.length>=120)fail(409,'Demo request limit reached');
  result={id:id()};s.requests.push({id:result.id,label:p.label.trim(),size:p.size,accessible:p.accessible,x:p.x,y:p.y,eligible:p.eligible,priority:p.priority,createdAt:now,status:'waiting'});break;
 case 'addShelter':
  permit(role,'coordinator');validateShelter(p);
  if(s.shelters.length>=40)fail(409,'Demo shelter limit reached');
  result={id:id()};s.shelters.push({id:result.id,name:p.name.trim(),ordinary:p.ordinary,accessible:p.accessible,x:p.x,y:p.y,eligibility:p.eligibility,open:p.open,updatedAt:now,reservedOrdinary:0,reservedAccessible:0,occupiedOrdinary:0,occupiedAccessible:0});break;
 case 'updateShelter':{
  permit(role,'coordinator','operator');const sh=find(s.shelters,p.id);check(integer(p.ordinary,0,500)&&integer(p.accessible,0,500)&&typeof p.open==='boolean','Invalid capacity or status');
  if(p.ordinary<sh.reservedOrdinary+sh.occupiedOrdinary||p.accessible<sh.reservedAccessible+sh.occupiedAccessible)fail(409,'Capacity cannot be reduced below current commitments');
  Object.assign(sh,{ordinary:p.ordinary,accessible:p.accessible,open:p.open,updatedAt:now});
  let requeued=0,escalations=0;
  if(!sh.open){for(const f of s.referrals.filter(f=>f.shelterId===sh.id)){if(f.status==='reserved'){release(s,f,'disrupted',now,actor);requeued++}else if(f.status==='checked_in'){f.escalated=true;escalations++}}}
  result={id:sh.id,requeued,escalations};break
 }
 case 'reserve':{
  permit(role,'coordinator','operator');const r=find(s.requests,p.requestId),sh=find(s.shelters,p.shelterId);
  if(r.status!=='waiting')fail(409,'Request already has a placement or is closed');
  const a=placement(r,sh,free(sh),now);if(a.reason)fail(409,a.reason);
  if(s.referrals.length>=200)fail(409,'Demo referral history limit reached');
  const f={id:id(),requestId:r.id,shelterId:sh.id,ordinary:a.ordinary,accessible:a.accessible,status:'reserved',createdAt:now,expiresAt:now+30*60_000};
  sh.reservedOrdinary+=a.ordinary;sh.reservedAccessible+=a.accessible;r.status='reserved';s.referrals.push(f);result={id:f.id};break
 }
 case 'checkIn':{
  permit(role,'coordinator','operator');const f=find(s.referrals,p.id);
  if(f.status!=='reserved')fail(409,'Reservation is not active');const sh=find(s.shelters,f.shelterId);if(!sh.open)fail(409,'Facility closed');
  sh.reservedOrdinary-=f.ordinary;sh.reservedAccessible-=f.accessible;sh.occupiedOrdinary+=f.ordinary;sh.occupiedAccessible+=f.accessible;
  f.status='checked_in';f.arrivedAt=now;find(s.requests,f.requestId).status='checked_in';result={id:f.id};break
 }
 case 'cancel':case 'complete':{
  permit(role,'coordinator','operator');let f=find(s.referrals,p.id);
  if(action==='cancel'&&f.status!=='reserved')fail(409,'Only a held reservation can be cancelled');
  if(action==='complete'&&f.status!=='checked_in')fail(409,'Only checked-in referrals can be completed');
  release(s,f,action==='cancel'?'cancelled':'completed',now,actor);result={id:f.id};break
 }
 case 'refreshAll':permit(role,'coordinator');s.shelters.forEach(sh=>{sh.updatedAt=now});result={refreshed:s.shelters.length};break;
 case 'reset':{
  permit(role,'coordinator');if(p.confirm!=='RESET SYNTHETIC DEMO')fail(400,'Explicit reset confirmation required');
  const fresh=seed(now);fresh.revision=s.revision+1;fresh.operations=[{key,fp,result:{reset:true},at:now}];return {state:fresh,result:{reset:true}}
 }
 default:fail(404,'Unknown action')
 }
 audit(s,actor,action,result.id??'demo',now);
 s.operations.push({key,fp,result,at:now});s.operations=s.operations.slice(-150);
 s.revision=original.revision+1;assertState(s);
 // DynamoDB has a 400 KiB item cap; stop considerably before it.
 if(new TextEncoder().encode(JSON.stringify(s)).length>300_000)fail(409,'Demo state limit reached; export and reset before more operations');
 return {state:s,result};
}
