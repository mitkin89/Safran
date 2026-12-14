'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Reader = require('../reader.js');

const app = path.join(__dirname, '..');
const window = {Reader};
function script(file) {
  vm.runInNewContext(fs.readFileSync(path.join(app, file), 'utf8'), {window, URL, URLSearchParams});
}
script('library-midrash-rabbah.js');
const cards = window.MidrashRabbah;
for (const file of fs.readdirSync(path.join(app, 'bavli-maagarim'))) {
  if (file.endsWith('.js')) script('bavli-maagarim/' + file);
}
const books = window.BAVLI_BOOKS;

test('all 37 Bavli tractates retain unique word positions and identifiable witnesses', () => {
  const sources = new Set();
  let total = 0, lexical = 0, notes = 0;
  for (const [title,book] of Object.entries(books)) {
    assert.equal(book.title,title);
    assert.match(book.textHash,/^[a-f0-9]{64}$/);
    const work = book.passages[0][0];
    assert.ok(work > 80000 && work <= 80058 && !sources.has(work));
    sources.add(work);
    const used = new Set();
    for (const [address,[size,,rows]] of Object.entries(book.units)) {
      const [page,line] = JSON.parse(address);
      assert.ok(Number.isInteger(page) && page >= (title === 'Tamid' ? 49 : 2) && line >= 0);
      total += size;
      let previous = -1;
      for (const [i,r,p,pos,id] of rows) {
        const [code,mm,witness] = book.passages[p];
        assert.equal(code,work);
        assert.ok(witness && id > 0 && pos > 0 && i < size && previous < i);
        previous = i;
        assert.match(mm,/^\d{12} \d{2}$/);
        assert.ok(!used.has(mm+'/'+pos));
        used.add(mm+'/'+pos);
        const [surface,items,,rule] = book.readings[r];
        assert.ok(surface !== "מתני'" && surface !== "גמ'");
        if (rule === 'quote' || rule === 'language') {
          assert.equal(items[0][1],'0');
          notes++;
        } else {
          assert.ok(items.length && items.every(([label,entry])=>label && label!=='?' && Number(entry)>0));
          lexical++;
        }
      }
    }
    assert.ok(used.size > 0);
  }
  assert.equal(sources.size,37);
  assert.deepEqual([total,lexical,notes],[1855937,624536,471260]);
});

test('Berakhot 2a distinguishes language markers, quotations and a lexical card', async () => {
  const b = books.Berakhot;
  const rows = b.units['[2,7]'][2];
  for (const [i,rule] of [[0,'language'],[5,'quote']]) {
    const row = rows.find(r=>r[0]===i);
    assert.equal(b.readings[row[1]][3],rule);
    assert.equal(cards.card(b,row).analyses.length,0);
  }
  const card = cards.card(b,b.units['[2,5]'][2].find(r=>r[0]===5),null,'he.json');
  assert.match(card.maagarim.links[0].url,/mishibbur=80001&mm15=001001001010\+00&mismilla=10$/);
  const a = card.analyses[0];
  assert.equal(a.academy.corpus,'bavli');
  assert.equal(a.code,'1320');
  const index = await cards.concordance(a.academy,async (file,get)=>{script(file);return get();});
  assert.equal(index.books.bavli.length,37);
  const hit = index.rows.flatMap(row=>row.hits).find(h=>h.rel==='he.json' && h.path[0]===2 && h.label==='6' && h.token===5);
  assert.equal(Reader.dafLabel(hit.path[0]),'2a');
});

test('no passage is borrowed for pages missing from the source', () => {
  for (const [book,missing] of [[books.Nedarim,[2,89,102]],[books.Tamid,[60,64,65]]]) {
    const entries = Object.entries(book.units).filter(([a])=>missing.includes(JSON.parse(a)[0]));
    assert.ok(entries.length && entries.every(([,u])=>!u[2].length));
  }
  assert.equal(Reader.dafLabel(JSON.parse(Object.keys(books.Tamid.units)[0])[0]),'25b');
});
