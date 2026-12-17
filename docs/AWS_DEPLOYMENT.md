# AWS deployment — authorized account only
Status: **prepared, NOT deployed or cloud-verified** as of the initial build. Do not claim real AWS integration is proven until the smoke tests pass in your account.

## Prerequisites and cost
Check the Free/Paid account plan, service limits, credit eligibility and budgets in AWS Billing. Use a restricted AWS IAM identity; never share root credentials or access keys. Choose a single permitted region (e.g. ap-south-1). The stack can consume credits; budgets are alerts, not caps. Avoid unnecessary data and traffic. The scheduler runs every five minutes; delete resources after judging when no longer needed. This project is synthetic only.

## Deployment
From a shell with AWS CLI and SAM CLI installed and configured (or authorized CloudShell with SAM installed):
1. `node server/stage-cloud.mjs` produces a minimal `cloud-package/` and `cloud-template.yaml`. Do not package local data, .git, or credentials.
2. `sam validate --lint --template-file cloud-template.yaml --region ap-south-1`.
3. `sam deploy --guided --template-file cloud-template.yaml --stack-name warmrelay-demo --region ap-south-1 --capabilities CAPABILITY_IAM`. Set AllowedOrigin to the exact intended frontend origin. Start with http://localhost:4173 for local development only. Review the change set and any costs. If reserved concurrency cannot be provisioned due to account quota, investigate before removing that safeguard.
4. Copy CloudFormation outputs ApiUrl, ClientId and Region. Configure a real, temporary demo Cognito user in the pool using the console (admin-created, strong unique password, set permanent password through authorized admin procedure, assign exactly one group coordinator/operator/volunteer/viewer). Do not publish credentials in code.
5. Build the static site: `WARMRELAY_API_URL=<ApiUrl> WARMRELAY_CLIENT_ID=<ClientId> WARMRELAY_REGION=<Region> npm run build`. These outputs are public identifiers, not secrets. Zip the *contents* of dist and deploy via Amplify Hosting manual deployment. Update the stack AllowedOrigin to the Amplify HTTPS origin and redeploy. Never use wildcard origin in a real pilot.
6. Open the Amplify URL and click Cloud sign-in. Verify the badge says AWS connected. Use the browser simulation only as a distinct fallback; it is not AWS proof.
7. Smoke test cloud role rejection, concurrent reservations, check-in and cancellation. Inspect CloudWatch logs, API Gateway and DynamoDB table revision. Record evidence without exposing tokens or credentials.
8. On teardown: delete Amplify app and CloudFormation stack after organizer review access is no longer needed. Verify Billing and orphan resources.

## Security model
API Gateway validates JWT; the Lambda requires Cognito access token and one configured group. The synthetic workspace is single-tenant and all authenticated roles can see synthetic operational records. Mutations are role-gated. The browser role selector has no authority in AWS mode. Cognito account enrollment is disabled for public users. No real personal or medical data should be entered.

Conditional PutItem uses expected revision and retries, so a competing update cannot overwrite acknowledged state. Expiry is reconciled on requests and via EventBridge; TTL deletion is not used to release capacity. Idempotency stores the last 150 accepted operations; this is a bounded replay window, not indefinite exactly-once delivery. The state item stays below 300 KB.

## GitHub CI/CD
CI workflow builds and tests the project. For automatic AWS deployment, establish GitHub OIDC with an IAM role restricted to this repo/branch, grant narrowly scoped deployment permissions and add a reviewed deploy job. No OIDC role or workflow is pre-authorized. Do not use static AWS secrets. For this prototype manual SAM deployment is acceptable and simpler to validate.
Official references:
- https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-deploy.html
- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html
- https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html
- https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html
- https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws
