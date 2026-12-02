// Ortsliste der Karte (OpenBible, ToposText/Josephus, ALMA) als JSON [[Name, Länge, Breite], …]
const fs = require('fs'), path = require('path'); global.window = {};
for (const f of ['places', 'josephus', 'alma']) eval(fs.readFileSync(path.join(__dirname, '../../map/' + f + '.js'), 'utf8'));
const out = window.BMAP.places.map(p => [p[0], p[2], p[3]]);
for (const w of window.BMJOS || []) for (const p of w.places) out.push([p[0], p[2], p[3]]);
for (const w of [].concat(window.BMALMA || [])) for (const p of (w.places || [])) out.push([p[0], p[2], p[3]]);
fs.writeFileSync(process.argv[2], JSON.stringify(out));
