import test from "node:test";
import assert from "node:assert/strict";
import {
  AMBIGUOUS_GRAPHEMES,
  CLASSIFICATIONS,
  CONFUSABLE_GROUPS,
  CONSTRUCTION_POLICY,
  DEVANAGARI_INVENTORY,
  ENGLISH_INVENTORY,
  IAST_GRAPHEME_CLUSTERS,
  IAST_INVENTORY,
  IAST_PHONETIC_UNITS,
  INVENTORY_SOURCES,
  NUMBER_INVENTORY,
  SYMBOL_INVENTORY,
  filterAmbiguousTokens,
  getDevanagariStableForms,
  getInventorySummary,
  isAmbiguousToken,
  validateInventoryData,
} from "../js/inventory.js";
import { segmentGraphemes, validateDevanagari } from "../js/unicode.js";

test("Devanagari inventory matches the approved master specification", () => {
  assert.equal(DEVANAGARI_INVENTORY.independentVowels.length, 13);
  assert.equal(DEVANAGARI_INVENTORY.consonants.length, 33);
  assert.equal(DEVANAGARI_INVENTORY.dependentVowelSigns.length, 12);
  assert.deepEqual(DEVANAGARI_INVENTORY.conjuncts, ["क्ष", "त्र", "ज्ञ", "श्र"]);
  assert.equal(getDevanagariStableForms().length, 442);
});

test("out-of-scope Devanagari characters remain excluded", () => {
  assert.ok(DEVANAGARI_INVENTORY.excludedByDefault.includes("ॡ"));
  assert.ok(DEVANAGARI_INVENTORY.excludedByDefault.includes("ळ"));
  assert.ok(DEVANAGARI_INVENTORY.excludedByDefault.includes("ं"));
  assert.ok(!DEVANAGARI_INVENTORY.independentVowels.includes("ॡ"));
  assert.ok(!DEVANAGARI_INVENTORY.consonants.includes("ळ"));
});

test("all stable Devanagari forms are unique NFC strings and pass Phase 1 validation", () => {
  const forms = getDevanagariStableForms();
  assert.equal(new Set(forms).size, forms.length);
  assert.ok(forms.every((form) => form.normalize("NFC") === form));
  assert.ok(forms.every((form) => validateDevanagari(form).valid));
});

test("only the four approved conjuncts are admitted by the Phase 1 opt-in validator", () => {
  for (const conjunct of DEVANAGARI_INVENTORY.conjuncts) {
    assert.equal(validateDevanagari(conjunct, { conjunctMode: true }).valid, true);
  }
  for (const outOfScope of ["क्र", "प्र", "ग्र"]) {
    assert.equal(validateDevanagari(outOfScope, { conjunctMode: true }).valid, false);
  }
});

test("IAST inventory matches the approved phonetic units", () => {
  assert.equal(IAST_INVENTORY.vowels.length, 13);
  assert.equal(IAST_INVENTORY.consonants.length, 33);
  assert.deepEqual(IAST_INVENTORY.optionalFinals, ["ṃ", "ḥ"]);
  assert.ok(IAST_INVENTORY.vowels.includes("ai"));
  assert.ok(IAST_INVENTORY.consonants.includes("kh"));
});

test("IAST grapheme clusters are distinct from phonetic units", () => {
  assert.ok(IAST_GRAPHEME_CLUSTERS.includes("a"));
  assert.ok(IAST_GRAPHEME_CLUSTERS.includes("ā"));
  assert.ok(!IAST_GRAPHEME_CLUSTERS.includes("kh"));
  assert.ok(IAST_PHONETIC_UNITS.includes("kh"));
  assert.deepEqual(segmentGraphemes("kh"), ["k", "h"]);
  assert.deepEqual(segmentGraphemes("ai"), ["a", "i"]);
  assert.ok(IAST_GRAPHEME_CLUSTERS.length < IAST_PHONETIC_UNITS.length + 10);
});

test("English, numeric and symbol inventories match the specification", () => {
  assert.equal(ENGLISH_INVENTORY.uppercase.length, 26);
  assert.equal(ENGLISH_INVENTORY.lowercase.length, 26);
  assert.equal(NUMBER_INVENTORY.length, 10);
  assert.deepEqual(SYMBOL_INVENTORY, ["!", "@", "#", "$", "%", "^", "&", "*", "?", "+", "-", "_", "=", "~"]);
});

test("every Category A inventory source has complete provenance", () => {
  assert.ok(INVENTORY_SOURCES.cambridgeSanskritAlphabet.url.includes("cambridge.org") || INVENTORY_SOURCES.cambridgeSanskritAlphabet.url.includes("doi.org"));
  assert.ok(INVENTORY_SOURCES.locRomanization.publisher.includes("Library of Congress"));
  assert.ok(INVENTORY_SOURCES.universityIastScheme.publisher.includes("University of Delhi"));
  assert.ok(Object.values(INVENTORY_SOURCES).every((source) => source.id && source.title && source.publisher && source.url && source.supports));
});

test("classification policy never labels generated combinations as attested words", () => {
  assert.equal(CLASSIFICATIONS.A.enabledByDefault, true);
  assert.match(CLASSIFICATIONS.A.description, /does not imply.*attested lexical word/i);
  assert.equal(CLASSIFICATIONS.B.enabledByDefault, true);
  assert.equal(CLASSIFICATIONS.C.enabledByDefault, false);
  assert.equal(CONSTRUCTION_POLICY.categoryC.excludedFromDefaultEntropy, true);
});

test("confusable groups are explicit and stable", () => {
  assert.equal(CONFUSABLE_GROUPS.length, 6);
  assert.ok(AMBIGUOUS_GRAPHEMES.includes("I"));
  assert.ok(AMBIGUOUS_GRAPHEMES.includes("l"));
  assert.ok(AMBIGUOUS_GRAPHEMES.includes("1"));
  assert.ok(AMBIGUOUS_GRAPHEMES.includes("|"));
  assert.equal(isAmbiguousToken("l"), true);
  assert.equal(isAmbiguousToken("kh"), false);
});

test("ambiguity filtering reports effective inventory counts", () => {
  const input = ["A", "I", "l", "k", "1", "ā"];
  const unchanged = filterAmbiguousTokens(input);
  assert.equal(unchanged.effectiveCount, 6);
  assert.deepEqual(unchanged.excluded, []);

  const filtered = filterAmbiguousTokens(input, { excludeAmbiguous: true });
  assert.deepEqual(filtered.excluded, ["I", "l", "1"]);
  assert.deepEqual(filtered.included, ["A", "k", "ā"]);
  assert.equal(filtered.originalCount, 6);
  assert.equal(filtered.effectiveCount, 3);
  assert.equal(filtered.removedCount, 3);
});

test("ambiguity filtering applies to phonetic tokens containing ambiguous graphemes", () => {
  const filtered = filterAmbiguousTokens(["l", "kh", "ai", "ś"], { excludeAmbiguous: true });
  assert.deepEqual(filtered.included, ["kh", "ai", "ś"]);
  assert.deepEqual(filtered.excluded, ["l"]);
});

test("invalid filter input is rejected", () => {
  assert.throws(() => filterAmbiguousTokens("abc"), /array/);
  assert.throws(() => filterAmbiguousTokens(["a", ""]), /non-empty/);
});

test("inventory self-validation passes and summary is internally consistent", () => {
  assert.deepEqual(validateInventoryData(), { valid: true, errors: [] });
  const summary = getInventorySummary();
  assert.equal(summary.devanagari.stableForms, 442);
  assert.equal(summary.iast.vowels, 13);
  assert.equal(summary.iast.consonants, 33);
  assert.equal(summary.english.uppercase + summary.english.lowercase, 52);
  assert.equal(summary.numbers, 10);
  assert.equal(summary.symbols, 14);
});

test('complete enabled inventory passes runtime grapheme and NFKC self-check', async () => {
  const { checkInventoryRuntime } = await import('../js/inventory.js');
  const result = checkInventoryRuntime();
  assert.equal(result.valid, true, result.errors.join('; '));
});
