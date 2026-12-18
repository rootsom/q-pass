# Q-PASS

**Q-PASS** is a dependency-free, browser-based Sanskrit-inspired hybrid password generator. Password generation runs locally in the browser and uses `crypto.getRandomValues()`; generated passwords are not sent to a server by the application.

> **Status: 0.2.0-beta.** This is an integrated working build, not a claim that every requirement in the master engineering specification is complete. In particular, exact entropy is currently available only for the Devanagari and ASCII-compatible single-grapheme profiles. IAST and mixed-script generation work, but their exact serialized-output entropy is deliberately reported as unavailable.

## Features

- Devanagari stable-subset tokens, IAST CV syllables, English letters, digits and symbols.
- Explicit Devanagari, IAST, mixed-script and ASCII-only modes.
- Weighted and uniform-output generation profiles.
- 12–128 grapheme-cluster target length; default 24.
- Cryptographic rejection sampling with Web Crypto; no `Math.random()` fallback.
- NFC normalization, grapheme/code-point/UTF-8 measurement and NFKC stability checks.
- Canonical token parsing and retry on non-canonical tokenizations.
- Exact rational per-symbol probabilities and outward-rounded 192-bit logarithm intervals for supported single-grapheme profiles.
- Shannon entropy, min-entropy, security tiers, minimum-length calculations, classical guessing bounds, baseline comparisons and a qualified Grover planning heuristic.
- Optional minimum-tier enforcement for configurations with a certified exact entropy result.
- Explicit copy, reveal and clear controls; no automatic clipboard access or password persistence.
- No runtime dependencies, analytics, telemetry, API calls or backend.

## Run locally

The application uses JavaScript modules and a module Web Worker. Serve it over localhost rather than opening `index.html` directly with `file://`.

```bash
cd q-pass
python3 -m http.server 8000
```

Open `http://localhost:8000/` in a modern browser. Localhost is a secure context in supported browsers, so Web Crypto is available. Secure contexts are recommended; Web Crypto may exist in some other contexts, but support varies by browser.

## Test

Requires Node.js 22 or newer for the current tested environment.

```bash
npm test
npm run check
```

The project uses Node's built-in test runner. There are no npm dependencies.

## Generation modes

| Mode | Construction | Exact entropy status |
|---|---|---|
| Devanagari | Stable one-grapheme vowel/consonant forms plus ASCII groups | Available |
| IAST | CV syllable tokens plus ASCII groups | Unavailable pending full output-state probability model |
| Both | Explicit Devanagari + IAST + ASCII mixture | Unavailable pending full output-state probability model |
| ASCII-only | ASCII letters, digits and symbols | Available |

The default is Devanagari mode because it has a single-grapheme token model that can be analyzed exactly. Both Sanskrit scripts are supported as separate modes; mixed mode is explicit rather than silently enabled.

## Probability model

The default configured weights are Devanagari 25%, IAST 20%, English 25%, numbers 15%, symbols 15%. When a script mode excludes a group, the active group weights are normalized across the groups available in that mode. The interface displays effective group proportions. This is a selection model, not a promise that output composition at every position follows fixed quotas.

The **Uniform-output** profile assigns equal selection weight to each enabled serialized token. In Devanagari and ASCII modes, all enabled tokens are one grapheme, so this yields a uniform output distribution over fixed-length strings. In variable-length IAST/mixed modes, exact output entropy remains unavailable because canonical parsing and conditional completion alter the serialized-output distribution.

For supported modes, if each symbol has probability `p_i` and positions are independent:

- `H(X) = -L Σ p_i log₂(p_i)`
- `H∞(X) = -L log₂(max_i p_i)`
- `Pmax(output) = (max_i p_i)^L`
- `|S| = M^L`, where M is the number of enabled distinct one-grapheme symbols.

The rational probabilities are exact. Logarithms use outward-rounded fixed-point intervals at 192 fractional bits. Tier decisions use the lower endpoint of the min-entropy interval.

## Security tiers

- Baseline: 128-bit min-entropy.
- High: 192-bit min-entropy.
- Quantum-margin target: 256-bit min-entropy.

The Grover panel divides min-entropy by two as an idealized planning heuristic. This is not a proven bound for non-uniform distributions and does not estimate real cracking time. Oracle costs, hardware, error correction, circuit depth and parallel resources matter.

## Privacy and limitations

- Q-PASS does not transmit generated passwords, use analytics, call external APIs or persist passwords in browser storage.
- Clipboard use is explicit. Clipboard managers may retain copied values.
- JavaScript strings cannot be reliably zeroed; clearing the visible field does not guarantee memory erasure.
- Browser extensions, developer tools, a compromised browser/OS, or a compromised deployed JavaScript bundle can expose passwords.
- Some verifiers normalize, reject or truncate Unicode. Check UTF-8 byte length and verifier behavior. bcrypt implementations commonly have a 72-byte input limit.
- Q-PASS is not a password manager, authentication protocol, post-quantum TLS implementation, QKD system or quantum computer.
- The current grammar is a conservative Sanskrit-compatible construction inventory, not a complete Sanskrit grammar and not a lexical word generator.
- Conjunct-mode runtime support is probed by the Unicode module, but a complete contextual conjunct-generation mode is not enabled in this build.

See `docs/` for the detailed policies and outstanding work.

## GitHub Pages deployment

1. Push this repository to a public GitHub repository.
2. In repository **Settings → Pages**, select **GitHub Actions** as the build and deployment source.
3. Push to `main` or manually run the **Deploy Q-PASS to GitHub Pages** workflow.
4. Open the published project-site URL and verify the app loads, generation works, and the browser console has no module/worker/CSP errors.

All asset references are relative. The application is static and does not need a backend, database, paid API or paid hosting plan. The GitHub Actions workflows use official actions; review and pin them to immutable commit SHAs before a security-sensitive stable release.

GitHub Pages is a distribution platform, not a trusted execution enclave. The hosting provider may process visitor connection metadata (for example, IP address and request logs); Q-PASS does not control host-side logging. A compromised repository, action, workflow or deployment can deliver malicious JavaScript. Verify the release commit and checksums; run a locally inspected copy if required.

## Release integrity

For a release, create a source archive and checksum:

```bash
git archive --format=zip --output=q-pass-source.zip HEAD
sha256sum q-pass-source.zip > q-pass-source.zip.sha256
```

Verify with `sha256sum -c q-pass-source.zip.sha256`. A checksum distributed alongside an artifact does not independently authenticate that artifact; obtain the expected digest through a separately trusted channel. Sign release tags where practical.

## License

No license has been selected. `LICENSE` is intentionally a placeholder. Do not redistribute this repository under an assumed license until the owner makes that decision.
