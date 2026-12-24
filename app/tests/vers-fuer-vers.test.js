'use strict';
// „Vers für Vers (KI-Entwurf) on …“ (Genesis, Exodus, Leviticus, Numbers, Deuteronomy): vollständig, als Entwurf gekennzeichnet, nur einfache Auszeichnung, ohne christliche Bezüge
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.join(__dirname, '..', 'bundled'), manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).items;
const shapes = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools/ownlinks/tanakh_shape.json'), 'utf8'));
for (const name of ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']) {
const items = manifest.filter(x => x.title === 'Vers für Vers (KI-Entwurf) on ' + name);
assert.equal(items.length, 1);
const buf = fs.readFileSync(path.join(root, items[0].rel)), book = JSON.parse(buf);
assert.equal(crypto.createHash('sha1').update(buf).digest('hex'), items[0].hash);
assert.match(book.versionTitle, /KI-Zusammenfassung.*Entwurf/);
assert.deepEqual(book.text.map(c => c.length), shapes[name]);
for (const [c, ch] of book.text.entries()) for (const [v, t] of ch.entries()) {
  const at = `${name} ${c + 1}:${v + 1}`;
  assert.ok(t.trim(), at); assert.doesNotMatch(t.replace(/<\/?(?:b|i|br)>/g, ''), /[<>*]/, at);
  assert.doesNotMatch(t, /HERR\b|Jesus|Christ(?:us|en|lich)|Neue[sn]? Testament|Hieronymus|Seitenbild|OCR/, at);
}
}
console.log('vers-fuer-vers: ok');
