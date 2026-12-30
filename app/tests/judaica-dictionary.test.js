'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const app = path.join(__dirname, '..');
const man = JSON.parse(fs.readFileSync(path.join(app, 'bundled/dict/manifest.json'), 'utf8'));
const it = man.items.find(x => x.name.startsWith('Encyclopaedia Judaica'));
const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, 'bundled/dict', it.id + '.json.gz'))));
const ohne = s => s.replace(/<[^>]+>/g, '');
const art = h => ohne(d.html[d.heads.findIndex(x => x[0] === h)]);

test('Judaica: Umfang und Aufbau', () => {
  assert.equal(it.count, d.heads.length); assert.ok(it.count > 15000);
  assert.equal(d.keys.length, d.heads.length); assert.equal(d.html.length, d.heads.length);
  assert.ok(d.keys[d.heads.findIndex(x => x[0] === 'Klatzkin, Jakob')].includes('Jakob Klatzkin'));
  assert.ok(d.keys.some(k => k.includes('Alchemie')));
});
test('Judaica: geschützte Artikel nur mit Verfasser und Datum, nie mit Text', () => {
  assert.match(art('Klatzkin, Jakob'), /Text noch geschützt.*gest\. 1957.*1\.1\.2028/);
  let n = 0;
  for (const h of d.html) for (const m of h.matchAll(/<div class="dl ejg">(.*?)<\/div>/g)) {
    n++; const x = /\(gest\. (\d{4})\).*1\.1\.(\d{4})$/.exec(ohne(m[1]));
    assert.ok(x, m[1]); assert.ok(+x[1] > 1956); assert.equal(+x[2], +x[1] + 71); assert.ok(m[1].length < 500);
  }
  assert.ok(n > 4000);
  // Unterzeichnete Texte stammen von Verfassern, die spätestens 1956 gestorben sind
  for (const h of d.html) for (const m of h.matchAll(/\(<span data-ej="d">gest\.<\/span> (\d{4})\)<\/div>/g)) assert.ok(+m[1] <= 1956, m[0]);
});
test('Judaica: Bilder vorhanden, keine überzähligen', () => {
  const used = new Set(d.html.join('').match(/bundled\/judaica\/[^"]+/g));
  for (const f of used) assert.ok(fs.existsSync(path.join(app, f)), f);
  for (const f of fs.readdirSync(path.join(app, 'bundled/judaica'))) assert.ok(used.has('bundled/judaica/' + f), f);
});
test('Judaica: Links zur neuen Ausgabe zeigen auf vorhandene, passende Artikel und nur auf Adressen', () => {
  const w = {}; new Function('window', fs.readFileSync(path.join(app, 'judaica-online.js'), 'utf8'))(w); const o = w.JUDAICA_ONLINE, n = Object.keys(o);
  assert.ok(n.length > 3000); assert.equal(new Set(Object.values(o)).size, n.length);
  for (const i of n) { assert.ok(d.heads[i], i); assert.match(o[i], /^(\/[a-z-]+\/[a-z\/-]+|[a-z0-9-]+)$/); }
  const s = h => o[d.heads.findIndex(x => x[0] === h)];
  assert.equal(s('Klatzkin, Jakob'), 'klatzkin-jacob'); assert.equal(s('Freimann, Aron'), 'freimann-aron'); assert.equal(s('Kaplan, Josef'), undefined); // dort ein jüngerer Namensvetter
});
