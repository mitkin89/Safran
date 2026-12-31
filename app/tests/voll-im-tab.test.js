'use strict';
// Karte und Zeitleiste im ganzen Lesetab: Tableiste frei, beim Wechsel gemerkt
const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function tabs() {
  const log = [], bar = { innerHTML: '', addEventListener() {}, querySelector: () => null, scrollIntoView() {} }, state = { tabs: [], tabIdx: -1, view: null };
  const w = {}, g = { window: w, document: { title: '', documentElement: { dataset: { tab: 'read' }, classList: { contains: () => false } }, addEventListener() {} }, I18N: { t: s => s, tr: s => s } };
  g.window.scrollY = 0; g.window.scrollTo = () => {};
  new Function(...Object.keys(g), lies('library-tabs.js'))(...Object.values(g));
  const T = w.LibraryTabs.create({ $: () => bar, esc: s => s, state, isPane2: () => false, showTab() {}, showView: () => T.render(), saveSession() {}, resetCalendar() {}, loadView: async () => {}, jumpTo: async () => {},
    leave: v => log.push('weg ' + v.n), enter: v => log.push('da ' + (v.n || 'neu')), mark: v => v.voll || '' });
  return { T, state, log, bar };
}
test('jeder Wechsel meldet den alten und den neuen Tab, auch bei Tabs ohne Buch', async () => {
  const { T, state, log } = tabs(); state.tabs.push({ n: 'a', group: { title: 'A' } }, { n: 'b', sres: { q: 'x' } }); state.tabIdx = 0; state.view = state.tabs[0];
  await T.switchTab(1); await T.switchTab(0); assert.deepEqual(log, ['weg a', 'da b', 'weg b', 'da a']);
});
test('der Tab zeigt, dass Karte oder Zeitleiste ihn füllt', () => {
  const { T, state, bar } = tabs(); state.tabs.push({ group: { title: 'A' }, voll: '🗺' }, { group: { title: 'B' } }); state.tabIdx = 1; state.view = state.tabs[1]; T.render();
  assert.match(bar.innerHTML, /<span>🗺 A<\/span>/); assert.match(bar.innerHTML, /<span>B<\/span>/);
});
test('Tableiste bleibt über der großen Karte und der Zeitleiste frei', () => {
  const css = lies('library.css');
  assert.match(css, /#mapPanel\.mapFull\.mapFull \{[^}]*top: var\(--vollTop, 0px\) !important/); assert.match(css, /#zlDlg\.voll \{[^}]*inset: var\(--vollTop, 0px\)/);
  assert.doesNotMatch(css, /^body:has\(#mapPanel\.mapFull[^{]*header \{ visibility: hidden/m);
});
