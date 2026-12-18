# Initial verification checkpoint — 17 December 2026
- 26/26 Node tests passed, including 20 randomized input sets × 4 algorithms in one test, and a real HTTP integration test issuing simultaneous reservation requests.
- Static build and cloud staging completed.
- Local HTTP test proved one competing reservation succeeds and one receives conflict, role enforcement, check-in, completion and request intake.
- The illustrative fixture: first/nearest 3/5, scarcity/optimized 5/5.
- 20 groups seed 42: 31/51 for first, scarcity and optimized, 30/51 nearest; optimized served 14 groups compared with 12, 11 and 13 respectively in this observed run.
- 60 groups seed 42: all methods served 100/158 with different group counts. Search bounded; no universal improvement claim.
- Timing varies by machine and search budget.
- Browser E2E harness supplied but browser launch failed in this environment because Chromium executable is missing beneath the wrapper. Browser layout and cloud integration remain unverified.
- AWS resources not provisioned; SAM template staged but SAM CLI unavailable locally. No cost incurred by this build.

## Cloud adapter hardening
31/31 tests now pass. Five additional tests exercise the extracted Lambda handler against a simulated compare-and-swap store: actual conflicting async writes retry correctly, JWT role spoofing is rejected, access tokens are required, simultaneous operation-key duplicates replay safely, and the scheduled handler runs independently. This is not a live DynamoDB test. Build and minimal cloud package staged again. A portable self-contained HTML demo was generated and its embedded JavaScript syntax-checked. Real browser rendering remains unverified.

### Broader benchmark (40 fixed seeds, 12 groups each)
Observed 1 priority/coverage win, 39 ties, 0 losses against the strongest of three baselines for each workload. The optimizer placed 758 synthetic people in total versus 757 for the per-workload strongest baseline, and completed search in 38/40 cases on this run. This is a modest improvement over strong baselines, not a general superiority claim. Re-run with `node tests/benchmark-suite.mjs`; time-bound results can vary.

## No-AWS-spend preflight (17 December 2026)
- AWS Billing showed USD 100.00 credit available, USD 0.00 used. Free/Paid plan status could not yet be established.
- CloudShell explicitly reported new-account verification in progress, potentially up to two days. No deployment was attempted.
- Preflight now fails closed for a paid or inactive plan, insufficient/unconfirmed credits, inadequate Lambda concurrency, and SAM validation failure.
- Cognito Lite tier explicitly selected, ambiguous multi-role claims rejected, volunteer intake prevented from assigning urgent classification.
- 38/38 local automated tests pass, including 5 mocked preflight cases. Final-cloud smoke script is prepared, not executed. Node unit/integration and mocked preflight tests do not prove live cloud behavior.

- GitHub Actions run #4 (final authorization hardening checkpoint: 0832d87) passed 38 automated tests and the actual Chromium browser smoke test, including mobile overflow assertion. [Verified run](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50026770640).
- Narrowed Lambda data access to GetItem and PutItem on its own state table. Added static CloudFormation/SAM lint and browser screenshot evidence artifact to subsequent CI; evaluate the latest run before treating lint as complete.

## Actual local AWS validation — 18 December 2026

[GitHub Actions run #7](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50224379551) successfully completed all functional checks (38 automated tests, static build/lint, both browser smoke modes, AWS SDK and DynamoDB Local integration, and actual SAM CLI Lambda invocation). It ultimately reported failure only because the recording's FFmpeg conversion executable was missing on the CI runner. The raw walkthrough, captures, integration log, SAM response and independent database verification were preserved in [the evidence artifact](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50224379551/artifacts/17193983895). The raw capture was converted separately to a captioned MP4. Recording is now an optional manual CI step with FFmpeg installation, separate from functional validation.

Actual AWS SDK operations against DynamoDB Local proved conditional revision conflict handling, concurrent reservation safety, idempotency, role denial, check-in/completion, and persistence across HTTP server restart. SAM CLI executed the packaged Lambda in a local runtime container, and an independent SDK read verified the exact new synthetic request. These are local integration results, not evidence of live AWS cloud or Cognito access. No AWS credits were spent.

- **Final CI run #8 passed in full**: [verified run](https://github.com/Ayush-Kumar0207/warmrelay/actions/runs/50225270216), exact tested code commit [ab702e4](https://github.com/Ayush-Kumar0207/warmrelay/commit/ab702e4c1a3846a69efcf4a08e2994c20a278029). All required CI checks and evidence uploads passed. The optional recording step was intentionally skipped because the original actual walkthrough had already been converted and checked. Repository visibility was verified public on December 18 after owner approval. No live cloud resources were provisioned.
