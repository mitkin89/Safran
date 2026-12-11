'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../midrash-rabbah-maagarim');
test('every Midrash Rabbah occurrence has a unique target and a traceable Academy entry', () => {
  const window = {};
  for (const file of fs.readdirSync(dir)) vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), {window});
  assert.equal(Object.keys(window.MIDRASH_RABBAH_BOOKS).length, 10);
  for (const [title, book] of Object.entries(window.MIDRASH_RABBAH_BOOKS)) {
    assert.equal(book.title, title);
    assert.match(book.textHash, /^[a-f0-9]{64}$/);
    const used = new Set();
    const occurrences = new Set();
    for (const [path, [count, checksum, rows]] of Object.entries(book.units)) {
      assert.ok(Array.isArray(JSON.parse(path)) && count > 0 && Number.isInteger(checksum));
      const seen = new Set();
      for (const [index, reading, passage, position, id] of rows) {
        assert.ok(Number.isInteger(index) && index >= 0 && index < count && !seen.has(index));
        seen.add(index);
        const [work, mm] = book.passages[passage];
        // Kohelet's 001003001070‚09 uses U+201A in the Academy's actual permalink.
        assert.match(mm, /^\d{12}[ ‚]\d{2}$/);
        assert.ok(work > 0 && position > 0 && id > 0);
        const address = [work, mm, position].join('|');
        assert.ok(!used.has(address));
        used.add(address);
        occurrences.add([reading, passage, position, id].join('|'));
        const [surface, analyses] = book.readings[reading];
        assert.match(surface, /[א-ת]/u);
        assert.ok(analyses.length && analyses.every(([label, code]) => label.trim() && Number(code) > 0));
      }
    }
    assert.ok(used.size > 0);
    for (const [form, [reading, passage, position, id, count]] of Object.entries(book.formExamples)) {
      assert.ok(count >= 2 && occurrences.has([reading, passage, position, id].join('|')));
      assert.equal(book.readings[reading][1].length, 1);
      const consonants = form.normalize('NFD').replace(/[\u0591-\u05c7]/gu, '')
        .replace(/[׳’]/gu, "'").replace(/״/gu, '"');
      assert.equal(consonants, book.readings[reading][0]);
    }
  }
});

test('the two spellings of pedagogue in Bereshit Rabbah 1:1 link to distinct Academy occurrences', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(dir, 'bereshit.js'), 'utf8'), {window});
  const book = window.MIDRASH_RABBAH_BOOKS['Bereshit Rabbah'];
  for (const [index, mm, pos] of [[13, '001000001010 04', 15], [23, '001000001011 04', 2]]) {
    const [, reading, passage, sourcePos] = book.units['[0,0]'][2].find(row => row[0] === index);
    assert.equal(book.readings[reading][0], 'פדגוג');
    assert.equal(book.readings[reading][2], 'פידגוג');
    assert.equal(book.readings[reading][1][0][1], '25103');
    assert.equal(book.passages[passage][1], mm);
    assert.equal(sourcePos, pos);
  }
});

test('anchored variants retain the Academy form, position and kind of comparison', () => {
  const cases = [
    ['devarim', '[0,0]', 100, 'שנאמר', "שנא'", 'abbreviation', '000001001021 01', 24],
    ['bereshit', '[0,2]', 153, 'במדינה', 'במדינה', 'passage', '001000003040 05', 7],
    ['vayikra', '[0,7]', 93, 'יודעים', 'יודעין', 'plural', '000001008020 00', 43],
    ['vayikra', '[0,3]', 226, 'שמא', 'שמה', 'final-letter', '000001004040 00', 35],
    ['kohelet', '[0,0,0]', 160, 'וקראו', 'קראו', 'sefaria-conjunction', '001001001040 00', 20],
    ['kohelet', '[0,1,0]', 45, 'בו', 'בה', 'pronoun', '001002001020 00', 20]
  ];
  for (const [file, ref, index, target, source, kind, mm, pos] of cases) {
    const window = {};
    vm.runInNewContext(fs.readFileSync(path.join(dir, file + '.js'), 'utf8'), {window});
    const [book] = Object.values(window.MIDRASH_RABBAH_BOOKS);
    const [, reading, passage, sourcePos] = book.units[ref][2].find(row => row[0] === index);
    const [surface, , sourceForm, rule] = book.readings[reading];
    assert.deepEqual([surface, sourceForm, rule, book.passages[passage][1], sourcePos],
      [target, source, kind, mm, pos]);
  }
});
