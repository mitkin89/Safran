// Wiedergaben je Talmudwort für die Wortkarte („Wie wird das Wort übersetzt?“): Bavli nach Goldschmidt (bavli-goldschmidt/),
// Jeruschalmi (Seder Seraim) nach Guggenheimer (yerushalmi-guggenheimer/). Gezählt wird nur die eindeutige Zuordnung: eine
// Wortgruppe der Übersetzung, die genau zu diesem einen Wort gehört.
// Ausgabe talmud-wiedergaben/w<n>.js, gleich aufgeteilt wie talmud-index/l<n>.js: Nummer der Grundform → [Wortlaute, Folge];
// die Folge nennt für jede Stelle der Grundform, in der Reihenfolge von l<n>.js, die Nummer des Wortlauts + 1 (Basis 36, leer = keine).
// _stand.js: Prüfwert des Index, zu dem die Folgen gehören. Aufruf nach build.cjs: node tools/talmud-index/wiedergaben.cjs
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'talmud-wiedergaben');
const run = (file, key) => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), c); return c.window[key]; };
const fold = s => String(s || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const cat = run('talmud-index/catalog.js', 'TALMUD_INDEX').catalog;
const daf = n => Math.floor(n / 2) + 1 + (n % 2 ? 'b' : 'a');
// Seite → Abschnitt → Wort → [Form, Wiedergabe]
function book(dir, key, name) {
  const file = dir + '/' + name + '.js'; if (!fs.existsSync(path.join(ROOT, file))) return null;
  const raw = run(file, key)[name], read = new Set(raw.read), out = new Map();
  for (const [page, rows] of Object.entries(raw.pages)) rows.forEach(([he], ri) => out.set(page + ':' + (ri + 1), he.split(' ').filter(Boolean).map(w => [fold(w), []])));
  for (const [page, rows] of Object.entries(raw.pages)) if (read.has(page)) rows.forEach(([, tr], ri) => { if (!tr) return;
    for (const g of tr.split('|')) { const at = g.indexOf(':'), k = g.slice(0, at), text = g.slice(at + 1).trim();
      if (!text || !/^[\d./]+$/.test(k)) continue; // mehrere Wörter, „-“ oder „?“: keine Einzelzuordnung
      const p = k.split('/'), [row, n] = p.length === 3 ? [p[0].replace('.', ':') + ':' + p[1], p[2]] : p.length === 2 ? [page + ':' + p[0], p[1]] : [page + ':' + (ri + 1), k];
      out.get(row)?.[n - 1]?.[1].push(text); } });
  for (const [k, ws] of out) out.set(k, ws.filter(w => w[0])); // der Index zählt nur Wörter mit hebräischen Buchstaben (Gedankenstriche nicht)
  return out;
}
const books = cat.books.map(b => b.corpus === 'bavli' ? book('bavli-goldschmidt', 'GOLDSCHMIDT_IL', b.title.replace(/[^A-Za-z]/g, '_'))
  : b.corpus === 'yerushalmi' ? book('yerushalmi-guggenheimer', 'GUGGENHEIMER_IL', b.title.replace('Jerusalem Talmud ', '').replace(/ /g, '_')) : null);
const stat = {}, count = (c, k) => { const s = stat[c] ||= { stellen: 0, wiedergabe: 0, abweichend: 0 }; s[k]++; };
fs.mkdirSync(OUT, { recursive: true });
for (let n = 0; n < cat.lch; n++) {
  const L = run('talmud-index/l' + n + '.js', 'TALMUD_INDEX')['l' + n], res = {};
  for (const [li, entries] of Object.entries(L)) {
    const dict = [], ix = new Map(), seq = [];
    for (const [form, , packed] of entries) { let v = 0; for (const d of packed ? packed.split(',') : []) { v += parseInt(d, 36);
      const seg = cat.segs[Math.floor(v / 4 / 4096)], tok = Math.floor(v / 4) % 4096, b = cat.books[seg[0]], B = books[seg[0]]; let r = '';
      if (B) { count(b.corpus, 'stellen'); const a = seg[1], key = b.corpus === 'bavli' ? daf(a[0]) + ':' + (a[1] + 1) : a[0] + 1 + ':' + (a[1] + 1) + ':' + (a[2] + 1);
        const ws = B.get(key), f = fold(form); let w = ws?.[tok];
        if (w?.[0] !== f && ws) w = [-1, 1, -2, 2, -3, 3].map(d => ws[tok + d]).find(x => x?.[0] === f); // durch Bindestriche oder Zusätze leicht verschoben
        if (!w) count(b.corpus, 'abweichend');
        else if (w[1].length) { count(b.corpus, 'wiedergabe'); const t = w[1].join(' … '); if (!ix.has(t)) ix.set(t, dict.push(t)); r = ix.get(t).toString(36); } }
      seq.push(r); } }
    if (dict.length) res[li] = [dict, seq.join(',').replace(/,+$/, '')];
  }
  fs.writeFileSync(path.join(OUT, 'w' + n + '.js'), '(window.TALMUD_WIEDERGABEN??={})["w' + n + '"]=' + JSON.stringify(res) + ';\n');
}
const stand = crypto.createHash('sha1').update(fs.readdirSync(path.join(ROOT, 'talmud-index')).filter(f => /^l\d+\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(ROOT, 'talmud-index', f), 'utf8')).join('')).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(OUT, '_stand.js'), 'module.exports=' + JSON.stringify({ index: stand, stellen: stat }) + ';\n');
console.log(stat);
