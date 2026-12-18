# WarmRelay
**Team First_Build — Winter Hacks 2026**

[![Verification](https://github.com/Ayush-Kumar0207/warmrelay/actions/workflows/ci.yml/badge.svg)](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50225270216) · [Verified local AWS run](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50225270216) · [Judge-facing writeup](docs/SUBMISSION_DRAFT.md)

WarmRelay is a synthetic hospital-cluster winter shelter coordination prototype. It helps a helpdesk and shelter operators allocate whole groups to available accommodation, preserve scarce accessible beds, and manage reservations without double-booking.

**Not a real shelter directory, emergency service or hospital partnership.** All data, facilities, people and coordinates in the demo are fictional. No live access is claimed until AWS resources are actually deployed and tested.

## Run locally
Node.js 22+ (24 recommended). No external npm dependencies are required for local operation.
```sh
npm test
npm start
```
Open http://127.0.0.1:4173. The local server binds to loopback and persists synthetic data in ignored `local-data/`. The role selector simulates access control; it is not real authentication.

Run `npm run benchmark` for seeded reproducible workloads. To generate a standalone static browser demo, run `npm run build`, then serve `dist/` over HTTP (e.g. `python -m http.server 8080 --directory dist`). The browser-mode demo stores synthetic state in localStorage; it is not shared, authenticated or cloud-backed. Use the Benchmark lab reset control to restore the original scenario.

## Main workflow
1. Add a group (anonymous label, size, accessible beds, eligibility, operator priority).
2. Verify shelter capacity and status. Availability older than 30 minutes is stale.
3. Generate an allocation plan. Plans are advisory; only a reservation changes capacity.
4. Reserve an offered placement. Current constraints are re-evaluated server-side.
5. Check in or cancel. Complete stays to release occupied capacity.
6. Close a facility to requeue held reservations; occupied referrals are explicitly escalated for human action.
7. Compare four algorithms in the benchmark lab.

## Technical differentiation
A deterministic scarcity-aware greedy incumbent is compared with first-come-first-served and nearest eligible; bounded branch-and-bound improves the incumbent where possible. Priorities are lexicographic: operator-approved urgent people, people covered, groups covered, waiting-rank tie-break, person-distance, accessible use. It never claims an exact optimum when time/node limits interrupt search. Distances are synthetic straight-line kilometres.

In the constructed fixture the nearest-first baseline places 3/5 people, while scarcity-aware greedy and WarmRelay both place 5/5. The baseline tie is reported, not hidden. Additional seeded benchmarks are computed on demand. Test outputs are engineering evidence, not humanitarian impact data.

## AWS local fallback

**Verified submission mode:** actual AWS SDK + DynamoDB Local + SAM CLI local Lambda runtime, without a personal AWS account. See [Local AWS fallback](docs/LOCAL_AWS_FALLBACK.md). AWS SDK for JavaScript v3, DynamoDB Local and SAM CLI local invocation can exercise the shared serverless handler and compare-and-swap database without using an AWS cloud account. Local roles are simulated; no cloud deployment or real Cognito login is claimed.

## AWS
See [AWS deployment runbook](docs/AWS_DEPLOYMENT.md). The prepared SAM template deploys a Node.js 24 Lambda, API Gateway JWT authorizer, Cognito pool/groups, DynamoDB and scheduled EventBridge expiration reconciliation. Amplify manual hosting is the proposed frontend route. Cloud configuration is injected during the static build.
The cloud ledger uses a **single bounded state item** for one synthetic workspace, with strongly consistent reads and conditional revision writes. A successful mutation atomically updates all related request, referral, capacity and idempotency state. Concurrent writers retry and re-evaluate business constraints. This is a deliberate prototype trade-off, not a high-scale multi-tenant design. Real-world rollout requires multi-tenant authorization, partitioned storage, verified operator participation, data retention, monitoring and privacy review.

## Repository
- `core/`: optimizer, validation, state machine, synthetic data.
- `server/`: dependency-free local HTTP server, AWS Lambda handler, build/stage scripts.
- `web/`: responsive accessible-first static interface.
- `infra/`: SAM template.
- `tests/`: unit, randomized invariant, actual HTTP integration, and browser test harness.
- `docs/`: implementation decisions, deployment, evidence and demo plan.
- `.github/workflows/`: CI build/test workflow.
See [AI disclosure](AI_DISCLOSURE.md) and [verification status](docs/VERIFICATION.md).

Optional portable demo: run `node server/build-portable.mjs` to generate `../WarmRelay_Interactive_Demo.html` (self-contained HTML). Open in a modern browser. This mode is deliberately isolated from AWS; it demonstrates the same core logic with synthetic state.
