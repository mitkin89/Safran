// Apokryphen Wort für Wort (Kautzsch unter Rahlfs): Aufbau, Vollständigkeit gegen beide mitgelieferten Texte.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const V = require('../bavli-il-view.js'), root = path.join(__dirname, '..'), KA = 'Die Apokryphen und Pseudepigraphen des Alten Testaments, übersetzt und herausgegeben von E. Kautzsch (1900).json';
const read = (t, f) => JSON.parse(fs.readFileSync(path.join(root, 'bundled/own', t, f), 'utf8')).text;
global.window = global.window || {};
const letters = s => String(s).replace(/<sup[^>]*>[^<]*<\/sup>\s*<i class="footnote">(?:[^<]|<i>.*?<\/i>|<(?!\/?i\b)[^>]*>)*<\/i>/gs, '').replace(/<sup[^>]*>[^<]*<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^\p{L}]/gu, '');
for (const title of V.apocrypha) test(title, () => {
  const name = V.file(title); (0, eval)(fs.readFileSync(path.join(root, 'kautzsch-il', name + '.js'), 'utf8'));
  const raw = window.KAUTZSCH_IL[name], data = V.expand(raw, title, null, 'kautzsch'), de = read(title, 'de/' + KA), gr = read(title, 'other/Septuaginta (Rahlfs).json');
  assert.strictEqual(Object.keys(data.pages).length, gr.length); assert.deepStrictEqual(raw.read, Object.keys(raw.pages), 'alle Kapitel gelesen');
  let words = 0, linked = 0;
  for (const [c, page] of Object.entries(data.pages)) {
    assert.strictEqual(raw.pages[c].length, gr[c - 1].length);
    raw.pages[c].forEach(([g, r], j) => {
      assert.strictEqual(letters(g), letters(gr[c - 1][j]), `${title} ${c}:${j + 1} griechisch`);
      assert.strictEqual(letters(r ? r.split('|').map(x => x.replace(/^[^:]*:/, '')).join(' ') : ''), letters(de[c - 1][j]), `${title} ${c}:${j + 1} deutsch`);
    });
    const anchors = new Set(page.he.flat().map(([a]) => a));
    for (const g of page.kautzsch) { assert(g.he.every(a => anchors.has(a)), `${c} ${g.he}`); const n = g.de.split(' ').length; words += n; if (g.he.length) linked += n; }
    let shown = 0; V.rowsOf(page, ['kautzsch']).forEach((groups, r) => V.blocks(page.he[r].length, groups).forEach(([, , by]) => { shown += (by.kautzsch || []).length; }));
    assert.strictEqual(shown, page.kautzsch.length, `${title} ${c}: jede Wortgruppe einmal`);
  }
  assert(linked / words > 0.8, `nur ${linked}/${words} zugeordnet`);
});
