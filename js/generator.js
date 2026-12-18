import { DEVANAGARI_INVENTORY, IAST_INVENTORY, ENGLISH_INVENTORY, NUMBER_INVENTORY, SYMBOL_INVENTORY, filterAmbiguousTokens, checkInventoryRuntime } from './inventory.js';
import { getSyllableInventory } from './grammar.js';
import { segmentGraphemes, normalizeNfc, validateTokenBoundaries, checkStableUnicodeRuntime } from './unicode.js';
import { randomBigIntBelow } from './random.js';
import { parseCanonical } from './canonical-parser.js';

export const DEFAULT_WEIGHTS = Object.freeze({ devanagari: 2500, iast: 2000, english: 2500, numbers: 1500, symbols: 1500 });
const MIN_LENGTH = 12, MAX_LENGTH = 128;

function groupTokens(script, options) {
  const groups = [];
  if (script === 'devanagari' || script === 'both') groups.push({ id: 'devanagari', tokens: getSyllableInventory('devanagari'), unit: 'syllable' });
  if (script === 'iast' || script === 'both') groups.push({ id: 'iast', tokens: getSyllableInventory('iast'), unit: 'syllable' });
  groups.push({ id: 'english', tokens: [...ENGLISH_INVENTORY.uppercase, ...ENGLISH_INVENTORY.lowercase], unit: 'character' });
  groups.push({ id: 'numbers', tokens: NUMBER_INVENTORY, unit: 'character' });
  groups.push({ id: 'symbols', tokens: SYMBOL_INVENTORY, unit: 'character' });
  const selectedGroups = script === 'ascii' ? groups.filter(group => ['english','numbers','symbols'].includes(group.id)) : groups;
  return selectedGroups.map((group) => {
    const filtered = filterAmbiguousTokens(group.tokens, { excludeAmbiguous: options.excludeAmbiguous });
    return { ...group, tokens: [...filtered.included] };
  }).filter((group) => group.tokens.length > 0);
}

function buildCandidates(script, weights, options) {
  const allowedWeightKeys = new Set(['devanagari', 'iast', 'english', 'numbers', 'symbols']);
  for (const [name, value] of Object.entries(weights)) {
    if (!allowedWeightKeys.has(name)) throw new RangeError(`Unknown weight group: ${name}`);
    if (!Number.isSafeInteger(value) || value < 0 || value > 10000) throw new RangeError(`Weight ${name} must be an integer from 0 to 10000`);
  }
  const groups = groupTokens(script, options);
  const profile = options.profile ?? 'weighted';
  if (!['weighted', 'uniform-output'].includes(profile)) throw new RangeError('Profile must be weighted or uniform-output');
  const allWeightTotal = Object.values(weights).reduce((sum, value) => sum + value, 0);
  if (profile === 'weighted' && allWeightTotal !== 10000) throw new RangeError(`Base weights must total 10000 basis points; received ${allWeightTotal}`);
  const configuredTotal = groups.reduce((sum, group) => sum + Number(weights[group.id] ?? 0), 0);
  const active = profile === 'uniform-output'
    ? groups.map((group) => ({ ...group, weight: 1n }))
    : groups.map((group) => ({ ...group, weight: BigInt(weights[group.id] ?? 0) })).filter((group) => group.weight > 0n);
  if (active.length === 0) throw new RangeError('All enabled generation groups have zero weight');
  if (profile === 'weighted' && (!Number.isSafeInteger(configuredTotal) || configuredTotal <= 0)) throw new RangeError('Enabled generation groups must have a positive total weight');
  const product = active.reduce((p, group) => p * BigInt(group.tokens.length), 1n);
  const candidates = [];
  for (const group of active) {
    const withinScale = product / BigInt(group.tokens.length);
    for (const token of group.tokens) {
      const normalized = normalizeNfc(token);
      candidates.push({ token: normalized, group: group.id, weight: profile === 'uniform-output' ? 1n : group.weight * withinScale, graphemes: segmentGraphemes(normalized).length });
    }
  }
  // A token may occur in multiple sources. Merge identical serialized choices
  // and retain provenance; this prevents duplicate choices from being counted twice.
  const merged = new Map();
  for (const candidate of candidates) {
    const existing = merged.get(candidate.token);
    if (existing) { if (profile !== 'uniform-output') existing.weight += candidate.weight; existing.groups.push(candidate.group); }
    else merged.set(candidate.token, { ...candidate, groups: [candidate.group] });
  }
  const activeTotal = active.reduce((sum, group) => sum + (profile === 'uniform-output' ? group.tokens.length : Number(group.weight)), 0);
  const effectiveWeights = Object.fromEntries(active.map(g => [g.id, profile === 'uniform-output' ? g.tokens.length / activeTotal * 100 : Number(g.weight) / activeTotal * 100]));
  return { groups: active, candidates: [...merged.values()], configuredTotal: activeTotal, effectiveWeights, profile };
}

function completionCounts(candidates, maxLength) {
  const counts = Array(maxLength + 1).fill(0n);
  counts[0] = 1n;
  for (let r = 1; r <= maxLength; r += 1) {
    for (const candidate of candidates) if (candidate.graphemes <= r) counts[r] += counts[r - candidate.graphemes];
  }
  return counts;
}

function choose(candidates, remaining, counts, cryptoProvider) {
  const possible = candidates.filter((c) => c.graphemes <= remaining && counts[remaining - c.graphemes] > 0n);
  const weighted = possible.map((c) => ({ ...c, selectionWeight: c.weight * counts[remaining - c.graphemes] }));
  const total = weighted.reduce((s, c) => s + c.selectionWeight, 0n);
  if (total <= 0n) throw new Error(`No valid completion for ${remaining} grapheme clusters`);
  let draw = randomBigIntBelow(total, cryptoProvider);
  for (const item of weighted) {
    if (draw < item.selectionWeight) return item;
    draw -= item.selectionWeight;
  }
  throw new Error('Selection invariant failed');
}

export function generatePassword({ length = 24, script = 'both', profile = 'weighted', weights = DEFAULT_WEIGHTS, excludeAmbiguous = false, cryptoProvider, maxAttempts = 256 } = {}) {
  if (!Number.isInteger(length) || length < MIN_LENGTH || length > MAX_LENGTH) throw new RangeError(`Length must be between ${MIN_LENGTH} and ${MAX_LENGTH} grapheme clusters`);
  if (!['devanagari', 'iast', 'both', 'ascii'].includes(script)) throw new RangeError('Script must be devanagari, iast, both, or ascii');
  if (profile === 'uniform-output' && !['devanagari','ascii'].includes(script)) throw new RangeError('Uniform-output is currently supported only for single-grapheme Devanagari and ASCII modes');
  const runtime = checkStableUnicodeRuntime();
  if (!runtime.supported) throw new Error('Required Unicode runtime self-check failed; generation is disabled');
  const inventoryRuntime = checkInventoryRuntime();
  if (!inventoryRuntime.valid) throw new Error(`Inventory runtime self-check failed: ${inventoryRuntime.errors.join('; ')}`);
  if (!cryptoProvider || typeof cryptoProvider.getRandomValues !== 'function') throw new Error('Web Crypto is unavailable; refusing insecure generation');
  const model = buildCandidates(script, weights, { excludeAmbiguous, profile });
  const counts = completionCounts(model.candidates, length);
  if (counts[length] === 0n) throw new Error('No valid construction reaches the requested grapheme length');
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const chosen = []; let remaining = length;
    while (remaining > 0) {
      const candidate = choose(model.candidates, remaining, counts, cryptoProvider);
      chosen.push(candidate); remaining -= candidate.graphemes;
    }
    const serialized = normalizeNfc(chosen.map((item) => item.token).join(''));
    const boundary = validateTokenBoundaries(chosen.map((item) => item.token));
    if (!boundary.valid || boundary.serialized !== serialized) continue;
    const allTokens = model.candidates.map((c) => c.token);
    const canonical = parseCanonical(serialized, allTokens);
    if (!canonical.valid || canonical.tokens.length !== chosen.length || canonical.tokens.some((t, i) => t !== chosen[i].token)) continue;
    const graphemeCount = segmentGraphemes(serialized).length;
    if (graphemeCount !== length || serialized.normalize('NFKC') !== serialized) continue;
    return Object.freeze({
      password: serialized,
      tokens: Object.freeze(chosen.map((x) => x.token)),
      groups: Object.freeze(chosen.map((x) => x.groups[0])),
      length: graphemeCount,
      attempts: attempt + 1,
      script,
      profile,
      effectiveWeights: Object.freeze(model.effectiveWeights),
      configuredWeights: Object.freeze({ ...weights }),
      entropyModel: ['devanagari','ascii'].includes(script) ? 'single-grapheme independent model' : 'unavailable: variable-length IAST tokens and canonical rejection require a full output-state probability model',
    });
  }
  throw new Error('Could not produce a canonically parsed output within the retry limit; try another configuration');
}

export function getGenerationInventorySummary({ script = 'both', ...options } = {}) {
  return Object.freeze(Object.fromEntries(groupTokens(script, options).map(group => [group.id, group.tokens.length])));
}
