// Safran im Browser (scripts/build-web-safran.cjs, scripts/web-safran/): Programmkern läuft ohne Electron, nichts Geschütztes dabei
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'safran-voll-'));
let TAB, call; const data = s => zlib.gunzipSync(fs.readFileSync(path.join(OUT, 's', s[0] + '.gz')));
test.before(async () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-web-safran.cjs'), OUT], { stdio: 'ignore' });
  const core = fs.readFileSync(path.join(OUT, 'j', fs.readdirSync(path.join(OUT, 'j')).find(f => f.startsWith('core-'))), 'utf8'), id = /BASE \+ 's\/(\w+)\.gz'/.exec(core)[1]; TAB = JSON.parse(data([id]));
  // Web Worker nachgestellt: Dateien vom „Server“ aus dem Ausgabeordner, ohne Datenbank
  const file = u => fs.readFileSync(path.join(OUT, decodeURIComponent(u.replace('http://x/', ''))));
  const w = { console, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, performance, URL, TextDecoder, TextEncoder, Response, DecompressionStream, AbortController, structuredClone, crypto: globalThis.crypto, navigator: { platform: 'Linux', language: 'de', userAgent: 'x' }, location: { href: 'http://x/j/core.js' }, postMessage() {},
    fetch: async u => u.startsWith('http://x/') ? new Response(file(u)) : new Response('', { status: 503 }), XMLHttpRequest: class { open(m, u) { this.u = u; } send() { this.status = 200; const b = file(this.u); this.response = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } } };
  w.self = w; vm.createContext(w); vm.runInContext(core, w, { filename: 'core.js' });
  const wait = new Map(); let n = 0; const port = { postMessage(m) { const f = wait.get(m.id); if (!f) return; wait.delete(m.id); 'err' in m ? f[1](new Error(m.err)) : f[0](m.r); } };
  w.onmessage({ data: { base: 'http://x/' } }); w.onmessage({ data: { port, frame: 1 } });
  call = (ch, ...a) => new Promise((ok, no) => { const id = ++n; wait.set(id, [ok, no]); port.onmessage({ data: { id, ch, a } }); });
});
test.after(() => fs.rmSync(OUT, { recursive: true, force: true }));
test('Bibliothek, Text, Gliederung, Verknüpfungen und Satzbau wie in der App', async () => {
  const lib = await call('off:library'), books = new Set(lib.filter(x => x.kind === 'he' && /^Westminster/.test(x.versionTitle)).map(x => x.title)); assert.equal(books.size, 39);
  const gen = lib.find(x => x.title === 'Genesis' && /^Westminster/.test(x.versionTitle)); assert.equal((await call('off:read', gen.rel)).text.length, 50);
  assert.ok((await call('outline:get', 'Isaiah')).sections.length > 5); assert.ok((await call('links:section', 'Genesis', '1')).some(x => /^Rashi on Genesis/.test(x.other)));
  assert.ok((await call('off:wordSyntax', 'Isaiah', '7:14', 3)).roles.length); assert.match((await call('links:preview', 'Isaiah 7:14', ['he', 'de'])).parts[1].items[0], /Immanuel/);
});
test('Wörterbücher: Nachschlagen, Vorschläge, Artikel zur Stelle; Suche; Notizen', async () => {
  assert.equal((await call('dict:list')).list.length, 19); assert.ok((await call('dict:lookup', 'עלמה', null, false)).results.length > 2); assert.ok((await call('dict:suggest', 'עלמ')).list.length);
  const c = (await call('dict:cites', 'Isaiah', '7', 14)).list; assert.ok(c.length > 5 && c[0].head && c[0].dict); const e = await call('dict:entries', c[0].dictId, [c[0].k]); assert.ok(e.list[0].length > 20);
  assert.ok((await call('dict:lookup', 'Zitrone', null, true)).results.length > 3);
  await call('notes:save', { id: 'n1', ref: 'Genesis 1:1', text: 'Probe' }); assert.equal((await call('notes:list'))[0].text, 'Probe');
});
test('Verknüpfungen, Themen und Kommentare von Sefaria sind schon dabei, nur mit freier Lizenz, ohne christliche Themen', async () => {
  assert.equal((await call('links:status')).complete, true); assert.equal((await call('topics:status')).complete, true); assert.ok((await call('links:section', 'Isaiah', '7')).length > 1000);
  assert.ok((await call('topics:section', 'Genesis', '1', 1)).some(x => x.slug === 'creation')); assert.equal((await call('topics:get', 'abraham')).he, 'אברהם'); const slugs = (await call('topics:list')).map(x => x.s); assert.ok(!slugs.some(x => /jesus|christ|crucif/.test(x)));
  const r = await call('links:texts', ['Ramban on Genesis 1:1', 'Ibn Ezra on Isaiah 7:14'], 'en', true); for (const x of Object.values(r)) assert.ok(x.items.length); assert.ok((await call('links:texts', ['Radak on Isaiah 7:14'], 'he', true))['Radak on Isaiah 7:14'].items.length);
  const he = new Set((await call('off:library')).filter(x => x.kind === 'he').map(x => x.title)), n = a => [...he].filter(t => t.startsWith(a + ' on ')).length; assert.equal(n('Rashi'), 75); assert.equal(n('Radak'), 25); assert.equal(n('Ibn Ezra'), 29);
  for (const x of JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/web-quellen/kommentare/index.json')))) { assert.match(x.license, x.kind === 'he' ? /^(Public Domain|PD|CC0|CC-BY(-SA|-NC)?|unknown)$/ : /^(Public Domain|PD|CC0|CC-BY(-SA|-NC)?)$/, x.title); assert.doesNotMatch(x.versionTitle, /McCaul/); }
});
test('JPS 1985 als Lesetext zu allen 39 Büchern, Vers für Vers neben dem Hebräischen', async () => {
  const lib = await call('off:library'), en = lib.filter(x => x.versionTitle === 'Tanakh: The Holy Scriptures, published by JPS (1985)'); assert.equal(en.length, 39);
  for (const e of en) { const t = (await call('off:read', e.rel)).text, h = (await call('off:read', lib.find(x => x.title === e.title && /^Westminster/.test(x.versionTitle)).rel)).text; assert.equal(t.length, h.length, e.title); if (!['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'].includes(e.title)) assert.deepEqual(Array.from(t, c => c.length), Array.from(h, c => c.length), e.title); }
  assert.match((await call('off:read', en.find(x => x.title === 'I Kings').rel)).text[2][0], /allied himself by marriage with Pharaoh/);
});
test('geschützte Übersetzungen fehlen; Lexikonartikel mit ungeklärter Schutzfrist stehen mit Hinweis im Volltext, noch geschützte ohne Text', async () => {
  const bad = /Dawidowicz|Rosenzweig|Martin Buber|Tur-Sinai|Zürcher|Elberfelder/; for (const e of Object.values(JSON.parse(TAB.lib['library.json']).entries)) assert.doesNotMatch(e.versionTitle, bad); for (const f in TAB.f) if (f.startsWith('bundled/own/')) assert.doesNotMatch(f, bad);
  const joseph = Object.values(JSON.parse(TAB.lib['library.json']).entries).filter(e => /Joseph Breuer/.test(e.versionTitle)); assert.equal(joseph.length, 4); // mit Erlaubnis der Breuer Foundation
  for (const id of ['0a08d56b8c91', '4c0e72b934f4']) { const web = TAB.dict[id].a.flatMap(s => JSON.parse(data(s))), app = JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(ROOT, `app/bundled/dict/${id}.json.gz`)))).html;
    assert.equal(web.length, app.length); assert.ok(web.filter(h => /data-ej="u"/.test(h)).length > 700); web.forEach((h, i) => assert.equal(h, app[i])); }
  for (const f in TAB.f) assert.doesNotMatch(f, /^(tools|tests)\/|manifest\.private|interlin\.private/i);
});
test('Dateien: keine über 25 MB, unter 20.000 (Grenze von Cloudflare)', () => {
  let n = 0; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { n++; assert.ok(fs.statSync(p).size < 25 * 1024 * 1024, p); } } })(OUT); assert.ok(n < 19500, String(n));;
});
test('Handyansicht: Blatt „Ansicht“ endet mit Zeichen und Urheberzeile aus dem Menü der großen Ansicht', () => {
  const js = fs.readFileSync(path.join(ROOT, 'scripts/web-safran/handy.js'), 'utf8'), html = fs.readFileSync(path.join(ROOT, 'app/library.html'), 'utf8');
  assert.match(html, /id="moreList"[\s\S]*class="logo small"[\s\S]*class="credit"/); assert.match(js, /#moreList \.credit/); assert.match(js, /\$\{fuss\(\)\}/);
});
test('Handyansicht: „Stelle öffnen“ mit Werk als Umschalter, Gruppe als Reiter und aufklappbarer Buchwahl', () => {
  const js = fs.readFileSync(path.join(ROOT, 'scripts/web-safran/handy.js'), 'utf8'), css = fs.readFileSync(path.join(ROOT, 'scripts/web-safran/handy.css'), 'utf8');
  for (const id of ['hWerk', 'hGruppe', 'hKopf', 'hKapT', 'hArt', 'hBuecher']) assert.ok(js.includes(`id="${id}"`), id);
  assert.match(js, /data-a="klapp"/); assert.match(js, /aria-expanded/); assert.match(css, /input:placeholder-shown \+ button \{ display: none; \}/);
});
test('Handyansicht: Trefferleiste („4× auf dieser Seite“) verschwindet, solange ein Blatt der Seitenleiste offen ist', () => {
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts/web-safran/handy.css'), 'utf8'), /:has\(aside\.docked:not\(\[hidden\]\)\) :is\(#lemMarkStatus[^{]*\{ display: none !important; \}/);
});
test('Handyansicht: eigene Schicht, Beschriftungen in drei Sprachen, bedient nur vorhandene Knöpfe', () => {
  const S = f => fs.readFileSync(path.join(ROOT, 'scripts/web-safran', f), 'utf8'), js = S('handy.js'), css = S('handy.css').replace(/\/\*[\s\S]*?\*\//g, ''), html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  assert.match(html, /<script src="j\/handy-\w+\.js">/); assert.ok(fs.readFileSync(path.join(OUT, 'web.css'), 'utf8').includes('#hNav'));
  assert.match(fs.readFileSync(path.join(OUT, 'web.css'), 'utf8'), /\.web \.version-row \[data-remove-edition\][^}]*display: none/); // im Browser wird keine Fassung entfernt
  const T = vm.runInNewContext('(' + /const TXT = (\{[\s\S]*?\n\});/.exec(js)[1] + ')'); for (const [k, v] of Object.entries(T)) assert.ok(v.length === 3 && v.every(x => x.trim()), k); for (const [, k] of js.matchAll(/(?<!I18N\.)\bt\('(\w+)'\)/g)) assert.ok(T[k], k);
  for (const id of ['prevSec', 'nextSec', 'rSection', 'rTitle', 'jump', 'navBack', 'verSummary', 'verBox', 'dispBtn', 'dispClose', 'fsPlus', 'fsMinus', 'olBtn', 'rResearchBtn', 'expBtn', 'addOwn', 'goGet', 'togglePanel', 'uiLang', 'uiTheme', 'cmtLang', 'cmtTitle', 'sCorpora']) { assert.ok(js.includes('#' + id), id); assert.ok(html.includes(`id="${id}"`), id + ' fehlt in library.html'); }
  assert.ok(js.includes('nav [data-tab=karte]') && html.includes('data-tab="karte"'), 'Karte & Zeit unter „Mehr“');
  for (const r of css.split('}')) { const sel = r.split('{')[0].trim(); if (sel && !sel.startsWith('@')) assert.match(sel, /\.handy|^#hTop, #hNav|hTop:is|#hMeldung/, sel); } // die Rechneransicht bleibt unberührt
});

test('Abbildungen liegen einzeln, Vorschau und Tabs kennen die Bereiche der App', () => {
  const pics = fs.readdirSync(path.join(OUT, 'b')); assert.ok(pics.length > 500 && pics.every(f => /^[0-9a-f]{16}-\d+x\d+\.(jpg|png)$/.test(f)));
  const reader = fs.readdirSync(path.join(OUT, 'j')).find(f => /^reader-/.test(f)), w = { window: {} }; w.self = w.window; w.module = undefined; vm.runInNewContext(fs.readFileSync(path.join(OUT, 'j', reader), 'utf8'), w); const R = w.window.R || w.window.Reader || Object.values(w.window).find(x => x && x.cleanHtml);
  assert.match(R.cleanHtml(`<img src="b/${pics[0]}">`), /loading="lazy"/); assert.equal(R.cleanHtml('<img src="https://example.org/x.jpg">'), ''); assert.equal(R.cleanHtml('<img src="b/../x.jpg" onerror="1">'), '');
  const js = fs.readFileSync(path.join(ROOT, 'scripts/web-safran/handy.js'), 'utf8'), html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8'); for (const [, id] of /const PV = '([^']+)'/.exec(js)[1].matchAll(/#(\w+)/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('Rabbinische Texte: ganzer Bavli mit Originaltext und Goldschmidt, Jeruschalmi, Midraschim; Wortzuordnung passt zum Text', () => {
  const E = Object.values(JSON.parse(TAB.lib['library.json']).entries), have = (t, k, re = /./) => E.some(e => e.title === t && e.kind === k && re.test(e.versionTitle)), V = require('../bavli-il-view.js');
  for (const t of Object.keys(V.tractates || {})) { assert.ok(have(t, 'he', /Vocalized/), t); assert.ok(have(t, 'de', /Goldschmidt/), t); }
  assert.equal(new Set(E.filter(e => /^Jerusalem Talmud /.test(e.title) && e.kind === 'he').map(e => e.title)).size, 39); for (const t of ['Sifra', 'Sifrei Bamidbar', 'Sifrei Devarim', 'Midrash Tanchuma', 'Bereshit Rabbah', 'Mekhilta DeRabbi Yishmael']) assert.ok(have(t, 'he'), t);
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/web-quellen/rabbinisch/index.json'), 'utf8')); for (const x of idx) assert.match(x.license, /^(Public Domain|PD|CC0|CC-BY(-SA|-NC)?)$/, x.title);
});

test('Weitere Texte: hebräische Fassung neben dem Deutschen, Mischna-Kommentare, Tosafot, Schulchan Aruch; nur freie Lizenzen', () => {
  const E = Object.values(JSON.parse(TAB.lib['library.json']).entries), he = new Set(E.filter(e => e.kind === 'he').map(e => e.title)), de = new Set(E.filter(e => e.kind === 'de').map(e => e.title));
  for (const t of de) if (/^(Mishneh Torah, |Kitzur Shulchan Arukh$|Guide for the Perplexed$|Sefer Kuzari$)/.test(t)) assert.ok(he.has(t), t);
  for (const t of ['Tosafot on Shabbat', 'Bartenura on Mishnah Berakhot', 'Rambam on Mishnah Berakhot', 'Tosafot Yom Tov on Pirkei Avot', 'Shulchan Arukh, Choshen Mishpat', 'Tur', 'Sefer HaChinukh', 'Mishneh Torah, Vows']) assert.ok(he.has(t), t);
  const deu = (t, v) => E.some(e => e.title === t && e.kind === 'de' && e.versionTitle.includes(v)); assert.ok(deu('Genesis', 'Wohlgemuth') && deu('Amos', 'Bernfeld') && deu('Mishnah Chullin', 'Goldschmidt') && deu('German Commentary on Mishnah Peah', 'Berlin 1887'));
  assert.ok(!E.some(e => e.title === 'Kuzari')); assert.ok(TAB.lib['links/by_book/Sefer Kuzari.tsv'] && TAB.lib['links/by_book/Tosafot on Shabbat.tsv']);
  for (const x of JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/web-quellen/weitere/index.json'), 'utf8'))) assert.match(x.license, /^(Public Domain|PD|CC0|CC-BY(-SA|-NC)?)$/, x.title);
});

test('Startadresse öffnet Safran, die Vorstellungsseite liegt unter /ueber/ und findet ihre Bilder', () => {
  const site = path.join(ROOT, 'site'), red = path.join(site, '_redirects'); if (!fs.existsSync(red)) return; // nur beim Bau für Cloudflare
  assert.match(fs.readFileSync(red, 'utf8'), /^\/ \/safran\/ 302$/m);
  for (const d of ['ueber', 'ueber/en']) { const h = fs.readFileSync(path.join(site, d, 'index.html'), 'utf8'); for (const [, f] of h.matchAll(/(?:href|src)="(?!https?:|#|mailto:)([^"]+)"/g)) assert.ok(fs.existsSync(path.join(site, d, f)), d + ' ' + f); }
});

test('Schneller Start: kein CSP-<meta> (hielte das Vorausladen der Skripte an), dafür im Kopf von Cloudflare; Goldschmidt ist schon berichtigt', () => {
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8'), head = fs.readFileSync(path.join(ROOT, 'site/_headers'), 'utf8');
  assert.ok(!/http-equiv="Content-Security-Policy"/.test(html)); assert.match(head, /\n\/safran\/\n  Content-Security-Policy: default-src 'self';.*object-src 'none'/); assert.ok(!/\/safran\/(\*|j\/\*)\n  Content-Security/.test(head));
  const GK = require('../goldschmidt-korrektur.js'), E = Object.values(JSON.parse(TAB.lib['library.json']).entries).filter(GK.applies); assert.ok(E.length > 30 && E.every(e => e.corrected === require('../goldschmidt-korrekturen.json').stand));
});

test('Wortverzeichnis der Suche: gleiche Treffer wie ohne, lädt aber nur einen Bruchteil', async () => {
  const SC = require('../searchcore.js'), SI = require(path.join(ROOT, 'scripts/web-safran/suchindex.js')), R = require('../reader.js'), S = require('../search.js'), zlib = require('node:zlib');
  assert.match(TAB.suche, /^[0-9a-f]{16}$/); const all = Object.values(JSON.parse(TAB.lib['library.json']).entries).filter(e => /^(Mishnah |Ruth$|Jonah$|Bartenura on Mishnah (Peah|Berakhot)$|Tosefta (Peah|Demai))/.test(e.title)).slice(0, 90), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'safran-suche-'));
  for (const e of all) { const s = TAB.lib[e.rel] || TAB.f['bundled/' + e.rel], p = path.join(dir, e.rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, zlib.gunzipSync(fs.readFileSync(path.join(OUT, 's', s[0] + '.gz')))); }
  let n = 0; const index = SI.quelle({ kopf: TAB.suche, S, holen: async id => { n++; return zlib.gunzipSync(fs.readFileSync(path.join(OUT, 's', id + '.gz'))); } }), key = r => JSON.stringify([r.rel, r.path, r.where, r.loc, r.words, r.parts || r.snippet]);
  try {
    for (const [query, more] of [['Hillel', { prefix: true }], ['רש"י', { prefix: true }], ['הלל', { prefix: true, lemma: true }], ['"Rabbi Akiba"', {}], ['Schab*', {}], ['außer', { prefix: true }], ['Weinbreg', { fuzzy: true }], ['erg', { partial: true }], ['nirgendsda', {}]]) {
      const go = async s => { SC.useSource(s); return SC.searchFiles({ dir, entries: all, params: { parse: true, distance: -1, limit: 1000, perFile: 25, countAll: true, wlc: true, query, ...more } }); }, a = await go(null), b = await go(index);
      assert.deepEqual(b.results.map(key), a.results.map(key), query); const sum = r => r.dist.reduce((x, y) => x + y.o, 0); assert.equal(sum(b), sum(a), query);
    }
  } finally { SC.useSource(null); fs.rmSync(dir, { recursive: true, force: true }); }
  assert.ok(n > 0);
});

test('Rundgang: im Bau enthalten, jede Station in drei Sprachen, Einstieg im Menü und unter „Mehr“', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/web-safran/tour.js'), 'utf8'), html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8'), handy = fs.readFileSync(path.join(OUT, /j\/handy-\w+\.js/.exec(html)[0]), 'utf8');
  assert.ok(handy.includes('window.__tour = ')); assert.match(fs.readFileSync(path.join(OUT, 'web.css'), 'utf8'), /#tourKarte/); assert.match(handy, /row\('tour'/); assert.match(fs.readFileSync(path.join(OUT, /j\/page-\w+\.js/.exec(html)[0]), 'utf8'), /tourStart/);
  const at = src.indexOf('const STEPS = ['), steps = vm.runInNewContext('(' + src.slice(at + 14, src.indexOf('\n];', at) + 2) + ')', { $: () => null, word: () => null, verse: () => null, num: () => null, vis: () => null, phone: () => true, until: () => null, wait: () => null });
  for (const k of ['de', 'en', 'he']) assert.ok(html.includes(`value="${k}"`) && src.includes(`['${k}', '`)); assert.match(src, /class="ut" lang=/); // Sprachwahl im Angebot, Namen unübersetzt
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts/web-safran/start.js'), 'utf8'), /'sprachwechsel', 'session', 'interlinPick'/);
  assert.equal(steps.length, 9); assert.match(src, /#\(rundgang\|tour\)/); for (const s of steps) for (const a of [s.t, s.p]) { assert.equal(a.length, 3); for (const x of a) for (const f of [true, false]) assert.ok((typeof x === 'function' ? x(f) : x).length > 5); assert.match(typeof a[2] === 'function' ? a[2](true) : a[2], /[א-ת]/); }
});

test('Aufnahme: ohne Speicher keine ▶, mit Speicher Kapitel samt Versmarken; Teilabruf und fremde Namen', async () => {
  assert.deepEqual((await call('audio:index')).chapters, []);
  const M = JSON.parse(data(TAB.f['audio-marken.json'])); assert.equal(Object.keys(M).length, 929); assert.equal(M['Genesis_01.mp3'].length, 31); assert.ok(!Object.keys(TAB.f).some(k => /^audio-markers\//.test(k)));
  const { onRequest } = await import(require('node:url').pathToFileURL(path.join(ROOT, 'functions/safran/audio/[name].js'))), body = Buffer.from('0123456789');
  const AUDIO = { list: async () => ({ objects: [{ key: 'Genesis_01.mp3' }, { key: 'geheim.txt' }], truncated: false }), head: async () => ({ size: 10, httpEtag: '"e"' }), get: async (k, o) => { if (k !== 'Genesis_01.mp3') return null; const m = o.range && /bytes=(\d+)-(\d*)/.exec(o.range.get('Range')), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] + 1 : 10; return { size: 10, httpEtag: '"e"', range: { offset: a, length: b - a }, body: body.subarray(a, b) }; } };
  const NAME = eval(/const NAME = (.+);/.exec(fs.readFileSync(path.join(ROOT, 'functions/safran/audio/[name].js'), 'utf8'))[1]); assert.deepEqual(Object.keys(M).filter(k => !NAME.test(k)), []);
  const go = (name, h, env = { AUDIO }, method = 'GET') => onRequest({ request: new Request('https://x/safran/audio/' + name, { headers: h, method }), env, params: { name } });
  assert.deepEqual(await (await go('index.json')).json(), ['Genesis_01.mp3']); assert.equal((await go('index.json', {}, {})).status, 404); assert.equal((await go('geheim.txt')).status, 404); assert.equal((await go('Genesis_01.mp3', {}, { AUDIO }, 'POST')).status, 405);
  const r = await go('Genesis_01.mp3', { Range: 'bytes=2-4' }); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), 'bytes 2-4/10'); assert.equal(await r.text(), '234'); assert.equal((await go('Genesis_01.mp3')).status, 200);
});

test('Ladebildschirm: Pause im Hintergrund ist kein Fehler, die Meldung verschwindet, wenn der Rest doch noch kommt', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/web-safran/start.js'), 'utf8').replace('__GR__', '{"a.js":10}');
  let now = 0, next = null, ready = false, gone = false; const el = () => ({ style: {}, textContent: '', innerHTML: '', firstElementChild: { style: {} }, setAttribute() {}, append() {} }), parts = {};
  const box = { querySelector: q => parts[q] ||= el(), classList: { add: c => { gone = c === 'weg'; } }, remove() {} }, ses = { neuGeholt: '3' };
  const store = o => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } });
  const g = { performance: { now: () => now }, localStorage: store({ uiLang: 'de', session: '1' }), sessionStorage: store(ses), navigator: { language: 'de' }, location: { hash: '', href: 'http://x/' }, addEventListener() {}, setTimeout: f => { next = f; }, clearTimeout() {}, URL,
    document: { addEventListener() {}, getElementById: () => box, querySelector: () => ready ? {} : null, createElement: el } }; g.window = g;
  require('node:vm').runInNewContext(src, g); const step = ms => { now += ms; const f = next; next = null; f && f(); }, text = () => parts['.wlText'].textContent;
  step(100); step(120000); step(100); assert.match(text(), /^Safran wird geladen/);
  for (let i = 0; i < 500; i++) step(100); assert.match(text(), /fehlgeschlagen/);
  ready = true; step(100); assert.equal(gone, true); assert.equal(ses.neuGeholt, undefined);
});
