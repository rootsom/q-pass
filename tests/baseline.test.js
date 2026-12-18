import test from 'node:test';import assert from 'node:assert/strict';import {compareBaselines} from '../js/baseline.js';
test('baseline comparison includes equal-length and equal-min-entropy views',()=>{const r=compareBaselines({length:24});assert.equal(r.equalGraphemeLength.length,6);assert.equal(r.equalMinEntropy.results.length,6);assert.ok(r.equalMinEntropy.targetBits>128)});
test('baseline comparison reports shortest lengths within supported range',()=>{const r=compareBaselines({length:24});assert.equal(r.equalMinEntropy.results[0].minimumLength,24);assert.ok(r.equalMinEntropy.results[1].minimumLength>=12)});

test('ASCII baseline models include alphanumeric and printable reference alphabets',()=>{const r=compareBaselines({length:24});assert.ok(r.equalGraphemeLength.some(x=>x.id==='ascii-alphanumeric'));assert.ok(r.equalGraphemeLength.some(x=>x.id==='ascii-printable'));assert.match(r.note,/includes U\+0020 SPACE/)});
