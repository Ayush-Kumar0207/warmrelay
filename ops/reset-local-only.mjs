// Fixed local endpoint; does not accept a URL or AWS credentials.
import assert from 'node:assert/strict';
const port=Number(process.env.WARMRELAY_LOCAL_PORT||4173);assert(Number.isInteger(port)&&port>1024&&port<65536);
const r=await fetch('http://127.0.0.1:'+port+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'reset',payload:{confirm:'RESET SYNTHETIC DEMO'},role:'coordinator',write:true,operationId:crypto.randomUUID()})});
assert.equal(r.status,200);console.log('Synthetic demo reset');
