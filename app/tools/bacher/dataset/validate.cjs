#!/usr/bin/env node
'use strict';
// Checks the dataset: file hashes from manifest.json, the shape of every text, the counts in data/index.json,
// that every citation row and every sage link points to an existing passage.
// Usage: node scripts/validate.cjs   (from the repository root; Node.js 18+)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f));
const manifest = JSON.parse(read('manifest.json')), index = JSON.parse(read('data/index.json'));
const errors = [];
const fail = m => { if (errors.length < 50) errors.push(m); else if (errors.length === 50) errors.push('…'); };

for (const [f, h] of Object.entries(manifest.files)) {
  if (!fs.existsSync(path.join(ROOT, f))) { fail('missing ' + f); continue; }
  if (crypto.createHash('sha256').update(read(f)).digest('hex') !== h) fail('hash differs: ' + f);
}
const has = (book, ref) => { const [s, p] = ref.split(':').map(Number); const sec = book.text[s - 1]; return !!(sec && (p ? (Array.isArray(sec) ? sec[p - 1] != null : p === 1) : true)); };
const books = {};
let passages = 0;
for (const w of index.works) {
  if (!w.files.text) continue;
  const book = books[w.title] = JSON.parse(read(w.files.json));
  if (!Array.isArray(book.text) || book.text.length !== w.sections) fail(`${w.id}: section count`);
  const n = book.text.flat().filter(Boolean).length;
  if (n !== w.passages) fail(`${w.id}: passage count ${n} ≠ ${w.passages}`);
  const txt = read(w.files.text).toString().match(/^\[\d+:\d+\]$/gm) || [];
  if (txt.length !== n) fail(`${w.id}: plain text has ${txt.length} passages`);
  passages += n;
  if (w.files.citations) {
    const rows = read(w.files.citations).toString().split('\n').filter(Boolean).slice(1);
    if (rows.length !== w.citationRows) fail(`${w.id}: citation rows`);
    for (const r of rows) { const [p, t] = r.split('\t'); if (!t || !has(book, p)) fail(`${w.id}: bad citation row ${r}`); }
  }
}
const rabbis = JSON.parse(read('data/rabbis.json'));
for (const p of rabbis.people) for (const c of p.chapters) {
  if (!books[c.work]) fail(`rabbi ${p.name}: unknown work ${c.work}`);
  else if (!has(books[c.work], c.ref)) fail(`rabbi ${p.name}: ${c.work} ${c.ref}`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`ok – ${index.works.length} parts, ${passages} passages, ${rabbis.people.length} sages, ${Object.keys(manifest.files).length} files checked`);
