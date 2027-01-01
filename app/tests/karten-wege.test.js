'use strict';
// Wege auf der Karte: Die Linien laufen in der Richtung, die der Text erzählt (tools/map/richtung.cjs)
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global.window || {}; require('../map/routes.js'); require('../map/wege-kitchen.js'); require('../map/places.js'); const { UM, OHNE } = require('../tools/map/richtung.cjs');
const R = new Map(window.BROUTES.map(r => [r.id, r])), ort = (n, lon) => window.BMAP.places.find(p => p[0] === n && (!lon || String(p[2]).startsWith(lon))), km = (a, b) => Math.hypot((a[0] - b[2]) * 95, (a[1] - b[3]) * 111);
test('Anfang und Ende bekannter Wege', () => {
  for (const [id, n, a, b] of [['002', 1, 'Haran', 'Damascus'], ['003', 1, 'Damascus', 'Shechem'], ['023', 1, 'Beersheba', 'Haran'], ['027', 1, 'Beersheba', 'Bethel'], ['028', 1, 'Haran', 'Mizpah'], ['040', 1, 'Ezion-geber', 'Mount Sinai'], ['108', 1, 'Tirzah', 'Shiloh'], ['116', 1, 'Beersheba', 'Mount Sinai'], ['140', 1, 'Lebo-hamath', 'Samaria'], ['155', 4, 'Gath-hepher', 'Joppa'], ['K1', 1, 'Rameses', 'Mount Sinai'], ['K2', 1, 'Mount Sinai', 'Kadesh-barnea'], ['K3', 1, 'Kadesh-barnea', 'Shittim']]) {
    const l = R.get(id).lines[n - 1], A = ort(a), B = ort(b); assert.ok(km(l[0], A) < km(l[l.length - 1], A), `${id}: beginnt bei ${a}`); assert.ok(km(l[l.length - 1], B) < km(l[0], B), `${id}: endet bei ${b}`);
  }
});
test('Tabellen passen zu den Linien; ohne Richtung heißt ohne Pfeile', () => {
  for (const id in UM) for (const n of UM[id]) { assert.ok(R.get(id).lines[n - 1], id); assert.ok(!OHNE[id]?.includes(n), id); }
  for (const id in OHNE) assert.deepEqual(R.get(id).o, OHNE[id].map(n => n - 1), id); assert.ok(window.BROUTES.every(r => r.g === 1));
});
test('Wer dort zieht: jede Angabe gehört zu einer vorhandenen Linie', () => {
  require('../map/wer.js'); for (const [id, w] of Object.entries(window.WEGE_WER)) { assert.ok(R.get(id), id); for (const [n, x] of Object.entries(w)) { assert.ok(+n === 0 || R.get(id).lines[n - 1], id + '/' + n); assert.equal(x.length, 2); } assert.ok(!w[0] || Object.keys(w).length === 1, id); }
  assert.equal(R.get('123').ref, 'II Chronicles 20:1'); assert.equal(R.get('123').o, undefined); // über En-Gedi gegen Jehoschafat, nicht 2 Kön 3
});
test('Awrams Weg nach Ägypten steht nur einmal in der Liste (in der Quelle doppelt: 004 und 005)', () => {
  const l = window.BROUTES.filter(r => /^Awram.*Ägypten/.test(r.de)); assert.deepEqual(l.map(r => [r.id, r.ref]), [['005', 'Genesis 12:10']]);
});
