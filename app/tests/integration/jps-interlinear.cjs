'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

global.window = {};
require('../../jps-il/index');
require('../../interlin/index');
const hashes = window.JPS_HEBREW_HASHES;
assert.deepEqual(Object.keys(hashes).sort(), window.INTERLIN_BOOKS.slice().sort());
let chapters = 0, verses = 0;
for (const [book, hash] of Object.entries(hashes)) {
  require('../../jps-il/' + book.replace(/ /g, '_'));
  const data = window.JPS_INTERLINEAR[book];
  const folder = path.join(__dirname, '../../bundled/own', book, 'he');
  const file = fs.readdirSync(folder).find(name => name.startsWith('Westminster'));
  const { text } = JSON.parse(fs.readFileSync(path.join(folder, file)));
  assert.equal(createHash('sha256').update(JSON.stringify(text)).digest('hex'), hash, book);
  chapters += text.length;
  let inBook = 0;
  text.forEach((chapter, c) => chapter.forEach((html, v) => {
    const ref = (c + 1) + ':' + (v + 1);
    if (book === 'Joshua' && ['21:36', '21:37'].includes(ref)) {
      assert.equal(data[ref], undefined);
      return;
    }
    const count = (html.match(/<span class="w"/g) || []).length;
    assert.ok(data[ref]?.length, book + ' ' + ref);
    for (const [indices, word, , meta] of data[ref]) {
      assert.ok(word.length);
      assert.ok(indices.length || meta?.kind === 'addition');
      assert.ok(indices.every(i => Number.isInteger(i) && i > 0 && i <= count), book + ' ' + ref);
    }
    inBook++;
  }));
  assert.equal(Object.keys(data).length, inBook);
  verses += inBook;
}
assert.equal(chapters, 929);
assert.equal(verses, 23204);
const jps = window.JPS_INTERLINEAR;
assert.deepEqual(jps.Genesis['1:1'].filter(([ix]) => ix.includes(1)).map(([, w]) => w), ['When', 'began']);
assert.deepEqual(jps.Deuteronomy['1:2'].find(([, w]) => w === 'Kadesh-barnea')[0], [9, 10]);
assert.deepEqual(jps.Psalms['106:1'][0], [[1, 2], 'Hallelujah']);
assert.deepEqual(jps.Ezekiel['24:24'].find(([, w]) => w === 'Ezekiel'), [[2], 'Ezekiel']);
console.log('JPS (1985): all 39 books, 929 chapters and 23204 interlinear verses verified');
