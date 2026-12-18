/** Conservative Sanskrit-compatible syllable construction. Not a lexicon. */
import { DEVANAGARI_INVENTORY, IAST_INVENTORY } from './inventory.js';
import { normalizeNfc, segmentGraphemes } from './unicode.js';

const DEV_SIGNS = new Map([
  ['आ','ा'], ['इ','ि'], ['ई','ी'], ['उ','ु'], ['ऊ','ू'], ['ऋ','ृ'], ['ॠ','ॄ'], ['ऌ','ॢ'], ['ए','े'], ['ऐ','ै'], ['ओ','ो'], ['औ','ौ'],
]);
const DEV_VOWELS = DEVANAGARI_INVENTORY.independentVowels;
const DEV_CONSONANTS = DEVANAGARI_INVENTORY.consonants;
const IAST_VOWELS = IAST_INVENTORY.vowels;
const IAST_CONSONANTS = IAST_INVENTORY.consonants;

export function buildDevanagariSyllables({ includeIndependentVowels = true } = {}) {
  const tokens = [];
  if (includeIndependentVowels) tokens.push(...DEV_VOWELS);
  for (const c of DEV_CONSONANTS) {
    tokens.push(c); // inherent a
    for (const v of DEV_VOWELS) if (DEV_SIGNS.has(v)) tokens.push(c + DEV_SIGNS.get(v));
  }
  return Object.freeze([...new Set(tokens.map(normalizeNfc))]);
}

export function buildIastSyllables({ includeCvc = false } = {}) {
  const tokens = [];
  for (const c of IAST_CONSONANTS) for (const v of IAST_VOWELS) tokens.push(c + v);
  if (includeCvc) for (const c of IAST_CONSONANTS) for (const v of IAST_VOWELS) for (const f of ['ṃ','ḥ']) tokens.push(c + v + f);
  return Object.freeze([...new Set(tokens.map(normalizeNfc))]);
}

export function getSyllableInventory(script, options = {}) {
  if (script === 'devanagari') return buildDevanagariSyllables(options);
  if (script === 'iast') return buildIastSyllables(options);
  throw new RangeError(`Unsupported Sanskrit script: ${script}`);
}

export function getTokenGraphemeLength(token) { return segmentGraphemes(normalizeNfc(token)).length; }

export function validateSyllableToken(token, script) {
  if (typeof token !== 'string' || token.length === 0) return false;
  if (script === 'devanagari') return buildDevanagariSyllables().includes(normalizeNfc(token));
  if (script === 'iast') return buildIastSyllables({ includeCvc: true }).includes(normalizeNfc(token));
  return false;
}

export function describeGrammar() {
  return Object.freeze({
    category: 'B',
    claim: 'Sanskrit-compatible phonetic construction; not necessarily an attested lexical word.',
    structures: ['V', 'CV (bare consonant uses inherent a)'],
    note: 'This v1 grammar is deliberately conservative and is not a complete Sanskrit phonotactic model.',
  });
}
