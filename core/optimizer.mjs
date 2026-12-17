/** Deterministic group-aware allocation. Coordinates are synthetic kilometres, not road distances. */
export const distance=(r,s)=>Math.round(Math.hypot(r.x-s.x,r.y-s.y)*100)/100;
export const freshness=(s,now)=>now-s.updatedAt<=30*60_000 && s.updatedAt<=now+60_000;
export const free=(s)=>({ordinary:s.ordinary-s.reservedOrdinary-s.occupiedOrdinary,accessible:s.accessible-s.reservedAccessible-s.occupiedAccessible});
export function placement(r,s,cap,now){
  if(!s.open) return {reason:'Facility closed'};
  if(!freshness(s,now)) return {reason:'Availability needs reconfirmation'};
  if(s.eligibility==='attendants'&&r.eligible!==true) return {reason:'Eligibility mismatch'};
  if(cap.accessible<r.accessible) return {reason:'Insufficient accessible beds'};
  // Use as few accessible beds as possible while meeting the group's needs.
  const accessible=Math.max(r.accessible,r.size-cap.ordinary);
  const ordinary=r.size-accessible;
  if(accessible>cap.accessible||ordinary>cap.ordinary||ordinary<0) return {reason:'Insufficient group capacity'};
  return {requestId:r.id,shelterId:s.id,ordinary,accessible,distance:distance(r,s)};
}
const priority=(r)=>r.priority==='urgent'?1:0;
const order=(a,b)=>priority(b)-priority(a)||a.createdAt-b.createdAt||a.id.localeCompare(b.id);
function metrics(assignments,requests,shelters){
 const byId=new Map(requests.map(r=>[r.id,r]));
 const people=assignments.reduce((n,a)=>n+byId.get(a.requestId).size,0);
 return {people,groups:assignments.length,requested:requests.reduce((n,r)=>n+r.size,0),available:shelters.reduce((n,s)=>{const f=free(s);return n+Math.max(0,f.ordinary)+Math.max(0,f.accessible)},0),urgentPeople:assignments.reduce((n,a)=>n+(priority(byId.get(a.requestId))?byId.get(a.requestId).size:0),0),distanceKm:Math.round(assignments.reduce((n,a)=>n+a.distance*byId.get(a.requestId).size,0)*100)/100};
}
function score(a,requests,shelters){
 const m=metrics(a,requests,shelters);
 const rank=new Map([...requests].sort(order).map((r,i)=>[r.id,requests.length-i]));
 return [m.urgentPeople,m.people,a.length,a.reduce((n,x)=>n+rank.get(x.requestId),0),-m.distanceKm,-a.reduce((n,x)=>n+x.accessible,0)];
}
function better(x,y){for(let i=0;i<x.length;i++){if(x[i]!==y[i])return x[i]>y[i]}return false}
function greedy(requests,shelters,now,mode){
 const cap=new Map(shelters.map(s=>[s.id,free(s)]));
 const scarcity=(r)=>shelters.filter(s=>!placement(r,s,free(s),now).reason).length;
 const sorted=[...requests].sort((a,b)=>mode==='scarcity'?(priority(b)-priority(a)||scarcity(a)-scarcity(b)||b.accessible-a.accessible||b.size-a.size||order(a,b)):order(a,b));
 const result=[];
 for(const r of sorted){
  const options=shelters.map(s=>placement(r,s,cap.get(s.id),now)).filter(a=>!a.reason);
  if(mode==='nearest'||mode==='scarcity')options.sort((a,b)=>mode==='scarcity'?(a.accessible-b.accessible||a.distance-b.distance||a.shelterId.localeCompare(b.shelterId)):(a.distance-b.distance||a.shelterId.localeCompare(b.shelterId)));
  if(!options.length)continue;
  const a=options[0], c=cap.get(a.shelterId); c.ordinary-=a.ordinary;c.accessible-=a.accessible;result.push(a);
 }
 return result;
}
export function optimize(requests,shelters,{now=Date.now(),mode='optimized',maxNodes=60_000,timeMs=180}={}){
 const start=performance.now();
 const r=requests.filter(x=>x.status==='waiting');const s=[...shelters].sort((a,b)=>a.id.localeCompare(b.id));
 let chosen=greedy(r,s,now,mode==='optimized'?'scarcity':mode),nodes=0,complete=false;
 if(mode==='optimized'){
  for(const baseline of ['first','nearest']){const a=greedy(r,s,now,baseline);if(better(score(a,r,s),score(chosen,r,s)))chosen=a}
  let best=score(chosen,r,s);
  const sorted=[...r].sort((a,b)=>priority(b)-priority(a)||s.filter(t=>!placement(a,t,free(t),now).reason).length-s.filter(t=>!placement(b,t,free(t),now).reason).length||b.size-a.size||order(a,b));
  const caps=new Map(s.map(t=>[t.id,free(t)])); const path=[];
  const suffixPeople=Array(sorted.length+1).fill(0),suffixUrgent=Array(sorted.length+1).fill(0);
  for(let i=sorted.length-1;i>=0;i--){suffixPeople[i]=suffixPeople[i+1]+sorted[i].size;suffixUrgent[i]=suffixUrgent[i+1]+priority(sorted[i])*sorted[i].size}
  let timedOut=false;
  function dfs(i,p,u){
   if(++nodes>maxNodes||performance.now()-start>timeMs){timedOut=true;return}
   if(u+suffixUrgent[i]<best[0]||(u+suffixUrgent[i]===best[0]&&p+suffixPeople[i]<best[1]))return;
   if(i===sorted.length){const v=score(path,r,s);if(better(v,best)){chosen=path.map(x=>({...x}));best=v}return}
   const q=sorted[i];const opts=s.map(t=>placement(q,t,caps.get(t.id),now)).filter(x=>!x.reason).sort((a,b)=>a.accessible-b.accessible||a.distance-b.distance||a.shelterId.localeCompare(b.shelterId));
   for(const a of opts){const c=caps.get(a.shelterId);c.ordinary-=a.ordinary;c.accessible-=a.accessible;path.push(a);dfs(i+1,p+q.size,u+priority(q)*q.size);path.pop();c.ordinary+=a.ordinary;c.accessible+=a.accessible;if(timedOut)return}
   dfs(i+1,p,u);
  }
  // Avoid deep recursion; baseline remains a valid feasible solution.
  if(sorted.length<=70){dfs(0,0,0);complete=!timedOut}else complete=false;
 }
 const assigned=new Set(chosen.map(a=>a.requestId));const finalCaps=new Map(s.map(t=>[t.id,free(t)]));
 for(const a of chosen){const c=finalCaps.get(a.shelterId);c.ordinary-=a.ordinary;c.accessible-=a.accessible}
 const unresolved=r.filter(q=>!assigned.has(q.id)).map(q=>({requestId:q.id,reasons:s.map(t=>({shelterId:t.id,reason:placement(q,t,finalCaps.get(t.id),now).reason||'Not selected under priority policy'}))}));
 return {mode,assignments:chosen,unresolved,metrics:metrics(chosen,r,s),nodes,searchComplete:mode==='optimized'&&complete,runtimeMs:Math.round((performance.now()-start)*100)/100};
}
