'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
global.window = global.window || {}; require('../oshb-colloc.js');
const C = window.OSHB_COLLOC, paar = (k, o) => C[k].find(x => x[1] === o);
test('Wortverbindungen: Übersetzung der ganzen Verbindung, nicht des anderen Wortes', () => {
  assert.equal(paar('3478', '1121 a')[5], 'Kinder Jisraël'); assert.equal(paar('3478', '1121 a')[6], 'Israelites');
  assert.match(paar('3478', '430')[5], /^Gott Jisraël/); assert.equal(paar('3068', '1004 b')[5], 'Haus des Ewigen'); assert.equal(paar('3068', '1697')[5], 'Wort des Ewigen');
  const alle = Object.values(C).flat(); assert(alle.every(x => x.length === 7)); assert(alle.filter(x => x[5]).length > alle.length * 0.75);
});
test('Klassennamen: Fassungsliste (.wcQ, Popover) und Qumran-Bücher getrennt', () => {
  const s = fs.readFileSync(path.join(__dirname, '../library-word-cards.js'), 'utf8'); assert(!/<details class="wcQ"/.test(s));
});
