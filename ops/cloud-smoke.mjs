// Run only on the final, explicitly authorized synthetic deployment.
import assert from 'node:assert/strict';
const url=process.env.WARMRELAY_API_URL,token=process.env.WARMRELAY_ACCESS_TOKEN;
assert(url&&/^https:\/\/[a-z0-9-]+\.execute-api\.[a-z0-9-]+\.amazonaws\.com\/api$/.test(url),'Expected final HTTPS API Gateway endpoint');
assert(token,'Set a temporary coordinator access token in the authorized shell, never commit it');
const call=async(action,payload={},write=false,id=crypto.randomUUID(),auth=token)=>{
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify({action,payload,write,operationId:id})});
 const body=await r.json().catch(()=>null);
 return {code:r.status,body};
};
const denied=await call('state',{},false,crypto.randomUUID(),'');
assert([401,403].includes(denied.code),'Unauthenticated API must reject requests');
console.log('PASS unauthenticated request rejected');
const st=await call('state');assert.equal(st.code,200);assert(Array.isArray(st.body.requests));assert(Array.isArray(st.body.shelters));
console.log('PASS authenticated state read');
const plan=await call('allocate');assert.equal(plan.code,200);assert(plan.body.assignments.length,'No feasible placement; reconfirm synthetic shelter freshness');
const first=plan.body.assignments[0],p={requestId:first.requestId,shelterId:first.shelterId},id=crypto.randomUUID();
let referral;
try{
 const a=await call('reserve',p,true,id);assert.equal(a.code,200);referral=a.body.id;assert(referral);
 const replay=await call('reserve',p,true,id);assert.equal(replay.code,200);assert.equal(replay.body.id,referral);
 const state=await call('state');assert.equal(state.code,200);assert.equal(state.body.referrals.filter(f=>f.id===referral).length,1);
 console.log('PASS final-cloud reservation and idempotent replay');
}finally{
 if(referral){const c=await call('cancel',{id:referral},true);assert.equal(c.code,200,'Synthetic test reservation cleanup failed');console.log('PASS reservation cancelled; capacity released')}
}
console.log('Final cloud smoke passed; no token or user credentials logged.');
