#!/usr/bin/env node
// Baut Safran für den Browser: dieselbe Oberfläche und derselbe Programmkern wie die App, ausgeliefert als reine Dateien.
// Aufruf: node scripts/build-web-safran.cjs [Ausgabeordner, sonst site/safran]
//   s/<Kennung>.gz   Daten und nachladbare Skripte, gepackt; die Kennung ist der Hash des Inhalts (darf ewig im Zwischenspeicher bleiben)
//   j/  Skripte der Seite, dazu core-… (Programmkern im Web Worker) und page-… (Ersatz für Electron auf der Seite), beide aus scripts/web-safran/
//   index.html = library.html der App; Stile, Schriften, Bilder und kleine Skripte unverändert unter ihrem Pfad
// Nur Dateien, die im Git liegen; Übersetzungen mit laufender Schutzfrist und Judaica-Artikel mit ungeklärter Schutzfrist bleiben draußen.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app'), SRC = path.join(__dirname, 'web-safran'), OUT = path.resolve(process.argv.slice(2).find(x => !x.startsWith('--')) || path.join(ROOT, 'site', 'safran'));
const SKIP = /^(tools|tests|build|node_modules|dist)\/|^(main|preload)\.js$|^(package|package-lock)\.json$|^(index|offline|library)\.html$|\.(md|d\.ts|map)$|^\.|^test/;
// David Dawidowicz: Schutzfrist nicht geklärt. Joseph Breuer († 1980) erscheint mit ausdrücklicher Erlaubnis der Breuer Foundation (SOURCES.de.md)
const PROTECTED = /Dawidowicz/, EJ = new Set(['0a08d56b8c91', '4c0e72b934f4']); // Encyclopaedia Judaica, Jüdisches Lexikon
// Auszüge aus Artikeln mit ungeklärter Schutzfrist (vierter Wert 1) kommen wie die Artikel selbst nicht ins Netz
const openExcerpts = buf => Buffer.from(String(buf).replace(/^(".*?"):(\[.*\])(,?)$/gm, (_m, k, l, c) => k + ':' + JSON.stringify(JSON.parse(l).filter(x => x[3] !== 1)) + c));
const NOTE = '<p>Für diesen Artikel ist die Schutzfrist noch ungeklärt. Der Text steht deshalb nicht im Netz.</p><p lang="en">The copyright term of this article has not been settled yet, so its text is not online.</p><p lang="he" dir="rtl">זכויות היוצרים של ערך זה טרם הובררו, ולכן הטקסט אינו מוצג ברשת.</p>';
const list = execFileSync('git', ['ls-files', '-z', '.'], { cwd: APP, maxBuffer: 1 << 28 }).toString().split('\0').filter(f => f && !SKIP.test(f));
// Kleine Änderungen an Skripten der App, nur für den Browser: Bilder aus b/ zulassen; am Handy keine 9 MB Wortkartendaten auf Vorrat laden
const PATCH = {
  'library-research.js': [["...(data.unavailable?[data.unavailable+", "...(false?[data.unavailable+"]], // „514 Kommentare sind nicht lokal verfügbar“: im Browser kann niemand sie nachladen
  'library.html': [["Gib ein Wort ein, oder markiere ein Wort im Text und wähle mit Rechtsklick „Im Wörterbuch nachschlagen“.", "Gib ein Wort ein."]],
  'offline.js': [["filter(GK.applies); if (!open.length) return;", "filter(e => GK.applies(e) && !(e.web && e.corrected)); if (!open.length) return;"]], // schon beim Bauen berichtigt
  'library-tabs.js': [["const base = 'Offline-Bibliothek'", "const base = 'Safran'"]],
  'reader.js': [["      return im ? `<img", "      const ex = !im && /\\ssrc=\"(b\\/[0-9a-f]{16}-(\\d+)x(\\d+)\\.(?:jpg|png))\"/.exec(m); if (ex) return `<img src=\"${ex[1]}\" width=\"${ex[2]}\" height=\"${ex[3]}\" loading=\"lazy\" alt=\"\">`;\n      return im ? `<img"]],
  'library.js': [["  attachSuggest($('#jump'));", "  attachSuggest($('#jump')); window.__vorschlaege = attachSuggest; // auch für das Stellenfeld am Handy"], ["  // ---------- Neuer Tab: Wochenabschnitt", "  window.__springe = ref => jumpTo(ref, false); // Link zu einem Vers (handy.js)\n  window.__sicht = () => view; // geöffneter Lese-Tab (handy.js merkt sich je Tab das offene Blatt)\n  // ---------- Neuer Tab: Wochenabschnitt"], ["if (!IS_PANE2) setTimeout(() => { const idle", "if (!IS_PANE2 && !document.documentElement.classList.contains('handy')) setTimeout(() => { const idle"]],
};
const read = f => { const b = fs.readFileSync(path.join(APP, f)); if (!PATCH[f]) return b; let t = b.toString(); for (const [x, y] of PATCH[f]) { if (t.split(x).length !== 2) throw new Error(f + ' hat sich geändert: ' + x); t = t.replace(x, () => y); } return Buffer.from(t); }, nfc = s => s.normalize('NFC');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 's'), { recursive: true });
let files = 0, bytes = 0; const put = (rel, buf) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); if (!fs.existsSync(p)) files++; fs.writeFileSync(p, buf); bytes += buf.length; if (buf.length > 25 * 1024 * 1024) throw new Error('über 25 MB: ' + rel); };
const seen = new Set();
// Inhalt ablegen -> [Kennung, Größe, 1]; kind 2: Datei ist selbst ein Archiv und wird so ausgeliefert, wie sie ist
const zipSize = new Map(); // Kennung -> Größe beim Laden
function store(buf, kind = 1) { buf = Buffer.from(buf); const id = crypto.createHash('sha1').update(kind + ':').update(buf).digest('hex').slice(0, 16); if (!seen.has(id)) { seen.add(id); const z = kind === 2 ? buf : zlib.gzipSync(buf, { level: 7 }); zipSize.set(id, z.length); put(`s/${id}.gz`, z); } return [id, buf.length, kind]; }
const json = x => Buffer.from(JSON.stringify(x));
// Abbildungen stecken als base64 in den Texten (Philippson, Krauss, Mischnajot …). Große kommen als eigene Dateien nach b/ und laden erst, wenn sie ins Bild rücken
const dims = b => { if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)]; for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; if (m === 0xff) { i++; continue; } i += 2 + b.readUInt16BE(i + 2); } return null; };
let pics = 0; const liftPics = buf => { const t = buf.toString(); if (t.length < 1e6 || !t.includes('data:image/')) return buf; return Buffer.from(t.replace(/<img src=\\"data:image\/(jpeg|png);base64,([A-Za-z0-9+\/=]{8000,})\\"/g, (m, kind, d) => { const b = Buffer.from(d, 'base64'), wh = dims(b); if (!wh) return m; const f = `b/${crypto.createHash('sha1').update(b).digest('hex').slice(0, 16)}-${wh[0]}x${wh[1]}.${kind === 'png' ? 'png' : 'jpg'}`; put(f, b); pics++; return `<img src=\\"${f}\\"`; })); };

(async () => {
  // ---------- Was die Seite sofort lädt ----------
  const html = read('library.html').toString(), now = new Set([...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m => m[1]));
  const T = { f: {}, lib: {}, dict: {}, cites: {}, citeOf: {}, citeDicts: [], version: JSON.parse(read('package.json')).version }, JS = {}, MODULES = [];
  // ---------- Texte: Verzeichnis der Bibliothek ohne die geschützten ----------
  const man = JSON.parse(read('bundled/manifest.json')), drop = new Set(man.items.filter(x => PROTECTED.test(x.versionTitle)).map(x => nfc(x.rel))); man.items = man.items.filter(x => !drop.has(nfc(x.rel)));
  const own = {}; for (const f of list) if (f.startsWith('bundled/own/')) own[nfc(f.slice(8))] = f;
  const missing = man.items.filter(x => !own[nfc(x.rel)]); if (missing.length) console.log(`${missing.length} Texte des Verzeichnisses liegen nicht im Git und fehlen: ${missing.slice(0, 5).map(x => x.rel).join('; ')}`); man.items = man.items.filter(x => own[nfc(x.rel)]);
  const entries = {}; for (const it of man.items) { if (it.hidden) continue; const rel = nfc(it.rel); entries[rel] = { rel, title: it.title, heTitle: it.heTitle || '', language: it.language, versionTitle: it.versionTitle, categories: it.categories, kind: it.kind, bytes: fs.statSync(path.join(APP, own[rel])).size, own: true, bundled: true, bundledHash: it.hash }; }
  // Dazu, was die App erst von Sefaria lädt, hier gleich dabei (scripts/web-quellen/): JPS 1985 zum ganzen Tanach, Kommentare und Targume mit freier Lizenz
  const QD = path.join(__dirname, 'web-quellen'), Q = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(QD, n + '.json.gz')))), LK = require(path.join(APP, 'links.js')), safe = x => String(x || '_').replace(/[\\:*?"<>|\u0000-\u001f\/]/g, '_').replace(/^\.+$/, '_').replace(/[. ]+$/, '').slice(0, 150) || '_';
  const extra = new Map(), add = (x, doc) => { const buf = json(doc), rel = `sef/${x.f || crypto.createHash('sha1').update(x.title + x.versionTitle).digest('hex').slice(0, 12)}.json`; T.lib[rel] = store(buf); entries[rel] = { rel, title: x.title, heTitle: x.heTitle || '', language: x.kind === 'he' ? 'Hebrew' : 'English', versionTitle: x.versionTitle, categories: x.categories, kind: x.kind, bytes: buf.length, web: true }; if (/ on /.test(x.title) && (!extra.has(x.title) || x.kind === 'he')) extra.set(x.title, doc); };
  const jp = { ...Q('jps1985'), ...Q('jps1985-nach') }, jv = 'Tanakh: The Holy Scriptures, published by JPS (1985)'; for (const b of Object.keys(jp)) add({ title: b, kind: 'en', versionTitle: jv, categories: man.items.find(x => x.title === b).categories }, { title: b, language: 'English', versionTitle: jv, license: 'CC-BY-NC', sectionNames: ['Chapter', 'Verse'], text: jp[b] });
  const GK = require(path.join(APP, 'goldschmidt-korrektur.js')), KORR = JSON.parse(read('goldschmidt-korrekturen.json'));
  // … die rabbinischen Texte: Bavli, kleine Traktate, Jeruschalmi, Midraschim (rabbinisch.py) und Mischne Tora, Mischna-Kommentare, Tosafot, Schulchan Aruch, Tur … (weitere.py)
  for (const dir of ['kommentare', 'rabbinisch', 'weitere']) for (const x of JSON.parse(fs.readFileSync(path.join(QD, dir, 'index.json')))) {
    const doc = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(QD, dir, x.f + '.json.gz')))), fix = GK.applies(x); if (fix) GK.applyTo(doc.text, KORR.texte[x.title]);
    add(x, doc); if (fix) entries[`sef/${x.f}.json`].corrected = KORR.stand; // sonst lädt der erste Start den ganzen deutschen Bavli, um ihn zu berichtigen
  }
  // ---------- Verknüpfungen: Lücken bei den Kommentaren schließt die App beim Lesen (fillCommentaryGaps); hier schon beim Bauen ----------
  let links = 0; const filled = v => Array.isArray(v) ? v.some(y => String(y || '').trim()) : String(v || '').trim() !== '', sizes = {};
  for (const vf of fs.readdirSync(QD).filter(f => /^verknuepfungen-[rw]?\d+\.tsv\.gz$/.test(f)).sort()) for (const part of zlib.gunzipSync(fs.readFileSync(path.join(QD, vf))).toString().replace(/([\t#])Kuzari(?=[ \n])/g, '$1Sefer Kuzari').split(/^#/m)) {
    if (!part) continue; const cut = part.indexOf('\n'), book = part.slice(0, cut); let rows = part.slice(cut + 1).split('\n').filter(Boolean);
    const known = new Set(); for (const l of rows) { const [, o, ty] = l.split('\t'); if (ty === 'commentary') known.add(LK.splitRef(o).book); }
    for (const title of known) {
      const d = title.endsWith(' on ' + book) && extra.get(title); if (!d) continue; const arr = Array.isArray(d.text) ? d.text : Array.isArray(d.text['']) ? d.text[''] : null; if (!arr) continue; const covered = new Set();
      rows = rows.filter(l => { const [tail, o, ty] = l.split('\t'); if (ty !== 'commentary' || LK.splitRef(o).book !== title) return true; const sp = LK.splitRef(o); if (!LK.resolveText(d, sp.tail)) return false; const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(tail); if (m) for (let v = +m[2]; v <= +(m[3] || m[2]); v++) covered.add(m[1] + ':' + v); return true; });
      arr.forEach((ch, c) => { if (Array.isArray(ch)) ch.forEach((v, j) => { if (filled(v) && !covered.has(`${c + 1}:${j + 1}`)) rows.push(`${c + 1}:${j + 1}\t${title} ${c + 1}:${j + 1}\tcommentary\tCommentary`); }); });
    }
    links += rows.length; T.lib[`links/by_book/${safe(book)}.tsv`] = store(rows.join('\n') + '\n'); sizes[safe(book) + '.tsv'] = T.lib[`links/by_book/${safe(book)}.tsv`][1];
  }
  T.lib['links/state.json'] = JSON.stringify({ done: Array.from({ length: 17 }, (_, i) => i), sizes });
  // ---------- Themen: je 60 in einer Datei (Eintrag: Kennung, Größe, 1, Schlüssel darin) ----------
  const TH = Q('themen'), packed = (dir, all, n) => { const ks = Object.keys(all).sort(); for (let i = 0; i < ks.length; i += n) { const part = ks.slice(i, i + n), s = store(json(Object.fromEntries(part.map(k => [k, all[k]])))); for (const k of part) T.lib[`topics/${dir}/${k}.json`] = [s[0], 1, 1, k]; } };
  packed('t', TH.t, 60); packed('by_book', TH.b, 12); T.lib['topics/index.json'] = store(json(TH.index)); T.lib['topics/state.json'] = JSON.stringify({ complete: true, count: TH.index.length, total: TH.index.length });
  T.lib['library.json'] = JSON.stringify({ version: 1, entries });
  // ---------- Wortverzeichnis der Suche (suchindex.js) ----------
  const packed1 = x => store(Buffer.isBuffer(x) ? x : json(x))[0], SI = require('./web-safran/suchindex.js').bauen({ entries: Object.values(entries), R: require(path.join(APP, 'reader.js')), S: require(path.join(APP, 'search.js')), ablegen: packed1,
    lesen: e => { const s = T.lib[e.rel]; return JSON.parse(s ? zlib.gunzipSync(fs.readFileSync(path.join(OUT, 's', s[0] + '.gz'))) : read(own[e.rel])); } }); T.suche = SI.kopf;
  const shown = new Set(man.items.map(x => 'bundled/' + nfc(x.rel)));
  // ---------- Wörterbücher ----------
  const { Dictionaries, cleanHead } = require(path.join(APP, 'dsl.js')), tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'safran-dict-')), D = new Dictionaries(tmp), dm = JSON.parse(read('bundled/dict/manifest.json')), catalog = {}, images = new Set(); let closed = 0;
  for (const it of dm.items) {
    const j = JSON.parse(zlib.gunzipSync(read(`bundled/dict/${it.id}.json.gz`)));
    if (EJ.has(it.id)) j.html = j.html.map(h => { if (!/data-ej="u"/.test(h)) return h; closed++; return ((/<div class="dl dl-src">.*?<\/div>/.exec(h) || [''])[0]) + NOTE; });
    for (const h of j.html) for (const m of h.matchAll(/(bundled\/(?:judaica|juedisches-lexikon)\/[^"]+)"/g)) images.add(m[1]);
    const raw = json(j); fs.writeFileSync(path.join(tmp, it.id + '.json'), raw); const d = await D.load(it.id), { html, ...head } = d, parts = []; let from = 0, size = 0;
    for (let k = 0; k <= html.length; k++) { if (k === html.length || (size > 900000 && k > from)) { parts.push([...store(json(html.slice(from, k))), from]); from = k; size = 0; } if (k < html.length) size += html[k].length; }
    T.dict[it.id] = { n: html.length, h: store(json(head)), a: parts }; catalog[it.id] = { stamp: [raw.length, 0, 0].join(':'), name: j.name, count: j.heads.length, lang: j.indexLang || '' }; T.lib[`dict/${it.id}.json`] = ['-', raw.length, 1];
  }
  // Wortvorschläge beim Tippen: je Anfangsbuchstabe eine kleine Liste, damit dafür nicht alle Stichwörter (6 MB) geladen werden müssen
  { const { norm } = require(path.join(APP, 'dsl.js')), by = {}; T.sugDicts = []; T.sug = {};
    for (const it of dm.items) { const d = await D.load(it.id), no = T.sugDicts.push(it.id) - 1; for (const [k, n] of d.idx) { if (!k) continue; const c = [...k][0], a = ((by[c] ??= [])[no] ??= []), head = d.heads[n][0]; a.push([k, head]); } }
    for (const c in by) T.sug[c] = store(json(by[c].map(a => a || 0))); }
  T.lib['dict/_catalog.txt'] = JSON.stringify({ version: 1, items: catalog }); T.lib['dict/_bundled.txt'] = JSON.stringify({ ship: dm.items.map(x => x.id), bundled: dm.items.map(x => x.id), removed: [], hash: Object.fromEntries(dm.items.map(x => [x.id, x.hash])) });
  // Artikel zu jeder Stelle: Bücher auf 120 Dateien verteilt
  const C = await D.buildCites(), shards = Array.from({ length: 120 }, () => ({})); T.citeDicts = C.dicts.map(x => x.id);
  for (const [key, a] of C.idx) { const book = key.slice(0, key.lastIndexOf('|')), s = (T.citeOf[book] ??= crypto.createHash('md5').update(book).digest()[0] % 120), o = shards[s][key] = []; for (let i = 0; i < a.length; i += 4) o.push([a[i], a[i + 1], a[i + 2], a[i + 3], cleanHead(D.cache.get(C.dicts[a[i]].id).heads[a[i + 1]][0])]); }
  shards.forEach((x, i) => { T.cites[i] = store(json(x)); }); fs.rmSync(tmp, { recursive: true, force: true });
  // ---------- Alle übrigen Dateien ----------
  const J = {}, direct = (f, buf) => { J[f] = `j/${path.basename(f, '.js')}-${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8)}.js`; put(J[f], buf); }; // Skripte der Seite: Kennung im Namen
  for (const f of list) {
    const k = nfc(f), ext = path.extname(f).toLowerCase();
    if (f.startsWith('bundled/own/') && !shown.has(k)) continue; if (/^bundled\/dict\//.test(f)) { if (f.endsWith('manifest.json')) T.f[k] = store(read(f)); continue; }
    if (/^bundled\/(judaica|juedisches-lexikon)\//.test(f)) { if (images.has(f)) put(f, read(f)); continue; }
    if (/^\.(js|cjs|json|tsv|txt|gz|csv)$/.test(ext)) {
      const buf = f === 'bundled/manifest.json' ? json(man) : f.startsWith('bundled/own/') ? liftPics(read(f)) : f === 'register-auszuege.js' || f === 'register-ersatz.js' ? openExcerpts(read(f)) : read(f), small = ext !== '.json' && ext !== '.gz' && buf.length < 150000;
      if (now.has(f)) direct(f, buf); T.f[k] = store(buf, ext === '.gz' ? 2 : 1); if (ext === '.js' && !now.has(f)) JS[k] = T.f[k][0];
      if (small && /^\.c?js$/.test(ext) && !f.includes('/')) MODULES.push([k, buf.toString()]);
    } else put(f, read(f));
  }
  { // Gliederungen für die buchübergreifende Suche: Bündel 0 alles außer dem Talmud, danach der Talmud; nur die Felder, die outline-store.js durchsucht und zeigt
    const pick = (o, ks) => Object.fromEntries(ks.flatMap(k => [k, k + '_de', k + '_en']).filter(k => o[k]).map(k => [k, o[k]])), item = i => ({ ...(i.ref != null && { ref: i.ref }), ...(i.mz && { mz: i.mz }), ...pick(i, ['text', 'desc']), ...(i.sub && { sub: i.sub.map(item) }) });
    const zeilen = [[]], namen = {}; let size = 0;
    for (const f of list.filter(f => /^outlines\/[^/]+\.json$/.test(f)).sort()) {
      const o = JSON.parse(read(f)), n = nfc(f.slice(9)), s = JSON.stringify({ book: o.book, levels: o.levels, sections: (o.sections || []).map(x => ({ ...pick(x, ['head', 'desc']), items: (x.items || []).map(item) })) });
      const spaet = /^Aufbau der Sugjot/.test(o.title_de || '') && !s.includes('"mz"'); if (spaet && (zeilen.length === 1 || size > 7e6)) { zeilen.push([]); size = 0; } if (spaet) size += s.length;
      namen[n] = spaet ? zeilen.length - 1 : 0; zeilen[namen[n]].push(n + '\t' + s);
    }
    T.gliederung = { namen, packs: zeilen.map(z => store(Buffer.from(z.join('\n')))) };
  }
  const main = read('main.js').toString().replace('  try { base = await fillCommentaryGaps(book, chap, base); } catch { /* Ergänzung ist nur ein Zusatz */ }\n', ''); // schon beim Bauen erledigt
  if (main.length === read('main.js').toString().length) throw new Error('main.js: links:section hat sich geändert'); MODULES.push(['main.js', main]);
  // ---------- Kern und Seite ----------
  const fn = ([k, s]) => `${JSON.stringify(k)}:function(module,exports,require,__dirname,__filename){${s}\n}`, uses = new Set(), byName = new Map(MODULES), walk = k => { if (uses.has(k) || !byName.has(k)) return; uses.add(k); for (const m of byName.get(k).matchAll(/require\('\.\/([^']+)'\)/g)) { walk(m[1]); walk(m[1] + '.js'); } }; walk('main.js'); walk('searchWorker.js');
  // Versmarken der Aufnahme (audio-markers/*.csv) in einer Datei: { „Genesis_01.mp3“: [[Vers, Beginn in ms], …] }
  { const M = {}; for (const f of list) if (/^audio-markers\/.+\.csv$/.test(f)) { delete T.f[nfc(f)]; for (const l of read(f).toString().split(/\r?\n/).slice(1)) { const p = l.split(','); if (p.length > 4 && +p[3]) (M[p[0]] ||= []).push([+p[3], +p[4]]); } } T.f['audio-marken.json'] = store(json(M)); }
  const tab = store(json(T)), core = [fs.readFileSync(path.join(SRC, 'vendor.js')), 'VENDOR.suchindex=(()=>{const module={exports:{}};' + fs.readFileSync(path.join(SRC, 'suchindex.js')) + '\nreturn module.exports;})();', 'const MODULES={' + MODULES.filter(([k]) => uses.has(k)).map(fn).join(',\n') + '};', fs.readFileSync(path.join(SRC, 'core.js')).toString().replace('__TAB__', () => `s/${tab[0]}.gz`)].join('\n');
  const mods = '{' + ['preload.js', 'lib.js', 'sefaria.js'].map(k => `${JSON.stringify(k)}:function(module,exports,require){${read(k)}\n}`).join(',') + '}';
  const V = crypto.createHash('sha1').update(core).update(json(JS)).update(html).update(fs.readFileSync(path.join(SRC, 'page.js'))).update(fs.readFileSync(path.join(SRC, 'web.css'))).update(fs.readFileSync(path.join(SRC, 'start.js'))).update(fs.readFileSync(path.join(SRC, 'handy.js'))).update(fs.readFileSync(path.join(SRC, 'handy.css'))).update(fs.readFileSync(path.join(SRC, 'tour.js'))).update(fs.readFileSync(path.join(SRC, 'tour.css'))); for (const f of now) V.update(read(f)); const ver = V.digest('hex').slice(0, 10);
  const mb = Math.round(Object.values(entries).reduce((n, e) => n + (zipSize.get((T.lib[e.rel] || T.f['bundled/' + e.rel])[0]) || 0), 0) / 1e6); // so viel lädt eine Suche in allen Texten
  const page = fs.readFileSync(path.join(SRC, 'page.js')).toString().replace('__JS__', () => JSON.stringify(JS)).replace('__MODS__', () => mods).replace('__V__', ver);
  put(`j/core-${ver}.js`, Buffer.from(core)); put(`j/page-${ver}.js`, Buffer.from(page)); put('web.css', Buffer.concat(['web.css', 'handy.css', 'tour.css'].map(f => fs.readFileSync(path.join(SRC, f))))); put(`j/handy-${ver}.js`, Buffer.concat(['handy.js', 'tour.js'].map(f => fs.readFileSync(path.join(SRC, f)))));
  // Die Sicherheitsangabe (CSP) steht für Cloudflare in site/_headers: als <meta> im Kopf schaltet sie das Vorausladen ab, die rund 160 Skripte kämen dann einzeln nacheinander
  const out = html.replace(/<title>[^<]*<\/title>/, '<title>Safran</title>').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, `<meta name="robots" content="noindex"><link rel="icon" href="logo.png">`)
    .replace('<script src="theme.js">', `<script src="j/start-${ver}.js"></script>\n  <script src="theme.js">`)
    .replace(/<body[^>]*>/, m => m + '\n  <div id="webLaden" role="status"><img src="logo.png" alt=""><div class="wlText">Safran</div><div class="wlBalken" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="wlZeit"></div></div>')
    .replace('<script src="i18n-he.js">', `<script src="j/page-${ver}.js"></script>\n  <script src="i18n-he.js">`).replace('</head>', '  <link rel="stylesheet" href="web.css">\n</head>').replace('</body>', `  <script src="j/handy-${ver}.js"></script>\n</body>`).replace(/(<(?:script src|link rel="stylesheet" href)=")([^"]+)"/g, (m, a, f) => `${a}${J[f] || (f.startsWith('j/') ? f : f + '?v=' + ver)}"`);
  if (!out.includes('id="webLaden"') || !out.includes('j/page-') || !out.includes('j/handy-')) throw new Error('library.html hat sich geändert: Ladebalken oder page.js nicht eingesetzt');
  // Ladebalken: Größe jeder Datei beim Start (gepackt); die letzten Schritte im Kern zählen wie Dateien
  const packedSize = b => zlib.gzipSync(b).length, GR = {}; for (const m of out.matchAll(/<script src="([^"]+)"/g)) if (!m[1].includes('start-')) GR[m[1]] = packedSize(fs.readFileSync(path.join(OUT, m[1]))) + 2000; GR.kern = packedSize(Buffer.from(core)); GR.verzeichnis = fs.statSync(path.join(OUT, 's', tab[0] + '.gz')).size; GR.bereit = 150000;
  put(`j/start-${ver}.js`, Buffer.from(fs.readFileSync(path.join(SRC, 'start.js')).toString().replace('__GR__', () => JSON.stringify(GR))));
  put('index.html', Buffer.from(out)); put('library.html', Buffer.from(out));
  console.log(`${files} Dateien, ${(bytes / 1e6).toFixed(1)} MB; ${Object.keys(entries).length} Texte (${extra.size} Kommentare von Sefaria; ${links} Verknüpfungen, ${TH.index.length} Themen; ${drop.size} geschützte ausgelassen), ${dm.items.length} Wörterbücher (${closed} Artikel mit ungeklärter Schutzfrist ohne Text), ${pics} Bilder ausgelagert, alle Texte ${mb} MB, Kern ${(core.length / 1e3).toFixed(0)} kB, Fassung ${ver}`);
})().catch(e => { console.error(e); process.exit(1); });
