#!/usr/bin/env node
// Berichtigungen an den TIPNR-Daten.
// 1 Chronik 12: TIPNR nennt für jeden Namen dieses Kapitels nur den ganzen Abschnitt („1Ch.12.4–38“); übernommen war deshalb jeder Name in jedem Vers
// („Jirmejahu, 38 Verse“). Hier zählt nur der Vers, in dem der Name im hebräischen Text steht (aleppo-il). Gleichnamige sind nach der Reihenfolge im Text verteilt.
// Läuft am Ende von build.cjs; einzeln: node tools/tipnr/korrektur.cjs
'use strict';
const fs = require('fs'), path = require('path'), APP = path.join(__dirname, '../..');
const EINZELN = { 1371: [5], 1372: [11], 1370: [14], 1494: [5], 1495: [13], 1552: [5], 1553: [21], 1554: [21], 2613: [8], 700: [21], 87: [21], 1387: [6], 1168: [4], 1963: [10] }; // Person → Verse (abweichende Schreibung oder mehrere dieses Namens)
const NAME = { 1370: 'Jeremiah', 1371: 'Jeremiah', 1372: 'Jeremiah', 1494: 'Johanan', 1495: 'Johanan', 1552: 'Jozabad', 1553: 'Jozabad', 1554: 'Jozabad', 2613: 'Zebadiah', 700: 'Elihu', 87: 'Adnah', 1387: 'Jerimoth', 1168: 'Ishmaiah', 1963: 'Obadiah' };
const FORMEN = { 1732: ['דוד', 'דויד'], 1144: ['בנימין', 'בנימן'], 2074: ['זבולן', 'זבולון', 'זבלון'] };
const c = s => s.replace(/[^א-ת]/g, '');
function korrigiere(T) {
  const w = {}; new Function('window', fs.readFileSync(path.join(APP, 'aleppo-il/I_Chronicles.js'), 'utf8'))(w);
  const text = w.ALEPPO_IL['I Chronicles'].verses, R = T.r['I Chronicles'], wer = new Map();
  for (const i in EINZELN) if (T.p[i]?.[0][0][1] !== NAME[i]) throw new Error('Person ' + i + ' ist nicht mehr ' + NAME[i] + ': EINZELN anpassen');
  for (let v = 4; v <= 41; v++) for (const [s, i] of R['12:' + v] || []) if (!wer.has(s + '|' + i)) wer.set(s + '|' + i, [s, i]);
  const woerter = v => text['12:' + v].flat(9).filter(x => typeof x === 'string').flatMap(x => x.split(/[־\s]/)).map(c);
  const neu = {}; for (let v = 4; v <= 41; v++) neu[v] = [];
  for (const [s, i] of wer.values()) {
    const f = FORMEN[s] || T.p[i][0].filter(x => x[2] === s).map(x => c(x[0])), re = new RegExp('^[ובלמכהש]{0,3}(' + f.join('|') + ')$');
    const verse = EINZELN[i] || Object.keys(neu).map(Number).filter(v => woerter(v).some(x => re.test(x)));
    if (!verse.length) throw new Error('kein Vers für ' + T.p[i][0][0][1]);
    for (const v of verse) neu[v].push([s, i]);
  }
  for (const v in neu) if (neu[v].length) R['12:' + v] = neu[v].sort((a, b) => a[0] - b[0] || a[1] - b[1]); else delete R['12:' + v];
  const n = new Map(); for (const b in T.r) for (const cv in T.r[b]) for (const i of new Set(T.r[b][cv].map(x => x[1]))) n.set(i, (n.get(i) || 0) + 1);
  for (const [, i] of wer.values()) T.p[i][6] = n.get(i) || 0;
  // Rachaw als Frau Salmons und Mutter des Boas steht nur im Neuen Testament (Matthäus 1,5), nicht im Tanach
  const nr = n => T.p.findIndex(p => p[0][0][1] === n), [ra, sa, bo] = [nr('Rahab'), nr('Salmon'), nr('Boaz')], ohne = (i, j) => { for (const k of [2, 3, 4, 5]) T.p[i][k] = T.p[i][k].filter(x => (Array.isArray(x) ? x[0] : x) !== j); };
  ohne(ra, sa); ohne(sa, ra); ohne(ra, bo); ohne(bo, ra);
  return T;
}
module.exports = { korrigiere };
if (require.main === module) {
  const f = path.join(APP, 'tipnr-data.js'), w = {}; new Function('window', fs.readFileSync(f, 'utf8'))(w);
  fs.writeFileSync(f, 'window.TIPNR=' + JSON.stringify(korrigiere(w.TIPNR)) + ';\n');
}
