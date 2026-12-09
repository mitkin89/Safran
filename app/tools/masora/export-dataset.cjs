#!/usr/bin/env node
'use strict';
// Exports Safran's Corpus Masoreticum import (BIMA text projection, German working translations, MT word links)
// as a stand-alone open dataset in plain JSON/TSV, e.g. for a separate GitHub repository with a Zenodo DOI.
// Usage (from app/): node tools/masora/export-dataset.cjs /path/to/output [--version 1.0.0]
// The output directory receives data/, reports/, scripts/, manifest.json and the files from tools/masora/dataset/.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');

const APP = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--version');
const version = args.includes('--version') ? args[args.indexOf('--version') + 1] : '1.0.0';
if (!out) { console.error('usage: node tools/masora/export-dataset.cjs <output-dir> [--version x.y.z]'); process.exit(2); }
const OUT = path.resolve(out);

const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');
const rel = f => path.relative(APP, f).split(path.sep).join('/');
const inputs = {};
function load(file) { // evaluates Safran's generated data module (trusted, committed checkout)
  const abs = path.join(APP, file); inputs[rel(abs)] = sha(fs.readFileSync(abs));
  delete require.cache[require.resolve(abs)]; return require(abs);
}
const written = {};
function write(file, data) {
  const abs = path.join(OUT, file); fs.mkdirSync(path.dirname(abs), { recursive: true });
  const buf = Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 1) + '\n');
  fs.writeFileSync(abs, buf); written[file] = sha(buf);
}
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').replace(/\.$/, '');

const index = load('masora-index.js');
const trIndex = load('masora-translations/index.js');
const trNotes = {};
for (const b of trIndex.batches) Object.assign(trNotes, load(b.file).notes);
const wordLinks = load('masora-word-links.js');

let commit = null;
try { commit = cp.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: APP }).toString().trim(); } catch { /* not a git checkout */ }
try { if (cp.execFileSync('git', ['status', '--porcelain', '--', '.'], { cwd: APP }).toString().split('\n').some(l => /masora/.test(l))) console.warn('warning: uncommitted Masora changes in the Safran checkout'); } catch { /* ignore */ }

fs.rmSync(path.join(OUT, 'data'), { recursive: true, force: true });
fs.rmSync(path.join(OUT, 'reports'), { recursive: true, force: true });

const TSV_COLS = ['manuscript', 'page', 'page_url', 'page_chapters', 'context_uuid', 'type', 'label', 'reading_n', 'reading_uuid', 'hebrew', 'references', 'german', 'status', 'uncertain', 'method', 'quotation_edition'];
const tsvCell = v => String(v ?? '').replace(/[\t\r\n]+/g, ' ');
const tsv = [TSV_COLS.join('\t')];
const manuscripts = [], seenSlugs = new Set();
let nNotes = 0, nReadings = 0, nTranslated = 0, missingTr = 0;

for (const m of index.manuscripts) {
  const data = load(m.file);
  let s = slug(m.label); while (seenSlugs.has(s)) s += '_'; seenSlugs.add(s);
  write(`data/manuscripts/${s}.json`, data);
  const tr = {};
  for (const p of data.pages) for (const c of p.contexts || []) {
    if (!['mp', 'mm', 'mf'].includes(c.type)) continue;
    const t = trNotes[c.uuid];
    if (t) tr[c.uuid] = t;
    const readings = c.readings || [];
    if (!readings.some(r => (r.text || '').trim())) continue;
    nNotes++; if (!t) missingTr++;
    const byUuid = new Map((t ? t.readings : []).map(r => [r.uuid, r]));
    for (const r of readings) {
      nReadings++;
      const g = byUuid.get(r.uuid); if (g) nTranslated++;
      tsv.push([m.label, p.label, p.url, (p.chapters || []).join('; '), c.uuid, c.type, c.label, r.n, r.uuid, r.text,
        (r.references || []).map(x => x.label).join('; '), g && g.de, g && g.status, g && (g.uncertain || []).join('; '), g && g.method, g && g.edition].map(tsvCell).join('\t'));
    }
  }
  write(`data/translations-de/${s}.json`, { schema: 1, manuscript: data.id, label: data.label, language: 'de', status: trIndex.status, notes: tr });
  manuscripts.push({ id: m.id, label: m.label, file: `data/manuscripts/${s}.json`, translations: `data/translations-de/${s}.json`, pages: m.pages, contexts: m.contexts, translatedNotes: Object.keys(tr).length });
}
write('data/notes.tsv', tsv.join('\n') + '\n');

const idx = { ...index, manuscripts: index.manuscripts.map(m => ({ ...m, file: manuscripts.find(x => x.id === m.id).file, sha256: undefined, safranFile: m.file, safranSha256: m.sha256 })) };
write('data/index.json', idx);
const tr = { ...trIndex }; delete tr.batches; tr.files = manuscripts.map(m => m.translations);
write('data/translations-de/index.json', tr);
write('data/word-links.json', wordLinks);
for (const f of ['import-report.json', 'word-links-audit.json', 'citation-audit.json']) {
  const abs = path.join(APP, 'tools/masora', f); inputs[rel(abs)] = sha(fs.readFileSync(abs));
  write(`reports/${f}`, fs.readFileSync(abs, 'utf8'));
}
// scripts: retrieval/build/audit tools from Safran (MIT), for reference and reproduction
for (const f of ['fetch.py', 'build.py', 'build-translations.js', 'build-word-links.js', 'audit-locations.js', 'audit-explanations.js', 'export-dataset.cjs'])
  write(`scripts/${f}`, fs.readFileSync(path.join(__dirname, f), 'utf8'));
write('scripts/validate.cjs', fs.readFileSync(path.join(__dirname, 'dataset/validate.cjs'), 'utf8'));
// static repository files (README, LICENSE, CITATION …), with version substituted
const tpl = path.join(__dirname, 'dataset');
for (const f of fs.readdirSync(tpl, { withFileTypes: true })) {
  if (!f.isFile() || f.name === 'validate.cjs') continue;
  const name = f.name === 'zenodo.json' ? '.zenodo.json' : f.name === 'gitattributes' ? '.gitattributes' : f.name;
  fs.writeFileSync(path.join(OUT, name), fs.readFileSync(path.join(tpl, f.name), 'utf8').replace(/\{\{VERSION\}\}/g, version).replace(/\{\{DATE\}\}/g, new Date().toISOString().slice(0, 10)));
}

const manifest = {
  version, exported: new Date().toISOString().slice(0, 10), source: 'https://github.com/mitkin89/Safran', commit,
  bima: index.source, counts: { manuscripts: manuscripts.length, pages: index.counts.pages, masoraNotes: nNotes, masoraReadings: nReadings, readingsWithGerman: nTranslated, notesWithoutTranslation: missingTr, translation: trIndex.counts },
  manuscripts, inputs, files: written,
};
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`${manuscripts.length} manuscripts, ${nNotes} notes, ${nReadings} readings (${nTranslated} with German) → ${OUT}`);
