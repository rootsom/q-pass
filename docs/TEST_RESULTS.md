# Q-PASS Test Results

**Date:** 2026-12-18  
**Node.js:** v22.16.0  
**ICU:** 77.1  
**Unicode:** 16.0

## Automated test suite

Command:

```bash
npm run check
npm test
```

Results:

| Check | Result |
|---|---:|
| JavaScript syntax check | Passed |
| Automated Node tests | 105 passed |
| Failed | 0 |
| Skipped | 0 |
| External npm dependencies | 0 |
| HTML static check | 37 unique IDs; 3 local asset paths verified |

Coverage areas include Unicode validation, inventory, grammar token inventory, token DFA, rational arithmetic, Web Crypto rejection sampling, canonical parsing, Sardinas–Patterson, combinatorics, logarithm intervals, entropy, security tiers, generator modes, baseline comparison, quantum qualification and static privacy/CSP checks.

## Real Web Crypto smoke test

A separate Node.js smoke run used the actual runtime Web Crypto provider to generate 30 Devanagari-mode outputs at 24 grapheme clusters.

- 30/30 outputs measured 24 grapheme clusters.
- 30/30 outputs were NFC and NFKC stable.
- 30/30 outputs were distinct in this sample.
- Additional smoke samples: 8 each for IAST, mixed-script and ASCII-only modes; all had 24 grapheme clusters, passed NFKC checks and were distinct within their respective small samples.
- No insecure RNG fallback was used.

This is a smoke test only. It does not establish cryptographic randomness quality; that depends on the platform Web Crypto implementation.

## Default Devanagari-mode entropy result

For length 24, weighted profile, default base weights and no ambiguous-character exclusion:

- Min-entropy interval: **137.687174259988–137.687174259989 bits**.
- Shannon entropy interval: **187.650756727945–187.650756727946 bits**.
- Distinct output count: `139288170424323423506529267379813219613336682804511530546915966976`.
- Tier: **Baseline** (128-bit min-entropy threshold).
- Shortest supported lengths: Baseline 23; High 34; Quantum-margin target 45.

Uniform-output Devanagari mode at length 24 has min-entropy **216.403398904477–216.403398904478 bits** (High tier). ASCII-only weighted mode at length 24 has min-entropy **124.713533107284–124.713533107285 bits** (below Baseline). These values apply only to the documented independent single-grapheme Devanagari/ASCII output models. They do not apply to IAST or mixed-script modes.

## Browser and deployment checks

A headless Chromium check was attempted, but the execution environment blocked local HTTP navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. Therefore the browser UI, module Worker, clipboard behavior and CSP have **not** been verified in an actual browser session here.

The GitHub Pages workflows are present but have not been run against a connected GitHub repository. The deployed project-site URL has not been verified.

These are outstanding release checks, not passed tests.
