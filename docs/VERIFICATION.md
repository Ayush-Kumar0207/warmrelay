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
