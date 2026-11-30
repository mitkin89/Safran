const test = require('node:test');
const assert = require('node:assert/strict');
const { isBlocked } = require('../offline.js');

test('leere Sefaria-Fassung „German [de]“ im Bavli ist gesperrt, Goldschmidt und andere Bücher nicht', () => {
  assert.equal(isBlocked({ versionTitle: 'German [de]', categories: ['Talmud', 'Bavli', 'Seder Nashim'] }), true);
  assert.equal(isBlocked({ versionTitle: 'German', categories: ['Talmud', 'Bavli'] }), true);
  assert.equal(isBlocked({ versionTitle: 'Talmud Bavli. German trans. by Lazarus Goldschmidt, 1929 [de]', categories: ['Talmud', 'Bavli'] }), false);
  assert.equal(isBlocked({ versionTitle: 'German [de]', categories: ['Tanakh', 'Torah'] }), false);
  assert.equal(isBlocked({ versionTitle: 'German [de]', categories: ['Talmud', 'Bavli'], own: true }), false);
});
