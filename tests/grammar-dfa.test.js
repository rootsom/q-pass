import test from 'node:test';import assert from 'node:assert/strict';import {createSyllableTokenDfa} from '../js/grammar-dfa.js';
test('token DFA accepts sequences of admitted complete syllables',()=>{const d=createSyllableTokenDfa(['अ','का','कि']);assert.equal(d.accepts(['अ','का','कि']),true);assert.equal(d.accepts(['अ','invalid']),false)});
test('token DFA exposes deterministic start and accepting state',()=>{const d=createSyllableTokenDfa(['ka','kha']);assert.equal(d.startState,'q0');assert.deepEqual(d.acceptingStates,['q0']);assert.equal(d.transition('q0','ka'),'q0')});
test('token DFA rejects invalid inventory input',()=>{assert.throws(()=>createSyllableTokenDfa([]),/inventory/)});
