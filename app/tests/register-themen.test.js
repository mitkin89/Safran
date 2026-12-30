'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const app = path.join(__dirname, '..'), names = require('../themen-de.json');
function world(topics) {
  const w = { I18N: { lang: 'de', t: (s, n) => String(s).replace('{}', n) }, loadScript: async (_f, ready) => ready() }; w.window = w; if (topics) w.topics = topics; vm.createContext(w);
  for (const f of ['register-data.js', 'register-themen.js', 'oshb-lemmas.js', 'rabbis-data.js', 'library-register.js']) vm.runInContext(fs.readFileSync(path.join(app, f), 'utf8'), w);
  return w;
}
const w = world({ list: async () => [{ s: 'aaron', n: 5 }, { s: 'shabbat', n: 9 }, { s: 'moav', n: 2 }, { s: 'rabbi-akiva', n: 7 }, { s: 'blood', n: 3 }] }), J = x => JSON.parse(JSON.stringify(x));
test('Themen: jede Zuordnung trifft ein Thema, einen Registereintrag und Grundformen', () => {
  const id = new Set(w.REGISTER.map(n => n[0])), seen = new Set();
  assert.ok(w.REGISTER_THEMEN.length > 1300);
  const extra = new Set([...fs.readFileSync(path.join(app, 'tools/register/themen-siehe.txt'), 'utf8').matchAll(/^([^#\n].*?)\+[je123]\//gm)].map(m => m[1]));
  for (const [slug, de, , , reg, lems, rel] of w.REGISTER_THEMEN) {
    assert.ok(!seen.has(slug), slug); seen.add(slug); assert.equal(de, names[slug]); assert.ok(reg || lems.length || rel?.length || extra.has(slug), slug);
    if (reg) assert.ok(id.has(reg), slug + ' ' + reg); for (const l of lems) assert.ok(w.OSHB_LEMMAS[l], slug + ' ' + l);
  }
});
test('Themen: geprüfte Zuordnungen, Verwechslungen ausgeschlossen', () => {
  const of = s => w.REGISTER_THEMEN.find(x => x[0] === s);
  assert.equal(of('shabbat')[4], 'd:sabbath'); assert.equal(of('aaron')[4], 'p:aaron'); assert.equal(of('levi')[4], 'p:levi-3'); assert.deepEqual(J(of('elijah')[5]), ['452']);
  assert.equal(of('isaac-luria')[4], 'p:luria-isaak-ben-salomo'); assert.equal(of('mordechai1'), undefined); assert.ok(!of('ir'));
});
test('Themen: am Wort, am Eintrag und von der Themenseite zurück; ohne eingerichtete Themen nichts', async () => {
  const L = w.LibraryRegister; await L.load(); const topics = n => J(L.links(n).filter(l => l.topic).map(l => l.topic));
  const lem = l => L.forWord({ lemma: l }).flatMap(topics);
  assert.ok(lem('175').includes('aaron')); assert.ok(lem('7676').includes('shabbat')); assert.ok(lem('1818').includes('blood'));
  assert.deepEqual(topics(L.byId('d:sabbath')), ['shabbat']); assert.match(L.links(L.byId('d:sabbath')).find(l => l.topic).label, /^Thema \(9\)$/);
  assert.deepEqual(topics(L.byId('p:akiba')), ['rabbi-akiva']); assert.deepEqual(topics(L.byId('p:eva')), []); assert.ok(L.hasTopic('rabbi-akiva')); assert.ok(!L.hasTopic('eve'));
  // עם ist in rabbinischen Texten meist „mit“, nicht „Volk“
  assert.ok(!L.forWord({ he: 'עם' }).some(n => n[0] === 't:peoples'));
  w.offline = { dictList: async () => ({ list: [{ id: '0a08d56b8c91', name: 'EJ' }] }) };
  const back = J((await L.topicLinks('aaron')).map(l => l.label)); assert.ok(back.includes('Encyclopaedia Judaica') && back.includes('Wortkarte')); assert.ok(!back.some(x => /^Thema/.test(x)));
  assert.ok((await L.topicLinks('rabbi-akiva')).length); assert.deepEqual(J(await L.topicLinks('gibt-es-nicht')), []);
  const leer = world(); await leer.LibraryRegister.load(); assert.ok(!leer.LibraryRegister.links(leer.LibraryRegister.byId('d:sabbath')).some(l => l.topic));
});
test('Themen: Kurztext ohne Auszeichnung, höchstens zwei Sätze', () => {
  const T = w.LibraryRegister.teaser;
  assert.equal(T({ desc: { de: '*Zimzum* ist [die Einschränkung](/topics/x-(y)) des Lichts. Mehr im 2. Jh. v. dazu.' } }).slice(0, 47), 'Zimzum ist die Einschränkung des Lichts. Mehr i');
  assert.equal(T({ desc: { en: 'Only English here, nothing in German.' } }), ''); assert.equal(T(null), '');
  for (const v of Object.values(require('../themen-texte-de.json'))) { const x = T({ desc: { de: v } }); assert.ok(x.length <= 340); assert.doesNotMatch(x, /\]\(|\*/); }
});
test('Themenseite: Auszüge aus den Lexika, nur freie Texte, Artikel stimmen mit dem Wörterbuch überein', async () => {
  const { auszug, DICT, FREMD } = require('../tools/register/auszuege.cjs'), zlib = require('zlib'), W = world({ list: async () => [{ s: 'king-david', n: 5 }] });
  vm.runInContext(fs.readFileSync(path.join(app, 'register-auszuege.js'), 'utf8'), W);
  const A = J(W.REGISTER_AUSZUEGE), D = Object.fromEntries(Object.entries(DICT).map(([k, d]) => [k, JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, 'bundled/dict', d + '.json.gz')))).html]));
  const id = new Set(W.REGISTER.map(n => n[0])), slugs = new Set(W.REGISTER_THEMEN.map(t => t[0])); assert.ok(Object.keys(A).length > 1100);
  for (const [k, l] of Object.entries(A)) {
    assert.ok(id.has(k) || (k.startsWith('t:') && slugs.has(k.slice(2))), k);
    for (const [w, n, text, u] of l) { assert.equal(text, auszug(D[w][n]), k + ' ' + w + n); assert.equal(u === 1, /data-ej="u"/.test(D[w][n]), k); assert.doesNotMatch(text, FREMD); assert.doesNotMatch(text, /noch geschützt|<|undefined/); assert.ok(text.length <= 335); }
  }
  for (const [, , , , , , rel] of W.REGISTER_THEMEN) for (const r of rel || []) assert.ok(id.has(r), r);
  W.offline = { dictList: async () => ({ list: Object.values(DICT).map(d => ({ id: d, name: d })) }) };
  const x = J((await W.LibraryRegister.topicExcerpts('king-david')).map(a => a.werk)); assert.ok(x.includes('Jüdisches Lexikon') && x.includes('Hamburger I'));
  assert.ok((await W.LibraryRegister.topicExcerpts('laws-of-mourning')).length); assert.equal((await W.LibraryRegister.topicExcerpts('gibt-es-nicht')).length, 0);
  // Themen, die nur verwandte Stichwörter haben, erscheinen nicht am Wort
  assert.ok(!W.LibraryRegister.byId('t:laws-of-mourning'));
});
