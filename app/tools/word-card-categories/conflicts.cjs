'use strict';
// Widerspruchsliste der Sachkategorien in Mischna und Tosefta (reiner Bericht, ändert nichts):
// je Grundform die Oberkategorie jeder Quelle; aufgeführt, wo mindestens zwei Quellen verschiedene Oberkategorien liefern
// oder die deutschen Wiedergaben an einzelnen Stellen der Kategorie der Grundform widersprechen. Sortiert nach Belegen.
// Ausgabe: widersprueche.tsv (alle) – Aufruf nach build.cjs: node conflicts.cjs
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..');
global.window = {I18N: {lang: 'de', t: s => s}}; window.loadScript = s => { require(path.join(ROOT, s)); return Promise.resolve(); };
require(path.join(ROOT, 'domains/labels.js')); const TH = require(path.join(ROOT, 'library-things.js')), MM = require(path.join(ROOT, 'mishnah-meanings.js'));
const load = f => vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'));
load('word-card-categories.js'); load('word-card-categories/index.js');
const W = window.WORD_CARD_CATEGORIES, I = window.WORD_CARD_CATEGORY_INDEX;
const fold = x => String(x).normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const top = code => { if (!code) return ''; if (TH.LB[code]) return TH.LB[code]; const g = TH.GROUPS.find(x => x[2](code)); return g && g[0] !== 'other' ? g[1] : (TH.describeCode(code).top || code); };
const fine = code => { if (!code) return ''; const d = TH.describeCode(code); return d.top + (d.fine ? ' › ' + d.fine : ''); };
const maj = pairs => pairs && pairs.length ? [...pairs].sort((a, b) => b[1] - a[1])[0][0] : null;
// Belege und abweichende Wiedergaben je Grundform aus den Stellenlisten
const occ = new Map();
for (const corpus of ['Mishnah', 'Tosefta']) for (const [title, slug] of I[corpus]) { load('word-card-categories/' + slug + '.js'); const P = window.WORD_CARD_CATEGORY_PLACES[title];
  for (const [ch, list] of Object.entries(P.ch)) for (const [v, tk, hi, code] of list) { const head = P.heads[hi], k = fold(head), o = occ.get(k) || {n: 0, heads: new Map(), codes: new Map(), corpora: new Set(), ex: []};
    o.n++; o.heads.set(head, (o.heads.get(head) || 0) + 1); o.corpora.add(corpus); if (code) o.codes.set(code, (o.codes.get(code) || 0) + 1); if (o.ex.length < 3) o.ex.push(title.replace(/ \(Lieberman\)$/, '') + ' ' + ch + ':' + v); occ.set(k, o); } }
const rows = [];
for (const [k, o] of occ) { const w = W[k]; if (!w) continue; const head = [...o.heads].sort((a, b) => b[1] - a[1])[0][0];
  let gloss = ''; for (const m of ['HNcmsa', 'HNcfsa']) { const r = MM.lookup({lemma: head, morph: m}, 'de'); if (r?.text) { gloss = r.text; break; } } if (!gloss) gloss = w.dg || '';
  const src = {
    'Lieberman': w.lb ? w.lb[0][2] : null, 'Kurzbedeutung': w.gc || null, 'Wiedergaben': maj(w.r), 'Levy': w.lv || null, 'Jastrow': w.ja || null,
    'Krauss': w.kc || null, 'Tanach': (TH.rabbinicSdbh(w, head) || [])[0]?.[0] || null, 'Löw': w.l ? '001003' : null};
  const tops = Object.entries(src).filter(([, c]) => c).map(([s, c]) => [s, top(c), c]); const distinct = new Set(tops.map(x => x[1]));
  const main = TH.rabbinicMain(w, head, []), mainTop = main ? top(main.code) : (w.gn ? 'kein Ding (Kurzbedeutung)' : '');
  // Wiedergaben an Stellen, deren Oberkategorie von der Grundform abweicht
  const offPlaces = [...o.codes].filter(([c]) => mainTop && top(c) !== mainTop).reduce((t, x) => t + x[1], 0);
  if (distinct.size < 2 && !offPlaces) continue;
  rows.push({k, head, gloss: gloss.split(';')[0], n: o.n, corpora: [...o.corpora].join('+'), main: main ? fine(main.code) + ' (' + main.src + ')' : mainTop || '–',
    sources: tops.map(([s, , c]) => s + ': ' + fine(c)).join(' | '), off: offPlaces, offCodes: [...o.codes].filter(([c]) => mainTop && top(c) !== mainTop).map(([c, n]) => fine(c) + ' ×' + n).join(', '), ex: o.ex.join(', ')});
}
rows.sort((a, b) => b.n - a.n);
const H = ['Rang', 'Grundform', 'Kurzbedeutung', 'Belege', 'Korpus', 'Gilt jetzt', 'Quellen (Oberkategorie › Kategorie)', 'Stellen mit abweichender Wiedergabe', 'davon', 'Beispiele', 'Entscheidung'];
fs.writeFileSync(path.join(__dirname, 'widersprueche.tsv'), [H.join('\t'), ...rows.map((r, i) => [i + 1, r.head, r.gloss, r.n, r.corpora, r.main, r.sources, r.off, r.offCodes, r.ex, ''].join('\t'))].join('\n') + '\n');
console.log(rows.length, 'Grundformen mit Widerspruch;', rows.filter(r => r.off).length, 'mit abweichenden Wiedergaben an Stellen');
