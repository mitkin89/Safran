'use strict';
// Bezüge aus MACULA (referents/<Buch>.js): Gen 31,45–52 – „ihn“ = Stein bzw. Haufen, Subjekte und Suffixe = Jakob/Laban
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
global.window = global.window || {};
window.I18N = { lang: 'de' };
require('../oshb-lemmas.js');
require('../referents/Genesis.js');
const R = require('../library-referents.js');
const D = window.MACULA_REF.Genesis;
const lab = (c, v, i) => R.at(D, c, v, i).map(([g, k]) => k + ':' + R.label(D, g).gloss);

test('alle 39 Bücher haben Bezugsdaten aus demselben MACULA-Stand', () => {
  const files = fs.readdirSync(path.join(__dirname, '..', 'referents')).filter(f => f.endsWith('.js'));
  assert.equal(files.length, 39);
  for (const f of files) { const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'referents', f), 'utf8'))(w); const d = Object.values(w.MACULA_REF)[0]; assert.match(d.source, /^47db250b/); assert(d.labels.length > 10, f); }
});
test('Gen 31: „richtete ihn auf“ – Subjekt Jakob, Objekt Stein; „nannte ihn“ = Haufen', () => {
  assert.deepEqual(lab(31, 45, 2), ['n:Stein']);
  assert.deepEqual(lab(31, 45, 3).sort(), ['p:Stein', 's:Jakob']); // וַיְרִימֶהָ
  assert.deepEqual(lab(31, 47, 1), ['p:Haufen']);
  assert.deepEqual(lab(31, 46, 2).sort(), ['n:Bruder', 'p:Jakob']); // לְאֶחָיו: „seinen Brüdern“
});
test('Gruppe des Haufens umfasst Nennung und Verweise in Kap. 31', () => {
  const g = R.at(D, 31, 47, 1)[0][0], m = R.members(D, 31, g);
  assert(m.some(([v, , k]) => v === 46 && k === 'n'));
  assert(m.filter(([, , k]) => k === 'p').length >= 3);
});
test('Verweis auf mehrere („sie aßen“: Jakob, Laban, Brüder) verschmilzt die Gruppen nicht', () => {
  const gs = R.at(D, 31, 46, 9).map(([g]) => g);
  assert.equal(new Set(gs).size, gs.length);
  assert(gs.length >= 2);
  assert.notEqual(R.at(D, 31, 45, 1)[0][0], R.at(D, 31, 47, 1)[0][0]); // Jakob ≠ Haufen
});
test('eigene Artikelregel: „der Haufen“ wird mit der vorigen Nennung verbunden (Gen 31,46–52 eine Sache)', () => {
  const g = R.at(D, 31, 47, 1)[0][0], m = R.members(D, 31, g);
  assert(m.some(([v, i, k]) => v === 46 && i === 8 && k === 'n'), 'erste Nennung „einen Haufen“ 31,46');
  assert(m.some(([v, , k]) => v === 52 && k === 'n'), 'Nennung in 31,52');
  assert(m.length >= 12);
});
