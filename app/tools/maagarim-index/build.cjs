// Rebuild after changing any Academy word alignments. Keep the index separate
// from the reader so opening a single passage does not load a concordance.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const app = path.resolve(__dirname, '../..');
const output = path.join(app, 'maagarim-index');
const books = [], units = [], checks = [], entries = new Map(), roots = new Map();
const corpora = ['yerushalmi', 'mishneh-torah', 'midrash-rabbah', 'halakhic-midrash',
  'aggadic-midrash', 'minor-tractates', 'other-hebrew', 'bavli', 'supplement', 'qumran'];
for (const corpus of corpora) {
  const dir = path.join(app, corpus + '-maagarim');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
  for (const file of files) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8');
    const book = JSON.parse(source.slice(source.indexOf('{"title":')).trim().replace(/;$/, ''));
    const [work, mm] = book.passages[0];
    const meta = {corpus, title: book.title, work, section: Number(mm.slice(0, 3)), words: 0};
    const b = books.push(meta) - 1;
    for (const [address, [size, checksum, records, start]] of Object.entries(book.units)) {
      meta.words += size - (start || 0);
      if (!records.length) continue;
      const unit = units.push([b, ...JSON.parse(address)]) - 1;
      // Match the reader's tokenization before displaying a local excerpt.
      checks.push(start ? [size, checksum, start] : [size, checksum]);
      for (const [i, reading] of records) {
        const [word, analyses] = book.readings[reading];
        for (const [label, code, root] of analyses) {
          if (!(Number(code) > 0) || label === '?') continue;
          if (!entries.has(code)) entries.set(code, new Map());
          const groups = entries.get(code);
          if (!groups.has(label)) groups.set(label, new Map());
          const forms = groups.get(label);
          if (!forms.has(word)) forms.set(word, []);
          forms.get(word).push(unit, i);
          if (root) {
            if (!roots.has(root)) roots.set(root, new Set());
            roots.get(root).add(code);
          }
        }
      }
    }
  }
}
fs.mkdirSync(output, {recursive:true});
const chunks = Array.from({length:64}, () => ({}));
for (const [code, groups] of entries) {
  chunks[code % chunks.length][code] = Array.from(groups, ([label, forms]) => [label, Object.fromEntries(forms)]);
}
function write(file, key, data) {
  fs.writeFileSync(path.join(output, file + '.js'),
    'window.MAAGARIM_INDEX ??= {};\nwindow.MAAGARIM_INDEX[' + JSON.stringify(key) + '] = ' + JSON.stringify(data) + ';\n');
}
write('catalog', 'catalog', {books, units, checks, chunks:chunks.length,
  roots:Object.fromEntries(Array.from(roots, ([key, codes]) => [key, [...codes]]))});
chunks.forEach((chunk, n) => write(n, n, chunk));
console.log(books.length, 'works,', units.length, 'passages,', entries.size, 'entries');
