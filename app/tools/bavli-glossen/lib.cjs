// Gemeinsame Regeln: Hauptwort eines Codes und Klasse (Wortart, bei Verben mit Stammgruppe) für die Glossentabelle
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ARAM = {q:'q', Q:'s', p:'p', a:'h', h:'h', e:'h', i:'N', P:'t', t:'t', w:'H'}; // aramäische Stämme → Gruppe des hebräischen Gegenstücks
const main = m => String(m || '').slice(1).split('/').filter(x => !/^S/.test(x)).pop() || '';
function cls(morph) {
  const M = main(morph); if (M[0] !== 'V') return M[0] === 'N' ? 'N' + (M[1] || '') : M[0] || '';
  let s = M[1] || 'x'; if (morph[0] === 'A') s = ARAM[s] || s;
  return M[2] === 's' && s === 'q' ? 's' : s;
}
function table() { // Zeilen „Grundform Klasse[,Klasse] Bedeutung“; spätere Dateien überschreiben frühere
  const T = {};
  for (const f of fs.readdirSync(__dirname).filter(f => /^glossen-\d+\.txt$/.test(f)).sort()) for (const l of fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n')) {
    if (!l.trim() || l[0] === '#') continue; const m = l.match(/^(\S+) (\S+) (.+)$/); if (!m) throw new Error(f + ': ' + l);
    for (const c of m[2].split(',')) T[m[1] + '|' + c] = m[3].trim();
  }
  return T;
}
module.exports = {main, cls, table};
