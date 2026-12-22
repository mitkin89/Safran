// Webfassung (scripts/build-web.cjs, site/lesen/): Daten vollständig, keine geschützten oder ungeklärten Texte
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'safran-web-'));
const read = p => JSON.parse(fs.readFileSync(path.join(OUT, p), 'utf8'));
test.before(() => execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-web.cjs'), OUT], { stdio: 'ignore' }));
test.after(() => fs.rmSync(OUT, { recursive: true, force: true }));
test('jeder Vers hat Hebräisch, Übersetzung und zu jedem Wort eine Karte; alle Artikelverweise haben ein Ziel', () => {
  const M = read('m.json'); assert.equal(M.n.reduce((a, b) => a + b), 1533);
  M.n.forEach((n, i) => { const C = read(`c/${i + 1}.json`); assert.equal(C.v.length, n);
    for (const v of C.v) for (const [, l, m] of v) { assert.ok(M.m[m]); if (l) assert.ok(fs.existsSync(path.join(OUT, 'w', l.replace(/\s+/g, '_') + '.json')), l); }
    for (const [k] of M.tr) assert.equal(read(`t/${k}/${i + 1}.json`).v.filter(Boolean).length, n, k); });
  for (const f of fs.readdirSync(path.join(OUT, 'w'))) { const c = read('w/' + f); for (const id of [...c.ge, ...(c.l || []).flatMap(x => x[2].map(y => y[1]))]) assert.ok(fs.existsSync(path.join(OUT, 'a', id + '.json')), id); }
  assert.ok(read('w/85.json').l.some(x => x[1] === 'Abraham'));
});
test('nur gemeinfreie Fassungen; Judaica-Artikel mit ungeklärter Schutzfrist ohne Text', () => {
  assert.deepEqual(fs.readdirSync(path.join(OUT, 't')).sort(), ['Goldschmidt', 'Hirsch', 'Mendelssohn', 'Philippson', 'Zunz']);
  let open = 0; for (const f of fs.readdirSync(path.join(OUT, 'a'))) { const a = read('a/' + f); if (a.u) { open++; assert.equal(a.h, undefined); } else assert.ok(!/data-ej="u"/.test(a.h), f); }
  assert.ok(open > 0);
});
test('Oberfläche in Deutsch, Englisch und Hebräisch', () => {
  const s = fs.readFileSync(path.join(ROOT, 'site/lesen/lesen.js'), 'utf8'), T = new Function('return ' + /const TXT = (\{[\s\S]*?\n  \});/.exec(s)[1])();
  for (const [k, v] of Object.entries(T)) { assert.equal(v.length, 3, k); assert.match(v[2], /[א-ת]/, k); }
  for (const m of s.matchAll(/\bt\('(\w+)'/g)) assert.ok(T[m[1]], m[1]);
});
