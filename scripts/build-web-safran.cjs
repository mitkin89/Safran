#!/usr/bin/env node
// Baut Safran für den Browser: dieselbe Oberfläche und derselbe Programmkern wie die App, ausgeliefert als reine Dateien.
// Aufruf: node scripts/build-web-safran.cjs [Ausgabeordner, sonst site/safran]
//   s/<Kennung>.gz   Daten und nachladbare Skripte, gepackt; die Kennung ist der Hash des Inhalts (darf ewig im Zwischenspeicher bleiben)
//   j/  Skripte der Seite, dazu core-… (Programmkern im Web Worker) und page-… (Ersatz für Electron auf der Seite), beide aus scripts/web-safran/
//   index.html = library.html der App; Stile, Schriften, Bilder und kleine Skripte unverändert unter ihrem Pfad
// Nur Dateien, die im Git liegen; Übersetzungen mit laufender Schutzfrist und Judaica-Artikel mit ungeklärter Schutzfrist bleiben draußen.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app'), SRC = path.join(__dirname, 'web-safran'), OUT = path.resolve(process.argv.slice(2).find(x => !x.startsWith('--')) || path.join(ROOT, 'site', 'safran'));
const SKIP = /^(tools|tests|build|node_modules|dist)\/|^(main|preload)\.js$|^(package|package-lock)\.json$|^(index|offline|library)\.html$|\.(md|d\.ts|map)$|^\.|^test/;
// Joseph Breuer († 1980): geschützt bis Ende 2050; David Dawidowicz: Schutzfrist nicht geklärt
const PROTECTED = /Joseph Breuer|Dawidowicz/, EJ = '0a08d56b8c91';
const NOTE = '<p>Für diesen Artikel ist die Schutzfrist noch ungeklärt. Der Text steht deshalb nicht im Netz.</p><p lang="en">The copyright term of this article has not been settled yet, so its text is not online.</p><p lang="he" dir="rtl">זכויות היוצרים של ערך זה טרם הובררו, ולכן הטקסט אינו מוצג ברשת.</p>';
const list = execFileSync('git', ['ls-files', '-z', '.'], { cwd: APP, maxBuffer: 1 << 28 }).toString().split('\0').filter(f => f && !SKIP.test(f));
const read = f => fs.readFileSync(path.join(APP, f)), nfc = s => s.normalize('NFC');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 's'), { recursive: true });
let files = 0, bytes = 0; const put = (rel, buf) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); if (!fs.existsSync(p)) files++; fs.writeFileSync(p, buf); bytes += buf.length; if (buf.length > 25 * 1024 * 1024) throw new Error('über 25 MB: ' + rel); };
const seen = new Set();
// Inhalt ablegen -> [Kennung, Größe, 1]; kind 2: Datei ist selbst ein Archiv und wird so ausgeliefert, wie sie ist
function store(buf, kind = 1) { buf = Buffer.from(buf); const id = crypto.createHash('sha1').update(kind + ':').update(buf).digest('hex').slice(0, 16); if (!seen.has(id)) { seen.add(id); put(`s/${id}.gz`, kind === 2 ? buf : zlib.gzipSync(buf, { level: 7 })); } return [id, buf.length, kind]; }
const json = x => Buffer.from(JSON.stringify(x));

(async () => {
  // ---------- Was die Seite sofort lädt ----------
  const html = read('library.html').toString(), now = new Set([...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m => m[1]));
  const T = { f: {}, lib: {}, dict: {}, cites: {}, citeOf: {}, citeDicts: [], version: JSON.parse(read('package.json')).version }, JS = {}, MODULES = [];
  // ---------- Texte: Verzeichnis der Bibliothek ohne die geschützten ----------
  const man = JSON.parse(read('bundled/manifest.json')), drop = new Set(man.items.filter(x => PROTECTED.test(x.versionTitle)).map(x => nfc(x.rel))); man.items = man.items.filter(x => !drop.has(nfc(x.rel)));
  const own = {}; for (const f of list) if (f.startsWith('bundled/own/')) own[nfc(f.slice(8))] = f;
  const missing = man.items.filter(x => !own[nfc(x.rel)]); if (missing.length) console.log(`${missing.length} Texte des Verzeichnisses liegen nicht im Git und fehlen: ${missing.slice(0, 5).map(x => x.rel).join('; ')}`); man.items = man.items.filter(x => own[nfc(x.rel)]);
  const entries = {}; for (const it of man.items) { if (it.hidden) continue; const rel = nfc(it.rel); entries[rel] = { rel, title: it.title, heTitle: it.heTitle || '', language: it.language, versionTitle: it.versionTitle, categories: it.categories, kind: it.kind, bytes: fs.statSync(path.join(APP, own[rel])).size, own: true, bundled: true, bundledHash: it.hash }; }
  // Dazu, was sonst erst von Sefaria geladen wird und schon für web.cjs aufbereitet ist: Raschi (hebräisch; Genesis auch deutsch) und JPS 1985 zur Tora
  const Q = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'web-quellen', n + '.json.gz')))), add = (title, kind, versionTitle, text, categories, more = {}) => { const rel = `own/${title}/${kind}/${versionTitle.replace(/[:?*"<>|\/\\]/g, '')}.json`, buf = json({ title, heTitle: '', language: kind === 'he' ? 'Hebrew' : 'English', versionTitle, sectionNames: Array.isArray(text[0]?.[0]) ? ['Chapter', 'Verse', 'Comment'] : ['Chapter', 'Verse'], text, ...more }); T.f['bundled/' + rel] = store(buf); entries[rel] = { rel, title, heTitle: '', language: kind === 'he' ? 'Hebrew' : 'English', versionTitle, categories, kind, bytes: buf.length, own: true, bundled: true, bundledHash: T.f['bundled/' + rel][0] }; man.items.push({ ...entries[rel], hash: entries[rel].bundledHash }); };
  const rh = Q('rashi-he'), jp = Q('jps1985'), cat = man.items.find(x => x.title === 'Hertz on Exodus').categories;
  for (const b of Object.keys(rh)) add('Rashi on ' + b, 'he', 'On Your Way', rh[b], cat, { license: 'Public Domain' });
  add('Rashi on Genesis', 'de', 'Raschis Pentateuchkommentar, übersetzt von Selig Bamberger (Hamburg 1922), hg. von Igor Itkin', Q('rashi-genesis-de'), cat, { license: 'Public Domain' });
  for (const b of Object.keys(jp)) add(b, 'en', 'Tanakh: The Holy Scriptures, published by JPS (1985)', jp[b], man.items.find(x => x.title === b).categories, { license: 'CC-BY-NC' });
  T.lib['library.json'] = JSON.stringify({ version: 1, entries });
  const shown = new Set(man.items.map(x => 'bundled/' + nfc(x.rel)));
  // ---------- Wörterbücher ----------
  const { Dictionaries, cleanHead } = require(path.join(APP, 'dsl.js')), tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'safran-dict-')), D = new Dictionaries(tmp), dm = JSON.parse(read('bundled/dict/manifest.json')), catalog = {}, images = new Set(); let closed = 0;
  for (const it of dm.items) {
    const j = JSON.parse(zlib.gunzipSync(read(`bundled/dict/${it.id}.json.gz`)));
    if (it.id === EJ) j.html = j.html.map(h => { if (!/data-ej="u"/.test(h)) return h; closed++; return ((/<div class="dl dl-src">.*?<\/div>/.exec(h) || [''])[0]) + NOTE; });
    for (const h of j.html) for (const m of h.matchAll(/bundled\/judaica\/([^"]+)"/g)) images.add('bundled/judaica/' + m[1]);
    const raw = json(j); fs.writeFileSync(path.join(tmp, it.id + '.json'), raw); const d = await D.load(it.id), { html, ...head } = d, parts = []; let from = 0, size = 0;
    for (let k = 0; k <= html.length; k++) { if (k === html.length || (size > 900000 && k > from)) { parts.push([...store(json(html.slice(from, k))), from]); from = k; size = 0; } if (k < html.length) size += html[k].length; }
    T.dict[it.id] = { n: html.length, h: store(json(head)), a: parts }; catalog[it.id] = { stamp: [raw.length, 0, 0].join(':'), name: j.name, count: j.heads.length, lang: j.indexLang || '' }; T.lib[`dict/${it.id}.json`] = ['-', raw.length, 1];
  }
  T.lib['dict/_catalog.txt'] = JSON.stringify({ version: 1, items: catalog }); T.lib['dict/_bundled.txt'] = JSON.stringify({ ship: dm.items.map(x => x.id), bundled: dm.items.map(x => x.id), removed: [], hash: Object.fromEntries(dm.items.map(x => [x.id, x.hash])) });
  // Artikel zu jeder Stelle: Bücher auf 120 Dateien verteilt
  const C = await D.buildCites(), shards = Array.from({ length: 120 }, () => ({})); T.citeDicts = C.dicts.map(x => x.id);
  for (const [key, a] of C.idx) { const book = key.slice(0, key.lastIndexOf('|')), s = (T.citeOf[book] ??= crypto.createHash('md5').update(book).digest()[0] % 120), o = shards[s][key] = []; for (let i = 0; i < a.length; i += 4) o.push([a[i], a[i + 1], a[i + 2], a[i + 3], cleanHead(D.cache.get(C.dicts[a[i]].id).heads[a[i + 1]][0])]); }
  shards.forEach((x, i) => { T.cites[i] = store(json(x)); }); fs.rmSync(tmp, { recursive: true, force: true });
  // ---------- Alle übrigen Dateien ----------
  const J = {}, direct = (f, buf) => { J[f] = `j/${path.basename(f, '.js')}-${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8)}.js`; put(J[f], buf); }; // Skripte der Seite: Kennung im Namen
  const noBreuer = f => { const w = {}; w.window = w; vm.runInNewContext(read(f).toString(), w); const b = Object.keys(w.INTERLIN_PARTS)[0], x = w.INTERLIN_PARTS[b]; delete x.Breuer; return Buffer.from(`(window.INTERLIN_PARTS=window.INTERLIN_PARTS||{})[${JSON.stringify(b)}]=${JSON.stringify(x)};`); };
  for (const f of list) {
    const k = nfc(f), ext = path.extname(f).toLowerCase();
    if (f.startsWith('bundled/own/') && !shown.has(k)) continue; if (/^bundled\/dict\//.test(f)) { if (f.endsWith('manifest.json')) T.f[k] = store(read(f)); continue; }
    if (f.startsWith('bundled/judaica/')) { if (images.has(f)) put(f, read(f)); continue; }
    if (/^\.(js|cjs|json|tsv|txt|gz|csv)$/.test(ext)) {
      const buf = f === 'bundled/manifest.json' ? json(man) : /^interlin\/(Jeremiah|Ezekiel)\.js$/.test(f) ? noBreuer(f) : read(f), small = ext !== '.json' && ext !== '.gz' && buf.length < 150000;
      if (now.has(f)) direct(f, buf); T.f[k] = store(buf, ext === '.gz' ? 2 : 1); if (ext === '.js' && !now.has(f)) JS[k] = T.f[k][0];
      if (small && /^\.c?js$/.test(ext) && !f.includes('/')) MODULES.push([k, buf.toString()]);
    } else put(f, read(f));
  }
  const main = read('main.js').toString(); MODULES.push(['main.js', main]);
  // ---------- Kern und Seite ----------
  const fn = ([k, s]) => `${JSON.stringify(k)}:function(module,exports,require,__dirname,__filename){${s}\n}`, uses = new Set(), byName = new Map(MODULES), walk = k => { if (uses.has(k) || !byName.has(k)) return; uses.add(k); for (const m of byName.get(k).matchAll(/require\('\.\/([^']+)'\)/g)) { walk(m[1]); walk(m[1] + '.js'); } }; walk('main.js'); walk('searchWorker.js');
  const tab = store(json(T)), core = [fs.readFileSync(path.join(SRC, 'vendor.js')), 'const MODULES={' + MODULES.filter(([k]) => uses.has(k)).map(fn).join(',\n') + '};', fs.readFileSync(path.join(SRC, 'core.js')).toString().replace('__TAB__', () => `s/${tab[0]}.gz`)].join('\n');
  const mods = '{' + ['preload.js', 'lib.js', 'sefaria.js'].map(k => `${JSON.stringify(k)}:function(module,exports,require){${read(k)}\n}`).join(',') + '}';
  const V = crypto.createHash('sha1').update(core).update(json(JS)).update(html).update(fs.readFileSync(path.join(SRC, 'page.js'))).update(fs.readFileSync(path.join(SRC, 'web.css'))); for (const f of now) V.update(read(f)); const ver = V.digest('hex').slice(0, 10);
  const page = fs.readFileSync(path.join(SRC, 'page.js')).toString().replace('__JS__', () => JSON.stringify(JS)).replace('__MODS__', () => mods).replace('__V__', ver);
  put(`j/core-${ver}.js`, Buffer.from(core)); put(`j/page-${ver}.js`, Buffer.from(page)); put('web.css', fs.readFileSync(path.join(SRC, 'web.css')));
  const out = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' https: blob:; script-src 'self' blob:; worker-src 'self' blob:; connect-src 'self' https:; object-src 'none'; form-action 'none'"><meta name="robots" content="noindex"><link rel="icon" href="logo.png">`)
    .replace('<script src="theme.js">', `<script src="j/page-${ver}.js"></script>\n  <script src="theme.js">`).replace('</head>', '  <link rel="stylesheet" href="web.css">\n</head>').replace(/(<(?:script src|link rel="stylesheet" href)=")([^"]+)"/g, (m, a, f) => `${a}${J[f] || (f.startsWith('j/') ? f : f + '?v=' + ver)}"`);
  put('index.html', Buffer.from(out)); put('library.html', Buffer.from(out));
  console.log(`${files} Dateien, ${(bytes / 1e6).toFixed(1)} MB; ${Object.keys(entries).length} Texte (${drop.size} geschützte ausgelassen), ${dm.items.length} Wörterbücher (${closed} Judaica-Artikel ohne Text), Kern ${(core.length / 1e3).toFixed(0)} kB, Fassung ${ver}`);
})().catch(e => { console.error(e); process.exit(1); });
