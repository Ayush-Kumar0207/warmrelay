// Local SAM runtime only. Never staged in the production Lambda package.
import {DynamoDBClient} from '@aws-sdk/client-dynamodb';
import {makeDynamoStore} from './dynamo-store.mjs';
import {makeHandler} from './cloud-handler.mjs';
const db=new DynamoDBClient({
 endpoint:'http://warmrelay-ddb:8000',region:'us-east-1',
 credentials:{accessKeyId:'DUMMYLOCALKEY',secretAccessKey:'DUMMYLOCALSECRET'},maxAttempts:2
});
export const handler=makeHandler(makeDynamoStore(db,'warmrelay-local-v1'));
