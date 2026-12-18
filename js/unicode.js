/**
 * Q-PASS Phase 1 — Unicode foundation.
 * No browser DOM, storage, network, or random-number APIs are used here.
 */

export const STABLE_DEVANAGARI = Object.freeze({
  vowels: Object.freeze([
    "अ", "आ", "इ", "ई", "उ", "ऊ", "ऋ", "ॠ", "ऌ", "ए", "ऐ", "ओ", "औ",
  ]),
  consonants: Object.freeze([
    "क", "ख", "ग", "घ", "ङ", "च", "छ", "ज", "झ", "ञ",
    "ट", "ठ", "ड", "ढ", "ण", "त", "थ", "द", "ध", "न",
    "प", "फ", "ब", "भ", "म", "य", "र", "ल", "व", "श", "ष", "स", "ह",
  ]),
  dependentVowelSigns: Object.freeze([
    "ा", "ि", "ी", "ु", "ू", "ृ", "ॄ", "ॢ", "े", "ै", "ो", "ौ",
  ]),
});

export const CONJUNCT_FIXTURES = Object.freeze([
  Object.freeze({ text: "क्ष", expectedGraphemes: 1 }),
  Object.freeze({ text: "त्र", expectedGraphemes: 1 }),
  Object.freeze({ text: "ज्ञ", expectedGraphemes: 1 }),
  Object.freeze({ text: "श्र", expectedGraphemes: 1 }),
]);

const OPTIONAL_JOINER_FIXTURES = Object.freeze([
  Object.freeze({ text: "क्‍ष", label: "ZWJ conjunct sequence" }),
  Object.freeze({ text: "क्‌ष", label: "ZWNJ conjunct sequence" }),
]);

const VIRAMA = "\u094D";
const ZWJ = "\u200D";
const ZWNJ = "\u200C";
const NUKTA = "\u093C";

function assertString(value, name = "value") {
  if (typeof value !== "string") {
    throw new TypeError(`${name} must be a string`);
  }
}

/** Reject unpaired UTF-16 surrogates before normalization or encoding. */
export function isWellFormedUnicode(input) {
  assertString(input, "input");
  for (let i = 0; i < input.length; i += 1) {
    const unit = input.charCodeAt(i);
    if (unit >= 0xD800 && unit <= 0xDBFF) {
      const next = input.charCodeAt(i + 1);
      if (!(next >= 0xDC00 && next <= 0xDFFF)) return false;
      i += 1;
    } else if (unit >= 0xDC00 && unit <= 0xDFFF) {
      return false;
    }
  }
  return true;
}

export function normalizeNfc(input) {
  assertString(input, "input");
  if (!isWellFormedUnicode(input)) {
    throw new TypeError("Input contains an unpaired UTF-16 surrogate");
  }
  if (typeof input.normalize !== "function") {
    throw new Error("Unicode normalization is unavailable in this runtime");
  }
  return input.normalize("NFC");
}

function createSegmenter(locale = "und") {
  if (typeof Intl === "undefined" || typeof Intl.Segmenter !== "function") {
    throw new Error("Intl.Segmenter is unavailable; Q-PASS cannot safely measure grapheme clusters");
  }
  return new Intl.Segmenter(locale, { granularity: "grapheme" });
}

export function segmentGraphemes(input, locale = "und") {
  assertString(input, "input");
  if (!isWellFormedUnicode(input)) {
    throw new TypeError("Input contains an unpaired UTF-16 surrogate");
  }
  const segmenter = createSegmenter(locale);
  return Array.from(segmenter.segment(input), (part) => part.segment);
}

export function measureText(input) {
  const normalized = normalizeNfc(input);
  if (typeof TextEncoder !== "function") {
    throw new Error("TextEncoder is unavailable; Q-PASS cannot measure UTF-8 length");
  }
  const graphemes = segmentGraphemes(normalized);
  const codePoints = Array.from(normalized);
  const utf8Bytes = new TextEncoder().encode(normalized).byteLength;
  return Object.freeze({
    normalized,
    graphemes: Object.freeze(graphemes),
    graphemeCount: graphemes.length,
    codePointCount: codePoints.length,
    utf8Bytes,
  });
}

/**
 * Verify that concatenating tokens does not change their grapheme boundaries.
 * Each token is normalized independently, then the complete serialized output
 * is normalized and segmented again. Any cross-token fusion is rejected.
 */
export function validateTokenBoundaries(tokens) {
  if (!Array.isArray(tokens) || tokens.length === 0 || tokens.some((token) => typeof token !== "string" || token.length === 0)) {
    return Object.freeze({ valid: false, reason: "tokens must be a non-empty array of non-empty strings", serialized: null, expectedGraphemes: Object.freeze([]), actualGraphemes: Object.freeze([]) });
  }
  let normalizedTokens;
  try {
    normalizedTokens = tokens.map((token) => normalizeNfc(token));
  } catch (error) {
    return Object.freeze({ valid: false, reason: error.message, serialized: null, expectedGraphemes: Object.freeze([]), actualGraphemes: Object.freeze([]) });
  }
  const expectedGraphemes = normalizedTokens.flatMap((token) => segmentGraphemes(token));
  const serialized = normalizeNfc(normalizedTokens.join(""));
  const actualGraphemes = segmentGraphemes(serialized);
  const valid = expectedGraphemes.length === actualGraphemes.length && expectedGraphemes.every((part, index) => part === actualGraphemes[index]);
  return Object.freeze({
    valid,
    reason: valid ? null : "Token concatenation changes grapheme boundaries",
    serialized,
    expectedGraphemes: Object.freeze(expectedGraphemes),
    actualGraphemes: Object.freeze(actualGraphemes),
  });
}

const stableTokenSet = new Set([
  ...STABLE_DEVANAGARI.vowels,
  ...STABLE_DEVANAGARI.consonants,
  ...STABLE_DEVANAGARI.consonants.flatMap((consonant) =>
    STABLE_DEVANAGARI.dependentVowelSigns.map((sign) => consonant + sign),
  ),
]);

// These are the only conjunct graphemes admitted by the Phase 1 opt-in fixture policy.
const conjunctTokenSet = new Set(["क्ष", "त्र", "ज्ञ", "श्र"]);

function hasForbiddenDevanagariCodePoint(input) {
  return input.includes(ZWJ) || input.includes(ZWNJ) || input.includes(NUKTA);
}

/**
 * Validate a complete Devanagari string against the Phase 1 stable subset.
 * This is an inventory/boundary validator, not the Sanskrit grammar engine.
 */
export function validateDevanagari(input, { conjunctMode = false, allowEmpty = false } = {}) {
  let normalized;
  try {
    normalized = normalizeNfc(input);
  } catch (error) {
    return Object.freeze({ valid: false, reason: error.message, normalized: null, measurement: null });
  }

  if (!allowEmpty && normalized.length === 0) {
    return Object.freeze({ valid: false, reason: "Empty input is not a valid password string", normalized, measurement: measureText(normalized) });
  }
  if (hasForbiddenDevanagariCodePoint(normalized)) {
    return Object.freeze({ valid: false, reason: "ZWJ, ZWNJ, and nukta are not permitted", normalized, measurement: measureText(normalized) });
  }
  if (normalized.includes(VIRAMA)) {
    if (!conjunctMode) {
      return Object.freeze({ valid: false, reason: "Virama is excluded from the stable Devanagari subset", normalized, measurement: measureText(normalized) });
    }
  }

  let measurement;
  try {
    measurement = measureText(normalized);
  } catch (error) {
    return Object.freeze({ valid: false, reason: error.message, normalized, measurement: null });
  }

  const allowed = conjunctMode ? new Set([...stableTokenSet, ...conjunctTokenSet]) : stableTokenSet;
  const invalidGrapheme = measurement.graphemes.find((grapheme) => !allowed.has(grapheme));
  if (invalidGrapheme !== undefined) {
    return Object.freeze({
      valid: false,
      reason: `Unsupported Devanagari grapheme: ${JSON.stringify(invalidGrapheme)}`,
      normalized,
      measurement,
    });
  }

  return Object.freeze({ valid: true, reason: null, normalized, measurement });
}

/**
 * Run required stable-subset fixtures. Failure means generation must fail closed.
 */
export function checkStableUnicodeRuntime() {
  const fixtures = ["अ", "आ", "क", "का", "कि", "कु", "ककि", "काकि"];
  const results = fixtures.map((text) => {
    const result = validateDevanagari(text);
    return Object.freeze({ text, passed: result.valid, reason: result.reason });
  });
  const segmenterAvailable = typeof Intl !== "undefined" && typeof Intl.Segmenter === "function";
  const textEncoderAvailable = typeof TextEncoder === "function";
  return Object.freeze({
    supported: segmenterAvailable && textEncoderAvailable && results.every((item) => item.passed),
    segmenterAvailable,
    textEncoderAvailable,
    fixtures: Object.freeze(results),
  });
}

/**
 * Runtime capability probe for opt-in conjunct mode. ZWJ/ZWNJ observations are
 * diagnostic only; these format characters remain rejected by validateDevanagari.
 */
export function checkConjunctSupport() {
  let segmenter;
  try {
    segmenter = createSegmenter();
  } catch (error) {
    return Object.freeze({ supported: false, reason: error.message, fixtures: Object.freeze([]), optionalJoiners: Object.freeze([]) });
  }

  const fixtures = CONJUNCT_FIXTURES.map(({ text, expectedGraphemes }) => {
    const actual = Array.from(segmenter.segment(text)).length;
    return Object.freeze({ text, expectedGraphemes, actualGraphemes: actual, passed: actual === expectedGraphemes });
  });
  const optionalJoiners = OPTIONAL_JOINER_FIXTURES.map(({ text, label }) =>
    Object.freeze({ text, label, graphemes: Array.from(segmenter.segment(text), (part) => part.segment) }),
  );
  const supported = fixtures.every((fixture) => fixture.passed);
  return Object.freeze({
    supported,
    reason: supported ? null : "One or more conjunct segmentation fixtures failed",
    fixtures: Object.freeze(fixtures),
    optionalJoiners: Object.freeze(optionalJoiners),
  });
}

function normalizeStringArray(values, name) {
  if (!Array.isArray(values) || values.some((value) => typeof value !== "string")) {
    throw new TypeError(`${name} must be an array of strings`);
  }
  return Object.freeze(values.map((value) => normalizeNfc(value)));
}

/**
 * Preserve the three IAST abstraction levels without conflating them.
 * Phase 1 validates representation and normalization; Phase 3 supplies grammar.
 */
export function createIastRepresentation({ graphemeClusters, phoneticUnits, syllableTokens }) {
  return Object.freeze({
    graphemeClusters: normalizeStringArray(graphemeClusters, "graphemeClusters"),
    phoneticUnits: normalizeStringArray(phoneticUnits, "phoneticUnits"),
    syllableTokens: normalizeStringArray(syllableTokens, "syllableTokens"),
  });
}
