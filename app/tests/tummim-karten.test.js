'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), TK = require('../tummim-karten.js'), { make } = require('../tools/wort-fuer-wort/karten-index.js');
const { out, lem } = make(), index = JSON.parse(out.slice(out.indexOf('=') + 1).replace(/;\s*$/, ''));
const text = rel => JSON.parse(fs.readFileSync(path.join(root, 'bundled', rel), 'utf8')).text;
const at = (id, ref) => { const a = lem[id] || [], r = []; for (let i = 0; i < a.length; i += 3) if (a[i] === ref) r.push([a[i + 1], a[i + 2]]); return r; };

test('split: Stufen, Überschrift, Text und Unterpunkte', () => {
  const b = TK.split('<b>Für Anfänger</b><br>• <b>„Jah“</b> (יָהּ): Kurzform.<br><br><b>Für Profis</b><br>• <b>Fehlt ein Jod?</b><br>\u2003◦ <i>Lesarten:</i> eins<br>\u2003◦ <i>Urteil:</i> zwei<br><br><i>Schlagworte: Gottesname</i>');
  assert.equal(b.length, 2);
  assert.deepEqual([b[0].level, TK.plain(b[0].head), b[0].tail], ['Für Anfänger', '„Jah“ (יָהּ):', 'Kurzform.']);
  assert.deepEqual([b[1].level, b[1].subs.length], ['Für Profis', 2]);
});
test('tummim-index.js entspricht dem Kommentar (sonst: node tools/wort-fuer-wort/karten-index.js)', () => {
  assert.ok(fs.readFileSync(path.join(root, 'tummim-index.js'), 'utf8') === out);
});
test('jeder Eintrag führt zu einer vorhandenen Erklärung', () => {
  const T = Object.fromEntries(Object.entries(index.books).map(([k, [, rel]]) => [k, text(rel)]));
  let n = 0;
  for (const a of Object.values(index.lem)) for (let i = 0; i < a.length; i += 3) {
    const b = Math.floor(a[i] / 1e6), c = Math.floor(a[i] / 1e3) % 1e3, v = a[i] % 1e3, x = TK.split(T[b][c - 1][v - 1])[a[i + 1]];
    assert.ok(x && (x.head || x.tail), `${b} ${c}:${v} ${a[i + 1]}`); assert.ok(TK.KINDS[a[i + 2]]); n++;
  }
  assert.ok(n > 3000);
});
test('Stichproben: Wort und Vers gehören zusammen', () => {
  assert.ok(at('3045', 4001).length, 'ידע in Genesis 4,1');
  assert.ok(at('7886', 49010).length, 'שילה in Genesis 49,10');
  assert.ok(at('2176', 1015002).some(x => x[1] === 1), 'זמרת in Exodus 15,2 als Deutungsfrage');
  assert.ok(at('5799', 2016008).length, 'עזאזל in Levitikus 16,8');
  assert.ok(at('5139', 4033016).length, 'נזיר in Deuteronomium 33,16');
});
