export const SECURITY_TIERS = Object.freeze([
  Object.freeze({ id: 'baseline', label: 'Baseline', bits: 128 }),
  Object.freeze({ id: 'high', label: 'High', bits: 192 }),
  Object.freeze({ id: 'quantum-margin', label: 'Quantum-margin target', bits: 256 }),
]);
export function classifyEntropy(bits) {
  if (!Number.isFinite(bits) || bits < 128) return null;
  if (bits >= 256) return SECURITY_TIERS[2];
  if (bits >= 192) return SECURITY_TIERS[1];
  return SECURITY_TIERS[0];
}
export function minimumLengthForTier(entropyPerUnit, tierBits, min = 12, max = 128) {
  if (!(entropyPerUnit > 0)) return null;
  for (let n = min; n <= max; n += 1) if (n * entropyPerUnit >= tierBits) return n;
  return null;
}

export function checkMinimumTier(entropyResult, tierId) {
  if (tierId === 'none') return Object.freeze({ allowed: true, reason: null });
  const tier = SECURITY_TIERS.find(item => item.id === tierId);
  if (!tier) return Object.freeze({ allowed: false, reason: 'Unknown minimum security tier' });
  if (!entropyResult?.available || !entropyResult.minEntropyIntervalFixed) return Object.freeze({ allowed: false, reason: 'Exact entropy is unavailable for this configuration; the selected minimum tier cannot be enforced safely' });
  const lower = BigInt(entropyResult.minEntropyIntervalFixed.lower);
  const scale = BigInt(entropyResult.minEntropyIntervalFixed.scale);
  const allowed = lower >= BigInt(tier.bits) * scale;
  return Object.freeze({ allowed, reason: allowed ? null : `The configuration does not meet the ${tier.label} threshold of ${tier.bits} bits min-entropy` });
}
