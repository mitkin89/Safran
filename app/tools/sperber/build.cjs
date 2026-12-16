// Baut sperber-index.js aus sperber.tsv: Wort (Konsonanten) → Kapitel bei Sperber, Tarbut chomrit (nur Stichwort, Kapitel, Seite).
'use strict';
const fs = require('fs'), path = require('path');
const fold = s => String(s).normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const rows = fs.readFileSync(path.join(__dirname, 'sperber.tsv'), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('\t'));
const chapters = {}, starts = { 1: [], 2: [] }, words = {};
for (const r of rows) if (r[0] === 'K') { const [, v, n, p, he, de] = r; chapters[v + ':' + n] = [+p, he, de]; starts[v].push([+p, v + ':' + n]); }
for (const v of [1, 2]) starts[v].sort((a, b) => a[0] - b[0]);
const chapOf = (v, p) => { let c = null; for (const [s, k] of starts[v]) if (s <= p) c = k; return c; };
for (const r of rows) if (r[0] === 'W') {
  const [, v, w, pages] = r, k = fold(w); if (!k) continue;
  for (const p of pages.split(',').map(Number)) { const c = chapOf(+v, p); if (!c) continue; const list = (words[k] ||= []); if (!list.some(x => x[0] === c)) list.push([c, p]); }
}
const out = '// Erzeugt von tools/sperber/build.cjs. Daniel Sperber, Material Culture in Eretz-Israel during the Talmudic Period (hebr.), Bd. I 1993, Bd. II 2006 –\n// nur Stichwörter, Kapitel und Seiten (Inhaltsverzeichnis, Wortregister); kein Text des Buches.\nwindow.SPERBER_INDEX=' + JSON.stringify({ chapters, words }) + ';\n';
fs.writeFileSync(path.join(__dirname, '../../sperber-index.js'), out);
console.log(Object.keys(chapters).length, 'Kapitel,', Object.keys(words).length, 'Wörter');
