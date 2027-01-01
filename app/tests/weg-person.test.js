const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'library-map.js'), 'utf8');
global.window = {};
require('../map/places.js'); require('../map/routes.js');
const BM = window.BMAP, zeile = a => src.slice(src.indexOf(a)).split('\n')[0];
const i = src.indexOf('  function wegEnden(R)'), fn = src.slice(i, src.indexOf('\n  }\n', i) + 5);
const wegEnden = new Function('BM', zeile('  function mapKm(') + zeile('  const mapLen =') + fn + ';return wegEnden')(BM);
const orte = id => wegEnden(window.BROUTES.find(r => r.id === id)).map(c => BM.places[c.i][0]).sort();
test('Weg einer Person: Anfang und Ende, nach dem Kapitel der Route', () => {
  assert.deepEqual(orte('070'), ['Arumah', 'Shechem', 'Thebez']);
  for (const r of window.BROUTES) assert.ok(!wegEnden(r).some(c => !BM.places[c.i] || BM.places[c.i][0] === 'City of David'), r.id);
});
test('keine Funktion der Karte ist doppelt benannt', () => {
  const n = [...src.matchAll(/^  (?:async )?function (\w+)\(/gm)].map(m => m[1]);
  assert.deepEqual(n.filter((x, k) => n.indexOf(x) !== k), []);
});
