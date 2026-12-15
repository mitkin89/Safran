// Bavli: eindeutige Abweichungen bei gleicher punktierter Form vereinheitlichen.
// Gleiche punktierte Form + gleiche Grundform: hat die Mehrheit (≥ 95 %, ≥ 20 Stellen) einen anderen Stamm, oder bei
// Partizipien die andere Lesart aktiv/passiv, wird die Minderheit auf die häufigste vollständige Analyse der Mehrheit
// gesetzt. Ausgenommen sind Formen, deren Punktierung zwei Stämme zulässt (EXCLUDE). Bedeutung, Rolle und Notiz bleiben.
// Die erzeugten Wortkarten (gemara/*.js) bleiben unverändert: Ergebnis ist eine Überlagerung talmud-index/harmonize.js
// (Wortkarte an der Stelle, Talmud-Index) und harmonize.tsv als Nachweis für den Wortkarten-Aufbau.
// Nach jedem Neuaufbau der Wortkarten erneut ausführen: node tools/talmud-index/harmonize.cjs (danach build.cjs)
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..'), BM = require(path.join(ROOT, 'bavli-core.js'));
const EXCLUDE = new Set(['יַעֲלוּ', 'תִּבְּעֵי']); // Qal/Hif'il bzw. Pe'al/Itpe'el bei gleicher Punktierung möglich
const RE = /^([\s\S]*?\(window\.GEMARA_CARDS \?\?= \{\}\)\[("[^"]+")\] = )([\s\S]*);\n?$/;
const files = fs.readdirSync(path.join(ROOT, 'gemara')).filter(f => f.endsWith('.js')).sort(), books = {};
for (const f of files) { const s = fs.readFileSync(path.join(ROOT, 'gemara', f), 'utf8'), m = RE.exec(s); books[f] = {pre:m[1], data:JSON.parse(m[3]), nl:s.endsWith('\n')}; }
const mainKey = morph => { const p = morph.slice(1).split('/'), s = p[BM.mainIndex(morph)] || ''; return s[0] === 'V' ? s.slice(0, 3) : s[0] || ''; };
const groups = new Map();
for (const [f, {data:g}] of Object.entries(books)) for (const [addr, list] of Object.entries(g.units)) list.forEach((r, tok) => {
  const rd = r ? g.readings[r] : null, o = rd?.[2]?.[0]; if (!o || !o[1]) return;
  const head = BM.headLemma({lemma:o[0], morph:o[1]}) || o[0], k = rd[0] + '|' + head + '|' + o[1][0];
  if (!groups.has(k)) groups.set(k, []); groups.get(k).push({f, addr, tok, o, key:mainKey(o[1]), label:g.labels[rd[1]] || rd[1]});
});
const changes = [], review = []; // review: Abweichungen, die nicht eindeutig sind (Wortart, Zeitform, ausgenommene Formen)
for (const [k, arr] of groups) {
  if (arr.length < 20 || EXCLUDE.has(k.split('|')[0])) continue;
  const cnt = new Map(); for (const x of arr) cnt.set(x.key, (cnt.get(x.key) || 0) + 1);
  const [mk, mn] = [...cnt].sort((a, b) => b[1] - a[1])[0]; if (mn < 0.95 * arr.length) continue;
  if (mk[0] !== 'V') { for (const x of arr) if (x.key !== mk) review.push({...x, mk, mn, total:arr.length, form:k.split('|')[0]}); continue; }
  const full = new Map(); for (const x of arr) if (x.key === mk) { const fk = x.o[0] + '\t' + x.o[1]; full.set(fk, (full.get(fk) || 0) + 1); }
  const [lemma, morph] = [...full].sort((a, b) => b[1] - a[1])[0][0].split('\t');
  for (const x of arr) if (x.key !== mk && !(mk[0] === 'V' && x.key[0] === 'V' && (x.key[1] !== mk[1] || (/^[rs]$/.test(x.key[2]) && /^[rs]$/.test(mk[2]))))) review.push({...x, mk, mn, total:arr.length, form:k.split('|')[0]});
  for (const x of arr) {
    if (x.key === mk || x.key[0] !== 'V') continue;
    const stemDiff = x.key[1] !== mk[1], ptc = x.key[1] === mk[1] && /^[rs]$/.test(x.key[2]) && /^[rs]$/.test(mk[2]);
    if (!stemDiff && !ptc) continue; // (Zeitform bei gleichem Stamm: siehe review)
    changes.push({...x, lemma, morph, form:k.split('|')[0], majority:mn, total:arr.length});
  }
}
// Überlagerung schreiben: Titel → "[Adresse]#Wort" → [Grundform, Code, Hinweis]
const dafLabel = i => Math.floor(i / 2) + (i % 2 ? 'b' : 'a'), overlay = {};
const rows = ['Traktat\tStelle\tForm\tvorher\tnachher\tGrundlage\tbisherige Herkunft'];
for (const c of changes) {
  const g = books[c.f].data, o = g.readings[g.units[c.addr][c.tok]][2][0], a = JSON.parse(c.addr);
  (overlay[g.title] ||= {})[c.addr + '#' + c.tok] = [c.lemma, c.morph, 'Safran-Formabgleich: dieselbe punktierte Form ist an ' + c.majority + ' von ' + c.total + ' Stellen so bestimmt; vorher ' + o[0] + ' ' + o[1]];
  rows.push([g.title, dafLabel(a[0]) + ':' + (a[1] + 1) + '.' + (c.tok + 1), c.form, o[0] + ' ' + o[1], c.lemma + ' ' + c.morph, c.majority + '/' + c.total, c.label].join('\t'));
}
fs.mkdirSync(path.join(ROOT, 'talmud-index'), {recursive:true});
fs.writeFileSync(path.join(ROOT, 'talmud-index', 'harmonize.js'), '// Erzeugt mit tools/talmud-index/harmonize.cjs: vereinheitlichte Bestimmungen gleicher punktierter Formen (Bavli)\nwindow.TALMUD_HARMONIZE=' + JSON.stringify(overlay) + ';\n');
fs.writeFileSync(path.join(__dirname, 'harmonize.tsv'), rows.join('\n') + '\n');
// Prüfliste: nicht eindeutige Abweichungen, nach Form gruppiert und nach Häufigkeit sortiert
const rv = new Map(); for (const x of review) { const k = x.form + '\t' + x.mk + ' (' + x.mn + '/' + x.total + ')\t' + x.key; if (!rv.has(k)) rv.set(k, []); const a = JSON.parse(x.addr); rv.get(k).push(books[x.f].data.title + ' ' + dafLabel(a[0]) + ':' + (a[1] + 1) + '.' + (x.tok + 1)); }
fs.writeFileSync(path.join(__dirname, 'pruefliste.tsv'), ['Form\tMehrheit\tabweichend\tAnzahl\tStellen', ...[...rv].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => k + '\t' + v.length + '\t' + v.slice(0, 20).join(', ') + (v.length > 20 ? ' …' : ''))].join('\n') + '\n');
console.log({changes:changes.length, tractates:Object.keys(overlay).length, review:review.length, reviewGroups:rv.size});
