#!/usr/bin/env node
'use strict';
// Exportiert Safrans Bacher-Transkriptionen (Agada-Werke, Terminologie, Tradition und Tradenten, Bibelstellenregister,
// Register) als eigenständigen offenen Datensatz (JSON, Klartext, TSV) – z. B. für ein eigenes GitHub-Repository mit Zenodo-DOI.
// Aufruf (in app/): node tools/bacher/export-dataset.cjs <Zielordner> [--version 1.0.0]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), zlib = require('zlib');

const APP = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--version');
const version = args.includes('--version') ? args[args.indexOf('--version') + 1] : '1.0.0';
if (!out) { console.error('usage: node tools/bacher/export-dataset.cjs <output-dir> [--version x.y.z]'); process.exit(2); }
const OUT = path.resolve(out);
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');
const inputs = {}, written = {};
const read = rel => { const buf = fs.readFileSync(path.join(APP, rel)); inputs[rel] = sha(buf); return buf; };
function write(file, data) {
  const abs = path.join(OUT, file); fs.mkdirSync(path.dirname(abs), { recursive: true });
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 1) + '\n');
  fs.writeFileSync(abs, buf); written[file] = sha(buf);
}

// Werke (Reihenfolge wie in tools/bacher/bundled.py) und ihre Kurznamen im Datensatz
const WORKS = [
  ['Agada der Tannaiten', 'agada-der-tannaiten'],
  ['Agada der palästinensischen Amoräer', 'agada-der-palaestinensischen-amoraeer'],
  ['Agada der babylonischen Amoräer', 'agada-der-babylonischen-amoraeer'],
  ['Agada der Gelehrten', 'agada-der-gelehrten'],
  ['Agada der Tannaiten und Amoräer, Bibelstellenregister', 'bibelstellenregister'],
  ['Exegetische Terminologie der jüdischen Traditionsliteratur', 'exegetische-terminologie'],
  ['Tradition und Tradenten', 'tradition-und-tradenten'],
  ['Register zu Bachers Agada-Werken', 'register-zu-den-agada-werken'],
];
const manifest = JSON.parse(read('bundled/manifest.json'));

// HTML → Klartext: Fußnoten als [Anm.: …], Zeilenumbrüche erhalten, Seitenzeichen [S. n] bleiben
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
function plain(html) {
  return String(html || '')
    .replace(/<sup[^>]*class="footnote-marker"[^>]*>(.*?)<\/sup>\s*<i class="footnote">([\s\S]*?)<\/i>/g, (m, n, t) => ` [Anm. ${plain(n).trim() || '*'}: ${plain(t).trim()}]`)
    .replace(/<i class="footnote">([\s\S]*?)<\/i>/g, (m, t) => ` [Anm.: ${plain(t).trim()}]`)
    .replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|div|li|tr)>/g, '\n')
    .replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, e => ENT[e] || e)
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();
}
const linkCount = html => (String(html).match(/data-sref="/g) || []).length;

for (const d of ['data', 'reports', 'scripts']) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
const catalogue = [];
for (const [title, slug] of WORKS) {
  const item = manifest.items.find(x => x.title === title && x.kind === 'de');
  if (!item) { console.warn('fehlt im Manifest:', title); continue; }
  const book = JSON.parse(read('bundled/' + item.rel));
  write(`data/texts/${slug}.json`, book);
  // Klartext mit Abschnitts- und Absatznummern
  const lines = [`# ${book.versionTitle}`, '', ...(book.versionNotes ? [book.versionNotes, ''] : [])];
  let segs = 0, notes = 0, refs = 0;
  book.text.forEach((sec, si) => (Array.isArray(sec) ? sec : [sec]).forEach((seg, pi) => {
    if (!seg) return; segs++; notes += (String(seg).match(/class="footnote"/g) || []).length; refs += linkCount(seg);
    lines.push(`[${si + 1}:${pi + 1}]`, plain(seg), '');
  }));
  write(`data/texts/${slug}.txt`, lines.join('\n') + '\n');
  // Stellenverweise (Bibel, Mischna, Talmud, Midrasch …) aus Safrans Verknüpfungsdatei
  let nLinks = 0;
  const lf = path.join(APP, 'bundled/links', title + '.tsv');
  if (fs.existsSync(lf)) {
    const rows = read('bundled/links/' + title + '.tsv').toString().split('\n').filter(Boolean);
    nLinks = rows.length;
    write(`data/citations/${slug}.tsv`, ['passage\ttarget\ttype\tcategory', ...rows.map(r => r.replace(/\r/g, ''))].join('\n') + '\n');
  }
  catalogue.push({ id: slug, title, heTitle: book.heTitle, versionTitle: book.versionTitle, source: book.versionSource, license: book.license,
    sections: book.text.length, passages: segs, footnotes: notes, inlineReferences: refs, citationRows: nLinks,
    files: { json: `data/texts/${slug}.json`, text: `data/texts/${slug}.txt`, ...(nLinks ? { citations: `data/citations/${slug}.tsv` } : {}) } });
}

// Gelehrte: Guttmanns Namenregister → Bachers Kapitel (bacher-rabbis-data.js)
{
  const src = read('bacher-rabbis-data.js').toString(), w = {}; new Function('window', src)(w); const R = w.BACHER_RABBIS;
  const people = R.p.map((p, i) => ({ id: i, name: p[0], type: p[1], chapters: p[2].map(([ref, label]) => { const m = ref.match(/^(.*) (\d+(?::\d+)?)$/) || [, ref, '']; return { work: m[1], ref: m[2], volume: label }; }), hebrew: [] }));
  for (const [he, i] of R.he) people[i].hebrew.push(he);
  write('data/rabbis.json', { note: 'Gelehrte nach Guttmanns Namenregister zu Bachers Agada-Werken, mit Bachers Kapitel(n); work = Werktitel wie in data/index.json, ref = Abschnitt:Absatz in dessen data/texts/<id>.json.', people });
  write('data/rabbis.tsv', ['id\tname\ttype\thebrew\tchapters', ...people.map(p => [p.id, p.name, p.type, p.hebrew.join(' | '), p.chapters.map(c => `${c.work} ${c.ref} (${c.volume})`).join(' | ')].join('\t'))].join('\n') + '\n');
  catalogue.push({ id: 'rabbis', title: 'Gelehrte → Bachers Kapitel', people: people.length, files: { json: 'data/rabbis.json', tsv: 'data/rabbis.tsv' } });
}

// Exegetische Terminologie als Wörterbuch (Stichwort → Artikel)
{
  const dm = JSON.parse(read('bundled/dict/manifest.json'));
  const entry = (dm.items || dm.dicts || dm).find(x => /Bacher/.test(x.name || ''));
  if (entry) {
    const d = JSON.parse(zlib.gunzipSync(read(`bundled/dict/${entry.id}.json.gz`)));
    const entries = d.heads.map((h, i) => ({ heads: h, html: d.html[i], text: plain(d.html[i]) }));
    write('data/terminology-dictionary.json', { name: d.name, indexLang: d.indexLang, contentsLang: d.contentsLang, entries });
    catalogue.push({ id: 'terminology-dictionary', title: d.name, entries: entries.length, files: { json: 'data/terminology-dictionary.json' } });
  }
}

// Porträt Wilhelm Bachers, unverändert aus Safran (Link auf die Fassung im letzten Commit, der es geändert hat)
{
  const img = read('portraits/bacher.jpg');
  write('portraits/bacher.jpg', img);
  let rev = 'main';
  try { rev = cp.execFileSync('git', ['log', '-1', '--format=%H', '--', 'portraits/bacher.jpg'], { cwd: APP }).toString().trim() || 'main'; } catch { /* kein Git-Checkout */ }
  write('portraits/README.md', `# Portrait / Porträt

Original image file copied without modification from the portraits bundled with
[Safran](https://github.com/mitkin89/Safran/tree/${rev}/app/portraits).
The source link below identifies the exact image version used.

- **Wilhelm Bacher (1850–1913)**: [bacher.jpg](https://github.com/mitkin89/Safran/blob/${rev}/app/portraits/bacher.jpg)
`);
}

// Prüfbericht und Skripte
if (fs.existsSync(path.join(APP, 'tools/bacher/check-report.md'))) write('reports/check-report.md', read('tools/bacher/check-report.md').toString());
for (const f of fs.readdirSync(__dirname).filter(f => /\.(py|cjs)$/.test(f))) write(`scripts/${f}`, fs.readFileSync(path.join(__dirname, f), 'utf8'));
write('scripts/validate.cjs', fs.readFileSync(path.join(__dirname, 'dataset/validate.cjs'), 'utf8'));
write('data/index.json', { version, works: catalogue });
// feste Dateien (README, LICENSE, CITATION …) mit Version und Datum
const date = new Date().toISOString().slice(0, 10);
for (const f of fs.readdirSync(path.join(__dirname, 'dataset')).filter(f => f !== 'validate.cjs')) {
  const name = f === 'gitattributes' ? '.gitattributes' : f;
  fs.writeFileSync(path.join(OUT, name), fs.readFileSync(path.join(__dirname, 'dataset', f), 'utf8').replace(/\{\{VERSION\}\}/g, version).replace(/\{\{DATE\}\}/g, date));
}
let commit = null;
try { commit = cp.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: APP }).toString().trim(); } catch { /* kein Git-Checkout */ }
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ dataset: 'Wilhelm Bacher – Transkriptionen aus Safran', version, date, safranCommit: commit, inputs, files: written }, null, 1) + '\n');
console.log('Werke:', catalogue.map(c => `${c.id} (${c.passages ?? c.people ?? c.entries})`).join(', '));
console.log('Dateien:', Object.keys(written).length, '→', OUT);
