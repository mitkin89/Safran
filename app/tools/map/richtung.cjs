#!/usr/bin/env node
'use strict';
// Richtung der Wege in map/routes.js: Die Quelle (UBS) speichert Linien nur in Zeichenrichtung. Hier steht nach der Bibelstelle, welche Linie umgekehrt
// gehört (UM) und bei welcher der Text keine Richtung hergibt (OHNE: keine Pfeile). Nummern wie auf der Karte, ab 1. Nach build_routes.py: node tools/map/richtung.cjs
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', '..', 'map', 'routes.js');
const UM = {
  '001': [1], '003': [1], '004': [1], '005': [1], '016': [1], '018': [2], '019': [1], '023': [1], '025': [3], '027': [1], '033': [1], '034': [1], '035': [1], '040': [1],
  '054': [1], '055': [1], '056': [1], '057': [1], '060': [1], '062': [7], '089': [7], '096': [4], 100: [1, 2], '100x': [1, 2], 101: [1], 104: [1], 108: [1], 114: [1, 3], 116: [1, 2],
  122: [2, 8], 130: [3], 131: [1], 132: [1], 133: [3], 135: [1, 2, 5], 138: [4], 139: [1], 142: [6], 144: [2, 3, 4], 146: [1], 148: [4], 155: [1, 4],
};
const OHNE = {
  '013': [1, 2, 3], '015': [2, 3], '018': [3], '020': [1], '024': [1, 2], '025': [1, 2], '046': [1], '050': [1, 2, 3], '061': [2, 3, 4], '062': [3, 8, 9], '064': [1, 3, 5], '066': [2], '068': [1, 2, 4], '069': [3, 4, 5, 10, 12, 13],
  '070': [2, 3], '071': [2, 3, 4, 5, 6, 7], '072': [2, 3, 5, 6], '081': [1], '083': [2], '084': [1, 4, 5, 6, 7], '085': [4, 5], '086': [1], '087': [1, 2, 3], '089': [9], '090': [4], '091': [5, 6], '092': [3], '094': [1, 2, 4, 5, 7, 8],
  '095': [1, 2, 5, 6, 7, 8], '096': [2], '099': [1], 101: [2], 102: [1, 2, 3, 4, 5, 6], 105: [3], 106: [1, 2], '107b': [1], 111: [2, 3, 5, 6, 7], 112: [5, 6], 114: [2], 118: [2, 3, 4], 119: [1, 2], 121: [1, 3, 4], 122: [1, 7], 123: [1],
  124: [1, 2, 3, 4, 5, 6, 7, 8], 126: [1, 2, 3], 127: [1, 4, 5], 130: [1, 4], 131: [2, 5], 132: [2], 133: [2], 134: [1, 2, 3, 4], 135: [3], 136: [1, 2, 3], 137: [1, 3], 138: [1, 3], 139: [2, 3, 4, 5, 6, 8, 9, 10], 142: [1, 3], 143: [1, 2, 3, 4, 5, 6],
  144: [1], 145: [4], 147: [1], 148: [1], 150: [2, 5], '151g': [2],
};
module.exports = { UM, OHNE };
if (require.main === module) {
  const w = {}, t = fs.readFileSync(F, 'utf8'); new Function('window', t)(w); let um = 0, ohne = 0;
  for (const tab of [UM, OHNE]) for (const id in tab) { const r = w.BROUTES.find(x => x.id === id); if (!r || tab[id].some(n => !r.lines[n - 1])) throw Error('Weg ' + id); }
  for (const id in UM) if (OHNE[id]?.some(n => UM[id].includes(n))) throw Error('doppelt ' + id);
  if (w.BROUTES.some(r => r.g)) { console.log('Richtungen sind schon eingetragen'); process.exit(); }
  for (const r of w.BROUTES) { for (const n of UM[r.id] || []) { r.lines[n - 1].reverse(); um++; } if (OHNE[r.id]) { r.o = OHNE[r.id].map(n => n - 1); ohne += r.o.length; } r.g = 1; }
  const kopf = t.slice(0, t.indexOf('window.BROUTES')).replace(/build_routes\.py\s*$/, 'build_routes.py, Richtung der Linien: tools/map/richtung.cjs\n');
  fs.writeFileSync(F, kopf + 'window.BROUTES=' + JSON.stringify(w.BROUTES) + ';\n'); console.log(w.BROUTES.reduce((s, r) => s + r.lines.length, 0), 'Linien,', um, 'umgedreht,', ohne, 'ohne Richtung');
}
