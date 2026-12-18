/**
 * Token-level DFA for the current v1 syllable-token grammar. Each admitted
 * token is a complete syllabic unit; q0 loops on every inventory token.
 * This intentionally does not model full Sanskrit inter-syllable phonotactics.
 */
export function createSyllableTokenDfa(tokens) {
  if (!Array.isArray(tokens) || tokens.length === 0 || tokens.some(t => typeof t !== 'string' || !t)) throw new TypeError('A non-empty token inventory is required');
  const alphabet = new Set(tokens);
  return Object.freeze({
    startState: 'q0',
    acceptingStates: Object.freeze(['q0']),
    transition(state, token) { return state === 'q0' && alphabet.has(token) ? 'q0' : null; },
    accepts(sequence) {
      if (!Array.isArray(sequence)) return false;
      let state = 'q0';
      for (const token of sequence) { state = this.transition(state, token); if (state === null) return false; }
      return this.acceptingStates.includes(state);
    },
    alphabetSize: alphabet.size,
    model: 'One-state token DFA; complete syllable tokens are terminals; no cross-syllable phonotactic constraints are encoded.',
  });
}
