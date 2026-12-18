import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {makeLocalClient,TABLE} from '../server/local-aws.mjs';
import {makeDynamoStore} from '../server/dynamo-store.mjs';
import {assertState} from '../core/domain.mjs';
const store=makeDynamoStore(makeLocalClient(),TABLE),port=42893,url='http://127.0.0.1:'+port;
let child;
async function start(){
 child=spawn(process.execPath,['server/local.mjs','--aws-local'],{env:{...process.env,PORT:String(port)},stdio:['ignore','inherit','inherit']});
 for(let i=0;i<80;i++){
  if(child.exitCode!==null)throw new Error('AWS local server exited');
  try{const r=await fetch(url+'/health');if(r.ok){const h=await r.json();assert.equal(h.backend,'aws-local');assert.equal(h.tableStatus,'ACTIVE');assert.equal(h.cloud,false);return}}catch{}
  await new Promise(r=>setTimeout(r,500));
 }throw new Error('DynamoDB Local server startup timed out')
}
async function stop(){if(child&&child.exitCode===null){const ended=new Promise(r=>child.once('exit',r));child.kill();await ended}}
async function api(action,payload={},role='coordinator',write=false,operationId=crypto.randomUUID()){
 const r=await fetch(url+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,payload,role,write,operationId})});
 return {status:r.status,body:await r.json()};
}
try{
 await start();
 assert.equal((await api('reset',{confirm:'RESET SYNTHETIC DEMO'},'coordinator',true)).status,200);
 console.log('PASS actual DynamoDB Local table is ACTIVE');
 const initial=await store.load();assert(initial.exists);
 const next=structuredClone(initial.state);next.revision++;
 const cas=await Promise.all([store.commit(initial,next),store.commit(initial,next)]);
 assert.deepEqual(cas.sort(),[false,true]);
 console.log('PASS actual DynamoDB conditional PutItem rejects competing revision');
 const plan=await api('allocate');assert.equal(plan.body.metrics.people,5);
 const p1={requestId:'R-001',shelterId:'S-A'},p2={requestId:'R-002',shelterId:'S-A'},id1=crypto.randomUUID(),id2=crypto.randomUUID();
 const rs=await Promise.all([api('reserve',p1,'coordinator',true,id1),api('reserve',p2,'operator',true,id2)]);
 assert.deepEqual(rs.map(r=>r.status).sort(),[200,409]);
 const a=rs[0].status===200,i=a?0:1,p=a?p1:p2,role=a?'coordinator':'operator',op=a?id1:id2;
 const replay=await api('reserve',p,role,true,op);assert.equal(replay.status,200);assert.deepEqual(replay.body,rs[i].body);
 const referral=rs[i].body.id;
 assert.equal((await api('checkIn',{id:referral},'viewer',true)).status,403);
 assert.equal((await api('checkIn',{id:referral},'operator',true)).status,200);
 assert.equal((await api('complete',{id:referral},'operator',true)).status,200);
 const durable=await store.load();assertState(durable.state);assert.equal(durable.state.referrals[0].status,'completed');
 assert.equal(durable.state.shelters[0].occupiedAccessible,0);
 console.log('PASS real local database: concurrent reservation, replay, role rejection, arrival and completion');
 await stop();await start();
 const state=await api('state');assert.equal(state.body.revision,durable.state.revision);
 assert.equal(state.body.referrals[0].status,'completed');
 console.log('PASS data persisted across HTTP server restart');
 assert.equal((await api('reset',{confirm:'RESET SYNTHETIC DEMO'},'coordinator',true)).status,200);
 console.log('PASS local AWS SDK + DynamoDB Local integration; no remote AWS calls');
}finally{await stop()}
