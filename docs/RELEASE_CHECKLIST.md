# Final release gates
Avoid AWS trial deployments. All non-cloud checks are completed off-cloud first.

## Gate A — source / demo evidence
- [x] Domain, HTTP, simulated-cloud and cost-preflight tests.
- [x] Browser desktop/mobile smoke workflow verified in GitHub Actions run #4.
- [x] Honest benchmark with three baselines, complete vs bounded search distinction.
- [x] Static asset build, minimum Lambda packaging, portable demo.
- [x] Run #7 passed CloudFormation/SAM lint and both browser checks; actual AWS local evidence captured. Recording conversion was completed separately.
- [ ] Review final source, MIT license, AI disclosure and organizer submission rules.

## Gate A2 — local AWS submission fallback
- [x] Actual SDK + DynamoDB Local conditional-write, concurrency and persistence integration.
- [x] Actual AWS SAM CLI Lambda invocation and independent persisted-request proof.
- [x] Real local AWS browser workflow and authentic recording; captioned MP4 converted and reviewed.
- [x] Clearly disclose synthetic roles and no live AWS deployment.
- [ ] Verify owner-approved public source and public/unlisted video link; confirm official form requirements.

## Gate B — strict account and cost eligibility
- [x] AWS console login; $100 credits displayed, $0 used as of Dec 17.
- [ ] AWS account verification completed; CloudShell available.
- [ ] Read-only `bash ops/aws-preflight.sh` passes, independently confirming active FREE plan, sufficient credits, allowable concurrency and SAM lint.
- [ ] Confirm each intended service is eligible on the FREE plan. Never upgrade or use uncovered paid services. No budget alert represents a hard cap.

## Gate C — one intentional final deployment
- [ ] Review final change set and exact allowed origin, deploy only to authorized region/account.
- [ ] Configure temporary synthetic demo roles (no app credentials in GitHub).
- [ ] Deploy final frontend, restrict API CORS to its exact HTTPS origin.
- [ ] Verify real AWS login, role-denied request, reservation, replay, cancellation, expiry, DynamoDB conditional conflict behavior and CloudWatch evidence.
- [ ] Verify live billing after data updates; preserve credits and set short retention. No unnecessary duplicate resources.

## Gate D — submission
- [ ] Replace every pending claim in submission draft with verified evidence.
- [x] Record an authentic local AWS walkthrough (no cloud claims, synthetic records only).
- [ ] Review owner approval for public repository / judge access and publish only when authorized.
- [ ] Follow organizer submission fields and deadline; retain a final receipt.
- [ ] After judging, remove only project-owned resources with owner approval and verify cleanup, including temporary artifact bucket and hosted site.
