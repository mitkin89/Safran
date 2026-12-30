'use strict';
// Link zu Wortkarte und Formentabelle: hin und zurück derselbe Eintrag, fremde Angaben entschärft
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../library-share.js'), 'utf8'))(w); const S = w.LibraryShare;
test('Hin und zurück: Tanach, Septuaginta, Targum, Peschitta, Syrisch, Mischna', () => {
  for (const [h, link] of [
    [{ greek: false, lemma: '1254 a', tab: 'forms', info: { word: 'ברא' } }, '#Wort=h:1254_a&t=forms'], [{ greek: false, lemma: '1285', tab: 'card', family: true, corpus: { scope: 'Mishnah' }, tr: { cur: 'O', cmp: 'PJ' } }, '#Wort=h:1285&c=Mishnah&w=1&v=O&x=PJ'],
    [{ greek: true, lemma: 'διαθήκη', tab: 'concordance' }, null], [{ greek: false, lemma: 'tg:קיים', tab: 'forms', info: { targum: true } }, null], [{ greek: false, lemma: 'ps:12', tab: 'forms', info: { peshitta: true, id: '12' } }, '#Wort=p:12&t=forms'], [{ greek: false, lemma: 'sy:ܡܠܟܐ', tab: 'card', info: { syriac: true, query: 'ܡܠܟܐ' } }, null],
  ]) { const l = S.wordHash(h), r = S.wordParse(l); if (link) assert.equal(l, link); assert.ok(r, l); assert.equal(r.lemma, h.lemma); assert.equal(r.greek, h.greek); assert.equal(r.tab, h.tab); assert.equal(r.family, !!h.family); assert.equal(r.corpus?.scope, h.corpus?.scope); assert.equal(r.tr?.cur, h.tr?.cur); }
  const m = S.wordParse(S.wordHash({ greek: false, lemma: 'mishnah:הֶפְקֵר', tab: 'forms', info: { corpus: true, head: 'הֶפְקֵר', greek: false, mishnah: { morph: 'HNcmsa', gloss: 'herrenloses Gut', dictionaries: ['x'], sage: { r: 1 } } } }));
  assert.deepEqual(m.info, { corpus: true, head: 'הֶפְקֵר', greek: false, mishnah: { morph: 'HNcmsa', gloss: 'herrenloses Gut' } });
  assert.equal(S.wordHash({ lemma: 'arc:x', info: { aramaicRoot: {} } }), '');
});
test('Fremde Links: kein HTML, nichts Unbekanntes, kaputte Links werden abgewiesen', () => {
  const x = S.wordParse('#Wort=c:' + encodeURIComponent('אב') + '&m=' + encodeURIComponent(JSON.stringify({ gloss: '<img src=x onerror=alert(1)>', __proto__x: 1, a: { b: { c: { d: 1 } } } })));
  assert.doesNotMatch(JSON.stringify(x.info.mishnah), /[<>&]/); for (const l of ['#Wort=', '#Wort=z:1', '#Wort=h:%3Cb%3E', '#Wort=h:%E0%A4%A', '#Genesis_1:1', '']) assert.equal(S.wordParse(l), null, l);
  assert.equal(S.wordParse('#Wort=h:1285&t=boese&c=%3Cx%3E').corpus, null); assert.equal(S.wordParse('#Wort=h:1285&t=boese').tab, 'card');
});
test('Einstiege von außen sind wirklich gesetzt, nicht im Kommentar verschwunden', () => {
  const code = fs.readFileSync(path.join(__dirname, '../library.js'), 'utf8').split('\n').map(z => z.replace(/(^|[\s;])\/\/ .*$/, '')).join('\n');
  for (const n of ['__zeitleiste', '__zeitPerson', '__zeitVers', '__zeitRabbi', '__zeitBrief', '__zeitKarte', '__zeitStationen', '__wortkarte']) assert.match(code, new RegExp('window\\.' + n + ' = '), n);
});
