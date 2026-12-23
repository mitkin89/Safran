'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const app = path.join(__dirname, '..');
const man = JSON.parse(fs.readFileSync(path.join(app, 'bundled/dict/manifest.json'), 'utf8'));
const it = man.items.find(x => x.name.startsWith('Jüdisches Lexikon'));
const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, 'bundled/dict', it.id + '.json.gz'))));
const ohne = s => s.replace(/<[^>]+>/g, '');
const art = h => ohne(d.html[d.heads.findIndex(x => x[0] === h)]);

test('Jüdisches Lexikon: Umfang und Aufbau', () => {
  assert.equal(it.count, d.heads.length); assert.ok(it.count > 11000);
  assert.equal(d.keys.length, d.heads.length); assert.equal(d.html.length, d.heads.length);
  for (const v of ['I', 'II', 'III', 'IV,1', 'IV,2']) assert.ok(d.html.some(h => h.startsWith(`<div class="dl dl-src">Jüdisches Lexikon, Bd. ${v}, Sp. `)), v);
  assert.ok(d.keys[d.heads.findIndex(x => x[0] === 'Klatzkin, Jakob')].includes('Jakob Klatzkin'));
  assert.match(art('Abstinenz'), /Enthaltsamkeit/);
});
test('Jüdisches Lexikon: geschützte Abschnitte nur mit Verfasser und Datum, nie mit Text', () => {
  assert.match(art('Klatzkin, Jakob'), /Text noch geschützt.*gest\. 1972.*1\.1\.2043/);
  let n = 0;
  for (const h of d.html) for (const m of h.matchAll(/<div class="dl ejg">(.*?)<\/div>/g)) {
    n++; const x = /\(gest\. (\d{4})\).*1\.1\.(\d{4})$/.exec(ohne(m[1]));
    assert.ok(x, m[1]); assert.ok(+x[1] > 1956); assert.equal(+x[2], +x[1] + 71); assert.ok(m[1].length < 500);
  }
  assert.ok(n > 1500);
  // Unterzeichnete Texte stammen von Verfassern, die spätestens 1956 gestorben sind
  for (const h of d.html) for (const f of h.matchAll(/<div class="dl ejk">.*?<\/div>/g)) for (const m of f[0].matchAll(/<span data-ej="d">gest\.<\/span> (\d{4})/g)) assert.ok(+m[1] <= 1956, f[0]);
});
test('Jüdisches Lexikon: Verweise führen zu vorhandenen Stichwörtern', () => {
  const { norm } = require('../dsl.js'), K = new Set(d.keys.flat().map(norm)), dec = s => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&'); let n = 0;
  for (const h of d.html) for (const m of h.matchAll(/data-q="([^"]+)"/g)) { n++; assert.ok(K.has(norm(dec(m[1]))), m[1]); }
  assert.ok(n > 30000);
});
test('Jüdisches Lexikon: Bilder vorhanden, keine überzähligen', () => {
  const used = new Set(d.html.join('').match(/bundled\/juedisches-lexikon\/[^"]+/g)); assert.ok(used.size > 2000);
  for (const f of used) assert.ok(fs.existsSync(path.join(app, f)), f);
  for (const f of fs.readdirSync(path.join(app, 'bundled/juedisches-lexikon'))) assert.ok(used.has('bundled/juedisches-lexikon/' + f), f);
});
