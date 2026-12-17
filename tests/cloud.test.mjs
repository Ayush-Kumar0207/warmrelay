import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../core/seed.mjs';
import {assertState} from '../core/domain.mjs';
import {makeHandler} from '../server/cloud-handler.mjs';
// In-memory compare-and-swap adapter, NOT a DynamoDB integration test.
function fixture(){
 let state=seed(Date.now());let conflicts=0;
 const handler=makeHandler({load:async()=>({exists:true,state:structuredClone(state)}),commit:async(old,next)=>{await new Promise(r=>setImmediate(r));if(old.state.revision!==state.revision){conflicts++;return false}state=structuredClone(next);return true}});
 const call=(action,payload={},role='coordinator',write=false,operationId=crypto.randomUUID(),tokenUse='access')=>handler({requestContext:{authorizer:{jwt:{claims:{sub:role,token_use:tokenUse,'cognito:groups':role}}}},body:JSON.stringify({action,payload,write,operationId,role:'coordinator'})});
 return {handler,call,state:()=>state,conflicts:()=>conflicts}
}
test('simulated cloud CAS: racing requests retry and one wins',async()=>{const f=fixture();const rs=await Promise.all([f.call('reserve',{requestId:'R-001',shelterId:'S-A'},'coordinator',true),f.call('reserve',{requestId:'R-002',shelterId:'S-A'},'operator',true)]);assert.deepEqual(rs.map(r=>r.statusCode).sort(),[200,409]);assert(f.conflicts()>0);assertState(f.state());assert.equal(f.state().referrals.length,1)});
test('cloud ignores role spoofed by request body',async()=>{const f=fixture();assert.equal((await f.call('reserve',{requestId:'R-001',shelterId:'S-B'},'viewer',true)).statusCode,403);assert.equal(f.state().referrals.length,0)});
test('cloud rejects unauthenticated and ID-token calls',async()=>{const f=fixture();assert.equal((await f.handler({body:'{}'})).statusCode,401);assert.equal((await f.call('state',{},'coordinator',false,'op','id')).statusCode,401);assert.equal((await f.call('state',{},'unknown')).statusCode,403)});
test('cloud persisted operation key replay after concurrent retry',async()=>{const f=fixture();const p={requestId:'R-001',shelterId:'S-B'};const rs=await Promise.all([f.call('reserve',p,'coordinator',true,'same'),f.call('reserve',p,'coordinator',true,'same')]);assert(rs.every(r=>r.statusCode===200));assert.deepEqual(JSON.parse(rs[0].body),JSON.parse(rs[1].body));assert.equal(f.state().referrals.length,1)});
test('scheduled reconciliation has no HTTP role override',async()=>{const f=fixture();const r=await f.handler({source:'aws.events'});assert.equal(r.reconciled,false)});
test('ambiguous multi-role claims fail closed',async()=>{const f=fixture();assert.equal((await f.call('state',{},'[coordinator, viewer]')).statusCode,403)});
test('volunteers cannot assign urgent priority without coordinator review',async()=>{const f=fixture();const p={label:'Test intake',size:1,accessible:0,x:0,y:0,priority:'urgent',eligible:true};assert.equal((await f.call('addRequest',p,'volunteer',true)).statusCode,403);assert.equal((await f.call('addRequest',{...p,priority:'standard'},'volunteer',true)).statusCode,200);assert.equal((await f.call('addRequest',p,'coordinator',true)).statusCode,200)});
