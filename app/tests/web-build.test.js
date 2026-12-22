// Webfassung (scripts/build-web.cjs, site/lesen/): Daten vollständig, keine geschützten oder ungeklärten Texte
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'safran-web-'));
const read = p => JSON.parse(fs.readFileSync(path.join(OUT, p), 'utf8')), has = p => fs.existsSync(path.join(OUT, p)), wf = l => `w/${l.replace(/\s+/g, '_')}.json`;
const memo = new Map(), once = p => memo.get(p) || memo.set(p, read(p)).get(p);
const verse = (b, c, v) => once(`v/${b}/${c}-${Math.floor((v - 1) / 5)}.json`)[v], art = id => { const [d, k] = id.split('-'), f = `a/${d}-${Math.floor(k / 12)}.json`; return has(f) && once(f)[id]; };
const verses = () => fs.readdirSync(path.join(OUT, 'v')).flatMap(b => fs.readdirSync(path.join(OUT, 'v', b)).flatMap(f => Object.values(once(`v/${b}/${f}`))));
test.before(() => execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-web.cjs'), OUT], { stdio: 'ignore' }));
test.after(() => fs.rmSync(OUT, { recursive: true, force: true }));
test('jeder Vers der Tora hat Hebräisch, alle Übersetzungen, eine Versseite und zu jedem Wort eine Karte', () => {
  const M = read('m.json'), mo = read('mo-de.json'); let n = 0;
  for (const [b, vs] of M.b) vs.forEach((k, i) => { const C = read(`c/${b}/${i + 1}.json`); assert.equal(C.v.length, k); n += k;
    for (const v of C.v) for (const [, l, m] of v) { assert.ok(mo[m]); if (l) assert.ok(has(wf(l)), l); }
    for (const [t] of M.tr) assert.equal(read(`t/${t}/${b}/${i + 1}.json`).v.length, k, `${t} ${b} ${i + 1}`);
    for (let v = 1; v <= k; v++) assert.ok(verse(b, i + 1, v)); });
  assert.equal(n, 5846); assert.equal(M.par.length, 54); assert.equal(M.week['2026-12-26'], 11);
});
test('Verweise haben ein Ziel: Artikel, Midrasch, lange Kommentare, Abarbanel, Orte, Verwandte', () => {
  const pages = new Map(), page = f => pages.get(f) || pages.set(f, has(`p/${f}.json`) ? read(`p/${f}.json`) : {}).get(f), mid = id => { const m = /^(.*)\.(\d+)$/.exec(id); assert.ok(page(m[1])[m[2]], id); }, places = read('k.json').p.length;
  for (const f of fs.readdirSync(path.join(OUT, 'w'))) { const c = read('w/' + f); for (const id of [...c.ge, ...c.bd, ...(c.l || []).flatMap(x => x[2].map(y => y[1]))]) assert.ok(art(id), id); for (const p of c.ps || []) for (const x of [p[0], ...p.slice(2).flat()]) if (x[2]) assert.ok(has(wf(x[2])), x[2]); }
  for (const v of verses()) { (v.m || []).forEach(x => mid(x[0])); (v.k || []).forEach(x => { if (x[3]) assert.ok(has(`z/${x[3]}.json`)); for (const m of x[2].matchAll(/data-p="([^"]+)"/g)) mid(m[1]); }); (v.q || []).forEach(x => assert.ok(has(`q/${x[0]}.json`))); (v.o || []).forEach(i => assert.ok(i < places)); }
  assert.ok(read('w/85.json').l.some(x => x[1] === 'Abraham')); assert.ok(verse('Genesis', 1, 1).k.some(x => x[0] === 'Raschi' && x[1] === 'de'));
});
test('nur die freigegebenen (JPS 1985: CC BY-NC) Übersetzungen und Kommentare; Judaica-Artikel mit ungeklärter Schutzfrist ohne Text', () => {
  assert.deepEqual(read('m.json').tr.map(x => x[0]), ['Zunz', 'Philippson', 'Hirsch', 'Mendelssohn', 'Goldschmidt', 'JPS', 'JPS85']);
  const names = new Set(); for (const v of verses()) for (const k of v.k || []) names.add(k[0]);
  assert.deepEqual([...names].sort(), ['D. Hoffmann', 'Hertz', 'Mendelssohn, Biur', 'Philippson', 'Raschi']);
  let open = 0; for (const f of fs.readdirSync(path.join(OUT, 'a'))) for (const a of Object.values(read('a/' + f))) { if (a.u) { open++; assert.equal(a.h, undefined); } else assert.ok(!/data-ej="u"/.test(a.h), f); } assert.ok(open > 0);
});
test('Oberfläche in Deutsch, Englisch und Hebräisch', () => {
  const s = fs.readFileSync(path.join(ROOT, 'site/lesen/lesen.js'), 'utf8'), T = new Function('return ' + /const TXT = (\{[\s\S]*?\n  \});/.exec(s)[1])();
  for (const [k, v] of Object.entries(T)) { assert.equal(v.length, 3, k); if (k !== 'bdb') assert.match(v[2], /[א-ת]/, k); }
  for (const m of s.matchAll(/\bt\('(\w+)'(?! \+)/g)) assert.ok(T[m[1]], m[1]);
});
test('passt in den kostenlosen Tarif von Cloudflare: unter 20.000 Dateien, keine über 25 MB', () => {
  let n = 0; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { n++; assert.ok(fs.statSync(p).size < 25 * 1024 * 1024, p); } } })(OUT); assert.ok(n < 19000, String(n));
});
test('alte Fassungen: jedes Stück zeigt auf vorhandene hebräische Wörter, Grundformen und Bestimmungen; Texte vollständig', () => {
  const XL = { L: read('xl-L.json'), T: read('xl-T.json'), P: read('xl-P.json') }, tab = { L: 'L', O: 'T', J: 'T', N: 'T', P: 'P' }, K = read('xk-de.json'), n = {};
  for (const x of read('xk-he.json')) assert.equal(typeof x, 'string');
  for (const [b, vs] of read('m.json').b) vs.forEach((k, i) => { const X = read(`x/${b}/${i + 1}.json`), C = read(`c/${b}/${i + 1}.json`).v; assert.equal(X.length, k);
    X.forEach((v, j) => { for (const [f, segs] of Object.entries(v)) { n[f] = (n[f] || 0) + 1; for (const s of f === 'Q' ? segs.flatMap(x => x[1]) : segs) { for (const w of s[0]) assert.ok(w >= 1 && w <= C[j].length, `${b} ${i + 1}:${j + 1} ${f}`); assert.ok(s[1]); for (const t of s[3] || []) if (t[1] != null) { assert.ok(XL[tab[f]][t[1]]); assert.ok(t[2] in K); } } } }); });
  for (const f of ['L', 'O', 'J', 'N', 'P', 'S', 'A']) assert.ok(n[f] > 5400, `${f} ${n[f]}`); assert.ok(n.Q > 2500);
  for (const T of Object.values(XL)) for (const e of T) for (const id of e[2]) assert.ok(art(id), id);
});
