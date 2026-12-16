// Prüfliste: Stellen im Jeruschalmi, an denen Safrans Grundform und die von Maʾagarim wirklich verschieden sind
// (nicht nur ה/י am Ende oder Voll-/Mangelschreibung – die gelten im Wort-Popup als dieselbe Grundform).
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
global.window = {};
const fold = s => String(s || '').normalize('NFD').replace(/\(.*?\)/g, '').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const same = (a, b) => a === b || (a.length >= 3 && a.slice(0, -1) === b.slice(0, -1) && /[הי]$/.test(a) && /[הי]$/.test(b)) || (Math.min(a.length, b.length) >= 3 && a.replace(/[וי]/g, '') === b.replace(/[וי]/g, ''));
for (const f of fs.readdirSync(path.join(ROOT, 'yerushalmi-context'))) if (fs.existsSync(path.join(ROOT, 'yerushalmi-maagarim', f))) { require(path.join(ROOT, 'yerushalmi-context', f)); require(path.join(ROOT, 'yerushalmi-maagarim', f)); }
const pairs = new Map(); let tot = 0, diff = 0;
for (const [t, C] of Object.entries(window.YERUSHALMI_CONTEXT)) { const M = window.YERUSHALMI_BOOKS[t]; if (!M) continue;
  for (const [k, list] of Object.entries(C.units)) { const mu = M.units[k]; if (!mu) continue;
    for (const [tok, ri] of mu[2]) { const ci = list[tok]; if (ci == null) continue; const ours = C.readings[ci]?.[1], mr = M.readings[ri]; if (!ours || !mr || mr[3]) continue;
      const ml = mr[1]?.[0]?.[0]; if (!ml) continue; tot++;
      const a = ours.split('/').map(fold), b = fold(String(ml).split(/[\s[(]/)[0]); if (a.some(x => same(x, b))) continue; diff++;
      const key = ours + '\t' + String(ml).split(/[\s[(]/)[0]; const e = pairs.get(key) || pairs.set(key, { n: 0, at: [] }).get(key); e.n++; if (e.at.length < 3) e.at.push(t.replace(/^Jerusalem Talmud /, '') + ' ' + k + '#' + tok); } } }
const out = ['# Jeruschalmi: Safrans Grundform ≠ Maʾagarim an derselben Stelle (' + diff + ' von ' + tot + ' Stellen). Spalten: Safran, Maʾagarim, Anzahl, Beispiele', 'Safran\tMaʾagarim\tAnzahl\tBeispiele',
  ...[...pairs].sort((x, y) => y[1].n - x[1].n).map(([k, e]) => k + '\t' + e.n + '\t' + e.at.join('; '))];
fs.writeFileSync(path.join(__dirname, 'yerushalmi-abweichungen.tsv'), out.join('\n') + '\n');
console.log({ tot, diff, pairs: pairs.size });
