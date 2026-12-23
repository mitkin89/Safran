'use strict';
// Hebräische Buchnamen in Umschrift („Bereschit 22“, „Tehillim 23“, „Awot 1,1“) führen zum richtigen Buch
const test = require('node:test'), assert = require('node:assert/strict'), R = require('../refs.js'), A = require('../autoref.js');
const n = q => R.normalizeInputRef(q, { titleOf: A.titleOf, tractate: A.tractate });
test('Umschrift mit Stelle', () => {
  for (const [q, r] of [['Bereschit 22', 'Genesis 22'], ['Bereshit 22:1', 'Genesis 22:1'], ['Tehillim 23', 'Psalms 23'], ['Awot 1,1', 'Pirkei Avot 1:1'], ['Pirke Awot 1', 'Pirkei Avot 1'], ['Jeschajahu 53,1-12', 'Isaiah 53:1-12'], ['Schmuel II 3', 'II Samuel 3'], ['2 Melachim 5,1', 'II Kings 5:1'], ['Mischle 31', 'Proverbs 31'], ['Schir haSchirim 1', 'Song of Songs 1'], ['Echa 1', 'Lamentations 1'], ['Schoftim 4', 'Judges 4'], ['Bereschit 1,1; Schemot 3', 'Genesis 1:1; Exodus 3']]) assert.equal(n(q), r, q);
});
test('Wochenabschnitte ohne Zahl, Midraschim und Kommentare bleiben, wie sie sind', () => {
  for (const q of ['Bereschit', 'Schoftim', 'Midrasch Tehillim 1', 'Bereshit Rabbah 8:1', 'Kohelet Rabbah 1:1', 'Avot DeRabbi Natan 1', 'Rashi on Genesis 1:1']) assert.equal(n(q), q);
  assert.equal(n('Tehillim'), 'Psalms');
});
