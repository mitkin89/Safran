// Kautzsch je griechischem Vers (Rahlfs) aus der geprüften Versabgleichung (maccabees-alignment.js), so wie der Leser ihn zeigt.
// node makkabaeer.js "Makkabäer I" → JSON [Kapitel][Vers] = [griechisch, deutsch] (HTML)
'use strict';
const crypto = require('node:crypto'), app = '../../../', A = require(app + 'maccabees-alignment'), data = require(app + 'maccabees-alignment-data'), R = require(app + 'reader');
module.exports = title => {
  const docs = [1, 0].map(f => { const s = data.books[title].sources.find(x => x.family === f), d = require(app + 'bundled/' + s.rel); return { ...d, entry: { title: s.title }, textHash: crypto.createHash('sha256').update(JSON.stringify(d.text)).digest('hex') }; });
  return data.books[title].chapters.map((_, c) => A.verseRows({ title }, docs, docs.map(d => R.flattenNode(d.text[c] || [])), [c]).map(r => r.cells.map(x => x?.html || '')));
};
if (require.main === module) process.stdout.write(JSON.stringify(module.exports(process.argv[2])));
