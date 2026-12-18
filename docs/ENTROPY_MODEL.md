# Q-PASS Entropy Model

## Supported exact model

Exact output entropy is currently implemented only for Devanagari and ASCII-only modes. Both use distinct one-grapheme serialized symbols and independent position selection. IAST and mixed-script modes are generated, but entropy is returned as unavailable.

For active groups `g`, configured group weight `W_g`, and `M_g` distinct tokens in that group, the weighted per-token probability is:

`p(t) = W_g / (Σ_j W_j · M_g)`

The selection implementation scales these rational weights to common integer weights and uses rejection-sampled Web Crypto bounded integers. In the supported modes every token has one grapheme, so the completion factor is the same for every candidate at a given remaining length and cancels. Positions are independent with the same symbol distribution.

For length `L`:

- Distinct output count: `M^L`, where `M` is the number of enabled distinct symbols.
- Maximum output probability: `(max_t p(t))^L`.
- Min-entropy: `H∞ = -L log₂(max_t p(t))`.
- Shannon entropy: `H = -L Σ_t p(t) log₂ p(t)`.

Uniform-output assigns `p(t)=1/M` for every enabled serialized symbol.

## Numerical method

Probabilities are represented as reduced BigInt rationals. Logarithms use the atanh identity:

`ln(x) = 2(z + z³/3 + z⁵/5 + …)`, `z=(x−1)/(x+1)`.

The input is range-reduced so `x ∈ [1,2)`, hence `0 ≤ z < 1/3`. Fixed-point lower and upper bounds use outward rounding. The omitted tail is bounded by:

`2 z^m / (m (1-z²))`

for the first omitted odd exponent `m`. The log₂ ratio is bounded by interval division using a separately bounded ln(2). The default precision is 192 fractional bits. The displayed decimal interval is rounded outward to 12 decimal places. Tier decisions use the lower fixed-point endpoint.

This implementation is tested against known logarithm values and exact small-space distributions. It is not a formal machine-checked proof; independent audit of the interval arithmetic is recommended before security-critical adoption.

## Why IAST and mixed modes are unavailable

IAST Sanskrit units are multi-grapheme syllable tokens. They share the Latin alphabet with English characters, so multiple token sequences can serialize to the same string. The current generator applies a deterministic longest-token canonical parser and rejects non-canonical derivations. That rejection changes the probability distribution over accepted serialized outputs. A per-token entropy calculation would therefore be incorrect.

A complete solution needs a finite-state output automaton (or equivalent bounded parser state) that counts distinct serialized strings and aggregates the probability of all derivations leading to each string. Until that is implemented and checked against a brute-force oracle on reduced inventories, Q-PASS must display exact entropy as unavailable for these modes.

## Tier policy

- Baseline: min-entropy ≥128 bits.
- High: ≥192 bits.
- Quantum-margin target: ≥256 bits.

The lower endpoint of the min-entropy interval is used for tier qualification. A tier is not awarded based on Shannon entropy.

## Classical guessing bound

For `k` guesses, `P(success) ≤ min(1, k · 2^(−H∞))`. This is a bound based on the maximum output probability, not an attack prediction.

## Quantum qualification

For a uniform `H`-bit space, idealized Grover query complexity is `O(2^(H/2))`. For non-uniform distributions, `H∞/2` is shown only as a planning heuristic, not as a proven bound. Sequential oracle calls, verifier cost, memory-hard hashing, hardware, error correction, circuit depth and parallel resources are not modeled. No real cracking time is estimated.
