/** Cryptographically secure bounded integer sampling. */
export function randomBigIntBelow(bound, cryptoProvider) {
  const m = BigInt(bound);
  if (m <= 0n) throw new RangeError('Bound must be positive');
  if (m === 1n) return 0n;
  if (!cryptoProvider || typeof cryptoProvider.getRandomValues !== 'function') {
    throw new Error('Web Crypto getRandomValues is unavailable; refusing insecure randomness');
  }
  const bits = (m - 1n).toString(2).length;
  const words = Math.ceil(bits / 32);
  const mask = (1n << BigInt(bits)) - 1n;
  for (;;) {
    const buffer = new Uint32Array(words);
    cryptoProvider.getRandomValues(buffer);
    let candidate = 0n;
    for (const word of buffer) candidate = (candidate << 32n) | BigInt(word);
    candidate &= mask;
    if (candidate < m) return candidate;
  }
}
export function chooseWeighted(items, cryptoProvider) {
  if (!Array.isArray(items) || items.length === 0) throw new RangeError('Cannot choose from an empty list');
  const weights = items.map((item) => BigInt(item.weight));
  if (weights.some((w) => w < 0n)) throw new RangeError('Weights cannot be negative');
  const total = weights.reduce((a, b) => a + b, 0n);
  if (total <= 0n) throw new RangeError('At least one weight must be positive');
  let draw = randomBigIntBelow(total, cryptoProvider);
  for (let i = 0; i < items.length; i += 1) {
    if (draw < weights[i]) return items[i];
    draw -= weights[i];
  }
  throw new Error('Weighted selection invariant failed');
}
