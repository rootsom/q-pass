import test from 'node:test';import assert from 'node:assert/strict';import {classifyEntropy,minimumLengthForTier,checkMinimumTier} from '../js/security-tiers.js';
test('tier boundaries are exact',()=>{assert.equal(classifyEntropy(127.99),null);assert.equal(classifyEntropy(128).id,'baseline');assert.equal(classifyEntropy(192).id,'high');assert.equal(classifyEntropy(256).id,'quantum-margin')});
test('minimum length returns first supported length',()=>{assert.equal(minimumLengthForTier(6,128),22);assert.equal(minimumLengthForTier(1,256),null)});
test('invalid entropy tier input is not classified',()=>{assert.equal(classifyEntropy(Number.NaN),null)});

test('minimum tier enforcement requires an available exact interval',()=>{assert.equal(checkMinimumTier({available:false},'baseline').allowed,false)});

test('minimum tier enforcement compares the conservative lower endpoint',()=>{const result={available:true,minEntropyIntervalFixed:{lower:(128n*(1n<<192n)).toString(),upper:(129n*(1n<<192n)).toString(),scale:(1n<<192n).toString()}};assert.equal(checkMinimumTier(result,'baseline').allowed,true);assert.equal(checkMinimumTier(result,'high').allowed,false)});
