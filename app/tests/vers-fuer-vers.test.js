'use strict';
// „Urim (KI-Entwurf) on …“ (Genesis bis II Kings, Isaiah, Jeremiah): vollständig, als Entwurf gekennzeichnet, nur einfache Auszeichnung, ohne christliche Bezüge (Isaiah und Jeremiah: siehe unten)
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.join(__dirname, '..', 'bundled'), manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).items;
const shapes = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools/ownlinks/tanakh_shape.json'), 'utf8'));
for (const name of ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah']) {
const items = manifest.filter(x => x.title === 'Urim (KI-Entwurf) on ' + name);
assert.equal(items.length, 1);
const buf = fs.readFileSync(path.join(root, items[0].rel)), book = JSON.parse(buf);
assert.equal(crypto.createHash('sha1').update(buf).digest('hex'), items[0].hash);
assert.match(book.versionTitle, /KI-Zusammenfassung.*Entwurf/);
assert.deepEqual(book.text.map(c => c.length), shapes[name]);
for (const [c, ch] of book.text.entries()) for (const [v, t] of ch.entries()) {
  const at = `${name} ${c + 1}:${v + 1}`;
  assert.ok(t.trim(), at); assert.doesNotMatch(t.replace(/<\/?(?:b|i|br)>/g, ''), /[<>*]/, at);
  assert.doesNotMatch(t, /HERR\b|Neue[sn]? Testament|Hieronymus|Seitenbild|OCR/, at);
  // Bei Jeschajahu und Jirmejahu nennt der Kommentar das Christentum offen beim Namen, wo er auf dessen Deutung antwortet (Wunsch vom 27.12.2026)
  if (!['Isaiah', 'Jeremiah'].includes(name)) assert.doesNotMatch(t, /Jesus|Christ(?:us|en|lich)/, at);
  else assert.doesNotMatch(t, /ander(?:e|en|er) Religion\b/, at);
}
}
// Der Name der Ausgabe nennt mehrere Ausleger: kein Porträt eines Einzelnen davor (Hoffmann bei Dewarim, 24.12.2026)
const src = fs.readFileSync(path.join(__dirname, '../library.js'), 'utf8').match(/const portraitOf = (t => \{.*\});/)[1];
const all = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../portraits/index.js'), 'utf8'))(all);
const portraitOf = new Function('window', `return ${src}`)(all);
assert.equal(portraitOf('KI-Zusammenfassung aus Hoffmann, Daʿat Mikra, Tigay, Ramban, Luzzatto und Alter (Entwurf, noch nicht redigiert)'), null);
assert.equal(portraitOf('Hoffmann').img, 'hoffmann.jpg');
assert.equal(portraitOf('Urim (KI-Entwurf) on Genesis').img, 'urim.png'); assert.equal(portraitOf('Tummim (KI-Entwurf)').img, 'tummim.png');
assert.equal(portraitOf('KI-Kommentar zu Wörtern und Grammatik nach Gesenius-Kautzsch (Entwurf, noch nicht redigiert)'), null);
console.log('vers-fuer-vers: ok');
