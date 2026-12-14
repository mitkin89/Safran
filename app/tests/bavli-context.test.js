'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = path.join(__dirname, '..');
const window = {};
const load = name => vm.runInNewContext(fs.readFileSync(path.join(app, name), 'utf8'),
  {window, URL, URLSearchParams});
load('library-midrash-rabbah.js');
load('rabbinic-lemmas.js');
load('bavli-maagarim/berakhot.js');
load('bavli-context/berakhot.js');

test('Berakhot 2a retains the Maʾagarim link and separates positional context from form evidence', () => {
  const book = window.BAVLI_BOOKS.Berakhot;
  const row = book.units['[2,5]'][2].find(([i]) => i === 2);
  const card = (b, word, loc) => window.MidrashRabbah.card(b, row, null, 'local.json', word, loc);
  const location = ['[2,5]', 2];
  const word = 'הֵיכָא';
  const base = card(book, word);
  const actual = card(book, word, location);
  const a = actual.analyses[0];
  assert.equal(actual.badge, 'Bavli · Kontextvorschlag');
  assert.match(a.description, /Frageadverb · Frage nach dem Bezugspunkt/);
  assert.match(a.note, /993/);
  assert.deepEqual(actual.maagarim, base.maagarim);
  assert.deepEqual(a.dictionaries, base.analyses[0].dictionaries);
  assert.equal(a.academy, undefined);
  assert.equal(card({...book, textHash:'stale'}, word, location).badge, base.badge);
  assert.equal(card(book, word, ['[2,5]', 3]).badge, base.badge);
  assert.equal(card(book, 'הֵיכִי', location).badge, base.badge);
  assert.deepEqual(card(book, 'היכא', location), card(book, 'היכא'));
  assert.equal(card(book, 'היכא', location).analyses[0].method, 'plain');
});

test('each positional proposal fits this edition, has evidence and leaves existing readings untouched', () => {
  const files = fs.readdirSync(path.join(app, 'bavli-maagarim')).filter(f=>f.endsWith('.js'));
  assert.equal(files.length, 37);
  for (const file of files) {
    load('bavli-maagarim/' + file);
    const data = load('bavli-context/' + file);
    const book = window.BAVLI_BOOKS[data.title];
    assert.equal(data.textHash, book.textHash);
    assert.ok(Object.keys(data.units).length > 0);
    for (const [address, entries] of Object.entries(data.units)) {
      const [size,, rows] = book.units[address];
      const byIndex = new Map(rows.map(row => [row[0], row]));
      let last = -1;
      for (const [i, id] of entries) {
        assert.ok(i > last && i < size);
        last = i;
        const [word, kind, lemma, grammar,,,, why] = data.readings[id];
        const record = byIndex.get(i);
        assert.equal(kind, record ? book.readings[record[1]][3] : 'open');
        assert.ok(kind === 'language' || kind === 'open');
        assert.ok(word && lemma && grammar && why);
        assert.equal(word.normalize('NFD'), word);
        assert.ok(!data.suppress[address]?.includes(i));
      }
    }
  }
});

test('embedded Mishnah and quotations no longer receive a form-only Bavli grammar tag', () => {
  const book = window.BAVLI_BOOKS.Berakhot;
  for (const [address, i, word] of [['[33,13]', 14, 'לָאו'], ['[11,9]', 14, 'קָא']]) {
    const record = book.units[address][2].find(([index]) => index === i);
    const card = loc => window.MidrashRabbah.card(book, record, null, 'local.json', word, loc);
    assert.equal(card().analyses[0].method, 'grammar');
    assert.notEqual(card([address, i]).analyses[0]?.method, 'grammar');
  }
});
