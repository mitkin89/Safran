'use strict';
// Personen aus STEPBible TIPNR (tipnr-data.js): Zuordnung zur Stelle, Verwandte, hebräische Zählung
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global.window || {};
window.I18N = { lang: 'de', t: s => s };
require('../tipnr-data.js');
require('../oshb-lemmas.js');
require('../persons-dahpn.js');
const P = require('../library-persons.js'), T = window.TIPNR;
const names = xs => xs.map(x => T.p[Array.isArray(x) ? x[0] : x][0][0][1]);

test('Laban in Gen 31,47 steht oben, mit Eltern, Schwester und Töchtern', () => {
  const [first] = P.personsFor(T, '3837 a', { book: 'Genesis', chap: '31', verse: 47 });
  assert(first.here);
  const p = T.p[first.i];
  assert.equal(p[0][0][1], 'Laban');
  assert.deepEqual(names(p[2]), ['Bethuel']);
  assert.deepEqual(names(p[3]), ['Rebekah']);
  assert.deepEqual(names(p[5]).sort(), ['Leah', 'Rachel']);
});
test('Namen mit vielen Trägern: an der Stelle gemeinte Person zuerst (Secharja 1,1: Berechja)', () => {
  const list = P.personsFor(T, '1296', { book: 'Zechariah', chap: '1', verse: 1 });
  assert(list[0].here);
  assert.equal(T.p[list[0].i][0][0][1], 'Berechiah');
  assert(P.personsFor(T, '2148').length > 20); // Secharja: viele Personen
});
test('Stellen in hebräischer Zählung: Jakob in Gen 32,2 und 32,25 (engl. 32,1 und 32,24)', () => {
  const has = (b, cv, n) => (T.r[b][cv] || []).some(([s]) => s === n);
  assert(has('Genesis', '32:2', 3290));
  assert(has('Genesis', '32:25', 3290));
});
test('nur Personen mit Stellen im Tanach; kein NT', () => {
  assert(!Object.keys(T.r).some(b => /Matthew|Mark|Luke|John|Acts|Romans/.test(b)));
  assert.equal(P.lemmaKey(3837, 'לָבָן', 'a'), '3837 a');
  assert.equal(P.lemmaKey(3837, 'לָבָן'), '3837 a'); // ohne Buchstaben: der erste
});
test('DAHPN-Kennzeichnung über gemeinsame Stellen: Prophet Secharja, Iddo, Laban', () => {
  const at = (b, cv, n) => (T.r[b][cv] || []).filter(([s]) => s === n).map(([, i]) => (window.PERSONS_DAHPN[i] || []).map(x => x[0]));
  assert.deepEqual(at('Zechariah', '1:1', 2148), [['Der Prophet Sacharja']]);
  assert.deepEqual(at('Zechariah', '1:1', 5714), [['Großvater des Propheten Sacharja']]);
  assert.deepEqual(at('Genesis', '31:47', 3837), [['Aramäer, Bruder der Rebekka, Vater der Lea und der Rahel']]);
});
test('DAHPN-Kennzeichnung passend zur Namensform, ohne Doppelte; Träger ohne Beschreibung bleiben leer', () => {
  const idx = (b, cv, n) => T.r[b][cv].find(([s]) => s === n)[1];
  const jakob = idx('Genesis', '31:4', 3290), abraham = idx('Genesis', '31:42', 85), lea = idx('Genesis', '31:4', 3812);
  assert.deepEqual(P.labels(jakob, 'יַעֲקֹב').map(x => x[0]), ['Sohn des Isaak und der Rebekka']);
  assert.deepEqual(P.labels(jakob, 'יִשְׂרָאֵל').map(x => x[0]), ['Ehrenname von Jakob']);
  assert.deepEqual(P.labels(abraham, 'אַבְרָהָם').map(x => x[0]), ['Vater des Isaak, alias Abram']);
  assert.deepEqual(P.labels(lea, 'לֵאָה'), []);
});

test('Angaben für die Zeitleiste: Familie, Stellen je Buch, Unsicheres gekennzeichnet', async () => {
  global.I18N = window.I18N; window.loadScript ||= async () => null; require('../map/routes.js'); require('../chronologie-verweise.js'); const V = window.CHRONOLOGIE_VERWEISE.ps, f = id => P.facts(V[id][0]);
  const j = await f('jiftach'); assert.deepEqual(j.eltern.map(x => x.name), ['Gilead']); assert.equal(j.buecher[0].b, 'Judges'); assert.equal(j.buecher.reduce((s, b) => s + b.n, 0), j.verse); assert.ok(j.buecher.every(b => b.refs.length === b.n && b.refs[0] === b.ref && b.refs.every(r => r.startsWith(b.b + ' ')))); assert(j.wege.length);
  const d = await f('david'); assert(d.partner.find(x => x.kinder.some(k => k.i === V.schlomo[0]))); assert.equal(d.eltern.find(x => x.name === 'Isai').flag, '');
  const y = await f('jaakow'); assert(y.verse < 400, 'Volk Israel nicht mitgezählt'); assert(!y.kennz.some(([l]) => /name von/.test(l)));
  for (const id in V) { const x = await f(id); assert(x, id); for (const r of [...x.eltern, ...x.geschwister, ...x.kinder, ...x.partner]) assert(r.name, id); }
});

test('Namen wie in Urim: Riwka, Jischai, Awschalom, Schallum, auch in den Kurzbeschreibungen', () => {
  require('../persons-namen.js'); global.I18N = window.I18N; const { umschrift } = require('../tools/tipnr/namen.cjs'), N = window.PERSONS_NAMEN, of = en => N[T.p.find(p => p[0].some(f => f[1] === en))[0].find(f => f[1] === en)[0]];
  for (const [en, de] of Object.entries({ Rebekah: 'Riwka', Jesse: 'Jischai', Absalom: 'Awschalom', Solomon: 'Schlomo', Shallum: 'Schallum', Issachar: 'Jissachar', Ahaziah: 'Achasja', Hezekiah: 'Chiskijahu', Abner: 'Awner', Phinehas: 'Pinchas' })) assert.equal(of(en), de);
  for (const [he, n] of Object.entries(N)) assert.match(n, /^[A-Z][a-z]+(-[A-Z][a-z]+)*$/, he);
  assert.equal(umschrift('בֶּן־הֲדַד'), 'Ben-Hadad'); const j = T.p.findIndex(p => p[0].some(f => f[1] === 'Jacob')); assert(P.labels(j).some(x => x[0].includes('Jizchak') && x[0].includes('Riwka')));
  for (const i in window.PERSONS_DAHPN) for (const [l] of P.labels(+i)) assert(!/Isaak|Rebekka|Isai\b/.test(l), l);
});

// Gleichnamige: Beschreibung, Wege, Verszahlen
test('jeder Namensträger hat eine Beschreibung; persons-kurz.js gehört zu den richtigen Personen', () => {
  require('../persons-kurz.js'); require('../persons-namen.js'); require('../map/routes.js');
  for (const [i, k] of Object.entries(window.PERSONS_KURZ)) assert.equal(T.p[i][0][0][1], k[0]);
  assert.deepEqual(T.p.map((_, i) => i).filter(i => !P.labels(i).length && !P.kurz(i)), []);
  assert.match(P.kurz(60), /König von Gat/);
  assert.equal(P.labels(39)[0][0], 'Sohn des Gideon, König in Schechem');
});
test('Wege auf der Karte nur bei der gemeinten Person: Awimelech, Jerowam II., Schischak', () => {
  const w = i => P.wegeOf(i).map(r => r.id), at = (b, cv, n) => T.r[b][cv].find(([s]) => s === n)[1];
  assert.deepEqual(w(39), ['070']); assert.deepEqual(w(60), []); assert.deepEqual(w(at('Genesis', '20:2', 40)), []);
  assert(w(1396).includes('137')); assert(!w(1395).includes('137')); assert.deepEqual(w(2421), ['110']);
});
test('1 Chronik 12: jeder Name nur in seinem Vers; Rachaw ohne Salmon (nur Neues Testament)', () => {
  assert.deepEqual(P.refs(1371), ['I Chronicles 12:5']); assert.deepEqual(P.refs(1372), ['I Chronicles 12:11']);
  assert(!T.r['I Chronicles']['12:25'].some(([, i]) => T.p[i][0][0][1] === 'David'));
  const ra = T.p.find(p => p[0][0][1] === 'Rahab'); assert.deepEqual([ra[4], ra[5]], [[], []]);
});
test('Pfeil ↗: die gewählte Person steht zuerst, auch wenn eine andere häufiger ist', () => {
  assert.equal(P.personsFor(T, '40')[0].i, 39); assert.equal(P.personsFor(T, '40', null, 60)[0].i, 60);
});

test('DAHPN-Zusatzstellen: nur Verse, die es gibt und in denen der Name steht; Kaleb ben Hezron ist nicht Kaleb ben Jefunne', () => {
  if (!window.OSHB_FORMS) require('../oshb-forms.js');
  const O = window.OSHB_FORMS, books = new Map(O.books), pos = [], at = new Map();
  for (const [b, l] of O.books) l.forEach((n, k) => { for (let v = 1; v <= n; v++) pos.push(b + ' ' + (k + 1) + ':' + v); });
  for (const [l, t] of Object.entries(O.lem)) for (const z of t.split(';')) { const q = z.slice(z.lastIndexOf(':') + 1); for (let i = 0; i + 3 <= q.length; i += 3) { const r = pos[parseInt(q.slice(i, i + 3), 36)]; if (!at.has(r)) at.set(r, new Set()); at.get(r).add(parseInt(l)); } }
  let n = 0;
  for (const [i, list] of Object.entries(window.PERSONS_DAHPN)) for (const x of list) for (const r of x[4]) { if (!books.has(r.replace(/ \d+:\d+$/, ''))) continue; n++; assert(T.p[i][0].some(f => at.get(r)?.has(f[2])), x[0] + ': ' + r); }
  assert(n > 100, 'Zusatzstellen: ' + n);
  const wer = (b, cv, s) => (T.r[b][cv] || []).filter(([x]) => x === s).map(([, i]) => (window.PERSONS_DAHPN[i] || []).map(x => x[0]).join(' / ')).join();
  assert.match(wer('I Chronicles', '2:18', 3612), /Sohn des Hesron/); assert.match(wer('Numbers', '13:6', 3612), /Jefunne/);
  assert.match(wer('Nehemiah', '1:1', 5166), /Mundschenk/);
});

test('Person und Volk/Stamm: Hinweis nur, wo die Quelle beides zusammen zählt', () => {
  const art = (s, n) => T.p.filter(p => p[0].some(f => f[2] === s && f[1].startsWith(n))).map(p => P.volkArt(p, s)).filter(Boolean);
  assert.deepEqual(art(3478, 'Israel'), ['Person und Volk zusammen gezählt']);
  assert.deepEqual(art(3063, 'Judah'), ['Person, Stamm und Königreich zusammen gezählt']);
  for (const [s, n] of [[7205, 'Reuben'], [8095, 'Simeon'], [3878, 'Levi'], [5321, 'Naphtali'], [1410, 'Gad'], [836, 'Asher'], [3485, 'Issachar'], [2074, 'Zebulun'], [3130, 'Joseph'], [1144, 'Benjamin'], [4519, 'Manasseh']]) assert.deepEqual(art(s, n), ['Person und Stamm zusammen gezählt'], n); // je genau einmal: nicht beim Propheten Gad oder König Menasche
  assert.deepEqual(art(6215, 'Esau'), []); assert.deepEqual(art(1835, 'Dan'), []);
});
