# WarmRelay — judge-facing submission draft
Team First_Build | Winter Hacks 2026

**Status:** verified local AWS prototype using actual AWS SDK, DynamoDB Local and SAM CLI; live AWS deployment is not claimed. Source repository is public. Video publication and organizer submission remain pending.

## Problem
Winter shelter coordination near hospital clusters is not just a count of spare beds. Groups have different sizes, eligibility conditions, and accessible-bed needs; capacity reports can become stale; two operators can try to reserve the same accommodation. A nearest-first allocation can use a scarce accessible bed for a group that does not need it, leaving another group without a feasible placement.

## Solution
WarmRelay is a coordination workspace that accepts anonymous group requests, tracks ordinary and accessible capacity, and proposes group-aware placements. A human coordinator confirms the recommendation. A reservation holds beds for 30 minutes; check-in transfers the hold to occupancy; cancellation, expiry and completion release beds. Closure requeues held referrals and flags checked-in groups for human intervention.

## Technical differentiation
- Constrained optimization preserves group unity, eligibility, verified capacity and accessibility requirements.
- An explicit lexicographic objective prioritizes urgent people, total coverage, groups served, waiting order and synthetic person-distance.
- A scarcity-aware incumbent with bounded branch-and-bound provides feasible answers when exhaustive search is too expensive, and reports whether search completed.
- Server-side authorization and conditional revision writes protect the ledger against conflicting requests and duplicate operation IDs. Actual DynamoDB Local tests verify conditional writes, collision handling and replay; the same adapter is used by the prepared cloud Lambda.

## Evidence
- 38 local automated tests passed; the tests include concurrent actual HTTP reservation requests, simulated cloud compare-and-swap, role rejection, state transitions and fail-closed deployment preflight.
- Browser smoke tests passed in both standard and actual AWS local modes, with desktop interactions and mobile horizontal-overflow check.
- Actual SAM CLI executed the packaged Lambda locally; an independent SDK request verified that the new request persisted in DynamoDB Local. Local role selection is simulated, not live Cognito authentication.
- In the deliberately constructed 5-person fixture, nearest-first and first-come-first-served allocate 3/5, while scarcity-aware greedy and WarmRelay allocate 5/5.
- Across 40 seeded 12-group scenarios, WarmRelay improved the best included baseline on one instance, tied on 39, and lost on zero; 758 vs 757 synthetic people placed in aggregate. This is modest benchmark evidence, not a real-world impact measurement.

[Public source repository](https://github.com/Ayush-Kumar0207/warmrelay)
[Final successful CI](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50225270216) · [Actual recording evidence](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50224379551/artifacts/17193983895) (raw recording converted separately into a captioned MP4).

## AWS architecture (verified local; cloud prepared)
Verified path: browser → local HTTP server → AWS SDK → DynamoDB Local. AWS SAM CLI independently runs the packaged Lambda in a runtime container against that same database.

Planned cloud path: AWS Amplify Hosting (intended HTTPS frontend) → API Gateway HTTP API (Cognito JWT) → Lambda (Node.js) → DynamoDB (strongly consistent read, conditional revision write). EventBridge periodically reconciles expiration; CloudWatch stores short-lived logs. Cognito defines coordinator, operator, volunteer and viewer roles.

The public repository is verified; fallback submission still needs the unlisted/public YouTube demo link and completion of the organizer-required form. Cloud upgrade is optional and contingent on verified active free account access; do not claim live services before deployment and smoke-test evidence.

## Responsible use
All data are fictional. No real shelters, hospital partnerships or human outcomes are implied. Operator confirmation is required; the tool is not an emergency service or automated medical decision maker. The single bounded state item is a deliberate prototype compromise. Real implementation would need verified partners, multi-tenant controls, consent and privacy review, operational support, and more representative validation.

## AI disclosure
ChatGPT assisted with research, design, implementation, testing and documentation. Competition implementation occurred after the official development window began. Team members must review and understand the work, and disclose AI assistance under the applicable rules.
