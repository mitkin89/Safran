// Midrasch Rabba Wort für Wort (Wünsche): Aufbau, Vollständigkeit gegen die mitgelieferte Übersetzung, Prüfstand.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const V = require('../bavli-il-view.js'), dir = path.join(__dirname, '..', 'midrasch-wuensche');
global.window = global.window || {};
// Fußnoten können <i> enthalten: bis zum passenden Ende überspringen
const plain = s => { s = String(s || '').replace(/<sup[^>]*class="footnote-marker"[^>]*>.*?<\/sup>/gs, ''); let k; while ((k = s.indexOf('<i class="footnote">')) >= 0) { let d = 0, end = s.length; for (const m of s.slice(k).matchAll(/<(\/?)i\b[^>]*>/g)) { d += m[1] ? -1 : 1; if (!d) { end = k + m.index + m[0].length; break; } } s = s.slice(0, k) + s.slice(end); } return s; };
const letters = s => plain(s).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^\p{L}]/gu, '');
for (const title of Object.keys(V.midrash)) {
const own = path.join(__dirname, '..', 'bundled/own', title, 'de'), german = JSON.parse(fs.readFileSync(path.join(own, fs.readdirSync(own).find(f => /nsche/.test(f.normalize('NFC')))), 'utf8')).text;
for (let part = 1; part <= Math.ceil(german.length / 25); part++) test(`${title}, Datei ${part}`, () => {
  const name = V.file(title) + '_' + part; (0, eval)(fs.readFileSync(path.join(dir, name + '.js'), 'utf8'));
  const raw = window.WUENSCHE_IL[name], data = V.expand(raw, title, null, 'wuensche'); let words = 0, linked = 0;
  assert.deepStrictEqual(Object.keys(raw.pages).map(Number), Array.from({ length: Math.min(25, german.length - (part - 1) * 25) }, (_, i) => (part - 1) * 25 + i + 1));
  assert.deepStrictEqual(raw.read, Object.keys(raw.pages), 'alle Kapitel gelesen');
  for (const [c, page] of Object.entries(data.pages)) {
    raw.pages[c].forEach(([, r], j) => assert.strictEqual(letters(r.split('|').map(g => g.replace(/^[^:]*:/, '')).join(' ')), letters(german[c - 1][j]), `${c}:${j + 1}`));
    const anchors = new Set(page.he.flat().map(([a]) => a));
    for (const g of page.wuensche) { assert(g.he.every(a => anchors.has(a)), `${c} ${g.he}`); const n = g.de.split(' ').length; words += n; if (g.he.length) linked += n; }
    let shown = 0; V.rowsOf(page, ['wuensche']).forEach((groups, r) => V.blocks(page.he[r].length, groups).forEach(([, , by]) => { shown += (by.wuensche || []).length; }));
    if (page.he.every(r => r.length)) assert.strictEqual(shown, page.wuensche.length, `${c}: jede Wortgruppe einmal`);
  }
  assert(linked / words > 0.7, `nur ${linked}/${words} zugeordnet`);
});
}
