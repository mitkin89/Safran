// 🏛 am Versrand (library-anet.js markRows über xref-registry.js und row-badges.js), mit jsdom falls vorhanden
const assert = require('assert'), fs = require('fs'), path = require('path');
let JSDOM; try { ({ JSDOM } = require('jsdom')); } catch { JSDOM = null; }
if (!JSDOM) { console.log('anet marks: jsdom fehlt, übersprungen'); process.exit(0); }
const dom = new JSDOM('<div id="rOut">' + [1, 2, 3, 4, 5].map(n => `<div class="row" data-l="${n}"><div class="lab">${n}</div></div>`).join('') + '</div>', { runScripts: 'outside-only' });
const w = dom.window;
w.I18N = { lang: 'de', t: (s, ...a) => String(s).replace(/\{\}/g, () => a.shift()) };
for (const f of ['xref-registry.js', 'row-badges.js', 'anet-data.js', 'tuat-data.js', 'library-anet.js']) w.eval(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
const el = () => ({ addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} }, hidden: true, style: {}, dataset: {} });
const ui = w.LibraryAnet.create({ esc: s => String(s), $: el, $$: q => [...w.document.querySelectorAll(q)], t: s => s, lang: () => 'de',
  view: { group: { title: 'II Kings' }, sections: [{ label: '3' }], idx: 0 }, apChap: s => s.label, verseOf: l => (/^\d+$/.test(l) ? +l : null) });
ui.markRows(); ui.markRows(); // zweimal: kein doppeltes Zeichen
const marks = [...w.document.querySelectorAll('.anMk')];
assert.ok(marks.length >= 1, 'keine 🏛-Marke in 2 Kön 3,1–5');
assert.ok(marks.every(m => m.closest('.row').querySelectorAll('.anMk').length === 1));
assert.ok(marks.some(m => /COS 2\.23/.test(m.title)), marks.map(m => m.title).join(' | '));
console.log('anet marks ok:', marks.map(m => m.closest('.row').dataset.l).join(','));
