'use strict';
// Schlagworte zu „Urim“: Daten aktuell und vollständig, Filter mit Zusammenhang.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), T = require('../tools/vers-fuer-vers/schlagworte.cjs');
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of [...T.BOOKS.map(b => `schlagworte-${T.slug(b)}.js`), 'library-schlagworte.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
const D = ctx.window.VFV_TAGS, S = ctx.window.LibrarySchlagworte, F = o => ({ tags: new Set(), name: -1, q: '', ...o }), key = k => D.tags.findIndex(t => t[0] === k);

test('Datei ist aus den aktuellen Kapiteln gebaut, jeder Absatz hat einen Eintrag', () => {
  const r = T.build(); assert.deepEqual(r.missing, []);
  for (const b of T.BOOKS) assert.ok(fs.readFileSync(path.join(root, `schlagworte-${T.slug(b)}.js`), 'utf8') === r.files[`schlagworte-${T.slug(b)}.js`], 'node tools/vers-fuer-vers/schlagworte.cjs ausführen');
  assert.deepEqual(T.BOOKS.map(b => Object.keys(D.books[b]).length), [50, 40, 27, 36, 34, 24, 21, 31, 24, 22, 25, 66, 52, 48]);
});
test('höchstens drei bis vier Schlagworte je Einheit, höchstens drei Diskussionsfragen je Kapitel', () => {
  for (const [b, cs] of Object.entries(D.books)) for (const [c, vs] of Object.entries(cs)) {
    const us = vs.flatMap(v => v[4]); for (const u of us) assert.ok(u[2].length <= 4, `${b} ${c}: ${u[1].slice(0, 50)}`);
    assert.ok(us.filter(u => u[2].includes(key('frage'))).length <= 3, `${b} ${c}`);
  }
});
test('Filter: Schlagworte, Ausleger und Text gelten zusammen; Fragen und Unterpunkte bleiben beieinander', () => {
  const us = [[1, '<i>Frage A?</i>', [0], []], [2, 'Antwort &amp; Fund', [], [1]], [2, 'zweite', [2], [0]], [1, 'Frage B', [3], []], [2, 'Unterpunkt', [2], [1]]];
  const g = f => S.pick(us, F(f)), show = r => Array.from(r.out, x => [us.indexOf(x[0]), x[1]]);
  assert.equal(g({}).n, 5);
  assert.deepEqual(show(g({ tags: new Set([0]) })), [[0, false], [1, false], [2, false]]);
  assert.deepEqual(show(g({ tags: new Set([2]) })), [[0, true], [2, false], [3, true], [4, false]]);
  assert.equal(g({ tags: new Set([2]), name: 1 }).n, 1);
  assert.equal(g({ q: '& fund' }).n, 1);
});

test('Suche: deutsche Namen führen zu den hebräischen im Kommentar', () => { assert.equal(S.query(' Mose '), 'mosche'); assert.equal(S.query('Rebekka'), 'riwka'); assert.equal(S.query('Hethiter'), 'hethiter'); });

test('Schlagworte: Cmd+F durchsucht das Fenster, das Suchfeld steht in der festen Kopfzeile', () => {
  const rd = f => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8');
  assert.match(rd('library.js'), /if \(!\$\('#vfvPanel'\)\.hidden\) roots\.push\(\$\('#vfBody'\)\)/);
  assert.match(rd('library.html'), /<div class="lhead"><b id="vfTitle">[^\n]*<input id="vfFilter"[^\n]*<\/div>/);
});
