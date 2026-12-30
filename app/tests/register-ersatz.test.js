'use strict';
// Steckbrief und Ersatz für geschützte Artikel im Wörterbuch
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const app = path.join(__dirname, '..'), w = {}; for (const f of ['register-data.js', 'register-ersatz.js']) new Function('window', fs.readFileSync(path.join(app, f), 'utf8'))(w);
const E = w.REGISTER_ERSATZ, ID = { e: '0a08d56b8c91', j: '4c0e72b934f4', 1: '400f4b85d271', 2: '81da38b78f57', 3: 'f8c81259efeb' }, D = {}; for (const [k, v] of Object.entries(ID)) D[k] = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, 'bundled/dict', v + '.json.gz'))));
test('Ersatz: nur aus freien Artikeln, Stichwort stimmt, nichts aus dem Neuen Testament', () => {
  assert.ok(Object.keys(E).length > 600);
  for (const [key, l] of Object.entries(E)) { assert.ok(l.length && l.length < 3, key); for (const [k, i, text, u, head] of l) {
    const h = D[k].html[i]; assert.equal(D[k].heads[i][0].replace(/\.$/, ''), head); assert.ok(!(/dl ejg/.test(h) && !/dl ejp/.test(h)), key); assert.equal(u, /data-ej="u"/.test(h) ? 1 : 0, key); assert.ok(text.length <= 335); assert.doesNotMatch(text, /Neue[ns]? Testament|Jesus|Paulus/);
  } }
});
test('Ersatz: Gleichnamige nicht verwechselt', () => {
  const at = (k, h) => D[k].heads.map((x, i) => x[0] === h ? E[ID[k] + ':' + i] : null).filter(Boolean);
  assert.equal(at('e', 'Chiskija')[0][0][4], 'Hiskia, חזקיה'.split(',')[0]); for (const h of ['Ketubim', 'Elischeba', 'Baruch', 'Chananja', 'Astarte', 'Jehu']) assert.deepEqual(at('e', h), [], h);
});
