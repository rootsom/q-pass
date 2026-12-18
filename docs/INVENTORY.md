# Inventory and Construction Policy

The inventory module retains the Phase 2 source metadata and classification rules. Category A describes documented script/transliteration inventory units only; it does not mean generated combinations are attested Sanskrit words. Category B describes Sanskrit-compatible constructions under explicit rules. Category C remains disabled and is not included in the default generation path.

## Current generator construction

- Devanagari: 13 independent vowels, 33 consonants with inherent a, and 12 dependent vowel signs applied to each consonant (442 distinct one-grapheme forms).
- IAST: consonant + vowel CV tokens generated from the listed IAST consonant and vowel inventory.
- English: uppercase and lowercase Latin letters.
- Numbers: ASCII digits.
- Symbols: `! @ # $ % ^ & * ? + - _ = ~`.

The Devanagari forms are conservative grapheme-level syllabic units. The IAST generator currently uses CV syllable tokens only. Neither mode claims to generate lexically attested Sanskrit words. Full classical phonotactic coverage, CVC/CCV/CCVC DFA modeling and extended constructions remain outstanding.

## Confusables

The ambiguity groups in `inventory.js` are a deliberately limited practical list, not a complete Unicode confusables database. The optional filter removes any token containing one of the listed graphemes and reports the resulting model through the changed alphabet and entropy calculation.
