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
        const [surface, analyses] = book.readings[reading];
        assert.match(surface, /[א-ת]/u);
        assert.ok(analyses.length && analyses.every(([label, code]) => label.trim() && Number(code) > 0));
      }
    }
    assert.ok(used.size > 0);
  }
});
