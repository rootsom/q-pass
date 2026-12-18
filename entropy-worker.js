import { calculateEntropy } from './js/entropy.js';
import { compareBaselines } from './js/baseline.js';
self.addEventListener('message', (event) => {
  try {
    const result = event.data.type === 'baseline' ? compareBaselines(event.data) : calculateEntropy(event.data);
    self.postMessage({ ok: true, result, kind: event.data.type ?? 'entropy', requestId: event.data.requestId });
  } catch (error) {
    self.postMessage({ ok: false, error: error instanceof Error ? error.message : String(error), kind: event.data.type ?? 'entropy', requestId: event.data.requestId });
  }
});
