// Offline-Bibliothek: Katalog (books.json) auswerten, Download planen, lokal speichern, lesen, durchsuchen.
// Reines Node-Modul. Der Netzwerkzugriff wird von außen übergeben (fetchBuffer), damit es testbar bleibt.

const fs = require('fs/promises');
const path = require('path');
const R = require('./reader');
const L = require('./lib');
const { TextUpdates } = require('./text-updates');
const { randomUUID, createHash } = require('crypto');
const { parseLibraryIndex, parseDownload } = require('./library-integrity');
const GK = require('./goldschmidt-korrektur');

const BUCKET_PREFIX = '/sefaria-export/';
// Durchschnittliche Dateigröße in KB (gemessen an der öffentlichen Bucket-Auflistung, nur für die Schätzung)
const AVG_KB = { he: 441, en: 244, de: 436, other: 308 };

// 'he' | 'en' | 'de' | 'other'. Fremdsprachige Fassungen tragen ein Kürzel im Titel, z. B. "... [de]".
function kindOf(e) {
  const m = String(e.versionTitle || '').match(/\[([a-z]{2,3})\]\s*$/i);
  if (m) {
    const c = m[1].toLowerCase();
    return c === 'de' ? 'de' : c === 'he' ? 'he' : c === 'en' ? 'en' : 'other';
  }
  return e.language === 'Hebrew' ? 'he' : e.language === 'English' ? 'en' : 'other';
}

// Lokaler Pfad relativ zum Bibliotheksordner, abgeleitet aus der Download-Adresse
function relPathOf(e) {
  const p = new URL(e.json_url).pathname.replace(BUCKET_PREFIX, '');
  return p.split('/').map(seg => {
    let s;
    try { s = decodeURIComponent(seg); } catch { s = seg; }
    s = s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+$/, '_').replace(/[. ]+$/, '');
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(s)) s = '_' + s; // unter Windows reservierte Namen
    return s.slice(0, 120) || '_'; // kurz halten: Windows-Pfade sind begrenzt (MAX_PATH)
  }).join('/');
}

// Versionen, die Safran nie zeigt und nie lädt (bereits geladene werden beim Start gelöscht)
const BLOCKED_VERSIONS = [/William Grayson/i];
// Talmud Bavli: die Sefaria-Fassung mit dem bloßen Titel „German [de]“ enthält keinen Text (leere Spalte neben Goldschmidt)
const BLOCKED_BAVLI = /^German(?:\s*\[de\])?$/i;
// Tosefta: Safran bringt alle Traktate selbst mit (Codex Wien, morphologisiert, mit Sefarias freien englischen Übersetzungen
// in Liebermans Zählung, tools/tosefta-en); Sefarias Tosefta-Texte (Vilna/Machon Mamre, Lieberman JTS) werden nicht geladen
const isSefariaTosefta = e => (e.categories || [])[0] === 'Tosefta' && /^Tosefta /.test(String(e.title || ''));
const isBlocked = e => !!e && !e.own && (BLOCKED_VERSIONS.some(r => r.test(String(e.versionTitle || ''))) ||
  (BLOCKED_BAVLI.test(String(e.versionTitle || '').trim()) && (e.categories || []).includes('Bavli')) || isSefariaTosefta(e));

function buildGroups(catalog) {
  const map = new Map();
  for (const e of catalog.books || []) {
    if (isBlocked(e)) continue;
    const catPath = e.categories.join('/');
    const key = catPath + '\u0000' + e.title;
    let g = map.get(key);
    if (!g) { g = { id: map.size, title: e.title, cats: e.categories, catPath, entries: [] }; map.set(key, g); }
    g.entries.push(e);
  }
  return [...map.values()];
}

function summarize(groups) {
  return groups.map(g => {
    let he = false, en = false, de = 0;
    for (const e of g.entries) {
      const k = kindOf(e);
      if (k === 'he') he = true; else if (k === 'en') en = true; else if (k === 'de') de++;
    }
    return { id: g.id, title: g.title, cats: g.cats, he, en, de };
  });
}

function selectedGroups(groups, sel) {
  const ids = new Set(sel.ids || []);
  const cats = sel.cats || [];
  return groups.filter(g => ids.has(g.id) || cats.some(c => g.catPath === c || g.catPath.startsWith(c + '/')));
}

// opts: { he, en, de, allVersions }
function pickEntries(group, opts) {
  const byKind = { he: [], en: [], de: [], other: [] };
  group.entries.forEach(e => { if (e.json_url) byKind[kindOf(e)].push(e); });
  const out = [];
  for (const k of ['he', 'en']) {
    if (!opts[k]) continue;
    const list = byKind[k];
    if (k === 'en' || opts.allVersions) out.push(...list);
    else {
      const merged = list.filter(e => e.versionTitle === 'merged');
      out.push(...(merged.length ? merged : list));
    }
  }
  if (opts.de) out.push(...byKind.de);
  if (opts.allVersions && (opts.he || opts.en)) out.push(...byKind.other);
  return out;
}

function planEntries(groups, sel, opts) {
  const entries = [], selected = selectedGroups(groups, sel);
  const editions = Array.isArray(opts.editions) ? new Set(opts.editions) : null;
  const available = new Map();
  let titles = 0;
  for (const g of selected) {
    if (!editions) {
      entries.push(...pickEntries(g, opts));
      titles++;
      continue;
    }
    const start = entries.length;
    for (const entry of g.entries) {
      const kind = kindOf(entry);
      if (!entry.json_url || !entry.versionTitle || kind === 'other' || !opts[kind]) continue;
      const key = JSON.stringify([kind, entry.versionTitle]);
      if (!available.has(key)) available.set(key, { key, title: entry.versionTitle, kind, files: 0 });
      available.get(key).files++;
      if (editions.has(key)) entries.push(entry);
    }
    if (entries.length > start) titles++;
  }
  const estimateMB = entries.reduce((a, e) => a + AVG_KB[kindOf(e)], 0) / 1024;
  return { entries, files: entries.length, titles, estimateMB,
    ...(editions ? { editions: [...available.values()].sort((a, b) => a.title.localeCompare(b.title)) } : {}) };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));


// ---------- Eigene Texte ----------
// Liest TXT/MD (Zeile = Vers, „Kapitel N“ startet ein Kapitel), CSV (Ref,Text) oder JSON (Sefaria-Format / verschachtelte Liste)
// und liefert { text, sectionNames, segments, chapters, warnings }.
function parseOwn(content, filename = '') {
  const name = String(filename).toLowerCase();
  const warnings = [];
  const meta = {};
  let text, sectionNames = null, isDaf = false;
  const count = n => R.flattenNode(n).length;
  if (name.endsWith('.json') || /^\s*[\[{]/.test(content)) {
    let j;
    try { j = JSON.parse(content); } catch (e) { throw new Error('JSON ist ungültig: ' + e.message); }
    if (j && !Array.isArray(j) && typeof j === 'object' && 'text' in j) {
      text = j.text; sectionNames = j.sectionNames || null;
      // Sefaria-Export/-Upload-JSON: Titel, Version, Sprache, Quelle aus der Datei übernehmen
      const str = v => (typeof v === 'string' ? v.trim() : '');
      if (str(j.title)) meta.title = str(j.title);
      if (str(j.versionTitle)) meta.versionTitle = str(j.versionTitle);
      if (str(j.actualLanguage) || str(j.language)) meta.language = str(j.actualLanguage) || str(j.language); // actualLanguage: „de“, wo Sefaria „en“ führt
      if (str(j.versionSource)) meta.source = str(j.versionSource);
      if (str(j.versionNotes)) meta.notes = str(j.versionNotes);
    }
    else text = j;
    if (!R.nonEmpty(text)) throw new Error('Im JSON wurde kein Text gefunden.');
    if (typeof text === 'string') text = [text];
  } else {
    let rows;
    // Zeilen der Form „Titel Kapitel:Vers<Tab>Text“ (auch als .txt) sind Sefaria-Upload-Zeilen, keine einfachen Textzeilen
    const lines = content.split(/\r?\n/).filter(l => l.trim());
    const tabbed = lines.length > 0 && lines.filter(l => { const i = l.indexOf('\t'); return i > 0 && L.parseRef(l.slice(0, i)); }).length >= lines.length * 0.8;
    if (tabbed || name.endsWith('.csv') || name.endsWith('.tsv')) {
      rows = tabbed ? lines.map(l => { const i = l.indexOf('\t'); return i < 0 ? [l, ''] : [l.slice(0, i), l.slice(i + 1)]; }) : L.parseCSV(content);
      if (!tabbed && name.endsWith('.tsv') && rows.every(r => r.length === 1)) rows = content.split(/\r?\n/).filter(Boolean).map(l => l.split('\t'));
      // Sefaria-Upload-Format: Kopfzeilen „Index Title“, „Version Title“, „Language“ … vor den eigentlichen Zeilen
      const META = { 'index title': 'title', 'version title': 'versionTitle', 'language': 'language', 'version source': 'source', 'version notes': 'notes' };
      let k = 0;
      while (k < rows.length && META[String(rows[k][0]).trim().toLowerCase()] && !L.parseRef(rows[k][0])) {
        meta[META[String(rows[k][0]).trim().toLowerCase()]] = String(rows[k][1] ?? '').trim();
        k++;
      }
      rows = rows.slice(k);
      if (rows.length && !L.parseRef(rows[0][0]) && /^(ref|stelle|verweis|citation)/i.test(rows[0][0] || '')) rows.shift();
      // Talmud-Fundstellen „Chullin 2a:1“: Daf/Amud in die Abschnittsnummer der Sefaria-Struktur umrechnen (2a = 3, 2b = 4 …)
      const DAF = /^(.*?)[\s,]*(\d+)([ab]):(\d+)$/;
      const withRef = rows.filter(r => String(r[0] ?? '').trim() && String(r[1] ?? '').trim());
      if (withRef.length && withRef.filter(r => DAF.test(String(r[0]).trim())).length >= withRef.length * 0.8) {
        isDaf = true;
        rows = rows.map(r => {
          const m = String(r[0] ?? '').trim().match(DAF);
          if (!m) return r;
          const sec = 2 * Number(m[2]) - (m[3] === 'a' ? 1 : 0);
          return [`${m[1]}${m[1] ? ' ' : ''}${sec}:${m[4]}`, r[1]];
        });
      }
    } else {
      rows = L.textToRows(content, 'T').rows;
    }
    if (meta.title) {
      text = buildComplex(rows, meta.title, warnings);
    } else {
      text = [];
      const titleCount = new Map();
      rows.forEach(r => { const rf = L.parseRef(r[0]); if (rf) titleCount.set(rf.title, (titleCount.get(rf.title) || 0) + 1); });
      if (titleCount.size) meta.titleGuess = [...titleCount.entries()].sort((a, b) => b[1] - a[1])[0][0]; // Titel aus den Fundstellen, z. B. „Hertz on Deuteronomy“
      rows.forEach((r, i) => {
        const t = String(r[1] ?? '').trim();
        if (!t) return;
        const ref = L.parseRef(r[0]);
        if (!ref) { if (warnings.length < 20) warnings.push(`Zeile ${i + 1}: Fundstelle „${r[0]}“ nicht lesbar (erwartet „Titel Kapitel:Vers“)`); return; }
        const c = ref.chapter - 1, v = ref.verse - 1;
        while (text.length <= c) text.push([]);
        while (text[c].length <= v) text[c].push('');
        text[c][v] = text[c][v] ? text[c][v] + ' ' + t : t;
      });
    }
    if (!R.nonEmpty(text)) throw new Error('Es wurde kein Text erkannt.' + (warnings.length ? ' ' + warnings[0] : ''));
    sectionNames = isDaf ? ['Daf', 'Line'] : ['Chapter', 'Verse'];
  }
  meta.kindGuess = guessKind(meta.language || '', text);
  return { text, sectionNames, segments: count(text), chapters: R.sectionsOf(text, sectionNames).length, warnings, meta };
}


// Sefaria-Upload-Zeilen („Titel, Knoten N:M“) in die verschachtelte Struktur der Export-Dateien umwandeln.
// Beispiel: „Guide, Part 1 1:1“ -> { "Part 1": { "": [[…]] } }, „Guide, Part 1, Introduction 2“ -> { "Part 1": { "Introduction": […] } }
function buildComplex(rows, title, warnings) {
  const items = [];
  rows.forEach((r, i) => {
    const t = String(r[1] ?? '').trim();
    if (!t) return;
    let ref = String(r[0]).trim();
    if (ref.startsWith(title)) ref = ref.slice(title.length).replace(/^[\s,]+/, '');
    const m = ref.match(/^(.*?)[\s,]*(\d+(?::\d+)*)$/);
    if (!m) { if (warnings.length < 20) warnings.push(`Zeile ${i + 1}: Fundstelle „${r[0]}“ nicht lesbar`); return; }
    const nodes = m[1] ? m[1].split(/\s*,\s*/).filter(Boolean) : [];
    items.push({ nodes, nums: m[2].split(':').map(Number), t });
  });
  // Knoten, unter denen es weitere Knoten gibt, legen ihren nummerierten Text unter dem Schlüssel "" ab
  const prefixes = new Set();
  items.forEach(it => { for (let k = 1; k < it.nodes.length; k++) prefixes.add(it.nodes.slice(0, k).join('\u0000')); });
  const put = (arr, nums, t) => {
    let a = arr;
    for (let k = 0; k < nums.length - 1; k++) { const i = nums[k] - 1; while (a.length <= i) a.push([]); a = a[i]; }
    const i = nums[nums.length - 1] - 1;
    while (a.length <= i) a.push('');
    a[i] = a[i] ? a[i] + ' ' + t : t;
  };
  const rootNodes = items.some(it => it.nodes.length);
  const root = rootNodes ? {} : [];
  for (const it of items) {
    if (!rootNodes) { put(root, it.nums, it.t); continue; }
    let obj = root;
    const nodes = it.nodes.length ? it.nodes : [''];
    const hasKids = it.nodes.length && prefixes.has(it.nodes.join('\u0000'));
    const path = hasKids ? [...nodes, ''] : nodes;
    for (let k = 0; k < path.length - 1; k++) { if (!obj[path[k]] || Array.isArray(obj[path[k]])) obj[path[k]] = {}; obj = obj[path[k]]; }
    const leaf = path[path.length - 1];
    if (!Array.isArray(obj[leaf])) obj[leaf] = [];
    put(obj[leaf], it.nums, it.t);
  }
  return root;
}

// Sprache aus der „Language“-Angabe und dem Text erraten (Sefaria schreibt für Übersetzungen oft „en“, auch bei deutschem Text)
function guessKind(language, text) {
  const l = String(language).toLowerCase();
  if (l.startsWith('he')) return 'he';
  const sample = R.flattenNode(text).slice(0, 40).map(r => r.html).join(' ').toLowerCase();
  const heLetters = (sample.match(/[\u05D0-\u05EA]/g) || []).length;
  if (heLetters > sample.replace(/\s/g, '').length * 0.4) return 'he';
  const de = (sample.match(/\b(und|der|die|das|nicht|ist|ein|eine|von|mit|dass|daß)\b/g) || []).length;
  const en = (sample.match(/\b(and|the|of|is|that|with|not|which)\b/g) || []).length;
  if (l.startsWith('de') || de > en * 1.5) return 'de';
  return l.startsWith('en') || !l ? 'en' : 'other';
}

const safeSeg = s => String(s || '_').replace(/[\\:*?"<>|\u0000-\u001f\/]/g, '_').replace(/^\.+$/, '_').replace(/[. ]+$/, '').slice(0, 120) || '_';

// Umbenennen mit kurzem Wiederholen: unter Windows hält manchmal ein Virenscanner die frisch geschriebene Datei fest
async function renameRetry(from, to, tries = 5) {
  for (let i = 0; ; i++) {
    try { return await fs.rename(from, to); } catch (e) {
      if (i >= tries - 1 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
      await new Promise(r => setTimeout(r, 100 * (i + 1)));
    }
  }
}

const slimNodes = ns => (ns || []).map(n => ({ enTitle: n.enTitle ?? n.title ?? n.key ?? '', ...(n.nodes ? { nodes: slimNodes(n.nodes) } : {}) }));

class Library {
  constructor(dir, fetchBuffer) {
    this.dir = dir;
    this.fetchBuffer = fetchBuffer;
    this.index = { version: 1, entries: {} };
    this._saving = Promise.resolve();
    this.editionWrites = new Set();
    this._indexBlocked = false;
    this.recovery = null;
  }

  get indexFile() { return path.join(this.dir, 'library.json'); }

  async load() {
    try {
      this.index = parseLibraryIndex(await fs.readFile(this.indexFile, 'utf8'));
    } catch (err) {
      try {
        this.index = parseLibraryIndex(await fs.readFile(this.indexFile + '.bak', 'utf8'));
        this.recovery = { backup: this.indexFile + '.bak', reason: err.message };
        this._recoveringIndex = true;
      } catch (backupError) {
        if (err.code !== 'ENOENT' || backupError.code !== 'ENOENT') {
          this._indexBlocked = true;
          const error = new Error(`Bibliotheksindex beschädigt oder nicht lesbar: ${this.indexFile}. Keine gültige Sicherung gefunden. Die vorhandenen Dateien wurden nicht verändert.`, { cause: err });
          error.code = 'LIBRARY_INDEX_DAMAGED'; throw error;
        }
      }
    }
    this._indexBlocked = false;
    if (this.recovery) await this.save();
    // gesperrte Versionen (s. BLOCKED_VERSIONS): Datei und Eintrag entfernen
    let gone = 0;
    for (const [rel, e] of Object.entries(this.index.entries || {})) {
      if (!isBlocked(e)) continue;
      try { await fs.unlink(path.join(this.dir, rel)); } catch { /* schon weg */ }
      delete this.index.entries[rel]; gone++;
    }
    if (gone) await this.save();
    await this.correctGoldschmidt();
    return this;
  }

  // schon geladene Goldschmidt-Traktate nach dem Druck berichtigen (einmal je Stand der Berichtigungen, s. goldschmidt-korrektur.js).
  // „bytes“ bleibt die Größe der Sefaria-Datei: daran erkennt checkUpdates eine neue Fassung auf Sefaria.
  async correctGoldschmidt() {
    const open = Object.values(this.index.entries || {}).filter(GK.applies); if (!open.length) return;
    let stand; try { stand = await GK.stand(); } catch { return; }
    let n = 0;
    for (const e of open) {
      if (e.corrected === stand) continue;
      const file = path.join(this.dir, e.rel);
      try {
        const old = await fs.readFile(file), buf = await GK.correct(e, old);
        if (buf !== old) { const tmp = file + '.' + randomUUID() + '.tmp'; try { await fs.writeFile(tmp, buf, { flag: 'wx' }); await renameRetry(tmp, file); } finally { await fs.unlink(tmp).catch(() => {}); } }
        e.corrected = stand; n++;
      } catch { /* Datei fehlt oder ist nicht lesbar: beim nächsten Start wieder */ }
    }
    if (n) await this.save();
  }

  save() {
    // Speichern nacheinander ausführen, damit parallele Aufrufe sich nicht überschreiben
    this._saving = this._saving.catch(() => {}).then(async () => {
      if (this._indexBlocked) throw new Error('Beschädigter Bibliotheksindex wird nicht überschrieben');
      parseLibraryIndex(JSON.stringify(this.index));
      await fs.mkdir(this.dir, { recursive: true });
      let old;
      try { old = await fs.readFile(this.indexFile); } catch (err) { if (err.code !== 'ENOENT') throw err; }
      if (old) {
        let valid = true; try { parseLibraryIndex(old.toString('utf8')); } catch { valid = false; }
        if (!valid && !this._recoveringIndex) throw new Error('Bibliotheksindex wurde beschädigt; nicht überschrieben');
        const backup = valid ? this.indexFile + '.bak' : this.indexFile + '.broken-' + randomUUID();
        const backupTmp = backup + '.' + randomUUID() + '.tmp';
        try { await fs.writeFile(backupTmp, old, { flag: 'wx' }); await renameRetry(backupTmp, backup); }
        finally { await fs.unlink(backupTmp).catch(() => {}); }
      }
      const tmp = this.indexFile + '.' + randomUUID() + '.tmp';
      try { await fs.writeFile(tmp, JSON.stringify(this.index), { flag: 'wx' }); await renameRetry(tmp, this.indexFile); this._recoveringIndex = false; }
      finally { await fs.unlink(tmp).catch(() => {}); }
    });
    return this._saving;
  }

  list() { return Object.values(this.index.entries).filter(e => !isBlocked(e)); }

  stats() {
    const l = this.list();
    const titles = new Set(l.map(e => e.categories.join('/') + '\u0000' + e.title));
    return { files: l.length, titles: titles.size, bytes: l.reduce((a, e) => a + (e.bytes || 0), 0) };
  }

  // Einträge entfernen, deren Datei nicht mehr existiert (z. B. im Finder gelöscht)
  async pruneMissing() {
    let removed = 0;
    for (const [rel] of Object.entries(this.index.entries)) {
      try { await fs.access(path.join(this.dir, rel)); } catch { delete this.index.entries[rel]; removed++; }
    }
    if (removed) await this.save();
    return removed;
  }

  async fetchWithRetry(url, tries = 3) {
    let err;
    for (let a = 1; a <= tries; a++) {
      try { return await this.fetchBuffer(url); } catch (e) { err = e; await sleep(400 * a); }
    }
    throw err;
  }

  async downloadEntries(entries, { concurrency = 4, onProgress = () => {}, isCancelled = () => false, force = null, restoreRemoved = true } = {}) {
    const total = entries.length;
    let done = 0, bytes = 0, next = 0, sinceSave = 0;
    const failed = [];
    const worker = async () => {
      for (;;) {
        if (isCancelled()) return;
        const i = next++;
        if (i >= total) return;
        const e = entries[i];
        const rel = relPathOf(e);
        const dest = path.join(this.dir, rel);
        let writing = false;
        try {
          if (!restoreRemoved && this.index.removedDownloads?.includes(rel)) continue;
          if (this.editionWrites.has(rel)) throw new Error('Diese Ausgabe wird gerade bearbeitet.');
          this.editionWrites.add(rel); writing = true;
          let size = 0, have = false;
          try { const st = await fs.stat(dest); size = st.size; have = st.size > 0 && !!this.index.entries[rel] && !(force && force.has(rel)); } catch { /* noch nicht da */ }
          if (!have) {
            let buf = await this.fetchWithRetry(e.json_url);
            const doc = parseDownload(buf, e); // vor jedem Ersetzen prüfen, nicht erst beim Lesen
            if (doc.repairedSegments) buf = Buffer.from(JSON.stringify(doc)); // Zahl 0 als leeres Segment gespeichert
            if (isCancelled()) return;
            await fs.mkdir(path.dirname(dest), { recursive: true });
            size = buf.length; // Größe auf Sefaria, auch wenn der Text danach berichtigt wird (Vergleich in checkUpdates)
            let corrected;
            if (GK.applies(e)) { try { buf = await GK.correct(e, buf); corrected = await GK.stand(); } catch { /* ohne Berichtigung speichern; der nächste Start holt sie nach */ } }
            await fs.writeFile(dest + '.part', buf);
            await renameRetry(dest + '.part', dest);
            const heTitle = doc.heTitle || '';
            this.index.entries[rel] = {
              rel, title: e.title, heTitle, language: e.language, versionTitle: e.versionTitle,
              categories: e.categories, kind: kindOf(e), bytes: size, ...(corrected ? { corrected } : {}),
            };
            if (this.index.removedDownloads?.includes(rel)) this.index.removedDownloads = this.index.removedDownloads.filter(r => r !== rel);
            if (++sinceSave >= 25) { sinceSave = 0; await this.save(); }
          }
          bytes += size;
        } catch (err) {
          failed.push({ rel, title: e.title, versionTitle: e.versionTitle, error: String((err && err.message) || err) });
        } finally {
          if (writing) this.editionWrites.delete(rel);
          done++;
          onProgress({ done, total, bytes, current: `${e.title} (${e.versionTitle})`, failed: failed.length });
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, total)) }, worker));
    await this.save();
    return { done, total, bytes, failed, cancelled: isCancelled() };
  }


  // Eigenen Text in die Bibliothek aufnehmen (liegt im Unterordner own/, erscheint wie jede andere Version)
  async addOwn({ title, heTitle = '', kind = 'other', versionTitle, categories, text, sectionNames, source = '', replace = false }) {
    title = String(title || '').trim();
    versionTitle = String(versionTitle || '').trim() || 'Eigener Text';
    if (!title) throw new Error('Bitte einen Titel angeben.');
    if (!['he', 'en', 'de', 'other'].includes(kind)) kind = 'other';
    const rel = ['own', safeSeg(title), kind, safeSeg(versionTitle) + '.json'].join('/');
    const dest = path.join(this.dir, rel);
    // dieselbe Fassung (Titel + Versionsname) unter anderer Sprache gespeichert (z. B. früher als „en“ eingebunden)? Auch sie gilt als vorhanden und wird beim Ersetzen entfernt
    const twins = Object.values(this.index.entries).filter(x => x.own && x.rel !== rel && x.title === title && x.versionTitle === versionTitle);
    if ((this.index.entries[rel] || twins.length) && !replace) { const e = new Error(`„${versionTitle}“ zu „${title}“ gibt es schon`); e.code = 'EXISTS'; throw e; }
    for (const x of twins) await this.removeOwn(x.rel);
    const data = { title, heTitle, language: kind === 'he' ? 'Hebrew' : 'English', versionTitle, versionSource: 'eigener Text', sectionNames, text };
    const buf = Buffer.from(JSON.stringify(data));
    await fs.mkdir(path.dirname(dest), { recursive: true });
    const tmp = dest + '.tmp'; await fs.writeFile(tmp, buf); await fs.rename(tmp, dest); // atomar: kein halbes JSON bei Absturz
    const cats = Array.isArray(categories) && categories.length ? categories : ['Eigene Texte'];
    this.index.entries[rel] = { rel, title, heTitle, language: data.language, versionTitle, categories: cats, kind, bytes: buf.length, own: true, source: source || undefined };
    await this.save();
    return this.index.entries[rel];
  }

  // Mitgelieferte Texte (Ordner bundled/ der App): beim Start einbinden, neue oder geänderte Fassungen übernehmen.
  // Vom Nutzer entfernte Texte (skipBundled) kommen nicht wieder.
  async importBundled(dir, privDir, confirmUpdates) {
    let man;
    try { man = JSON.parse(await fs.readFile(path.join(dir, 'manifest.json'), 'utf8')); } catch { return 0; }
    // Private Texte (nicht im Repository, z. B. urheberrechtlich geschützte, nur für den eigenen Gebrauch):
    // manifest.private*.json im Ordner bundled/ UND in privDir (fester Nutzerordner, übersteht App-Updates).
    // Private Texte werden nie automatisch entfernt und beim Einbinden in privDir gesichert.
    const diag = this.lastImport = { dir, privDir: privDir || null, manifests: [], items: 0, privItems: 0, imported: 0, flagged: 0, errors: [] };
    // hidden: im Paket nur als Grundlage für eigene Aufbereitungen, nicht in der Bibliothek
    const entries = ((man && man.items) || []).filter(it => !it.hidden).map(it => ({ it, src: dir, priv: false }));
    const seenRel = new Set(entries.map(x => String(x.it.rel || '').normalize('NFC')));
    for (const d of [dir, privDir]) {
      if (!d) continue;
      let names = [];
      try { names = (await fs.readdir(d)).filter(n => /^manifest\.private(-[^/\\]*)?\.json$/.test(n)).sort(); } catch { /* kein Ordner */ }
      diag.manifests.push(d + ' → ' + (names.length ? names.join(', ') : 'keine manifest.private*.json'));
      for (const n of names) {
        try {
          const pm = JSON.parse(await fs.readFile(path.join(d, n), 'utf8'));
          for (const it of (pm && Array.isArray(pm.items) ? pm.items : [])) {
            const k = String(it.rel || '').normalize('NFC');
            if (seenRel.has(k)) { const ex = entries.find(x => String(x.it.rel || '').normalize('NFC') === k); if (ex) { if (!ex.priv) ex.priv = true; (ex.alt = ex.alt || []).push({ it, src: d }); } continue; } // weitere Quelle derselben Datei: wird probiert, falls die erste fehlt
            seenRel.add(k); entries.push({ it, src: d, priv: true });
          }
        } catch (err) { diag.errors.push(n + ': ' + err.message); }
      }
    }
    diag.items = entries.length; diag.privItems = entries.filter(x => x.priv).length;
    man = { ...man, items: entries.map(x => x.it) };
    const skip = new Set((this.index.skipBundled || []).map(x => x.normalize('NFC')));
    const have = new Map(Object.keys(this.index.entries).map(k => [k.normalize('NFC'), k])); // Umlaute: gleiche Datei, unterschiedlich geschrieben
    const updates = new TextUpdates(this);
    await updates.review(entries, have, skip, confirmUpdates);
    let n = 0;
    let flagged = 0;
    for (const ent of entries) {
      let { it, src, priv } = ent;
      const rel = String(it.rel || '');
      if (!/^own\/[^\\]+\/(he|en|de|other)\/[^/\\]+\.json$/.test(rel) || rel.includes('..') || skip.has(rel.normalize('NFC'))) continue;
      const currentKey = have.get(rel.normalize('NFC')) || rel;
      const cur = this.index.entries[currentKey], plan = updates.plan(rel);
      if (cur && ((plan && !plan.allowed) || (!cur.bundled && !(plan && plan.allowed)) || (cur.bundled && cur.bundledHash === it.hash))) { if (priv && cur.bundled && !cur.private) { cur.private = true; flagged++; } continue; } // eigene Fassung behalten oder schon aktuell
      try {
        let buf, lastErr;
        for (const c of [{ it, src }, ...(ent.alt || [])]) { // erste Quelle, sonst die weiteren (z. B. gesicherter Nutzerordner)
          try {
            try { buf = await fs.readFile(path.join(c.src, rel)); }
            catch { buf = await fs.readFile(path.join(c.src, rel.normalize(rel === rel.normalize('NFC') ? 'NFD' : 'NFC'))); } // Umlaute: macOS speichert Dateinamen zerlegt (NFD), Windows/Linux nicht
            it = c.it; src = c.src; break;
          } catch (e2) { lastErr = e2; buf = undefined; }
        }
        if (!buf) throw lastErr;
        const dest = path.join(this.dir, currentKey);
        await fs.mkdir(path.dirname(dest), { recursive: true });
        if (plan) await updates.install(rel, buf); else await fs.writeFile(dest, buf);
        this.index.entries[currentKey] = { rel: currentKey, title: it.title, heTitle: it.heTitle || '', language: it.language, versionTitle: it.versionTitle, categories: it.categories, kind: it.kind, bytes: buf.length, own: true, bundled: true, bundledHash: it.hash, ...(priv ? { private: true } : {}) };
        n++;
        if (n % 8 === 0) await this.save().catch(() => {}); // zwischendurch sichern: Abbruch beim ersten Start verliert nichts
      } catch (err) { if (plan) updates.errors.push(it.title + ': ' + err.message); else if (priv) diag.errors.push(rel + ': ' + err.message); /* Datei fehlt im Paket – überspringen */ }
    }
    // Mitgelieferte Texte, die es im Paket nicht mehr gibt (umbenannt oder entfernt), auch hier entfernen
    const inPack = new Set(((man && man.items) || []).map(it => String(it.rel || '').normalize('NFC')));
    let gone = 0;
    for (const [k, e] of Object.entries(this.index.entries)) {
      if (!e.bundled || e.private || inPack.has(k.normalize('NFC'))) continue;
      try { await fs.unlink(path.join(this.dir, k)); } catch { /* war schon weg */ }
      delete this.index.entries[k]; gone++;
    }
    // Sicherung: private Texte aus bundled/ zusätzlich in den festen Nutzerordner kopieren (übersteht Updates)
    if (privDir) {
      try {
        const mine = entries.filter(x => x.priv && x.src !== privDir);
        if (mine.length) {
          const mf = path.join(privDir, 'manifest.private-auto.json');
          let old = []; try { old = JSON.parse(await fs.readFile(mf, 'utf8')).items || []; } catch { /* neu */ }
          const items = new Map(old.map(i => [String(i.rel).normalize('NFC'), i]));
          for (const { it, src } of mine) {
            const rel = String(it.rel).normalize('NFC');
            const dest = path.join(privDir, rel);
            const same = items.get(rel) && items.get(rel).hash === it.hash && await fs.access(dest).then(() => true, () => false);
            if (same) continue;
            let buf; try { buf = await fs.readFile(path.join(src, it.rel)); } catch { try { buf = await fs.readFile(path.join(src, it.rel.normalize('NFD'))); } catch { continue; } }
            await fs.mkdir(path.dirname(dest), { recursive: true }); await fs.writeFile(dest, buf);
            items.set(rel, { ...it, rel });
          }
          await fs.mkdir(privDir, { recursive: true });
          await fs.writeFile(mf, JSON.stringify({ version: 1, items: [...items.values()] }, null, 1));
        }
      } catch { /* Sicherung ist nur ein Zusatz */ }
    }
    diag.imported = n; diag.flagged = flagged;
    diag.backups = updates.backups; diag.updateErrors = updates.errors;
    if (n || gone || flagged || updates.changed) await this.save();
    return n;
  }

  // Alle eigenen Texte in einen Ordner schreiben (manifest.json + own/…), zum Ablegen als bundled/ im Projekt
  async exportBundled(outDir) {
    const crypto = require('crypto');
    // Private Texte (manifest.private.json) bleiben unberührt und kommen nie in das öffentliche manifest.json
    let privRels = new Set(), keep = [];
    try {
      for (const n of (await fs.readdir(outDir)).filter(n => /^manifest\.private(-[^/\\]*)?\.json$/.test(n))) {
        try {
          const pm = JSON.parse(await fs.readFile(path.join(outDir, n), 'utf8'));
          for (const i of (pm.items || [])) privRels.add(i.rel.normalize('NFC'));
        } catch { /* defekte Datei überspringen */ }
      }
      for (const r of privRels) { try { keep.push([r, await fs.readFile(path.join(outDir, r))]); } catch { /* fehlt */ } }
    } catch { /* keine privaten Texte */ }
    { const a = path.resolve(outDir), b = path.resolve(this.dir), sep = path.sep;
      if (a === b || (b + sep).startsWith(a + sep) || (a + sep).startsWith(b + sep)) throw new Error('Bitte nicht den Bibliotheksordner selbst (oder einen Ordner darüber/darin) wählen, sondern den Ordner „bundled“ im Projekt.'); }
    await fs.rm(path.join(outDir, 'own'), { recursive: true, force: true });
    for (const [r, buf] of keep) { await fs.mkdir(path.dirname(path.join(outDir, r)), { recursive: true }); await fs.writeFile(path.join(outDir, r), buf); }
    const items = [];
    for (const e of Object.values(this.index.entries)) {
      if (!e.own || privRels.has(e.rel.normalize('NFC'))) continue;
      const buf = await fs.readFile(path.join(this.dir, e.rel));
      await fs.mkdir(path.dirname(path.join(outDir, e.rel.normalize('NFC'))), { recursive: true });
      await fs.writeFile(path.join(outDir, e.rel.normalize('NFC')), buf);
      items.push({ rel: e.rel.normalize('NFC'), title: e.title, heTitle: e.heTitle || '', language: e.language, versionTitle: e.versionTitle, categories: e.categories, kind: e.kind, hash: crypto.createHash('sha1').update(buf).digest('hex') });
    }
    await fs.writeFile(path.join(outDir, 'manifest.json'), JSON.stringify({ version: 1, items }, null, 1));
    return items.length;
  }

  async removeOwn(rel) {
    const e = this.index.entries[rel];
    if (!e || !e.own) throw new Error('Nur eigene Texte können entfernt werden.');
    await this.removeEdition(rel, e);
  }

  async removeEdition(rel, expected) {
    const entry = this.index.entries[rel];
    if (!Object.hasOwn(this.index.entries, rel) || entry !== expected) throw new Error('Die Ausgabe wurde inzwischen geändert.');
    if (this.editionWrites.has(rel)) throw new Error('Diese Ausgabe wird gerade bearbeitet.');
    this.editionWrites.add(rel);
    const file = path.join(this.dir, rel), staged = file + '.remove-' + randomUUID();
    const list = entry.own ? 'skipBundled' : 'removedDownloads';
    let moved = false, marked = false;
    try {
      try { await renameRetry(file, staged); moved = true; }
      catch (err) { if (err.code !== 'ENOENT') throw err; }
      const excluded = this.index[list] ||= [];
      if (!excluded.includes(rel)) { excluded.push(rel); marked = true; }
      delete this.index.entries[rel];
      try {
        await this.save();
        if (moved) await fs.unlink(staged);
      } catch (err) {
        if (moved) await renameRetry(staged, file);
        this.index.entries[rel] = entry;
        if (marked) this.index[list] = this.index[list].filter(r => r !== rel);
        await this.save();
        throw err;
      }
    } finally {
      this.editionWrites.delete(rel);
    }
  }

  // Prüft, ob lokale Dateien im Sefaria-Export geändert wurden (Dateigröße) und ob es neue zusammengeführte Fassungen gibt.
  // headFn(url) -> Dateigröße in Bytes oder null (unbekannt)
  async checkUpdates(catalogBooks, headFn, { concurrency = 8, onProgress = () => {}, isCancelled = () => false } = {}) {
    const byRel = new Map();
    const byGroup = new Map();
    for (const e of catalogBooks) {
      if (!e.json_url || isBlocked(e)) continue;
      byRel.set(relPathOf(e), e);
      const k = e.categories.join('/') + '\u0000' + e.title;
      if (!byGroup.has(k)) byGroup.set(k, []);
      byGroup.get(k).push(e);
    }
    const local = this.list().filter(e => !e.own);
    const changed = [];
    let next = 0, done = 0;
    const worker = async () => {
      for (;;) {
        if (isCancelled()) return;
        const i = next++;
        if (i >= local.length) return;
        const le = local[i];
        const ce = byRel.get(le.rel);
        if (ce) {
          let size = null;
          try { size = await headFn(ce.json_url); } catch { /* ignorieren */ }
          if (size != null && size !== le.bytes) changed.push(ce);
        }
        done++;
        if (done % 10 === 0 || done === local.length) onProgress({ done, total: local.length });
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, local.length)) }, worker));
    // neu: Fassungen derselben Bücher, die es lokal noch nicht gibt (nur zusammengeführte Fassungen bzw. Deutsch, passend zu den vorhandenen Sprachen)
    const added = [];
    const removed = new Set(this.index.removedDownloads || []);
    const groups = new Map();
    for (const le of local) {
      const k = le.categories.join('/') + '\u0000' + le.title;
      if (!groups.has(k)) groups.set(k, new Set());
      groups.get(k).add(le.kind);
    }
    for (const [k, kinds] of groups) {
      for (const ce of byGroup.get(k) || []) {
        const kd = kindOf(ce);
        const rel = relPathOf(ce);
        if (this.index.entries[rel] || removed.has(rel)) continue;
        if (!kinds.has(kd)) continue;
        if ((kd === 'he' || kd === 'en') && ce.versionTitle !== 'merged') continue;
        added.push(ce);
      }
    }
    return { checked: local.length, changed, added, cancelled: isCancelled() };
  }

  // geänderte Dateien zum erneuten Laden freigeben und alles laden
  async applyUpdates(changed, added, opts) {
    // Die alte Datei bleibt liegen, bis die neue vollständig geladen ist (Download als .part, dann Umbenennen) – so geht bei einem Netzfehler nichts verloren
    const force = new Set(changed.map(relPathOf));
    const removed = new Set(this.index.removedDownloads || []);
    return this.downloadEntries([...changed, ...added].filter(e => !removed.has(relPathOf(e))), { ...(opts || {}), force, restoreRemoved: false });
  }

  async read(rel) {
    const entry = this.index.entries[rel]; // nur Dateien aus dem Index sind lesbar
    if (!entry) throw new Error('Datei ist nicht in der Bibliothek');
    const d = JSON.parse(await fs.readFile(path.join(this.dir, rel), 'utf8'));
    return {
      entry, title: d.title, heTitle: d.heTitle, language: d.language, versionTitle: d.versionTitle,
      textHash: createHash('sha256').update(JSON.stringify(d.text)).digest('hex'),
      ...(d.talWordNotes === true ? { talWordNotes: true } : {}),
      ...(d.greekMorphology?.version===1 ? {greekMorphology:d.greekMorphology} : {}),
      ...(d.syriacMorphology?.version===1 ? {syriacMorphology:d.syriacMorphology} : {}),
      versionSource: d.versionSource, sectionNames: d.sectionNames || null, text: d.text,
      // eigene Angabe zur Zählung: { text: 'grk', cites: 'eng' } (siehe versemap.js; sonst gilt bundled/versification.json)
      versification: d.versification && typeof d.versification === 'object' ? { text: d.versification.text, cites: d.versification.cites } : undefined,
      // nur die Reihenfolge der Teile komplexer Texte (z. B. „Preface“ vor den Büchern), für die Abschnittsliste
      schema: d.schema && d.schema.nodes ? { nodes: slimNodes(d.schema.nodes) } : null,
    };
  }

  // Volltextsuche über alle heruntergeladenen Dateien der gewählten Sprachen (kinds: ['he','en','de',…]); die eigentliche Arbeit steht in searchcore.js
  entriesFor({ kinds, category = '', categories = [], titles = [] }) {
    const cats = [...(category ? [category] : []), ...categories];
    const tset = new Set(titles);
    const ok = e => require('./search-categories').matches(e, cats, tset);
    return this.list().filter(e => kinds.includes(e.kind) && ok(e));
  }
  async search(opts) {
    const { onProgress = () => {}, isCancelled = () => false, kinds, category, categories, titles, ...params } = opts;
    return require('./searchcore').searchFiles({ dir: this.dir, entries: this.entriesFor({ kinds, category, categories, titles }), params, onProgress, isCancelled });
  }
}

module.exports = { isBlocked, renameRetry, parseOwn, AVG_KB, kindOf, relPathOf, buildGroups, summarize, selectedGroups, pickEntries, planEntries, Library };
