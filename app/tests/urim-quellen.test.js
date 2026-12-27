'use strict';
// Ausleger in „Urim“: beim Überfahren steht das Werk da (urim-quellen.js)
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const U = require('../urim-quellen.js'), S = require('../tools/vers-fuer-vers/schlagworte.cjs');
const tips = (h, b) => [...U.mark(h, b).matchAll(/<abbr class="uq" title="([^"]+)">([^<]+)<\/abbr>/g)].map(m => [m[2], m[1]]);

test('das Werk richtet sich nach dem Buch', () => {
  assert.match(tips('(Sarna)', 'Genesis')[0][1], /Genesis \(JPS/); assert.match(tips('(Sarna)', 'Exodus')[0][1], /Exodus \(JPS/);
  assert.match(tips('So Bazak.', 'II Samuel')[0][1], /David the King/); assert.match(tips('So Alex Israel.', 'I Kings')[0][1], /Torn in Two/);
  assert.deepEqual(tips('Cogan/Tadmor, Smith/Bloch-Smith und Sarnas Frage', 'II Kings').map(x => x[0]), ['Cogan/Tadmor', 'Smith/Bloch-Smith', 'Sarnas']);
});
test('keine Verwechslungen', () => {
  for (const s of ['das Alter des Mannes', 'im Alter von 70', 'das Volk Israel', 'die Stadt Tadmor', 'Sarnai', 'Philo von Byblos', 'am Fuß des Berges']) assert.deepEqual(tips(s, 'I Kings'), [], s);
  assert.deepEqual(tips('oben des Berges; so Berges', 'Isaiah').map(x => x[0]), ['Berges']);
  assert.equal(U.mark('<a class="aref" title="Raschi">Raschi</a>', 'Genesis'), '<a class="aref" title="Raschi">Raschi</a>'); // Links bleiben Links
});
test('das Buch kommt aus dem Titel des Kommentars', () => {
  assert.equal(U.bookOf('Urim (KI-Entwurf) on I Kings 3:4'), 'I Kings'); assert.equal(U.bookOf('Urim (KI-Entwurf) on Genesis'), 'Genesis'); assert.equal(U.bookOf('Rashi on Genesis 1:1'), '');
});
test('jeder Name aus „Grundlage“ wird erkannt, und der Text bleibt gleich', () => {
  const missing = new Set();
  for (const b of S.BOOKS) {
    const dir = path.join(__dirname, '../tools/vers-fuer-vers', S.slug(b));
    for (const f of fs.readdirSync(dir)) {
      const md = fs.readFileSync(path.join(dir, f), 'utf8'), g = (md.match(/^Grundlage: (.*?)\. In eigenen Worten/m) || [])[1] || '';
      for (const n of g.replace(/\([^)]*\)/g, '').split(';').map(x => x.trim())) if (n && !/^zu /.test(n) && !tips(n, b).length) missing.add(n);
      assert.equal(U.mark(md, b).replace(/<abbr class="uq" title="[^"]*">|<\/abbr>/g, ''), md, f);
    }
  }
  assert.deepEqual([...missing], []);
});
test('eingebunden in Kommentar, Lesetext und Schlagworte', () => {
  const r = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  assert.match(r('library.html'), /urim-quellen\.js/);
  for (const f of ['library.js', 'library-commentary.js', 'library-schlagworte.js']) assert.match(r(f), /UrimQuellen\.mark/, f);
});
