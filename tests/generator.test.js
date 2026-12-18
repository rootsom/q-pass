import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePassword, DEFAULT_WEIGHTS } from '../js/generator.js';
import { measureText } from '../js/unicode.js';
const zeroCrypto={getRandomValues(a){a.fill(0);return a}};
test('Devanagari mode generates requested grapheme length',()=>{const r=generatePassword({length:24,script:'devanagari',cryptoProvider:zeroCrypto});assert.equal(measureText(r.password).graphemeCount,24);assert.equal(r.script,'devanagari')});
test('IAST mode generates canonical syllabic output',()=>{const r=generatePassword({length:12,script:'iast',cryptoProvider:zeroCrypto});assert.equal(measureText(r.password).graphemeCount,12);assert.ok(r.tokens.length>0)});
test('both mode is explicit and may include both scripts',()=>{const r=generatePassword({length:12,script:'both',cryptoProvider:zeroCrypto});assert.equal(measureText(r.password).graphemeCount,12)});
test('length outside approved range is rejected',()=>{assert.throws(()=>generatePassword({length:11,cryptoProvider:zeroCrypto}),/between 12 and 128/)});
test('unsupported script is rejected',()=>{assert.throws(()=>generatePassword({script:'mixed',cryptoProvider:zeroCrypto}),/Script must be/)});
test('invalid weights are rejected, not silently normalized',()=>{assert.throws(()=>generatePassword({weights:{...DEFAULT_WEIGHTS,english:-2},cryptoProvider:zeroCrypto}),/integer from 0 to 10000/)});
test('missing cryptographic randomness fails closed',()=>{assert.throws(()=>generatePassword({cryptoProvider:null}),/Web Crypto is unavailable/)});
test('generation output is NFC and NFKC stable',()=>{const r=generatePassword({length:24,script:'devanagari',cryptoProvider:zeroCrypto});assert.equal(r.password.normalize('NFC'),r.password);assert.equal(r.password.normalize('NFKC'),r.password)});

test('uniform-output profile is accepted and independent of configured group weights',()=>{const r=generatePassword({length:12,script:'devanagari',profile:'uniform-output',weights:{...DEFAULT_WEIGHTS,english:0,numbers:0,symbols:0},cryptoProvider:zeroCrypto});assert.equal(r.profile,'uniform-output');assert.ok(r.password.length>0)});

test('ASCII-only mode produces only ASCII graphemes',()=>{const r=generatePassword({length:12,script:'ascii',cryptoProvider:zeroCrypto});assert.equal(measureText(r.password).graphemeCount,12);assert.match(r.password,/^[A-Za-z0-9!@#$%^&*?+\-_=~]+$/)});
test('weighted basis points must sum to exactly 10000',()=>{assert.throws(()=>generatePassword({weights:{...DEFAULT_WEIGHTS,symbols:1499},cryptoProvider:zeroCrypto}),/must total 10000/)});
test('uniform-output is not offered as certified for variable-length IAST',()=>{assert.throws(()=>generatePassword({script:'iast',profile:'uniform-output',cryptoProvider:zeroCrypto}),/only for single-grapheme/)});
