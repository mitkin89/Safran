'use strict';
// Gleichnamige im Wörterbuch: Kennzeichnung aus Stichwort und Artikelanfang
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const app = path.join(__dirname, '..'), H = require('../dict-homonyme.js'), { norm } = require('../dsl.js'), w = {}; new Function('window', fs.readFileSync(path.join(app, 'register-data.js'), 'utf8'))(w);
const ID = { '0a08d56b8c91': 'e', '4c0e72b934f4': 'j', '400f4b85d271': 1, '81da38b78f57': 2, 'f8c81259efeb': 3 }, reg = {}, D = {};
for (const n of w.REGISTER) { for (const k of n[3].e || []) reg['e:' + k] = n[0]; for (const a of n[3].j || []) reg['j:' + a[0]] = n[0]; for (const a of n[3].h || []) reg[a[0] + ':' + a[1]] = n[0]; }
for (const id in ID) D[id] = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, 'bundled/dict', id + '.json.gz'))));
const treffer = q => Object.keys(ID).flatMap(id => D[id].heads.flatMap((h, k) => (D[id].keys?.[k] || h).some(x => norm(x) === norm(q)) ? [{ dictId: id, k, head: h.join(' · '), html: D[id].html[k], kind: 'exact' }] : []));
const an = q => H.gruppen(treffer(q), q, x => reg[ID[x.dictId] + ':' + x.k]), namen = q => an(q).map(g => g.label);
test('Gleichnamige werden gekennzeichnet', () => {
  const l = namen('Hillel'); assert.ok(l.includes('einer der berühmtesten Lehrer des Judentums') && l.includes('Tannaite unbekannter Zeit') && l.includes('pal. Amoräer der 5. Generation'));
  assert.ok(namen('Josua').includes('Sohn des R. Akiba')); assert.ok(namen('Eleasar').includes('einer der ältesten jemenit. Dichter'));
});
test('dieselbe Person aus zwei Lexika ist ein Knopf, eindeutige Namen haben keine', () => {
  assert.equal(an('Eleasar').find(g => g.id === 'p:eleasar').items.length, 2); assert.deepEqual(an('Raschi'), []); assert.deepEqual(an('Tamar'), []);
});
test('geschützte Artikel ohne Text bekommen keine erfundene Kennzeichnung; keine Tags im Text', () => {
  const g = an('Eleasar').filter(g => !g.label); assert.ok(g.length >= 4 && g.every(x => !x.frei));
  for (const q of ['Herodes', 'Chananja', 'Jehuda', 'Hurwitz', 'Berger']) for (const x of namen(q)) assert.doesNotMatch(x, /[<>]|&\w+;|&#/, q);
});
