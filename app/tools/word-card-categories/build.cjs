'use strict';
// Sachkategorien für die Grundformen der Mischna (Kaufmann) und Tosefta (Wien) in den Wortkarten:
//  s – SDBH-Kategorien (MACULA) des gleich geschriebenen Tanach-Substantivs (domains/lexicon.js, oshb-lemmas.js); nur Nomina
//  l – Löw, Flora der Juden: Hebräischer Pflanzenname (Steckbriefe, sonst Register Bd. IV) → Pflanzenfamilie bzw. Kapitel
//  k – Krauss, Talmudische Archäologie: Hebräisch-aramäisches Wortregister → Kapitel › Abschnitt › Paragraph
// Abgleich nach Konsonanten (ohne Vokale, Schlussbuchstaben normalisiert). Ausgabe: word-card-categories.js
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib');
const ROOT = path.resolve(__dirname, '../..');
const fold = s => String(s || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const load = file => { const c = {window: {}}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), c); return c.window; };
const dict = id => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'bundled/dict', id + '.json.gz'))));
const doc = rel => JSON.parse(fs.readFileSync(path.join(ROOT, 'bundled', rel), 'utf8'));
const plain = s => String(s).replace(/<sup class="footnote-marker">.*?<\/i>/gs, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// 1. Grundformen der Mischna und Tosefta mit Wortart
const D = load('word-card-corpora-data.js').WORD_CARD_CORPORA, heads = new Map();
for (const [head, rows] of Object.entries(D.hebrew)) for (const [, morph, packed] of rows) {
  const corpus = D.works[D.places[packed[0]][0]][3]; if (corpus !== 'Mishnah' && corpus !== 'Tosefta') continue;
  const k = fold(head); if (!k) continue;
  const h = heads.get(k) || {noun: false, verb: false}; heads.set(k, h);
  if (corpus === 'Mishnah') { const seg = String(morph).replace(/^H/, '').split('/').find(p => /^[NVA]/.test(p)) || ''; if (/^[NA]/.test(seg)) h.noun = true; if (/^V/.test(seg)) h.verb = true; }
  else if (morph?.pos?.includes('Verb')) h.verb = true; else h.noun = true;
}

// 2. SDBH über das gleich geschriebene Tanach-Wort
const LEM = load('oshb-lemmas.js').OSHB_LEMMAS, LEX = load('domains/lexicon.js').SDBH_LEXICON, byCons = new Map();
for (const [key, l] of Object.entries(LEM)) { const m = /^(\d+)\s*([a-z]?)$/.exec(key); if (!m) continue; const n = m[1].padStart(4, '0'), cats = LEX[n + m[2]] || (!m[2] && LEX[n + 'a']) || LEX[n]; if (!cats) continue;
  const k = fold(l[0]); const a = byCons.get(k) || []; a.push({key, cats}); byCons.set(k, a); }

// 3. Krauss: Paragraph → Kapitel, Abschnitt, Titel
const TA = doc('own/Talmudische Archäologie/de/Samuel Krauss, Talmudische Archäologie, Bände I–III (Leipzig 1910–1912) – Transkription mit Claude.json');
const taChain = []; let chapter = '', part = '';
TA.text.forEach((sec, i) => {
  for (const p of sec.slice(0, 3)) {
    const t = plain(p); let m;
    if ((m = /^([IVX]+)\.\s+(.{3,60}?)\.?$/.exec(t))) { chapter = m[2]; part = ''; }
    else if ((m = /^[A-H]\.\s+(.{3,60}?)\.?$/.exec(t))) part = m[1];
  }
  const first = plain(sec.find(p => /^\s*(<b>)?\s*\d+\./.test(plain(p)) && /^\d+\./.test(plain(p))) || '');
  const m = /^(\d+)\.\s+([^.]{2,45}?)\./.exec(first), title = m && m[2].split(' ').length <= 5 && !/[א-ת]/.test(m[2]) ? m[1] + '. ' + m[2] : '';
  taChain[i + 1] = /^Nachträge/.test(plain(sec[0] || '')) ? null : [chapter, part, title].filter(Boolean);
});
const words = new Map(), add = (k, f, v) => { const w = words.get(k) || {}; (w[f] ||= []); if (!w[f].some(x => JSON.stringify(x) === JSON.stringify(v))) w[f].push(v); words.set(k, w); };
const K = dict('a165571fb5cb');
K.heads.forEach((hs, i) => {
  if (!/Hebräisch-aramäisch/.test(K.html[i])) return;
  const refs = [...K.html[i].matchAll(/data-sref="Talmudische Archäologie (\d+):(\d+)"/g)];
  for (const h of hs) { const k = fold(h); if (!heads.has(k)) continue;
    for (const [, sec, par] of refs) { const c = taChain[+sec]; if (c?.length) add(k, 'k', [c.join(' › '), 'Talmudische Archäologie ' + sec + ':' + par]); } }
});

// 4. Löw: Steckbriefe (Familie, lateinischer und deutscher Name), sonst Register → Abschnitt der Flora
const FL = doc('own/Flora der Juden/de/Immanuel Löw, Die Flora der Juden, Bände I–IV (Wien und Leipzig 1924–1934) – Transkription mit Claude.json');
const flTitle = FL.text.map(sec => plain(sec[0] || '').replace(/\s*\[.*$/, '').replace(/\.$/, '').replace(/^\d+a?\.?\s+/, ''));
const family = t => /^[A-Z][a-zä]+(?:aceae|ae)(?: \(.*\))?$/.test(t);
const S = dict('1642ad43f5b7'), steck = new Set();
S.heads.forEach((hs, i) => {
  const m = /<b>(.*?)<\/b>(?: – ([^<]*))?(?: <span class="dl-note">\((.*?)\)<\/span>)?/.exec(S.html[i]); if (!m) return;
  const ref = /data-sref="(Flora der Juden \d+:\d+)"/.exec(S.html[i])?.[1] || '';
  const he = [...S.html[i].matchAll(/<i>Hebräisch:<\/i>(.*?)<\/div>/gs)].flatMap(x => [...x[1].matchAll(/<span dir="auto">([^<]*)<\/span>/g)].map(y => y[1]).filter(y => !/\[\?\]$/.test(y))); // fragliche Zuordnungen [?] nicht
  for (const h of he) { const k = fold(h); if (!heads.has(k)) continue; steck.add(k);
    add(k, 'l', [[m[3], [m[1], m[2]?.trim()].filter(Boolean).join(' – ')].filter(Boolean).join(' › '), ref]); }
});
const R = dict('3223077d1128');
R.heads.forEach((hs, i) => {
  if (!/Pflanzennamen/.test(R.html[i])) return; // das Register der „Wörter und Glossen“ nennt keine Pflanzen
  const refs = [...R.html[i].matchAll(/data-sref="Flora der Juden (\d+):(\d+)"/g)];
  // die Pflanzenfamilie mit den meisten Verweisen, sonst das erste Kapitel; fragliche Namen („נחל?“) nicht
  const fams = new Map(); for (const r of refs) if (family(flTitle[+r[1] - 1])) fams.set(r[1], [...(fams.get(r[1]) || []), r]);
  const best = [...fams.values()].sort((a, b) => b.length - a.length)[0];
  for (const h of hs) { const k = fold(h); if (!heads.has(k) || steck.has(k) || !/[א-ת]/.test(h) || /\?/.test(h)) continue;
    const r = best ? best[0] : refs[0]; if (!r) continue;
    add(k, 'l', [flTitle[+r[1] - 1], 'Flora der Juden ' + r[1] + ':' + r[2]]); }
});

// 5. SDBH zuletzt, nur für Nomina
let sdbh = 0;
for (const [k, h] of heads) { if (!h.noun) continue; const list = byCons.get(k); if (!list) continue;
  const m = new Map(); for (const {cats} of list) for (const [code, n] of cats) m.set(code, (m.get(code) || 0) + n);
  const w = words.get(k) || {}; w.s = [...m].sort((a, b) => b[1] - a[1]); words.set(k, w); sdbh++; }

const out = Object.fromEntries([...words].sort((a, b) => a[0].localeCompare(b[0])));
for (const w of Object.values(out)) for (const f of ['k', 'l']) if (w[f]) w[f] = w[f].slice(0, 6);
fs.writeFileSync(path.join(ROOT, 'word-card-categories.js'), '// Erzeugt von tools/word-card-categories/build.cjs. SDBH-Kategorien aus MACULA Hebrew (CC BY-SA 4.0); Löw und Krauss nach ihren Registern in Safran.\nwindow.WORD_CARD_CATEGORIES=' + JSON.stringify(out) + ';\n');
const count = f => Object.values(out).filter(w => w[f]).length;
console.log({heads: heads.size, withCategory: Object.keys(out).length, sdbh, loew: count('l'), krauss: count('k')});
