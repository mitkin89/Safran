'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const window = {};
function script(file) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {window, URL, URLSearchParams});
}
script('library-midrash-rabbah.js');
const cards = window.MidrashRabbah;
for (const dir of ['qumran-maagarim', 'supplement-maagarim']) {
  for (const file of fs.readdirSync(path.join(__dirname, '..', dir))) {
    if (file.endsWith('.js')) script(dir + '/' + file);
  }
}
const scrolls = window.QUMRAN_BOOKS, supplements = window.SUPPLEMENT_BOOKS;

test('all supplemental editions load from the reader and have unique source positions', async () => {
  const sources = new Set(), works = new Set();
  let total = 0, notes = 0;
  assert.equal(Object.keys(scrolls).length, 21);
  assert.equal(Object.keys(supplements).length, 3);
  for (const b of Object.values({...scrolls, ...supplements})) {
    const title = b.title;
    let loaded;
    await cards.load({entry:{kind:'he',title}, textHash:'invalid'}, async (file,get) => {
      script(file);
      const value = get();
      if (/-maagarim\//.test(file)) loaded = value; // nur die Ausgabe selbst, nicht die nachgeladenen Wörterbücher
      return value;
    });
    assert.equal(loaded?.textHash,b.textHash);
    assert.equal(!!b.scroll, title in scrolls);
    for (const [address,[size,,rows]] of Object.entries(b.units)) {
      const [part] = JSON.parse(address);
      if (title === 'Halakhot Gedolot') assert.equal(part,'Introduction');
      total += size;
      let previous = -1;
      for (const [i,r,p,pos,id] of rows) {
        assert.ok(i > previous && i < size && pos > 0 && id > 0);
        previous = i;
        const [work,mm,witness] = b.passages[p];
        assert.ok(witness);
        assert.match(mm,/^\d{12} \d{2}$/);
        works.add(work);
        const key = [work,mm,pos].join('/');
        assert.ok(!sources.has(key), key);
        sources.add(key);
        if (title === "Megillat Ta'anit") {
          assert.equal(work,535000);
          const months = 'Nisan Iyar Sivan Tammuz Av Elul Tishrei Cheshvan Kislev Tevet Shevat Adar'.split(' ');
          assert.equal(part, months[Number(mm.slice(3,6))-1]);
        }
        if (title === 'Pesach Haggadah') assert.equal(part, 'Magid');
        const [surface,items,,rule] = b.readings[r];
        if (b.scroll) assert.match(surface,/^[א-ת]+$/);
        if (rule === 'quote' || rule === 'language') {
          notes++;
          assert.equal(items[0][1],'0');
        } else assert.ok(items.every(([label,entry]) => label && label !== '?' && Number(entry) > 0));
      }
    }
  }
  assert.equal(total,73308);
  assert.equal(works.size,21);
  assert.equal(sources.size,27965);
  assert.equal(notes,2288);
});

test('the Four Questions link to the Haggadah source', () => {
  const b = supplements['Pesach Haggadah'];
  const row = b.units['["Magid","Four Questions",1]'][2].find(r=>r[0]===1);
  assert.equal(b.readings[row[1]][0],'נשתנה');
  const card = cards.card(b,row,null,'local.json');
  assert.equal(card.analyses[0].code,'33358');
  assert.match(card.maagarim.links[0].url,/mishibbur=572001&mm15=000000001010\+60&mismilla=3$/);
});

test('the War Scroll concordance preserves the ETCBC edition, fragment, line and token', async () => {
  const b = scrolls['War Scroll (1QM)'];
  const row = b.units['[0,0]'][2][0];
  assert.equal(b.readings[row[1]][0],'המלחמה');
  assert.equal(b.passages[row[2]][2],'Qumran, 1Q, 33');
  const card = cards.card(b,row,null,'local.json');
  assert.equal(card.analyses[0].code,'17646');
  assert.match(card.maagarim.links[0].url,/mishibbur=7000&mm15=000000001010\+00&mismilla=4$/);
  const index = await cards.concordance(card.analyses[0].academy,async (file,get) => {
    script(file);
    return get();
  });
  assert.equal(index.books.qumran.length,21);
  assert.equal(index.books.supplement.length,3);
  assert.ok(index.rows.flatMap(row=>row.hits).some(hit=>hit.title===b.title && hit.token===3 &&
    hit.version==='Qumran-Rollen, nichtbiblisch (ETCBC DSS)' && hit.rel==='local.json' &&
    hit.path.length===1 && hit.path[0]===0 && hit.label==='1'));
});
