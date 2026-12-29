'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../library-comment-selection.js'), 'utf8');
const U = 'Urim (KI-Entwurf)', T = 'Tummim (KI-Entwurf)';
function start(store) {
  const clicks = [], el = {value: '', addEventListener(t, f) {if (t === 'click') clicks.push(f);}};
  const context = {window: {I18N: {lang: 'de'}}, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => {store[k] = String(v);}}};
  vm.runInNewContext(source, context);
  const s = context.window.LibraryCommentSelection.create({$: () => el, $$: () => [], CMT_PRIO: ['Rashi'], renderCmt() {}});
  const click = sel => clicks.forEach(f => f({target: {closest: q => q === '.chip' ? (sel.n ? {classList: {contains: () => false}, dataset: sel} : null) : q === 'button[data-q]' && sel.q ? {dataset: sel} : null}}));
  return {s, click, first: context.window.LibraryCommentSelection.ownFirst, sel: () => [...s.selected]};
}
test('Urim und Tummim sind gewählt, bis man sie abwählt, auch bei einer älteren Auswahl', () => {
  const store = {cmtLang: 'de', cmtTouched: '1', cmtSel: '["Rashi"]'};
  let h = start(store);
  assert.deepEqual(h.sel(), [U, T, 'Rashi']);
  h.click({n: T}); assert.deepEqual(h.sel(), [U, 'Rashi']);
  h = start(store); assert.deepEqual(h.sel(), [U, 'Rashi']); // bleibt nach dem Neustart abgewählt
  h.click({n: T}); assert.deepEqual(h.sel().sort(), [T, U, 'Rashi'].sort());
  h.click({q: 'none'}); assert.deepEqual(h.sel(), []); assert.deepEqual(start(store).sel(), []);
});
test('Eine andere Wahl in einem Buch ohne Urim wählt sie nicht ab; Reihenfolge und Anfangssprache', () => {
  const store = {}, h = start(store);
  assert.equal(h.s.lang, 'de');
  h.click({n: 'Rashi'}); assert.deepEqual(start(store).sel(), [U, T, 'Rashi']);
  assert.deepEqual(['Rashi', T, 'Ramban', U].sort(h.first), [U, T, 'Rashi', 'Ramban']);
});
