'use strict';
// JPS (1985): zugeordnete Wörter im Verstext wiederfinden (Vorschau und Lesefenster)
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib'), R = require('../reader.js');
const app = path.join(__dirname, '..'), w = {}; new Function('window', fs.readFileSync(path.join(app, 'library-interlinear.js'), 'utf8'))(w); const { jpsHits, JPS_VT } = w.LibraryInterlinear;
const buch = b => { new Function('window', fs.readFileSync(path.join(app, 'jps-il', b.replace(/ /g, '_') + '.js'), 'utf8'))(w); return w.JPS_INTERLINEAR[b]; };
const wort = (full, segs, i) => jpsHits(full, segs).filter(h => h[2].includes(i)).map(h => full.slice(h[0], h[1]));
test('Spr 4,27: das vierte hebräische Wort ist „or the left“', () => {
  assert.deepEqual(wort('Do not swerve to the right or the left; Keep your feet from evil.', buch('Proverbs')['4:27'], 4), ['or the left']);
  assert.equal(jpsHits('Turn not to the right hand nor to the left: remove thy foot from evil.', buch('Proverbs')['4:27']), null, 'andere Übersetzung nicht markieren');
  assert.ok(JPS_VT.test('Tanakh: The Holy Scriptures, published by JPS (1985)')); assert.ok(!JPS_VT.test('The Holy Scriptures: A New Translation (JPS 1917)'));
});
test('fast alle Verse des Tanach lassen sich zuordnen', () => {
  const D = {}; for (const f of ['jps1985', 'jps1985-nach']) Object.assign(D, JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, '../scripts/web-quellen', f + '.json.gz')))));
  let n = 0, ok = 0; for (const b of ['Genesis', 'Joshua', 'II Kings', 'Psalms', 'Proverbs']) { const S = buch(b); D[b].forEach((ch, c) => ch.forEach((t, v) => { const s = S[`${c + 1}:${v + 1}`]; if (!s || !t) return; n++; if (jpsHits(R.splitFootnotes(t).main.replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/<br[^>]*>/g, ' ').replace(/<[^>]+>/g, ''), s)) ok++; })); }
  assert.ok(ok / n > 0.985, `${ok} von ${n}`);
});
