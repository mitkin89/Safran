'use strict';
// Derselbe Ort unter griechischem und biblischem Namen (map/gleiche.js): alle Erwähnungen stehen auf einer Karte
const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
global.window = global; for (const f of ['places', 'gleiche', 'josephus', 'alma']) require(`../map/${f}.js`);
const BM = window.BMAP, src = fs.readFileSync(path.join(__dirname, '../library-map.js'), 'utf8').split('\n'), a = src.findIndex(l => /const SCENES/.test(l)), b = src.findIndex((l, i) => i > a && /const MPER = new Set/.test(l)), nB = BM.books.length;
new Function('BM', 'window', src.slice(a, b).join('\n'))(BM, window);
const zahl = p => { const o = { T: 0, J: 0, R: 0 }; p[4].forEach(e => o[BM.alma.has(e[0]) ? 'R' : e[0] >= nB ? 'J' : 'T']++); return o; }, ort = z => { const [n, l] = z.split('|'); return BM.places.find(p => p[0] === n && String(p[2]).startsWith(l || '')); };
test('Bet-Schean, Jericho, Jafo, Akko: Tanach, Josephus und Rabbinen an einem Ort', () => {
  for (const z of ['Beth-shan|35.503', 'Jericho|35.445', 'Joppa|34.753', 'Acco|35.088', 'Lod|34.9', 'Shechem|35.282']) { const o = zahl(ort(z)); assert.ok(o.T && o.J && o.R, z + JSON.stringify(o)); }
  assert.match(ort('Beth-shan')[9], /Scythopolis/);
});
test('jede Gleichsetzung trifft einen Ort, der alte Name steht nicht mehr daneben', () => {
  for (const [n, z] of Object.entries(window.KARTEN_GLEICH)) { assert.ok(ort(typeof z === 'string' ? z : z.n), n); if (typeof z === 'string' && z.split('|')[0] !== n) assert.ok(!BM.places.some(p => p[0] === n), n); }
});
test('Jawne: Josephus und Rabbinen beisammen; Bet Guwrin ist nicht Marescha', () => { const o = zahl(ort('Yavneh')); assert.ok(o.J > 20 && o.R > 100); assert.equal(ort('Mareshah')[4].some(e => e[3] === 'Bereshit Rabbah 42:6'), false); assert.ok(zahl(ort('Mareshah')).J > 5); });
