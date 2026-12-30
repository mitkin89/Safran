#!/usr/bin/env node
// Baut die Daten der Webfassung (Tora) aus den Dateien der App nach site/lesen/d/ – viele kleine Dateien,
// damit das Handy nur lädt, was gerade gebraucht wird. Aufruf: node scripts/build-web.cjs [Ausgabeordner]
//   c/<Buch>/<Kapitel>.json       hebräische Wörter mit Lemma und Bestimmung, Überschriften
//   t/<Fassung>/<Buch>/<Kap>.json Übersetzung und Zuordnung Wort für Wort
//   v/<Buch>/<Kap>-<n>.json       je fünf Verse, zum Vers: Kommentare, alte Fassungen, Übersetzungen, Midrasch, Talmud, Parallelen, Abarbanel, Orte
//   w/<Lemma>.json  Wortkarte;  a/<Wörterbuch>-<Nr/24>.json  Lexikonartikel, je 24;  p/<Werk>-<Abschnitt>.json  Midrasch;  q/<Nr>.json  Abarbanel
//   x/<Buch>/<Kap>.json  alte Fassungen Wort für Wort unter dem Hebräischen; xl-<Fassung>.json Grundformen; xk-<Sprache>.json Bestimmungen
//   s/<Fassung>.json  Suchtext;  k.json  Orte;  mo-<Sprache>.json  Bestimmungen;  m.json  Bücher, Wochenabschnitte;  o/*.json  Pakete zum Offline-Lesen
// Nur gemeinfreie Übersetzungen (feste Liste), dazu JPS 1985 (© Jewish Publication Society, laut Sefaria CC BY-NC: nur nichtkommerziell, mit Nennung). Judaica-Artikel mit ungeklärter Schutzfrist erscheinen hier nicht im Volltext.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
// Cloudflare (WORKERS_CI) liefert nur noch ganz Safran (/safran/); die Tora-Fassung gibt es dort nicht mehr, /lesen/ leitet um. GitHub Pages baut weiter unten nur die Tora-Fassung.
if (process.env.WORKERS_CI) {
  const SITE = path.join(__dirname, '..', 'site'), L = path.join(SITE, 'lesen');
  fs.rmSync(L, { recursive: true, force: true }); fs.mkdirSync(L);
  // Wer die Tora-Fassung schon geöffnet hatte: ihr Zwischenspeicher räumt sich weg und die Seite wechselt zu Safran
  fs.writeFileSync(path.join(L, 'sw.js'), "self.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', e => e.waitUntil((async () => { for (const k of ['safran-seite', 'safran-daten']) await caches.delete(k); await self.registration.unregister(); for (const c of await self.clients.matchAll({ type: 'window' })) if (new URL(c.url).pathname.startsWith('/lesen')) c.navigate('/safran/'); })()));\n");
  // Die Startadresse öffnet gleich Safran; die Vorstellungsseite liegt dort unter /ueber/ und /ueber/en/ (Bilder und Stile bleiben, wo sie sind)
  const up = (s, n) => s.replace(/(href|src|content)="((?:\.\.\/)?(?:img\/|style\.css|download\.js|zoom\.js)[^"]*)"/g, (m, a, f) => `${a}="${'../'.repeat(n)}${f}"`);
  fs.mkdirSync(path.join(SITE, 'ueber', 'en'), { recursive: true }); for (const d of ['', 'en/']) fs.writeFileSync(path.join(SITE, 'ueber', d, 'index.html'), up(fs.readFileSync(path.join(SITE, d, 'index.html'), 'utf8'), 1));
  fs.writeFileSync(path.join(SITE, '_redirects'), ['/', '/index.html', '/lesen', '/lesen/', '/lesen/index.html'].map(a => `${a} /safran/ 302\n`).join('') + '/en /ueber/en/ 302\n/en/ /ueber/en/ 302\n');
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-web-safran.cjs')], { stdio: 'inherit' }); process.exit(0);
}
const APP = path.join(__dirname, '..', 'app'), OUT = path.resolve(process.argv.slice(2).find(x => !x.startsWith('--')) || path.join(__dirname, '..', 'site', 'lesen', 'd'));
const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'], SRC = path.join(__dirname, 'web-quellen');
// Kennung -> [Anfang des Dateinamens, Anzeigename]
const TR = {
  Zunz: ['Die vier und zwanzig Bücher der Heiligen Schrift. Unter der Redaction von Dr. Zunz', 'Zunz (1838)'],
  Philippson: ['Die Israelitische Bibel, übersetzt und erläutert von Dr. Ludwig Philippson', 'Philippson'],
  Hirsch: ['Der Pentateuch, übersetzt und erläutert von Samson Raphael Hirsch', 'S. R. Hirsch'],
  Mendelssohn: ['Die fünf Bücher Mose, übersetzt von Moses Mendelssohn', 'Mendelssohn'],
  Goldschmidt: ['Übersetzung von Lazarus Goldschmidt, Berlin 1921', 'L. Goldschmidt (1921)'],
  JPS: [null, 'JPS 1917 (English)'],
  JPS85: [null, 'JPS 1985 (English)'],
};
// Deutsche Ortsnamen, wo die Daten nur den englischen haben
const ORT = Object.fromEntries('Brook of Egypt=Bach Ägyptens|Calah=Kelach|Calneh=Kalne|Canaan=Kanaan|Caphtor=Kaftor|Chaldea=Chaldäa|Chinnereth=Kinneret|City of Palms=Palmenstadt|Cush=Kusch|Dan=Dan|Dathan=Datan|East=Osten|Egypt=Ägypten|Ephrath=Efrat|Great Sea=Großes Meer (Mittelmeer)|Hobah=Choba|Jordan Valley=Jordantal|King’s Highway=Königsweg|King’s Valley=Königstal|Kittim=Kittim|Lebo-hamath=Lebo-Hamat|Machpelah=Machpela|Mesopotamia=Mesopotamien|Moriah=Morija|Mount Ebal=Berg Ebal|Mount Gerizim=Berg Garizim|Mount Hermon=Hermon|Mount Hor=Berg Hor|Mount Horeb=Horeb|Mount Nebo=Berg Nebo|Mount Paran=Gebirge Paran|Mount Seir=Gebirge Seïr|Mount Shepher=Berg Schefer|Mount Sinai=Sinai|Nile=Nil|Rabbah=Rabba|Red Sea=Schilfmeer (Rotes Meer)|Rehoboth=Rechobot|Rehoboth-Ir=Rechobot-Ir|River=Strom (Eufrat)|Salt Sea=Salzmeer (Totes Meer)|Sea of Galilee=Kinneret (See Gennesaret)|Shaveh-kiriathaim=Schawe-Kirjatajim|Shephelah=Schefela|The Lord Will Provide=„Der Ewige ersieht“|Valley of Eshcol=Tal Eschkol|Valley of Gerar=Tal von Gerar|Valley of Hebron=Tal von Hebron|Valley of Jericho=Tal von Jericho|Valley of Shaveh=Tal Schawe|Valley of Siddim=Tal Siddim|Valley of the Arnon=Arnontal|Valley of Zered=Tal Sered|Way of the Red Sea=Weg zum Schilfmeer|Wilderness of Sinai=Wüste Sinai|Zoan=Zoan|Zophim=Zofim|Heliopolis=Heliopolis (On)|Euphrates=Eufrat|Arabah=Araba|Akrabbim=Akrabbim|Allon-bacuth=Allon-Bachut|Almon-diblathaim=Almon-Diblatajim|Ashteroth-karnaim=Aschterot-Karnajim|Baal-zephon=Baal-Zefon|Bamoth-baal=Bamot-Baal|Beeroth Bene-jaakan=Beerot-Bene-Jaakan|Beth-jeshimoth=Bet-Jeschimot|Chezib=Kesib|Havvoth-jair=Hawwot-Jaïr|Hazar-enan=Hazar-Enan|Hazazon-tamar=Hazezon-Tamar|Hor-haggidgad=Hor-Gidgad|Jeshimon=Jeschimon|Jahaz=Jahaz|Moreh=More|Negeb=Negev|Oboth=Obot|Paddan-aram=Paddan-Aram|Ramoth=Ramot|Sibmah=Sibma|Ziphron=Sifron|Elealeh=Elale|Erech=Erech|Atharim=Atarim|Ephron=Efron|El-bethel=El-Bet-El|Ir-moab=Ir-Moab'.split('|').map(x => x.split('=')));
const DICT = { ej: ['0a08d56b8c91', 'Encyclopaedia Judaica'], h1: ['400f4b85d271', 'Hamburger'], h2: ['81da38b78f57', 'Hamburger'], h3: ['f8c81259efeb', 'Hamburger'], lo: ['1642ad43f5b7', 'Löw, Flora der Juden'], ge: ['8e758bfb9dc6', 'Gesenius'], bd: ['ccf02860614e', 'Brown-Driver-Briggs'], pa: ['d564a9f87d78', 'Pape, Griechisch-deutsches Handwörterbuch'], lt: ['9ce7ea6c00f1', 'Levy, Wörterbuch über die Targumim'] };
// Kommentare: Kennung -> [Name, Sprache, Buchtitel in bundled/own]; Raschi hebräisch und zu Genesis deutsch aus web-quellen/
const KOMM = [['Raschi', 'de', 'Rashi on '], ['Raschi', 'he', null], ['Philippson', 'de', 'Philippson on '], ['D. Hoffmann', 'de', 'David Zvi Hoffmann on '], ['Hertz', 'de', 'Hertz on '], ['Mendelssohn, Biur', 'he', 'Mendelssohn on ']];
// (Septuaginta, Targumim, Peschitta und Qumran stehen Wort für Wort in x/)
const ALT = [['Samaritanischer Pentateuch', 'he', 'he', 'Samaritanischer Pentateuch'], ['Aleppo-Kodex', 'he', 'he', 'Aleppo-Kodex'], ['Umschrift', 'und', 'other', 'Umschrift']];
// Midrasch und Legenden, deutsch (Wünsche, Ginzberg): Buchtitel -> [Kürzel, Anzeigename]
const MIDR = { 'Legends of the Jews': ['LJ', 'Ginzberg, Legenden der Juden'], 'Bereshit Rabbah': ['BR', 'Bereschit Rabba'], 'Shemot Rabbah': ['SR', 'Schemot Rabba'], 'Vayikra Rabbah': ['VR', 'Wajikra Rabba'], 'Bamidbar Rabbah': ['NR', 'Bemidbar Rabba'], 'Devarim Rabbah': ['DR', 'Debarim Rabba'], 'Mekhilta DeRabbi Yishmael': ['MI', 'Mechilta'], 'Pesikta DeRav Kahana': ['PK', 'Pesikta des Rab Kahana'], 'Kohelet Rabbah': ['KR', 'Kohelet Rabba'], 'Shir HaShirim Rabbah': ['HR', 'Schir ha-Schirim Rabba'], 'Midrash Tehillim': ['MT', 'Midrasch Tehillim'], 'Midrash Mishlei': ['MM', 'Midrasch Mischle'], 'Midrash Shmuel': ['MS', 'Midrasch Samuel'] };

const world = (lang = 'de') => {
  const w = { console, setTimeout, localStorage: { getItem: () => lang, setItem() {} }, navigator: { language: lang }, NodeFilter: {}, alert() {}, confirm() {}, prompt() {}, MutationObserver: class { observe() {} } };
  w.document = { documentElement: {}, addEventListener() {}, title: '' }; w.window = w; vm.createContext(w); return w;
};
const load = (w, f) => vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), w, { filename: f });
const W = world();
for (const f of ['morph.js', 'forms.js', ...BOOKS.map(b => `interlin/${b}.js`), ...BOOKS.map(b => `jps-il/${b}.js`), 'tipnr-data.js', 'persons-dahpn.js', 'parallels.js', 'abarbanel-de-data.js', 'map/places.js', 'gmorph.js', 'lxx-morph.js', 'targum-forms-core.js', 'targum-il.js', 'targum-lex.js', 'peshitta-alignment-data.js', 'syriac-morph.js', 'samaritan-il.js', 'qumran-il.js', ...BOOKS.map(b => `aleppo-il/${b}.js`), 'interlin-ren.js', 'oshb-lemmas.js', 'oshb-forms.js', 'oshb-stems.js', 'oshb-lxx.js', 'lemma-de.js', 'register-data.js', 'register-themen.js']) load(W, f);
const T = {}; for (const l of ['en', 'he']) { const w = world(l); if (l === 'he') load(w, 'i18n-he.js'); load(w, 'i18n.js'); T[l] = s => w.I18N.t(s); }
// Kürzel, die die Übersetzungstabelle der App nur im Zusammenhang kennt
const SHORT = { en: { '1. Pers.': '1st pers.', '2. Pers.': '2nd pers.', '3. Pers.': '3rd pers.', absolut: 'absolute', 'Status constructus': 'construct', bestimmt: 'determined' }, he: { '1. Pers.': 'גוף ראשון', '2. Pers.': 'גוף שני', '3. Pers.': 'גוף שלישי', absolut: 'נפרד', 'Status constructus': 'נסמך', bestimmt: 'מיודע' } };
for (const l of ['en', 'he']) { const t = T[l]; T[l] = s => SHORT[l][s] || t(s); }
// Kurzbedeutungen, die in Genesis irreführen (sonst openscriptures/HebrewLexicon)
const GLOSS = { 430: ['Gott', 'God'], '1254 a': ['schaffen', 'create'] };
const tri = s => [s, T.en(s), T.he(s)];
W.loadScript = async () => {}; W.I18N = { t: s => s, lang: 'de' };
load(W, 'library-register.js');

const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const gz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(SRC, f + '.json.gz'))));
const own = (book, lang, start) => { const d = path.join(APP, 'bundled/own', book, lang), f = fs.readdirSync(d).filter(x => x.normalize('NFC').startsWith(start)); if (f.length !== 1) throw new Error(`${start}: ${f.length} Dateien`); return readJson(path.join(d, f[0])); };
const dicts = {}; for (const [k, [id]] of Object.entries(DICT)) dicts[k] = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP, 'bundled/dict', id + '.json.gz'))));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fileOf = l => l.replace(/\s+/g, '_');
let files = 0, bytes = 0; const gaps = [];
const put = (rel, data) => { const p = path.join(OUT, rel), s = JSON.stringify(data); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); files++; bytes += Buffer.byteLength(s); };

// ---------- Lexikonartikel: nur Verweise, die hier ein Ziel haben ----------
const TANAKH = new Set(W.OSHB_FORMS.books.map(b => b[0])), midr = new Map();
// Stelle im Midrasch -> Kennung „BR-1.2“ (Datei p/BR-1.json, Absatz 2), wenn der deutsche Text da ist
function midrash(ref) {
  const m = /^(.*?) (\d+):(\d+)(?::(\d+))?(?:-[\d:]+)?$/.exec(ref); if (!m) return null;
  const [title, node] = m[1].split(', '), x = MIDR[title]; if (!x) return null;
  if (!midr.has(title)) { const d = path.join(APP, 'bundled/own', title, 'de'); midr.set(title, readJson(path.join(d, fs.readdirSync(d).find(f => f.endsWith('.json')))).text); }
  let T = midr.get(title); if (!Array.isArray(T)) T = T[node || '']; if (!T) return null;
  const file = x[0] + (node ? node.replace(/^Tractate |\s/g, '') : ''), leg = x[0] === 'LJ';
  const t = leg ? T[m[2] - 1]?.[m[3] - 1]?.[m[4] - 1] : [].concat(T[m[2] - 1]?.[m[3] - 1] ?? '').join('<br>'); if (!t || (leg && !m[4])) return null;
  const id = leg ? `LJ-${m[2]}_${m[3]}_${m[4]}.1` : `${file}-${m[2]}.${m[3]}`;
  if (!texts.has(id)) texts.set(id, { t: `${x[1]}${node ? ', ' + node.replace('Tractate ', '') : ''} ${leg ? `${m[2]}, ${m[3]}, ${m[4]}` : `${m[2]},${m[3]}`}`, src: t });
  return id;
}
const texts = new Map();
const plain = h => String(h).replace(/<sup[^>]*>.*?<\/sup>\s*<i class="footnote">.*?<\/i>/g, '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const outer = (ref, t) => {
  let m = /^(.*) (\d+)(?::(\d+))?/.exec(ref);
  if (m && BOOKS.includes(m[1])) return `<a class="ref" href="#${m[1]}.${m[2]}${m[3] ? '.' + m[3] : ''}">${t}</a>`;
  if (m && MIDR[m[1].split(', ')[0]]) { const id = midrash(ref); if (id) return `<a class="ref" href="#" data-p="${id}">${t}</a>`; }
  const ok = m && (TANAKH.has(m[1]) || /^Mishnah /.test(m[1])) ? `${m[1]}.${m[2]}${m[3] ? '.' + m[3] : ''}` : (m = /^([A-Z][A-Za-z' ]+) (\d+[ab])(?::(\d+))?/.exec(ref)) ? `${m[1]}.${m[2]}${m[3] ? '.' + m[3] : ''}` : '';
  return ok ? `<a class="ref ext" target="_blank" rel="noopener" href="https://www.sefaria.org/${encodeURI(ok.replace(/ /g, '_'))}">${t}</a>` : t;
};
function article(html) {
  return html
    .replace(/<a (?=[^>]*data-sref=)[^>]*?data-sref="([^"]*)"[^>]*>(.*?)<\/a>/g, (m, ref, t) => outer(ref.replace(/&#39;/g, "'"), t))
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
  const HE = {}, morphs = new Map(), lemmas = new Map(), SPAN = /<span class="w" data-l="([^"]*)" data-m="([^"]*)">(.*?)<\/span>([^<]*)/g;
  const morphId = m => { if (!morphs.has(m)) morphs.set(m, morphs.size); return morphs.get(m); };
  const pack = { c: {}, w: {} }, index = { he: {} }; // Pakete zum Offline-Lesen, Suchtexte
  const bare = w => w.normalize('NFD').replace(/־/g, ' ').replace(/[^א-ת ]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
  for (const B of BOOKS) {
    const he = HE[B] = own(B, 'he', 'Westminster Leningrad Codex').text, out = readJson(path.join(APP, 'outlines', B + '.json')), heads = {};
    for (const s of out.sections) {
      let first = true;
      for (const it of s.items) { if (it.mz) continue; const m = /^(\d+)(?::(\d+))?/.exec(it.ref); if (!m) continue; const k = m[1] + ':' + (m[2] || 1); (heads[k] ||= []).push(...(first ? [{ p: [s.head_de, s.head_en, s.head] }] : []), { t: [it.text_de, it.text_en, it.text] }); first = false; }
    }
    index.he[B] = [];
    he.forEach((ch, ci) => {
      const verses = ch.map((v, vi) => {
        const words = [...v.matchAll(SPAN)].map(([, l, m, w, sep]) => {
          const p = W.Forms.analyze(w, m, l), lem = p ? p.lemma : (l.split('/').find(x => /^\d/.test(x)) || '');
          if (lem) { if (!lemmas.has(lem)) lemmas.set(lem, []); lemmas.get(lem).push([B, ci + 1, vi + 1]); }
          return [w, lem, morphId(m), sep === ' ' ? 0 : sep];
        });
        if (words.map(x => x[0] + (x[3] || ' ')).join('').replace(/\s+/g, '') !== v.replace(/<[^>]+>/g, '').replace(/\s+/g, '')) throw new Error(`Text verloren: ${B} ${ci + 1}:${vi + 1}`);
        return words;
      });
      const H = {}; for (const [k, x] of Object.entries(heads)) if (k.split(':')[0] == ci + 1) H[k.split(':')[1]] = x;
      const p = `c/${B}/${ci + 1}.json`; put(p, pack.c[p] = { v: verses, h: H });
      index.he[B].push(verses.map(v => v.map(x => bare(x[0])).join(' ')));
    });
  }
  const JPS = { JPS: gz('jps1917'), JPS85: gz('jps1985') }, DE = {};
  // JPS 1985: die App ordnet einzelne Wörter zu; aufeinanderfolgende Wörter desselben hebräischen Worts werden ein Stück samt Satzzeichen dazwischen
  const joined = (text, segs) => { const out = []; let at = 0; for (const [ix, w] of segs || []) { const i = text.indexOf(w, at); if (i < 0) { jpsOff++; continue; } const p = out[out.length - 1], e = i + w.length; if (p && p[0].join() === ix.join() && !/[.;:!?“”]/.test(text.slice(p[2], i))) p[2] = e; else out.push([ix, i, e]); at = e; } return out.map(([ix, a, b]) => [ix, text.slice(a, b)]); };
  let jpsOff = 0;
  for (const [k, [start]] of Object.entries(TR)) {
    pack[k] = {}; index[k] = {}; DE[k] = {};
    for (const B of BOOKS) {
      const text = JPS[k] ? JPS[k][B] : own(B, 'de', start).text, il = W.INTERLIN_PARTS[B][k] || {};
      if (text.length !== HE[B].length) throw new Error(`${k} ${B}: ${text.length} Kapitel`);
      DE[k][B] = index[k][B] = text.map((ch, ci) => HE[B][ci].map((_, vi) => plain(ch[vi] || '')));
      text.forEach((ch, ci) => {
        if (ch.length !== HE[B][ci].length) gaps.push(`${k} ${B} ${ci + 1}: ${ch.length} statt ${HE[B][ci].length}`);
        const p = `t/${k}/${B}/${ci + 1}.json`; put(p, pack[k][p] = { v: DE[k][B][ci], i: HE[B][ci].map((_, vi) => k === 'JPS85' ? joined(DE[k][B][ci][vi], W.JPS_INTERLINEAR[B][`${ci + 1}:${vi + 1}`]) : il[`${ci + 1}:${vi + 1}`] || []) });
      });
    }
  }
  pack.U = {}; for (const B of BOOKS) HE[B].forEach((ch, ci) => { const p = `t/U/${B}/${ci + 1}.json`; put(p, pack.U[p] = { v: [], i: ch.map((_, vi) => W.INTERLIN_PARTS[B].Umschrift[`${ci + 1}:${vi + 1}`] || []) }); }); // Aussprache unter den Wörtern
  for (const [k, x] of Object.entries(index)) put(`s/${k}.json`, x);
  // ---------- Alte Fassungen Wort für Wort (dieselben Zuordnungen wie in der App) ----------
  // Stück: [[Wortnummern], Text, Art, [[Form, Grundform, Bestimmung] …]]; Art: 0 Gegenstück, 1 andere Schreibung, 2 andere Lesart, 3 ergänzt, 4 Zusatz, 5 fehlt, 6 ohne sichere Zuordnung, 7 gleich wie MT
  const X = {}, XL = { L: [], T: [], P: [] }, XLix = { L: new Map(), T: new Map(), P: new Map() }, keys = new Map(), consOf = w => bare(w).replace(/ /g, '');
  const lemIx = (v, id, make) => { const m = XLix[v]; if (!m.has(id)) { m.set(id, XL[v].length); XL[v].push([...make(), 0, {}]); } return m.get(id); };
  const keyIx = (k, f) => { if (!keys.has(k)) keys.set(k, [keys.size, f]); return keys.get(k)[0]; };
  const final = x => x.replace(/[כמנפצ](?=$|[^א-ת])/g, c => 'ךםןףץ'['כמנפצ'.indexOf(c)]);
  const strip = h => String(h || '').replace(/<small\b[^>]*>.*?<\/small>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const verses = t => (Array.isArray(t) ? (c, v) => t[c]?.[v] : (c, v) => t[c + 1]?.[v + 1]) ;
  const GM = W.GMorph, GD = W.LXX_MORPH, TF = W.TargumForms, SM = W.SyriacMorph, noun = /^(subs|noun|verb|adjv|nmpr|advb)/, papeIx = new Map(), levyIx = new Map();
  const gfold = x => String(x).normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase().replace(/ς/g, 'σ'), gacc = x => String(x).normalize('NFC').replace(/[^\p{L}\p{M}]/gu, '');
  dicts.pa.heads.forEach((h, i) => { for (const y of [].concat(h)) { const k = gfold(y); if (k) (papeIx.get(k) || papeIx.set(k, []).get(k)).push([i, gacc(y)]); } });
  dicts.lt.heads.forEach((h, i) => { for (const y of [].concat(h)) { const k = consOf(y); if (k) { const a = levyIx.get(k) || levyIx.set(k, []).get(k); if (!a.includes(i)) a.push(i); } } });
  const pape = l => { const c = papeIx.get(gfold(l)) || [], e = c.filter(x => x[1] === gacc(l)); return [...new Set((e.length ? e : c).map(x => x[0]))].slice(0, 2).map(k => addArticle('pa', k)); };
  // Septuaginta: griechische Wortgruppen nach den Konsonanten ihres hebräischen Gegenstücks, der Reihe nach (wie library.js, ilLxxIndices)
  function lxx(ws, html, ana) {
    const groups = [...String(html || '').matchAll(/<span class="wg([^"]*)"(?: data-h="([^"]*)")?[^>]*>(.*?)<\/span>/g)], cs = ws.map(w => consOf(w[0])), out = []; let p = 0, k = 0;
    for (const [, , h0, inner] of groups) {
      const text = strip(inner), want = consOf(h0 || ''), n = GM.words(inner).length, toks = GM.words(inner).map((f, j) => { const a = ana?.[k + j], i = a && GM.info(GD, a.id); return i ? [f, lemIx('L', i.lemma, () => [i.lemma, i.gloss, pape(i.lemma)]), keyIx('L' + i.key, t => { const d = GM.describe(i.key, t); return [d.pos, d.info].filter(Boolean).join(' · '); })] : [f]; }); k += n;
      let hit = null; if (want) for (let i = p; i < Math.min(cs.length, p + 8) && !hit; i++) { let acc = ''; for (let j = i; j < Math.min(cs.length, i + 5); j++) { acc += cs[j]; if (acc === want) { hit = [i, j]; break; } if (!want.startsWith(acc)) break; } }
      if (hit) { p = hit[1] + 1; const ix = []; for (let j = hit[0]; j <= hit[1]; j++) ix.push(j + 1); if (text) out.push([ix, text, 0, toks]); else for (const i of ix) out.push([[i], '—', 5]); }
      else if (text) out.push([[], text, want ? 6 : 4, toks]);
    }
    if (k !== (ana ? ana.length : k)) lxxOff++;
    return out;
  }
  const small = { has: i => /^(Artikel|Konjunktion|Präposition|Partikel)/.test(byKey(i)) }, byKeyMemo = []; function byKey(i) { if (byKeyMemo[i] == null) byKeyMemo[i] = [...keys.values()][i][1](s => s); return byKeyMemo[i]; } // Artikel, „und“ usw.
  let lxxOff = 0, tgOff = 0; const stat = {};
  for (const B of BOOKS) {
    const T = Object.fromEntries([['L', 'Septuaginta (CATSS)'], ['O', 'Targum Onkelos'], ['J', 'Targum Pseudo-Jonathan'], ['N', 'Targum Neofiti']].map(([k, f]) => [k, verses(own(B, 'other', f).text)])), bi = GD.B.findIndex(b => b[0] === B && b[1] === 'Septuaginta (CATSS)');
    const sy = own(B, 'other', 'ETCBC Peshitta').syriacMorphology, pal = W.PESHITTA_ALIGNMENT_DATA.books[B].verses, al = W.ALEPPO_IL[B].verses, qu = W.QUMRAN_IL[B], sam = W.SAMARITAN_IL;
    HE[B].forEach((ch, ci) => {
      const words = pack.c[`c/${B}/${ci + 1}.json`].v, out = words.map((ws, vi) => {
        const o = {}, ref = `${ci + 1}:${vi + 1}`, lack = segs => { const used = new Set(segs.flatMap(x => x[0])); ws.forEach((w, i) => { const c = consOf(w[0]); if (!used.has(i + 1) && c !== 'את' && c !== 'ואת') segs.push([[i + 1], '—', 5]); }); return segs; };
        let g = lxx(ws, T.L(ci, vi), GM.verse(GD, bi, ci + 1, vi + 1)); if (g.length) o.L = g;
        for (const [k, name] of [['O', 'Onkelos'], ['J', 'Pseudo-Jonathan'], ['N', 'Neofiti']]) {
          const html = String(T[k](ci, vi) || ''), forms = strip(html).split(' ').filter(Boolean), map = W.TARGUM_IL[name][B][ci]?.[vi]?.split(' '); if (!forms.length) continue;
          if (map && map.length !== forms.length) tgOff++;
          const parts = html.split(/\s+(?![^<]*>)/).filter(x => strip(x)), fit = parts.length === forms.length;
          o[k] = lack(forms.map((f, j) => { const ix = map && map.length === forms.length && map[j] !== '-' ? map[j].split(',').map(Number) : [];
            const toks = fit ? [...parts[j].matchAll(/<span class="wt" data-l="([^"]*)" data-m="([^"]*)">(.*?)<\/span>/g)].map(([, l, m, w]) => { const L = W.TARGUM_LEX[l]; return L && L[0] ? [strip(w), lemIx('T', l, () => [final(L[0]), L[2], (levyIx.get(consOf(L[0])) || []).slice(0, 3).map(i => addArticle('lt', i))]), keyIx('T' + m, t => TF.describe(m, t).split(' · ').map(x => x === 'sg' ? t('Sg.') : x === 'pl' ? t('Pl.') : x).filter(x => x !== t('unbekannt')).join(' · ')), noun.test(m) ? 1 : 0] : [strip(w)]; }) : [];
            return [ix, f, ix.length ? 0 : 4, toks]; }));
        }
        const ps = pal[ref]; if (ps?.sy.length) o.P = lack(ps.sy.map((f, j) => { const r = sy.words[ps.ids[j]], toks = !r || r[0] !== f ? [] : r[1].map(n => { const a = Object.fromEntries(sy.fields.map((x, i) => [x, sy.analyses[n][i]])); return [a.form, lemIx('P', a.lex, () => [SM.lemma(a.lex.replace(/[^A-Z<>]/g, '')) || a.form, a.gloss, []]), keyIx('P' + sy.fields.slice(3).map(x => a[x]).join('.'), t => { const d = SM.describe(a, t); return [d.pos, d.info.replace(/st: c\b/, t('Status constructus')).replace(/ · \w+: \S+$/, '')].filter(Boolean).join(' · '); }), noun.test(a.sp) ? 1 : 0]; }); return [ps.links[j], f, ps.links[j].length ? 0 : 4, toks]; }));
        const full = `${B} ${ref}`, sr = (sam.index[full] || []).flatMap(q => sam.verses[q].words.filter(w => w[3] === full)); if (sr.length) o.S = [...sr.map(w => [w[4], w[0], w[5] === 'exact' ? 7 : w[5] === 'spelling' ? 1 : w[5] === 'addition' ? 4 : w[4].length ? 2 : 6]), ...(sam.missing[full] || []).map(i => [[i], '—', 5])];
        const a = al[ref], vow = w => w.normalize('NFC').replace(/[\u0591-\u05af\u05bd\u05bf\u05c0\u05c3־׀\s]/g, ''); if (a?.length === ws.length) o.A = a.map((w, i) => typeof w === 'string' ? [[i + 1], w.replace(/[־׃]$/, ''), vow(w) === vow(ws[i][0]) ? 7 : consOf(w) === consOf(ws[i][0]) ? 1 : 2] : null).filter(Boolean);
        if (qu[ref]) o.Q = qu[ref].map(([sig, segs]) => [sig, segs.map(([ix, t, k]) => [ix, t, [7, 1, 2, 3, 4][k ?? 0]])]);
        // Wiedergaben zählen: Hauptwort des Stücks <-> Grundform des hebräischen Worts
        for (const [k, v] of [['L', 'L'], ['O', 'T'], ['P', 'P']]) for (const [ix, , kind, toks] of o[k] || []) for (const t of toks || []) { if (t[1] == null) continue; const e = XL[v][t[1]]; if (k !== 'O' || v === 'T') e[3]++; if (kind || (v !== 'L' && !t[3])) continue; if (v === 'L' && small.has(t[2])) continue; const hs = ix.map(i => ws[i - 1][1]).filter(l => l && l !== '853'); if (hs.length !== 1 || (v === 'L' && toks.filter(q => q[1] != null).length > 2)) continue; e[4][hs[0]] = (e[4][hs[0]] || 0) + 1; if (k !== 'L') { const m = (stat[hs[0]] ||= {})[k] ||= {}; m[t[1]] = (m[t[1]] || 0) + 1; } }
        for (const k of ['S', 'A', 'P']) if (o[k]) o[k] = o[k].filter(x => x[1]); if (o.Q) o.Q = o.Q.map(([g, x]) => [g, x.filter(y => y[1])]).filter(x => x[1].length); // leere Stücke (nur Zeichen ohne Text)
        for (const k in o) if (k !== 'Q') o[k] = o[k].map(x => { if (x[3]) { x[3] = x[3].map(t => t.slice(0, 3)); if (!x[3].some(t => t[1] != null)) x.length = 3; } return x; });
        return o;
      });
      const p = `x/${B}/${ci + 1}.json`; put(p, X[p] = out);
    });
  }
  const topOf = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).filter((x, i) => !i || x[1] > 1).slice(0, n);
  for (const v of ['L', 'T', 'P']) put(`xl-${v}.json`, XL[v].map(([l, g, a, n, h]) => [l, g, a.filter(Boolean), n, topOf(h, 6)]));
  // ---------- Wortkarten ----------
  const F = W.OSHB_FORMS, REN = W.INTERLIN_REN.tr, bookIx = new Map(F.books.map((b, i) => [b[0], i]));
  let noCard = 0, withGes = 0, withReg = 0; const lex = [];
  const bdb = new Map(); dicts.bd.heads.forEach((h, i) => { const k = h.find(x => /^H\d+$/.test(x)); if (k) (bdb.get(k) || bdb.set(k, []).get(k)).push(i); });
  // Orte der Tora (Karte)
  const P = W.BMAP, places = [], placeIx = new Map(), byVerse = new Map(), glossOf = new Map(); for (const v of Object.values(W.OSHB_LEMMAS)) if (/^[A-Z]/.test(v[1]) && !glossOf.has(cons(v[0]))) glossOf.set(cons(v[0]), v[2].replace(/\. .*$/, ''));
  for (const [en, type, lon, lat, refs, he] of P.places) {
    const mine = refs.filter(r => r[0] < 5); if (!mine.length) continue; const i = places.length, g = glossOf.get(cons(he || '')), de = ORT[en] || (g && g[0] === en[0] ? g : en);
    places.push([de, en, he || '', type, lon, lat, mine.map(r => r.join('.'))]);
    for (const [b, c, v] of mine) { const k = `${BOOKS[b]} ${c}.${v}`; (byVerse.get(k) || byVerse.set(k, []).get(k)).push(i); }
    if (he && !placeIx.has(cons(he))) placeIx.set(cons(he), i);
  }
  put('k.json', { W0: P.W0, N0: P.N0, kx: P.ppd * P.k, ky: P.ppd, w: P.w, h: P.h, p: places });
  // Personen (TIPNR): Eltern, Geschwister, Partner, Kinder; Namen deutsch, wenn die Kurzbedeutung zum Namen passt
  const TP = W.TIPNR, inTorah = new Set(BOOKS.flatMap(b => Object.values(TP.r[b] || {}).flat().map(x => x[1]))), keyOf = f => { const n = String(f[2]), c = [...lemmas.keys()].filter(k => k.split(' ')[0] === n); return c.find(k => f[3] && k === n + ' ' + f[3]) || c[0] || ''; };
  const pname = new Map(), person = x => { const i = Array.isArray(x) ? x[0] : x; if (!pname.has(i)) { const f = TP.p[i][0][0], k = keyOf(f), g = W.OSHB_LEMMAS[k]?.[2]?.replace(/\. .*$/, ''); pname.set(i, [g && /^[A-ZÄÖÜ]/.test(g) && (g[0] === f[1][0] || /^[JYIH]/.test(f[1])) ? g : f[1], f[1], k]); } return pname.get(i); };
  const byNum = new Map(); TP.p.forEach((p, i) => { for (const f of p[0]) (byNum.get(f[2]) || byNum.set(f[2], []).get(f[2])).push(i); });
  const persons = n => [...new Set(byNum.get(n) || [])].filter(i => inTorah.has(i)).sort((a, b) => TP.p[b][6] - TP.p[a][6]).slice(0, 5).map(i => { const p = TP.p[i]; return [person(i), (W.PERSONS_DAHPN[i] || [])[0]?.[0] || '', ...[2, 3, 4, 5].map(j => p[j].map(person))]; });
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
    card.p = {}; for (const [B, c, v] of places) { const a = card.p[B] ||= [], x = c + '.' + v; if (a[a.length - 1] !== x) a.push(x); }
    card.r = {}; for (const k of Object.keys(TR)) { const g = REN[k]?.[l]?.[0]; if (!g) continue;
      const by = new Map(); let all = 0; for (const x of g) { const n = x.slice(1).reduce((m, y) => m + y[1], 0), f = x.slice(1).map(y => y[0]), s = (f.some(y => y.toLowerCase() === x[0].toLowerCase()) ? x[0] : f[0]).replace(/ s$/, ''); // Grundform nur, wenn sie wirklich vorkommt („heuen“ → „heute“)
        all += n; by.set(s, (by.get(s) || 0) + n); }
      // Einzelbelege und Splitter der maschinellen Zuordnung weglassen, die häufigste Wiedergabe steht immer da
      card.r[k] = [...by].sort((a, b) => b[1] - a[1]).filter((x, i) => !i || (x[1] > 1 && x[1] >= all * .06)).slice(0, 6); }
    const lxx = W.OSHB_LXX.lem[l]; if (lxx) card.x = lxx.split('|').slice(2).join('|').split(',').slice(0, 5).map(s => { const i = s.lastIndexOf(':'); return [s.slice(0, i), +s.slice(i + 1)]; });
    for (const [k, v] of [['O', 'T'], ['P', 'P']]) if (stat[l]?.[k]) (card.y ||= {})[k] = topOf(stat[l][k], 5).map(([i, n]) => [XL[v][i][0], n]);
    // Gesenius: gleiche Punktierung; Verben stehen dort unpunktiert unter der Wurzel
    const verb = !!card.s, ge = gesHe.get(nfc(L[0])) || (verb && gesRoot.get(cons(L[0]))) || [];
    card.ge = ge.slice(0, 4).map(k => addArticle('ge', k)).filter(Boolean); if (card.ge.length) withGes++;
    const num = +/^\d+/.exec(l)[0], bd = bdb.get('H' + num) || []; card.bd = bd.filter(k => bd.length < 2 || cons(dicts.bd.heads[k][0]) === cons(L[0])).slice(0, 4).map(k => addArticle('bd', k)).filter(Boolean);
    const ps = persons(num); if (ps.length) card.ps = ps;
    const pl = placeIx.get(cons(L[0])); if (pl != null && /^[A-Z]/.test(L[1])) card.k = pl;
    // Register: dieselbe Auswahl wie „Im Lexikon“ in der App
    const reg = W.LibraryRegister.forWord({ lemma: l }).map(n => {
      const o = n[3], a = [];
      if (o.e) a.push(['Encyclopaedia Judaica', addArticle('ej', o.e[0])]);
      for (const [v, k, h] of o.h || []) a.push(['Hamburger' + (o.h.length > 1 ? ': ' + h : ''), addArticle('h' + v, k)]);
      for (const [k, h] of (o.w || []).slice(0, 3)) a.push(['Löw: ' + h, addArticle('lo', k)]);
      return [n[0][0], n[1], a.filter(x => x[1])];
    }).filter(x => x[2].length).sort((a, b) => b[2].length - a[2].length);
    if (reg.length) { card.l = reg.slice(0, 6); withReg++; }
    const p = `w/${fileOf(l)}.json`; put(p, pack.w[p] = card);
    lex.push([l, L[0], cons(L[0]).replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]), card.g[0], card.g[1], places.length]);
  }
  put('s/lem.json', lex.sort((a, b) => b[5] - a[5]));
  // ---------- Zum Vers ----------
  const RD = gz('rashi-genesis-de'), RH = gz('rashi-he'), links = new Map();
  const link = (k, r) => (links.get(k) || links.set(k, new Set()).get(k)).add(r);
  for (const l of zlib.gunzipSync(fs.readFileSync(path.join(SRC, 'links.tsv.gz'))).toString().split('\n')) { const [a, b] = l.split('\t'); if (b) link(a.replace(':', '.'), b); }
  for (const B of BOOKS) for (const l of fs.readFileSync(path.join(APP, 'bundled/links', B + '.tsv'), 'utf8').split('\n')) { const [a, b, , c] = l.split('\t'); if (!b || !/^\d+:\d+$/.test(a)) continue; if (c === 'Midrash' || (c === 'Talmud' && / \d+[ab](:|$)/.test(b))) link(`${B} ${a.replace(':', '.')}`, b); }
  const AB = W.ABARBANEL_DE.s.filter(x => BOOKS.includes(x[0])), abOf = new Map();
  AB.forEach(([B, c1, v1, c2, v2, , , qs], i) => { put(`q/${i}.json`, qs.map(q => [q[2], q[3], q[4] || ''])); for (let c = c1; c <= c2; c++) for (let v = c === c1 ? v1 : 1; v <= (c === c2 ? v2 : HE[B][c - 1]?.length || 0); v++) (abOf.get(`${B} ${c}.${v}`) || abOf.set(`${B} ${c}.${v}`, []).get(`${B} ${c}.${v}`)).push([i, `${c1},${v1}–${c1 === c2 ? Math.min(v2, (HE[B][c2 - 1]?.length || v2)) : c2 + ',' + Math.min(v2, (HE[B][c2 - 1]?.length || v2))}`, qs.length]); });
  const has = t => fs.existsSync(path.join(APP, 'bundled/own', t));
  for (const B of BOOKS) {
    const read = (title, lang) => { const d = path.join(APP, 'bundled/own', title, lang), t = readJson(path.join(d, fs.readdirSync(d).find(f => f.endsWith('.json')))).text; return Array.isArray(t) ? t : t['']; };
    const K = KOMM.map(([n, l, s]) => [n, l, n === 'Raschi' && l === 'he' ? RH[B] : n === 'Raschi' && B === 'Genesis' ? RD : has(s + B) ? read(s + B, l) : null]).filter(x => x[2]);
    const A = ALT.map(([n, l, d, start]) => [n, l, own(B, d, start).text]);
    HE[B].forEach((ch, ci) => { const five = {}; ch.forEach((_, vi) => {
      const k = `${B} ${ci + 1}.${vi + 1}`, o = {}, at = t => (Array.isArray(t) ? t[ci]?.[vi] : t[ci + 1]?.[vi + 1]) ?? '';
      const kk = K.map(([n, l, t], j) => { const h = [].concat(at(t)).filter(Boolean).map(article).join('<br>'); if (h.length < 7000) return [n, l, h]; const id = `${B}-${ci + 1}.${vi + 1}-${j}`; put(`z/${id}.json`, h); return [n, l, plain(h).slice(0, 700).replace(/\s\S*$/, '') + ' …', id]; }).filter(x => x[2]); if (kk.length) o.k = kk; // Lange Auslegungen einzeln nachladen
      const aa = A.map(([n, l, t]) => [n, l, plain([].concat(at(t)).join(' '))]).filter(x => x[2]); if (aa.length) o.f = aa;
      o.t = Object.keys(TR).map(x => [x, DE[x][B][ci][vi]]).filter(x => x[1]);
      const mi = [], ta = [], seen = new Set();
      for (const r of links.get(k) || []) { const id = midrash(r); if (id) { if (!seen.has(id)) { seen.add(id); const s = plain(texts.get(id).src); mi.push([id, texts.get(id).t, s.length > 150 ? s.slice(0, 150).replace(/\s\S*$/, '') + ' …' : s]); } } else if (/^Mishnah |^Sifra|^Sifrei| \d+[ab]/.test(r)) ta.push(r); }
      const rank = x => x[0].startsWith('LJ') ? 1 : x[0].startsWith({ Genesis: 'BR', Exodus: 'SR', Leviticus: 'VR', Numbers: 'NR', Deuteronomy: 'DR' }[B]) ? 0 : x[0].startsWith('MI') && B === 'Exodus' ? 0.5 : 2, nat = (a, b) => a[1].localeCompare(b[1], 'de', { numeric: true });
      if (mi.length) o.m = mi.sort((a, b) => rank(a) - rank(b) || nat(a, b)); if (ta.length) o.a = ta.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
      const pa = W.PARALLELS[`${B} ${ci + 1}`]?.[vi + 1]; if (pa) o.p = pa.slice(0, 12).map(x => { const m = /^(.*) (\d+):(\d+)~(\d+)$/.exec(x); return [m[1], +m[2], +m[3], +m[4]]; });
      if (abOf.has(k)) o.q = abOf.get(k); if (byVerse.has(k)) o.o = [...new Set(byVerse.get(k))];
      (five[Math.floor(vi / 5)] ||= {})[vi + 1] = o;
    }); for (const [n, x] of Object.entries(five)) put(`v/${B}/${ci + 1}-${n}.json`, x); }); // je fünf Verse: Cloudflare erlaubt gratis höchstens 20.000 Dateien
  }
  // Midraschtexte: ganze Abschnitte in einer Datei; Verweise darin können weitere Texte nachziehen
  const done = new Map(); for (let more = true; more;) { more = false; for (const [id, x] of [...texts]) if (!done.has(id)) { done.set(id, [x.t, article(x.src)]); more = true; } }
  const pf = {}; for (const [id, x] of done) { const [f, n] = id.split(/\.(?=\d+$)/); (pf[f] ||= {})[n] = x; } for (const [f, x] of Object.entries(pf)) put(`p/${f}.json`, x);
  const twelve = {}; for (const [id, a] of articles) { const [d, k] = id.split('-'); (twelve[`${d}-${Math.floor(k / 24)}`] ||= {})[id] = a; } for (const [f, x] of Object.entries(twelve)) put(`a/${f}.json`, x);
  for (const f of images) { fs.mkdirSync(path.join(OUT, 'i'), { recursive: true }); fs.copyFileSync(path.join(APP, 'bundled/judaica', f), path.join(OUT, 'i', f)); }
  // Bestimmungen in drei Sprachen: ein Eintrag je Code
  const describe = (m, t) => m.slice(1).split('/').map(c => W.Morph.segment(c, m[0])).map(s => [t(s.pos), s.stem && t(s.stem), s.tense && t(s.tense), s.info && s.info.split(', ').map(t).join(' ')].filter(Boolean).join(' · '));
  for (const [l, f] of [['de', s => s], ['en', T.en], ['he', T.he]]) { put(`mo-${l}.json`, [...morphs.keys()].map(m => describe(m, f))); put(`xk-${l}.json`, [...keys.values()].map(k => k[1](f))); }
  const { PARASHOT } = require(path.join(APP, 'parashot.js')), name = readJson(path.join(APP, 'outlines/Genesis.json')) && Object.fromEntries(BOOKS.flatMap(b => readJson(path.join(APP, 'outlines', b + '.json')).sections.map(s => [s.head.replace(/^פרשת\s*/, '').replace(/[^א-ת ]/g, ''), s.head_de.replace(/^Paraschat /, '')])));
  const par = PARASHOT.filter(p => BOOKS.includes(p.book)).map(p => [name[p.he.replace(/[^א-ת ]/g, '')] || p.name, p.name, p.he, BOOKS.indexOf(p.book), p.from.replace(':', '.')]);
  for (const b of BOOKS) put(`o/x-${b}.json`, Object.fromEntries(Object.entries(X).filter(([k]) => k.startsWith(`x/${b}/`)))); put('o/c.json', pack.c); put('o/w.json', pack.w); put('o/U.json', pack.U); for (const k of Object.keys(TR)) put(`o/${k}.json`, pack[k]);
  put('m.json', { b: BOOKS.map((b, i) => [b, HE[b].map(c => c.length)]), books: F.books.map(b => b[0]), tr: Object.entries(TR).map(([k, v]) => [k, v[1]]), par, week: readJson(path.join(SRC, 'parascha.json')), size: Object.fromEntries(['c', 'w', 'U', 'x', ...Object.keys(TR)].map(k => [k, zlib.gzipSync(JSON.stringify(k === 'x' ? X : pack[k])).length])) });
  // Reliefkarte und Fassung (für den Zwischenspeicher im Browser)
  fs.copyFileSync(path.join(APP, 'map/relief.jpg'), path.join(OUT, 'relief.jpg'));
  const hash = require('crypto').createHash('sha1'); (function walk(d) { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else hash.update(f).update(fs.readFileSync(p)); } })(OUT);
  fs.writeFileSync(path.join(OUT, 'version.json'), JSON.stringify(hash.digest('hex').slice(0, 10)));
  if (lxxOff || tgOff) console.log(`Zuordnung passt nicht zum Text: Septuaginta ${lxxOff}, Targumim ${tgOff} Verse`);
  if (jpsOff) console.log(`JPS 1985: ${jpsOff} zugeordnete Wörter nicht im Text gefunden`);
  if (gaps.length) console.log('Abweichende Verszahl:', gaps.join('; '));
  console.log(`${files} Dateien, ${(bytes / 1e6).toFixed(1)} MB; ${lemmas.size} Wörter (${noCard} ohne Karte), Gesenius ${withGes}, Lexikon ${withReg}, ${texts.size} Midraschstellen, ${places.length} Orte, ${articles.size} Artikel, davon ${[...articles.values()].filter(a => a.u).length} ungeklärt, ${images.size} Bilder`);
  if (process.argv.includes('--safran')) require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-web-safran.cjs')], { stdio: 'inherit' }); // beide zusammen, zum Ausprobieren
})().catch(e => { console.error(e); process.exit(1); });
