import { generatePassword } from './generator.js';
import { initCyberCards } from './card.js';
import { measureText, checkStableUnicodeRuntime } from './unicode.js';
import { quantumPlanning } from './quantum.js';
import { checkMinimumTier } from './security-tiers.js';
import { checkInventoryRuntime } from './inventory.js';

const $ = (id) => document.getElementById(id);
const form = $('settings');
const output = $('password');
const cyberCards = initCyberCards(() => output.value);
const status = $('status');
const entropyStatus = $('entropy-status');
let worker = null;
try { if (typeof Worker === 'function') worker = new Worker(new URL('../entropy-worker.js', import.meta.url), { type: 'module' }); } catch { worker = null; }
let entropyRequestId = 0;
let baselineRequestId = 0;
let latestEntropy = null;
let latestEntropyConfigKey = null;

function setStatus(message, kind = 'info') {
  status.textContent = message;
  status.dataset.kind = kind;
}
function currentConfig() {
  const weights = {
    devanagari: Number($('weight-devanagari').value),
    iast: Number($('weight-iast').value),
    english: Number($('weight-english').value),
    numbers: Number($('weight-numbers').value),
    symbols: Number($('weight-symbols').value),
  };
  return {
    length: Number($('length').value),
    script: $('script').value,
    profile: $('profile').value,
    weights,
    excludeAmbiguous: $('exclude-ambiguous').checked,
  };
}
function showMeasurement(value) {
  const m = measureText(value);
  $('grapheme-count').textContent = String(m.graphemeCount);
  $('codepoint-count').textContent = String(m.codePointCount);
  $('byte-count').textContent = String(m.utf8Bytes);
}
function updateProfileControls() {
  const uniformOption = $('profile').querySelector('option[value="uniform-output"]');
  const uniformSupported = ['devanagari','ascii'].includes($('script').value);
  uniformOption.disabled = !uniformSupported;
  if (!uniformSupported && $('profile').value === 'uniform-output') $('profile').value = 'weighted';
  const disabled = $('profile').value === 'uniform-output';
  for (const id of ['weight-devanagari','weight-iast','weight-english','weight-numbers','weight-symbols']) $(id).disabled = disabled;
}
function updateBaselines() {
  if (!worker) { $('baseline-results').textContent = 'Baseline comparison unavailable: Web Worker is unsupported.'; return; }
  const config = currentConfig();
  baselineRequestId += 1;
  worker.postMessage({ type: 'baseline', requestId: baselineRequestId, length: config.length, weights: config.weights, excludeAmbiguous: config.excludeAmbiguous });
}
function updateEntropy() {
  const config = currentConfig();
  latestEntropy = null;
  latestEntropyConfigKey = JSON.stringify(config);
  entropyStatus.textContent = 'Calculating…';
  if (!worker) {
    entropyStatus.textContent = 'Exact entropy unavailable: Web Worker is unsupported in this browser.';
    $('baseline-results').textContent = 'Baseline comparison unavailable: Web Worker is unsupported.';
    return;
  }
  entropyRequestId += 1;
  worker.postMessage({ requestId: entropyRequestId, length: config.length, script: config.script, profile: config.profile, weights: config.weights, excludeAmbiguous: config.excludeAmbiguous });
  updateBaselines();
}
worker?.addEventListener('error', () => {
  latestEntropy = null; latestEntropyConfigKey = null;
  entropyStatus.textContent = 'Entropy worker failed. Password generation remains available; analysis is unavailable.';
  $('baseline-results').textContent = 'Baseline comparison unavailable because the analysis worker failed.';
});
worker?.addEventListener('message', (event) => {
  if (event.data.kind === 'baseline') {
    if (event.data.requestId !== baselineRequestId) return;
    if (!event.data.ok) { $('baseline-results').textContent = `Baseline unavailable: ${event.data.error}`; return; }
    const r = event.data.result;
    const same = r.equalGraphemeLength.map(x => `${x.label}: H∞ ${x.minEntropyBits?.toFixed(2) ?? 'unavailable'} bits; H ${x.shannonEntropyBits?.toFixed(2) ?? 'unavailable'} bits; expected UTF-8 ${x.expectedUtf8Bytes?.toFixed(1) ?? 'n/a'} bytes`).join('\n');
    const equal = r.equalMinEntropy.results.map(x => `${x.label}: ${x.minimumLength ?? 'unreachable'} graphemes`).join('\n');
    $('baseline-results').textContent = `Equal grapheme length (${r.length}):\n${same}\n\nEqual min-entropy (target ${r.equalMinEntropy.targetBits?.toFixed(2) ?? 'unavailable'} bits):\n${equal}`;
    return;
  }
  if (event.data.requestId !== entropyRequestId) return;
  if (!event.data.ok) {
    entropyStatus.textContent = `Entropy unavailable: ${event.data.error}`;
    return;
  }
  const result = event.data.result;
  latestEntropy = result;
  latestEntropyConfigKey = JSON.stringify(currentConfig());
  if (!result.available) {
    entropyStatus.textContent = result.reason;
    $('tier').textContent = 'Not certified';
    $('min-entropy').textContent = 'Unavailable';
    $('shannon').textContent = 'Unavailable';
    $('quantum-proxy').textContent = 'Unavailable';
    $('minimum-lengths').textContent = 'Unavailable';
    $('guessing-bounds').textContent = 'Unavailable';
    $('max-output-probability').textContent = 'Unavailable';
    $('distribution-type').textContent = 'Unavailable';
    $('quantum-qualification').textContent = 'Unavailable';
    $('quantum-costs').textContent = 'Unavailable';
    return;
  }
  const q = quantumPlanning(result.minEntropyInterval.lower);
  $('min-entropy').textContent = `${result.minEntropyBits.toFixed(2)} bits`;
  $('shannon').textContent = `${result.shannonEntropyBits.toFixed(2)} bits`;
  $('tier').textContent = result.tier;
  $('quantum-proxy').textContent = `${q.idealizedGroverProxyBits.toFixed(2)} bits (heuristic)`;
  $('quantum-qualification').textContent = q.qualification;
  $('quantum-costs').textContent = q.oracleCosts.join(' ');
  $('max-output-probability').textContent = result.maxSingleOutputProbability;
  $('distribution-type').textContent = result.model;
  $('minimum-lengths').textContent = Object.entries(result.minimumLengths).map(([tier, n]) => `${tier}: ${n ?? 'unreachable'}`).join(' · ');
  $('guessing-bounds').textContent = result.guessingBudgets.map(x => `${x.guesses} guesses ≤ ${x.probabilityUpperBound}`).join(' · ');
  entropyStatus.textContent = `${result.distinctOutputCount.toString()} possible outputs. Min-entropy interval: ${result.minEntropyIntervalDecimal.lower}–${result.minEntropyIntervalDecimal.upper} bits; Shannon interval: ${result.shannonEntropyIntervalDecimal.lower}–${result.shannonEntropyIntervalDecimal.upper} bits.`;
});

$('length').addEventListener('input', () => { $('length-value').textContent = $('length').value; updateEntropy(); });
$('script').addEventListener('change', () => { updateProfileControls(); updateEntropy(); });
$('profile').addEventListener('change', () => { updateProfileControls(); updateEntropy(); });
$('exclude-ambiguous').addEventListener('change', updateEntropy);
for (const id of ['weight-devanagari','weight-iast','weight-english','weight-numbers','weight-symbols']) $(id).addEventListener('change', updateEntropy);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const config = currentConfig();
    const selectedTier = $('enforce-tier').value;
    if (selectedTier !== 'none') {
      if (!latestEntropy || latestEntropyConfigKey !== JSON.stringify(config)) throw new Error('Entropy analysis is still running. Wait for the analysis result before enforcing a tier.');
      const tierCheck = checkMinimumTier(latestEntropy, selectedTier);
      if (!tierCheck.allowed) throw new Error(tierCheck.reason);
    }
    const result = generatePassword({ ...config, cryptoProvider: globalThis.crypto });
    output.value = result.password;
    cyberCards.refresh();
    output.type = 'password';
    $('reveal').setAttribute('aria-pressed', 'false');
    $('reveal').textContent = 'Reveal';
    showMeasurement(result.password);
    $('attempts').textContent = String(result.attempts);
    $('effective-weights').textContent = `Configured: ${Object.entries(result.configuredWeights).map(([k,v]) => `${k} ${v}`).join(' · ')}. Effective: ${Object.entries(result.effectiveWeights).map(([k,v]) => `${k} ${v.toFixed(1)}%`).join(' · ')}`;
    $('generation-model').textContent = result.entropyModel;
    setStatus('Password generated locally. It has not been copied or transmitted.', 'success');
    updateEntropy();
  } catch (error) {
    output.value = '';
    setStatus(error instanceof Error ? error.message : String(error), 'error');
  }
});

$('reveal').addEventListener('click', () => {
  const reveal = output.type === 'password';
  output.type = reveal ? 'text' : 'password';
  $('reveal').textContent = reveal ? 'Hide' : 'Reveal';
  $('reveal').setAttribute('aria-pressed', String(reveal));
});
$('copy').addEventListener('click', async () => {
  if (!output.value) { setStatus('Generate a password before copying.', 'error'); return; }
  if (!navigator.clipboard?.writeText) { setStatus('Clipboard API unavailable. Select and copy manually after revealing the password.', 'error'); return; }
  try { await navigator.clipboard.writeText(output.value); setStatus('Copied after your explicit request. Clipboard history may retain it.', 'success'); }
  catch { setStatus('Clipboard write failed. You can reveal and copy manually.', 'error'); }
});
$('clear').addEventListener('click', () => {
  output.value = '';
  cyberCards.refresh();
  cyberCards.refresh();
  output.type = 'password'; $('reveal').textContent = 'Reveal'; $('reveal').setAttribute('aria-pressed','false');
  $('grapheme-count').textContent = '—'; $('codepoint-count').textContent = '—'; $('byte-count').textContent = '—';
  $('attempts').textContent = '—'; $('effective-weights').textContent = '—'; $('generation-model').textContent = '—';
  setStatus('Visible output cleared. This does not guarantee memory erasure.');
});

const runtime = checkStableUnicodeRuntime();
const inventoryRuntime = checkInventoryRuntime();
if (!runtime.supported || !inventoryRuntime.valid || typeof globalThis.crypto?.getRandomValues !== 'function') {
  $('generate').disabled = true;
  setStatus(!runtime.supported ? 'Unicode runtime self-check failed. Generation is disabled.' : !inventoryRuntime.valid ? `Inventory runtime self-check failed: ${inventoryRuntime.errors.join('; ')}` : 'Web Crypto is unavailable. Generation is disabled.', 'error');
} else {
  setStatus('Ready. Generation uses Web Crypto and runs locally in this browser.');
}
$('length-value').textContent = $('length').value;
updateProfileControls();
updateEntropy();
