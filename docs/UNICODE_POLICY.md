# Unicode Policy

Phase 1 baseline policy retained from the original implementation.

- NFC normalization precedes authoritative measurement.
- `Intl.Segmenter` with grapheme granularity is the sole grapheme segmentation mechanism. Missing API or failed startup fixture causes fail-closed behavior.
- `TextEncoder` is required for UTF-8 measurement.
- Track grapheme clusters, code points and UTF-8 bytes separately.
- Stable Devanagari mode contains independent vowels, bare consonants (inherent a), and consonant + dependent-vowel-sign graphemes. No virama, ZWJ, ZWNJ, nukta, danda or unapproved marks.
- The four approved conjunct fixtures are क्ष, त्र, ज्ञ and श्र. They are diagnostic/opt-in validation fixtures; contextual conjunct generation is not enabled in the integrated UI build.
- IAST grapheme clusters, phonetic units and syllable tokens are distinct abstractions. The generator uses CV syllable tokens in IAST mode.
- Generated outputs must be NFC and NFKC-stable.
- Token concatenation is resegmented as a whole; boundary fusion invalidates the attempt.

The tested environment for this build is Node.js 22.16.0, ICU 77.1, Unicode 16.0. Cross-version ICU/Unicode testing has not yet been completed. Runtime segmentation may differ for conjunct-mode sequences, which remain outside the enabled generator path.
