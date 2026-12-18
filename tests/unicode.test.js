import test from "node:test";
import assert from "node:assert/strict";
import {
  CONJUNCT_FIXTURES,
  checkConjunctSupport,
  checkStableUnicodeRuntime,
  createIastRepresentation,
  isWellFormedUnicode,
  measureText,
  normalizeNfc,
  segmentGraphemes,
  validateDevanagari,
  validateTokenBoundaries,
  STABLE_DEVANAGARI,
} from "../js/unicode.js";

test("stable Devanagari fixtures are accepted", () => {
  for (const sample of ["अ", "आ", "क", "का", "कि", "कु", "ककि", "काकि"]) {
    assert.equal(validateDevanagari(sample).valid, true, sample);
  }
});

test("stable subset rejects conjuncts, virama, nukta and excluded marks", () => {
  for (const sample of ["क्ष", "क्", "्क", "क़", "कं", "कः", "कँ", "क‍ष", "क‌ष", "।", "१"]) {
    assert.equal(validateDevanagari(sample).valid, false, sample);
  }
});

test("stable validator accepts only complete supported graphemes", () => {
  assert.equal(validateDevanagari("ककि").measurement.graphemes.join("|"), "क|कि");
  assert.equal(validateDevanagari("काकि").measurement.graphemes.join("|"), "का|कि");
  assert.equal(validateDevanagari("कक़").valid, false);
});

test("NFC normalization occurs before authoritative measurement", () => {
  const decomposed = "a\u0304";
  assert.equal(normalizeNfc(decomposed), "ā");
  const measured = measureText(decomposed);
  assert.equal(measured.normalized, "ā");
  assert.deepEqual(measured.graphemes, ["ā"]);
  assert.equal(measured.graphemeCount, 1);
  assert.equal(measured.codePointCount, 1);
  assert.equal(measured.utf8Bytes, 2);
});

test("Devanagari dependent vowel sign is one grapheme, two code points, six UTF-8 bytes", () => {
  const measured = measureText("कि");
  assert.deepEqual(measured.graphemes, ["कि"]);
  assert.equal(measured.graphemeCount, 1);
  assert.equal(measured.codePointCount, 2);
  assert.equal(measured.utf8Bytes, 6);
});

test("IAST examples distinguish grapheme, code-point and byte lengths", () => {
  const longVowel = measureText("ā");
  assert.deepEqual([longVowel.graphemeCount, longVowel.codePointCount, longVowel.utf8Bytes], [1, 1, 2]);

  const aspiratedSyllable = measureText("khā");
  assert.deepEqual([aspiratedSyllable.graphemeCount, aspiratedSyllable.codePointCount, aspiratedSyllable.utf8Bytes], [3, 3, 4]);
});

test("malformed UTF-16 surrogate sequences are rejected", () => {
  assert.equal(isWellFormedUnicode("valid 😀"), true);
  assert.equal(isWellFormedUnicode("\uD800"), false);
  assert.equal(isWellFormedUnicode("\uDC00"), false);
  assert.throws(() => normalizeNfc("\uD800"), /unpaired UTF-16 surrogate/);
  assert.throws(() => segmentGraphemes("\uDC00"), /unpaired UTF-16 surrogate/);
});

test("empty input is rejected unless explicitly permitted", () => {
  assert.equal(validateDevanagari("").valid, false);
  assert.equal(validateDevanagari("", { allowEmpty: true }).valid, true);
});

test("conjunct mode is opt-in and admits only listed conjunct graphemes", () => {
  for (const { text } of CONJUNCT_FIXTURES) {
    assert.equal(validateDevanagari(text).valid, false);
    assert.equal(validateDevanagari(text, { conjunctMode: true }).valid, true);
  }
  assert.equal(validateDevanagari("क्", { conjunctMode: true }).valid, false);
  assert.equal(validateDevanagari("क्‍ष", { conjunctMode: true }).valid, false);
});

test("runtime probes report stable and conjunct fixture outcomes", () => {
  const stable = checkStableUnicodeRuntime();
  assert.equal(stable.supported, true);
  assert.equal(stable.fixtures.every((fixture) => fixture.passed), true);

  const conjunct = checkConjunctSupport();
  assert.equal(conjunct.fixtures.length, 4);
  assert.equal(conjunct.supported, conjunct.fixtures.every((fixture) => fixture.passed));
  assert.equal(conjunct.optionalJoiners.length, 2);
});

test("IAST representation keeps its three levels separate", () => {
  const representation = createIastRepresentation({
    graphemeClusters: ["k", "h", "ā"],
    phoneticUnits: ["kh", "ā"],
    syllableTokens: ["khā"],
  });
  assert.deepEqual(representation.graphemeClusters, ["k", "h", "ā"]);
  assert.deepEqual(representation.phoneticUnits, ["kh", "ā"]);
  assert.deepEqual(representation.syllableTokens, ["khā"]);
  assert.equal(Object.isFrozen(representation), true);
});

test("all returned measurements are immutable snapshots", () => {
  const result = measureText("ककि");
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.graphemes), true);
});


test("every stable inventory token is one valid grapheme cluster", () => {
  const tokens = [
    ...STABLE_DEVANAGARI.vowels,
    ...STABLE_DEVANAGARI.consonants,
    ...STABLE_DEVANAGARI.consonants.flatMap((consonant) =>
      STABLE_DEVANAGARI.dependentVowelSigns.map((sign) => consonant + sign),
    ),
  ];
  assert.equal(tokens.length, 442);
  for (const token of tokens) {
    const result = validateDevanagari(token);
    assert.equal(result.valid, true, token);
    assert.equal(result.measurement.graphemeCount, 1, token);
  }
});

test("token boundary validator rejects cross-token conjunct fusion", () => {
  const safe = validateTokenBoundaries(["क्ष", "क"]);
  assert.equal(safe.valid, true);
  assert.deepEqual(safe.actualGraphemes, ["क्ष", "क"]);

  const fused = validateTokenBoundaries(["क्", "ष"]);
  assert.equal(fused.valid, false);
  assert.deepEqual(fused.expectedGraphemes, ["क्", "ष"]);
  assert.deepEqual(fused.actualGraphemes, ["क्ष"]);
});

test("segmentation fails closed when Intl.Segmenter is unavailable", () => {
  const original = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    assert.throws(() => segmentGraphemes("क"), /Intl\.Segmenter is unavailable/);
    assert.equal(checkStableUnicodeRuntime().supported, false);
  } finally {
    Intl.Segmenter = original;
  }
});

test("UTF-8 measurement fails closed when TextEncoder is unavailable", () => {
  const original = globalThis.TextEncoder;
  try {
    globalThis.TextEncoder = undefined;
    assert.throws(() => measureText("क"), /TextEncoder is unavailable/);
  } finally {
    globalThis.TextEncoder = original;
  }
});
