const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
global.window = global.window || {};
const root = path.join(__dirname, '..');
new Function('window', fs.readFileSync(path.join(root, 'anet-data.js'), 'utf8'))(window);
new Function('window', fs.readFileSync(path.join(root, 'vfv-bilder.js'), 'utf8'))(window);
const U = require('../library-umwelt'), E = require('../anet-external'), docs = window.ANET_DATA.docs;
const ids = s => U.literal(s, docs).map(x => [s.slice(x[0], x[1]), x[2]]);
test('ANET-Seiten führen zu den COS-Texten der Konkordanz', () => {
  assert.deepEqual(ids('vgl. ANET, p. 60–72; Speiser.'), [['ANET, p. 60–72', ['1.111']]]);
  assert.deepEqual(new Set(ids('see ANET 320c')[0][1]), new Set(['2.85', '2.23']));
  assert.ok(ids('ANET³, S. 163')[0][1].includes('2.131'));
  assert.ok(ids('in ANET3 165')[0][1].includes('2.131'));
  assert.deepEqual(ids('(PLANET 3) und ANET allein, ANET 999'), []);
});
test('COS-Nummern werden erkannt, geteilte Nummern mit allen Teilen', () => {
  assert.deepEqual(ids('COS 2.28; COS 2.47; COS 9.999'), [['COS 2.28', ['2.28']], ['COS 2.47', ['2.47A', '2.47B', '2.47C', '2.47D']]]);
});
test('Namen in „Urim“: vorhandene COS-Nummern, je Absatz einmal, nur mit passendem Zusammenhang', () => {
  for (const [, id] of U.NAMES) assert.ok(docs[id], id);
  const run = s => U.named(s, s, new Set()).map(x => x[2][0]);
  assert.deepEqual(run('Nach § 142 bei Hammurabi, so auch Hammurabi später.'), ['2.131']);
  assert.deepEqual(run('Hammurabi eroberte Mari.'), []); assert.deepEqual(run('von Mescha bis Sefar'), []);
  assert.deepEqual(run('König Mescha von Moab'), ['2.23']);
  assert.deepEqual(run('in den Ächtungstexten (Kitchen)'), ['1.32']); assert.deepEqual(run('in den jüngeren Ächtungstexten (Brüsseler Gruppe, E6; ANET, S. 329)'), []); assert.deepEqual(ids('(Brüsseler Gruppe, E6; ANET, S. 329)'), []); assert.ok(ids('ANET, S. 329')[0][1].includes('1.32'));
  assert.ok(E.has('cos 1.32 execration', '1.32') && E.has('1.32a', '1.32') && !E.has('p. 11.32', '1.32') && !E.has('2.1.32', '1.32') && E.has('gilgamesch', 'gilga'));
  assert.deepEqual(run('eine Festung bei Jawne-Jam'), ['3.41']); assert.deepEqual(run('Papyrus Anastasi III und VI'), ['3.3']); assert.deepEqual(run('Achiram, Sohn Binjamins'), []);
  assert.deepEqual(run('In den hethitischen Staatsverträgen und in hethitischen Verträgen'), ['2.17B']); assert.deepEqual(run('Ein hethitischer Vertrag (Tudchalija IV. mit Ulmi-Teschup)'), []);
  assert.deepEqual(run('In Ugarit wird der Palast des Wettergottes aus Gold gebaut'), ['1.86']); assert.deepEqual(run('In Ugarit kennt man Befehlshaber über tausend'), []);
  assert.deepEqual(run('Auch phönizische und ammonitische Inschriften kennen die Wendung'), []); assert.deepEqual(run('Eine ammonitische Inschrift spricht vom König'), ['2.25']);
  assert.deepEqual(run('Meldung: Ein Grenzbeamter habe edomitische Hirten eingelassen'), ['3.5']); assert.deepEqual(run('Der Stein von Kurkh'), ['2.113A']);
});
test('Bilder: Datei, Quelle und Absatz vorhanden, jede fremde Lizenz mit Link', () => {
  for (const [b, chs] of Object.entries(window.VFV_BILDER)) for (const [c, ps] of Object.entries(chs)) {
    const md = fs.readFileSync(path.join(root, `tools/vers-fuer-vers/${b.replace(/ /g, '_')}/${b.replace(/ /g, '_')}_${String(c).padStart(2, '0')}.md`), 'utf8').replace(/\*/g, '');
    for (const p of ps) { assert.ok(fs.statSync(path.join(root, 'vfv-bilder', p.f)).size < 400000, p.f); assert.ok(md.split('\n').some(l => l.replace(/^\s*- /, '').startsWith(p.a)), p.a); assert.ok(E.allowed(p.u), p.u); assert.ok(p.q && p.t); assert.equal(/CC BY/.test(p.q), !!p.l, p.f); if (p.l) assert.ok(E.allowed(p.l)); }
  }
});
test('Orte zu „Urim“: vfv-orte.js ist aktuell, jeder Absatz und jeder Ort vorhanden', () => {
  const w = {}; for (const f of ['vfv-orte.js', 'map/places.js']) new Function('window', fs.readFileSync(path.join(root, f), 'utf8'))(w);
  const known = new Set(w.BMAP.places.map(p => `${p[0]}|${p[2]}|${p[3]}`)); let n = 0;
  for (const [b, chs] of Object.entries(w.VFV_ORTE)) for (const [c, ps] of Object.entries(chs)) {
    const slug = b.replace(/ /g, '_'), md = fs.readFileSync(path.join(root, `tools/vers-fuer-vers/${slug}/${slug}_${String(c).padStart(2, '0')}.md`), 'utf8').replace(/\*/g, '').split('\n').map(l => l.replace(/^\s*- /, ''));
    for (const p of ps) { n++; assert.equal(md.filter(l => l.startsWith(p.a)).length, 1, p.a); for (const [name, k] of p.o) assert.ok(name && known.has(k), k); }
  }
  const tsv = fs.readdirSync(path.join(root, 'tools/vers-fuer-vers/orte')).flatMap(f => fs.readFileSync(path.join(root, 'tools/vers-fuer-vers/orte', f), 'utf8').split('\n').filter(l => l && l[0] !== '#'));
  assert.equal(n, tsv.length);
});
test('Kommentare: ein nicht geschlossenes <i> bleibt in seinem Abschnitt', () => {
  const w = {}; new Function('window', fs.readFileSync(path.join(root, 'library-commentary.js'), 'utf8'))(w); const c = w.LibraryCommentary.closeTags;
  assert.equal(c('<i>a <b>b</b><br>c'), '<i>a <b>b</b><br>c</i>'); assert.equal(c('a</i> b'), 'a b'); assert.equal(c('<b>a<i>b</b>c</i>'), '<b>a<i>b</b>c</i>'); assert.equal(c('<img src="x"><small class="g">x</small>'), '<img src="x"><small class="g">x</small>');
});
test('Hell/Dunkel: die Wahl überlebt einen vollen oder geleerten Speicher (Cookie)', () => {
  const src = fs.readFileSync(path.join(root, 'theme.js'), 'utf8');
  const open = (store, jar, full) => { const w = { addEventListener() {} }, d = { documentElement: { dataset: {} }, get cookie() { return jar.c || ''; }, set cookie(v) { jar.c = v.split(';')[0]; } };
    new Function('window', 'document', 'localStorage', src)(w, d, { getItem: k => store[k] ?? null, setItem(k, v) { if (full) throw Error('voll'); store[k] = v; }, removeItem(k) { delete store[k]; } }); return [w.Theme, d.documentElement.dataset]; };
  const store = {}, jar = {}; let [T, ds] = open(store, jar); assert.equal(T.get(), 'auto'); assert.equal(ds.theme, undefined); assert.equal(jar.c, undefined);
  T.set('dark'); assert.equal(store.theme, 'dark'); [T, ds] = open({}, jar); assert.equal(ds.theme, 'dark'); // Speicher geleert
  const old = { theme: 'dark' }; [T] = open(old, jar, true); T.set('light'); assert.equal(T.get(), 'light'); [T, ds] = open(old, jar, true); assert.equal(ds.theme, 'light'); // Speicher voll
  T.set('auto'); [T, ds] = open({}, jar); assert.equal(ds.theme, undefined);
});
