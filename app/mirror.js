// Ausweichquelle für den Sefaria-Export: https://github.com/mitkin89/sefaria-mirror
// Ist eine Datei des Exports (storage.googleapis.com/sefaria-export/… oder books.json aus Sefaria-Export) nicht zu laden,
// holt Safran sie aus der Kopie. Dort liegen die Dateien in ZIP-Archiven unter 95 MB (archives/<Pfad mit Bindestrichen>.zip);
// gelesen wird nur das Verzeichnis des Archivs und der eine Eintrag, über HTTP-Bereichsanfragen (Range).
// Reines Node-Modul; der Netzzugriff wird übergeben: get(url, [start, end]?) -> Buffer (Bereich einschließlich end).
'use strict';
const zlib = require('zlib');

const MIRROR = 'https://raw.githubusercontent.com/mitkin89/sefaria-mirror/main/';
const EXPORT = 'https://storage.googleapis.com/sefaria-export/';
const DIRECT = { // Dateien, die unverpackt in archives/ liegen
  'https://raw.githubusercontent.com/Sefaria/Sefaria-Export/master/books.json': 'books.json',
  [EXPORT + 'table_of_contents.json']: 'table_of_contents.json',
};

const zname = rel => rel.replace(/[^A-Za-z0-9.]+/g, '-').replace(/^-+|-+$/g, '') + '.zip';

// Themen (nicht im Export, nur über die API): gesichert in topics-<Anfangszeichen>.zip als topics/list.json und topics/t/<slug>.json
const API = 'https://www.sefaria.org/api/';
const topicPart = seg => 'topics-' + (/^[a-z0-9]/.test(seg) ? seg[0] : '_') + '.zip';
function topicPath(url) {
  if (url === API + 'topics?limit=0') return { zip: 'topics-list.zip', path: 'topics/list.json' };
  const m = String(url).startsWith(API + 'v2/topics/') && /^([^?/]+)\?with_refs=1&with_links=1&annotate_time_period=0$/.exec(url.slice(API.length + 10));
  return m ? { zip: topicPart(m[1]), path: 'topics/t/' + m[1] + '.json' } : null;
}

/** Pfad im Export zu einer URL, oder null, wenn die URL nicht zum Export gehört. */
function exportPath(url) {
  if (DIRECT[url]) return { direct: DIRECT[url] };
  const tp = topicPath(url); if (tp) return tp;
  if (!String(url).startsWith(EXPORT)) return null;
  try { return { path: decodeURIComponent(url.slice(EXPORT.length).split(/[?#]/)[0]) }; } catch { return null; }
}
const handles = url => !!exportPath(url);

/** Archiv, das eine Datei enthält: das längste Präfix ihres Pfads, zu dem es ein Archiv gibt. */
function archiveFor(p, names) {
  const parts = p.split('/');
  for (let i = parts.length; i > 0; i--) { const z = zname(parts.slice(0, i).join('/')); if (names.has(z)) return z; }
  return null;
}

/** Zentralverzeichnis eines ZIP-Archivs lesen (ohne ZIP64; die Archive sind klein genug). */
async function directory(get, url, total) {
  const from = Math.max(0, total - 66000);
  const tail = await get(url, [from, total - 1]); // letzte Bytes: Ende des Zentralverzeichnisses (EOCD)
  let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tail.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('ZIP: Verzeichnisende nicht gefunden');
  const size = tail.readUInt32LE(e + 12), off = tail.readUInt32LE(e + 16);
  const cd = await get(url, [off, off + size - 1]);
  const map = new Map();
  for (let i = 0; i + 46 <= cd.length && cd.readUInt32LE(i) === 0x02014b50;) {
    const method = cd.readUInt16LE(i + 10), csize = cd.readUInt32LE(i + 20), usize = cd.readUInt32LE(i + 24);
    const nl = cd.readUInt16LE(i + 28), xl = cd.readUInt16LE(i + 30), cl = cd.readUInt16LE(i + 32), lho = cd.readUInt32LE(i + 42);
    map.set(cd.toString('utf8', i + 46, i + 46 + nl), { method, csize, usize, lho });
    i += 46 + nl + xl + cl;
  }
  return map;
}

/** Einen Eintrag eines ZIP-Archivs über Bereichsanfragen lesen. */
async function entry(get, url, ent) {
  const head = await get(url, [ent.lho, ent.lho + 29]);
  if (head.readUInt32LE(0) !== 0x04034b50) throw new Error('ZIP: lokaler Kopf fehlt');
  const start = ent.lho + 30 + head.readUInt16LE(26) + head.readUInt16LE(28);
  const data = ent.csize ? await get(url, [start, start + ent.csize - 1]) : Buffer.alloc(0);
  const out = ent.method === 8 ? zlib.inflateRawSync(data) : ent.method === 0 ? data : null;
  if (!out) throw new Error('ZIP: unbekanntes Packverfahren ' + ent.method);
  if (out.length !== ent.usize) throw new Error('ZIP: Länge stimmt nicht');
  return out;
}

class Mirror {
  constructor(get, base = MIRROR) { this.get = get; this.base = base; this.names = null; this.sizes = null; this.dirs = new Map(); }
  async archives() { // Name -> Größe, aus archives.tsv (Name, Größe, SHA-256)
    if (!this.sizes) {
      const t = (await this.get(this.base + 'archives.tsv')).toString('utf8');
      this.sizes = new Map(t.split('\n').map(l => l.split('\t')).filter(c => c.length >= 2).map(c => [c[0], +c[1]]));
      this.names = new Set(this.sizes.keys());
    }
    return this.names;
  }
  /** Datei des Exports zur URL aus der Kopie (Buffer); wirft, wenn sie dort fehlt. */
  async fetch(url) {
    const p = exportPath(url);
    if (!p) throw new Error('keine Datei des Sefaria-Exports');
    if (p.direct) return this.get(this.base + 'archives/' + p.direct);
    const names = await this.archives();
    const z = p.zip ? (names.has(p.zip) ? p.zip : null) : archiveFor(p.path, names);
    if (!z) throw new Error('nicht in der Kopie: ' + p.path);
    const zurl = this.base + 'archives/' + encodeURIComponent(z);
    if (!this.dirs.has(z)) this.dirs.set(z, directory(this.get, zurl, this.sizes.get(z)).catch(e => { this.dirs.delete(z); throw e; }));
    const ent = (await this.dirs.get(z)).get(p.path);
    if (!ent) throw new Error('nicht in der Kopie: ' + p.path);
    return entry(this.get, zurl, ent);
  }
}

module.exports = { Mirror, handles, exportPath, topicPath, archiveFor, zname, directory, entry, MIRROR };
