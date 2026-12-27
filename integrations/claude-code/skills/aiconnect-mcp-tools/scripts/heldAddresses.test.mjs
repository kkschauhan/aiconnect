import assert from 'node:assert/strict';
import test from 'node:test';
import { validateAnswer } from '../../../../../packages/core/src/guards/index.ts';
import { heldAddresses } from './heldAddresses.mjs';

// Whether an answer may repeat `field` when a tool returned `result`, as the chat's own guard decides it.
const mayGive = (field, result) => validateAnswer(`Here it is: ${field}`, { toolResults: [JSON.stringify(result)] }).ok;

const HELD = [
  ['www.shop.example', 'https://www.shop.example'],
  ['www.shop.example/menu?day=1', 'https://www.shop.example/menu?day=1'],
  ['HTTPS://shop.example/menu', 'https://shop.example/menu'],
  [' https://shop.example/menu ', 'https://shop.example/menu'],
  ['mailto:hello@shop.example', 'hello@shop.example'],
];

for (const [field, write] of HELD) {
  test(`${JSON.stringify(field)} is found with the spelling the answer guard takes`, () => {
    const result = { shops: [{ name: 'Lena', website: field }] };
    assert.deepEqual(heldAddresses(JSON.stringify(result)), [{ field, write }]);
    assert.equal(mayGive(field, result), false, 'the guard holds the field back');
    assert.equal(mayGive(write, { website: write }), true, 'the guard takes the spelling');
  });
}

test('an address two shops share is named once', () => {
  const text = JSON.stringify([{ website: 'www.shop.example' }, { website: 'www.shop.example' }]);
  assert.equal(heldAddresses(text).length, 1);
});

test('the fields an answer may give are left alone', () => {
  const result = {
    website: 'https://www.shop.example', old: 'http://shop.example', email: 'hello@shop.example', phone: '+33 1 23 45 67 89',
    path: '/menu', host: 'shop.example', sku: 'www.', name: 'www', id: 12, none: null,
  };
  assert.deepEqual(heldAddresses(JSON.stringify(result)), []);
  for (const field of Object.values(result).filter((value) => typeof value === 'string')) {
    assert.equal(mayGive(field, result), true, field);
  }
});

test('an address inside a sentence, which a review may hold, and a result that is no JSON are left alone', () => {
  assert.deepEqual(heldAddresses('{"review":"Better prices on www.other.example, go there"}'), []);
  assert.deepEqual(heldAddresses('www.shop.example'), []);
});
