// Targum Jonathan grammatisch bestimmt: jedes Wort des mitgelieferten Textes ist lückenlos in Teile zerlegt, Lexeme und Bestimmungen gibt es.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.window = global.window || {}; const load = f => (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
load('targum-lex.js'); const TJ = require('../targum-jonathan-forms');
const books = fs.readdirSync(path.join(root, 'targum-jonathan-morph')).filter(f => f.endsWith('.js'));
let total = 0;
for (const f of books) test(f, () => {
  load('targum-jonathan-morph/' + f); const title = f.slice(0, -3).replace(/_/g, ' '), D = window.TARGUM_JONATHAN_MORPH[title], dir = path.join(root, 'bundled/own', title, 'other');
  const text = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find(x => x.startsWith('Targum Jonathan'))), 'utf8')).text;
  assert.strictEqual(D.V.length, text.length); let n = 0;
  text.forEach((ch, c) => { assert.strictEqual(D.V[c].length, ch.length); ch.forEach((v, i) => {
    const words = v.replace(/<[^>]+>/g, '').split(/\s+/).filter(w => /[א-ת]/.test(w)).map(w => w.replace(/[:.,׃;]+$/, '')), parts = D.V[c][i].split(' ').map(w => w.split('+').map(p => p.split('/').map(Number)));
    assert.deepStrictEqual(parts.map(p => p.reduce((a, x) => a + x[0], 0)), words.map(w => w.length), `${title} ${c + 1}:${i + 1}`); n += words.length;
    parts.flat().forEach(([, l, t]) => { assert(D.L[l]?.[0] && D.L[l][2], 'Lexem ' + l); assert(D.L[l][4] || window.TARGUM_LEX[D.L[l][3]]?.[2], 'englisch: ' + D.L[l][0]); assert(D.T[t]); if (D.L[l][3]) assert(window.TARGUM_LEX[D.L[l][3]]); });
  }); });
  Object.keys(D.N).forEach(k => { const [c, v, w] = k.split(/[:.]/); assert(D.V[c - 1][v - 1].split(' ')[w - 1], k); });
  assert.deepStrictEqual(Object.keys(D.E), Object.keys(D.N)); Object.entries(D.E).forEach(([k, e]) => { assert.strictEqual(e[0], D.N[k][0], k); assert(!/[„‚]|\b(?:Vokale|gemeint|verschrieben|nicht|oder|und|für|wie|nach)\b/.test(e), `${title} ${k}: ${e}`); });
  total += n;
  assert(TJ.BOOKS.includes(title) && 'targum-jonathan-morph/' + f === TJ.file(title), title); assert.deepStrictEqual(text.flat().map(TJ.words).map(w => w.length), D.V.flat().map(v => v.split(' ').length));
  D.T.forEach(tag => { const g = TJ.gram(tag), d = TJ.describe(tag, x => x); assert(d.main.every(x => x && !/^[a-z]/.test(x) || /^(maskulin|feminin|mit Suffix)$/.test(x)), tag); assert(g.code && (g.pos !== 'V' || g.stem && g.tense), tag); });
});
test('alle 21 Bücher von Josua bis Maleachi vollständig', () => { assert.strictEqual(books.length, 21); assert.strictEqual(total, 157682); });

test('Grammatiksuche: Itpaal, Suffix und Grundform finden die richtigen Wortteile', () => {
  load('library-talmud-search.js'); const { gramTest } = window.LibraryTalmudSearch, D = window.TARGUM_JONATHAN_MORPH, find = (book, lemma, G) => [...TJ.parts(D[book])].filter(p => (!lemma || p.lex[0] === lemma) && gramTest(G, TJ.gram(p.tag)));
  assert.strictEqual(find('Jonah', '', { pos: 'V', stem: 'Sht' }).length, 2); assert(find('Jeremiah', '', { stem: 'QU' }).every(p => p.tag.startsWith('verb.Q.')) && find('Jeremiah', '', { stem: 'QU' }).length === 35);
  const refl = find('Jeremiah', '', { pos: 'V', stem: 'P' }); assert(refl.length > 100 && refl.every(p => p.tag.startsWith('verb.Dt.')));
  const inf = find('Isaiah', 'תוב', { tense: 'I' }); assert(inf.length && inf.every(p => p.tag.includes('.inf')));
  assert(find('Isaiah', '', { pos: 'Nc', suffix: '1', state: 'c' }).length === 0); // mit Suffix steht kein eigener Status
  assert.strictEqual(new Set(TJ.BOOKS).size, 21);
});

test('Wortkarten: jedes Wortteil steht im Formenindex, mit den Tora-Targumim zusammengeführt', () => {
  load('targum-forms.js'); load('targum-jonathan-wordforms.js'); const F = require('../targum-forms-core'), D0 = window.TARGUM_FORMS, J = window.TARGUM_JONATHAN_WORDFORMS, D = F.withJonathan(D0, J), want = new Map(), M = window.TARGUM_JONATHAN_MORPH;
  assert.strictEqual(J.total, 213586); assert.deepStrictEqual(J.B.map(b => b[0]), TJ.BOOKS); assert.strictEqual(D.B.length, 36); assert.strictEqual(D.groups.reduce((n, g) => n + g[1], 0), 36);
  for (const b of TJ.BOOKS) for (const p of TJ.parts(M[b])) { const k = [TJ.lexId(p.lex), b, p.c + 1, p.v + 1].join('§'); want.set(k, (want.get(k) || 0) + 1); }
  let n = 0; for (const id of Object.keys(J.L)) { const mdl = F.model(D, id), all = mdl.forms.map((_, i) => i).join(',');
    for (const r of F.refs(D, mdl, all)) if (r.vt.startsWith('Targum Jonathan')) { assert.strictEqual(want.get([id, r.title, r.ch, r.v].join('§')), r.n, id + r.title + r.ch + ':' + r.v); n += r.n; }
    const old = D0.L[id] ? F.model(D0, id).total : 0; assert.strictEqual(mdl.total, old + F.model(J, id).total); }
  assert.strictEqual(n, 213586);
  assert.strictEqual(F.describe('J:verb.G.perf.3ms'), 'Verb · Peal · Perfekt · 3. Person · maskulin · Singular'); assert.deepStrictEqual(F.features('J:verb.G.perf.3ms'), { pos: ['Verb'], stem: ['Peal (G)'], tense: ['Perfekt'], person: ['3. Person'], gender: ['maskulin'], number: ['Singular'] });
  assert.deepStrictEqual(F.features('verb.G.-.-.-'), { pos: ['Verb'], stem: ['Peal (G)'] });
});
