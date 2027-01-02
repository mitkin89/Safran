'use strict';
// „Tummim (KI-Entwurf) on …“ und die Themenkarten: als Entwurf gekennzeichnet, nur einfache Auszeichnung, jede Zeile beginnt deutsch (Leserichtung), keine christlichen Bezüge
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.join(__dirname, '..', 'bundled'), manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).items;
const shapes = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools/ownlinks/tanakh_shape.json'), 'utf8'));
const load = title => {
  const items = manifest.filter(x => x.title === title); assert.equal(items.length, 1, title);
  const buf = fs.readFileSync(path.join(root, items[0].rel)), book = JSON.parse(buf);
  assert.equal(crypto.createHash('sha1').update(buf).digest('hex'), items[0].hash);
  assert.match(book.versionTitle, /^KI-Kommentar.*Entwurf/);
  for (const [c, ch] of book.text.entries()) for (const [v, t] of ch.entries()) {
    const at = `${title} ${c + 1}:${v + 1}`;
    assert.doesNotMatch(t.replace(/<\/?(?:b|i|br)>/g, ''), /[<>*]/, at);
    assert.doesNotMatch(t, /HERR\b|Jesus|Christ(?:us|en|lich)|Neue[sn]? Testament|Trinität|OCR/, at);
    for (const line of t.split('<br>')) assert.doesNotMatch(line.replace(/<[^>]+>/g, '').replace(/^[\s•◦„“"(\u2003]+/, ''), /^[\u0590-\u05ff]/, at);
  }
  return book;
};
for (const name of ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges']) {
  const book = load(`Tummim (KI-Entwurf) on ${name}`);
  assert.deepEqual(book.text.map(c => c.length), shapes[name]);
  for (const ch of book.text) assert.ok(ch.every(t => t) || ch.every(t => !t)); // Kapitel ganz oder noch gar nicht
  assert.ok(book.text[0][0] && (name !== 'Genesis' || book.text[21][0]));
}
assert.ok(load('Tummim – Themenkarten (KI-Entwurf)').text.length >= 11);
console.log('wort-fuer-wort: ok');
