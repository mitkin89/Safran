// Bavli: Bedeutungen („Glossen“) der Wortkarten berichtigen.
// Viele Wortkarten tragen eine „Glosse zur Grundform“, die nur nach den Konsonanten gewählt war – ohne Wortart und Verbstamm
// (עֵדִים „noch“ statt „Zeuge“, לְרַבּוֹת „Rabbi“ statt „einschließen“). Die Tabelle glossen-*.txt gibt die Bedeutung nach
// Grundform und Klasse (Wortart, bei Verben Stammgruppe); siehe README.md.
//  1. Karten mit dem Vermerk „Glosse zur Grundform“ erhalten die Bedeutung aus der Tabelle.
//  2. Karten, deren Bedeutung eine andere Person oder Zahl nennt als die Bestimmung, erhalten ebenfalls die Bedeutung der Grundform.
//  3. formen.txt: einzelne Formen.
// Die erzeugten Wortkarten (gemara/*.js) bleiben unverändert; Ergebnis ist die Überlagerung ../../bavli-glossen.js und bericht.tsv.
// Nach jedem Neuaufbau der Wortkarten erneut ausführen: node tools/bavli-glossen/build.cjs
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..'), {main, cls, table} = require('./lib.cjs');
const T = table(), bare = s => s.replace(/[\u0591-\u05c7]/g, '');
const FORMS = {}; for (const l of fs.readFileSync(path.join(__dirname, 'formen.txt'), 'utf8').split('\n')) { if (!l.trim() || l[0] === '#') continue; const [f, o, n] = l.split('\t'); FORMS[f + '|' + o] = n; }
const PERSON = [[/^(?:und |dass )?ich\b/, '1', 's'], [/^(?:und |dass )?wir\b/, '1', 'p'], [/^(?:und |dass )?du\b/, '2', 's'], [/^(?:und |dass )?ihr (?=\S+t\b)/, '2', 'p'], [/^(?:und |dass )?er\b/, '3', 's'], [/^(?:und |dass )?sie (?:\S+ )*\S+en\b/, '3', 'p']];
function otherPerson(morph, gloss) {
  const M = main(morph); if (M[0] !== 'V' || !/[pqiwjhv]/.test(M[2] || '') || M.length < 6) return false;
  if (/^(?:und |dass )?sie\b/.test(gloss) && M[4] !== 'm' && M[4] !== 'c') return false; // „sie“ kann weibliche Einzahl sein
  for (const [re, p, n] of PERSON) if (re.test(gloss)) return /[123]/.test(M[3]) && M[3] !== p || /[sp]/.test(M[5]) && M[5] !== n;
  return false;
}
const base = {...T}, forms = {}, rows = new Map(), used = new Set(), stat = {Grundform:0, Person:0, Form:0, gleich:0};
const win = {}; win.window = win;
for (const f of fs.readdirSync(path.join(ROOT, 'gemara')).filter(f => f.endsWith('.js')).sort()) vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'gemara', f), 'utf8'), {window:win});
for (const g of Object.values(win.GEMARA_CARDS)) for (const [addr, list] of Object.entries(g.units)) list.forEach((r, i) => {
  const b = r ? g.readings[r] : null; if (!b) return;
  const x = g.sourceReviews, v = g.verbReviews?.[addr]?.[i] ?? x?.readings[x.units[addr]?.[i]], rd = v && v[0] === b[0] ? v : b, o = rd[2][0]; if (!o || !o[0]) return;
  const [lemma0, morph, , old, , note] = o, lemma = lemma0.split('/').pop(), c = cls(morph), key = T[lemma + '|' + c] ? lemma + '|' + c : bare(lemma) + '|' + c, entry = T[key];
  let neu, why;
  if (FORMS[rd[0] + '|' + old]) { neu = FORMS[rd[0] + '|' + old]; why = 'Form'; forms[rd[0] + '|' + old] = neu; }
  else if (/Glosse zur Grundform/.test(note || '')) { if (!entry) return; neu = entry; why = 'Grundform'; base[lemma + '|' + c] = neu; }
  else if (entry && otherPerson(morph, old || '')) { neu = entry; why = 'Person'; forms[rd[0] + '|' + old] = neu; }
  else return;
  used.add(key); if (neu === old) { stat.gleich++; return; } stat[why]++;
  const k = [why, lemma, c, old, neu].join('\t'); let e = rows.get(k); if (!e) rows.set(k, e = {n:0, f:new Set()}); e.n++; if (e.f.size < 4) e.f.add(rd[0]);
});
const js = `// Erzeugt mit tools/bavli-glossen/build.cjs: berichtigte Bedeutungen der Bavli-Wortkarten
(function(w){
const base=${JSON.stringify(base)},forms=${JSON.stringify(forms)};
const ARAM={q:'q',Q:'s',p:'p',a:'h',h:'h',e:'h',i:'N',P:'t',t:'t',w:'H'};
${main.toString().startsWith('function') ? main.toString() : 'const main=' + main.toString() + ';'}
${cls.toString()}
// Bedeutung der Karte: Form → Tabelle nach Grundform (nur bei „Glosse zur Grundform“) → unverändert
w.bavliGloss=function(form,lemma,morph,gloss,note){
  const f=forms[form+'|'+gloss]; if(f&&Object.prototype.hasOwnProperty.call(forms,form+'|'+gloss))return f;
  if(!/Glosse zur Grundform/.test(note||''))return gloss;
  const k=String(lemma||'').split('/').pop()+'|'+cls(morph); return Object.prototype.hasOwnProperty.call(base,k)?base[k]:gloss;
};
})(typeof window==='undefined'?module.exports:window);
`;
fs.writeFileSync(path.join(ROOT, 'bavli-glossen.js'), js);
fs.writeFileSync(path.join(__dirname, 'bericht.tsv'), ['Regel\tGrundform\tKlasse\tbisher\tneu\tStellen\tFormen', ...[...rows].sort((a, b) => b[1].n - a[1].n).map(([k, e]) => k + '\t' + e.n + '\t' + [...e.f].join(' '))].join('\n') + '\n');
console.log({...stat, Tabelle:Object.keys(T).length, benutzt:used.size, Paare:rows.size, KB:Math.round(js.length / 1024)});
