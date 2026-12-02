// Verknüpfungen (Links) zwischen Texten, aus den öffentlichen Sefaria-Export-Dateien links0.csv … links16.csv.
// Beim Einrichten wird daraus je Buch eine kleine Datei erzeugt (in beide Richtungen), die Rohdaten werden gelöscht.
const fs = require('fs/promises');
const path = require('path');
const L = require('./lib');

const BASE = 'https://storage.googleapis.com/sefaria-export/links/';
const FILES = Array.from({ length: 17 }, (_, i) => `links${i}.csv`);
const APPROX_MB = 680; // Download-Größe aller Dateien (nur Anzeige)
const safe = s => String(s || '_').replace(/[\\:*?"<>|\u0000-\u001f\/]/g, '_').replace(/^\.+$/, '_').replace(/[. ]+$/, '').slice(0, 150) || '_';

// "Genesis 1:5-7" -> { chap: '1', v1: 5, v2: 7 } ; "Berakhot 2a:3" -> chap '2a'; Bereich über Kapitel -> v2 = Infinity
function parseTail(tail) {
  const m = String(tail).trim().match(/^(\d+[ab]?)(?::(\d+))?(?:(-)(\d+[ab]?)?(?::(\d+))?)?/i);
  if (!m) return null;
  const chap = m[1].toLowerCase();
  if (m[2] == null) return { chap, v1: 0, v2: m[3] ? Infinity : 0 };
  const v1 = +m[2];
  let v2 = v1;
  if (m[3]) {
    if (m[5] != null) v2 = Infinity;                 // 1:1-6:1
    else if (m[4] && /^\d+$/.test(m[4])) v2 = +m[4]; // 1:3-5
  }
  return { chap, v1, v2 };
}

// "Mishnah Peah 6:6" -> { book: 'Mishnah Peah', tail: '6:6' }
// Ältere Sefaria-Schreibungen, die in Themen- und Linkdaten noch vorkommen („Bereishit Rabbah“ statt „Bereshit Rabbah“)
const BOOK_FIX = { 'Bereishit Rabbah': 'Bereshit Rabbah' };
function splitRef(ref) {
  const m = String(ref).trim().match(/^(.*?)\s+(\d+[ab]?(?::\d+)*(?:-\d+[ab]?(?::\d+)*)?)$/i);
  const r = m ? { book: m[1], tail: m[2] } : { book: String(ref).trim(), tail: '' };
  if (BOOK_FIX[r.book]) r.book = BOOK_FIX[r.book];
  return r;
}

class LinkStore {
  constructor(baseDir, fetchBuffer, opts = {}) {
    this.opts = opts; // { xref: false } schaltet die mitgelieferten Bibel-Querverweise ab (Tests)
    this.dir = path.join(baseDir, 'links');
    this.fetchBuffer = fetchBuffer;
    this.cache = new Map(); // book -> Map(chap -> rows)
  }
  get stateFile() { return path.join(this.dir, 'state.json'); }

  async status() {
    try { const j = JSON.parse(await fs.readFile(this.stateFile, 'utf8')); return { done: j.done || [], total: FILES.length, complete: (j.done || []).length === FILES.length, approxMB: APPROX_MB }; }
    catch { return { done: [], total: FILES.length, complete: false, approxMB: APPROX_MB }; }
  }

  async build({ onProgress = () => {}, isCancelled = () => false } = {}) {
    await fs.mkdir(path.join(this.dir, 'by_book'), { recursive: true });
    const st = await this.status();
    const done = new Set(st.done);
    // Wiederaufnahme: Dateien auf den Stand der letzten vollständig verarbeiteten CSV zurücksetzen (sonst doppelte Zeilen)
    let sizes = {};
    try { sizes = JSON.parse(await fs.readFile(this.stateFile, 'utf8')).sizes || {}; } catch {}
    for (const f of await fs.readdir(path.join(this.dir, 'by_book')).catch(() => [])) {
      const p = path.join(this.dir, 'by_book', f);
      if (sizes[f] === undefined) await fs.rm(p, { force: true }); else await fs.truncate(p, sizes[f]).catch(() => {});
    }
    const failed = [];
    for (let i = 0; i < FILES.length; i++) {
      if (isCancelled()) break;
      if (done.has(i)) continue;
      onProgress({ file: i + 1, total: FILES.length, phase: 'Lade ' + FILES[i] });
      let buf;
      try {
        for (let a = 1; ; a++) { try { buf = await this.fetchBuffer(BASE + FILES[i]); break; } catch (e) { if (a >= 3) throw e; await new Promise(r => setTimeout(r, 500 * a)); } }
      } catch (e) { failed.push(`${FILES[i]}: ${e.message}`); continue; }
      onProgress({ file: i + 1, total: FILES.length, phase: 'Verarbeite ' + FILES[i] });
      await new Promise(r => setImmediate(r));
      const rows = L.parseCSV(buf.toString('utf8'));
      buf = null;
      const per = new Map();
      const add = (book, line) => { let a = per.get(book); if (!a) per.set(book, (a = [])); a.push(line); };
      for (let k = 1; k < rows.length; k++) {
        if (k % 20000 === 0) await new Promise(r => setImmediate(r)); // Hauptprozess nicht blockieren
        const r = rows[k];
        if (r.length < 7 || !r[3] || !r[4]) continue;
        const t1 = r[3], t2 = r[4];
        const a = r[0].slice(t1.length).trim(), b = r[1].slice(t2.length).trim();
        add(t1, `${a}\t${r[1]}\t${r[2]}\t${r[6]}`);
        add(t2, `${b}\t${r[0]}\t${r[2]}\t${r[5]}`);
      }
      for (const [book, lines] of per) {
        const fn = safe(book) + '.tsv', p = path.join(this.dir, 'by_book', fn);
        await fs.appendFile(p, lines.join('\n') + '\n');
        sizes[fn] = (await fs.stat(p)).size;
      }
      done.add(i);
      await fs.writeFile(this.stateFile, JSON.stringify({ done: [...done], sizes }));
      onProgress({ file: i + 1, total: FILES.length, phase: FILES[i] + ' fertig' });
    }
    this.cache.clear();
    return { ...(await this.status()), failed, cancelled: isCancelled() };
  }

  async load(book) {
    if (this.cache.has(book)) return this.cache.get(book);
    const map = new Map();
    let raw = '';
    try { raw = await fs.readFile(path.join(this.dir, 'by_book', safe(book) + '.tsv'), 'utf8'); } catch { /* keine Links */ }
    // mitgelieferte Verknüpfungen (bundled/links/<Buch>.tsv, z. B. aus Ginzbergs Noten) kommen dazu
    let extra = '';
    if (this.opts.bundled !== false) { try { extra = await fs.readFile(path.join(__dirname, 'bundled', 'links', safe(book) + '.tsv'), 'utf8'); } catch { /* keine */ } }
    const seen = new Set();
    const pair = l => { const [t, o] = l.split('\t'); return t + '\t' + String(o || '').replace(/-.*$/, ''); };
    const sefPairs = new Set(); // was Sefaria schon verknüpft, wird aus den mitgelieferten Verknüpfungen nicht doppelt angezeigt
    for (const l of raw.split('\n')) if (l) sefPairs.add(pair(l));
    const lines = raw.split('\n').concat(extra.split('\n').filter(l => l && !sefPairs.has(pair(l))));
    for (const line of lines) {
      if (!line || seen.has(line)) continue;
      seen.add(line);
      const [tail, other, type, cat] = line.split('\t');
      const p = parseTail(tail);
      if (!p) continue;
      let a = map.get(p.chap); if (!a) map.set(p.chap, (a = []));
      a.push([p.v1, p.v2, other, type, cat]);
      // dreistufige Zählung (z. B. „Legends of the Jews 1:2:5“ = Band:Kapitel:Absatz): zusätzlich unter „1:2“ mit Absatz 5 ablegen
      const t3 = String(tail).trim().match(/^(\d+):(\d+):(\d+)(?:-(?:(\d+):(\d+):)?(\d+))?$/);
      if (t3) {
        const k = t3[1] + ':' + t3[2], v1 = +t3[3], v2 = t3[6] ? (t3[4] && (t3[4] !== t3[1] || t3[5] !== t3[2]) ? Infinity : +t3[6]) : v1;
        let b = map.get(k); if (!b) map.set(k, (b = []));
        b.push([v1, v2, other, type, cat]);
      }
    }
    if (this.opts.xref !== false && this.xref === undefined) { try { this.xref = JSON.parse(await fs.readFile(path.join(__dirname, 'xref.json'), 'utf8')); } catch { this.xref = null; } }
    this.mergeXref(book, map);
    this.cache.set(book, map);
    if (this.cache.size > 3) this.cache.delete(this.cache.keys().next().value);
    return map;
  }

  // Bibel-Querverweise (OpenBible, CC BY 4.0; nur Tanach) unter die Sefaria-Links mischen; was Sefaria schon hat, bleibt unverändert
  mergeXref(book, map) {
    const bk = this.opts.xref !== false && this.xref && this.xref[book];
    if (!bk) return;
    for (const chap of Object.keys(bk)) {
      let a = map.get(chap); if (!a) map.set(chap, (a = []));
      const have = new Map(); // Start der Zielstelle -> Verse, auf die Sefaria schon verweist (nur Sefaria-Links prüfen)
      for (const h of a) { const k = h[2].replace(/-.*/, ''); let l = have.get(k); if (!l) have.set(k, (l = [])); l.push(h); }
      for (const [v1, v2, other, votes] of bk[chap]) {
        const lo = v1, hi = v2 >= 99999 ? Infinity : v2;
        const hs = have.get(other.replace(/-.*/, ''));
        if (hs && hs.some(h => h[0] === 0 || (h[0] <= hi && h[1] >= lo))) continue;
        a.push([v1, v2, other, 'reference', 'Tanakh']);
      }
    }
  }

  // Mitgelieferte Verknüpfungen aller eigenen Bücher, nach Zielbuch geordnet: zielbuch(klein) -> [[Quellbuch, Stelle im Quellbuch, Zielstelle, Art]]
  async bundledByTarget() {
    if (this._byTarget) return this._byTarget;
    const idx = new Map(), dir = path.join(__dirname, 'bundled', 'links');
    let files = [];
    try { files = await fs.readdir(dir); } catch { /* keine */ }
    for (const f of files) {
      if (!f.endsWith('.tsv')) continue;
      let raw = ''; try { raw = await fs.readFile(path.join(dir, f), 'utf8'); } catch { continue; }
      const srcBook = f.slice(0, -4);
      for (const l of raw.split('\n')) {
        if (!l) continue;
        const [tail, other, , cat] = l.split('\t');
        if (!other) continue;
        const k = splitRef(other).book.toLowerCase();
        let a = idx.get(k); if (!a) idx.set(k, a = []);
        a.push([srcBook, tail, other, cat || '']);
      }
    }
    return (this._byTarget = idx);
  }

  // Link-Suche: Quelle (Buchtitel) und/oder Ziel (Buch, Kapitel/Blatt oder Vers). Mindestens eines von beiden.
  async search({ source = '', target = '', limit = 500 } = {}) {
    const src = String(source || '').trim(), tgRaw = String(target || '').trim();
    if (!src && !tgRaw) return { rows: [], total: 0, byBook: [] };
    const tg = tgRaw ? splitRef(tgRaw) : null, tgBook = tg ? tg.book.toLowerCase() : '', tgP = tg && tg.tail ? parseTail(tg.tail) : null;
    const overlap = (p, q) => !q || !p || (p.chap === q.chap && (!q.v1 || !p.v1 || (p.v1 <= q.v2 && p.v2 >= q.v1)));
    const hit = other => {
      if (!tg) return true;
      const o = splitRef(other); if (o.book.toLowerCase() !== tgBook) return false;
      return !tgP || overlap(o.tail ? parseTail(o.tail) : null, tgP);
    };
    const rows = [], seen = new Set();
    const add = (ref, other, cat) => { const k = ref + '\t' + other.replace(/-.*$/, ''); if (seen.has(k)) return; seen.add(k); rows.push({ ref, other, cat: cat || '' }); };
    if (src) {
      const map = await this.load(src);
      for (const [chap, arr] of map) for (const [v1, v2, other, , cat] of arr) {
        if (!hit(other)) continue;
        if (/^\d+:\d+$/.test(chap)) continue; // Hilfsschlüssel dreistufiger Zählung
        add(src + ' ' + chap + (v1 ? ':' + v1 : ''), other, cat);
      }
    } else {
      const map = await this.load(tg.book);
      for (const [chap, arr] of map) for (const [v1, v2, other, , cat] of arr) {
        const p = { chap, v1, v2 };
        if (!overlap(p, tgP)) continue;
        if (/^\d+:\d+$/.test(chap)) continue;
        add(other, tg.book + ' ' + chap + (v1 ? ':' + v1 : ''), cat);
      }
      for (const [b, tail, other, cat] of (await this.bundledByTarget()).get(tgBook) || []) {
        if (!hit(other)) continue;
        add(b + ' ' + tail, other, cat);
      }
    }
    const count = new Map();
    for (const r of rows) { const b = splitRef(src ? r.other : r.ref).book; count.set(b, (count.get(b) || 0) + 1); } // mit Quelle: nach Zielbuch gruppiert, sonst nach Quellbuch
    const byBook = [...count].sort((a, b) => b[1] - a[1]);
    const key = r => { const m = splitRef(r.ref); const p = m.tail ? parseTail(m.tail) : null; return [m.book, p ? (parseInt(p.chap, 10) || 0) : 0, p ? p.v1 : 0]; };
    rows.sort((a, b) => { const x = key(a), y = key(b); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : (x[1] - y[1]) || (x[2] - y[2]); });
    return { rows: rows.slice(0, limit), total: rows.length, byBook: byBook.slice(0, 40) };
  }

  // alle Links eines Abschnitts (Kapitel/Daf) als [{v1,v2,other,type,cat}]
  async forSection(book, chap) {
    const map = await this.load(book);
    return (map.get(String(chap).toLowerCase()) || []).map(([v1, v2, other, type, cat]) => ({ v1, v2: v2 === Infinity ? 99999 : v2, other, type, cat }));
  }
}

// Text zu einer Stelle aus geladenen Textdaten herauslösen (nur normale Kapitel/Vers-Strukturen)
function resolveTextEntries(data, tail) {
  if (data && data.text && !Array.isArray(data.text) && typeof data.text === 'object') {
    const def = data.text[''] !== undefined ? data.text[''] : null;
    if (def == null) return null;
    data = { ...data, text: def, sectionNames: [] };
  }
  const p = parseTail(tail);
  if (!p) return null;
  const talmud = data.sectionNames && data.sectionNames[0] === 'Daf';
  const idx = /[ab]$/.test(p.chap) ? (parseInt(p.chap, 10)-1)*2+(p.chap.endsWith('a')?0:1) : talmud?(parseInt(p.chap,10)-1)*2:parseInt(p.chap,10)-1;
  let node=data.text&&data.text[idx];if(node==null)return null;
  const extra=String(tail).split('-')[0].split(':').slice(1).map(Number),actual=[];
  for(const n of extra){if(!Array.isArray(node))break;node=node[n-1];if(node==null)return null;actual.push(n);}
  const items=[];
  const flat=(x,path)=>{if(typeof x==='string'){if(x.trim())items.push({html:x,tail:[p.chap,...path].join(':')});}else if(Array.isArray(x))x.forEach((c,i)=>flat(c,[...path,i+1]));};
  if(extra.length===1&&p.v2>p.v1&&Array.isArray(data.text[idx])&&p.v2!==Infinity)data.text[idx].slice(p.v1-1,p.v2).forEach((v,i)=>flat(v,[p.v1+i]));
  else flat(node,actual);
  return items.length?items:null;
}
function resolveText(data,tail){return resolveTextEntries(data,tail)?.map(item=>item.html)||null;}

module.exports = { LinkStore, parseTail, splitRef, resolveText, resolveTextEntries, FILES, APPROX_MB };
