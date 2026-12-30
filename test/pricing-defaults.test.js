import test from 'node:test';
import assert from 'node:assert/strict';
import { templates } from '../lib/templates.js';

test('every template in lovelycrafts.in/lib/templates.js has price 99 and basePrice 199', () => {
  assert.ok(Array.isArray(templates) && templates.length > 0, 'templates should be a non-empty array');

  for (const template of templates) {
    assert.equal(
      template.price,
      99,
      `Expected template "${template.id}" to have price 99, got ${template.price}`
    );
    assert.equal(
      template.basePrice,
      199,
      `Expected template "${template.id}" to have basePrice 199, got ${template.basePrice}`
    );
  }
});
