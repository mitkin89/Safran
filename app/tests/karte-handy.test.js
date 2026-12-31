'use strict';
// Karte am Handy: der Text ist eingeklappt, ⛶ geht, und die Zurück-Taste verlässt zuerst die große Karte
const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), css = lies('../scripts/web-safran/handy.css'), js = lies('../scripts/web-safran/handy.js'), map = lies('library-map.js');
test('⛶ und der Knopf für den Text sind am Handy da', () => {
  for (const r of css.match(/[^{}]+\{[^}]*display: none !important[^}]*\}/g)) assert.doesNotMatch(r.split('{')[0], /#mapFull|#mapFold/);
});
test('Text zugeklappt, solange nichts gewählt ist', () => {
  assert.match(map, /hzu: true/); const f = /off = phone \? (.*?) : LAY\.fold/.exec(map)[1], off = new Function('LAY', 'layWas', 'return ' + f);
  assert.equal(off({ hzu: true, hat: '' }, () => ''), true); assert.equal(off({ hzu: true, hat: '' }, () => 'o5'), false);
  assert.equal(off({ hzu: true, hat: 'o5' }, () => 'o5'), true); assert.equal(off({ hzu: true, hat: 'o5' }, () => 'o6'), false); assert.equal(off({ hzu: false, hat: '' }, () => ''), false);
});
test('Zurück-Taste: große Karte vor dem Werkzeugblatt', () => { const a = js.indexOf("['kartevoll'"); assert.ok(a > 0 && a < js.indexOf("['werkzeug'")); });
test('Griff zwischen Karte und Text ist hochkant da', () => {
  assert.match(css, /\.handy #mapSplit \{[^}]*touch-action: none/); assert.doesNotMatch(css, /\.handy (:is\()?#mapSplit[^{]*\{ display: none/); assert.match(css, /max-height: var\(--karteText, 34%\)/);
});
