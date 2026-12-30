'use strict';
// Fußnoten der Wörterbücher: Wortkarte und Wörterbuchfenster haben dieselben Regeln, dieselbe Einstellung und denselben Klick
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('Wortkarte behandelt Fußnoten wie das Wörterbuch', () => {
  const css = read('library.css').split('\n').filter(l => /\.dnote|sup\.dfn/.test(l) && l.includes('#dictOut')); assert.ok(css.length >= 6);
  for (const l of css) assert.match(l, /:is\(#dictOut,#wcDict,#wcBody\)/, l.slice(0, 90));
  const js = read('library.js'); for (const id of ['dictOut', 'wcDict', 'wcBody']) assert.ok(js.includes(`$('#${id}').dataset.notes = noteMode`), id);
  assert.match(js, /for \(const box of \[\$\('#dictOut'\), \$\('#wcDict'\), \$\('#wcBody'\)\]\)/);
});
