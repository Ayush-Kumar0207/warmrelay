# WarmRelay — local AWS fallback (18 Dec 2026)

Both team members reported new-account AWS verification pending. The fallback uses real AWS-developed tools without personal cloud access: AWS SDK for JavaScript v3, DynamoDB Local, and AWS SAM CLI running our Lambda handler inside a local runtime container. No AWS resources are provisioned; never run sam deploy with the local template. The cloud template and security model remain unchanged.

## Run on your computer
Requirements: Node.js 22+ (24 recommended), Docker Desktop/Engine with Compose, and internet access for the first dependency and container download. For the optional SAM invocation, install AWS SAM CLI from AWS official instructions.

From the extracted project root or cloned repository:
1. `npm install --no-save --ignore-scripts --package-lock=false @aws-sdk/client-dynamodb@3.1192.0`
2. `docker compose -f infra/local-compose.yaml up -d`
3. `npm run start:aws-local`
4. Open http://127.0.0.1:4173. The app must display **AWS local · DynamoDB**. The notice explicitly labels synthetic roles and no live cloud deployment.
5. Check http://127.0.0.1:4173/health. The table must be ACTIVE. The database and app bind only to loopback; the containerized SAM invocation connects over the local Docker network.
6. Stop the app (Ctrl+C), then `docker compose -f infra/local-compose.yaml down`. The database is in memory; stopping/removing its container discards this synthetic workspace. Restarting only the HTTP server preserves its state.

The app never reads your AWS credential profile in local mode. The local AWS client is hardcoded to 127.0.0.1:8000, dummy credentials and a synthetic table name. The local SAM runtime is hardcoded to the isolated Docker service warmrelay-ddb:8000. Neither local mode is a live Cognito sign-in: the demo role selector is a simulated authentication boundary and the Lambda authorization logic is exercised with synthetic claims.

## Prove the fallback
With the container running, ensure local test port 42893 is available and run:
`node tests/aws-local-integration.mjs`

This checks actual SDK reads/writes, competing conditional revision writes, simultaneous reservations, idempotency, role denial, check-in/completion, and persistence across server restart. It resets the synthetic workspace before/after. Only use the designated synthetic local database.

Then run:
```sh
node server/stage-cloud.mjs
# AWS SAM local invocation uses only the local Docker network.
sam local invoke LocalSimulation --template local-sam-template.yaml --docker-network warmrelay-local --event ops/sam-local-event.json > sam-response.json
node ops/verify-sam-local.mjs sam-response.json
```

Set `AWS_ACCESS_KEY_ID=DUMMYLOCALKEY`, `AWS_SECRET_ACCESS_KEY=DUMMYLOCALSECRET`, `AWS_DEFAULT_REGION=us-east-1`, `AWS_EC2_METADATA_DISABLED=true`, and `SAM_CLI_TELEMETRY=0` for the SAM command so it cannot load a real AWS profile. The handler itself fixes its local endpoint/credentials independently. The synthetic event adds a request and the verification script reads that exact request back from DynamoDB Local.

Then start the local AWS mode, reset the synthetic workspace using `node ops/reset-local-only.mjs` in another terminal, and run browser smoke testing. The CI job performs these steps against real AWS-created software and uploads actual browser evidence and a captioned demonstration recording on success. Never claim these tests passed until the CI logs and artifacts are inspected.

## Judging
Official criteria accept AWS open-source projects and cloud services; local and deployed entries receive equal consideration (https://www.wemakedevs.org/aws/winter). Rulebook requires the AWS functionality to be demonstrated in the video (https://www.wemakedevs.org/aws/winter/rules). Show actual local AWS mode, operations and verified SAM/DynamoDB evidence. Do not claim cloud deployment, live Cognito authentication, or real beneficiary outcomes.

## Tool credits
- AWS SAM CLI: https://github.com/aws/aws-sam-cli (Apache License 2.0).
- AWS SDK for JavaScript v3: https://github.com/aws/aws-sdk-js-v3 (individual client packages Apache License 2.0).
- DynamoDB Local: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.DownloadingAndRunning.html (AWS-provided local database, not claimed to be an open-source implementation).

Cloud path remains available after either member's account is verified and the active Free plan confirmed. No credits were spent to prepare the fallback.
