import test from 'node:test';import assert from 'node:assert/strict';import {validateGeneratedOutput} from '../js/validator.js';
test('valid stable Devanagari output passes exact grapheme count',()=>{assert.equal(validateGeneratedOutput('कका',{script:'devanagari',targetLength:2}).valid,true)});
test('virama is rejected in stable Devanagari mode',()=>{assert.equal(validateGeneratedOutput('क्ष',{script:'devanagari'}).valid,false)});
test('ASCII profile rejects unsupported punctuation',()=>{assert.equal(validateGeneratedOutput('abc;',{script:'ascii'}).valid,false)});
test('NFKC-changing output is rejected',()=>{assert.equal(validateGeneratedOutput('①',{script:'ascii'}).valid,false)});
