'use strict';
// Reiter „Raum & Zeit“: ersetzt oben das Wörterbuch; Karte und Zeitleiste haben denselben Umschalter, das Wörterbuch geht aus seinem Fenster groß auf
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('Reiter, Umschalter und großes Wörterbuch', () => {
  const h = lies('library.html'), c = lies('library.css'), z = lies('library-chronologie.js'), l = lies('library.js');
  assert.match(h, /<button data-tab="karte"/); assert.match(h, /id="dictGross"/); assert.match(c, /header nav #dictTabBtn \{ display: none; \}/); // der Knopf bleibt für Befehlsliste und Handy
  for (const s of [h, z]) for (const k of ['karte', 'zeit']) assert.ok(s.includes(`data-kz="${k}"`), k);
  assert.match(l, /if \(document\.documentElement\.dataset\.tab === 'karte'\) showTab\('read'\); cmtLeave/); // Lesetab gewählt: erst den alten Stand der Karte zurückgeben
});
test('„↗ Wörterbuch“ der Wortkarte öffnet das Wörterbuch der Werkzeugleiste; die Karte hat keinen Abspielknopf', () => {
  const w = lies('library-word-cards.js'); assert.doesNotMatch(w, /showTab\('dict'\)/); assert.match(w, /else host\.openDict\(q, only, sedraId\)/);
  assert.doesNotMatch(lies('library-map.js'), /data-z="lauf"|zeitLauf/);
});
