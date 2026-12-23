// Bavli: unsichere Bestimmungen („unsichere Analyse“, „vorläufige Formanalyse“, „Formvorschlag“) nach der punktierten Form klären.
//  E  entscheidungen.tsv: je Form einzeln festgelegt
//  G  gelesen.txt: durchgesehene häufige Formen, deren führende Bestimmung (≥ 70 %) übernommen wird
//  S  dieselbe Form ist an mindestens 5 Stellen sicherer bestimmt, zu ≥ 95 % gleich; eine abweichende Bestimmung, die dort nie vorkommt, wird angeglichen
// offen.txt: mehrdeutige Formen, bleiben unverändert. Hebräisch/Aramäisch wird außer bei E nie umgestellt.
// Ergebnis: ../../bavli-formen.js (Überlagerung; gemara/*.js bleibt unverändert) und bericht.tsv.
// Aufruf: node tools/bavli-formen/build.cjs   (danach tools/talmud-index/build.cjs)
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..'), rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const words = s => new Set(s.split(/\s+/).filter(Boolean));
const GEL = words(rd('gelesen.txt')), OFF = words(rd('offen.txt')), DEC = new Map();
for (const l of rd('entscheidungen.tsv').split('\n')) { if (!l.trim() || l[0] === '#') continue; const [f, a, b, c] = l.split('\t'); if (!a || !/^[HA]/.test(b) || a.split('/').length > b.split('/').length) throw new Error(l); DEC.set(f, [a, b, c || '']); }
const isWeak = l => !/KI/.test(l) && /unsicher|vorläuf|Formvorschlag|ergänzend/.test(l);
const w = {}; w.window = w; for (const f of fs.readdirSync(path.join(ROOT, 'gemara')).filter(f => f.endsWith('.js')).sort()) vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'gemara', f), 'utf8'), {window:w});
const F = new Map(); let weakN = 0;
for (const g of Object.values(w.GEMARA_CARDS)) { const x = g.sourceReviews; for (const [a, list] of Object.entries(g.units)) list.forEach((r, i) => {
  const b = r ? g.readings[r] : null; if (!b) return; const v = g.verbReviews?.[a]?.[i] ?? x?.readings[x.units[a]?.[i]], h = v && v[0] === b[0] ? v : b, o = h[2][0]; if (!o || !o[0]) return;
  const label = g.labels[h[1]] || h[1]; let e = F.get(h[0]); if (!e) F.set(h[0], e = {W:new Map(), S:new Map()}); const k = o[0] + '\t' + o[1];
  if (isWeak(label)) { weakN++; e.W.set(k, (e.W.get(k) || 0) + 1); } else if (!/unsicher|offen|mehrere/i.test(label)) e.S.set(k, (e.S.get(k) || 0) + 1);
}); }
const sort = m => [...m].sort((a, b) => b[1] - a[1]), sum = m => [...m.values()].reduce((a, b) => a + b, 0);
const mainOf = m => m.slice(1).split('/').filter(x => !/^S/.test(x)).pop() || '', bare = x => x.replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
// Regel S gleicht nur Grundform, Wortart, Vorsilben/Suffixe und Verbstamm an. Was vom Satz abhängt (Status, Person, Zeitform), bleibt.
// Nomen → Verb nur, wenn das „Nomen“ bloß die Wurzel ist, die nicht der Form entspricht (נִגְמַר als Nomen גמר).
function allowed(form, from, to) {
  const [l1, m1] = from.split('\t'), [l2, m2] = to.split('\t'), a = mainOf(m1), b = mainOf(m2);
  if (a[0] === 'N' && b[0] === 'V') return !/\/S/.test(m1) && m1.startsWith('HNcm') && bare(form) !== bare(l1);
  if (l1 !== l2 || a[0] !== b[0] || m1.split('/').length !== m2.split('/').length) return true;
  return a[0] === 'V' && a[1] !== b[1];
}
const out = {}, rows = [], st = {unsicher:weakN, E:0, G:0, S:0, geändert:0, bestätigt:0};
const put = (f, k, n, to, why, gloss) => { const [l, m] = k.split('\t'), same = l + '\t' + m === to; (out[f] ||= {})[l + '|' + m] = same && !gloss ? why : [why, ...to.split('\t'), gloss || '']; st[why] += n; st[same ? 'bestätigt' : 'geändert'] += n; if (!same) rows.push([why, f, l, m, ...to.split('\t'), n]); };
for (const [f, e] of F) {
  if (!e.W.size || OFF.has(f)) continue;
  if (DEC.has(f)) { const [l, m, g] = DEC.get(f); for (const [k, n] of e.W) put(f, k, n, l + '\t' + m, 'E', g); continue; }
  const lang = k => k.split('\t')[1][0], S = sort(e.S), sn = sum(e.S);
  if (sn >= 5 && S[0][1] / sn >= .95) { for (const [k, n] of e.W) if (k === S[0][0] || !e.S.has(k) && lang(k) === lang(S[0][0]) && allowed(f, k, S[0][0])) put(f, k, n, S[0][0], 'S'); continue; }
  if (GEL.has(f)) for (const L of 'HA') { // je Sprache
    const all = new Map(); for (const m of [e.W, e.S]) for (const [k, n] of m) if (lang(k) === L) all.set(k, (all.get(k) || 0) + n);
    const A = sort(all), an = sum(all); if (!A.length || A[0][1] / an < .7) continue;
    if (sum(new Map([...e.W].filter(([k]) => lang(k) === L))) < .3 * sum(e.W)) continue; // Nebensprache: zu wenig Grundlage
    for (const [k, n] of e.W) if (lang(k) === L) put(f, k, n, A[0][0], 'G');
  }
}
fs.writeFileSync(path.join(ROOT, 'bavli-formen.js'), `// Erzeugt mit tools/bavli-formen/build.cjs: unsichere Bestimmungen des Bavli nach der punktierten Form geklärt
(function(w){
const D=${JSON.stringify(out)};
const LABEL={E:'Form einzeln geprüft (KI) · nicht im Satz',G:'Häufige Form durchgesehen (KI) · nicht im Satz',S:'Wie dieselbe Form an sicherer bestimmten Stellen'};
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
// → {lemma, morph, gloss (oder ''), label, changed} oder null; nur für unsichere Bestimmungen
w.bavliForm=function(form,lemma,morph,label){
  if(/KI/.test(label)||!/unsicher|vorläuf|Formvorschlag|ergänzend/.test(label)||!has(D,form))return null;
  const k=lemma+'|'+morph,d=D[form]; if(!has(d,k))return null; const x=d[k];
  return typeof x==='string'?{lemma,morph,gloss:'',label:LABEL[x],changed:false}:{lemma:x[1],morph:x[2],gloss:x[3],label:LABEL[x[0]],changed:x[1]!==lemma||x[2]!==morph};
};
})(typeof window==='undefined'?module.exports:window);
`);
fs.writeFileSync(path.join(__dirname, 'bericht.tsv'), ['Regel\tForm\tGrundform bisher\tCode bisher\tGrundform neu\tCode neu\tStellen', ...rows.sort((a, b) => b[6] - a[6]).map(r => r.join('\t'))].join('\n') + '\n');
console.log({...st, Formen:Object.keys(out).length, KB:Math.round(fs.statSync(path.join(ROOT, 'bavli-formen.js')).size / 1024)});
