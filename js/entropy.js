import { Rational } from './rational.js';
import { calculateIndependentEntropy } from './combinatorics.js';
import { DEFAULT_WEIGHTS } from './generator.js';
import { DEVANAGARI_INVENTORY, ENGLISH_INVENTORY, NUMBER_INVENTORY, SYMBOL_INVENTORY, filterAmbiguousTokens } from './inventory.js';
import { SECURITY_TIERS } from './security-tiers.js';

export function calculateEntropy({ length = 24, script = 'devanagari', profile = 'weighted', weights = DEFAULT_WEIGHTS, excludeAmbiguous = false } = {}) {
  if (!Number.isInteger(length) || length < 12 || length > 128) return Object.freeze({ available: false, reason: 'Length must be an integer from 12 to 128 grapheme clusters' });
  for (const [name, value] of Object.entries(weights)) {
    if (!['devanagari','iast','english','numbers','symbols'].includes(name) || !Number.isSafeInteger(value) || value < 0 || value > 10000) return Object.freeze({ available: false, reason: `Invalid weight configuration: ${name}` });
  }
  if (!['devanagari','ascii'].includes(script)) return Object.freeze({ available: false, reason: 'Exact output min-entropy is not currently certified for IAST or mixed-script generation: variable-length syllable tokens and canonical rejection require a complete output-state probability model.' });
  const groups = [
    ...(script === 'devanagari' ? [{ id: 'devanagari', tokens: [...DEVANAGARI_INVENTORY.independentVowels, ...DEVANAGARI_INVENTORY.consonants, ...DEVANAGARI_INVENTORY.consonants.flatMap(c => DEVANAGARI_INVENTORY.dependentVowelSigns.map(s => c+s))] }] : []),
    { id: 'english', tokens: [...ENGLISH_INVENTORY.uppercase, ...ENGLISH_INVENTORY.lowercase] },
    { id: 'numbers', tokens: [...NUMBER_INVENTORY] },
    { id: 'symbols', tokens: [...SYMBOL_INVENTORY] },
  ].map(g => ({ ...g, tokens: filterAmbiguousTokens(g.tokens, { excludeAmbiguous }).included }));
  if (!['weighted','uniform-output'].includes(profile)) return Object.freeze({ available: false, reason: 'Unknown generation profile' });
  const baseWeightTotal = Object.values(weights).reduce((sum, value) => sum + value, 0);
  if (profile === 'weighted' && baseWeightTotal !== 10000) return Object.freeze({ available: false, reason: `Base weights must total 10000 basis points; received ${baseWeightTotal}` });
  const active = groups.filter(g => (profile === 'uniform-output' || Number(weights[g.id] ?? 0) > 0) && g.tokens.length > 0);
  const totalWeight = active.reduce((s,g) => s + BigInt(weights[g.id] ?? 0), 0n);
  if (active.length === 0 || (profile === 'weighted' && totalWeight === 0n)) return Object.freeze({ available: false, reason: 'No positive-weight generation group is enabled' });
  const totalTokens = active.reduce((s,g) => s + g.tokens.length, 0);
  const weightedTokens = [];
  for (const group of active) {
    const groupWeight = BigInt(weights[group.id] ?? 0);
    for (const token of group.tokens) weightedTokens.push({ token, probability: profile === 'uniform-output' ? new Rational(1n, BigInt(totalTokens)) : new Rational(groupWeight, totalWeight * BigInt(group.tokens.length)) });
  }
  const result = calculateIndependentEntropy({ weightedTokens, length });
  if (!result.available) return result;
  const lowerFixed = BigInt(result.minEntropyIntervalFixed.lower);
  const scaleFixed = BigInt(result.minEntropyIntervalFixed.scale);
  const tier = SECURITY_TIERS.filter(item => lowerFixed >= BigInt(item.bits) * scaleFixed).at(-1) ?? null;
  const probabilityParts = result.maxSingleOutputProbability.split('/').map(BigInt);
  const maxOutputProbability = new Rational(probabilityParts[0], probabilityParts[1]);
  const guessingBudgets = [1000000n, 1000000000n, 1000000000000n].map(k => {
    const bound = maxOutputProbability.mul(new Rational(k));
    const log10Bound = Math.log10(Number(k)) - result.minEntropyInterval.lower * Math.log10(2);
    const roundedUpperExponent = Math.ceil((log10Bound + 1e-9) * 100) / 100;
    return Object.freeze({ guesses: k.toString(), probabilityUpperBound: bound.compare(new Rational(1n)) >= 0 ? '1' : `10^${roundedUpperExponent.toFixed(2)}` });
  });
  const perPositionLowerNumerator = lowerFixed;
  const minimumLengths = Object.fromEntries(SECURITY_TIERS.map(item => {
    let found = null;
    for (let n = 12; n <= 128; n += 1) if (perPositionLowerNumerator * BigInt(n) >= BigInt(item.bits) * scaleFixed * BigInt(length)) { found = n; break; }
    return [item.id, found];
  }));
  return Object.freeze({ ...result, tier: tier?.label ?? 'No tier', guessingBudgets: Object.freeze(guessingBudgets), quantumProxyBits: result.minEntropyBits / 2, profile, effectiveWeights: Object.fromEntries(active.map(g => [g.id, profile === 'uniform-output' ? g.tokens.length / totalTokens * 100 : Number(weights[g.id] ?? 0) / Number(totalWeight) * 100])), minimumLengths });
}
