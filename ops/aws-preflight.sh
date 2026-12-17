#!/usr/bin/env bash
# Read-only account and template checks. Creates no AWS resources.
set -euo pipefail
export AWS_PAGER=""
region="${WARMRELAY_REGION:-ap-south-1}"
template="${WARMRELAY_TEMPLATE:-cloud-template.yaml}"
die(){ printf 'BLOCKED: %s\n' "$*" >&2; exit 2; }
command -v aws >/dev/null || die "AWS CLI v2 required; use verified CloudShell."
command -v python3 >/dev/null || die "Python 3 required."
# Refuse to infer the plan from the credit balance. Fail closed on API errors.
plan="$(aws freetier get-account-plan-state --region us-east-1 --output json)" || die "Cannot verify AWS account plan."
python3 -c '
import json,sys
p=json.load(sys.stdin)
typ=p.get("accountPlanType"); status=p.get("accountPlanStatus")
credits=p.get("accountPlanRemainingCredits") or {}
if typ!="FREE" or status!="ACTIVE":
    sys.exit("BLOCKED: account must be on an active FREE plan, not "+str(typ)+"/"+str(status))
if credits.get("unit")!="USD" or not isinstance(credits.get("amount"),(int,float)) or credits["amount"]<5:
    sys.exit("BLOCKED: at least USD 5 of confirmed remaining credits required")
print("PASS: active FREE account plan; sufficient credit balance")
' <<<"$plan" || die "Account cannot meet strict no-out-of-pocket policy."
# Read-only regional service preflight, before resource creation.
quota="$(aws lambda get-account-settings --region "$region" --query 'AccountLimit.UnreservedConcurrentExecutions' --output text)" || die "Lambda regional account settings unavailable."
[[ "$quota" =~ ^[0-9]+$ ]] || die "Could not determine Lambda concurrency limit."
(( quota >= 105 )) || die "Lambda concurrency headroom is below 105 (AWS requires 100 unreserved plus 5 for WarmRelay). Do not remove quota guard or retry deployments."
command -v sam >/dev/null || die "AWS SAM CLI required."
[[ -f "$template" ]] || die "Staged SAM template not found. Run node server/stage-cloud.mjs first."
sam validate --lint --template-file "$template" --region "$region" || die "Template validation failed."
printf 'PASS: regional concurrency and SAM validation. No AWS resources created.\n'
printf 'Review free-plan service eligibility, exact frontend origin, and final change set before deploying. Never upgrade the account.\n'
