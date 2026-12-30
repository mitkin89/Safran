'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'library-copy.js'), 'utf8'))(w); const C = w.LibraryCopy;
const he = (label, text) => ({ label, rel: 'he', dir: 'rtl', text }), de = (label, text) => ({ label, rel: 'de', dir: 'ltr', text });
test('verse numbers only when several verses are selected', () => {
  assert.equal(C.plain([de('5', 'Dann hob er')]), 'Dann hob er');
  assert.equal(C.plain([he('5', 'א'), he('6', 'ב')]), '5 א\n6 ב');
});
test('several columns stay together verse by verse', () => {
  assert.equal(C.plain([he('5', 'א'), de('5', 'A'), he('6', 'ב')]), '5 א\nA\n\n6 ב');
  assert.equal(C.html([he('5', 'א'), de('5', 'A<b'), he('6', 'ב')]), '<p dir="rtl"><sup>5</sup> א</p><p dir="ltr">A&lt;b</p>\n<p dir="rtl"><sup>6</sup> ב</p>');
});
