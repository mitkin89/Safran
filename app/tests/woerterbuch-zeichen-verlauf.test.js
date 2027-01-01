'use strict';
// Zurück-Knopf der Werkzeugleiste: erst die Schritte im Wörterbuch, dann das vorige Werkzeug; Kopf und Zeichen im Wörterbuch
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('ein anderes Wörterbuch zum selben Stichwort ist ein eigener Schritt im Verlauf', () => {
  const s = lies('library-dictionary.js');
  assert.match(s, /\(da\.only\?\.id\|\|null\) === \(only\?\.id\|\|null\)/);
  assert.match(s, /if \(e\.bild\) return dictBild\(e\)/);
  assert.match(lies('library.js'), /inner:\{dict:\(\)=>dictionaryUI\.inner\}/);
  assert.match(lies('library-dock-tabs.js'), /if\(drin\?\.can\(\)\)\{drin\.go\(\);return;\}/);
});
test('Zeichen am Knopf „Wortkarte“: Beschriftungen in allen Sprachen', () => {
  const en = lies('i18n.js'), he = lies('i18n-he.js');
  for (const k of ['Eigenname: Person', 'Eigenname: Ort', 'Gelehrter', 'Ding', 'Wort']) { assert.ok(en.includes(`'${k}':`), k); assert.ok(he.includes(`"${k}":`), k); }
});
test('jeder Lesetab behält seine eigene Wortkarte', () => {
  const s = lies('library.js');
  assert.match(s, /karteFrei\(\)\)v\.karte=wordCardsUI\.snapshot\(\)/);
  assert.match(s, /if\(v\.karte&&karteFrei\(\)\)wordCardsUI\.swap\(v\.karte\)/);
});
test('je Wörterbuch eine Gruppe, das Stichwort steht unter der Titelleiste', () => {
  assert.match(lies('library-dictionary.js'), /'<\/div>'\}<div class="dgrp"><div class="dsec"/);
  assert.match(lies('library.css'), /\.dhead \{ position: sticky; top: calc\(var\(--dsec-h, 34px\) - 8px\)/);
});
test('der Kopf des Wörterbuchs weicht nur, wo er über der Trefferliste liegt', () => {
  assert.match(lies('library.css'), /\.kopfWeg:not\(\.word-card-mode\) #dictHead \{ transform: translateY/);
  assert.match(lies('library-dictionary.js'), /if \(n < 40 \|\| !frei\(\)\) return show\(true\)/);
});
