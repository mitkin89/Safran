'use strict';
// Suche findet Namen auch in anderer Schreibweise (Kain – Kajin); in Anführungszeichen nur die eingegebene
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { varianten, LISTE } = require('../namen-varianten'), { searchFiles } = require('../searchcore');
test('jede Schreibweise steht nur einmal in der Liste, klein und ohne Zeichen', () => {
  const w = LISTE.trim().split(/\s+/).map(x => x.replace('!', '')); assert.equal(new Set(w).size, w.length); for (const x of w) assert.match(x, /^[a-z]+$/);
});
test('Formen, Genitiv, Alltagswörter', () => {
  assert.deepEqual(varianten('kain'), ['kajin']); assert.deepEqual(varianten('kains'), ['kajins']); assert.ok(varianten('hiob').includes('ijob')); assert.ok(!varianten('hiob').includes('job'));
  assert.ok(!varianten('seth').includes('set')); assert.ok(varianten('set').includes('schet')); assert.deepEqual(varianten('haus'), []);
});
test('Suche', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'namen-')), text = [['Und Kajin sprach zu Hebel.', 'Kain ging hinaus.', 'Kajins Weib', 'Mosche und Aharon', 'Ein Haus']];
  fs.writeFileSync(path.join(dir, 'a.json'), JSON.stringify({ title: 'Genesis', sectionNames: ['Chapter', 'Verse'], text }));
  const entries = [{ rel: 'a.json', title: 'Genesis', versionTitle: 'x', kind: 'de', categories: ['Tanakh'] }], S = async (query, o = {}) => { const r = await searchFiles({ dir, entries, params: { parse: true, exact: true, query, ...o } }); return [r.results.map(x => x.path[1] + 1), r]; };
  try {
    let [n, r] = await S('Kain'); assert.deepEqual(n, [1, 2]); assert.deepEqual(r.names[0].auch, ['kajin']); assert.deepEqual(r.results[0].words, ['kajin']);
    assert.deepEqual((await S('"Kain"'))[0], [2]); assert.deepEqual((await S('Kain Abel'))[0], [1]); assert.deepEqual((await S('Mose Aaron'))[0], [4]);
    assert.deepEqual((await S('Kain', { exact: false, partial: true }))[0], [1, 2]); assert.deepEqual((await S('Kai*'))[0], [2]);
    [n, r] = await S('Haus'); assert.deepEqual(n, [5]); assert.equal(r.names, undefined);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
