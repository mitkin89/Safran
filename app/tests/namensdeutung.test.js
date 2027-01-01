'use strict';
// Wortkarte: Namensdeutung als eine Zeile neben dem Namen, keine eigene Tabelle mehr
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('Namensdeutung: eine Zeile im Kopf, Begründung hinter dem Pfeil', () => {
  const o = lies('library-onomasticon.js'), w = lies('library-word-cards.js');
  assert.doesNotMatch(o + lies('library.css'), /dahpnSec|dahpnGrid|dahpnKom/);
  assert.match(o, /class="dahpnSrc"[^`]*Artikel bei DAHPN[^`]*CC BY-SA 4\.0/); // Quelle und Lizenz bleiben genannt
  assert.match(w, /g\.after\(d\.zeile\)/); assert.doesNotMatch(w, /data-slot="dahpn"/);
});
test('gleiche Konsonanten: die Deutung des Namens mit denselben Vokalen', () => {
  const src = lies('library-onomasticon.js').match(/const punkt = (.*);\n/)[1], punkt = eval(src);
  global.window = global; require('../dahpn-data.js'); require('../oshb-lemmas.js');
  const L = Object.values(window.OSHB_LEMMAS), wahl = h => { const es = window.DAHPN.b[h.normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => ({ ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' })[c])]; return es.find(x => punkt(x[0]) === punkt(h)); };
  const head = g => L.find(l => l[1] === g)[0];
  assert.equal(wahl(head('Solomon'))[2], 'Friede ist X'); assert.equal(wahl(head('Israel'))[2], 'Es beschützte Il'); assert.equal(wahl(head('Elijah'))[2], 'Gott ist Yah');
});
test('Namensträger: Klick auf die Zeile zeigt die Stellen; ohne eigenen Knopf und ohne „Artikel bei DAHPN“', () => {
  const p = lies('library-persons.js'), w = lies('library-word-cards.js');
  assert.doesNotMatch(p, /Nur Stellen dieser Person|Artikel bei DAHPN/);
  assert.match(p, /filter\(on \? filterRefs\(i\) : null, wer\(i\), el\.querySelector\('\.psStellen'\), i\)/);
  assert.match(w, /if \(set && platz && box\) platz\.append\(box\);/); assert.match(w, /if \(book && book !== '\*'\) wcRefsHeim\(\);/);
});
