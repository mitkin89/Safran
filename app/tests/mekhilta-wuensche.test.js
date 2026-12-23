// Mechilta Wort für Wort (Winter/Wünsche): Aufbau, Vollständigkeit gegen die mitgelieferte Übersetzung, Prüfstand.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const V = require('../bavli-il-view.js'), dir = path.join(__dirname, '..', 'mekhilta-wuensche');
const own = path.join(__dirname, '..', 'bundled/own/Mekhilta DeRabbi Yishmael/de'), german = JSON.parse(fs.readFileSync(path.join(own, fs.readdirSync(own).find(f => f.endsWith('.json'))), 'utf8')).text;
global.window = global.window || {};
const letters = s => String(s).replace(/<sup[^>]*>.*?<\/sup>\s*(<i class="footnote">.*?<\/i>)?/gs, '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^\p{L}]/gu, '');
for (const title of V.mekhilta) test(title, () => {
  const name = V.file(title); (0, eval)(fs.readFileSync(path.join(dir, name + '.js'), 'utf8'));
  const raw = window.WUENSCHE_IL[name], data = V.expand(raw, 'Mekhilta DeRabbi Yishmael', null, 'wuensche'), chapters = german['Tractate ' + title];
  assert.strictEqual(Object.keys(data.pages).length, chapters.length);
  assert.deepStrictEqual(raw.read, Object.keys(raw.pages), 'alle Kapitel gelesen');
  let words = 0, linked = 0;
  for (const [c, page] of Object.entries(data.pages)) {
    assert.strictEqual(raw.pages[c].length, chapters[c - 1].length, c);
    raw.pages[c].forEach(([, r], j) => assert.strictEqual(letters(r.split('|').map(g => g.replace(/^[^:]*:/, '')).join(' ')), letters(chapters[c - 1][j]), `${title} ${c}:${j + 1}`));
    const anchors = new Set(Object.values(data.pages).flatMap(p => p.he.flat().map(([a]) => a)));
    for (const g of page.wuensche) { assert(g.he.every(a => anchors.has(a)), `${c} ${g.he}`); const n = g.de.split(' ').length; words += n; if (g.he.length) linked += n; }
    let shown = 0; V.rowsOf(page, ['wuensche']).forEach((groups, r) => V.blocks(page.he[r].length, groups).forEach(([, , by]) => { shown += (by.wuensche || []).length; }));
    assert.strictEqual(shown, page.wuensche.length, `${title} ${c}: jede Wortgruppe einmal`);
  }
  assert(linked / words > 0.75, `nur ${linked}/${words} zugeordnet`);
});
