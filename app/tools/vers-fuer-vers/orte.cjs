'use strict';
// Orte zu „Urim“: tools/vers-fuer-vers/orte/<Buch>.tsv → vfv-orte.js (Zeichen 🗺 am Absatz öffnet die Karte mit diesen Orten).
// Zeile: Kapitel <TAB> eindeutiger Anfang des Absatzes (ohne *) <TAB> „Bet-El=Bethel|35.241|31.923, …“ (deutscher Name = Name und Lage in map/places.js)
//   node tools/vers-fuer-vers/orte.cjs          baut vfv-orte.js; fehlt ein Absatz oder ein Ort, bricht der Aufruf ab
const fs = require('node:fs'), path = require('node:path'), ROOT = path.join(__dirname, '..', '..'), DIR = path.join(__dirname, 'orte');
const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'map/places.js'), 'utf8'))(w); const key = p => `${p[0]}|${p[2]}|${p[3]}`, known = new Set(w.BMAP.places.map(key));
const out = {}, bad = [];
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.tsv')).sort()) {
  const slug = f.slice(0, -4), book = slug.replace(/_/g, ' '), B = out[book] = {};
  for (const l of fs.readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
    if (!l || l[0] === '#') continue; const [c, a, os] = l.split('\t');
    const md = fs.readFileSync(path.join(__dirname, slug, `${slug}_${c.padStart(2, '0')}.md`), 'utf8').replace(/\*/g, '').split('\n').map(x => x.replace(/^\s*- /, ''));
    const n = md.filter(x => x.startsWith(a)).length; if (n !== 1) bad.push(`${book} ${c}: Absatz ${n}×: ${a}`);
    const o = os.split(', ').map(x => { const i = x.indexOf('='), k = x.slice(i + 1); if (!known.has(k)) bad.push(`${book} ${c}: Ort fehlt auf der Karte: ${x}`); return [x.slice(0, i), k]; });
    (B[c] ||= []).push({ a, o });
  }
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'vfv-orte.js'), '// Orte zu „Urim“, erzeugt von tools/vers-fuer-vers/orte.cjs aus tools/vers-fuer-vers/orte/*.tsv\nwindow.VFV_ORTE = ' + JSON.stringify(out) + ';\n');
for (const [b, cs] of Object.entries(out)) { const l = Object.values(cs).flat(); console.log(`${b}: ${l.length} Absätze, ${l.reduce((n, x) => n + x.o.length, 0)} Orte`); }
