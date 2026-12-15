'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const root = path.join(__dirname, '..');

function load(file, window) {
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), {window});
}

test('Vienna word data matches every shipped halakha and preserves distinct Academy occurrences', () => {
  const window = {};
  for (const file of fs.readdirSync(path.join(root, 'tosefta-maagarim'))) {
    load(path.join('tosefta-maagarim', file), window);
  }
  const books = Object.values(window.TOSEFTA_MAAGARIM_BOOKS);
  assert.equal(books.length, 61);
  let count = 0, matched = 0, editorial = 0, open = 0, supplied = 0;
  for (const book of books) {
    const file = path.join(root, 'bundled', 'own', book.title, 'he', book.versionTitle + '.json');
    const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(book.textHash, createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'));
    const references = new Set(Object.keys(book.units));
    const occurrences = new Set();
    for (const [c, chapter] of doc.text.entries()) {
      for (const [h, text] of chapter.entries()) {
        if (!text) continue;
        const ref = (c + 1) + ':' + (h + 1);
        assert.ok(references.delete(ref));
        const unit = book.units[ref];
        assert.equal(unit.length, text.split(' ').length);
        count += unit.length;
        for (const word of unit) {
          if (!Array.isArray(word)) {
            assert.ok([0, -1, -2].includes(word));
            if (word === -2) editorial++;
            else if (word === -1) supplied++;
            else open++;
            continue;
          }
          matched++;
          const [passage, position, surface, analyses] = word;
          const key = book.passages[passage][0] + '/' + position;
          assert.ok(!occurrences.has(key) && surface && analyses.length);
          occurrences.add(key);
          for (const [entry, id] of analyses) assert.ok(book.entries[entry][0] && id);
        }
      }
    }
    assert.equal(references.size, 0);
  }
  assert.equal(count, 293080);
  assert.deepEqual([matched, editorial, open, supplied], [279473, 1762, 2976, 8869]);
  const shabbat = window.TOSEFTA_MAAGARIM_BOOKS['Tosefta Shabbat (Lieberman)'].units['2:9'];
  assert.equal(shabbat[11], -2); // Last word inside the deletion ending at S00040.tt5566
  assert.equal(shabbat[12][3][0][1], '716808');
  assert.equal(shabbat[13][2], 'שמעון');
  const berakhot = window.TOSEFTA_MAAGARIM_BOOKS['Tosefta Berakhot (Lieberman)'];
  const [passage, position, surface, [[entry, id]]] = berakhot.units['1:1'][1];
  assert.deepEqual([berakhot.passages[passage][0], position, surface, berakhot.entries[entry][0], id],
    ['000001001010 00', 2, 'קורין', 'קרא [קל, בינוני]', '672118']);
});

test('dictionary hits for open Vienna words stay within the three rabbinic dictionaries', () => {
  const window = {};
  load('tosefta-dictionary.js', window);
  const data = window.TOSEFTA_DICTIONARY;
  assert.deepEqual(JSON.parse(JSON.stringify(data.dictionaries.map(d => d.id))), ['d895bc1c727b', 'e8d290b744f6', 'd701423861c6']);
  assert.equal(data.summary.positions, 2976 + 1762 + 8869 - 6); // Skip four VAC markers and two numeric fragments.
  assert.equal(data.summary.formsWithHit, Object.keys(data.forms).length);
  assert.equal(data.summary.formsWithHit, 2662);
  assert.equal(data.summary.positionsWithHit, 10007);
  const {queries} = require('../tools/tosefta/dictionary_lookup.cjs');
  assert.deepEqual(queries("אומ'"), []);
  assert.deepEqual(queries('ובשדה').map(t => t.map(q => q.key)), [['ובשדה'], ['בשדה'], ['שדה']]);
  assert.ok(data.forms['ובארץ'].every(h => h[3] === 'proclitic' && /ארץ/.test(h[2].normalize('NFD').replace(/[^א-ת]/g, ''))));
});

test('same-form Academy analyses elsewhere carry a count and a Maʾagarim passage', () => {
  const window = {};
  load('tosefta-dictionary.js', window);
  const list = window.TOSEFTA_DICTIONARY.elsewhere['פירות'];
  assert.equal(list[0][0].normalize('NFD').replace(/[^א-ת]/g, ''), 'פרי');
  assert.ok(list[0][1] > 100 && /^\d{12} \d\d$/.test(list[0][3]) && Number.isInteger(list[0][4]));
  assert.ok(!JSON.stringify(window.TOSEFTA_DICTIONARY.elsewhere).includes('ציטוט'));
});
