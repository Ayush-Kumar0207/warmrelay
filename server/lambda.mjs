import {DynamoDBClient,GetItemCommand,PutItemCommand} from '@aws-sdk/client-dynamodb';
import {seed} from '../core/seed.mjs';
import {makeHandler} from './cloud-handler.mjs';
const db=new DynamoDBClient({}),TableName=process.env.TABLE_NAME;
const key={pk:{S:'warmrelay-demo-v1'}};
async function load(){const r=await db.send(new GetItemCommand({TableName,Key:key,ConsistentRead:true}));return r.Item?{exists:true,state:JSON.parse(r.Item.data.S)}:{exists:false,state:seed()}}
async function commit(old,state){
 const params={TableName,Item:{...key,revision:{N:String(state.revision)},data:{S:JSON.stringify(state)}},ConditionExpression:old.exists?'#r = :r':'attribute_not_exists(pk)'};
 if(old.exists){params.ExpressionAttributeNames={'#r':'revision'};params.ExpressionAttributeValues={':r':{N:String(old.state.revision)}}}
 try{await db.send(new PutItemCommand(params));return true}catch(e){if(e.name==='ConditionalCheckFailedException')return false;throw e}
}
export const handler=makeHandler({load,commit});
