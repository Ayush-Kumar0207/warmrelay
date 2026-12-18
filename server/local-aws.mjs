import {DynamoDBClient,CreateTableCommand,DescribeTableCommand} from '@aws-sdk/client-dynamodb';
import {makeDynamoStore} from './dynamo-store.mjs';
import {makeHandler} from './cloud-handler.mjs';
// Fixed loopback endpoint and explicit dummy credentials; cannot use personal AWS credentials.
export const TABLE='warmrelay-local-v1';
export function makeLocalClient(){
 return new DynamoDBClient({
  endpoint:'http://127.0.0.1:8000',
  region:'us-east-1',
  credentials:{accessKeyId:'DUMMYLOCALKEY',secretAccessKey:'DUMMYLOCALSECRET'},
  maxAttempts:2
 });
}
export async function makeLocalAwsBackend(){
 const db=makeLocalClient();
 const describe=()=>db.send(new DescribeTableCommand({TableName:TABLE}));
 for(let i=0;;i++){
  try{await describe();break}
  catch(e){
   if(e.name==='ResourceNotFoundException'){
    try{await db.send(new CreateTableCommand({TableName:TABLE,AttributeDefinitions:[{AttributeName:'pk',AttributeType:'S'}],KeySchema:[{AttributeName:'pk',KeyType:'HASH'}],BillingMode:'PAY_PER_REQUEST'}))}
    catch(err){if(err.name!=='ResourceInUseException')throw err}
    // Describe again after creation.
   }else if(i>=30){throw new Error('DynamoDB Local is not available at 127.0.0.1:8000. Start the local container first.',{cause:e})}
   if(i>=35)throw new Error('DynamoDB Local table did not become available');
   await new Promise(r=>setTimeout(r,500));
  }
 }
 const store=makeDynamoStore(db,TABLE);
 const handler=makeHandler(store);
 const initial=await store.load();
 if(!initial.exists)await store.commit(initial,initial.state);
 return {handler,health:async()=>({backend:'aws-local',database:'DynamoDB Local',table:TABLE,tableStatus:(await describe()).Table.TableStatus,cloud:false}),reconcile:()=>handler({source:'aws.events'})};
}
