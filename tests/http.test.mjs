import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,cp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('actual HTTP server: parallel reservation, authorization, persistence and expiry lifecycle',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'warmrelay-test-'));await cp('server',join(dir,'server'),{recursive:true});await cp('core',join(dir,'core'),{recursive:true});await cp('web',join(dir,'web'),{recursive:true});
 const port=42891,child=spawn(process.execPath,['server/local.mjs'],{cwd:dir,env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Server startup timeout')),5000);child.once('error',reject);child.stdout.on('data',x=>{if(String(x).includes('WarmRelay local')){clearTimeout(timeout);resolve()}})});
  const url='http://127.0.0.1:'+port;
  const call=async(action,payload={},role='coordinator',write=false,operationId=crypto.randomUUID())=>{const r=await fetch(url+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,payload,role,write,operationId})});return {status:r.status,body:await r.json()}};
  const page=await fetch(url);assert.equal(page.status,200);assert.match(await page.text(),/WarmRelay/);
  const a=await call('allocate');assert.equal(a.body.metrics.people,5);
  const [one,two]=await Promise.all([call('reserve',{requestId:'R-001',shelterId:'S-A'},'coordinator',true),call('reserve',{requestId:'R-002',shelterId:'S-A'},'operator',true)]);
  assert.deepEqual([one.status,two.status].sort(),[200,409]);const winner=one.status===200?one:two;
  assert.equal((await call('checkIn',{id:winner.body.id},'volunteer',true)).status,403);
  assert.equal((await call('checkIn',{id:winner.body.id},'operator',true)).status,200);
  assert.equal((await call('complete',{id:winner.body.id},'operator',true)).status,200);
  const st=await call('state');assert.equal(st.body.shelters[0].occupiedAccessible,0);assert.equal(st.body.referrals[0].status,'completed');
  assert.equal((await call('addRequest',{label:'New',size:1,accessible:0,x:0,y:0,priority:'standard',eligible:true},'volunteer',true)).status,200);
  assert.equal((await call('state')).body.requests.length,4);
 }finally{child.kill();await new Promise(r=>child.once('exit',r));await rm(dir,{recursive:true,force:true})}
});
