'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const S = require('../search'), { searchFiles } = require('../searchcore');
const dir = path.join(__dirname, '..', 'bundled', 'own'), rel = 'Exodus/he/Westminster Leningrad Codex (OSHB, mit Morphologie).json';
const e = { rel, title: 'Exodus', heTitle: 'שמות', versionTitle: 'Westminster Leningrad Codex (OSHB, mit Morphologie)', kind: 'he', categories: ['Tanakh', 'Torah'] };
const nikud = /[\u05b0-\u05bc]/, text = r => r.parts ? r.parts.map(x => x.t).join('') : r.snippet.before + r.snippet.hit + r.snippet.after, hit = r => r.parts ? r.parts.find(x => x.m).t : r.snippet.hit;
const nackt = s => s.normalize('NFD').replace(/\p{M}/gu, '');
test('Wortmerkmale: Treffer erscheinen mit Vokalen, das richtige Wort ist markiert', async () => {
  const r = (await searchFiles({ dir, entries: [e], params: { query: 'ילד', gram: { pos: 'V', stem: 'p', tense: 'c' }, lemma: true, wlc: true } })).results;
  assert.equal(r.length, 1); assert.match(text(r[0]), nikud); assert.doesNotMatch(text(r[0]), /[\u0591-\u05af]/); assert.equal(nackt(hit(r[0])), 'בילדכן'); assert.deepEqual(r[0].words, ['בילדכן']);
});
test('Textsuche: mit Vokalen, auch für Teile eines Wortes', async () => {
  for (const params of [{ query: 'האבנים', lemma: true, wlc: true }, { query: 'אבני' }, { query: 'האבנים', exact: true }]) {
    const r = (await searchFiles({ dir, entries: [e], params })).results; assert.ok(r.length, JSON.stringify(params)); for (const x of r) { assert.match(text(x), nikud); assert.match(hit(x), nikud); }
    if (params.query === 'אבני') assert.ok(r.every(x => nackt(hit(x)) === 'אבני'));
  }
});
test('Ohne Vokale im Text oder bei abweichenden Wörtern bleibt der verglichene Text stehen', () => {
  assert.equal(S.pointed('שלום עולם', 'שלום עולם', [{ s: 0, e: 4 }]), null); assert.equal(S.pointed('שָׁלוֹם', 'שלום עולם', [{ s: 0, e: 4 }]), null);
});
