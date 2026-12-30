'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const app = path.join(__dirname, '..'), w = {}; w.window = w; vm.createContext(w);
for (const f of ['register-data.js', 'oshb-lemmas.js', 'bacher-rabbis-data.js', 'rabbis-data.js', 'map/places.js', 'library-register.js']) vm.runInContext(fs.readFileSync(path.join(app, f), 'utf8'), w);
const R = w.REGISTER, dic = {}, d = id => dic[id] ||= JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, 'bundled/dict', id + '.json.gz'))));
const ix = w.LibraryRegister.index(R), id = k => ix.id.get(k);

test('Register: Kennungen eindeutig und dauerhaft vergeben', () => {
  assert.equal(new Set(R.map(n => n[0])).size, R.length);
  const fest = new Set(fs.readFileSync(path.join(app, 'tools/register/kennungen.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t')[0]));
  for (const n of R) { assert.match(n[0], /^[pod]:[a-z0-9-]+$/); assert.ok(fest.has(n[0]), n[0]); }
});
test('Register: jeder Verweis trifft das genannte Stichwort', () => {
  const HB = { 1: '400f4b85d271', 2: '81da38b78f57', 3: 'f8c81259efeb' };
  for (const n of R) {
    const o = n[3];
    if (o.e) assert.equal(d('0a08d56b8c91').heads[o.e[0]][0], n[1]);
    for (const [k, h] of o.j || []) { assert.equal(d('4c0e72b934f4').heads[k][0], h); assert.ok(!/noch geschützt/.test(d('4c0e72b934f4').html[k].slice(0, 700)), 'geschützt: ' + h); }
    for (const [v, k, h] of o.h || []) assert.equal(d(HB[v]).heads[k][0], h);
    for (const [k, h] of o.k || []) assert.equal(d('a165571fb5cb').heads[k][0], h);
    for (const [k, h] of o.w || []) assert.equal(d('1642ad43f5b7').heads[k][0], h);
    if (o.b != null) assert.ok(w.BACHER_RABBIS.p[o.b]); if (o.r != null) assert.ok(w.RABBIS[o.r]);
    if (o.l != null) assert.ok(w.OSHB_LEMMAS[o.l]); if (o.p != null) assert.ok(w.BMAP.places[o.p]);
  }
});
test('Register: ein Artikel, ein Bacher-Kapitel, ein Gelehrter gehört nur zu einem Eintrag', () => {
  const seen = new Set();
  for (const n of R) for (const k of [...(n[3].e || []).map(x => 'e' + x), ...(n[3].j || []).map(x => 'j' + x[0]), ...(n[3].h || []).map(x => 'h' + x[0] + ':' + x[1]), n[3].b != null && 'b' + n[3].b, n[3].r != null && 'r' + n[3].r].filter(Boolean)) { assert.ok(!seen.has(k), n[0] + ' ' + k); seen.add(k); }
});
test('Register: bekannte Zuordnungen', () => {
  const rab = k => w.RABBIS[id(k)[3].r][0];
  assert.equal(rab('p:akiba'), 'rabbi-akiva'); assert.equal(rab('p:abba-rab'), 'rav'); assert.equal(rab('p:gamliel-ii'), 'rabban-gamliel');
  assert.equal(w.BMAP.places[id('o:hebron')[3].p][0], 'Hebron');
  assert.equal(w.OSHB_LEMMAS[id('p:mirjam')[3].l][0].replace(/[^א-ת]/g, ''), 'מרים');
  // der Prophet Samuel und der Amoräer Samuel bleiben getrennt
  const s = R.filter(n => n[1] === 'Samuel'); assert.ok(s.length >= 2); assert.ok(!s.some(n => (n[3].h || []).length > 1));
  // kein christlicher Bezug
  assert.ok(!R.some(n => /^(Jesus|Johannes der|Apostel|Christentum)/.test(n[1])));
});
test('Register: voller Gelehrtenname aus dem Textzusammenhang', () => {
  const L = w.LibraryRegister, t = 'אמר רבי יהודה בן בתירא משום רבן גמליאל וחכמים'.split(' ');
  for (const i of [1, 2, 4]) assert.equal(L.nameAt(t, i), 'רבי יהודה בנ בתירא', String(i));
  assert.equal(L.nameAt(t, 6), 'רבנ גמליאל');
  assert.equal(L.nameKey("ר' עקיבה"), L.nameKey('רבי עקיבא'));
});
test('Register: bloßer Name führt zum gewöhnlich gemeinten Gelehrten, ohne fremde Vatersnamen', () => {
  const m = h => { const L = w.LibraryRegister; return ix.meist.get((/^רבי .|^רבן /.test(h) ? 'y' : /^רב ./.test(h) ? 'b' : /^רבי?$/.test(h) ? h : '') + L.nameKey(h))?.[0]; };
  assert.equal(m('רבי אליעזר'), 'p:elieser-ben-hyrkanos'); assert.equal(m('רב'), 'p:abba-rab'); assert.equal(m('רבי'), 'p:jehuda-ha-nassi'); assert.equal(m('רב יהודה'), 'p:jehuda-bar-ezechiel');
  assert.ok(!(ix.name.get(w.LibraryRegister.nameKey('רבי אלעזר')) || []).some(n => / ben /.test(n[1])));
});
test('Register: Dinge hängen am richtigen Bibelwort und an mehreren Wörtern', () => {
  const he = k => [id(k)[3].l, ...(id(k)[3].m || [])].map(x => w.OSHB_LEMMAS[x][0].normalize('NFD').replace(/[^א-ת]/g, ''));
  assert.ok(he('d:kleidung').includes('בגד') && he('d:kleidung').includes('שמלה'));
  assert.ok(ix.l.get(id('d:altar')[3].l).some(n => n[0] === 'd:altar'));
  for (const n of R) if (n[3].m) for (const l of n[3].m) assert.ok(w.OSHB_LEMMAS[l], n[0]);
  assert.ok(!(ix.he.get('שמואל') || []).some(n => n[0][0] === 'd'));
  assert.equal(w.RABBIS[id('p:samuel-b-nachman')[3].r][0], 'rabbi-shmuel-b-nahmani');
});
test('Register: Bachers Kapitel und Sefarias Zeitangabe widersprechen sich nie (Tannait/Amoräer)', () => {
  for (const n of R) if (n[3].b != null && n[3].r != null) { const g = w.RABBIS[n[3].r][3], b = w.BACHER_RABBIS.p[n[3].b][1]; if (g && g !== 'TA') assert.equal(b === 'T', /^[TZ]/.test(g), n[0]); }
});
test('Register: Jüdisches Lexikon am richtigen Eintrag', () => {
  const j = l => (ix.l.get(l) || []).flatMap(n => (n[3].j || []).map(x => x[1]));
  assert.ok(j('530').includes('Glaube')); assert.ok(j('7676').includes('Sabbat'));
  assert.ok(id('p:raschi')[3].j); assert.ok(id('p:akiba')[3].j.some(x => x[1] === 'Akiba ben Josef'));
  const alle = R.flatMap(n => (n[3].j || []).map(x => x[1])); assert.ok(alle.length > 1800);
  assert.ok(!alle.some(h => /^(Jesus|Golgata|Menschensohn|Gottessohn|Heiliger Geist|Nazarener|Tolĕdot Jeschu|Paulus|Christ)/.test(h)));
});
