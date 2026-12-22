#!/usr/bin/env node
// Baut die Daten der Webfassung (Probe: Genesis) aus den Dateien der App nach site/lesen/d/ – viele kleine Dateien,
// damit das Handy nur lädt, was gerade gebraucht wird. Aufruf: node scripts/build-web.cjs [Ausgabeordner]
//   c/<Kapitel>.json        hebräische Wörter mit Lemma und Bestimmung, Überschriften
//   t/<Fassung>/<Kap>.json  Übersetzung und Zuordnung Wort für Wort
//   w/<Lemma>.json          Wortkarte;  a/<Wörterbuch>-<Nr>.json  Lexikonartikel;  m.json  Bestimmungen, Kapitelzahlen, Fassungen
// Nur gemeinfreie Übersetzungen (feste Liste). Judaica-Artikel mit ungeklärter Schutzfrist erscheinen hier nicht im Volltext.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const APP = path.join(__dirname, '..', 'app'), OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'site', 'lesen', 'd'));
const BOOK = 'Genesis';
// Kennung -> [Anfang des Dateinamens, Anzeigename]
const TR = {
  Zunz: ['Die vier und zwanzig Bücher der Heiligen Schrift. Unter der Redaction von Dr. Zunz', 'Zunz (1838)'],
  Philippson: ['Die Israelitische Bibel, übersetzt und erläutert von Dr. Ludwig Philippson', 'Philippson'],
  Hirsch: ['Der Pentateuch, übersetzt und erläutert von Samson Raphael Hirsch', 'S. R. Hirsch'],
  Mendelssohn: ['Die fünf Bücher Mose, übersetzt von Moses Mendelssohn', 'Mendelssohn'],
  Goldschmidt: ['Übersetzung von Lazarus Goldschmidt, Berlin 1921', 'L. Goldschmidt (1921)'],
};
const DICT = { ej: ['0a08d56b8c91', 'Encyclopaedia Judaica'], h1: ['400f4b85d271', 'Hamburger'], h2: ['81da38b78f57', 'Hamburger'], h3: ['f8c81259efeb', 'Hamburger'], lo: ['1642ad43f5b7', 'Löw, Flora der Juden'], ge: ['8e758bfb9dc6', 'Gesenius'] };

const world = (lang = 'de') => {
  const w = { console, setTimeout, localStorage: { getItem: () => lang, setItem() {} }, navigator: { language: lang }, NodeFilter: {}, alert() {}, confirm() {}, prompt() {}, MutationObserver: class { observe() {} } };
  w.document = { documentElement: {}, addEventListener() {}, title: '' }; w.window = w; vm.createContext(w); return w;
};
const load = (w, f) => vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), w, { filename: f });
const W = world();
for (const f of ['morph.js', 'forms.js', `interlin/${BOOK}.js`, 'interlin-ren.js', 'oshb-lemmas.js', 'oshb-forms.js', 'oshb-stems.js', 'oshb-lxx.js', 'lemma-de.js', 'register-data.js']) load(W, f);
const T = {}; for (const l of ['en', 'he']) { const w = world(l); if (l === 'he') load(w, 'i18n-he.js'); load(w, 'i18n.js'); T[l] = s => w.I18N.t(s); }
// Kürzel, die die Übersetzungstabelle der App nur im Zusammenhang kennt
const SHORT = { en: { '1. Pers.': '1st pers.', '2. Pers.': '2nd pers.', '3. Pers.': '3rd pers.', absolut: 'absolute', 'Status constructus': 'construct', bestimmt: 'determined' }, he: { '1. Pers.': 'גוף ראשון', '2. Pers.': 'גוף שני', '3. Pers.': 'גוף שלישי', absolut: 'נפרד', 'Status constructus': 'נסמך', bestimmt: 'מיודע' } };
for (const l of ['en', 'he']) { const t = T[l]; T[l] = s => SHORT[l][s] || t(s); }
// Kurzbedeutungen, die in Genesis irreführen (sonst openscriptures/HebrewLexicon)
const GLOSS = { 430: ['Gott', 'God'] };
const tri = s => [s, T.en(s), T.he(s)];
W.loadScript = async () => {}; W.I18N = { t: s => s, lang: 'de' };
load(W, 'library-register.js');

const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const own = (lang, start) => { const d = path.join(APP, 'bundled/own', BOOK, lang), f = fs.readdirSync(d).filter(x => x.normalize('NFC').startsWith(start)); if (f.length !== 1) throw new Error(`${start}: ${f.length} Dateien`); return readJson(path.join(d, f[0])); };
const dicts = {}; for (const [k, [id]] of Object.entries(DICT)) dicts[k] = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP, 'bundled/dict', id + '.json.gz'))));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fileOf = l => l.replace(/\s+/g, '_');
let files = 0, bytes = 0;
const put = (rel, data) => { const p = path.join(OUT, rel), s = JSON.stringify(data); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); files++; bytes += Buffer.byteLength(s); };

// ---------- Lexikonartikel: nur Verweise, die hier ein Ziel haben ----------
const TANAKH = new Set(W.OSHB_FORMS.books.map(b => b[0])), TANAKH_RE = /^(.*) (\d+)(?::(\d+))?/;
function article(html) {
  return html
    .replace(/<a class="dsrc" data-sref="([^"]*)"[^>]*>(.*?)<\/a>/g, (m, ref, t) => {
      const x = TANAKH_RE.exec(ref); if (!x || !(TANAKH.has(x[1]) || /^Mishnah /.test(x[1]))) return t;
      if (x[1] === BOOK) return `<a class="ref" href="#${BOOK}.${x[2]}${x[3] ? '.' + x[3] : ''}">${t}</a>`;
      return `<a class="ref ext" target="_blank" rel="noopener" href="https://www.sefaria.org/${encodeURIComponent(x[1].replace(/ /g, '_'))}.${x[2]}${x[3] ? '.' + x[3] : ''}">${t}</a>`;
    })
    .replace(/<a class="(?!ref)[^"]*"[^>]*>(.*?)<\/a>/g, '$1')
    .replace(/<img src="bundled\/judaica\/([^"]+)"/g, (m, f) => { images.add(f); return `<img src="d/i/${f}"`; });
}
const images = new Set(), articles = new Map();
function addArticle(dict, k) {
  const id = `${dict}-${k}`; if (articles.has(id)) return id;
  const D = dicts[dict]; if (D.html[k] == null) return null;
  const open = dict === 'ej' && /data-ej="u"/.test(D.html[k]); // Schutzfrist ungeklärt: nur Stichwort und Fundort
  const src = (/<div class="dl dl-src">(.*?)<\/div>/.exec(D.html[k]) || [])[1] || DICT[dict][1];
  articles.set(id, { t: D.heads[k][0], d: DICT[dict][1], s: src, ...(open ? { u: 1 } : { h: article(D.html[k].replace(/<div class="dl dl-src">.*?<\/div>/, '')) }) });
  return id;
}

// ---------- Gesenius zum Lemma ----------
const nfc = s => String(s).normalize('NFC').replace(/[\u0591-\u05af\u05bd]/g, ''), cons = s => String(s).normalize('NFD').replace(/[^\u05d0-\u05ea]/g, ''), pointed = s => /[\u05b0-\u05bb]/.test(s);
const gesHe = new Map(), gesRoot = new Map();
dicts.ge.heads.forEach((h, i) => { const x = h[0]; if (!/[\u05d0-\u05ea]/.test(x)) return; const m = pointed(x) ? gesHe : gesRoot, k = pointed(x) ? nfc(x) : cons(x); if (!m.has(k)) m.set(k, []); m.get(k).push(i); });

(async () => {
  await W.LibraryRegister.load();
  fs.rmSync(OUT, { recursive: true, force: true });
  // ---------- Text ----------
  const he = own('he', 'Westminster Leningrad Codex').text, out = readJson(path.join(APP, 'outlines', BOOK + '.json'));
  const morphs = new Map(), lemmas = new Map(), SPAN = /<span class="w" data-l="([^"]*)" data-m="([^"]*)">(.*?)<\/span>([^<]*)/g;
  const morphId = m => { if (!morphs.has(m)) morphs.set(m, morphs.size); return morphs.get(m); };
  const heads = {}; // "Kap:Vers" -> Überschriften
  for (const s of out.sections) {
    let first = true;
    for (const it of s.items) { if (it.mz) continue; const m = /^(\d+)(?::(\d+))?/.exec(it.ref); if (!m) continue; const k = m[1] + ':' + (m[2] || 1); (heads[k] ||= []).push(...(first ? [{ p: [s.head_de, s.head_en, s.head] }] : []), { t: [it.text_de, it.text_en, it.text] }); first = false; }
  }
  he.forEach((ch, ci) => {
    const verses = ch.map((v, vi) => {
      const words = [...v.matchAll(SPAN)].map(([, l, m, w, sep]) => {
        const p = W.Forms.analyze(w, m, l), lem = p ? p.lemma : (l.split('/').find(x => /^\d/.test(x)) || '');
        if (lem) { if (!lemmas.has(lem)) lemmas.set(lem, []); lemmas.get(lem).push([ci + 1, vi + 1]); }
        return [w, lem, morphId(m), sep === ' ' ? 0 : sep];
      });
      if (words.map(x => x[0] + (x[3] || ' ')).join('').trim() !== v.replace(/<[^>]+>/g, '').trim()) throw new Error(`Text verloren: ${ci + 1}:${vi + 1}`);
      return words;
    });
    const H = {}; for (const [k, x] of Object.entries(heads)) if (k.split(':')[0] == ci + 1) H[k.split(':')[1]] = x;
    put(`c/${ci + 1}.json`, { v: verses, h: H });
  });
  for (const [k, [start]] of Object.entries(TR)) {
    const text = own('de', start).text, il = W.INTERLIN_PARTS[BOOK][k];
    text.forEach((ch, ci) => {
      if (ch.length !== he[ci].length) throw new Error(`${k} ${ci + 1}: ${ch.length} statt ${he[ci].length} Verse`);
      put(`t/${k}/${ci + 1}.json`, { v: ch.map(s => s.replace(/<sup[^>]*>.*?<\/sup>\s*<i class="footnote">.*?<\/i>/g, '')), i: ch.map((_, vi) => il[`${ci + 1}:${vi + 1}`] || []) });
    });
  }
  // ---------- Wortkarten ----------
  const F = W.OSHB_FORMS, REN = W.INTERLIN_REN.tr, bookIx = new Map(F.books.map((b, i) => [b[0], i]));
  let noCard = 0, withGes = 0, withReg = 0;
  for (const [l, places] of lemmas) {
    const L = W.OSHB_LEMMAS[l]; if (!L) { noCard++; continue; }
    const M = W.Forms.model(F, l), dist = new Array(F.books.length).fill(0), card = { he: L[0], g: GLOSS[l] || [L[2], L[1]] };
    if (!GLOSS[l] && W.LEMMA_DE[l]) card.gu = W.LEMMA_DE[l][0]; // wie die Übersetzer das Wort meist wiedergeben
    if (M) {
      card.n = M.total;
      const refs = W.Forms.refs(F, M, M.forms.map((_, i) => i).join(',')); for (const r of refs) dist[bookIx.get(r.book)] += r.n; card.b = dist;
      const st = M.sections.filter(s => s.kind === 'verb').map(s => { const g = W.OSHB_STEMS[l]?.[s.sk]; return [tri(s.title), s.n, g ? [g[0], g[1]] : null, g && g[2] ? 1 : 0]; }); if (st.length) card.s = st;
      const by = new Map(); M.forms.forEach(f => { const y = by.get(f.f) || { n: 0 }; y.n += f.n; by.set(f.f, y); });
      card.f = [...by].sort((a, b) => b[1].n - a[1].n).slice(0, 12).map(([f, y]) => [f, y.n]); card.fn = by.size;
    }
    card.p = [...new Set(places.map(p => p.join('.')))];
    card.r = {}; for (const k of Object.keys(TR)) { const g = REN[k]?.[l]?.[0]; if (!g) continue;
      const by = new Map(); let all = 0; for (const x of g) { const n = x.slice(1).reduce((m, y) => m + y[1], 0), f = x.slice(1).map(y => y[0]), s = (f.some(y => y.toLowerCase() === x[0].toLowerCase()) ? x[0] : f[0]).replace(/ s$/, ''); // Grundform nur, wenn sie wirklich vorkommt („heuen“ → „heute“)
        all += n; by.set(s, (by.get(s) || 0) + n); }
      // Einzelbelege und Splitter der maschinellen Zuordnung weglassen, die häufigste Wiedergabe steht immer da
      card.r[k] = [...by].sort((a, b) => b[1] - a[1]).filter((x, i) => !i || (x[1] > 1 && x[1] >= all * .06)).slice(0, 6); }
    const lxx = W.OSHB_LXX.lem[l]; if (lxx) card.x = lxx.split('|').slice(2).join('|').split(',').slice(0, 5).map(s => { const i = s.lastIndexOf(':'); return [s.slice(0, i), +s.slice(i + 1)]; });
    // Gesenius: gleiche Punktierung; Verben stehen dort unpunktiert unter der Wurzel
    const verb = !!card.s, ge = gesHe.get(nfc(L[0])) || (verb && gesRoot.get(cons(L[0]))) || [];
    card.ge = ge.slice(0, 4).map(k => addArticle('ge', k)).filter(Boolean); if (card.ge.length) withGes++;
    // Register: dieselbe Auswahl wie „Im Lexikon“ in der App
    const reg = W.LibraryRegister.forWord({ lemma: l }).map(n => {
      const o = n[3], a = [];
      if (o.e) a.push(['Encyclopaedia Judaica', addArticle('ej', o.e[0])]);
      for (const [v, k, h] of o.h || []) a.push(['Hamburger' + (o.h.length > 1 ? ': ' + h : ''), addArticle('h' + v, k)]);
      for (const [k, h] of (o.w || []).slice(0, 3)) a.push(['Löw: ' + h, addArticle('lo', k)]);
      return [n[0][0], n[1], a.filter(x => x[1])];
    }).filter(x => x[2].length).sort((a, b) => b[2].length - a[2].length);
    if (reg.length) { card.l = reg.slice(0, 6); withReg++; }
    put(`w/${fileOf(l)}.json`, card);
  }
  for (const [id, a] of articles) put(`a/${id}.json`, a);
  for (const f of images) { fs.mkdirSync(path.join(OUT, 'i'), { recursive: true }); fs.copyFileSync(path.join(APP, 'bundled/judaica', f), path.join(OUT, 'i', f)); }
  // Bestimmungen in drei Sprachen: ein Eintrag je Code
  const describe = (m, t) => m.slice(1).split('/').map(c => W.Morph.segment(c, m[0])).map(s => [t(s.pos), s.stem && t(s.stem), s.tense && t(s.tense), s.info && s.info.split(', ').map(t).join(' ')].filter(Boolean).join(' · '));
  put('m.json', { book: { he: 'בראשית', de: 'Genesis', en: 'Genesis' }, n: he.map(c => c.length), books: F.books.map(b => b[0]), tr: Object.entries(TR).map(([k, v]) => [k, v[1]]), m: [...morphs.keys()].map(m => [describe(m, s => s), describe(m, T.en), describe(m, T.he)]) });
  console.log(`${files} Dateien, ${(bytes / 1e6).toFixed(1)} MB; ${lemmas.size} Wörter (${noCard} ohne Karte), Gesenius ${withGes}, Lexikon ${withReg}, ${articles.size} Artikel, davon ${[...articles.values()].filter(a => a.u).length} ungeklärt, ${images.size} Bilder`);
})().catch(e => { console.error(e); process.exit(1); });
