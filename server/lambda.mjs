import {DynamoDBClient,GetItemCommand,PutItemCommand} from '@aws-sdk/client-dynamodb';
import {seed} from '../core/seed.mjs';
import {mutate,readAction,reconcile,DomainError} from '../core/domain.mjs';
const db=new DynamoDBClient({}),TableName=process.env.TABLE_NAME;
const key={pk:{S:'warmrelay-demo-v1'}};
async function load(){const r=await db.send(new GetItemCommand({TableName,Key:key,ConsistentRead:true}));return r.Item?{exists:true,state:JSON.parse(r.Item.data.S)}:{exists:false,state:seed()}}
async function commit(old,state){
 const params={TableName,Item:{...key,revision:{N:String(state.revision)},data:{S:JSON.stringify(state)}},ConditionExpression:old.exists?'#r = :r':'attribute_not_exists(pk)'};
 if(old.exists){params.ExpressionAttributeNames={'#r':'revision'};params.ExpressionAttributeValues={':r':{N:String(old.state.revision)}}}
 try{await db.send(new PutItemCommand(params));return true}catch(e){if(e.name==='ConditionalCheckFailedException')return false;throw e}
}
const json=(statusCode,data)=>({statusCode,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'},body:JSON.stringify(data)});
function identity(event){
 const c=event.requestContext?.authorizer?.jwt?.claims;
 if(!c?.sub||c.token_use!=='access')throw new DomainError(401,'Access token required');
 const groups=String(c['cognito:groups']||'').replace(/[\[\]"']/g,'').split(/[, ]+/);
 const role=['coordinator','operator','volunteer','viewer'].find(r=>groups.includes(r));
 if(!role)throw new DomainError(403,'No authorized role');
 return {actor:c.sub,role};
}
export async function handler(event){
 try{
 const scheduled=event.source==='aws.events'||event.source==='aws.scheduler';
 if(scheduled){for(let attempts=0;attempts<8;attempts++){const old=await load();const next=structuredClone(old.state);if(!reconcile(next))return {reconciled:false};next.revision++;if(await commit(old,next))return {reconciled:true}}throw new Error('Reconciliation conflict')}
 const auth=identity(event);
 if((event.body||'').length>12000)throw new DomainError(413,'Payload too large');
 let b;try{b=JSON.parse(event.body||'{}')}catch{throw new DomainError(400,'Invalid JSON')}
 for(let attempts=0;attempts<8;attempts++){
  const old=await load(),now=Date.now(),next=structuredClone(old.state);
  const expired=reconcile(next,now);
  if(expired){next.revision++;if(!await commit(old,next))continue;continue}
  if(b.write!==true)return json(200,readAction(old.state,b.action,b.payload??{},{...auth,now}));
  const r=mutate(old.state,b.action,b.payload??{},{...auth,now,operationId:b.operationId});
  if(r.replayed)return json(200,r.result);
  if(await commit(old,r.state))return json(200,r.result);
 }
 return json(409,{error:'Concurrent change. Please retry with the same operation ID.'})
 }catch(e){if(e instanceof DomainError)return json(e.status,{error:e.message});console.error('Operation failed',e.name);return json(500,{error:'Unexpected server error'})}
}
