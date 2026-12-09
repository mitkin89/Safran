// Prüft questions-de-voll.tsv: IDs existieren in questions.json, keine Dubletten, genau 2 Spalten.
const fs = require('fs'), path = require('path');
const Q = require('./questions.json'); const ids = new Set((Array.isArray(Q) ? Q : Object.values(Q).flat()).map(q => q.id || q[0]));
const L = fs.readFileSync(path.join(__dirname, 'questions-de-voll.tsv'), 'utf8').split('\n').filter(Boolean);
const seen = new Set(); let bad = [];
for (const l of L) { const p = l.split('\t'); if (p.length !== 2) bad.push('cols:' + p[0]); if (!ids.has(p[0])) bad.push('unknown:' + p[0]); if (seen.has(p[0])) bad.push('dupe:' + p[0]); seen.add(p[0]); }
console.log(L.length, 'Zeilen;', bad.length ? bad.join(' ') : 'ok');
