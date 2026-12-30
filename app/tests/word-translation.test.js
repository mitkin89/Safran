'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../word-translation');
const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const zunz = { title: 'Zunz', kind: 'de' }, phil = { title: 'Philippson', kind: 'de' }, jps = { title: 'JPS', kind: 'en' };

test('the word card follows the translation chosen last in the main text, German or English', () => {
  const s = store();
  W.remember(s, [zunz]);
  assert.equal(W.order([zunz], W.read(s), 'de', 'Zunz')[0], 'Zunz');
  s.setItem('wcTrSrc', 'LXX'); s.setItem('fmTrSrc', 'LXX');
  W.remember(s, [zunz]); // gleiche Auswahl (z. B. nur eine hebräische Fassung dazu): eigene Wahl in der Wortkarte bleibt
  assert.equal(s.getItem('wcTrSrc'), 'LXX');
  W.remember(s, [zunz, jps]);
  assert.equal(s.getItem('wcTrSrc'), null);
  assert.deepEqual(W.order([zunz, jps], W.read(s), 'de', 'Zunz').slice(0, 2), ['JPS', 'Zunz']);
  W.remember(s, [phil, jps]);
  assert.equal(W.order([phil, jps], W.read(s), 'de', 'Zunz')[0], 'Philippson');
  W.remember(s, []); // Übersetzung ausgeblendet: die letzte gilt weiter
  assert.equal(W.order([], W.read(s), 'de', 'Zunz')[0], 'Philippson');
});
test('the very first choice compares with what the main text showed before', () => {
  const s = store({ fmTrSrc: 'off' });
  assert.equal(W.remember(s, [zunz, jps], ['Zunz']), true);
  assert.deepEqual(W.read(s), ['JPS', 'Zunz']);
  assert.equal(s.getItem('fmTrSrc'), 'off');
  assert.equal(W.remember(s, [zunz, jps], ['Zunz', 'JPS']), false);
});
test('without a choice the shown translation counts, then the interface language', () => {
  assert.equal(W.order([jps], [], 'de', 'Zunz')[0], 'JPS');
  assert.equal(W.order([zunz, jps], [], 'en', 'Zunz')[0], 'JPS');
  assert.equal(W.order([], [], 'de', 'Zunz')[0], 'Zunz');
  assert.match(W.order([], [], 'he', 'Zunz')[0], /JPS/);
});
test('stored substitutes from older versions are cleared once, “off” stays', () => {
  const s = store({ wcTrSrc: 'Zunz', fmTrSrc: 'off' });
  W.migrate(s); assert.equal(s.getItem('wcTrSrc'), null); assert.equal(s.getItem('fmTrSrc'), 'off');
  s.setItem('wcTrSrc', 'LXX'); W.migrate(s); assert.equal(s.getItem('wcTrSrc'), 'LXX');
});
