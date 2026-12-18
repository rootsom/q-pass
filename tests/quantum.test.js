import test from 'node:test';import assert from 'node:assert/strict';import {quantumPlanning} from '../js/quantum.js';
test('Grover planning proxy halves the min-entropy input',()=>{assert.equal(quantumPlanning(192).idealizedGroverProxyBits,96)});
test('quantum report qualifies non-uniform heuristic and oracle costs',()=>{const r=quantumPlanning(128);assert.match(r.qualification,/not a proven bound/);assert.ok(r.oracleCosts.length>=4)});
