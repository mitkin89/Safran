'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../yerushalmi-maagarim');
function readBook(file) {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), {window});
  return Object.values(window.YERUSHALMI_BOOKS)[0];
}

test('Jerusalem Talmud preserves chapter and unique Leiden positions, including non-lexical annotations', () => {
  const works = new Set();
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.js'))) {
    const book = readBook(file);
    const slug = book.title.replace(/^Jerusalem Talmud /, '').toLowerCase().replaceAll(' ', '-');
    assert.equal(file, slug + '.js');
    assert.match(book.textHash, /^[a-f0-9]{64}$/);
    const work = book.passages[0][0];
    works.add(work);
    const seen = new Set();
    for (const [address, [size, , rows, start]] of Object.entries(book.units)) {
      const [chapter] = JSON.parse(address);
      let previous = start - 1;
      for (const [i, reading, passage, pos, id] of rows) {
        assert.ok(i > previous && i < size);
        previous = i;
        const [code, mm] = book.passages[passage];
        assert.equal(code, work);
        assert.equal(Number(mm.slice(0, 3)), chapter + 1);
        assert.ok(id > 0 && pos > 0);
        const key = mm + '/' + pos;
        assert.ok(!seen.has(key));
        seen.add(key);
        const [word, analyses, , rule] = book.readings[reading];
        assert.ok(word && analyses.length);
        const note = rule === 'quote' || rule === 'language';
        for (const [label, entry] of analyses) {
          assert.ok(label && label !== '?');
          assert.ok(note ? entry === '0' : Number(entry) > 0);
        }
      }
    }
  }
  assert.equal(works.size, 39);
});

test('Berakhot distinguishes the prefixed Mishnah, quotation, language marker and verb', () => {
  const book = readBook('berakhot.js');
  assert.equal(book.units['[0,0,0]'], undefined);
  const [, , rows, start] = book.units['[0,0,1]'];
  assert.equal(start, 1);
  assert.equal(book.readings[rows[0][1]][3], 'quote');
  assert.equal(book.readings[rows[5][1]][3], 'language');
  const [, reading, passage, pos, id] = rows.find(row => row[0] === 10);
  assert.equal(book.readings[reading][0], 'נכנסין');
  assert.equal(book.readings[reading][1][0][0], 'כנס [נפעל, בינוני]');
  assert.deepEqual([...book.passages[passage], pos, id], [90001, '001001001010 00', 12, 3239474]);
});
