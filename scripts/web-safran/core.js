// Safran im Browser: Der Hauptprozess der App (main.js samt Modulen) läuft unverändert in einem Web Worker.
// Ersetzt werden nur Electron, Dateisystem und einige Node-Bausteine: /app/… sind die mitgelieferten Dateien (vom Server,
// nur bei Bedarf), /data/… liegt in der Datenbank des Browsers (Notizen, eigene Texte, Einstellungen).
// scripts/build-web-safran.cjs setzt davor vendor.js und die Tabelle MODULES (Quelltext der kleinen Module).
/* global VENDOR, MODULES */
(() => {
'use strict';
const { Buffer, path } = VENDOR, G = self;
G.Buffer = Buffer; G.global = G; G.window = undefined;
const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
G.process = { platform: mac ? 'darwin' : 'linux', env: {}, argv: [], cwd: () => '/', versions: { node: '22' }, nextTick: (f, ...a) => queueMicrotask(() => f(...a)), on() {}, memoryUsage: () => ({ rss: 0, heapUsed: 0 }), hrtime: Object.assign(() => [0, 0], { bigint: () => BigInt(Math.round(performance.now() * 1e6)) }) };
G.setImmediate = G.setImmediate || ((f, ...a) => setTimeout(f, 0, ...a));

// ---------- Dateien ----------
let BASE = '', TAB = null; // TAB: { f: { Pfad: [Kennung, Größe, Art] }, … }; Art 1 = gepackt, 2 = Datei ist selbst schon ein Archiv
const fail = (code, p) => Object.assign(new Error(`${code}: ${p}`), { code }), norm = p => path.normalize(String(p)).normalize('NFC');
const LIB = '/data/library/', dirs = new Map(), mem = new Map(), gone = new Set(), uploads = new Map();
const url = id => `${BASE}s/${id}.gz`;
// mitgelieferte Datei zu einem Pfad: /app/… direkt, die Texte der Bibliothek ohne Kopie aus bundled/
const shipped = p => { if (p.startsWith('/app/')) return TAB.f[p.slice(5)]; if (!p.startsWith(LIB) || gone.has(p)) return undefined; const r = p.slice(LIB.length); return TAB.lib[r] || (r.startsWith('own/') ? TAB.f['bundled/' + r] : undefined); };
const text = (buf, o) => { const enc = typeof o === 'string' ? o : o && o.encoding; return enc ? (/^utf-?8$/i.test(enc) ? new TextDecoder().decode(buf) : Buffer.from(buf).toString(enc)) : Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength); };
const packs = new Map(); // mehrere kleine Dateien in einer (Themen)
const inflight = new Map(); // zwei gleichzeitige Anfragen nach derselben Datei: nur einmal holen
function load(s) { if (typeof s[3] === 'string') return fetchData(s); if (!inflight.has(s[0])) { const r = fetchData(s); inflight.set(s[0], r); r.catch(() => {}).finally(() => inflight.delete(s[0])); } return inflight.get(s[0]); }
// Während Cloudflare eine neue Fassung verteilt, kann eine Datei kurz fehlen; der Browser merkte sich dieses „fehlt“ sonst wie die Datei selbst ein Jahr lang
async function fetchData([id, , kind, key]) {
  if (typeof key === 'string') { if (!packs.has(id)) { if (packs.size > 40) packs.delete(packs.keys().next().value); packs.set(id, load([id, 0, 1]).then(b => JSON.parse(new TextDecoder().decode(b)))); } return new TextEncoder().encode(JSON.stringify((await packs.get(id))[key])); }
  for (let i = 0; ; i++) {
    try { const r = await fetch(url(id), i ? { cache: 'reload' } : {}); if (!r.ok) throw new Error('HTTP ' + r.status); return new Uint8Array(await (kind === 2 ? r : new Response(r.body.pipeThrough(new DecompressionStream('gzip')))).arrayBuffer()); }
    catch (e) { if (i > 2) throw fail('EIO', id + ' ' + e.message); await new Promise(f => setTimeout(f, [400, 1500, 4000][i])); }
  }
}
const syncCache = new Map();
function loadSync([id, , kind]) {
  if (syncCache.has(id)) return syncCache.get(id);
  const get = fresh => { const x = new XMLHttpRequest(); x.open('GET', url(id), false); x.responseType = 'arraybuffer'; if (fresh) x.setRequestHeader('Cache-Control', 'no-cache'); x.send(); return x; }; let x = get(); if (x.status !== 200) x = get(true); if (x.status !== 200) throw fail('EIO', id);
  let b = new Uint8Array(x.response); if (kind !== 2) b = VENDOR.gunzipSync(b); if (b.length < 3e6) syncCache.set(id, b); return b;
}
// Datenbank des Browsers; ohne Datenbank (z. B. privates Fenster) bleibt alles bis zum Schließen im Speicher
let db = null;
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const openDb = () => new Promise(ok => { try { const r = indexedDB.open('safran', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const st = m => db.transaction('f', m).objectStore('f');
const user = { // Eintrag: { d: Bytes, t: Zeit }
  async get(p) { if (uploads.has(p)) { const f = uploads.get(p); return { d: new Uint8Array(await f.arrayBuffer()), t: f.lastModified || 0 }; } return db ? (await req(st('readonly').get(p))) || undefined : mem.get(p); },
  async put(p, x) { if (x.d.length < 65536 || !db) mem.set(p, x); else mem.delete(p); if (db) await req(st('readwrite').put(x, p)); },
  async del(p) { mem.delete(p); if (db) await req(st('readwrite').delete(p)); },
  async keys(pre) { return db ? req(st('readonly').getAllKeys(IDBKeyRange.bound(pre, pre + '\uffff'))) : [...mem.keys()].filter(k => k.startsWith(pre)); },
};
const saveGone = () => user.put('/data/.entfernt', { d: Buffer.from(JSON.stringify([...gone])), t: Date.now() });
const stat = (size, t, dir) => ({ size, mtimeMs: t, ctimeMs: t, mtime: new Date(t), isDirectory: () => !!dir, isFile: () => !dir });
const isDir = p => p === '/' || dirs.has(p.replace(/\/$/, '')) || /^\/(app|data|tmp|download|upload)(\/library(\/own)?)?\/?$/.test(p);
const bytes = d => typeof d === 'string' ? new TextEncoder().encode(d) : d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice();
// Suche: liest die Texte der Reihe nach; hier werden die nächsten zwölf schon mitgeladen, sonst wartet jede Datei einzeln auf das Netz
const ahead = { list: [], pos: new Map(), got: new Map(), seen: new Set() }; // seen: schon einmal angefordert
const readAhead = (p, s) => {
  const i = ahead.pos.get(p); if (i == null) return load(s);
  for (let k = i; k <= i + 12 && k < ahead.list.length; k++) { const q = ahead.list[k], x = shipped(q); if (!x || x.inline || ahead.seen.has(q)) continue; ahead.seen.add(q); const r = load(x); r.catch(() => {}); ahead.got.set(q, r); }
  const r = ahead.got.get(p) || load(s); ahead.got.delete(p); return r;
};
const fsp = {
  async readFile(p, o) { p = norm(p); const u = p.startsWith('/app/') ? null : await user.get(p); if (u) return text(u.d, o); const s = shipped(p); if (!s) throw fail('ENOENT', p); return text(s.inline ? bytes(s.inline) : await readAhead(p, s), o); },
  async stat(p) { p = norm(p); const u = p.startsWith('/app/') ? null : await user.get(p); if (u) return stat(u.d.length, u.t); const s = shipped(p); if (s) return stat(s.inline ? s.inline.length : s[1], 0); if (isDir(p) || (await user.keys(p.replace(/\/?$/, '/'))).length) return stat(0, 0, true); throw fail('ENOENT', p); },
  async access(p) { await fsp.stat(p); },
  async writeFile(p, d, o) {
    p = norm(p); if (p.startsWith('/app/')) throw fail('EROFS', p); const b = bytes(d);
    if (p.startsWith('/download/')) { if (!d.printed) ask('download', { name: path.basename(p), data: b }); return; }
    if (o && o.flag === 'wx' && await user.get(p)) throw fail('EEXIST', p);
    if (gone.delete(p)) await saveGone(); await user.put(p, { d: b, t: Date.now() });
  },
  async appendFile(p, d) { p = norm(p); const u = await user.get(p), b = bytes(d), a = u ? u.d : new Uint8Array(0), n = new Uint8Array(a.length + b.length); n.set(a); n.set(b, a.length); await user.put(p, { d: n, t: Date.now() }); },
  async truncate(p, n = 0) { p = norm(p); const u = await user.get(p); if (u) await user.put(p, { d: u.d.slice(0, n), t: Date.now() }); },
  async unlink(p) { p = norm(p); const u = await user.get(p), s = shipped(p); if (!u && !s) throw fail('ENOENT', p); if (u) await user.del(p); if (s) { gone.add(p); await saveGone(); } },
  async rm(p, o) { p = norm(p); if (o && o.recursive) for (const k of await user.keys(p.replace(/\/?$/, '/'))) await user.del(k); try { await fsp.unlink(p); } catch (e) { if (!o || !o.force) throw e; } },
  async rename(a, b) { a = norm(a); b = norm(b); const u = await user.get(a); if (!u) throw fail('ENOENT', a); await user.put(b, u); if (gone.delete(b)) await saveGone(); await user.del(a); },
  async copyFile(a, b) { await fsp.writeFile(b, await fsp.readFile(a)); },
  async mkdir() {}, async utimes() {},
  async readdir(p, o) {
    p = norm(p).replace(/\/?$/, '/'); const out = new Map(), add = (r, d) => { const i = r.indexOf('/'); const n = i < 0 ? r : r.slice(0, i); if (n) out.set(n, i >= 0 || d); };
    const lib = p.startsWith(LIB) ? p.slice(LIB.length) : null;
    if (p.startsWith('/app/')) { const r = p.slice(5); for (const k in TAB.f) if (k.startsWith(r)) add(k.slice(r.length)); }
    if (lib != null) for (const k in TAB.lib) if (k.startsWith(lib) && !gone.has(LIB + k)) add(k.slice(lib.length));
    if (!p.startsWith('/app/')) for (const k of await user.keys(p)) add(k.slice(p.length));
    if (!out.size && !isDir(p)) throw fail('ENOENT', p); const n = [...out.keys()].sort(); return o && o.withFileTypes ? n.map(name => ({ name, isDirectory: () => out.get(name), isFile: () => !out.get(name) })) : n;
  },
};
const fs = {
  promises: fsp, constants: {},
  readFileSync(p, o) { p = norm(p); const u = mem.get(p); if (u) return text(u.d, o); const s = shipped(p); if (!s) throw fail('ENOENT', p); return text(s.inline ? bytes(s.inline) : loadSync(s), o); },
  writeFileSync(p, d) { p = norm(p); const x = { d: bytes(d), t: Date.now() }; mem.set(p, x); user.put(p, x).catch(() => {}); },
  existsSync(p) { p = norm(p); return mem.has(p) || !!shipped(p) || isDir(p); },
  statSync(p) { p = norm(p); const u = mem.get(p), s = shipped(p); if (u) return stat(u.d.length, u.t); if (s) return stat(s[1], 0); if (isDir(p)) return stat(0, 0, true); throw fail('ENOENT', p); },
  accessSync(p) { fs.statSync(p); }, mkdirSync() {}, unlinkSync(p) { user.del(norm(p)); },
  readdirSync(p) { p = norm(p).replace(/\/?$/, '/').slice(5); return [...new Set(Object.keys(TAB.f).filter(k => k.startsWith(p)).map(k => k.slice(p.length).split('/')[0]))]; },
};

// ---------- Node-Bausteine ----------
class Emitter { constructor() { this._l = {}; } on(e, f) { (this._l[e] ||= []).push(f); return this; } once(e, f) { const g = (...a) => { this.off(e, g); f(...a); }; return this.on(e, g); } off(e, f) { this._l[e] = (this._l[e] || []).filter(x => x !== f); return this; } removeListener(e, f) { return this.off(e, f); } emit(e, ...a) { for (const f of this._l[e] || []) f(...a); return !!(this._l[e] || []).length; } }
const crypto = {
  randomUUID: () => self.crypto.randomUUID ? self.crypto.randomUUID() : 'x'.repeat(32).replace(/x/g, () => (Math.random() * 16 | 0).toString(16)), randomBytes: n => Buffer.from(self.crypto.getRandomValues(new Uint8Array(n))),
  createHash(name) { const h = (name === 'sha256' ? VENDOR.sha256 : VENDOR.sha1).create(), o = { update(d, enc) { h.update(typeof d === 'string' ? (enc && enc !== 'utf8' ? Buffer.from(d, enc) : new TextEncoder().encode(d)) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); return o; }, digest(e) { const b = Buffer.from(h.digest()); return e ? b.toString(e) : b; } }; return o; },
};
const B = u => Buffer.from(u.buffer, u.byteOffset, u.byteLength), cb = f => (b, o, c) => { if (typeof o === 'function') c = o; let r; try { r = B(f(b)); } catch (e) { return c(e); } c(null, r); };
const zlib = { gunzipSync: b => B(VENDOR.gunzipSync(b)), gzipSync: b => B(VENDOR.gzipSync(b)), deflateRawSync: b => B(VENDOR.deflateRawSync(b)), inflateRawSync: b => B(VENDOR.inflateRawSync(b)), gunzip: cb(b => VENDOR.gunzipSync(b)), gzip: cb(b => VENDOR.gzipSync(b)) };
let wt = { isMainThread: true, workerData: null, parentPort: null };
class Worker extends Emitter {
  constructor(file, { workerData } = {}) {
    super(); if (/cacheWorker/.test(file)) throw new Error('im Browser ohne Vorratsspeicher'); // würde alle Texte laden
    const w = this.w = new self.Worker(self.location.href); w.onmessage = e => this.emit(e.data.x ? 'exit' : 'message', e.data.x ? 0 : e.data.m); w.onerror = e => this.emit('error', new Error(e.message));
    w.postMessage({ start: path.basename(file), workerData, base: BASE });
  }
  postMessage(m) { this.w.postMessage({ m }); } terminate() { this.w.terminate(); return Promise.resolve(0); } unref() {}
}

// ---------- Electron ----------
const ports = new Map(); let mainPort = null, askSeq = 0; const asked = new Map(); // ein Anschluss je Fenster (auch für das zweite Lesefenster)
function ask(kind, data) { return new Promise(ok => { const id = ++askSeq; asked.set(id, ok); (mainPort || { postMessage() {} }).postMessage({ ask: kind, id, data }); }); }
const sendAll = (ch, ...a) => { for (const p of ports.values()) p.postMessage({ ch, a }); };
class WebContents extends Emitter {
  constructor() { super(); this.id = 1; this.session = session.defaultSession; this.mainFrame = { get framesInSubtree() { return [...ports.values()].map(p => p.frame); } }; }
  send(ch, ...a) { sendAll(ch, ...a); } isDestroyed() { return false; } setWindowOpenHandler() {} setZoomFactor() {} getUserAgent() { return navigator.userAgent; } setUserAgent() {}
  async executeJavaScript() { return null; } async printToPDF() { const h = this.html; await ask('print', { html: h }); const b = Buffer.from('gedruckt'); b.printed = true; return b; }
}
const wins = [];
class BrowserWindow extends Emitter {
  constructor(o = {}) { super(); this.webContents = new WebContents(); this.shown = o.show !== false; wins.push(this); }
  async loadFile(f) { if (norm(f).startsWith('/tmp/')) this.webContents.html = await fsp.readFile(f, 'utf8'); } async loadURL() {}
  show() {} hide() {} focus() {} maximize() {} restore() {} close() {} setFullScreen() {} isDestroyed() { return !!this.dead; } destroy() { this.dead = true; wins.splice(wins.indexOf(this), 1); } isVisible() { return true; } isMinimized() { return false; } isMaximized() { return false; } isFullScreen() { return false; } getBounds() { return { x: 0, y: 0, width: 1250, height: 860 }; } setMenuBarVisibility() {} setTitle() {} setBackgroundColor() {}
  static getAllWindows() { return wins.slice(); } static getFocusedWindow() { return wins[0] || null; } static fromWebContents() { return wins[0] || null; }
}
const session = { defaultSession: { setUserAgent() {}, getUserAgent: () => navigator.userAgent, webRequest: { onBeforeSendHeaders() {}, onHeadersReceived() {} } } };
const handlers = new Map(), listeners = new Map();
const app = Object.assign(new Emitter(), { getPath: n => n === 'temp' ? '/tmp' : '/data', setPath() {}, setName() {}, getName: () => 'Safran', getVersion: () => TAB.version, getAppPath: () => '/app', getLocale: () => navigator.language || 'de', isReady: () => true, whenReady: () => Promise.resolve(), requestSingleInstanceLock: () => true, quit() {}, exit() {}, relaunch() {}, isPackaged: true, commandLine: { appendSwitch() {} }, setAppUserModelId() {}, setAboutPanelOptions() {} });
const electron = {
  app, BrowserWindow, session, net: { fetch: (u, o = {}) => { const { 'User-Agent': _ua, ...headers } = o.headers || {}; return fetch(u, { ...o, headers }); } },
  ipcMain: { handle: (c, f) => handlers.set(c, f), on: (c, f) => listeners.set(c, f), removeHandler: c => handlers.delete(c) },
  Menu: { setApplicationMenu() {}, buildFromTemplate: () => ({}) }, nativeTheme: { shouldUseDarkColors: false, on() {} }, screen: { getAllDisplays: () => [] },
  shell: { openExternal: u => ask('external', String(u)), openPath: async () => '', showItemInFolder() {} },
  dialog: { showMessageBox: (w, o) => ask('message', o || w), showErrorBox: (t, m) => ask('message', { title: t, message: m, buttons: ['OK'] }),
    async showOpenDialog(w, o) { o = o || w; if ((o.properties || []).includes('openDirectory')) { await ask('message', { message: 'folder', buttons: ['OK'] }); return { canceled: true, filePaths: [] }; } const f = await ask('open', o) || []; return { canceled: !f.length, filePaths: f.map(put) }; },
    async showSaveDialog(w, o) { o = o || w; const n = path.basename(o.defaultPath || 'Safran.txt'); return { canceled: false, filePath: '/download/' + n }; } },
};
let upSeq = 0; function put(f) { const p = norm(`/upload/${f.id || 'd' + ++upSeq}/${f.file.name}`); uploads.set(p, f.file); return p; }

// ---------- Module ----------
const node = { fs, 'fs/promises': fsp, path, zlib, crypto, electron, util: { promisify: f => (...a) => new Promise((ok, no) => f(...a, (e, r) => e ? no(e) : ok(r))), inspect: String, TextDecoder, TextEncoder }, events: Object.assign(Emitter, { EventEmitter: Emitter }), buffer: { Buffer }, os: { homedir: () => '/data', tmpdir: () => '/tmp', platform: () => process.platform, cpus: () => [1, 2] }, url: { URL, pathToFileURL: p => new URL('file://' + p), fileURLToPath: u => new URL(u).pathname }, child_process: {}, stream: {}, 'stream/promises': {}, perf_hooks: { performance }, assert: Object.assign((x, m) => { if (!x) throw new Error(m || 'assert'); }, {}) };
const loaded = new Map();
function resolve(from, id) { const p = norm(path.join(path.dirname(from), id)); for (const x of [p, p + '.js', p + '.json', p + '/index.js']) if (MODULES[x.slice(5)] || TAB.f[x.slice(5)]) return x; throw Object.assign(new Error('Modul fehlt: ' + id), { code: 'MODULE_NOT_FOUND' }); }
const requireFrom = from => Object.assign(id => {
  id = id.replace(/^node:/, ''); if (id === 'worker_threads') return { ...wt, Worker }; if (node[id]) return node[id];
  if (!/^[./]/.test(id)) throw Object.assign(new Error(id === 'mammoth' ? 'Word-Dateien liest nur Safran für den Computer. Bitte als TXT oder CSV speichern.' : 'Modul fehlt: ' + id), { code: 'MODULE_NOT_FOUND' });
  const f = resolve(from, id); if (loaded.has(f)) return loaded.get(f).exports; const m = { exports: {} }; loaded.set(f, m);
  if (f.endsWith('.json')) { m.exports = JSON.parse(new TextDecoder().decode(loadSync(TAB.f[f.slice(5)]))); return m.exports; }
  const fn = MODULES[f.slice(5)] || new Function('module', 'exports', 'require', '__dirname', '__filename', new TextDecoder().decode(loadSync(TAB.f[f.slice(5)])) + '\n//# sourceURL=' + f);
  try { fn.call(m.exports, m, m.exports, requireFrom(f), path.dirname(f), f); } catch (e) { loaded.delete(f); throw e; }
  if (f === '/app/searchcore.js' && TAB.suche) m.exports.useSource(VENDOR.suchindex.quelle({ kopf: TAB.suche, holen: id => load([id, 0, 1]), fremd: rel => mem.has(LIB + rel) || gone.has(LIB + rel) || !shipped(LIB + rel), S: requireFrom(f)('./search') }));
  if (f === '/app/outline-store.js' && TAB.gliederung) { // Suche in den Gliederungen: wenige Bündel statt rund 200 Dateien nacheinander
    const G = TAB.gliederung, got = [], pack = i => (got[i] ||= load(G.packs[i]).then(b => new Map(new TextDecoder().decode(b).split('\n').map(z => { const t = z.indexOf('\t'); return [z.slice(0, t), z.slice(t + 1)]; }))).catch(e => { delete got[i]; throw e; }));
    m.exports.useSource({ dir: '/app/outlines', later: new Set(Object.keys(G.namen).filter(n => G.namen[n])), async read(n) { const i = G.namen[n]; if (i == null) return undefined; if (i) for (let k = 1; k < G.packs.length; k++) pack(k).catch(() => {}); return (await pack(i)).get(n); } });
  }
  if (f === '/app/dsl.js') webDicts(m.exports.Dictionaries, m.exports.norm);
  return m.exports;
}, { resolve: id => resolve(from, id) });

// ---------- Wörterbücher: Stichwörter ganz, Artikel nur stückweise laden ----------
function webDicts(D, norm) {
  const P = D.prototype, load0 = P.load, build0 = P.buildCites, json = async s => JSON.parse(new TextDecoder().decode(await load(s)));
  P.load = async function (id) {
    if (this.cache.has(id)) return this.cache.get(id); const w = TAB.dict[id]; if (!w || await user.get(this.file(id))) return load0.call(this, id);
    const j = await json(w.h); if (this.cache.has(id)) return this.cache.get(id); const parts = w.a.map(() => null), n = w.n;
    const at = k => { let i = 0; while (i + 1 < w.a.length && w.a[i + 1][3] <= k) i++; const s = w.a[i]; return (parts[i] ||= JSON.parse(new TextDecoder().decode(loadSync(s))))[k - s[3]]; };
    // alle Artikel eines Wörterbuchs gleichzeitig holen (Volltextsuche)
    j.all = async () => { const todo = w.a.map((x, i) => i).filter(i => !parts[i]); await Promise.all(Array.from({ length: 10 }, async () => { for (let i; (i = todo.shift()) != null;) parts[i] ||= await json(w.a[i]); })); };
    j.html = new Proxy(new Array(n), { get: (t, k) => typeof k === 'string' && /^\d+$/.test(k) ? (+k < n ? at(+k) : undefined) : Reflect.get(t, k), has: (t, k) => /^\d+$/.test(String(k)) ? +k < n : Reflect.has(t, k) });
    this.cache.set(id, j); return j;
  };
  for (const m of ['fulltext', 'syriacMentions']) { const f = P[m]; P[m] = async function (q, o = {}) { const only = [].concat(o.only || []); await Promise.all((await this.list()).filter(d => !only.length || only.includes(d.id)).map(async d => { const j = await this.load(d.id); if (j.all) await j.all(); })); return f.call(this, q, o); }; }
  // Wortvorschläge: mitgelieferte Wörterbücher aus der Liste des Anfangsbuchstabens, eigene wie in der App. Leerzeichen vorn: nur Vorschläge, kein Wörterbuch auf Vorrat laden
  const lists = {}; let warm = false;
  P.suggest = async function (query, limit = 12) {
    const q = norm(query); if (!q) return []; if (/^\s/.test(query)) limit = 40; const c = [...q][0], out = [], seen = new Set(), all = await this.list(), sug = TAB.sug[c] ? await (lists[c] ||= json(TAB.sug[c]).catch(e => { delete lists[c]; throw e; })) : [];
    for (const d of all) {
      const no = TAB.sugDicts.indexOf(d.id), own = no < 0 || await user.get(this.file(d.id)), j = own ? await this.load(d.id) : null, a = own ? j.idx : sug[no] || []; let lo = 0, hi = a.length, taken = 0;
      while (lo < hi) { const m = (lo + hi) >> 1; if (a[m][0] < q) lo = m + 1; else hi = m; }
      for (let i = lo; i < a.length && taken < limit && a[i][0].startsWith(q); i++) { const head = own ? j.heads[a[i][1]][0] : a[i][1], key = norm(head); if (!key || seen.has(key)) continue; seen.add(key); taken++; out.push({ head, key, dict: d.name }); }
    }
    if (!warm && !/^\s/.test(query)) { warm = true; setTimeout(async () => { for (const d of all) await this.load(d.id).catch(() => {}); }, 400); } // gleich wird nachgeschlagen
    return out.map((x, i) => [x, i]).sort((a, b) => a[0].key.length - b[0].key.length || a[1] - b[1]).map(a => a[0]).slice(0, limit);
  };
  const shard = s => (shard[s] ||= json(TAB.cites[s]));
  // Artikel, die eine Stelle anführen: aus dem beim Bauen erzeugten Verzeichnis (eigene Wörterbücher bleiben hier außen vor)
  P.citesAt = async function (book, chap, verse) {
    const s = TAB.citeOf[String(book)], a = s == null ? [] : (await shard(s))[book + '|' + String(chap).toLowerCase()] || [], have = new Map((await this.list()).map(d => [d.id, d.name])), out = [], seen = new Set();
    for (const pass of [1, 0]) for (const [d, k, v1, v2, head] of a) { const exact = v1 > 0; if (exact !== !!pass || (exact && verse > 0 && !(verse >= v1 && verse <= v2))) continue; const id = TAB.citeDicts[d], key = d + ':' + k; if (seen.has(key) || !have.has(id)) continue; seen.add(key); out.push({ dictId: id, dict: have.get(id), k, head, exact }); }
    return out;
  };
  P.buildCites = async function () {
    if (this._cites) return this._cites; if ((await this.list()).some(d => !TAB.dict[d.id])) return build0.call(this);
    const idx = new Map(), dicts = []; for (const id of TAB.citeDicts) { const d = await this.load(id); dicts.push({ id, name: d.name }); }
    for (const s in TAB.cites) for (const [k, a] of Object.entries(await shard(s))) idx.set(k, a.flatMap(x => x.slice(0, 4)));
    return (this._cites = { idx, dicts });
  };
}

// ---------- Start ----------
const stage = s => { if (!wt.workerData && self.postMessage) self.postMessage({ stufe: s }); }; // für den Ladebalken
async function boot(base) {
  BASE = base; process.env.SAFRAN_AUDIO = BASE + 'audio/'; stage('kern'); const tabUrl = BASE + '__TAB__'; let t = await fetch(tabUrl); if (!t.ok) t = await fetch(tabUrl, { cache: 'reload' }); if (!t.ok) throw new Error('HTTP ' + t.status); TAB = JSON.parse(await new Response(t.body.pipeThrough(new DecompressionStream('gzip'))).text()); stage('verzeichnis');
  db = await openDb(); for (const [p, s] of Object.entries(TAB.lib)) if (typeof s === 'string') TAB.lib[p] = { inline: s };
  if (db) for (const p of await user.keys('/data/')) if (/^\/data\/[^/]+$/.test(p)) mem.set(p, await user.get(p));
  try { for (const p of JSON.parse(new TextDecoder().decode(mem.get('/data/.entfernt').d))) gone.add(p); } catch { /* nichts entfernt */ }
  for (const k in TAB.f) for (let d = path.dirname('/app/' + k); d !== '/'; d = path.dirname(d)) { if (dirs.has(d)) break; dirs.set(d, 1); }
}
// Hat die Nutzerin eigene Texte hinzugefügt, gibt es ein eigenes Verzeichnis: die mitgelieferten Einträge darin immer auf den Stand des Servers bringen
async function refreshIndex() {
  const p = LIB + 'library.json', u = await user.get(p); if (!u) return; let j; try { j = JSON.parse(new TextDecoder().decode(u.d)); } catch { return; }
  const ship = JSON.parse(TAB.lib['library.json'].inline).entries, skip = new Set(j.skipBundled || []), own = Object.fromEntries(Object.entries(j.entries).filter(([, e]) => !e.bundled && !e.web));
  j.entries = { ...Object.fromEntries(Object.entries(ship).filter(([k]) => !skip.has(k) && !own[k])), ...own }; await user.put(p, { d: bytes(JSON.stringify(j)), t: Date.now() });
}
let ready = null; const errOf = e => String((e && e.message) || e);
function connect(port, frameId) {
  port.frame = { routingId: frameId, detached: false, send: (ch, ...a) => port.postMessage({ ch, a }) }; ports.set(frameId, port); if (!mainPort) mainPort = port;
  port.onmessage = async ({ data: m }) => {
    if (m.answer) { const f = asked.get(m.answer); asked.delete(m.answer); if (f) f(m.data); return; }
    if (m.upload) { put(m.upload); return; } if (m.bye) { ports.delete(frameId); return; }
    const ev = { sender: Object.assign(Object.create(wins[0] ? wins[0].webContents : {}), { id: 1, send: (ch, ...a) => port.postMessage({ ch, a }), isDestroyed: () => !ports.has(frameId) }), senderFrame: port.frame };
    try { await ready; } catch (e) { if (m.id) port.postMessage({ id: m.id, err: errOf(e) }); return; }
    if (!m.id) { const f = listeners.get(m.ch); if (f) f(ev, ...m.a); return; }
    const f = handlers.get(m.ch); if (!f) { port.postMessage({ id: m.id, err: 'Kein Empfänger: ' + m.ch }); return; }
    try { const r = await f(ev, ...m.a); port.postMessage({ id: m.id, r }); } catch (e) { try { port.postMessage({ id: m.id, err: errOf(e) }); } catch { /* Fenster zu */ } }
  };
}
self.onmessage = e => {
  const m = e.data;
  if (m.start) { // Suchprozess
    const pp = Object.assign(new Emitter(), { postMessage: x => self.postMessage({ m: x }), close() { self.postMessage({ x: 1 }); } }); wt = { isMainThread: false, workerData: m.workerData, parentPort: pp };
    const early = []; self.onmessage = x => { if (pp._l.message) pp.emit('message', x.data.m); else early.push(x.data.m); };
    boot(m.base).then(() => { const w = m.workerData || {}; (w.entries || []).forEach((e, i) => { const p = norm(path.join(w.dir, e.rel)); ahead.list.push(p); ahead.pos.set(p, i); }); requireFrom('/app/x.js')('./' + m.start); early.forEach(x => pp.emit('message', x)); }).catch(x => self.postMessage({ m: { type: 'error', error: errOf(x) } })); return;
  }
  if (m.base) ready = boot(m.base).then(refreshIndex).then(() => { requireFrom('/app/x.js')('./main.js'); stage('bereit'); }); if (m.base) ready.catch(e => self.postMessage({ stufe: 'fehler', text: errOf(e) }));
  if (m.port) connect(m.port, m.frame);
};
})();
