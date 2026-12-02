// Inschriften zur Stelle (library-inscr.js, inscr-data.js): CIIP- und JIGRE-Verweise auf Mischna, Tosefta, Talmud und Midrasch
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../inscr-data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../library-inscr.js'), 'utf8'), ctx);
const D = ctx.window.INSCR_DATA, I = ctx.window.LibraryInscr;

// Daten: jeder Verweis zeigt auf einen vorhandenen Eintrag, jede Inschrift hat Titel und Band
assert.ok(D.refs.length > 150);
for (const r of D.refs) assert.ok(D.ins[r[1]], 'Eintrag fehlt: ' + r[1]);
for (const [id, x] of Object.entries(D.ins)) {
  if (x.intro) { assert.ok(x.vol); continue; }
  assert.ok(x.t && x.n, 'ohne Titel: ' + id);
  if (x.c === 'CIIP') assert.ok(/^(I\/[12]|II|III|IV\/[12]|V\/[12])$/.test(x.vol), id + ' ' + x.vol);
}
// keine Steuerzeichen aus dem PDF-Text
assert.ok(!/[\u0000-\u001f]/.test(JSON.stringify(D)));

// Verweise zerlegen
assert.deepStrictEqual(JSON.parse(JSON.stringify(I.parse('Mishnah Sukkah 5:5'))), { book: 'Mishnah Sukkah', a: '5', b: 5, b2: 5 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(I.parse('Mishnah Moed Katan 3:8-9'))), { book: 'Mishnah Moed Katan', a: '3', b: 8, b2: 9 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(I.parse('Shabbat 35b'))), { book: 'Shabbat', a: '35b' });
assert.strictEqual(I.parse('Jerusalem Talmud Yoma 8:7').a, '8:7');
assert.strictEqual(I.normBook('Tosefta Megillah (Lieberman)'), 'Tosefta Megillah');

const ids = (t, c, v) => [...new Set(I.hits(t, c, v).map(h => D.refs[h.i][1]))];
// Trompetenblas-Inschrift: Mischna Sukka 5,5 und Schabbat 35b
assert.ok(ids('Mishnah Sukkah', '5', 5).includes('CIIP 5'));
assert.ok(!ids('Mishnah Sukkah', '5', 4).includes('CIIP 5'));
assert.ok(ids('Mishnah Sukkah', '5', null).includes('CIIP 5'));          // ganzes Kapitel
assert.ok(ids('Shabbat', '35b', 3).includes('CIIP 5'));                   // Talmud: ganze Seite
// Theodotos-Inschrift: Tosefta (auch Lieberman), Jeruschalmi (Kapitel:Halacha oder nur Kapitel), Bavli
assert.ok(ids('Tosefta Megillah (Lieberman)', '2', 17).includes('CIIP 9'));
assert.ok(ids('Jerusalem Talmud Megillah', '3:1', 2).includes('CIIP 9'));
assert.ok(ids('Jerusalem Talmud Megillah', '3', 2).includes('CIIP 9'));
assert.ok(!ids('Jerusalem Talmud Megillah', '3:2', 2).includes('CIIP 9'));
assert.ok(ids('Megillah', '26a', 1).includes('CIIP 9'));
// JIGRE: Bereich in der Mischna, Midrasch
assert.ok(ids('Mishnah Moed Katan', '3', 9).includes('JIGRE 34'));
assert.ok(ids('Bereshit Rabbah', '64', 10).includes('JIGRE 126'));
// Talmud „T. Nazir 52a“ in CIIP IV ist Bavli, nicht Tosefta
assert.ok(D.refs.some(r => r[0] === 'Nazir 52a'));
assert.ok(!D.refs.some(r => /^Tosefta \S+ \d+[ab]$/.test(r[0] || '')));

// Überblick: eine Zeile je Inschrift mit den weiteren Stellen als Links
const ui = I.create({ esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), t: (s, ...a) => a.reduce((x, y) => x.replace('{}', y), s), lang: () => 'de', apSoon() {} });
const html = ui.overview('Megillah', '26a', 1);
assert.strictEqual(html.length, 1);
assert.ok(/CIIP 9<\/b> Synagogue building inscription of Theodotos/.test(html[0]));
assert.ok(html[0].includes('data-ref="Tosefta Megillah 2:17"') && html[0].includes('data-ref="Jerusalem Talmud Megillah 3:1"'));
assert.ok(!html[0].includes('data-ref="Megillah 26a"'));                  // die eigene Stelle nicht noch einmal
assert.strictEqual(ui.overview('Genesis', '1', 1).length, 0);
console.log('inscriptions ok');

// Zeichen unter der Versnummer (jsdom, falls vorhanden)
let JSDOM; try { ({ JSDOM } = require('jsdom')); } catch { JSDOM = null; }
if (JSDOM) {
  const dom = new JSDOM('<div id="rOut">' + [1, 2, 3, 4, 5, 6].map(n => `<div class="row" data-l="${n}"><div class="lab"><button class="verse-tool">${n}</button></div></div>`).join('') + '</div>');
  const d = dom.window.document;
  const u = I.create({ esc: s => String(s), t: (s, ...a) => a.reduce((x, y) => x.replace('{}', y), s), lang: () => 'de', apSoon() {}, view: { group: { title: 'Mishnah Sukkah' }, sections: [{ label: '5' }], idx: 0 }, $$: s => [...d.querySelectorAll(s)], apChap: s => s.label, verseOf: l => +l });
  u.markRows(); u.markRows();                                                   // zweimal: kein doppeltes Zeichen
  const marked = [...d.querySelectorAll('.row')].filter(r => r.querySelector('.inMk')).map(r => r.dataset.l);
  assert.deepStrictEqual(marked, ['5']);
  assert.strictEqual(d.querySelectorAll('.inMk').length, 1);
  assert.ok(/CIIP 5: Sign marking/.test(d.querySelector('.inMk').title));
}
console.log('inscription marks ok');
