/** Deterministic longest-token parser for diagnostic canonicalization. */
import { normalizeNfc } from './unicode.js';
export function parseCanonical(input, tokens) {
  const text = normalizeNfc(input);
  const ordered = [...new Set(tokens.map(normalizeNfc))].sort((a,b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0));
  const parsed = []; let offset = 0;
  while (offset < text.length) {
    const match = ordered.find((token) => text.startsWith(token, offset));
    if (!match) return Object.freeze({ valid: false, tokens: Object.freeze(parsed), offset, reason: 'No canonical token matches the remaining output' });
    parsed.push(match); offset += match.length;
  }
  return Object.freeze({ valid: true, tokens: Object.freeze(parsed), offset, reason: null });
}
export function hasUniqueTokenization(input, tokens, intendedTokens) {
  const parsed = parseCanonical(input, tokens);
  return parsed.valid && parsed.tokens.length === intendedTokens.length && parsed.tokens.every((t,i) => t === intendedTokens[i]);
}
