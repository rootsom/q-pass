import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEntropy } from '../js/entropy.js';
test('Devanagari hybrid entropy is available with exact rational probabilities',()=>{const r=calculateEntropy({length:24});assert.equal(r.available,true);assert.ok(r.minEntropyBits>128);assert.ok(r.minEntropyInterval.lower<=r.minEntropyBits);assert.ok(r.minEntropyInterval.upper>=r.minEntropyBits);assert.equal(r.precisionBits,192)});
test('IAST entropy is honestly marked unavailable',()=>{const r=calculateEntropy({script:'iast'});assert.equal(r.available,false);assert.match(r.reason,/canonical rejection/)});
test('mixed-script entropy is honestly marked unavailable',()=>{const r=calculateEntropy({script:'both'});assert.equal(r.available,false)});
test('tier minimum lengths are calculated from min-entropy lower bound',()=>{const r=calculateEntropy({length:24});assert.equal(r.minimumLengths.baseline,23);assert.equal(r.minimumLengths.high,34);assert.equal(r.minimumLengths['quantum-margin'],45)});
test('all-zero active weights do not produce entropy',()=>{const r=calculateEntropy({weights:{devanagari:0,iast:0,english:0,numbers:0,symbols:0}});assert.equal(r.available,false)});

test('uniform-output entropy uses equal probability for every distinct symbol',()=>{const r=calculateEntropy({length:12,profile:'uniform-output'});assert.equal(r.available,true);assert.ok(r.minEntropyBits>100);assert.equal(r.maxSymbolProbability,'1/518')});

test('ASCII-compatible entropy is calculated for single-grapheme symbols',()=>{const r=calculateEntropy({length:24,script:'ascii'});assert.equal(r.available,true);assert.ok(r.minEntropyBits>100)});
test('weighted basis points must total 10000 for entropy certification',()=>{const r=calculateEntropy({weights:{devanagari:2500,iast:2000,english:2500,numbers:1500,symbols:1499}});assert.equal(r.available,false);assert.match(r.reason,/must total 10000/)});
