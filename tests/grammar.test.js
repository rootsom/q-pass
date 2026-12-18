import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDevanagariSyllables, buildIastSyllables, validateSyllableToken, describeGrammar } from '../js/grammar.js';
import { segmentGraphemes } from '../js/unicode.js';
test('default Devanagari generation tokens are single stable graphemes',()=>{const t=buildDevanagariSyllables();assert.equal(t.length,442);assert.ok(t.every(x=>segmentGraphemes(x).length===1))});
test('Devanagari consonant plus dependent sign constructions are present',()=>{const t=buildDevanagariSyllables();assert.ok(t.includes('का'));assert.ok(t.includes('कि'));assert.ok(t.includes('क'))});
test('IAST syllables include aspirated and diacritic forms',()=>{const t=buildIastSyllables();assert.ok(t.includes('kha'));assert.ok(t.includes('ṭha'));assert.ok(t.includes('kṛ'))});
test('grammar does not claim generated sequences are attested words',()=>{assert.match(describeGrammar().claim,/not necessarily an attested lexical word/)});
test('token validation is inventory bounded',()=>{assert.equal(validateSyllableToken('kha','iast'),true);assert.equal(validateSyllableToken('xyz','iast'),false)});
