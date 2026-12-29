import {test} from 'node:test';
import assert from 'node:assert/strict';
import {outputFilter} from '../src/utils/public-output.js';

test('normal output, split identifiers, UTF-8 and final prefixes',()=>{
  const input=Buffer.from('தமிழ் fixture/option-123 OPTION-123 fo');
  for(let i=0;i<=input.length;i++){
    const filter=outputFilter(['fixture/option-123']);
    assert.equal(filter(input.subarray(0,i))+filter(input.subarray(i))+filter(),'தமிழ் AI service AI service fo');
  }
});
