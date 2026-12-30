'use strict';
// Abarbanels Fragen (abarbanel-de-data.js aus tools/abarbanel): Abschnitte lückenlos und ohne Überschneidung, jede Frage mit Kurz- und Vollfassung,
// Datei aktuell gegenüber den Übersetzungen, Stellenangaben im Text erkennbar.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), cp = require('node:child_process');
const root = path.join(__dirname, '..');
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'abarbanel-de-data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'library-abarbanel.js'), 'utf8'), ctx);
const D = ctx.window.ABARBANEL_DE, A = ctx.window.LibraryAbarbanel;

test('Abschnitte: Tora und Propheten, geordnet, ohne Überschneidung', () => {
  const books = [...new Set(D.s.map(s => s[0]))];
  assert.deepEqual(books, [...A.BOOKS]);
  for (let i = 0; i < D.s.length; i++) {
    const s = D.s[i], n = D.s[i + 1];
    assert.ok(s[3] > s[1] || s[3] === s[1] && s[4] >= s[2], 'Ende vor Anfang: ' + s.slice(0, 5));
    if (n && n[0] === s[0]) {
      assert.ok(n[1] > s[1] || n[1] === s[1] && n[2] > s[2], 'Reihenfolge: ' + s.slice(0, 3) + ' / ' + n.slice(0, 3));
      assert.ok(!A.inSec(s, n[1], n[2]), 'Überschneidung: ' + s.slice(0, 5));
      if (n[2] > 1) assert.ok(A.inSec(s, n[1], n[2] - 1), 'Lücke vor ' + n.slice(0, 3));
    } else assert.equal(s[3], 999);
    assert.match(s[6], /^Abarbanel on /);
  }
});

test('jede Frage hat Kurz- und Vollfassung', () => {
  let n = 0;
  for (const s of D.s) for (const q of s[7]) { n++; assert.ok(q[2].length > 10 && q[3].length >= q[2].length * 0.5, s[0] + ' ' + s[1] + ':' + s[2] + ' Nr. ' + q[0]); assert.ok(q[1] === 0 || q[1] === 1); }
  assert.ok(n > 2500, n + ' Fragen');
});

test('Kurzantworten: gehören zu vorhandenen Fragen, sind kurz und stehen in den Daten', () => {
  const ids = new Set(require(path.join(root, 'tools/abarbanel/questions.json')).map(q => q.id));
  const rows = fs.readFileSync(path.join(root, 'tools/abarbanel/answers-de-kurz.tsv'), 'utf8').split('\n').filter(Boolean).map(l => l.split('\t'));
  const seen = new Set();
  for (const [id, a, more] of rows) {
    assert.ok(ids.has(id), 'unbekannte Frage: ' + id); assert.ok(!seen.has(id), 'doppelt: ' + id); seen.add(id);
    assert.equal(more, undefined, 'Tabulator im Text: ' + id);
    assert.ok(a.length > 30 && a.length < 420, 'Länge: ' + id); assert.ok((a.match(/[.!?](\s|$)/g) || []).length <= 3, 'mehr als 2–3 Sätze: ' + id);
  }
  let n = 0; for (const s of D.s) for (const q of s[7]) if (q[4]) n++;
  assert.equal(n, rows.length);
});

test('Datei ist aus den aktuellen Übersetzungen gebaut', () => {
  const before = fs.readFileSync(path.join(root, 'abarbanel-de-data.js'), 'utf8');
  cp.execFileSync(process.execPath, [path.join(root, 'tools/abarbanel/build_de.cjs')], { stdio: 'ignore' });
  assert.equal(fs.readFileSync(path.join(root, 'abarbanel-de-data.js'), 'utf8'), before, 'node tools/abarbanel/build_de.cjs ausführen');
});

test('Vers zu Abschnitt: Kapitel + Zeile oder Kapitel:Vers', () => {
  assert.deepEqual([...A.point('3', '5')], [3, 5]);
  assert.deepEqual([...A.point(null, '3:5')], [3, 5]);
  assert.equal(A.point('3', 'x'), null);
  const gen1 = D.s.find(s => s[0] === 'Genesis' && s[1] === 1 && s[2] === 1);
  assert.ok(A.inSec(gen1, 1, 1) && !A.inSec(gen1, gen1[3] + 1, 1));
});

test('Stellenangaben in der Vollfassung werden verlinkt', () => {
  const AR = require(path.join(root, 'autoref.js'));
  const q = D.s.flatMap(s => s[7]).find(x => /\((Ex|Dtn|Jes) \d+,\d+\)/.test(x[3]));
  assert.ok(q, 'Beispiel mit Stellenangabe');
  assert.match(AR.link(q[3], { last: '' }), /class="aref" data-sref="/);
});

test('Fragen aus Urim: Fragesatz, Antwort mit Unterpunkten, Diskussionsfragen', () => {
  const v = [['4', 4, 4, 'Überschrift', [[0, 'Einleitender Satz.', []], [1, '<i>Wer nennt Dina?</i> Nur der Erzähler.', [17]], [1, '<i>Warum „uns“?</i>', []], [2, 'Hofstaat: So Sarna.', []], [2, '<i>Oder doch?</i> Nein.', [17]], [1, 'Ein Punkt ohne Frage.', []], [2, 'Unterpunkt ohne Frage.', []]]], ['5', 5, 5, '', [[0, 'Nichts.', []]]]];
  const r = JSON.parse(JSON.stringify(A.urimQuestions(v, 17)));
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].qs, [{ n: 1, q: 'Wer nennt Dina?', a: ['Nur der Erzähler.'], talk: true }, { n: 2, q: 'Warum „uns“?', a: ['Hofstaat: So Sarna.', '<i>Oder doch?</i> Nein.'], talk: true }]);
});
test('Urim-Fragen der Genesis: viele, jede mit Antwort', () => {
  const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(root, 'schlagworte-Genesis.js'), 'utf8'), c);
  const T = c.window.VFV_TAGS, tag = T.tags.findIndex(g => g[0] === 'frage'), qs = Object.values(T.books.Genesis).flatMap(x => A.urimQuestions(x, tag)).flatMap(x => x.qs);
  assert.ok(qs.length > 3000, qs.length + ' Fragen'); assert.ok(qs.filter(x => x.talk).length > 30);
  assert.deepEqual(qs.filter(x => !x.a.length).map(x => x.q), []);
});
