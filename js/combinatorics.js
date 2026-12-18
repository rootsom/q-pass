/** Exact finite-alphabet calculations for single-grapheme independent draws. */
import { Rational } from './rational.js';
import { segmentGraphemes } from './unicode.js';
import { log2RationalInterval, fixedIntervalToNumbers } from './logarithm.js';

export function validateSingleGraphemeAlphabet(tokens) {
  if (!Array.isArray(tokens) || tokens.length === 0) return { valid: false, reason: 'Alphabet is empty' };
  const normalized = [...new Set(tokens)];
  for (const token of normalized) if (segmentGraphemes(token).length !== 1) return { valid: false, reason: `Token is not one grapheme: ${token}` };
  return { valid: true, tokens: normalized };
}

function formatFixedDecimal(value, scale, digits = 12, roundUp = false) {
  const factor = 10n ** BigInt(digits);
  let q = (value * factor) / scale;
  if (roundUp && (value * factor) % scale !== 0n) q += 1n;
  const whole = q / factor;
  const fraction = (q % factor).toString().padStart(digits, '0');
  return `${whole}.${fraction}`;
}

function multiplyIntervalByRational(interval, probability) {
  const p = Rational.from(probability);
  return {
    lower: (interval.lower * p.n) / p.d,
    upper: (interval.upper * p.n + p.d - 1n) / p.d,
    scale: interval.scale,
  };
}

/** Exact probabilities and outward-rounded 192-bit entropy intervals. */
export function calculateIndependentEntropy({ weightedTokens, length, precision = 192 }) {
  if (!Number.isInteger(length) || length < 1) throw new RangeError('length must be a positive integer');
  const tokens = weightedTokens.map((x) => ({ token: x.token, probability: Rational.from(x.probability) }));
  const validation = validateSingleGraphemeAlphabet(tokens.map((x) => x.token));
  if (!validation.valid) return Object.freeze({ available: false, reason: validation.reason });
  if (new Set(tokens.map(x => x.token)).size !== tokens.length) return Object.freeze({ available: false, reason: 'Duplicate serialized symbols must be merged before entropy calculation' });
  const total = tokens.reduce((s,x) => s.add(x.probability), new Rational(0n));
  if (total.compare(new Rational(1n)) !== 0) return Object.freeze({ available: false, reason: 'Symbol probabilities must sum exactly to one' });
  const max = tokens.reduce((a,x) => a.compare(x.probability) >= 0 ? a : x.probability, new Rational(0n));
  const maxSingle = log2RationalInterval(max.d, max.n, precision);
  const minInterval = { lower: maxSingle.lower * BigInt(length), upper: maxSingle.upper * BigInt(length), scale: maxSingle.scale };
  let shannon = { lower: 0n, upper: 0n, scale: maxSingle.scale };
  for (const item of tokens) {
    if (item.probability.n === 0n) continue;
    const p = item.probability;
    const term = log2RationalInterval(p.d, p.n, precision);
    const weighted = multiplyIntervalByRational(term, p);
    shannon.lower += weighted.lower;
    shannon.upper += weighted.upper;
  }
  shannon.lower *= BigInt(length); shannon.upper *= BigInt(length);
  const minNumbers = fixedIntervalToNumbers(minInterval);
  const shannonNumbers = fixedIntervalToNumbers(shannon);
  const maxOutputProbability = new Rational(max.n ** BigInt(length), max.d ** BigInt(length));
  const encoder = new TextEncoder();
  const expectedBytesPerPosition = tokens.reduce((sum, item) => sum.add(item.probability.mul(new Rational(BigInt(encoder.encode(item.token).byteLength)))), new Rational(0n));
  const expectedUtf8Bytes = expectedBytesPerPosition.mul(new Rational(BigInt(length)));
  return Object.freeze({
    available: true,
    length,
    distinctOutputCount: BigInt(tokens.length) ** BigInt(length),
    maxSingleOutputProbability: maxOutputProbability.toString(),
    expectedUtf8Bytes: expectedUtf8Bytes.toString(),
    expectedUtf8BytesNumber: expectedUtf8Bytes.toNumber(),
    minEntropyBits: (minNumbers.lower + minNumbers.upper) / 2,
    minEntropyInterval: minNumbers,
    minEntropyIntervalDecimal: Object.freeze({ lower: formatFixedDecimal(minInterval.lower, minInterval.scale), upper: formatFixedDecimal(minInterval.upper, minInterval.scale, 12, true) }),
    minEntropyIntervalFixed: Object.freeze({ lower: minInterval.lower.toString(), upper: minInterval.upper.toString(), scale: minInterval.scale.toString() }),
    shannonEntropyBits: (shannonNumbers.lower + shannonNumbers.upper) / 2,
    shannonEntropyInterval: shannonNumbers,
    shannonEntropyIntervalDecimal: Object.freeze({ lower: formatFixedDecimal(shannon.lower, shannon.scale), upper: formatFixedDecimal(shannon.upper, shannon.scale, 12, true) }),
    shannonEntropyIntervalFixed: Object.freeze({ lower: shannon.lower.toString(), upper: shannon.upper.toString(), scale: shannon.scale.toString() }),
    maxSymbolProbability: max.toString(),
    precisionBits: precision,
    model: 'Independent single-grapheme draws; exact rational probabilities; outward-rounded logarithm intervals',
  });
}

export function countUniformOutputs(alphabetSize, length) {
  const a = BigInt(alphabetSize), n = BigInt(length);
  if (a < 1n || n < 0n) throw new RangeError('Invalid alphabet size or length');
  return a ** n;
}
