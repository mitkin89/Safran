'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const c = {window: {}}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../library-interlinear.js'), 'utf8'), c);
const key = c.window.LibraryInterlinear.lemmaKey;
test('Dasselbe Lemma trotz anderer Form und Vorsilbe, Homonyme getrennt', () => {
  assert.equal(key('w', 'l/3654', 'HR/Ncmpa'), key('w', 'd/3654', 'HTd/Ncmsa')); // לְכִנִּם, הַכִּנָּם
  assert.notEqual(key('w', '3654', 'HNcmpa'), key('w', '1254 a', 'HVqp3ms'));
  assert.equal(key('w', '3651 c', 'HD'), null); // כֵּן „so“
});
test('Partikeln und Wörter ohne Bestimmung werden nicht markiert', () => {
  assert.equal(key('w', '853', 'HTo'), null); assert.equal(key('w', 'l', 'HR/Sp3ms'), null); assert.equal(key('w', 'sp:405427', ''), null);
  assert.equal(key('wt', '7', 'conj.-.-.-.-'), null); assert.equal(key('wt', '3', 'verb.G.-.-.-'), 'wt:3');
});

const m = {window: {}, document: {}}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../library-mishnah-morph.js'), 'utf8'), m);
const rab = a => [...m.window.LibraryMishnahMorph.lemmaKeys(a)], same = (a, b) => rab(a).some(k => rab(b).includes(k));
test('Rabbinische Wörter: Grundform ohne Vorsilben und Punktierung, Verb und Nomen getrennt', () => {
  assert.ok(same({lemma: 'ב/ה/ערב', morph: 'HR/Td/Ncmpa'}, {lemma: 'ערב', description: 'Hebr. · ב + Substantiv Pl.'}));
  assert.ok(same({lemma: 'ב/תרומה', morph: 'HR/Ncfsc/Sp3mp'}, {lemma: 'תְּרוּמָה', description: 'Gleiche Form mit derselben Grundform'})); // Wortart unbekannt
  assert.ok(!same({lemma: 'דבר', morph: 'HNcmsa'}, {lemma: 'דבר', morph: 'HVprmsa'}));
  assert.ok(same({lemma: 'קרא', morph: 'HVqrmpa'}, {lemma: 'קרא', description: 'Hebr. · Qal, aktives Partizip m. Pl.'}));
});
test('Rabbinische Partikeln werden nicht markiert', () => {
  for (const a of [{lemma: 'את', morph: 'HTo'}, {lemma: 'מן/אימתי', morph: 'HR/Pi'}, {lemma: 'אנן', description: 'Aram. · Personalpronomen 1. Pl.'}, {lemma: 'אֵת', description: 'Schreibvariante'}, {lemma: 'גַּם', description: ''}, {}]) assert.deepEqual(rab(a), []);
});
test('Die Leiste mit der Anzahl erscheint auch im frisch geöffneten Fenster, das noch kein data-tab hat', () => {
  const css = fs.readFileSync(path.join(__dirname, '../library.css'), 'utf8');
  assert.match(css, /html\[data-tab\]:not\(\[data-tab=read\]\) #lemMarkStatus/);
  assert.doesNotMatch(css, /html:not\(\[data-tab=read\]\) #lemMarkStatus/);
});
