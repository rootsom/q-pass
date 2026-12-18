import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBigIntBelow, chooseWeighted } from '../js/random.js';
function provider(values){let i=0;return {getRandomValues(array){array[0]=values[i++]??0;return array},calls:()=>i}}
test('bound one returns zero without randomness',()=>{const p=provider([]);assert.equal(randomBigIntBelow(1n,p),0n);assert.equal(p.calls(),0)});
test('bounded draw returns a value below bound',()=>{assert.equal(randomBigIntBelow(10n,provider([7])),7n)});
test('rejection sampling rejects out-of-range masked values',()=>{const p=provider([15,5]);assert.equal(randomBigIntBelow(10n,p),5n);assert.equal(p.calls(),2)});
test('zero or negative bounds are rejected',()=>{assert.throws(()=>randomBigIntBelow(0n),/positive/);assert.throws(()=>randomBigIntBelow(-1n),/positive/)});
test('missing crypto fails closed',()=>{assert.throws(()=>randomBigIntBelow(5n,null),/unavailable/)});
test('weighted selection uses cumulative integer weights',()=>{assert.equal(chooseWeighted([{value:'a',weight:2n},{value:'b',weight:3n}],provider([3])).value,'b')});
test('negative and all-zero weights are rejected',()=>{assert.throws(()=>chooseWeighted([{weight:-1n}],provider([0])),/negative/);assert.throws(()=>chooseWeighted([{weight:0n}],provider([0])),/positive/)});
