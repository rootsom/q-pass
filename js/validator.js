import { normalizeNfc, measureText, validateDevanagari, checkStableUnicodeRuntime } from './unicode.js';
const ASCII_ALLOWED = /^[A-Za-z0-9!@#$%^&*?+\-_=~]+$/u;
export function validateGeneratedOutput(value, { script = 'devanagari', targetLength, conjunctMode = false } = {}) {
  let normalized;
  try { normalized = normalizeNfc(value); } catch (error) { return { valid: false, reason: error.message }; }
  if (!checkStableUnicodeRuntime().supported) return { valid: false, reason: 'Required Unicode runtime checks failed' };
  if (script === 'devanagari') {
    const result = validateDevanagari(normalized, { conjunctMode });
    if (!result.valid) return { valid: false, reason: result.reason };
  } else if (script === 'ascii') {
    if (!ASCII_ALLOWED.test(normalized)) return { valid: false, reason: 'Unsupported ASCII character' };
  } else if (script === 'iast') {
    if (!/^[A-Za-zāīūṛṝḷṅñṭḍṇśṣṃḥ]+$/u.test(normalized)) return { valid: false, reason: 'Unsupported IAST character' };
  }
  const measurement = measureText(normalized);
  if (targetLength !== undefined && measurement.graphemeCount !== targetLength) return { valid: false, reason: `Expected ${targetLength} grapheme clusters, received ${measurement.graphemeCount}` };
  if (normalized.normalize('NFKC') !== normalized) return { valid: false, reason: 'Output is not NFKC-stable; verifier normalization could change it' };
  return { valid: true, normalized, measurement };
}
