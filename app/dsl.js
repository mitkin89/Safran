// DSL-Wörterbücher (ABBYY Lingvo): einlesen, indexieren, nachschlagen.
// Eine DSL-Datei ist Text (meist UTF-16, auch als .dsl.dz = gzip): Kopfzeilen „#NAME "…"“, dann je Eintrag
// eine oder mehrere Stichwortzeilen ohne Einrückung, darunter die eingerückte Erklärung mit Tags wie [b] [i] [m1] [ref].
'use strict';
const fs = require('fs/promises');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

// ---------- Dekodieren ----------
function decode(buf) {
  if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf); // .dsl.dz (dictzip ist gzip-kompatibel)
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString('utf16le');
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) { const b = Buffer.from(buf.subarray(2)); b.swap16(); return b.toString('utf16le'); }
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.subarray(3).toString('utf8');
  if (buf.length >= 4 && buf[1] === 0 && buf[3] === 0) return buf.toString('utf16le'); // UTF-16LE ohne Kennung
  return buf.toString('utf8');
}

// ---------- Normalisieren (Stichwörter und Suchwort gleich behandeln) ----------
const FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const SEDRA_ID = '7fab63c14df2';
// Syrische Wörter im Kopf eines Artikels: die ersten 300 Zeichen des Textes, ohne Punktierung (norm)
const SY_TOKEN = /[\u0710-\u072f][\u0710-\u074f\u0300-\u036f\u200c\u200d]*/gu;
function syriacHead(html) {
  const head = htmlText(html).replace(/\s+/g, ' ').trim().slice(0, 300), out = new Set();
  for (const m of head.matchAll(SY_TOKEN)) { const w = norm(m[0]).replace(/[\u200c\u200d]/g, ''); if (w.length > 1) out.add(w); }
  return [...out];
}
function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[֑-ׇ]/g, '')            // Vokal- und Betonungszeichen
    .replace(/[\u0730-\u074a]/g, '') // syrische Vokal- und Aussprachezeichen (einschließlich Seyame)
    .replace(/[̀-ͯ]/g, '')            // lateinische und griechische Akzente
    .replace(/[ךםןףץ]/g, c => FINAL[c])        // Endbuchstaben
    .replace(/[־׳״'"“”„‚‘’`´.,;:!?()\[\]{}<>*]/g, '') // Maqaf, Gershayim, Satzzeichen
    .replace(/\s+/g, ' ').trim().toLowerCase().replace(/ς/g, 'σ'); // griechisches Schluss-Sigma
}

// ---------- Stichwörter ----------
// „Wort {(optional)}“ → „Wort“; geschweifte Zusätze und Escapes entfernen; „\(“ „\)“ wieder zu Klammern
// Suchanfrage: "Phrase in Anführungszeichen" (Wörter in dieser Reihenfolge direkt hintereinander), Platzhalter * (beliebig viele Zeichen) und ? (genau ein Zeichen)
function normW(s) { return norm(String(s || '').replace(/\*/g, '\u0001').replace(/\?/g, '\u0002')).replace(/\u0001/g, '*').replace(/\u0002/g, '?'); }
function parseQuery(q) {
  const items = [], s = String(q || '');
  const re = /["“„”]([^"“„”]+)["“„”]|["“„”]([^"“„”]+)$|(\S+)/g;
  let m;
  while ((m = re.exec(s))) {
    if (m[1] != null || m[2] != null) { const w = normW(m[1] != null ? m[1] : m[2]).split(' ').filter(Boolean); if (w.length) items.push({ phrase: true, words: w }); }
    else { const w = normW(m[3]); if (w.replace(/[*?]/g, '')) items.push({ phrase: false, words: [w] }); }
  }
  return items;
}
const hasWild = w => /[*?]/.test(w);
const escRx = c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Wort mit Platzhaltern -> Regex-Quelltext (Text ist schon normalisiert); ein einzelnes * in einer Phrase steht für genau ein Wort
function wildRx(w, inPhrase) {
  if (inPhrase && /^\*+$/.test(w)) return '\\S+';
  return w.replace(/\*+/g, '*').split('').map(c => c === '*' ? '\\S*' : c === '?' ? '\\S' : escRx(c)).join('');
}
function itemRx(it) { return it.phrase ? it.words.map(w => wildRx(w, true)).join(' ') : wildRx(it.words[0], false); }
function cleanHead(h) {
  return h.replace(/\{\{[\s\S]*?\}\}/g, '').replace(/\{[^}]*\}/g, '').replace(/\\([()\[\]{}~@\\])/g, '$1').replace(/\s+/g, ' ').trim();
}

// ---------- Erklärung → HTML ----------
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function bodyToHtml(lines) {
  const out = [];
  for (const raw of lines) {
    let line = raw.replace(/\{\{ref:([^}]*)\}\}/g, (m, r) => `[sref ${r.replace(/[\[\]]/g, '')}]`).replace(/\{\{\/ref\}\}/g, '[/sref]').replace(/\{\{[\s\S]*?\}\}/g, '');
    const m = /^[ \t]*\[m(\d)\]/.exec(line);
    const indent = m ? +m[1] : 0;
    const stack = []; // { tag, el }
    let html = '', skip = 0; // skip > 0: innerhalb von [s]…[/s] (Bild/Ton) nichts ausgeben
    const re = /\\([\[\]{}()~@\\<>])|<<([^>]*)>>|\[(\/?)([a-z*]+\d?)([^\]]*)\]|([^\\\[<]+|[\\\[<])/gi;
    const OPEN = { b: ['b'], i: ['i'], u: ['u'], sub: ['sub'], sup: ['sup'], trn: ['span', 'dtrn'], ex: ['span', 'dex'], com: ['span', 'dcom'], p: ['span', 'dp'], t: ['span', 'dt'], ref: ['a', 'dref'], url: ['a', 'dref'] };
    let t;
    while ((t = re.exec(line))) {
      if (t[1] !== undefined) { if (!skip) html += esc(t[1]); continue; }
      if (t[2] !== undefined) { const q = t[2].trim(); if (!skip) html += `<a class="dref" data-q="${esc(q)}">${esc(q)}</a>`; continue; }
      if (t[4] !== undefined) {
        const close = !!t[3], tag = t[4].toLowerCase(), arg = (t[5] || '').trim();
        if (tag === 's') { skip += close ? -1 : 1; if (skip < 0) skip = 0; continue; }
        if (close) {
          const k = stack.map(x => x.tag).lastIndexOf(tag);
          if (k >= 0) while (stack.length > k) html += `</${stack.pop().el}>`;
          continue;
        }
        if (skip) continue;
        if (tag === 'sref') { html += `<a class="dsrc" data-sref="${esc(arg)}">`; stack.push({ tag, el: 'a' }); continue; }
        if (tag === 'c') { const col = /^[a-z]+$/i.test(arg) ? arg.toLowerCase() : 'x'; html += `<span class="dc dc-${col}">`; stack.push({ tag, el: 'span' }); continue; }
        const o = OPEN[tag];
        if (o) { html += `<${o[0]}${o[1] ? ` class="${o[1]}"` : ''}>`; stack.push({ tag, el: o[0] }); }
        continue; // [m1] [lang] [*] u. a. nur Auszeichnung
      }
      if (!skip) html += esc(t[6]);
    }
    while (stack.length) html += `</${stack.pop().el}>`;
    html = html.trim();
    if (html) out.push(`<div class="dl" style="margin-left:${indent ? (indent - 1) * 1.2 : 0}em">${linkRefs(html)}</div>`);
  }
  return out.join('');
}
// [ref]Wort[/ref] hat keinen Rohtext im Attribut: den sichtbaren Text als Suchwort übernehmen
function linkRefs(html) { return html.replace(/<a class="dref">([^<]*)<\/a>/g, (m, t) => `<a class="dref" data-q="${esc(t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'))}">${t}</a>`); }

// ---------- Datei lesen ----------
function parseDsl(buf, filename = '') {
  const text = decode(buf).replace(/^﻿/, '');
  const lines = text.split(/\r?\n/);
  const meta = {};
  let i = 0;
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) continue;
    if (!l.startsWith('#')) break;
    const m = /^#(\w+)\s+"?(.*?)"?\s*$/.exec(l);
    if (m) meta[m[1].toUpperCase()] = m[2];
  }
  const entries = [];
  let heads = [], body = [];
  const flush = () => {
    if (heads.length) {
      const hs = heads.map(cleanHead).filter(Boolean);
      if (hs.length && body.length) entries.push({ heads: hs, html: bodyToHtml(body) });
    }
    heads = []; body = [];
  };
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) continue;
    if (/^\s/.test(l)) { body.push(l); continue; }   // eingerückt = Erklärung
    if (body.length) flush();                         // neues Stichwort nach einer Erklärung
    heads.push(l.trim());
  }
  flush();
  if (!entries.length) throw new Error('In dieser Datei wurden keine Wörterbucheinträge gefunden (erwartet: DSL-Format).');
  const name = meta.NAME || path.basename(filename).replace(/\.dsl(\.dz)?$/i, '');
  return { name, indexLang: meta.INDEX_LANGUAGE || '', contentsLang: meta.CONTENTS_LANGUAGE || '', entries };
}

// ---------- Speicher: ein Ordner mit je einer JSON-Datei pro Wörterbuch ----------
// only: leer = alle Wörterbücher; sonst Kennung oder Liste von Kennungen
const allowed = (only, id) => !only || (Array.isArray(only) ? !only.length || only.includes(id) : only === id);

class Dictionaries {
  constructor(dir) { this.dir = dir; this.cache = new Map(); }
  file(id) { return path.join(this.dir, id + '.json'); }
  async list() {
    // Gleichzeitige Fenster teilen die Inventur, nicht die großen Artikelbestände.
    if (this._listing) return this._listing;
    this._listing = this.listMetadata();
    try { return await this._listing; } finally { this._listing = null; }
  }
  async listMetadata() {
    const meta = await this.meta();
    let previous = {};
    try {
      const c = JSON.parse(await fs.readFile(path.join(this.dir, '_catalog.txt'), 'utf8'));
      if (c.version === 1 && c.items && typeof c.items === 'object') previous = c.items;
    } catch { /* abgeleitete Daten: bei Bedarf neu lesen */ }
    let names = [];
    try { names = (await fs.readdir(this.dir)).filter(n => n.endsWith('.json')); } catch { return []; }
    const out = [], items = {};
    for (const n of names) {
      try {
        const id = n.slice(0, -5), st = await fs.stat(this.file(id));
        const stamp = [st.size, st.mtimeMs, st.ctimeMs].join(':');
        let d = previous[id];
        if (!d || d.stamp !== stamp || typeof d.name !== 'string' || !Number.isInteger(d.count) || d.count < 0 || typeof d.lang !== 'string') {
          // Altes Format bleibt lesbar. Keine Suchindizes bauen und keine Artikel
          // im Cache halten, nur um Namen und Eintragszahlen anzuzeigen.
          const j = JSON.parse(await fs.readFile(this.file(id), 'utf8'));
          if (typeof j.name !== 'string' || !Array.isArray(j.heads) || !Array.isArray(j.html)) continue;
          d = { stamp, name: j.name, count: j.heads.length, lang: j.indexLang || '' };
          this.cache.delete(id); this._cites = null;
        }
        items[id] = d;
        out.push({ id, name: d.name, count: d.count, lang: d.lang, bytes: st.size, ship: meta.ship.includes(id), bundled: meta.bundled.includes(id) });
      } catch { /* defekte Datei ignorieren */ }
    }
    if (JSON.stringify(items) !== JSON.stringify(previous)) {
      const tmp = path.join(this.dir, '_catalog-' + crypto.randomUUID() + '.tmp');
      try {
        await fs.writeFile(tmp, JSON.stringify({ version: 1, items }), { encoding: 'utf8', flag: 'wx' });
        await fs.rename(tmp, path.join(this.dir, '_catalog.txt'));
      } catch { /* schreibgeschützte Bibliotheken funktionieren ohne Katalog */ }
      finally { await fs.unlink(tmp).catch(() => {}); }
    }
    // eigene Reihenfolge (Datei _order.txt, eine Kennung pro Zeile); Neue ohne Platz kommen ans Ende, alphabetisch
    let order = [];
    try { order = (await fs.readFile(path.join(this.dir, '_order.txt'), 'utf8')).split(/\r?\n/).filter(Boolean); } catch { /* keine */ }
    const pos = id => { const k = order.indexOf(id); return k < 0 ? 1e9 : k; };
    return out.sort((a, b) => pos(a.id) - pos(b.id) || a.name.localeCompare(b.name));
  }
  async setOrder(ids) {
    const have = new Set((await this.list()).map(d => d.id));
    const clean = ids.filter(id => have.has(id));
    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(path.join(this.dir, '_order.txt'), clean.join('\n'), 'utf8');
  }
  async load(id) {
    if (this.cache.has(id)) return this.cache.get(id);
    const buf = await fs.readFile(this.file(id));
    const j = JSON.parse(buf.toString('utf8'));
    j.bytes = buf.length;
    // Suchindex: sortierte Liste (normalisiertes Stichwort, Eintragsnummer)
    const idx = [];
    j.heads.forEach((hs, k) => (j.keys && j.keys[k] ? j.keys[k] : hs).forEach(h => { const n = norm(h); if (n) idx.push([n, k]); }));
    idx.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
    j.idx = idx;
    // Syrische Formen im Kopf eines Artikels (Levy: „(syr. ܐܒ) Ab …“, Gesenius: Etymologie) werden als eigene Stichwörter
    // auffindbar; SEDRA selbst ist ein syrisches Wörterbuch und braucht das nicht.
    if (id !== SEDRA_ID) {
      const sy = [];
      j.html.forEach((h, k) => { if (/[\u0710-\u072f]/u.test(h)) for (const w of syriacHead(h)) sy.push([w, k]); });
      sy.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]);
      j.syIdx = sy;
    }
    this.cache.set(id, j);
    return j;
  }
  async add(buf, filename) {
    const p = parseDsl(buf, filename);
    const id = crypto.createHash('sha1').update(p.name + '\u0000' + p.entries.length).digest('hex').slice(0, 12);
    const data = { name: p.name, indexLang: p.indexLang, contentsLang: p.contentsLang, heads: p.entries.map(e => e.heads), html: p.entries.map(e => e.html) };
    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(this.file(id), JSON.stringify(data));
    this.cache.delete(id); this._cites = null;
    const m = await this.meta();
    if (m.removed.includes(id)) { m.removed = m.removed.filter(x => x !== id); await this.saveMeta(m); }
    return { id, name: p.name, count: data.heads.length };
  }
  // Mitgelieferte Wörterbücher: Merkdatei _bundled.txt (JSON) im Wörterbuchordner
  //   ship: Kennungen, die beim Export für GitHub mitgehen · bundled: Kennungen aus dem Programm · removed: vom Nutzer entfernte mitgelieferte · hash: Stand je Kennung
  async meta() {
    try { const j = JSON.parse(await fs.readFile(path.join(this.dir, '_bundled.txt'), 'utf8')); return { ship: j.ship || [], bundled: j.bundled || [], removed: j.removed || [], hash: j.hash || {} }; } catch { return { ship: [], bundled: [], removed: [], hash: {} }; }
  }
  async saveMeta(m) { await fs.mkdir(this.dir, { recursive: true }); await fs.writeFile(path.join(this.dir, '_bundled.txt'), JSON.stringify(m), 'utf8'); }
  async setShip(id, on) {
    if (!/^[0-9a-f]{12}$/.test(id)) throw new Error('Ungültige Kennung.');
    const m = await this.meta();
    m.ship = m.ship.filter(x => x !== id); if (on) m.ship.push(id);
    await this.saveMeta(m);
  }
  // Für GitHub: markierte Wörterbücher gzip-komprimiert nach <outDir>/dict/
  async exportBundled(outDir) {
    const m = await this.meta(), have = new Set((await this.list()).map(d => d.id));
    const dir = path.join(outDir, 'dict');
    await fs.rm(dir, { recursive: true, force: true });
    const items = [];
    for (const id of m.ship.filter(x => have.has(x))) {
      const buf = await fs.readFile(this.file(id));
      const d = await this.load(id);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, id + '.json.gz'), zlib.gzipSync(buf, { level: 9 }));
      items.push({ id, name: d.name, count: d.heads.length, hash: crypto.createHash('sha1').update(buf).digest('hex') });
    }
    if (items.length) await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ version: 1, items }, null, 1));
    return items.length;
  }
  // Beim Start: mitgelieferte Wörterbücher einspielen (neu oder geändert); vom Nutzer entfernte bleiben entfernt
  async importBundled(srcDir) {
    let man;
    try { man = JSON.parse(await fs.readFile(path.join(srcDir, 'dict', 'manifest.json'), 'utf8')); } catch { return 0; }
    const m = await this.meta();
    let n = 0;
    for (const it of man.items || []) {
      if (!/^[0-9a-f]{12}$/.test(String(it.id))) continue;
      if (m.removed.includes(it.id)) continue;
      const has = await fs.access(this.file(it.id)).then(() => true, () => false);
      if (has && m.hash[it.id] === it.hash) continue;
      try {
        const buf = zlib.gunzipSync(await fs.readFile(path.join(srcDir, 'dict', it.id + '.json.gz')));
        if (crypto.createHash('sha1').update(buf).digest('hex') !== it.hash) continue; // beschädigt
        await fs.mkdir(this.dir, { recursive: true });
        await fs.writeFile(this.file(it.id), buf);
        this.cache.delete(it.id);
        m.hash[it.id] = it.hash; if (!m.bundled.includes(it.id)) m.bundled.push(it.id); if (!m.ship.includes(it.id)) m.ship.push(it.id);
        n++;
      } catch { /* nächstes */ }
    }
    if (n) { await this.saveMeta(m); this._cites = null; }
    return n;
  }
  async remove(id) {
    if (!/^[0-9a-f]{12}$/.test(id)) throw new Error('Ungültige Kennung.');
    await fs.unlink(this.file(id)).catch(() => {});
    this.cache.delete(id); this._cites = null;
    const m = await this.meta();
    if (m.bundled.includes(id) && !m.removed.includes(id)) m.removed.push(id);
    m.ship = m.ship.filter(x => x !== id);
    await this.saveMeta(m);
  }
  // Wortvorschläge beim Tippen: Stichwörter, die mit der Eingabe beginnen (Vokalzeichen egal), je Wörterbuch in dessen Reihenfolge
  async suggest(query, limit = 12) {
    const q = norm(query);
    if (!q) return [];
    const out = [], seen = new Set();
    for (const d of (await this.list())) {
      const data = await this.load(d.id);
      let lo = 0, hi = data.idx.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (data.idx[m][0] < q) lo = m + 1; else hi = m; }
      let taken = 0;
      for (let i = lo; i < data.idx.length && taken < limit; i++) {
        if (!data.idx[i][0].startsWith(q)) break;
        const head = data.heads[data.idx[i][1]][0];
        const key = norm(head);
        if (!key || seen.has(key)) continue;
        seen.add(key); taken++;
        out.push({ head, key, dict: data.name });
      }
    }
    // kürzere (näher an der Eingabe liegende) Wörter zuerst, bei Gleichstand die Wörterbuch-Reihenfolge behalten
    return out.map((x, i) => [x, i]).sort((a, b) => a[0].key.length - b[0].key.length || a[1] - b[1]).map(a => a[0]).slice(0, limit);
  }
  // Alle Stichwörter eines Wörterbuchs (sortiert, ohne Doppelte) für die Stichwortliste
  async headList(id) {
    const j = await this.load(id);
    if (!j.hlist) {
      const seen = new Set(), arr = [];
      j.heads.forEach(hs => hs.forEach(h => { const c = cleanHead(h), n = norm(c); if (!n || seen.has(c)) return; seen.add(c); arr.push([n, c]); }));
      arr.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
      j.hlist = arr.map(a => a[1]);
    }
    return j.hlist;
  }
  // Zitat-Index (rückwärts): alle Stellenangaben (a.dsrc[data-sref]) der Wörterbuchartikel, nach Buch und Kapitel/Blatt geordnet.
  // Wird beim ersten Aufruf aus allen geladenen Wörterbüchern gebaut (ca. 0,5 Mio. Angaben) und danach im Speicher gehalten.
  async buildCites() {
    const TG_BASE = /^(?:Onkelos|Targum Jonathan on|Targum Jerusalem,|Aramaic Targum to|Targum Sheni on|Targum of) (.+)$/;
    if (this._cites) return this._cites;
    const idx = new Map(), dicts = [];
    const rx = /data-sref="([^"]{1,120})"/g, pr = /^(.*?)\s+(\d+[ab]?)(?::(\d+)(?:-(\d+))?)?(?:-.*)?$/i;
    for (const d of (await this.list())) {
      const data = await this.load(d.id), di = dicts.length;
      dicts.push({ id: d.id, name: data.name });
      data.html.forEach((h, k) => {
        const seen = new Set(); let m; rx.lastIndex = 0;
        while ((m = rx.exec(h))) {
          const p = pr.exec(m[1]); if (!p) continue;
          const v1 = p[3] ? +p[3] : 0, v2 = p[4] ? +p[4] : v1, key = p[1] + '|' + p[2].toLowerCase(), uk = key + '|' + v1 + '|' + v2;
          if (seen.has(uk)) continue; seen.add(uk);
          let a = idx.get(key); if (!a) idx.set(key, a = []);
          a.push(di, k, v1, v2);
          const tb = TG_BASE.exec(p[1]); // Targum-Stelle (Levy, Targum-Wörterbuch): auch beim hebräischen Vers anzeigen
          if (tb) { const bk = tb[1] + '|' + p[2].toLowerCase(), buk = bk + '|' + v1 + '|' + v2; if (!seen.has(buk)) { seen.add(buk); let b = idx.get(bk); if (!b) idx.set(bk, b = []); b.push(di, k, v1, v2); } }
        }
      });
    }
    return (this._cites = { idx, dicts });
  }
  // Artikel, die diese Stelle zitieren: genauer Vers/Segment zuerst, dann Angaben zum ganzen Kapitel/Blatt
  async citesAt(book, chap, verse) {
    const C = await this.buildCites(), a = C.idx.get(String(book) + '|' + String(chap).toLowerCase()) || [], out = [], seen = new Set();
    for (const pass of [1, 0]) {
      for (let i = 0; i < a.length; i += 4) {
        const v1 = a[i + 2], v2 = a[i + 3], exact = v1 > 0;
        if (exact !== !!pass) continue;
        if (exact && verse > 0 && !(verse >= v1 && verse <= v2)) continue; // verse 0: ganzes Kapitel/Blatt
        const key = a[i] + ':' + a[i + 1]; if (seen.has(key)) continue; seen.add(key);
        const dc = C.dicts[a[i]], data = this.cache.get(dc.id);
        out.push({ dictId: dc.id, dict: dc.name, k: a[i + 1], head: cleanHead(data.heads[a[i + 1]][0]), exact });
      }
    }
    return out;
  }
  // Zitat-Suche über alle Wörterbücher: Zielbuch (und Kapitel/Blatt, Vers) und/oder Wörterbuchname (Teilwort)
  async citesList({ book = '', chap = '', verse = 0, dict = '', limit = 500 } = {}) {
    const C = await this.buildCites(), bk = String(book).trim().toLowerCase(), ch = String(chap).trim().toLowerCase(), dq = String(dict).trim().toLowerCase(), out = [], seen = new Set();
    let total = 0;
    for (const [key, a] of C.idx) {
      const cut = key.lastIndexOf('|'), b = key.slice(0, cut), c = key.slice(cut + 1);
      if (bk && b.toLowerCase() !== bk) continue;
      if (ch && c !== ch) continue;
      for (let i = 0; i < a.length; i += 4) {
        const v1 = a[i + 2], v2 = a[i + 3];
        if (verse > 0 && v1 > 0 && !(verse >= v1 && verse <= v2)) continue;
        const dc = C.dicts[a[i]];
        if (dq && !String(dc.name).toLowerCase().includes(dq)) continue;
        const uk = a[i] + ':' + a[i + 1] + '|' + key + '|' + v1; if (seen.has(uk)) continue; seen.add(uk);
        total++;
        if (out.length < limit) { const data = this.cache.get(dc.id); out.push({ dictId: dc.id, dict: dc.name, k: a[i + 1], head: cleanHead(data.heads[a[i + 1]][0]), ref: b + ' ' + c + (v1 ? ':' + v1 + (v2 > v1 ? '-' + v2 : '') : '') }); }
      }
    }
    return { rows: out, total };
  }
  // Exact Syriac tokens inside articles, independent of the Hebrew/Aramaic headword.
  async syriacMentions(queries, {only='', limit=30}={}) {
    const key=s=>norm(s).replace(/[\u200c\u200d]/g,'');
    const wanted=new Set((Array.isArray(queries)?queries:[queries]).slice(0,8).map(key).filter(q=>/^[\u0710-\u072f]+$/u.test(q)));
    if(!wanted.size)return [];
    const tokens=/[\u0710-\u072f][\u0710-\u074f\u0300-\u036f\u200c\u200d]*/gu;
    const results=[];
    for(const d of await this.list()){
      if(d.id==='7fab63c14df2'||!allowed(only,d.id))continue;
      const data=await this.load(d.id);
      if(!data.syriacIndex){
        const index=new Map();
        data.html.forEach((html,k)=>{
          if(!/[\u0710-\u072f]/u.test(html))return;
          const counts=new Map();for(const part of String(html).split(/(<[^>]+>)/))if(!part.startsWith('<'))for(const m of part.matchAll(tokens)){const q=key(m[0]);counts.set(q,(counts.get(q)||0)+1);}
          for(const [q,n]of counts){if(!index.has(q))index.set(q,[]);index.get(q).push([k,n]);}
        });
        data.syriacIndex=index;
      }
      const hits=new Map();for(const q of wanted)for(const [k,n]of data.syriacIndex.get(q)||[]){const hit=hits.get(k)||{n:0,matched:[]};hit.n+=n;hit.matched.push(q);hits.set(k,hit);}
      for(const [k,hit]of [...hits].sort((a,b)=>b[1].n-a[1].n||a[0]-b[0]).filter(([k])=>!data.heads[k].some(h=>wanted.has(key(h)))&&!syriacHead(data.html[k]).some(h=>wanted.has(h))).slice(0,limit)){
        const html=String(data.html[k]).split(/(<[^>]+>)/).map(part=>part.startsWith('<')?part:part.replace(tokens,t=>wanted.has(key(t))?'<mark class="dhit">'+t+'</mark>':t)).join('');
        results.push({dictId:d.id,dict:d.name,k,head:data.heads[k].join(' · '),query:data.heads[k][0],html,kind:'syriac-mention',matched:hit.matched,n:hit.n});
      }
    }
    return results;
  }
  // Volltext: Suchwörter (alle müssen vorkommen, ohne Vokalzeichen/Endbuchstaben/Groß-Klein) im Artikeltext; skip = schon als Stichwort-Treffer gezeigte (dictId:k)
  async fulltext(query, { limit = 80, only = '', skip = new Set() } = {}) {
    const items = parseQuery(query);
    if (!items.length) return [];
    // je Suchbegriff eine Zählfunktion: einfache Wörter per indexOf, Phrasen und Platzhalter per Regex
    const counters = items.map(it => {
      if (!it.phrase && !hasWild(it.words[0])) { const w = it.words[0]; return t => { let i = t.indexOf(w), c = 0; while (i >= 0 && c < 99) { c++; i = t.indexOf(w, i + w.length); } return c; }; }
      let rx; try { rx = new RegExp(itemRx(it), 'g'); } catch { return () => 0; }
      return t => { let c = 0; rx.lastIndex = 0; while (c < 99 && rx.exec(t)) { c++; if (rx.lastIndex === 0) break; } return c; };
    });
    const res = [];
    for (const d of (await this.list())) {
      if (!allowed(only, d.id)) continue;
      const data = await this.load(d.id);
      if (!data.plain) data.plain = data.html.map((h, k) => norm(htmlText(h) + ' ' + data.heads[k].join(' ')));
      const hits = [];
      data.plain.forEach((t, k) => {
        if (skip.has(d.id + ':' + k)) return;
        let n = 0;
        for (const c of counters) { const x = c(t); if (!x) return; n += x; }
        hits.push([k, n]);
      });
      hits.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      for (const [k, n] of hits.slice(0, limit)) res.push({ dict: data.name, dictId: d.id, k, head: data.heads[k].join(' · '), html: markTerms(data.html[k], items), kind: 'text', note: `Treffer im Text (${n}×)` });
    }
    return res;
  }
  // Stichwörter und Volltext gemeinsam, je Wörterbuch zusammenhängend (Reihenfolge der Wörterbücher)
  async search(query, { limit = 40, only = '', full = false } = {}) {
    const items = parseQuery(query);
    const phrase = items.some(it => it.phrase);
    // Phrasen gibt es nur im Artikeltext; eine Phrase aus einem einzigen Wort schlägt auch als Stichwort nach
    const base = (phrase || (items.length > 1 && items.some(it => hasWild(it.words[0])))) && !(items.length === 1 && items[0].words.length === 1) ? [] : await this.lookup(phrase ? items[0].words[0] : query, { limit, only });
    if (!full && !phrase) return base;
    const skip = new Set(base.map(x => x.dictId + ':' + x.k));
    const text = await this.fulltext(query, { limit: limit * 2, only, skip });
    const order = (await this.list()).map(d => d.id);
    return base.concat(text).map((x, i) => [x, i]).sort((a, b) => order.indexOf(a[0].dictId) - order.indexOf(b[0].dictId) || a[1] - b[1]).map(a => a[0]);
  }
  // Stichwortsuche mit Platzhaltern: das ganze Stichwort muss passen (* = beliebig viele Zeichen, ? = ein Zeichen)
  async lookupWild(query, { limit = 40, only = '' } = {}) {
    const w = normW(String(query).replace(/["“„”]/g, ' '));
    if (!w.replace(/[*?]/g, '')) return [];
    let rx; try { rx = new RegExp('^' + wildRx(w, false) + '$'); } catch { return []; }
    const res = [];
    for (const d of (await this.list())) {
      if (!allowed(only, d.id)) continue;
      const data = await this.load(d.id), seen = new Set();
      for (const [h, k] of data.idx) {
        if (seen.has(k) || !rx.test(h)) continue;
        seen.add(k); res.push({ dict: data.name, dictId: d.id, k, head: data.heads[k].join(' · '), html: data.html[k], kind: 'prefix', note: 'Platzhalter' });
        if (seen.size >= limit * 2) break;
      }
    }
    return res.slice(0, limit * 2);
  }
  // Nachschlagen: vollständiges Stichwort; Wortanfänge nur ausdrücklich mit *.
  async lookup(query, { limit = 40, only = '' } = {}) {
    if (/[*?]/.test(query)) return this.lookupWild(query, { limit, only });
    const q = norm(query);
    if (!q) return [];
    const res = [];
    for (const d of (await this.list())) {
      if (!allowed(only, d.id)) continue;
      const data = await this.load(d.id);
      const seen = new Set();
      const add = (k, kind, note) => { if (seen.has(k)) return; seen.add(k); res.push({ dict: data.name, dictId: d.id, k, head: data.heads[k].join(' · '), html: data.html[k], kind, note }); };
      const exact = range(data.idx, q, true);
      for (const k of exact) add(k, 'exact', '');
      if (data.syIdx && /^[\u0710-\u072f]+$/u.test(q)) for (const k of range(data.syIdx, q, true)) {
        if (seen.has(k)) continue;
        add(k, 'syriac-head', 'Syrische Form im Kopf des Artikels');
        res[res.length - 1].html = String(data.html[k]).split(/(<[^>]+>)/).map(x => x.startsWith('<') ? x : x.replace(SY_TOKEN, t => norm(t).replace(/[\u200c\u200d]/g, '') === q ? '<mark class="dhit">' + t + '</mark>' : t)).join('');
      }
    }
    // Reihenfolge der Wörterbücher bleibt maßgeblich; innerhalb eines Wörterbuchs kommen genaue Treffer zuerst
    const rank = new Map(); res.forEach(x => { if (!rank.has(x.dictId)) rank.set(x.dictId, rank.size); });
    return res.sort((a, b) => rank.get(a.dictId) - rank.get(b.dictId) || (a.kind === b.kind ? 0 : a.kind === 'exact' ? -1 : 1)).slice(0, limit * 2);
  }
}

// Text ohne Tags (für den Volltext); Entitäten grob auflösen
function htmlText(h) { return String(h).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
// Treffer im HTML hervorheben (nur in Textstücken, nicht in Tags); hebräisch: Vokalzeichen zwischen den Buchstaben und Endbuchstaben egal
function markTerms(html, terms) {
  const FIN = { 'כ': 'כך', 'מ': 'מם', 'נ': 'נן', 'פ': 'פף', 'צ': 'צץ' };
  const lit = c => /[א-ת]/.test(c) ? '[' + (FIN[c] || c) + '][֑-ׇ]*' : escRx(c) + '[\u0300-\u036f]*';
  const word = (w, inPhrase) => inPhrase && /^\*+$/.test(w) ? '\\S+' : w.replace(/\*+/g, '*').split('').map(c => c === '*' ? '\\S*' : c === '?' ? '\\S' : lit(c)).join('');
  const mk = withWords => {
    const parts = [];
    for (const t of terms) {
      const it = typeof t === 'string' ? { phrase: false, words: [t] } : t;
      if (it.phrase) { parts.push(it.words.map(w => word(w, true)).join('\\s+')); if (withWords) it.words.filter(w => !/^\*+$/.test(w)).forEach(w => parts.push(word(w, false))); }
      else parts.push(word(it.words[0], false));
    }
    let re; try { re = new RegExp('(' + parts.join('|') + ')', 'giu'); } catch { return html; }
    return String(html).split(/(<[^>]+>)/).map((x, i) => i % 2 ? x : x.normalize('NFD').replace(re, '<mark class="dhit">$1</mark>')).join('');
  };
  const out = mk(false);
  // Phrase über Tag-Grenzen hinweg nicht gefunden: wenigstens die einzelnen Wörter hervorheben
  return out.includes('class="dhit"') || !terms.some(t => t && t.phrase) ? out : mk(true);
}
function range(idx, q, exact) {
  let lo = 0, hi = idx.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (idx[m][0] < q) lo = m + 1; else hi = m; }
  const out = [];
  for (let k = lo; k < idx.length; k++) {
    const h = idx[k][0];
    if (exact ? h !== q : !h.startsWith(q)) break;
    out.push(idx[k][1]);
    if (out.length > 400) break;
  }
  return out;
}

module.exports = { decode, norm, parseQuery, cleanHead, bodyToHtml, parseDsl, Dictionaries, markTerms };
