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
script('library-midrash-rabbah.js');
const cards = window.MidrashRabbah;
const works = new Map([
  ['Mekhilta DeRabbi Yishmael', 6000], ['Sifra', 18000], ['Sifrei Bamidbar', 21001],
  ['Sifrei Devarim', 21002], ['Mekhilta DeRabbi Shimon Ben Yochai', 32000], ['Sifrei Zuta', 47001]
]);
for (const name of works.keys()) script('halakhic-midrash-maagarim/' + name.toLowerCase().replaceAll(' ', '-') + '.js');
const books = window.HALAKHIC_MIDRASH_BOOKS;

test('six editions have unique evidence within the right piska or biblical chapter', () => {
  let total = 0;
  for (const [title, work] of works) {
    const book = books[title];
    assert.match(book.textHash, /^[a-f0-9]{64}$/);
    const seen = new Set();
    for (const [address,[size,,rows]] of Object.entries(book.units)) {
      const parts = JSON.parse(address);
      total += size;
      let previous = -1;
      for (const [i,r,p,pos,id] of rows) {
        assert.ok(i > previous && i < size && id > 0 && pos > 0);
        previous = i;
        const [code,mm,witness] = book.passages[p];
        assert.equal(work, code);
        assert.ok(witness);
        assert.match(mm,/^\d{12} \d{2}$/);
        assert.ok(!seen.has(mm+'/'+pos));
        seen.add(mm+'/'+pos);
        if (work === 21001 || work === 21002) assert.equal(Number(mm.slice(6,9)), parts[0]+1);
        if (work === 47001) assert.equal(Number(mm.slice(3,6)), parts[0]+1);
        if (work === 32000) {
          assert.equal(parts[0], '');
          assert.equal(Number(mm.slice(3,6)), parts[1]+1);
        }
        const [,items,,rule] = book.readings[r];
        if (rule === 'quote' || rule === 'language') assert.equal(items[0][1], '0');
        else assert.ok(items.every(([label,entry]) => label && label !== '?' && Number(entry) > 0));
      }
    }
    assert.ok(seen.size > 10000);
  }
  assert.equal(total, 483938);
});

test('Sifra preserves the named opening and marks the abbreviated verb', () => {
  const b = books.Sifra;
  const rows = b.units['["Baraita DeRabbi Yishmael",0]'][2];
  assert.deepEqual(Array.from(rows,r=>r[4]), [317400,317401,317402]);
  assert.equal(b.readings[rows[2][1]][3], 'abbreviation');
  assert.equal(cards.card(b,rows[2]).analyses[0].description, 'Qal · Partizip');
  assert.equal(cards.analysis('תַּלְמוּד לוֹמַר [צירוף מילים]', '36059').lemma, 'תַּלְמוּד לוֹמַר');
});

test('Mekhilta references round trip through the word card and concordance', async () => {
  const b = books['Mekhilta DeRabbi Yishmael'];
  const rows = b.units['["Tractate Pischa",0,0]'][2];
  assert.ok(rows.every(r=>r[0]>=3)); // parenthesized Exodus citation
  const card = cards.card(b, rows.find(r=>r[0]===12), null, 'local.json');
  assert.equal(card.analyses[0].code,'33242');
  assert.match(card.maagarim.links[0].url,/mishibbur=6000&mm15=000001000010\+00&mismilla=11$/);
  const index = await cards.concordance(card.analyses[0].academy, async (file,get) => {
    script(file);
    return get();
  });
  assert.equal(index.books['halakhic-midrash'].length, 6);
  assert.ok(index.rows.flatMap(row=>row.hits).some(hit=>hit.rel==='local.json' && hit.token===12 &&
    hit.path[0]==='Tractate Pischa' && hit.path[1]===0 && hit.label==='1'));
});
