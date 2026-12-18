# Current Grammar and DFA Model

The integrated beta uses a conservative syllable-token inventory:

- Devanagari tokens: independent vowels, bare consonants with inherent `a`, and consonant + dependent-vowel-sign forms. Each is one grapheme cluster.
- IAST tokens: consonant + vowel (CV) transliteration units, which may contain multiple grapheme clusters.
- Generated sequences are described as Sanskrit-compatible phonetic constructions, not dictionary-attested words.

The current token-level DFA has one accepting state (`q0`) and a self-loop for every complete token in the active inventory. This proves only that each selected token belongs to the configured token inventory. It does **not** implement full classical Sanskrit phonotactics or cross-syllable constraints. The DFA is deliberately documented as a limited feasibility model rather than overstated as a Sanskrit grammar automaton.

Future grammar work must model V, CV, CVC, CCV and CCVC structures with explicit transitions, inventory provenance, and a deterministic state representation. Any richer DFA must be checked against a brute-force grammar oracle on reduced inventories before its completion counts can support exact entropy.
