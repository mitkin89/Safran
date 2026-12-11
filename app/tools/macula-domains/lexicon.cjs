'use strict';
// Per word (MACULA Strong number) the SDBH categories it carries in the Tanakh, from domains/<Buch>.js:
// the finest category of each occurrence, with counts. Output domains/lexicon.js (CC BY-SA 4.0 like the source).
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const dir = path.join(__dirname, '../../domains'), ctx = {window: {}};
for (const f of fs.readdirSync(dir).filter(f => f !== 'labels.js' && f !== 'lexicon.js')) vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
const finest = cs => cs.filter(c => !cs.some(d => d !== c && d.startsWith(c))).sort((a, b) => b.length - a.length)[0];
const by = {};
for (const D of Object.values(ctx.window.SDBH_DOM)) for (const words of Object.values(D.ch)) for (const list of Object.values(words)) {
  const strong = list[list.length - 1], code = finest(list.slice(0, -1).map(i => D.codes[i]));
  if (!code) continue;
  const m = by[strong] ||= {}; m[code] = (m[code] || 0) + 1;
}
const out = {};
for (const [strong, m] of Object.entries(by).sort()) out[strong] = Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
fs.writeFileSync(path.join(dir, 'lexicon.js'), '// SDBH-Kategorien je Wort aus MACULA Hebrew (Semantic Dictionary of Biblical Hebrew, © United Bible Societies, CC BY-SA 4.0); erzeugt von tools/macula-domains/lexicon.cjs. Diese Datei steht unter CC BY-SA 4.0.\nwindow.SDBH_LEXICON=' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out).length, 'words');
