import {DynamoDBClient} from '@aws-sdk/client-dynamodb';
import {makeDynamoStore} from './dynamo-store.mjs';
import {makeHandler} from './cloud-handler.mjs';
// Production mode: IAM runtime credentials and standard regional AWS endpoint.
export const handler=makeHandler(makeDynamoStore(new DynamoDBClient({}),process.env.TABLE_NAME));
