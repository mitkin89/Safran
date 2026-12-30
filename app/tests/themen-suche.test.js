'use strict';
// Themen in der Suche: Rangfolge, Schreibweisen, drei Sprachen; keine Treffer für Füllwörter und zu kurze Eingaben
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { findTopics } = require('../topics');
const L = [
  { s: 'isaac', en: 'Isaac', de: 'Jizchak', he: 'יצחק', n: 233 }, { s: 'binding', en: 'The Binding of Isaac', de: 'Die Bindung Jizchaks', he: 'עקידת יצחק', n: 55 },
  { s: 'shabbat', en: 'Shabbat', de: 'Schabbat', he: 'שבת', n: 710 }, { s: 'laws-shabbat', en: 'Laws of Shabbat', de: 'Gesetze über den Schabbat', he: 'הלכות שבת', n: 900 },
  { s: 'rabbi-akiva', en: 'Rabbi Akiva', de: 'Rabbi Akiwa', he: 'רבי עקיבא', n: 126 }, { s: 'leer', en: 'Isaac the Empty', he: '', n: 0 }];
const s = (q, o) => findTopics(L, q, o).map(x => x.s);
test('Themensuche: ganzer Name zuerst, andere Schreibweisen und Sprachen', () => {
  assert.deepEqual(s('Isaak'), ['isaac', 'binding']); assert.deepEqual(s('Jizchak'), ['isaac', 'binding']); assert.equal(s('יִצְחָק')[0], 'isaac');
  assert.deepEqual(s('Schabbat'), ['shabbat', 'laws-shabbat']); assert.deepEqual(s('Rabbi Aki'), ['rabbi-akiva']); assert.deepEqual(s('Rabbi Aki', { whole: true }), []);
  assert.deepEqual(s('der'), []); assert.deepEqual(s('Is'), []); assert.deepEqual(s(''), []); assert.equal(s('Schabbat', { max: 1 }).length, 1);
});
test('Themensuche: in Vorschlägen, Suchreiter, Leser und Palette angeschlossen', () => {
  const r = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  assert.match(r('preload.js'), /topics:find/); assert.match(r('main.js'), /'topics:find'/); assert.match(r('library.html'), /id="sTopics"/);
  assert.match(r('library-search.js'), /topicStrip\(q\)/); assert.match(r('library.js'), /topicStrip\(S\.q\)/); assert.match(r('library.js'), /jumpTopics\(book, show, input\)/); assert.match(r('library-palette.js'), /findTopics/);
});
