/**
 * Q-PASS Phase 2 — reviewed character and phonetic inventory.
 *
 * This module defines inventory data only. It does not generate syllables,
 * infer Sanskrit grammar, or claim that arbitrary combinations are words.
 */
import { segmentGraphemes, normalizeNfc, validateDevanagari } from "./unicode.js";

export const INVENTORY_VERSION = "1.0.0";

export const INVENTORY_SOURCES = Object.freeze({
  cambridgeSanskritAlphabet: Object.freeze({
    id: "SRC-CAMBRIDGE-SANSKRIT-ALPHABET",
    title: "Sanskrit and Allied Alphabets",
    publisher: "Cambridge University Press / Journal of the Royal Asiatic Society",
    url: "https://doi.org/10.1017/S0035869X00149275",
    supports: "A published Sanskrit alphabet chart pairing Devanagari letters with Roman transliteration.",
  }),
  locRomanization: Object.freeze({
    id: "SRC-LOC-SANSKRIT-ROMANIZATION-2011",
    title: "Sanskrit and Prakrit Romanization Table (2011)",
    publisher: "Library of Congress",
    url: "https://wwws.loc.gov/catdir/cpso/romanization/sanskrit-2011.pdf",
    supports: "Documented Devanagari-to-Roman mappings and the scope of additional signs.",
  }),
  universityIastScheme: Object.freeze({
    id: "SRC-DELHI-UNIVERSITY-IAST",
    title: "Scheme of Romanization of Devanagari Script (IAST)",
    publisher: "University of Delhi undergraduate Sanskrit syllabus",
    url: "https://old.mscw.ac.in/LOCF/LOCF-BA-Hons-SANSKRIT.pdf",
    supports: "An academic Devanagari-to-IAST chart, including vowels, consonants and selected conjuncts.",
  }),
});

export const CLASSIFICATIONS = Object.freeze({
  A: Object.freeze({
    code: "A",
    label: "Documented inventory item",
    description: "A script character or conventional transliteration unit supported by a cited alphabet or romanization reference. This does not imply that an arbitrary generated string is an attested lexical word.",
    enabledByDefault: true,
  }),
  B: Object.freeze({
    code: "B",
    label: "Sanskrit-compatible construction",
    description: "A generated phonotactic construction formed under explicit rules. It is not asserted to be a dictionary-attested word.",
    enabledByDefault: true,
  }),
  C: Object.freeze({
    code: "C",
    label: "Extended Sanskrit-inspired construction",
    description: "An experimental construction not guaranteed to follow classical Sanskrit phonology.",
    enabledByDefault: false,
  }),
});

export const DEVANAGARI_INVENTORY = Object.freeze({
  independentVowels: Object.freeze([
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
  conjuncts: Object.freeze(["क्ष", "त्र", "ज्ञ", "श्र"]),
  excludedByDefault: Object.freeze([
    "ॡ", "ळ", "ं", "ँ", "ः", "़", "्", "ऽ", "।", "॥", "०", "१", "२", "३", "४", "५", "६", "७", "८", "९",
  ]),
});

export const IAST_INVENTORY = Object.freeze({
  vowels: Object.freeze([
    "a", "ā", "i", "ī", "u", "ū", "ṛ", "ṝ", "ḷ", "e", "ai", "o", "au",
  ]),
  consonants: Object.freeze([
    "k", "kh", "g", "gh", "ṅ", "c", "ch", "j", "jh", "ñ",
    "ṭ", "ṭh", "ḍ", "ḍh", "ṇ", "t", "th", "d", "dh", "n",
    "p", "ph", "b", "bh", "m", "y", "r", "l", "v", "ś", "ṣ", "s", "h",
  ]),
  optionalFinals: Object.freeze(["ṃ", "ḥ"]),
  conjunctUnits: Object.freeze(["kṣ", "tr", "jñ", "śr"]),
});

/** Unique Unicode grapheme clusters occurring inside the IAST phonetic units. */
export const IAST_GRAPHEME_CLUSTERS = Object.freeze([
  ...new Set(
    [...IAST_INVENTORY.vowels, ...IAST_INVENTORY.consonants, ...IAST_INVENTORY.optionalFinals]
      .flatMap((unit) => segmentGraphemes(normalizeNfc(unit))),
  ),
]);

/** Multi-character phonetic units remain tokens; they are not grapheme clusters. */
export const IAST_PHONETIC_UNITS = Object.freeze([
  ...IAST_INVENTORY.vowels,
  ...IAST_INVENTORY.consonants,
  ...IAST_INVENTORY.optionalFinals,
]);

export const ENGLISH_INVENTORY = Object.freeze({
  uppercase: Object.freeze(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ")),
  lowercase: Object.freeze(Array.from("abcdefghijklmnopqrstuvwxyz")),
});

export const NUMBER_INVENTORY = Object.freeze(Array.from("0123456789"));
export const SYMBOL_INVENTORY = Object.freeze(Array.from("!@#$%^&*?+-_=~"));

/**
 * Deliberately conservative, user-reviewable ambiguity groups.
 * These are practical visual-confusability candidates, not a complete Unicode
 * confusables database or a claim that every font renders them identically.
 */
export const CONFUSABLE_GROUPS = Object.freeze([
  Object.freeze(["I", "l", "1", "|"]),
  Object.freeze(["O", "0"]),
  Object.freeze(["S", "5"]),
  Object.freeze(["B", "8"]),
  Object.freeze(["Z", "2"]),
  Object.freeze(["G", "6"]),
]);

export const AMBIGUOUS_GRAPHEMES = Object.freeze([
  ...new Set(CONFUSABLE_GROUPS.flat()),
]);

export const CONSTRUCTION_POLICY = Object.freeze({
  categoryA: Object.freeze({
    inventoryEntries: "Only explicitly documented script and transliteration units are Category A.",
    generatedWords: "No generated syllable sequence is automatically Category A.",
  }),
  categoryB: Object.freeze({
    enabledByDefault: true,
    generatedClaim: "Sanskrit-compatible construction; not necessarily an attested word.",
    grammarPhase: 3,
  }),
  categoryC: Object.freeze({
    enabledByDefault: false,
    excludedFromDefaultEntropy: true,
    grammarPhase: 3,
  }),
});

export function getDevanagariStableForms() {
  return Object.freeze([
    ...DEVANAGARI_INVENTORY.independentVowels,
    ...DEVANAGARI_INVENTORY.consonants,
    ...DEVANAGARI_INVENTORY.consonants.flatMap((consonant) =>
      DEVANAGARI_INVENTORY.dependentVowelSigns.map((sign) => consonant + sign),
    ),
  ]);
}

export function isAmbiguousToken(token) {
  if (typeof token !== "string" || token.length === 0) return false;
  const ambiguous = new Set(AMBIGUOUS_GRAPHEMES);
  return segmentGraphemes(normalizeNfc(token)).some((grapheme) => ambiguous.has(grapheme));
}

/**
 * Filter a list of serialized inventory tokens using the ambiguity policy.
 * Returned counts allow the caller to recompute effective alphabet size;
 * entropy must be recalculated by the later probability engine.
 */
export function filterAmbiguousTokens(tokens, { excludeAmbiguous = false } = {}) {
  if (!Array.isArray(tokens) || tokens.some((token) => typeof token !== "string" || token.length === 0)) {
    throw new TypeError("tokens must be an array of non-empty strings");
  }
  const normalized = tokens.map((token) => normalizeNfc(token));
  const excluded = excludeAmbiguous ? normalized.filter(isAmbiguousToken) : [];
  const excludedSet = new Set(excluded);
  const included = normalized.filter((token) => !excludedSet.has(token));
  return Object.freeze({
    included: Object.freeze(included),
    excluded: Object.freeze(excluded),
    originalCount: normalized.length,
    effectiveCount: included.length,
    removedCount: excluded.length,
  });
}

export function validateInventoryData() {
  const groups = {
    devanagariVowels: DEVANAGARI_INVENTORY.independentVowels,
    devanagariConsonants: DEVANAGARI_INVENTORY.consonants,
    devanagariSigns: DEVANAGARI_INVENTORY.dependentVowelSigns,
    devanagariConjuncts: DEVANAGARI_INVENTORY.conjuncts,
    iastVowels: IAST_INVENTORY.vowels,
    iastConsonants: IAST_INVENTORY.consonants,
    iastFinals: IAST_INVENTORY.optionalFinals,
    englishUppercase: ENGLISH_INVENTORY.uppercase,
    englishLowercase: ENGLISH_INVENTORY.lowercase,
    numbers: NUMBER_INVENTORY,
    symbols: SYMBOL_INVENTORY,
  };
  const errors = [];
  for (const [name, values] of Object.entries(groups)) {
    if (new Set(values).size !== values.length) errors.push(`${name} contains duplicates`);
    for (const value of values) {
      if (value !== normalizeNfc(value)) errors.push(`${name} contains a non-NFC value`);
      if (value.length === 0) errors.push(`${name} contains an empty value`);
    }
  }
  for (const [id, source] of Object.entries(INVENTORY_SOURCES)) {
    if (!source.id || !source.title || !source.publisher || !source.url || !source.supports) {
      errors.push(`Source ${id} has incomplete provenance metadata`);
    }
  }
  return Object.freeze({ valid: errors.length === 0, errors: Object.freeze(errors) });
}

export function getInventorySummary() {
  return Object.freeze({
    version: INVENTORY_VERSION,
    devanagari: Object.freeze({
      independentVowels: DEVANAGARI_INVENTORY.independentVowels.length,
      consonants: DEVANAGARI_INVENTORY.consonants.length,
      dependentVowelSigns: DEVANAGARI_INVENTORY.dependentVowelSigns.length,
      stableForms: getDevanagariStableForms().length,
      optInConjuncts: DEVANAGARI_INVENTORY.conjuncts.length,
    }),
    iast: Object.freeze({
      vowels: IAST_INVENTORY.vowels.length,
      consonants: IAST_INVENTORY.consonants.length,
      optionalFinals: IAST_INVENTORY.optionalFinals.length,
      graphemeClusters: IAST_GRAPHEME_CLUSTERS.length,
      phoneticUnits: IAST_PHONETIC_UNITS.length,
    }),
    english: Object.freeze({
      uppercase: ENGLISH_INVENTORY.uppercase.length,
      lowercase: ENGLISH_INVENTORY.lowercase.length,
    }),
    numbers: NUMBER_INVENTORY.length,
    symbols: SYMBOL_INVENTORY.length,
    confusableGroups: CONFUSABLE_GROUPS.length,
  });
}


/** Validate every enabled inventory token against the current runtime. */
let inventoryRuntimeCache;
export function checkInventoryRuntime() {
  if (inventoryRuntimeCache) return inventoryRuntimeCache;
  const errors = [];
  try {
    for (const token of getDevanagariStableForms()) {
      if (segmentGraphemes(token).length !== 1) errors.push(`Devanagari token is not one grapheme: ${token}`);
      if (validateDevanagari(token).valid !== true) errors.push(`Devanagari token failed stable-subset validation: ${token}`);
      if (token.normalize('NFKC') !== token.normalize('NFC')) errors.push(`Devanagari token is not NFKC-stable: ${token}`);
    }
    for (const consonant of IAST_INVENTORY.consonants) for (const vowel of IAST_INVENTORY.vowels) {
      const token = normalizeNfc(consonant + vowel);
      if (segmentGraphemes(token).length < 1) errors.push(`Empty IAST syllable token: ${token}`);
      if (token.normalize('NFKC') !== token.normalize('NFC')) errors.push(`IAST token is not NFKC-stable: ${token}`);
    }
    for (const token of [...ENGLISH_INVENTORY.uppercase, ...ENGLISH_INVENTORY.lowercase, ...NUMBER_INVENTORY, ...SYMBOL_INVENTORY]) {
      if (segmentGraphemes(token).length !== 1) errors.push(`ASCII token is not one grapheme: ${token}`);
      if (token.normalize('NFKC') !== token.normalize('NFC')) errors.push(`ASCII token is not NFKC-stable: ${token}`);
    }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
  }
  inventoryRuntimeCache = Object.freeze({ valid: errors.length === 0, errors: Object.freeze(errors) });
  return inventoryRuntimeCache;
}
