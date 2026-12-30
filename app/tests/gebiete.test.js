'use strict';
// Reiche je Zeit (map/gebiete.js): Orte liegen in dem Gebiet, dem die Quellen sie zuweisen
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global.window || {}; require('../map/gebiete.js'); require('../map/places.js');
const drin = (p, [x, y]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const ort = (n, lon = '') => { const p = window.BMAP.places.find(q => q[0] === n && String(q[2]).startsWith(lon)); assert.ok(p, n); return [p[2], p[3]]; };
test('David und Schlomo: jeder Ort liegt nur in seinem Gebiet', () => {
  const G = window.GEBIETE.find(g => g.id === 'david-schlomo').g, soll = { Israel: ['Jerusalem', 'Hebron', 'Samaria', 'Beersheba|34.841', 'Dan', 'Hazor|35.569', 'Megiddo', 'Beth-shan', 'Gezer', 'Dor', 'Ramoth-gilead', 'Heshbon', 'Dibon|35.777', 'Aphek|34.93', 'Ziklag', 'Jogbehah', 'Jazer'],
    Philister: ['Gaza', 'Ashkelon', 'Ashdod', 'Ekron', 'Gath|34.847', 'Joppa'], Ammon: ['Rabbah|35.934'], Moab: ['Kir-hareseth'], Edom: ['Bozrah|35.604'], 'Aram-Damaskus': ['Damascus'], 'Aram-Zowa': ['Lebo-hamath'], Chamat: ['Hamath'] };
  for (const [land, orte] of Object.entries(soll)) for (const o of orte) assert.deepEqual(G.filter(x => drin(x.p, ort(...o.split('|')))).map(x => x.n[0].replace(/ und.*/, '')), [land], o);
});
