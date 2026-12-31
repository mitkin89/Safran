'use strict';
// Zeitleiste: Daten lückenlos und in der richtigen Reihenfolge, Verse vorhanden, Verweise auf Karte und COS gültig
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), ROOT = path.join(__dirname, '..');
const w = {}; for (const f of ['chronologie-data.js', 'chronologie-spaet.js', 'chronologie-verweise.js', 'library-chronologie.js', 'map/places.js', 'anet-data.js', 'vfv-bilder.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w);
const D = w.CHRONOLOGIE, SPAET = new Set(D.neu.map(x => x[0])), C = w.LibraryChronologie, SHAPE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/ownlinks/tanakh_shape.json'), 'utf8'));
test('Einträge: Kennung einmalig, Felder vollständig, jeder Balken und jedes Ereignis liegt in einem Abschnitt', () => {
  assert.equal(new Set(D.it.map(x => x[0])).size, D.it.length);
  for (const it of D.it) {
    assert.equal(it.length, 12, it[0]); for (const i of [4, 5, 6, 9, 10]) assert.ok(it[i], it[0] + ' ' + i);
    assert.ok(it[1] === 'e' || D.lanes[it[1]], it[0]); if (it[1] !== 'e') assert.ok(it[2] > it[3], it[0]);
    const n = D.sec.filter(s => it[2] <= s[4] && it[2] > s[5] && (it[1] === 'e' || s[8].includes(it[1]))).length; assert.ok(n >= 1, 'nicht sichtbar: ' + it[0]); if (it[1] !== 'e') assert.equal(n, 1, it[0]);
    assert.doesNotMatch(it[4] + it[9], /Chr\./); if (!SPAET.has(it[0])) assert.doesNotMatch(it[9] + it[10], /Christ/); // Christentum nur im zweiten Teil
  }
});
test('Verse gibt es wirklich (hebräische Zählung)', () => {
  for (const it of D.it) for (const r of it[8]) { const { book, ch, v } = C.parse(r); if (SPAET.has(it[0]) && !SHAPE[book]) continue; assert.ok(SHAPE[book], r); assert.ok(v >= 1 && v <= SHAPE[book][ch - 1], `${it[0]}: ${r}`); assert.doesNotMatch(C.refLabel(r, true), /undefined/); }
});
test('Könige folgen ohne Lücke aufeinander', () => {
  for (const [k, from, to] of [['j', 931, 586], ['i', 931, 722], ['k', 1042, 931]]) { const l = D.it.filter(x => x[1] === k); let at = from; for (const x of l) { assert.equal(x[2], at, x[0]); at = x[3]; } assert.equal(at, to); }
});
test('Orte und Umwelttexte sind vorhanden', () => {
  for (const it of D.it) { const x = it[11]; if (x.p) { const [n, lon] = x.p.split('|'); assert.ok(w.BMAP.places.some(p => p[0] === n && String(p[2]).startsWith(lon)), x.p); } if (x.c) assert.ok(w.ANET_DATA.docs[x.c], x.c); }
});
test('Balken überdecken sich nicht, auch wenn Könige nur Tage regierten', () => {
  for (const s of D.sec) for (const k of s[8]) { const bars = C.pack(D.it.filter(x => x[1] === k && x[2] <= s[4] && x[2] > s[5]), v => (s[4] - v) * s[6], 19, ['j', 'i', 'k', 'r', 'ho', 'ha', 'gs', 'gp'].includes(k)), by = {}; for (const b of bars) { assert.ok(b.top >= (by[b.c] || 0) - 1e-6, b.it[0]); by[b.c] = b.top + b.h; } }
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
    assert.equal(D.sec.filter(s => it[2] <= s[4] && it[2] > s[5]).length, 1, it[0]);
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
test('Datierte Worte: Der Vers nennt wirklich ein Jahr, liegt auf dem Balken des Propheten und steht beim richtigen König', () => {
  const ohne = s => String(s).replace(/<[^>]+>/g, '').normalize('NFD').replace(/[\u0591-\u05c7]/g, ''), T = {};
  for (const x of D.wo) {
    const { book, ch, v } = C.parse(x[3]); if (!T[book]) { const dir = path.join(ROOT, 'bundled/own', book, 'he'), j = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find(f => /OSHB, mit/.test(f))), 'utf8')); T[book] = j.text || j; }
    if (x[3] !== 'Haggai 2:1') assert.match(ohne(T[book][ch - 1][v - 1]), /שנה|שנת|בראשית/, x[3]); for (const i of [2, 4, 5, 6]) assert.ok(x[i], x[3]);
    const it = D.it.find(i => i[0] === x[0]); assert.ok(it && it[1] === 'p' && x[1] <= it[2] && x[1] >= it[3], x[3]);
  }
  const of = id => C.words(D, D.it.find(x => x[0] === id)).map(x => x[3]);
  assert.deepEqual(of('jehojakim').filter(r => /^Jer/.test(r)).length, 6); assert.deepEqual(of('achas'), ['Isaiah 14:28']); assert.deepEqual(of('usija'), ['Isaiah 6:1']); assert.ok(!of('chiskijahu').includes('Isaiah 14:28')); assert.equal(of('jecheskel1').length, 13); assert.equal(of('darius').length, 6); assert.deepEqual(of('jehojachin'), []);
});
test('Rückweg: Registereinträge vorhanden, gleiche Namen unterscheidbar', () => {
  const V = w.CHRONOLOGIE_VERWEISE, R = {}, T = {}, ids = new Set(D.it.map(x => x[0])); new Function('window', fs.readFileSync(path.join(ROOT, 'register-data.js'), 'utf8'))(R); new Function('window', fs.readFileSync(path.join(ROOT, 'register-themen.js'), 'utf8'))(T);
  const reg = new Set([...R.REGISTER.map(x => x[0]), ...T.REGISTER_THEMEN.map(x => 't:' + x[0])]);
  for (const l of Object.values(V.lm)) { assert.ok(l.length); for (const n of l) assert.ok(V.rg[n], n); }
  for (const [n, l] of Object.entries(V.rg)) { assert.ok(reg.has(n), n); for (const i of [1, 2, 3]) assert.equal(new Set(l.map(x => x[i])).size, l.length, n); for (const x of l) assert.ok(ids.has(x[0]), n); }
});
test('Zweiter Teil: Abschnitte schließen an, Jahre und Zusatz stimmen überein, Quelle und Stellen vorhanden, Geonim ohne Lücke', () => {
  const G = require('../refs-de.js'), own = {}, text = t => own[t] ||= (() => { const d = path.join(ROOT, 'bundled/own', t, 'de'), j = JSON.parse(fs.readFileSync(path.join(d, fs.readdirSync(d)[0]), 'utf8')); return j.text || j; })();
  for (let i = 1; i < D.sec.length; i++) if (D.sec[i][4] <= 430) assert.equal(D.sec[i][4], D.sec[i - 1][5], D.sec[i][0]);
  for (const it of D.neu) {
    assert.ok(it[7] && it[11].ej, it[0]); assert.match(it[4], / [vn]\.$/, it[0]); if (it[2] < 0 && it[3] < 0) assert.match(it[4], /n\.$/, it[0]); if (it[1] !== 'e' && it[3] >= 0 && !it[0].endsWith('-2') && !/n\.$/.test(it[4])) assert.match(it[4], /v\.$/, it[0]);
    const s = D.sec.find(s => it[2] <= s[4] && it[2] > s[5]); if (it[1] !== 'e') assert.ok(it[3] >= s[5], it[0] + ' ragt aus dem Abschnitt');
    for (const r of it[8]) {
      const m = /^(.*?) (\d+)(?::(\d+))?(?::(\d+))?$/.exec(r); if (!m) { assert.match(r, /^[A-Z][A-Za-z ]+ \d+[ab]$/, r); assert.ok(G.TRAKTAT[r.replace(/ \d+[ab]$/, '')], r); continue; }
      if (/^The Book of Maccabees/.test(m[1])) assert.notEqual(text(m[1])[m[2] - 1]?.[m[3] - 1], undefined, r); if (/of the Jews$/.test(m[1])) assert.ok(text(m[1])[''][m[2] - 1]?.[m[3] - 1]?.[m[4] - 1], r);
    }
  }
  for (const [k, to] of [['gs', 836], ['gp', 1038]]) { const l = D.neu.filter(x => x[1] === k); let at = l[0][2]; for (const x of l) { if (-at >= to) break; assert.equal(x[2], at, x[0]); at = x[3]; } }
  const of = id => Object.fromEntries(Object.entries(C.sameTime(D, D.it.find(x => x[0] === id))).map(([k, l]) => [k, l.map(x => x[0])]));
  assert.ok(of('kreuzigung').ha.includes('pilatus')); assert.ok(of('jannai').ge.includes('schimon-schetach')); assert.equal(C.refLabel('Shabbat 21b', false), 'Shabbat 21b');
});
test('Jeder biblische König hat auch die Jahre der Judaica, höchstens 26 Jahre neben Kitchen', () => {
  const l = D.it.filter(x => 'jik'.includes(x[1])); assert.deepEqual(Object.keys(D.ej).sort(), l.map(x => x[0]).sort());
  for (const x of l) if (x[0] !== 'achas2') assert.ok(Math.abs(+/\d{3,4}/.exec(D.ej[x[0]])[0] - x[2]) <= 26, x[0]);
});
test('Personenkarte: jede Verbindung führt zur richtigen Person, Gleichnamige bleiben getrennt', () => {
  const V = w.CHRONOLOGIE_VERWEISE, P = {}; for (const f of ['tipnr-data.js', 'oshb-lemmas.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(P);
  for (const [id, [i, key, ref, name]] of Object.entries(V.ps)) { assert.ok(D.it.some(x => x[0] === id), id); const { book, ch, v } = C.parse(ref); assert.ok(P.TIPNR.r[book][ch + ':' + v].some(x => x[1] === i && x[0] === parseInt(key, 10)), id); assert.ok(P.TIPNR.p[i][0].some(f => f[1] === name), id); assert.ok(!P.TIPNR.r[book][ch + ':' + v].some(x => x[1] !== i && x[0] === parseInt(key, 10)), id + ': zwei Gleichnamige in ' + ref); assert.ok(P.OSHB_LEMMAS[key], id); }
  const vater = id => P.TIPNR.p[V.ps[id][0]][2].map(x => P.TIPNR.p[[].concat(x)[0]][0][0][1]); assert.ok(vater('jehoram-i').includes('Ahab')); assert.ok(vater('jehoram-j').includes('Jehoshaphat')); assert.ok(vater('joasch-i').includes('Jehoahaz')); assert.ok(vater('joasch-j').includes('Ahaziah')); assert.ok(vater('nadaw').includes('Jeroboam'));
  assert.notEqual(V.ps.jerowam1[0], V.ps.jerowam2[0]); assert.equal(V.ps.achas[0], V.ps.achas2[0]);
});
test('Teilen: Link und Lesen passen zusammen, Kennungen sind eindeutig und linktauglich', () => {
  const ids = [...D.sec, ...D.it, ...D.fu].map(x => x[0]); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) { assert.match(id, /^[\w-]+$/); assert.equal(C.fromHash(C.hash(id)), id); }
  assert.equal(C.fromHash(C.hash('')), ''); assert.equal(C.fromHash('#Genesis_12:6'), null); assert.equal(C.fromHash(''), null);
});
test('Gelehrte: Bachers Kapitel, Lehrer und Schüler, Generationen und Rückweg stimmen', () => {
  const V = w.CHRONOLOGIE_VERWEISE, P = {}, ids = new Set(D.it.map(x => x[0])), O = {}; for (const f of ['rabbis-data.js', 'bacher-rabbis-data.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(P);
  const slugs = new Map(P.RABBIS.map(r => [r[0], r]));
  for (const [id, R] of Object.entries(V.rb)) {
    assert.ok(ids.has(id), id); if (R.r) assert.equal(slugs.get(R.r)[3], R.g, id); for (const b of R.b) assert.ok(P.BACHER_RABBIS.p[b], id);
    for (const [ref] of R.B) { const m = /^(.*) (\d+):(\d+)$/.exec(ref); O[m[1]] ||= JSON.parse(fs.readFileSync(path.join(ROOT, `outlines/${m[1]}.json`), 'utf8')); assert.ok(O[m[1]].sections.some(s => s.items.some(i => i.ref.startsWith(m[2] + ':'))), ref); }
    for (const p of [...R.L, ...R.S]) { assert.ok(p[0] && p[1] && p[2] && slugs.has(p[5]), id); if (p[3]) assert.ok(ids.has(p[3]), p[3]); }
  }
  assert.ok(V.rb.meir.L.some(p => p[3] === 'akiwa')); assert.ok(V.rb.akiwa.L.some(p => p[3] === 'elieser')); assert.equal(V.bk['Agada der Tannaiten'][23], 'akiwa'); assert.equal(V.bk['Agada der babylonischen Amoräer'][4], 'raw');
  const g = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'TA', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8'].map(x => V.gen[x]); for (let i = 1; i < g.length; i++) assert.ok(g[i] < g[i - 1], 'Reihenfolge ' + i);
  for (const b of Object.values(V.bk)) for (const x of Object.values(b)) assert.ok(ids.has(x) || V.gen[x.replace('gen-', '')] != null, x);
});
test('Karte: Orte und Wege der Zeitleiste gibt es wirklich, Fundorte nur bei Funden', () => {
  const m = {}; for (const f of ['chronologie-karte.js', 'map/routes.js', 'map/wege-kitchen.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(m);
  const all = new Map([...D.it, ...D.fu].map(x => [x[0], x])), wege = new Set(m.BROUTES.map(r => r.id));
  for (const [id, k] of Object.entries(m.CHRONOLOGIE_KARTE)) {
    assert.ok(all.has(id), id); assert.ok(k.o.length, id);
    for (const [key, de, en, , f] of k.o) {
      assert.ok(de && en, id); if (f) assert.equal(all.get(id)[1], 'f', id);
      if (typeof key === 'string') { const [n, lon] = key.split('|'); assert.ok(lon && w.BMAP.places.some(p => p[0] === n && String(p[2]).startsWith(lon)), `${id}: ${key}`); } else assert.ok(key[0] > 5 && key[0] < 60 && key[1] > 10 && key[1] < 55, id);
    }
    for (const r of k.r || []) assert.ok(wege.has(r), `${id}: Weg ${r}`);
  }
});
test('Neue Abschnitte: keine Strecke von mehr als 60 Jahren ohne Ereignis ab den Makkabäern, bis zu den Geonim', () => {
  const l = D.it.filter(x => x[1] === 'e' && x[2] <= 167).map(x => x[2]).sort((a, b) => b - a); for (let i = 1; i < l.length; i++) assert.ok(l[i - 1] - l[i] <= 60, `${l[i - 1]} bis ${l[i]}`);
});
test('Archäologische Perioden: lückenlos nach Sergi, Tabelle 1', () => {
  const ids = new Set([...D.it, ...D.fu].map(x => x[0]));
  assert.deepEqual(D.ar.map(x => x[4]), ['ca. 1950–1600', 'ca. 1600–1400', 'ca. 1400–1300', 'ca. 1300–1200', 'ca. 1200–1100', 'ca. 1100–1000/980', 'ca. 1000/980–900', 'ca. 900–800/780', 'ca. 800/780–700/680', 'ca. 700/680–550']);
  D.ar.forEach((x, i) => { assert.ok(!ids.has(x[0]), x[0]); assert.ok(x[2] > x[3] && x[5] && x[6] && x[7] && x[9] && x[10]); if (i) { assert.equal(x[2], D.ar[i - 1][3]); assert.deepEqual(x[11].v, D.ar[i - 1][11].z); } });
});

test('Waagerecht: Texte in einer Zeile überlappen sich nicht', () => {
  const l = C.packRows([{ a: 0, z: 80 }, { a: 10, z: 60 }, { a: 90, z: 120 }, { a: 100, z: 130 }]); assert.deepEqual(l.map(x => x.row), [0, 1, 0, 1]); assert.ok(l.every(x => x.rows === 2));
});

test('Gliederung und Karte: zu einem Abschnitt gehört der passende Eintrag', () => {
  const z = (b, r, bis, st) => C.forSection(D, w.CHRONOLOGIE_VERWEISE, b, r, bis, st), id = (...a) => z(...a)?.id;
  assert.deepEqual([z('Jeremiah', '26:1-6').wann, z('Jeremiah', '26:1-6').genau], ['um 609/608', true]); // datiertes Wort
  assert.equal(id('Jeremiah', '26:7–24'), 'jehojakim'); assert.equal(id('Micah', '1:1-9'), 'micha');
  assert.equal(id('II Kings', '25:8-21'), 'zerstoerung'); assert.equal(id('II Kings', '18:1-8'), 'chiskijahu'); assert.equal(id('Isaiah', '7:1-17'), 'krieg-aram');
  assert.equal(z('Genesis', '29:1-9').genau, false); assert.equal(z('Judges', '17'), null); assert.equal(z('Leviticus', '1'), null);
  assert.equal(id('The Book of Maccabees I', '4:35', '5:1'), 'chanukka'); assert.equal(id('The Antiquities of the Jews', '14:4', '', 2), 'pompejus');
  for (const b of C.ZEITBUCH) for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'outlines', b + '.json'), 'utf8')).sections) for (const i of s.items) { const x = z(b, i.ref); assert.ok(!x || !['jesus', 'kreuzigung', 'jakobus'].includes(x.id)); }
});

test('Sprungfeld: Einträge der Zeitleiste zu einem Namen in jeder Schreibung', () => {
  const { fold } = require('../dict-schreibung.js'), ids = q => C.nameHits(D, q, fold).map(x => x[0][0]);
  for (const q of ['joschua', 'Josua', 'Joshua', 'Jehoschua', 'יהושע']) assert.ok(ids(q).includes('jehoschua') && ids(q).includes('einzug'), q);
  assert.equal(ids('joschua')[0], 'jehoschua'); assert.ok(ids('Jericho').includes('f-jericho'));
  assert.deepEqual(ids('der'), []); assert.deepEqual(ids('jo'), []);
  const top = C.nameTop(C.nameHits(D, 'joschua', fold), 4).map(x => x[0]); assert.equal(top.length, 4); assert.ok(top.some(x => x[0] === 'einzug'));
});

test('Karte: jeder Weg gehört zu einem Eintrag der Zeitleiste', () => {
  const x = {}; for (const f of ['map/routes.js', 'chronologie-karte.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(x);
  const ids = new Set([...D.it, ...D.fu].map(i => i[0])), R = new Set(x.BROUTES.map(r => r.id)), auf = new Set(Object.values(x.CHRONOLOGIE_KARTE).flatMap(k => k.r || []));
  for (const [id, l] of Object.entries(x.CHRONOLOGIE_WEGE)) { assert.ok(ids.has(id), id); for (const r of l) { assert.ok(R.has(r), r); auf.add(r); } }
  assert.deepEqual([...R].filter(r => !auf.has(r)), []); assert.ok(x.CHRONOLOGIE_WEGE.david.includes('085'));
});
