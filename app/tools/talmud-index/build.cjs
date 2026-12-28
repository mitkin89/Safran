// Talmud-Index für Wortkarte und Grammatiksuche (Bavli: gemara/*.js, Jeruschalmi: yerushalmi-context/*.js).
// Ausgabe talmud-index/: catalog.js (Werke, Segmente mit Tokenzahl und Prüfwert, Grundformen, Codes, Formen),
// l<n>.js (Grundform → Formen mit Code und Stellen), c<n>.js (Code → Grundform → Stellen). Eine Stelle ist eine Zahl:
// Formen stehen in den Grundform-Stücken. ((Segment · 4096 + Wort) · 4 + Stufe), je Liste aufsteigend, als Abstände in Basis 36.
// Ein Code kann „~1cs“ tragen: Subjektklitikon des Bavli (Person, Genus, Numerus des Subjekts).
// Stufe: 0 Grundform von Maʾagarim an derselben Stelle bestätigt · 1 KI im Satz · 2 maschinell übertragen · 3 unsicher.
// Aufruf: node tools/talmud-index/build.cjs, danach node tools/talmud-index/wiedergaben.cjs (Wiedergaben je Stelle)
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'talmud-index');
const BM = require(path.join(ROOT, 'bavli-core.js')), { toCode } = require('./describe.cjs'), { bavliForm } = require(path.join(ROOT, 'bavli-formen.js'));
const load = (dir, key) => { const c = { window: {} }; c.window.window = c.window;
  for (const f of fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.js')).sort()) vm.runInNewContext(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'), c);
  return c.window[key] || {}; };
const fold = s => String(s || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const LCH = 64, CCH = 32;
const books = [], segs = [], lemmas = [], lemmaIx = new Map(), codes = [''], codeIx = new Map([['', 0]]), forms = [], formIx = new Map();
const idx = (arr, map, key, val = key) => { let i = map.get(key); if (i == null) { i = arr.push(val) - 1; map.set(key, i); } return i; };
const byLemma = new Map(), byCode = new Map(), tierN = [0, 0, 0, 0];
function post(lemma, lang, form, code, seg, tok, tier) {
  const li = idx(lemmas, lemmaIx, lang + '|' + lemma, [lemma, lang]), ci = idx(codes, codeIx, code), fi = idx(forms, formIx, form);
  if (tok > 4095) throw new Error('Wortnummer zu groß: ' + tok);
  const p = (seg * 4096 + tok) * 4 + tier; tierN[tier]++;
  const k = li + ':' + fi + ':' + ci; if (!byLemma.has(k)) byLemma.set(k, []); byLemma.get(k).push(p);
  if (ci) { const ck = ci + ':' + li; if (!byCode.has(ck)) byCode.set(ck, []); byCode.get(ck).push(p); }
}
// Maʾagarim an derselben Stelle: Grundformen (gefaltet) und Prüfwerte der Segmente
function maagarim(dir, key) {
  const B = load(dir, key), out = {};
  for (const [title, b] of Object.entries(B)) { const m = out[title] = { lem: new Map(), check: new Map() };
    for (const [addr, u] of Object.entries(b.units)) { m.check.set(addr, [u[0], u[1]]);
      for (const [tok, r] of u[2]) { const heads = (b.readings[r]?.[1] || []).filter(x => x[1] !== '0').map(x => fold(String(x[0]).split(/\s*\(|,|\s+\d|\s*\[/)[0])); if (heads.length) m.lem.set(addr + '#' + tok, heads); } } }
  return out;
}
const tierOf = label => /KI|Pilot/.test(label) ? 1 : /unsicher|mehrdeutig|mehrere|teilweise|Nachprüf|offen|Offen/i.test(label) ? 3 : 2;
// Bavli
const MB = maagarim('bavli-maagarim', 'BAVLI_BOOKS'), G = load('gemara', 'GEMARA_CARDS');
const HARM = (() => { const f = path.join(ROOT, 'talmud-index', 'harmonize.js'); if (!fs.existsSync(f)) return {}; const c = { window: {} }; vm.runInNewContext(fs.readFileSync(f, 'utf8'), c); return c.window.TALMUD_HARMONIZE || {}; })();
for (const title of Object.keys(G).sort()) {
  const g = G[title], bi = books.push({ title, corpus: 'bavli', hash: g.textHash }) - 1, mb = MB[title];
  for (const [addr, list] of Object.entries(g.units)) {
    const ck = mb?.check.get(addr) || [list.length, null], si = segs.push([bi, JSON.parse(addr), ck[0], ck[1]]) - 1;
    list.forEach((r, tok) => { const rd = r ? g.readings[r] : null; let o = rd?.[2]?.[0]; if (!o || !o[0]) return;
      const hz = HARM[title]?.[addr + '#' + tok]; if (hz) o = [hz[0], hz[1], ...o.slice(2)]; // Formabgleich (harmonize.cjs)
      const fx = hz ? null : bavliForm(rd[0], o[0], o[1] || '', g.labels[rd[1]] || rd[1]); if (fx) o = [fx.lemma, fx.morph, ...o.slice(2)]; // nach der Form geklärt (tools/bavli-formen)
      const morph = o[1] || '', head = BM.headLemma({ lemma: o[0], morph }) || o[0].split('/').at(-1), lang = morph[0] === 'A' ? 'A' : 'H';
      let tier = fx ? 2 : tierOf(g.labels[rd[1]] || rd[1]); if (tier !== 3 && mb?.lem.get(addr + '#' + tok)?.includes(fold(head))) tier = 0;
      const subj = /^[123][mfc][sp]$/.test(o[6] || '') ? '~' + o[6] : ''; // Subjektklitikon (מְפַלֵּיגְנָא „ich bin uneins“)
      post(head, lang, rd[0], morph + subj, si, tok, tier); });
  }
}
// Jeruschalmi
const MY = maagarim('yerushalmi-maagarim', 'YERUSHALMI_BOOKS'), Y = load('yerushalmi-context', 'YERUSHALMI_CONTEXT');
const yTier = s => s === 'Kontextvorschlag' ? 1 : s === 'Nachprüfen' ? 3 : 2;
for (const title of Object.keys(Y).sort()) {
  const y = Y[title], bi = books.push({ title, corpus: 'yerushalmi', hash: y.textHash }) - 1, my = MY[title];
  for (const [addr, list] of Object.entries(y.units)) {
    const ck = my?.check.get(addr) || [list.length, null], si = segs.push([bi, JSON.parse(addr), ck[0], ck[1]]) - 1;
    list.forEach((r, tok) => { const rd = r == null ? null : y.readings[r]; if (!rd || !rd[1]) return;
      const code = toCode(rd[2]), lang = code ? code[0] : /Aram\./.test(rd[2] || '') ? 'A' : 'H';
      let tier = yTier(rd[4]); if (tier !== 3 && my?.lem.get(addr + '#' + tok)?.includes(fold(rd[1]))) tier = 0;
      post(rd[1], lang, rd[0], code, si, tok, tier); });
  }
}
// Tosefta (Wiener Handschrift): Safrans eigene Bestimmung (tosefta-morph/), Ort und Wortform aus word-card-corpora-data.js
// (Segment trägt zusätzlich den Ort „loc“ der Wortkarten-Daten, damit Kontext und Reihenfolge wie in der Mischna-Karte gelten)
{
  const D = (() => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'word-card-corpora-data.js'), 'utf8'), c); return c.window.WORD_CARD_CORPORA; })();
  const TM = load('tosefta-morph', 'TOSEFTA_MORPH'), placeOf = new Map(), surface = new Map();
  D.places.forEach(([w, p, l], loc) => { if (D.works[w][3] === 'Tosefta') placeOf.set(w + '|' + (p[0] + 1) + ':' + l, loc); });
  for (const rows of Object.values(D.hebrew)) for (const [form, , packed] of rows) for (let i = 0; i < packed.length; i += 2) { const loc = packed[i]; if (!placeOf.size) break; let a = surface.get(loc); if (!a) surface.set(loc, a = []); a[packed[i + 1]] = form; }
  const yTierT = st => st === 'Kontextvorschlag' ? 1 : /Unsicher|Offen|Text prüfen/.test(st) ? 3 : 2;
  D.works.forEach((w, wi) => {
    if (w[3] !== 'Tosefta') return;
    const base = w[0].replace(/ \(Lieberman\)$/, ''), T = TM[w[0]] || TM[base]; if (!T) return;
    const bi = books.push({ title: w[0], corpus: 'tosefta', hash: T.textHash, version: w[1], rel: w[2] }) - 1;
    for (const [ref, list] of Object.entries(T.units)) {
      const loc = placeOf.get(wi + '|' + ref); if (loc == null) continue;
      const [ch, hal] = ref.split(':').map(Number), si = segs.push([bi, [ch - 1, hal - 1], list.length, null, loc]) - 1, sf = surface.get(loc) || [];
      list.forEach((fi, tok) => { const f = fi == null ? null : T.forms[fi]; if (!f || !f[0]) return;
        const morph = f[1] || '', head = BM.headLemma({ lemma: f[0], morph }) || String(f[0]).split('/').at(-1), lang = morph[0] === 'A' ? 'A' : 'H';
        let tier = yTierT(f[4]); if (tier !== 3 && f[5] === 'Maʾagarim') tier = 0; // Grundform nach Maʾagarim an dieser Stelle
        post(head, lang, sf[tok] || f[0], morph, si, tok, tier); });
    }
  });
}
// Schreiben
const pack = a => { a.sort((x, y) => x - y); let prev = 0; return a.map(v => { const d = (v - prev).toString(36); prev = v; return d; }).join(','); };
for (const f of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) if (/^(?:l|c)\d+\.js$|^catalog\.js$/.test(f)) fs.rmSync(path.join(OUT, f)); fs.mkdirSync(OUT, { recursive: true }); // harmonize.js bleibt
const lch = Array.from({ length: LCH }, () => ({})), counts = new Map();
for (const [k, ps] of byLemma) { const [li, fi, ci] = k.split(':').map(Number); (lch[li % LCH][li] ||= []).push([forms[fi], ci, pack(ps)]); counts.set(li, (counts.get(li) || 0) + ps.length); }
const cch = Array.from({ length: CCH }, () => ({})); for (const [k, ps] of byCode) { const [ci, li] = k.split(':').map(Number); (cch[ci % CCH][ci] ||= []).push([li, pack(ps)]); }
const w = (f, key, v) => fs.writeFileSync(path.join(OUT, f), '(window.TALMUD_INDEX??={})[' + JSON.stringify(key) + ']=' + JSON.stringify(v) + ';\n');
lch.forEach((v, i) => w('l' + i + '.js', 'l' + i, v)); cch.forEach((v, i) => w('c' + i + '.js', 'c' + i, v));
w('catalog.js', 'catalog', { books, segs, lemmas: lemmas.map((l, i) => [...l, counts.get(i) || 0]), codes, lch: LCH, cch: CCH,
  tiers: ['Grundform von Maʾagarim bestätigt', 'KI im Satz', 'maschinell übertragen', 'unsicher'] });
const size = fs.readdirSync(OUT).reduce((t, f) => t + fs.statSync(path.join(OUT, f)).size, 0);
console.log({ books: books.length, segs: segs.length, lemmas: lemmas.length, codes: codes.length, forms: forms.length, tiers: tierN, MB: (size / 1e6).toFixed(1) });
