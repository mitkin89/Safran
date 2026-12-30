'use strict';
// „Meinten Sie …?“ im Wörterbuch: andere Schreibungen und Tippfehler
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const app = path.join(__dirname, '..'), w = {}; new Function('window', fs.readFileSync(path.join(app, 'dict-namen.js'), 'utf8'))(w);
const S = require('../dict-schreibung.js'), { norm } = require('../dsl.js'), at = q => S.suggest(q, w.DICT_NAMEN);
test('andere Schreibungen führen zum Stichwort', () => {
  for (const [q, h] of [['Rashi', 'Raschi'], ['Herod', 'Herodes'], ['Sennacherib', 'Sancherib'], ['Rabbi Akiva', 'Akiba'], ['Akiva', 'Akiba'], ['רבי עקיבה', 'Akiba'], ['Jacob Klatzkin', 'Klatzkin, Jakob'], ['Yochanan ben Zakkai', 'Jochanan ben Sakkai'], ['Jezebel', 'Isebel'], ['Nebuchadnezzar', 'Nebukadnezar'], ['Moshe', 'Moses']]) assert.equal(at(q)[0], h, q);
  assert.ok(at('Hezekiah').includes('Chiskija') && at('Hezekiah').includes('Hiskia'));
});
test('Tippfehler ja, Beliebiges nein', () => {
  assert.equal(at('Jerusalm')[0], 'Jerusalem'); assert.equal(at('Herodess')[0], 'Herodes');
  for (const q of ['asdfgh', '', '  ', '123', 'xq']) assert.deepEqual(at(q), [], q);
});
test('jeder Vorschlag ist ein Stichwort eines mitgelieferten Wörterbuchs', () => {
  const have = new Set(); for (const it of JSON.parse(fs.readFileSync(path.join(app, 'bundled/dict/manifest.json'), 'utf8')).items) { const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(app, 'bundled/dict', it.id + '.json.gz')))); d.heads.forEach((h, i) => (d.keys?.[i] || h).forEach(x => have.add(norm(x)))); }
  const bad = w.DICT_NAMEN.split('\n').map(l => l.slice(l.indexOf('=') + 1)).filter(h => !have.has(norm(h))); assert.deepEqual(bad.slice(0, 5), []);
});
