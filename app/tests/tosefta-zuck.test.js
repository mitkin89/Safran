'use strict';
// Zuckermandel-Zählung (ALMA) -> Halacha in Safrans Tosefta-Einteilung (map/tosefta-zuck.js, aus der Wiener Handschrift)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), fs = require('node:fs'), vm = require('node:vm');
const { toseftaZuck } = require('../refs.js');
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../map/tosefta-zuck.js'), 'utf8'), ctx);
const Z = ctx.window.TOSEFTA_ZUCK;

test('Sanhedrin 14:7 (Hiel baut Jericho) liegt in der Vilnaer Zählung in 14:2', () => {
  assert.deepEqual(toseftaZuck('Tosefta Sanhedrin 14:7', Z), { ref: 'Tosefta Sanhedrin 14:2', approx: false });
});
test('Zeraim bis Bava Batra führen auf Liebermans Einteilung', () => {
  assert.match(toseftaZuck('Tosefta Berakhot 4:15', Z).ref, /^Tosefta Berakhot \(Lieberman\) \d+:\d+$/);
});
test('Schreibung mit Apostroph und fehlende Halacha der Handschrift', () => {
  assert.ok(toseftaZuck("Tosefta Ta'anit 2:5", Z));
  const r = toseftaZuck('Tosefta Kelim Kamma 1:14', Z); assert.ok(r && r.approx);
});
test('jede Zielangabe liegt im Bereich des Zieltexts', () => {
  for (const [t, [, m, sh]] of Object.entries(Z)) for (const v of Object.values(m)) {
    const [c, h] = v.split(':').map(Number); assert.ok(c <= sh.length && h <= sh[c - 1], t + ' ' + v);
  }
});
test('andere Werke und Unsinn bleiben unverändert', () => {
  assert.equal(toseftaZuck('Mishnah Berakhot 1:1', Z), null);
  assert.equal(toseftaZuck('Tosefta Unbekannt 1:1', Z), null);
});
