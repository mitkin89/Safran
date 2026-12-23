// Guggenheimer Wort für Wort: Aufbau der Traktatdateien, Kapitelseiten und Prüfstände.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const V = require('../bavli-il-view.js'), dir = path.join(__dirname, '..', 'yerushalmi-guggenheimer');
global.window = global.window || {};
const load = t => { const n = t.replace(/ /g, '_'); (0, eval)(fs.readFileSync(path.join(dir, n + '.js'), 'utf8')); return window.GUGGENHEIMER_IL[n]; };
for (const t of V.yerushalmi) test(t, () => {
  const raw = load(t), pages = V.expand(raw, 'Jerusalem Talmud ' + t, null, 'guggenheimer').pages; let words = 0, linked = 0;
  for (const [p, page] of Object.entries(pages)) {
    const has = new Set(Object.entries(pages).filter(([q]) => q.split(':')[0] === p.split(':')[0]).flatMap(([, x]) => x.he.flat().map(([a]) => a)));
    for (const g of page.guggenheimer) { assert(g.he.every(a => has.has(a)), p + ' ' + g.he); assert(g.de.trim()); assert.strictEqual(g.status === 'reviewed', raw.read.includes(p)); const n = g.de.split(' ').length; words += n; if (g.he.length) linked += n; }
  }
  assert(words > 13000); assert(linked / words > 0.93, `${linked}/${words}`);
});
test('Kapitel als eine Seite: Zeilen „Halacha:Abschnitt“, jede Wortgruppe genau einmal', () => {
  const pages = V.expand(load('Berakhot'), 'Jerusalem Talmud Berakhot', null, 'guggenheimer').pages, one = V.chapterPage(pages, '1');
  assert.strictEqual(one.labels.length, one.he.length); assert.strictEqual(one.labels[0], '1:1'); assert(one.labels.includes('6:1')); assert(!V.chapterPage(pages, '99'));
  const rows = V.rowsOf(one, ['guggenheimer'], '1'); assert.strictEqual(rows.flat().length, one.guggenheimer.length);
  const r = one.labels.indexOf('4:1'), w = one.he[r].findIndex(([, x]) => x.normalize('NFD').replace(/[^א-ת]/g, '') === 'הליסטין');
  assert.match(rows[r].filter(g => g.words.includes(w)).map(g => g.de).join(' '), /robbers/); assert(rows[r].every(g => g.status === 'reviewed'));
});
test('ganz Seraim ist gelesen', () => { for (const t of V.yerushalmi) { const raw = load(t); assert.strictEqual(raw.read.length, Object.keys(raw.pages).length, t); } });
test('Übersetzung in der Nachbarhalacha steht unter ihrem hebräischen Text: Kilajim 9:5', () => {
  const one = V.chapterPage(V.expand(load('Kilayim'), 'Jerusalem Talmud Kilayim', null, 'guggenheimer').pages, '9'), rows = V.rowsOf(one, ['guggenheimer'], '9');
  assert.match(rows[one.labels.indexOf('5:1')].map(g => g.de).join(' '), /washermen/); assert.doesNotMatch(rows[one.labels.indexOf('6:1')].map(g => g.de).join(' '), /washermen/);
});
test('nur Traktate des Jeruschalmi mit Daten', () => { assert.strictEqual(V.jerusalem('Jerusalem Talmud Maaser Sheni'), 'Maaser Sheni'); assert.strictEqual(V.jerusalem('Jerusalem Talmud Shabbat'), null); assert.strictEqual(V.jerusalem('Berakhot'), null); });
