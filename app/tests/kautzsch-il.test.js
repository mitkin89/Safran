// Apokryphen Wort für Wort (Kautzsch unter Rahlfs): Aufbau, Vollständigkeit gegen beide mitgelieferten Texte.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const V = require('../bavli-il-view.js'), root = path.join(__dirname, '..'), KA = 'Die Apokryphen und Pseudepigraphen des Alten Testaments, übersetzt und herausgegeben von E. Kautzsch (1900).json';
const read = (t, f) => JSON.parse(fs.readFileSync(path.join(root, 'bundled/own', t, f), 'utf8')).text;
const makk = require('../tools/apokryphen/wort/makkabaeer.js'); // 1., 2. und 4. Makkabäer: Kautzsch je griechischem Vers
global.window = global.window || {};
const letters = s => String(s).replace(/<sup[^>]*>[^<]*<\/sup>\s*<i class="footnote">(?:[^<]|<i>.*?<\/i>|<(?!\/?i\b)[^>]*>)*<\/i>/gs, '').replace(/<sup[^>]*>[^<]*<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^\p{L}]/gu, '');
// Sirach: zwei deutsche Titel, Reihenfolge des Drucks je griechischem Kapitel; „Zusatz“ beginnt mit der Verszahl
function sirach() {
  const T = { A: read('Ben Sira', 'de/' + KA), Z: read('Ben Sira (Kautzsch, Zusatz)', 'de/' + KA) }, seen = new Set();
  const out = fs.readFileSync(path.join(root, 'tools/apokryphen/wort/sirach-folge.txt'), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => [l.split(' ')[0], [...l.matchAll(/([AZ])(\d+),(\d+)(a?)(?:-(\d+))?/g)].flatMap(([, k, c, a, part, b]) => {
    const vs = []; for (let v = +a; v <= +(b || a); v++) { const key = `${k}${c},${v}`; assert(!seen.has(key), key); seen.add(key); vs.push(T[k][c - 1][v - 1].replace(/^<b>Vorwort<\/b>/, '').replace(/^<b>\d+,\d+[a-z]?<\/b>/, '').replace(part ? /und für jedwedes.*$/s : /^$/, '')); } return vs; })]);
  const left = Object.entries(T).flatMap(([k, t]) => t.flatMap((ch, c) => ch.map((v, i) => [`${k}${c + 1},${i + 1}`, v]))).filter(([key, v]) => letters(v) && !seen.has(key)).map(([key]) => key);
  SIRACH_AUSSER.forEach(key => assert(left.includes(key), key)); assert.strictEqual(left.length, SIRACH_AUSSER.length, left.join(' ')); // nur Fußnotentext bleibt draußen
  return out;
}
const SIRACH_AUSSER = [...Array.from({ length: 10 }, (_, i) => `A1,${i + 21}`), 'A30,22'];
for (const title of V.apocrypha) test(title, () => {
  const name = V.file(title), german = Object.keys(V.greekTitle).find(k => V.greekTitle[k] === title); (0, eval)(fs.readFileSync(path.join(root, 'kautzsch-il', name + '.js'), 'utf8'));
  const raw = window.KAUTZSCH_IL[name], data = V.expand(raw, title, null, 'kautzsch'), rows = /^Makkabäer/.test(title) && makk(title), bel = title.startsWith('Bel '), sus = title.startsWith('Susanna '), sir = title === 'Ben Sira';
  // Seiten wie in der App: „1“, bei Susanna und Bel dazu „1 LXX“ für die zweite griechische Fassung
  const gr = {}, de = {}; let whole = !sir && german && read(german, 'de/' + KA);
  if (rows) rows.forEach((c, i) => { gr[i + 1] = c.map(v => v[0]); de[i + 1] = c.map(v => v[1]); });
  else {
    for (const [version, suffix] of Object.entries(V.greekVersions(title))) read(sir ? 'Jesus Sirach (Septuaginta)' : title, `other/${version}.json`).forEach((c, i) => { gr[i + 1 + suffix] = c; });
    if (sir) sirach().forEach(([c, t]) => { de[c] = t; }); else if (bel) [de['1 LXX'], de[1]] = read('Zusätze zu Daniel', 'de/' + KA).slice(1); else read(german || title, 'de/' + KA).forEach((c, i) => { de[i + 1] = c; });
    if (sus) [de['1 LXX']] = read(title, 'de/' + KA.replace('.json', ', nach der alten Septuaginta.json'));
  }
  const own = german || bel || sir, text = c => letters(raw.pages[c].map(([, r]) => r ? r.split('|').map(x => x.replace(/^[^:]*:/, '')).join(' ') : '').join('')); // own: eigene Verszählung, Wortlaut im Ganzen
  assert.deepStrictEqual(Object.keys(data.pages).sort(), Object.keys(gr).sort()); assert.deepStrictEqual(raw.read, Object.keys(raw.pages), 'alle Kapitel gelesen');
  if (whole) assert.strictEqual(Object.keys(raw.pages).filter(c => !c.endsWith(' LXX')).map(text).join(''), whole.flat().map(letters).join(''), title + ' deutsch');
  let words = 0, linked = 0;
  for (const [c, page] of Object.entries(data.pages)) {
    assert.strictEqual(raw.pages[c].length, gr[c].length);
    raw.pages[c].forEach(([g, r], j) => {
      assert.strictEqual(letters(g), letters(gr[c][j]), `${title} ${c}:${j + 1} griechisch`);
      if (!own) assert.strictEqual(letters(r ? r.split('|').map(x => x.replace(/^[^:]*:/, '')).join(' ') : ''), letters(de[c][j]), `${title} ${c}:${j + 1} deutsch`);
    });
    if (bel || sus || sir) assert.strictEqual(text(c), de[c].map(letters).join(''), `${title} ${c} deutsch`);
    const anchors = new Set(page.he.flat().map(([a]) => a));
    for (const g of page.kautzsch) { assert(g.he.every(a => anchors.has(a)), `${c} ${g.he}`); const n = g.de.split(' ').length; words += n; if (g.he.length) linked += n; }
    // jede Wortgruppe einmal; Zusätze stehen in ihrem Vers (Verse ohne griechisches Wort bleiben leer)
    const shown = new Set(); V.rowsOf(page, ['kautzsch']).forEach((groups, r) => V.blocks(page.he[r].length, groups).forEach(([, , by]) => (by.kautzsch || []).forEach(g => { assert(!shown.has(g.order)); shown.add(g.order); if (!g.words.length) assert.strictEqual(page.kautzsch[g.order].row, r); })));
    page.kautzsch.forEach((g, i) => { if (!shown.has(i)) assert(!g.he.length && !page.kautzsch.some(x => x.row === g.row && x.he.some(a => a.startsWith(`${c}:${g.row + 1}/`))), `${title} ${c}:${g.row + 1} fehlt: ${g.de}`); });
  }
  assert(linked / words > 0.8, `nur ${linked}/${words} zugeordnet`);
});
