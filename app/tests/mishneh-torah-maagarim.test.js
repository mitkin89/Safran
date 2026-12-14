'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = path.join(__dirname, '..');
const window = {};
function script(file) {
  vm.runInNewContext(fs.readFileSync(path.join(app, file), 'utf8'), {window, URL, URLSearchParams});
}
function section(name) {
  script('mishneh-torah-maagarim/' + name);
  const book = Object.values(window.MISHNEH_TORAH_BOOKS)[0];
  delete window.MISHNEH_TORAH_BOOKS[book.title];
  return book;
}
script('library-midrash-rabbah.js');
const cards = window.MidrashRabbah;

test('all 88 sections have ordered positions and distinct Academy evidence with witnesses', () => {
  const works = new Set(), seen = new Set();
  const files = fs.readdirSync(path.join(app, 'mishneh-torah-maagarim')).filter(f => f.endsWith('.js'));
  assert.equal(files.length, 88);
  let words = 0, lexical = 0, notes = 0;
  for (const file of files) {
    const book = section(file);
    assert.equal(file, book.title.slice('Mishneh Torah, '.length).toLowerCase().replace(/[^a-z]+/g,'-') + '.js');
    assert.match(book.textHash, /^[a-f0-9]{64}$/);
    for (const [work, mm, witness] of book.passages) {
      works.add(work);
      assert.match(mm, /^\d{12} \d{2}$/);
      assert.ok(witness);
    }
    for (const [size, , records] of Object.values(book.units)) {
      words += size;
      let prev = -1;
      for (const [n, r, p, pos, id] of records) {
        assert.ok(prev < n && n < size && pos > 0 && id > 0);
        prev = n;
        const [work, mm] = book.passages[p];
        const key = work + '/' + mm + '/' + pos;
        assert.ok(!seen.has(key));
        seen.add(key);
        const [, items, , rule] = book.readings[r];
        if (rule === 'quote' || rule === 'language') {
          assert.equal(items[0][1], '0');
          notes++;
        } else {
          assert.ok(items.every(([label, code]) => label && Number(code) > 0));
          lexical++;
        }
      }
    }
  }
  assert.equal(works.size, 15);
  assert.deepEqual([words, lexical, notes], [774675, 658975, 19951]);
});

test('introduction and witness changes survive the section boundaries', () => {
  const negative = section('negative-mitzvot.js');
  assert.match(negative.passages.at(-1)[1], /^004/);
  const oaths = section('oaths.js');
  assert.match(oaths.passages[0][2], /Oxford/);
  assert.ok(oaths.passages.some(([, mm, witness]) => mm.startsWith('001002003') && witness.includes('Sutro')));
});

test('the card resolves the actual entry, cross-corpus counts and reader address', async () => {
  const book = section('foundations-of-the-torah.js');
  const card = cards.card(book, book.units['[0,0]'][2][0], null, 'local.json');
  assert.equal(card.analyses[0].lemma, 'יְסוֹד');
  assert.match(card.maagarim.links[0].url, /mishibbur=270001&mm15=001001001010\+00&mismilla=2$/);
  const index = await cards.concordance(card.analyses[0].academy, async (file, get) => {
    script(file);
    return get();
  });
  const hits = index.rows.flatMap(row => row.hits);
  assert.equal(hits.filter(h => h.corpus === 'mishneh-torah').length, 62);
  assert.equal(hits.filter(h => h.corpus === 'yerushalmi').length, 18);
  assert.equal(hits.filter(h => h.corpus === 'midrash-rabbah').length, 9);
  assert.ok(hits.some(h => h.rel === 'local.json' && h.path[0] === 0 && h.label === '1' && h.token === 0));
});

test('Jeruschalmi distinguishes lexical analysis, an unassigned word and non-lexical notes', () => {
  script('yerushalmi-maagarim/berakhot.js');
  const book = window.YERUSHALMI_BOOKS['Jerusalem Talmud Berakhot'];
  const records = book.units['[0,0,1]'][2];
  const verb = cards.card(book, records.find(r => r[0] === 10));
  assert.equal(verb.analyses[0].lemma, 'כנס');
  assert.equal(verb.analyses[0].description, 'Nifal · Partizip');
  assert.ok(verb.hints.includes('Handschrift Leiden'));
  for (const i of [0,5]) {
    const note = cards.card(book, records[i]);
    assert.ok(note.unknown && note.maagarim.links.length);
    assert.equal(note.analyses.length, 0);
  }
  assert.equal(cards.card(book, null).status, 'unresolved');
});
