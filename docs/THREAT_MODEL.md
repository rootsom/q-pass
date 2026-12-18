# Q-PASS Threat Model

## Assumptions

The attacker knows the algorithm, inventory, grammar, weights, script mode and UI. Security must come from the random source and output distribution, not obscurity.

| Threat | Q-PASS mitigation | Residual risk |
|---|---|---|
| Weak or biased distribution | Exact bounded selection; entropy analysis for supported modes | IAST/mixed output entropy is not yet certified |
| Biased RNG | Web Crypto plus rejection sampling; fail closed | Browser/OS crypto implementation can be compromised |
| Browser compromise | No backend or password transmission | Malicious browser code can read the password |
| Malicious extension | No extension integration | Extensions may inspect page/clipboard |
| Clipboard leakage | Copy only after explicit user action | Clipboard managers may retain values |
| Memory inspection | Clear visible field; no persistence | JS strings and garbage-collected memory cannot be reliably zeroed |
| Compromised Pages deployment | Release commit/checksum guidance | A compromised source/workflow can deliver malicious JavaScript; hosting provider may process visitor IP/request metadata |
| Password database compromise | No server-side password storage in Q-PASS | External services must use salted memory-hard password hashing |
| Credential interception | Q-PASS makes no network request during generation | External login transmission is outside Q-PASS control |
| Reuse and phishing | No direct mitigation | Use unique passwords and passkeys where appropriate |
| Verifier encoding/truncation | UTF-8 byte measurement and warning | External verifier behavior must be checked |

## Harvest now, decrypt later

Recorded authentication traffic could become readable later if its key establishment is quantum-vulnerable. Q-PASS does not secure authentication transport. System owners should evaluate hybrid post-quantum TLS key establishment (for example, ML-KEM with X25519 where supported), memory-hard password verification (Argon2id or scrypt with unique salts), and passkeys or appropriately analyzed PAKE protocols. PAKE is not automatically post-quantum. These protections belong to the external service, not this generator.

## Security boundary

Q-PASS is a client-side generator. It is not a password vault, authentication protocol, TLS implementation, key exchange, QKD system or post-quantum cryptographic library.
