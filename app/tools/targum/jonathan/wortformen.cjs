'use strict';
// Belegte Formen des Targum Jonathan für die Wortkarten, aus der Wortbestimmung targum-jonathan-morph/<Buch>.js; gleiche Bauart wie targum-forms.js (tools/targum/forms.py).
// node tools/targum/jonathan/wortformen.cjs
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../../..'), TJ = require(path.join(root, 'targum-jonathan-forms.js'));
global.window = {};
const items = JSON.parse(fs.readFileSync(path.join(root, 'bundled/manifest.json'), 'utf8')).items, L = {}, B = []; let total = 0;
TJ.BOOKS.forEach((title, bi) => {
  require(path.join(root, TJ.file(title))); const D = window.TARGUM_JONATHAN_MORPH[title], entry = items.find(x => x.title === title && /^Targum Jonathan/.test(x.versionTitle));
  const words = JSON.parse(fs.readFileSync(path.join(root, 'bundled', entry.rel), 'utf8')).text.map(ch => ch.map(TJ.words));
  B.push([title, entry.versionTitle, 'Targum Jonathan', words.flat().length]);
  for (const p of TJ.parts(D)) {
    const id = TJ.lexId(p.lex), form = words[p.c][p.v][p.w].slice(p.at, p.at + p.len), e = L[id] || (L[id] = { lex: new Map(), rows: new Map() }), k = form + '\t' + p.tag;
    const lx = JSON.stringify([p.lex[0], p.lex[1], p.lex[4] || '', p.lex[2]]); e.lex.set(lx, (e.lex.get(lx) || 0) + 1);
    if (!e.rows.has(k)) e.rows.set(k, []); e.rows.get(k).push(bi * 1000000 + (p.c + 1) * 1000 + p.v + 1); total++;
  }
});
const out = { B, groups: [['Targum Jonathan', B.length]], L: {}, total };
for (const [id, e] of Object.entries(L)) out.L[id] = [JSON.parse([...e.lex].sort((a, b) => b[1] - a[1])[0][0]), [...e.rows].map(([k, refs]) => { let last = 0; return [...k.split('\t').map((x, i) => i ? 'J:' + x : x), refs.map(r => { const d = r - last; last = r; return d.toString(36); }).join('.')]; })];
fs.writeFileSync(path.join(root, 'targum-jonathan-wordforms.js'), '// Targum Jonathan: belegte Formen für die Wortkarten; erzeugt mit tools/targum/jonathan/wortformen.cjs aus targum-jonathan-morph/. Lexemnummern nach dem ETCBC Targum Corpus (CC BY-NC 4.0).\nwindow.TARGUM_JONATHAN_WORDFORMS=' + JSON.stringify(out) + ';\n');
console.log(total + ' Wortteile, ' + Object.keys(out.L).length + ' Lexeme');
