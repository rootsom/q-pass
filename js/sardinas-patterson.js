/** Sardinas–Patterson unique-decodability test for a finite token code. */
function suffixIfPrefix(prefix, value) {
  return value.startsWith(prefix) && value.length > prefix.length ? value.slice(prefix.length) : null;
}
export function sardinasPatterson(tokens, maxRounds = 10000) {
  if (!Array.isArray(tokens) || tokens.length === 0 || tokens.some(x => typeof x !== 'string' || !x)) throw new TypeError('tokens must be non-empty strings');
  const code = [...new Set(tokens)];
  let current = new Set();
  for (const a of code) for (const b of code) if (a !== b) {
    const suffix = suffixIfPrefix(a, b);
    if (suffix !== null) current.add(suffix);
  }
  const seen = new Set();
  const rounds = [];
  for (let round = 1; round <= maxRounds; round += 1) {
    if (current.has('')) return Object.freeze({ uniquelyDecodable: false, rounds: Object.freeze(rounds), reason: 'Empty residual reached' });
    const signature = [...current].sort().join('\u0000');
    if (seen.has(signature)) return Object.freeze({ uniquelyDecodable: true, rounds: Object.freeze(rounds), reason: 'Residual set repeated without reaching empty' });
    seen.add(signature);
    rounds.push(Object.freeze([...current].sort()));
    const next = new Set();
    for (const residual of current) for (const token of code) {
      const a = suffixIfPrefix(residual, token);
      const b = suffixIfPrefix(token, residual);
      if (a !== null) next.add(a);
      else if (residual === token) next.add('');
      if (b !== null) next.add(b);
      else if (token === residual) next.add('');
    }
    if (next.size === 0) return Object.freeze({ uniquelyDecodable: true, rounds: Object.freeze(rounds), reason: 'Residual set became empty' });
    current = next;
  }
  return Object.freeze({ uniquelyDecodable: null, rounds: Object.freeze(rounds), reason: 'Analysis round limit reached' });
}
