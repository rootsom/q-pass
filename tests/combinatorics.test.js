import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateIndependentEntropy, countUniformOutputs, validateSingleGraphemeAlphabet } from '../js/combinatorics.js';
import { Rational } from '../js/rational.js';
import { log2RationalInterval, fixedIntervalToNumbers } from '../js/logarithm.js';
test('single grapheme alphabet validation rejects multi-cluster tokens',()=>{assert.equal(validateSingleGraphemeAlphabet(['a','क']).valid,true);assert.equal(validateSingleGraphemeAlphabet(['kh']).valid,false)});
test('uniform binary output has one bit min-entropy per position',()=>{const r=calculateIndependentEntropy({weightedTokens:[{token:'0',probability:new Rational(1n,2n)},{token:'1',probability:new Rational(1n,2n)}],length:12});assert.equal(r.minEntropyBits,12);assert.equal(r.shannonEntropyBits,12);assert.equal(r.distinctOutputCount,4096n)});
test('non-uniform output min-entropy uses maximum symbol probability',()=>{const r=calculateIndependentEntropy({weightedTokens:[{token:'a',probability:new Rational(3n,4n)},{token:'b',probability:new Rational(1n,4n)}],length:2});assert.ok(Math.abs(r.minEntropyBits-0.8300749985576875)<1e-12)});
test('probabilities must sum exactly to one',()=>{assert.equal(calculateIndependentEntropy({weightedTokens:[{token:'a',probability:new Rational(1n,3n)}],length:2}).available,false)});
test('uniform output count uses BigInt',()=>{assert.equal(countUniformOutputs(10,3),1000n);assert.equal(countUniformOutputs(2,100),2n**100n)});
test('log2 intervals enclose known values',()=>{for(const [n,d] of [[2n,1n],[3n,2n],[10n,1n],[1n,2n]]){const v=fixedIntervalToNumbers(log2RationalInterval(n,d));const actual=Math.log2(Number(n)/Number(d));assert.ok(v.lower<=actual+1e-14);assert.ok(v.upper>=actual-1e-14)}});
test('entropy intervals are outward-rounded and carry 192-bit fixed endpoints',()=>{const r=calculateIndependentEntropy({weightedTokens:[{token:'a',probability:new Rational(1n,2n)},{token:'b',probability:new Rational(1n,2n)}],length:5});assert.equal(r.precisionBits,192);assert.equal(r.minEntropyIntervalDecimal.lower,'5.000000000000');assert.equal(r.minEntropyIntervalDecimal.upper,'5.000000000000');assert.ok(BigInt(r.minEntropyIntervalFixed.lower)<=BigInt(r.minEntropyIntervalFixed.upper))});

test('expected UTF-8 byte length is probability-weighted',()=>{const r=calculateIndependentEntropy({weightedTokens:[{token:'a',probability:new Rational(1n,2n)},{token:'क',probability:new Rational(1n,2n)}],length:2});assert.equal(r.expectedUtf8BytesNumber,4)});
