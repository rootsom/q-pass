import { calculateEntropy } from './entropy.js';
import { calculateIndependentEntropy } from './combinatorics.js';
import { Rational } from './rational.js';
import { ENGLISH_INVENTORY, NUMBER_INVENTORY } from './inventory.js';

function shortestLengthAtTarget(result, targetLowerFixed, min = 12, max = 128) {
  if (!result.available) return null;
  const lower = BigInt(result.minEntropyIntervalFixed.lower);
  const baseLength = BigInt(result.length);
  for (let n = min; n <= max; n += 1) if (lower * BigInt(n) >= targetLowerFixed * baseLength) return n;
  return null;
}

function uniformBaseline(tokens, length) {
  const probability = new Rational(1n, BigInt(tokens.length));
  return calculateIndependentEntropy({ weightedTokens: tokens.map(token => ({ token, probability })), length });
}

export function compareBaselines({ length = 24, weights, excludeAmbiguous = false } = {}) {
  const asciiAlphanumeric = [...ENGLISH_INVENTORY.uppercase, ...ENGLISH_INVENTORY.lowercase, ...NUMBER_INVENTORY];
  // Standard printable ASCII includes U+0020 SPACE. This is a reference model,
  // not an enabled Q-PASS output alphabet (Q-PASS itself excludes whitespace).
  const asciiPrintable = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
  const cases = [
    { id: 'devanagari-weighted', label: 'Devanagari hybrid · weighted', result: calculateEntropy({ length, script: 'devanagari', profile: 'weighted', weights, excludeAmbiguous }) },
    { id: 'devanagari-uniform', label: 'Devanagari hybrid · uniform-output', result: calculateEntropy({ length, script: 'devanagari', profile: 'uniform-output', weights, excludeAmbiguous }) },
    { id: 'ascii-qpass-weighted', label: 'Q-PASS ASCII alphabet · weighted', result: calculateEntropy({ length, script: 'ascii', profile: 'weighted', weights, excludeAmbiguous }) },
    { id: 'ascii-qpass-uniform', label: 'Q-PASS ASCII alphabet · uniform-output', result: calculateEntropy({ length, script: 'ascii', profile: 'uniform-output', weights, excludeAmbiguous }) },
    { id: 'ascii-alphanumeric', label: 'ASCII alphanumeric · uniform', result: uniformBaseline(asciiAlphanumeric, length) },
    { id: 'ascii-printable', label: 'ASCII printable (includes space) · uniform', result: uniformBaseline(asciiPrintable, length) },
  ];
  const reference = cases[0].result;
  const target = reference.available ? reference.minEntropyBits : null;
  const targetLowerFixed = reference.available ? BigInt(reference.minEntropyIntervalFixed.lower) : null;
  return Object.freeze({
    length,
    equalGraphemeLength: Object.freeze(cases.map(({ id, label, result }) => Object.freeze({ id, label, available: result.available, minEntropyBits: result.available ? result.minEntropyBits : null, shannonEntropyBits: result.available ? result.shannonEntropyBits : null, expectedUtf8Bytes: result.available ? result.expectedUtf8BytesNumber : null }))),
    equalMinEntropy: Object.freeze({ targetBits: target, results: Object.freeze(cases.map(({ id, label, result }) => Object.freeze({ id, label, minimumLength: target === null ? null : shortestLengthAtTarget(result, targetLowerFixed) }))) }),
    note: 'Equal-length comparison uses grapheme clusters. Equal-min-entropy comparison uses the Devanagari weighted profile at the selected length as the reference target. ASCII printable includes U+0020 SPACE as a conventional reference alphabet; Q-PASS output itself excludes whitespace. UTF-8 values are expected byte counts under each independent-symbol model.',
  });
}
