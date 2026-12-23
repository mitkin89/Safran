// Goldschmidt Wort für Wort: Aufbau der Traktatdateien und Prüfstände.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const V = require('../bavli-il-view.js'), dir = path.join(__dirname, '..', 'bavli-goldschmidt');
global.window = global.window || {};
for (const title of Object.keys(V.tractates)) test(title, () => {
  const name = V.file(title); (0, eval)(fs.readFileSync(path.join(dir, name + '.js'), 'utf8'));
  const raw = window.GOLDSCHMIDT_IL[name], data = V.expand(raw, title); let words = 0, linked = 0;
  const names = Object.keys(data.pages), words1 = names.map(n => new Set(data.pages[n].he.flat().map(([a]) => a)));
  for (const [k, page] of names.entries()) {
    const p = data.pages[page], anchors = { has: a => [k - 2, k - 1, k, k + 1, k + 2].some(i => words1[i]?.has(a)) };
    for (const g of p.goldschmidt) {
      assert(g.he.every(a => anchors.has(a)), page + ' ' + g.he); assert(g.de.trim());
      assert.strictEqual(g.status === 'reviewed', raw.read.includes(page));
      const n = g.de.split(' ').length; words += n; if (g.he.length) linked += n;
    }
  }
  assert(words > 25000); assert(linked / words > 0.8, `nur ${linked}/${words} zugeordnet`);
  delete window.GOLDSCHMIDT_IL[name];
});
test('gelesene Stelle: Berakhot 4b', () => {
  (0, eval)(fs.readFileSync(path.join(dir, 'Berakhot.js'), 'utf8'));
  const p = V.expand(window.GOLDSCHMIDT_IL.Berakhot, 'Berakhot').pages['4b'], text = a => p.goldschmidt.filter(g => g.he.includes(a)).map(g => g.de).join(' ');
  assert.match(text('4b:2/70'), /lese er/); assert.match(text('4b:25/17'), /Mikhaél/);
});
test('Anzeige im Lesefenster: jede deutsche Wortgruppe genau einmal', () => {
  const data = V.expand(window.GOLDSCHMIDT_IL.Berakhot, 'Berakhot');
  for (const page of ['4b', '5b', '20a']) {
    const p = data.pages[page], rows = V.rowsOf(p, ['goldschmidt']); let shown = 0;
    rows.forEach((groups, r) => {
      const blocks = V.blocks(p.he[r].length, groups); let next = 0;
      blocks.forEach(([a, b, by]) => { assert.strictEqual(a, next); next = b + 1; shown += (by.goldschmidt || []).length; });
      assert.strictEqual(next, p.he[r].length);
    });
    assert.strictEqual(shown, p.goldschmidt.length, page);
  }
  // 5b: Goldschmidt zieht Segment 18 in Segment 17; das Deutsche steht trotzdem unter seinen Wörtern
  assert.match(V.rowsOf(data.pages['5b'], ['goldschmidt'])[17].map(g => g.de).join(' '), /Meister/);
});
test('Satz über die Seitengrenze steht auf der Seite seines hebräischen Wortes', () => {
  const pages = V.expand(window.GOLDSCHMIDT_IL.Berakhot, 'Berakhot').pages, near = [null, pages['9a'], pages['10a'], pages['10b']];
  const here = V.rowsOf(pages['9a'], ['goldschmidt'], '9a', [null, pages['8b'], pages['9b'], pages['10a']])[28].map(g => g.de).join(' ');
  assert.match(here, /damit nicht/);
  assert.doesNotMatch(V.rowsOf(pages['9b'], ['goldschmidt'], '9b', near)[0].map(g => g.de).join(' '), /damit nicht/);
});
