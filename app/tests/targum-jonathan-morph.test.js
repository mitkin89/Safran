// Targum Jonathan grammatisch bestimmt: jedes Wort des mitgelieferten Textes ist lückenlos in Teile zerlegt, Lexeme und Bestimmungen gibt es.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.window = global.window || {}; const load = f => (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
load('targum-lex.js');
const books = fs.readdirSync(path.join(root, 'targum-jonathan-morph')).filter(f => f.endsWith('.js'));
let total = 0;
for (const f of books) test(f, () => {
  load('targum-jonathan-morph/' + f); const title = f.slice(0, -3).replace(/_/g, ' '), D = window.TARGUM_JONATHAN_MORPH[title], dir = path.join(root, 'bundled/own', title, 'other');
  const text = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find(x => x.startsWith('Targum Jonathan'))), 'utf8')).text;
  assert.strictEqual(D.V.length, text.length); let n = 0;
  text.forEach((ch, c) => { assert.strictEqual(D.V[c].length, ch.length); ch.forEach((v, i) => {
    const words = v.replace(/<[^>]+>/g, '').split(/\s+/).filter(w => /[א-ת]/.test(w)).map(w => w.replace(/[:.,׃;]+$/, '')), parts = D.V[c][i].split(' ').map(w => w.split('+').map(p => p.split('/').map(Number)));
    assert.deepStrictEqual(parts.map(p => p.reduce((a, x) => a + x[0], 0)), words.map(w => w.length), `${title} ${c + 1}:${i + 1}`); n += words.length;
    parts.flat().forEach(([, l, t]) => { assert(D.L[l]?.[0] && D.L[l][2], 'Lexem ' + l); assert(D.T[t]); if (D.L[l][3]) assert(window.TARGUM_LEX[D.L[l][3]]); });
  }); });
  Object.keys(D.N).forEach(k => { const [c, v, w] = k.split(/[:.]/); assert(D.V[c - 1][v - 1].split(' ')[w - 1], k); });
  total += n;
  assert(fs.readFileSync(path.join(root, 'library-word-popup.js'), 'utf8').includes(`'${title}'`), title + ' in TJ_BOOKS');
});
test('Josua bis Könige, Jesaja, Jeremia und die Zwölf Propheten vollständig', () => { assert.strictEqual(books.length, 20); assert.strictEqual(total, 136956); });
