export function quantumPlanning(entropyBits) {
  if (!Number.isFinite(entropyBits) || entropyBits < 0) throw new RangeError('Entropy must be a non-negative finite number');
  return Object.freeze({
    minEntropyBits: entropyBits,
    idealizedGroverProxyBits: entropyBits / 2,
    qualification: 'Planning heuristic only. H∞/2 is not a proven bound for a non-uniform distribution.',
    oracleCosts: ['Grover iterations are sequential oracle evaluations.', 'Verifier cost, memory-hard hashing, hardware, error correction and circuit depth are excluded.', 'Parallel quantum resources have additional costs.', 'No real-world cracking time is estimated.'],
  });
}
