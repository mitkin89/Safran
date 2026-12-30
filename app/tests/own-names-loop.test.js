'use strict';
// Die Anzeige-Ersetzung „(KI-Entwurf)“ darf Text nur bei echter Änderung schreiben: Jedes Schreiben meldet der eigene MutationObserver wieder, sonst hängt die Seite.
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
test('Text mit dem Wort ohne Klammern wird nicht neu geschrieben', () => {
  let cb; const root = {nodeType: 1, getAttribute: () => null, firstElementChild: null, textContent: ''}, node = v => ({nodeType: 3, w: 0, v, get data() {return this.v;}, set data(x) {this.w++; this.v = x;}, parentElement: null});
  const c = {window: {}, NodeFilter: {SHOW_TEXT: 4}, document: {body: {}, documentElement: root}, MutationObserver: class {constructor(f) {cb = f;} observe() {}}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../library-own-names.js'), 'utf8'), c);
  const a = node('Urim (KI-Entwurf)'), b = node('ein KI-Entwurf ohne Klammern');
  cb([{type: 'characterData', target: a}, {type: 'characterData', target: b}]);
  assert.equal(a.w, 1); assert.ok(!a.v.includes('KI-Entwurf')); assert.equal(b.w, 0);
});
