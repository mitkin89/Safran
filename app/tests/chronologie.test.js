'use strict';
// Zeitleiste: Daten lückenlos und in der richtigen Reihenfolge, Verse vorhanden, Verweise auf Karte und COS gültig
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), ROOT = path.join(__dirname, '..');
const w = {}; for (const f of ['chronologie-data.js', 'chronologie-verweise.js', 'library-chronologie.js', 'map/places.js', 'anet-data.js', 'vfv-bilder.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w);
const D = w.CHRONOLOGIE, C = w.LibraryChronologie, SHAPE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/ownlinks/tanakh_shape.json'), 'utf8'));
test('Einträge: Kennung einmalig, Felder vollständig, jeder Balken und jedes Ereignis liegt in einem Abschnitt', () => {
  assert.equal(new Set(D.it.map(x => x[0])).size, D.it.length);
  for (const it of D.it) {
    assert.equal(it.length, 12, it[0]); for (const i of [4, 5, 6, 9, 10]) assert.ok(it[i], it[0] + ' ' + i);
    assert.ok(it[1] === 'e' || D.lanes[it[1]], it[0]); if (it[1] !== 'e') assert.ok(it[2] > it[3], it[0]);
    const n = D.sec.filter(s => it[2] <= s[4] && (it[2] > s[5] || s[0] === 'exil' && it[2] >= s[5]) && (it[1] === 'e' || s[8].includes(it[1]))).length; assert.ok(n >= 1, 'nicht sichtbar: ' + it[0]); if (it[1] !== 'e') assert.equal(n, 1, it[0]);
    assert.doesNotMatch(it[9], /Chr\.|Christ/); assert.doesNotMatch(it[10], /Christ/);
  }
});
test('Verse gibt es wirklich (hebräische Zählung)', () => {
  for (const it of D.it) for (const r of it[8]) { const { book, ch, v } = C.parse(r); assert.ok(SHAPE[book], r); assert.ok(v >= 1 && v <= SHAPE[book][ch - 1], `${it[0]}: ${r}`); assert.doesNotMatch(C.refLabel(r, true), /undefined/); }
});
test('Könige folgen ohne Lücke aufeinander', () => {
  for (const [k, from, to] of [['j', 931, 586], ['i', 931, 722], ['k', 1042, 931]]) { const l = D.it.filter(x => x[1] === k); let at = from; for (const x of l) { assert.equal(x[2], at, x[0]); at = x[3]; } assert.equal(at, to); }
});
test('Orte und Umwelttexte sind vorhanden', () => {
  for (const it of D.it) { const x = it[11]; if (x.p) { const [n, lon] = x.p.split('|'); assert.ok(w.BMAP.places.some(p => p[0] === n && String(p[2]).startsWith(lon)), x.p); } if (x.c) assert.ok(w.ANET_DATA.docs[x.c], x.c); }
});
test('Balken überdecken sich nicht, auch wenn Könige nur Tage regierten', () => {
  for (const s of D.sec) for (const k of s[8]) { const bars = C.pack(D.it.filter(x => x[1] === k && x[2] <= s[4] && x[2] > s[5]), v => (s[4] - v) * s[6], 19, 'jikr'.includes(k)), by = {}; for (const b of bars) { assert.ok(b.top >= (by[b.c] || 0) - 1e-6, b.it[0]); by[b.c] = b.top + b.h; } }
});
test('zum offenen Kapitel wird der passende Eintrag gewählt', () => {
  assert.equal(C.forChapter(D.it, 'II Kings', 18)[0], 'sanherib-e'); assert.equal(C.forChapter(D.it, 'II Kings', 25)[2] <= 588, true); assert.equal(C.forChapter(D.it, 'Genesis', 13)[0], 'awraham'); assert.equal(C.forChapter(D.it, 'Psalms', 3), null);
});

test('Funde: Bild, Verse, Umwelttext und zugehörige Einträge vorhanden, Bogen der kleinen Bilder vollständig, nichts überdeckt sich', () => {
  const pics = new Set(Object.values(w.VFV_BILDER).flatMap(b => Object.values(b).flat()).map(p => p.f)), ids = new Set(D.it.map(x => x[0]));
  assert.equal(new Set([...ids, ...D.fu.map(x => x[0])]).size, ids.size + D.fu.length);
  for (const it of D.fu) {
    const x = it[11]; assert.equal(it.length, 12, it[0]); assert.equal(it[1], 'f'); for (const i of [4, 5, 6, 7, 9, 10]) assert.ok(it[i], it[0] + ' ' + i); assert.ok(pics.has(x.b + '.jpg'), x.b);
    for (const r of it[8]) { const { book, ch, v } = C.parse(r); assert.ok(v >= 1 && v <= SHAPE[book][ch - 1], r); } if (x.c) assert.ok(w.ANET_DATA.docs[x.c], x.c); for (const z of x.zu || []) assert.ok(ids.has(z), z);
    if (x.a) assert.ok(x.a >= it[2] && it[2] >= x.z, it[0]); assert.doesNotMatch(it[9] + it[10], /Christ|Chr\./);
    assert.equal(D.sec.filter(s => it[2] <= s[4] && (it[2] > s[5] || s[0] === 'exil' && it[2] >= s[5])).length, 1, it[0]);
  }
  const j = fs.readFileSync(path.join(ROOT, 'vfv-bilder/funde-zeitleiste.jpg')); let i = 2; while (!(j[i + 1] >= 0xc0 && j[i + 1] <= 0xc2)) i += 2 + j.readUInt16BE(i + 2); assert.equal(j.readUInt16BE(i + 5), Math.ceil(D.fu.length / 8) * 88, 'tools/zeitleiste/funde.py laufen lassen');
  for (const n of [1, 2]) for (const s of D.sec) { const by = {}; for (const b of C.packFinds(D.fu.filter(x => x[2] <= s[4] && x[2] > s[5]), v => (s[4] - v) * s[6], 36, n)) { assert.ok(b.top >= (by[b.c] ?? -99)); by[b.c] = b.top + 36; } }
});
test('Zur selben Zeit: Zeitgenossen aus den anderen Spalten, jeder nur einmal, Nachfolger nicht', () => {
  const of = id => Object.fromEntries(Object.entries(C.sameTime(D, D.it.find(x => x[0] === id))).map(([k, l]) => [k, l.map(x => x[0])]));
  assert.deepEqual(of('jerowam1'), { j: ['rechawam', 'awijam', 'asa'], g: ['schischak'] }); assert.deepEqual(of('chiskijahu').j, undefined); assert.deepEqual(of('achas'), of('achas2'));
  assert.deepEqual(of('jehu-e').j, ['jehoram-j', 'achasja-j', 'atalja'].filter(x => of('jehu-e').j.includes(x))); assert.ok(of('sanherib-e').j.includes('chiskijahu')); assert.deepEqual(of('awraham'), {});
});
test('Verweise: Abschnitte der Gliederung gefunden, Lexikonartikel stimmen mit dem Stichwort überein, Themen vorhanden', () => {
  const V = w.CHRONOLOGIE_VERWEISE, ids = new Set(D.it.map(x => x[0])), z = require('node:zlib'), O = {}, T = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'register-themen.js'), 'utf8'))(T);
  const heads = Object.fromEntries(Object.entries(V.dict).map(([k, f]) => [k, JSON.parse(z.gunzipSync(fs.readFileSync(path.join(ROOT, `bundled/dict/${f}.json.gz`)))).heads]));
  for (const [id, l] of Object.entries(V.lx)) { assert.ok(ids.has(id), id); for (const [d, k, h] of l) assert.equal(heads[d][k][0], h, id); }
  for (const [id, s] of Object.entries(V.th)) assert.ok(ids.has(id) && T.REGISTER_THEMEN.some(x => x[0] === s), id);
  for (const [id, l] of Object.entries(V.gl)) for (const r of l) { O[r[0]] ||= JSON.parse(fs.readFileSync(path.join(ROOT, `outlines/${r[0]}.json`), 'utf8')); const n = C.outlineItems([r], O); assert.ok(ids.has(id) && n.length, `${id}: ${r}`); for (const [, i] of n) assert.ok(i.text_de && i.text, id); }
  assert.deepEqual(C.outlineItems(V.gl.jerowam1, O).map(x => x[1].ref), ['12:1-19', '12:20-24', '12:25-33', '13:1-10', '13:11-34', '14:1-20']);
});
