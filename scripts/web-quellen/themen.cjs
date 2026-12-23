// Holt Sefarias Themen mit demselben Code wie die App (topics.js). Aufruf: node themen.cjs <leerer Ordner>; danach zu themen.json.gz
// zusammenfassen: { index, t: { Thema: Inhalt }, b: { Buch: { "Kap:Vers": [Themen] } } }, ohne die Themen in OHNE und Verweise darauf.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execFile } = require('child_process'), { TopicStore } = require('../../app/topics.js');
const OUT = path.resolve(process.argv[2]), OHNE = new Set(['jesus', 'christianity', 'crucifying']);
const get = u => new Promise((ok, no) => execFile('curl', ['-sf', '-m', '60', '--compressed', u], { maxBuffer: 1 << 28, encoding: 'buffer' }, (e, o) => e ? no(e) : ok(o)));
new TopicStore(OUT, get).build({ onProgress: p => { if (p.file % 500 === 0) console.log(p.file, p.total, p.phase); } }).then(r => {
  console.log(r); const D = path.join(OUT, 'topics'), J = p => JSON.parse(fs.readFileSync(path.join(D, p), 'utf8')), all = d => fs.readdirSync(path.join(D, d)).sort().map(f => [f.slice(0, -5), J(d + '/' + f)]);
  const index = J('index.json').filter(x => !OHNE.has(x.s)), t = Object.fromEntries(all('t').filter(([k]) => !OHNE.has(k)).map(([k, v]) => [k, { ...v, links: Object.fromEntries(Object.entries(v.links).map(([a, l]) => [a, l.filter(x => !OHNE.has(x.t))])) }]));
  const b = Object.fromEntries(all('by_book').map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([c, l]) => [c, l.filter(x => !OHNE.has(x))]))]));
  fs.writeFileSync(path.join(__dirname, 'themen.json.gz'), zlib.gzipSync(JSON.stringify({ index, t, b }), { level: 9 }));
});
