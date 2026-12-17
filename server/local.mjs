import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve,extname,dirname} from 'node:path';
import {seed} from '../core/seed.mjs';
import {readAction,mutate,reconcile,DomainError} from '../core/domain.mjs';
const port=Number(process.env.PORT||4173),root=resolve(import.meta.dirname,'..'),file=resolve(root,'local-data/state.json');
let state;try{state=JSON.parse(await readFile(file,'utf8'))}catch{state=seed()}
let tail=Promise.resolve();
async function persist(next){await mkdir(dirname(file),{recursive:true});await writeFile(file+'.tmp',JSON.stringify(next));await rename(file+'.tmp',file);state=next}
const serial=fn=>{const work=tail.then(fn);tail=work.catch(()=>{});return work};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json'};
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body))}
async function body(req){let b='';for await(const c of req){b+=c;if(b.length>12000)throw new DomainError(413,'Payload too large')}try{return JSON.parse(b||'{}')}catch{throw new DomainError(400,'Invalid JSON')}}
createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost');if(url.pathname==='/api'){
  if(req.method!=='POST')return json(res,405,{error:'Use POST'});
  const b=await body(req);if(!b||typeof b!=='object'||Array.isArray(b))throw new DomainError(400,'Expected a JSON object');const role=b.role??'coordinator';if(!['coordinator','operator','volunteer','viewer'].includes(role))throw new DomainError(403,'Invalid demo role');
  const out=await serial(async()=>{const now=Date.now(),next=structuredClone(state);if(reconcile(next,now)){next.revision++;await persist(next)}
   const ctx={role,actor:'local:'+role,operationId:b.operationId,now};
   if(b.write===true){const r=mutate(state,b.action,b.payload??{},ctx);if(!r.replayed)await persist(r.state);return r.result}
   return readAction(state,b.action,b.payload??{},ctx)});
  return json(res,200,out)
 }
 if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});
 const rel=url.pathname==='/'?'web/index.html':url.pathname.startsWith('/core/')?url.pathname.slice(1):'web'+url.pathname;
 const path=resolve(root,rel);if(!(path.startsWith(root+'/web/')||path.startsWith(root+'/core/')))return json(res,404,{error:'Not found'});
 const contents=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'"});res.end(contents)
 }catch(e){json(res,e instanceof DomainError?e.status:e.code==='ENOENT'?404:500,{error:e instanceof DomainError?e.message:e.code==='ENOENT'?'Not found':'Unexpected server error'});if(!(e instanceof DomainError)&&e.code!=='ENOENT')console.error(e)}
}).listen(port,'127.0.0.1',()=>console.log('WarmRelay local demo at http://127.0.0.1:'+port));
