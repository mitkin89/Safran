'use strict';
// Sachkategorien für die Grundformen der Mischna (Kaufmann) und Tosefta (Wien) in den Wortkarten:
//  s – SDBH-Kategorien (MACULA) des gleich geschriebenen Tanach-Substantivs (domains/lexicon.js, oshb-lemmas.js); nur Nomina
//  l – Löw, Flora der Juden: Hebräischer Pflanzenname (Steckbriefe, sonst Register Bd. IV) → Pflanzenfamilie bzw. Kapitel
//  k – Krauss, Talmudische Archäologie: Hebräisch-aramäisches Wortregister → Kapitel › Abschnitt › Paragraph
// Abgleich nach Konsonanten (ohne Vokale, Schlussbuchstaben normalisiert). Ausgabe: word-card-categories.js
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib');
const ROOT = path.resolve(__dirname, '../..');
const fold = s => String(s || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
// Punktierung zum Vergleich: Buchstaben, Vokale, Schin/Sin-Punkt; ohne Dagesch, Meteg, Akzente
const pointing = s => String(s || '').normalize('NFD').replace(/[\u0591-\u05af\u05bc\u05bd\u05bf\u05c0\u05c3-\u05c6]/g, '').replace(/[^\u05b0-\u05bb\u05c1\u05c2\u05c7\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const pointed = s => /[\u05b0-\u05bb]/.test(String(s).normalize('NFD'));
const load = file => { const c = {window: {}}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), c); return c.window; };
const dict = id => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'bundled/dict', id + '.json.gz'))));
const doc = rel => JSON.parse(fs.readFileSync(path.join(ROOT, 'bundled', rel), 'utf8'));
const plain = s => String(s).replace(/<sup class="footnote-marker">.*?<\/i>/gs, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// 1. Grundformen der Mischna und Tosefta mit Wortart
const D = load('word-card-corpora-data.js').WORD_CARD_CORPORA, heads = new Map();
for (const [head, rows] of Object.entries(D.hebrew)) for (const [, morph, packed] of rows) {
  const corpus = D.works[D.places[packed[0]][0]][3]; if (corpus !== 'Mishnah' && corpus !== 'Tosefta') continue;
  const k = fold(head); if (!k) continue;
  const h = heads.get(k) || {noun: false, verb: false, spell: new Set(), orig: []}; heads.set(k, h); if (!h.orig.includes(head)) h.orig.push(head); if (pointed(head)) h.spell.add(pointing(head));
  if (corpus === 'Mishnah') { const seg = String(morph).replace(/^H/, '').split('/').find(p => /^[NVA]/.test(p)) || ''; if (/^[NA]/.test(seg)) h.noun = true; if (/^V/.test(seg)) h.verb = true; }
  else if (morph?.pos?.includes('Verb')) h.verb = true; else h.noun = true;
}

// 2. SDBH über das gleich geschriebene Tanach-Wort
const POS = load('oshb-lemma-pos.js').OSHB_LEMMA_POS, LEM = load('oshb-lemmas.js').OSHB_LEMMAS, LEX = load('domains/lexicon.js').SDBH_LEXICON, byCons = new Map();
for (const [key, l] of Object.entries(LEM)) { const m = /^(\d+)\s*([a-z]?)$/.exec(key); if (!m) continue; const n = m[1].padStart(4, '0'), cats = LEX[n + m[2]] || (!m[2] && LEX[n + 'a']) || LEX[n];
  const k = fold(l[0]); const a = byCons.get(k) || []; a.push({key, cats, p: pointing(l[0]), pos: POS[key]?.[0] || '', freq: POS[key]?.[1] || 0}); byCons.set(k, a); }
// Tanach-Wörter für eine Grundform: bei punktierter Grundform die gleich punktierten, sonst alle mit denselben Konsonanten
// punktiert, aber kein gleich punktiertes Tanach-Wort (עֲבֵרָה ≠ עֲבָרָה): kein Übertrag
const tanach = (k, h) => { const all = byCons.get(k) || [], same = all.filter(x => h.spell.has(x.p)); return same.length ? {list: same, exact: true} : {list: h.spell.size ? [] : all, exact: false}; };
const isPlant = cats => cats?.some(([c]) => c.startsWith('001003') || c.startsWith('001004003')); // Pflanzen und pflanzliche Nahrung (Weizen, Feige)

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
  for (const h of he) { const k = fold(h); if (!heads.has(k)) continue; const t = tanach(k, heads.get(k)); if (t.exact && !t.list.some(x => isPlant(x.cats))) continue; steck.add(k);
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
    const r = best?.[0]; if (!r) continue; // nur Verweise in einen Pflanzenfamilien-Abschnitt, nicht bloße Erwähnungen
    const t = tanach(k, heads.get(k)); if (t.exact && !t.list.some(x => isPlant(x.cats))) continue;
    add(k, 'l', [flTitle[+r[1] - 1], 'Flora der Juden ' + r[1] + ':' + r[2]]); }
});

// 5. SDBH zuletzt, nur für Nomina
let sdbh = 0;
const sdbhOf = list => { const m = new Map(); for (const {cats, pos, freq} of list) if (pos === 'N' || !pos) for (const [code, n] of cats || []) if (code.length > 3 && (!freq || n * 5 >= freq)) m.set(code, (m.get(code) || 0) + n); return [...m].sort((a, b) => b[1] - a[1]); };
// nur Gattungsnamen des Tanach; eine Kategorie zählt, wenn sie mindestens ein Fünftel der Belege des Tanach-Wortes trägt
// (כֹּל ist einmal unter 5201 Belegen als Geländeform markiert); die bloße Oberkategorie „Dinge“ (001) nicht.
// Je Punktierung getrennt (sp), damit בְּרָכָה nicht die Kategorie von בְּרֵכָה erhält; s für unpunktierte Grundformen
for (const [k, h] of heads) { if (!h.noun) continue; const all = byCons.get(k) || []; if (!all.length) continue;
  const sp = {}; for (const p of h.spell) { const x = sdbhOf(all.filter(y => y.p === p)); if (x.length) sp[p] = x; }
  // unpunktiert: nur wenn die kategorisierten Belege mindestens ein Drittel aller Belege der gleich geschriebenen Tanach-Nomina ausmachen
  // (דבר ist fast immer דָּבָר „Wort“, selten דֹּבֶר „Weide“)
  const s = sdbhOf(h.spell.size ? all.filter(y => h.spell.has(y.p)) : all), raw = sdbhOf(all), nouns = all.filter(y => y.pos === 'N' || !y.pos);
  const un = raw.reduce((t, x) => t + x[1], 0) * 3 >= nouns.reduce((t, y) => t + (y.freq || 0), 0) ? raw : [];
  if (!s.length && !un.length && !Object.keys(sp).length) continue;
  const w = words.get(k) || {}; if (un.length) w.s = un; if (h.spell.size) w.sp = sp; words.set(k, w); sdbh++; }

const out = Object.fromEntries([...words].sort((a, b) => a[0].localeCompare(b[0])));
for (const w of Object.values(out)) for (const f of ['k', 'l']) if (w[f]) w[f] = w[f].slice(0, 6);
// 5b. Deutsche Wiedergaben: aus den Tanach-Interlinearen (interlin-ren.js) je deutschem Wortstamm die SDBH-Kategorien der Wörter,
// die so übersetzt werden („Krug“ → Gefäße, „Leuchter“ → Leuchter). Damit wird jede Mischna-Stelle über ihre Wiedergabe
// bei Mischnajot und Goldschmidt eingeordnet; die Wiedergabe entscheidet auch zwischen Homographen (חצב „Krug“, nicht Meerzwiebel).
const deStem = w => { let x = String(w).toLowerCase().replace(/ß/g, 'ss').replace(/th/g, 't').replace(/[äöü]/g, c => ({ä: 'a', ö: 'o', ü: 'u'})[c]).replace(/[^a-z]/g, '');
  for (const e of ['ern', 'er', 'en', 'es', 'e', 'n', 's']) if (x.length > e.length + 2 && x.endsWith(e)) { x = x.slice(0, -e.length); break; } return x; };
const DE_SKIP = new Set('der die das den dem des ein eine einen einem einer eines und oder zu zum zur im in ins am an auf von vom bei beim mit für aus nach über unter vor als wie so auch nicht kein keine sein seine ihr ihre ihren sich man es er sie wird werden ist sind war hat haben dass daß wenn ob aber denn da dann'.split(' '));
const IR = load('interlin-ren.js').INTERLIN_REN, deMap = new Map();
for (const [ed, lemmas] of Object.entries(IR.tr)) { if (ed === 'JPS1985') continue;
  for (const [key, [labels]] of Object.entries(lemmas)) {
    // alle Wiedergaben zählen (auch von Wörtern ohne Kategorie), damit „Worte“ (meist דָּבָר) nicht über פֶּה zu „Körper“ wird
    const m = /^(\d+)\s*([a-z]?)$/.exec(key), n = m ? m[1].padStart(4, '0') : '', freq = POS[key]?.[1] || 0, noun = !POS[key]?.[0] || POS[key][0] === 'N';
    const cats = m ? LEX[n + m[2]] || (!m[2] && LEX[n + 'a']) || LEX[n] : null;
    const top = noun ? (cats || []).filter(([c, k]) => c.length > 3 && (!freq || k * 5 >= freq))[0] : null;
    for (const group of labels) for (const [form, cnt] of group.slice(1)) {
      const words = String(form).split(/\s+/).filter(w => w && !DE_SKIP.has(w.toLowerCase())); const st = deStem(words[words.length - 1] || ''); if (st.length < 3) continue;
      const mm = deMap.get(st) || new Map(); mm.set('', (mm.get('') || 0) + cnt); if (top) mm.set(top[0], (mm.get(top[0]) || 0) + cnt); deMap.set(st, mm); } } }
// eindeutige Stämme: mindestens drei Belege, die häufigste Kategorie mit mindestens 60 %
// eindeutige Stämme: mindestens fünf Belege, und mindestens 75 % aller Tanach-Wiedergaben dieses Stamms tragen dieselbe Kategorie
const deCat = new Map(); for (const [st, mm] of deMap) { const tot = mm.get('') || 0, all = [...mm].filter(([c]) => c).sort((a, b) => b[1] - a[1]); if (tot >= 5 && all[0] && all[0][1] >= 0.75 * tot) deCat.set(st, all[0][0]); }
// nur Substantive der Wiedergabe: bei Mischnajot großgeschriebene Wörter (außer am Satzanfang, wenn sie nicht als Substantiv bekannt sind),
// bei Goldschmidt (Großschrift) die Wörter, die er selbst großschreibt (mishnah-german-case.js); so wird „wegen“ nicht zu „Weg“
const NOUNS = new Set(load('mishnah-german-case.js').MISHNAH_GERMAN_CAPITALISED);
const nounsOf = (text, caps) => { const ws = text.split(/[\s,.;:!?()\[\]„“"…]+/).filter(Boolean);
  return ws.filter((w, i) => { const l = w.toLowerCase(); if (DE_SKIP.has(l)) return false; if (caps) return NOUNS.has(l.normalize('NFC').replace(/\p{M}/gu, ''));
    return /^[A-ZÄÖÜ]/.test(w) && (i > 0 || NOUNS.has(l)); }); };
// zusammengesetzte Wörter: der längste bekannte Schlussteil („Grünkraut“ → Kraut, „Kohlenpfanne“ → Pfanne)
// Ergänzung für häufige Sachwörter der Mischna, die als Übersetzung im Tanach fehlen oder zu selten sind (redaktionell)
const DE_EXTRA_RAW = {Gemüse: '001003001', Kraut: '001003001', Leuchte: '001004001012', Laterne: '001004001012', Fass: '001004001003', Trichter: '001004001003', Spund: '001004001003',
  Traube: '001004003004', Schreibzeug: '001004001014', Getränk: '001006007', Kriechtier: '001001002001006', Hohlgefäß: '001004001003', Topfscherbe: '001004001003', Glas: '001006009', Ofen: '001004001007', Bank: '001004001008', Haut: '001001002', Mund: '001001002', Knochen: '001001002', Fell: '001001002',
  Röhre: '001004001', Kamm: '001004001017', Nadel: '001004001017', Messer: '001004001017', Sieb: '001004001003', Becher: '001004001003', Flasche: '001004001003'};
const DE_EXTRA = Object.fromEntries(Object.entries(DE_EXTRA_RAW).map(([w, c]) => [deStem(w), c]));
const deLookup = w => { const st = deStem(w); if (DE_EXTRA[st]) return DE_EXTRA[st]; if (deCat.has(st)) return deCat.get(st); for (let i = 3; i <= st.length - 5; i++) { const t = st.slice(i); if (deCat.has(t)) return deCat.get(t); } return null; }; // Vorderglied ≥ 3, Schlussteil ≥ 5 Buchstaben (sonst „Bereich“ → „Eiche“)
const MT = D.mishnah, renderCode = (loc, token) => { const tr = MT?.translations?.[loc]; if (!tr) return null; const votes = new Map();
  for (const [j, id] of [tr[token * 2], tr[token * 2 + 1]].entries()) { const text = MT.text[id]; if (!text) continue;
    for (const w of nounsOf(text, j === 1)) { const c = deLookup(w); if (c) votes.set(c, (votes.get(c) || 0) + 1); } }
  const best = [...votes].sort((a, b) => b[1] - a[1]); return best.length && (best.length === 1 || best[0][1] > best[1][1]) ? best[0][0] : null; };
// 5c. Levy, Neuhebräisches Wörterbuch: die deutsche Bedeutungsangabe am Anfang des Artikels (bis zur ersten Belegstelle),
// deren Substantive über dieselbe Tanach-Zuordnung eingeordnet werden („חָבִית f. Fass“, „פָּנָס m. Leuchte, Laterne“).
// So bekommen auch Wörter der Tosefta, die in der Mischna fehlen, eine Kategorie. Punktierte Grundform: nur gleich punktierte Artikel.
const LV = dict('e8d290b744f6'), levy = new Map(), levyGloss = new Map();
LV.heads.forEach((hs, i) => {
  const t = LV.html[i].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const lead = t.split(' ')[0].replace(/[‎,]/g, '');
  let def = t.slice(t.indexOf(' ') + 1).replace(/^([^A-ZÄÖÜ]*?)\b(?:m|f|n|pl|adj|Adj|Plur|masc|fem)\.\s*/, '').replace(/\([^)]*\)/g, ' ');
  const stop = def.search(/[\u05d0-\u05ea]|\b(?:[A-Z][a-z]{0,6}\.\s*(?:[IVX]+|\d))|\bs\. d\.|\bvgl\./); if (stop >= 0) def = def.slice(0, stop);
  def = def.split(/—|\b2\)/)[0]; // nur die erste Bedeutung
  // bis vor die erste Belegstelle („B. kam. 98ᵃ“, „j. Pea II“)
  const gloss = def.replace(/^\s*1\)\s*/, '').replace(/\s+/g, ' ').split(/\.\s+(?=\S*[\dᵃᵇᶜᵈ]|[A-Za-z]{1,6}\.|[a-z]{1,3}(?:\s|$))/)[0].replace(/\.\s*\S{1,3}$/, '').replace(/[\s,;.:]+$/, '').trim();
  const nouns = def.split(/[\s,.;:!?()\[\]„“"…]+/).filter(w => /^[A-ZÄÖÜ][a-zäöüß]{2,}$/.test(w) && !/^(Stw|Das|Ebenso|Ferner|Davon|Bildl|Trop|Pl|Plur|Name)$/.test(w));
  // nur gegenständliche Kategorien (Tiere, Pflanzen, Erzeugnisse, Bauten, Stoffe): Körper, Menschen und Weltall
  // ergeben sich bei Levy zu oft aus abstrakten Umschreibungen („Augenblick“, „Geschöpf“)
  const concrete = c => /^(001001002001|001003|001004|001005001|001006)/.test(c);
  const votes = new Map(); for (const w of nouns.slice(0, 3)) { const c = deCat.get(deStem(w)); if (c && concrete(c)) votes.set(c, (votes.get(c) || 0) + 1); }
  for (const h of hs) { const k = fold(h); if (k.length < 2 || !heads.has(k)) continue;
    const g = gloss.replace(/^(?:Adj\.?|eig\.|N\. a\.)\s*/, '').replace(/(?:[;,]\s*|\s)(?:u|insbes|zuw|gew|vgl|s|bes|übrtr|trop)\.?$/, '').trim();
    if (g.length <= 60 && /^[A-ZÄÖÜa-zäöü]/.test(g) && /[A-Za-zäöüß]{4,}/.test(g) && !levyGloss.has(k)) levyGloss.set(k, {p: pointed(lead) ? pointing(lead) : '', g});
    if (!votes.size) continue; const a = levy.get(k) || []; a.push({p: pointed(lead) ? pointing(lead) : '', votes}); levy.set(k, a); }
});
const levyCode = (k, spell) => { const all = levy.get(k) || [], same = all.filter(x => x.p && spell.has(x.p)), use = same.length ? same : spell.size ? all.filter(x => !x.p) : all;
  const v = new Map(); for (const x of use) for (const [c, n] of x.votes) v.set(c, (v.get(c) || 0) + n);
  const best = [...v].sort((a, b) => b[1] - a[1]); return best.length && (best.length === 1 || best[0][1] > best[1][1]) ? best[0][0] : null; };
// 5d. Jastrow: die englische Bedeutungsangabe des Artikels (bis zur ersten Belegstelle), eingeordnet über die englische
// Interlinear-Wiedergabe des Tanach (JPS 1985) – dieselbe Regel: ein Wort zählt, wenn 75 % seiner Tanach-Wiedergaben eine Kategorie tragen
const enStem = w => { let x = String(w).toLowerCase().replace(/[^a-z]/g, ''); if (/ies$/.test(x) && x.length > 4) x = x.slice(0, -3) + 'y'; else if (/(ss|x|ch|sh)es$/.test(x)) x = x.slice(0, -2); else if (/[^s]s$/.test(x) && x.length > 3) x = x.slice(0, -1); return x; };
const EN_SKIP = new Set('a an the of to in on at by for with from and or as is be his her its their your my our this that these those which who whom what when where one ones some any other each every all no not used made kind sort sp esp gen opp lit fig v ib a. fr'.split(' '));
const enMap = new Map();
for (const [key, [labels]] of Object.entries(IR.tr.JPS1985 || {})) {
  const m = /^(\d+)\s*([a-z]?)$/.exec(key), n = m ? m[1].padStart(4, '0') : '', freq = POS[key]?.[1] || 0, noun = !POS[key]?.[0] || POS[key][0] === 'N';
  const cats = m ? LEX[n + m[2]] || (!m[2] && LEX[n + 'a']) || LEX[n] : null;
  const top = noun ? (cats || []).filter(([c, k]) => c.length > 3 && (!freq || k * 5 >= freq))[0] : null;
  for (const group of labels) for (const [form, cnt] of group.slice(1)) {
    const ws = String(form).split(/\s+/).filter(w => w && !EN_SKIP.has(w.toLowerCase())); const st = enStem(ws[ws.length - 1] || ''); if (st.length < 3) continue;
    const mm = enMap.get(st) || new Map(); mm.set('', (mm.get('') || 0) + cnt); if (top) mm.set(top[0], (mm.get(top[0]) || 0) + cnt); enMap.set(st, mm); } }
const enCat = new Map(); for (const [st, mm] of enMap) { const tot = mm.get('') || 0, all = [...mm].filter(([c]) => c).sort((a, b) => b[1] - a[1]); if (tot >= 5 && all[0] && all[0][1] >= 0.75 * tot) enCat.set(st, all[0][0]); }
const JA = dict('d895bc1c727b'), jastrow = new Map();
JA.heads.forEach((hs, i) => {
  const t = JA.html[i].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const lead = hs[0];
  let def = t.replace(/^[^a-z(]*/, '').replace(/\([^)]*\)/g, ' ').replace(/^(?:m|f|n|pl|adj|ch|h)\.\s*/, '');
  const stop = def.search(/[\u05d0-\u05ea]|\b[A-Z][a-z]{0,6}\.\s*(?:[IVX]+|\d)|\bv\.\s|\bTarg\b|\bB\.\s|\bY\.\s|\bTosef/); if (stop >= 0) def = def.slice(0, stop);
  def = def.split(/—|\b2\)/)[0];
  const concrete = c => /^(001001002001|001003|001004|001005001|001006)/.test(c);
  // nur die ersten drei Inhaltswörter: die eigentliche Bedeutung steht vorn („fortification, military camp“)
  const votes = new Map(); for (const w of def.split(/[\s,.;:!?()\[\]"…]+/).filter(w => w && !EN_SKIP.has(w.toLowerCase()) && /^[a-z]+$/.test(w)).slice(0, 3)) { const c = enCat.get(enStem(w)); if (c && concrete(c)) votes.set(c, (votes.get(c) || 0) + 1); }
  if (!votes.size) return;
  for (const h of hs) { const k = fold(h); if (k.length < 2 || !heads.has(k)) continue; const a = jastrow.get(k) || []; a.push({p: pointed(lead) ? pointing(lead) : '', votes}); jastrow.set(k, a); }
});
const jastrowCode = (k, spell) => { const all = jastrow.get(k) || [], same = all.filter(x => x.p && spell.has(x.p)), use = same.length ? same : all;
  const v = new Map(); for (const x of use) for (const [c, n] of x.votes) v.set(c, (v.get(c) || 0) + n);
  const best = [...v].sort((a, b) => b[1] - a[1]); return best.length && (best.length === 1 || best[0][1] > best[1][1]) ? best[0][0] : null; };
const isPlantCode = c => c.startsWith('001003') || c.startsWith('001004003');

// Levys erste Bedeutungsangabe als Kurzbedeutung (dg) für Grundformen ohne Mischna-Bedeutung (z. B. Wörter nur der Tosefta)
for (const [k, x] of levyGloss) (out[k] ||= {}).dg = x.g;
// 5e. Lieberman (Tosefta Kifschuta): geprüfte Liste seiner Bestimmungen (lieberman-review.json), je Grundform mit Stelle
const LB = JSON.parse(fs.readFileSync(path.join(__dirname, 'lieberman-review.json'), 'utf8'));
let lbN = 0; for (const [tr, ref, head, id, gr, cat] of LB.entries) { const k = fold(head); if (!k) continue; const w = out[k] || (out[k] = {});
  (w.lb ||= []).push([id, gr, cat, 'Tosefta Kifshutah on ' + tr + ' ' + ref]); lbN++; }
// 5f. Kurzbedeutung der Grundform (Safrans Mischna-Bedeutungen, sonst Levy): ihre Substantive über die Tanach-Zuordnung (gc);
// enthält sie kein Substantiv („jeder“, „lösen“, „Feines“), ist das Wort kein Ding (gn)
const MM = require(path.join(ROOT, 'mishnah-meanings.js')); let glossN = 0;
for (const [k, h] of heads) { if (!h.noun) continue;
  let g = ''; for (const head of h.orig) for (const m of ['HNcmsa', 'HNcfsa']) { if (g) break; const r = MM.lookup({lemma: head, morph: m}, 'de'); if (r?.text) g = r.text; }
  if (!g) g = out[k]?.dg || levyGloss.get(k)?.g || ''; if (!g) continue;
  const first = g.split(/[;(]/)[0], nouns = first.split(/[\s,.:!?]+/).filter(x => /^[A-ZÄÖÜ][a-zäöüß]{2,}/.test(x) && !/^(Pl|Adj|Stw|Name)$/.test(x));
  const concrete = c => c === '001001002' || /^(001001002001|001003|001004|001005|001006)/.test(c); // mit Körperteilen
  const code = nouns.map(deLookup).find(c => c && concrete(c));
  const w = out[k] || (out[k] = {}); if (code) { w.gc = code; glossN++; } else if (!nouns.length) w.gn = 1; else w.gu = 1; }
let levyN = 0, jaN = 0; for (const [k, h] of heads) { if (!h.noun) continue; const c = levyCode(k, h.spell); if (c) { (out[k] ||= {}).lv = c; levyN++; } const j = jastrowCode(k, h.spell); if (j) { (out[k] ||= {}).ja = j; jaN++; } }
// 6. Je Traktat die Wörter mit Kategorie: Kapitel → [[Absatz, Wort, Grundform-Nr.], …] für den Überblick „Dinge“
const outDir = path.join(ROOT, 'word-card-categories'); fs.rmSync(outDir, {recursive: true, force: true}); fs.mkdirSync(outDir);
const books = new Map(), rHead = new Map();
for (const [head, rows] of Object.entries(D.hebrew)) { const k = fold(head); if (!out[k] && !heads.get(k)?.noun) continue;
  for (const [, morph, packed] of rows) {
   // nur Gattungsnamen: Mischna mit Hauptsegment Nc…, Tosefta ohne Verb-, Namen- oder Partikelangabe
   const noun = typeof morph === 'string' ? /^Nc/.test(String(morph).replace(/^H/, '').split('/').find(x => /^[NVA]/.test(x)) || '') : !morph?.pos?.length;
   if (!noun) continue;
   for (let i = 0; i < packed.length; i += 2) {
    const [wi, p, label] = D.places[packed[i]], [title, , , corpus] = D.works[wi]; if (corpus !== 'Mishnah' && corpus !== 'Tosefta') continue;
    const b = books.get(title) || {heads: [], index: new Map(), ch: {}, seen: new Set()}; books.set(title, b);
    if (!b.index.has(head)) b.index.set(head, b.heads.push(head) - 1);
    const sig = p[0] + ':' + label + ':' + packed[i + 1] + ':' + k; if (b.seen.has(sig)) continue; b.seen.add(sig);
    const rc = corpus === 'Mishnah' ? renderCode(packed[i], packed[i + 1]) : null; if (!rc && !out[k]) continue;
    if (rc) { const r = rHead.get(k) || new Map(); r.set(rc, (r.get(rc) || 0) + 1); rHead.set(k, r); }
    (b.ch[p[0] + 1] ||= []).push(rc ? [+label, packed[i + 1], b.index.get(head), rc] : [+label, packed[i + 1], b.index.get(head)]);
  } } }
// Verzeichnis der Traktate je Korpus (für die Kategoriesuche über Mischna bzw. Tosefta), in der Reihenfolge der Werke
const index = {Mishnah: [], Tosefta: []};
for (const [title] of books) { const wi = D.works.findIndex(w => w[0] === title); index[D.works[wi][3]].push([title, title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), wi]); }
for (const k of Object.keys(index)) index[k] = index[k].sort((a, b) => a[2] - b[2]).map(([t, sl]) => [t, sl]);
fs.writeFileSync(path.join(outDir, 'index.js'), 'window.WORD_CARD_CATEGORY_INDEX=' + JSON.stringify(index) + ';\n');
for (const [title, b] of books) {
  for (const list of Object.values(b.ch)) list.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  fs.writeFileSync(path.join(outDir, slug + '.js'), 'window.WORD_CARD_CATEGORY_PLACES=window.WORD_CARD_CATEGORY_PLACES||{};window.WORD_CARD_CATEGORY_PLACES[' + JSON.stringify(title) + ']=' + JSON.stringify({heads: b.heads, ch: b.ch}) + ';\n');
}
// je Grundform die Kategorien ihrer deutschen Wiedergaben in der Mischna (r), häufigste zuerst
for (const [k, r] of rHead) { const w = out[k] || (out[k] = {}); w.r = [...r].sort((a, b) => b[1] - a[1]); }
fs.writeFileSync(path.join(ROOT, 'word-card-categories.js'), '// Erzeugt von tools/word-card-categories/build.cjs. SDBH-Kategorien aus MACULA Hebrew (CC BY-SA 4.0); Löw und Krauss nach ihren Registern in Safran.\nwindow.WORD_CARD_CATEGORIES=' + JSON.stringify(out) + ';\n');
const count = f => Object.values(out).filter(w => w[f]).length;
console.log({gloss: glossN, lieberman: lbN, levy: levyN, jastrow: jaN, enStems: enCat.size, rendering: rHead.size, deStems: deCat.size, heads: heads.size, withCategory: Object.keys(out).length, sdbh, loew: count('l'), krauss: count('k')});
