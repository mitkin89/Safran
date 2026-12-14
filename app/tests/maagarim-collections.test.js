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
const works = new Map([
  ['Avot DeRabbi Natan', 622000], ['Avot DeRabbi Natan, Recension B', 623000],
  ['Tractate Soferim', 608000], ['Tractate Semachot', 614000],
  ['Tractate Kallah Rabbati', 644000], ['Tractate Kallah', 605000],
  ['Tractate Derekh Eretz Rabbah', 620000], ['Tractate Derekh Eretz Zuta', 621000],
  ['Ben Sira', 3000], ['Kuzari', 280000], ['Pesikta DeRav Kahana', 75000],
  ['Midrash Shmuel', 743000], ['Midrash Mishlei', 701000], ['Midrash Tehillim', 91000],
  ['Seder Olam Rabbah', 19000], ['Tanna DeBei Eliyahu Zuta', 17000], ['Tanna DeBei Eliyahu Rabbah', 16000],
  ['Sefer Yetzirah', 46000], ['Pirkei DeRabbi Eliezer', 640000], ['Pesikta Rabbati', 637000],
  ['Midrash Tanchuma Buber', 712000], ['Midrash Tanchuma', 773000]
]);
const books = {};
for (const corpus of ['aggadic-midrash', 'minor-tractates', 'other-hebrew']) {
  const dir = corpus + '-maagarim';
  for (const file of fs.readdirSync(path.join(__dirname, '..', dir))) {
    if (file.endsWith('.js')) script(dir + '/' + file);
  }
  Object.assign(books, window[corpus.toUpperCase().replaceAll('-', '_') + '_BOOKS']);
}

test('each alignment has a unique source position, witness and valid word index', () => {
  let total = 0;
  for (const [title, work] of works) {
    const book = books[title];
    assert.match(book.textHash, /^[a-f0-9]{64}$/);
    const used = new Set();
    for (const [address,[size,,rows]] of Object.entries(book.units)) {
      const [chapter,section,paragraph] = JSON.parse(address);
      total += size;
      let previous = -1;
      for (const [i,r,p,pos,id] of rows) {
        assert.ok(i > previous && i < size && id > 0 && pos > 0);
        previous = i;
        const [code,mm,witness] = book.passages[p];
        if (work === 17000 && chapter !== '') {
          assert.equal(code,429000);
          assert.equal(chapter,'Additions to Seder Eliyahu Zuta');
          assert.equal(section,'Pirkei Derech Eretz');
          assert.equal(Number(mm.slice(0,3)),16+paragraph);
        } else {
          assert.equal(work, code);
          if (work === 17000) assert.equal(Number(mm.slice(0,3)),section+1);
        }
        if (work === 712000) assert.equal(chapter.startsWith('Appendix to '), Number(mm.slice(6,9)) >= 100);
        if (work === 637000 && chapter !== '') {
          assert.equal(chapter,'Supplement A');
          assert.equal(Number(mm.slice(0,3)),[18,17,44][section]);
          assert.equal(mm.slice(3,6),'002');
        }
        if (work === 19000) assert.equal(Number(mm.slice(6,9)),section+1);
        if (work === 16000) assert.equal(Number(mm.slice(0,3)),chapter+1);
        if (work === 640000) assert.equal(Number(mm.slice(6,9)),chapter+1);
        assert.ok(witness);
        assert.match(mm,/^\d{12} \d{2}$/);
        assert.ok(!used.has(mm+'/'+pos));
        used.add(mm+'/'+pos);
        if (work === 623000 || work === 614000) assert.equal(chapter, '');
        if (work === 91000 || work === 75000 || work === 743000 || work === 280000)
          assert.equal(Number(mm.slice(3,6)), chapter+1);
        if (work === 91000) assert.ok(chapter < 119);
        if (work === 701000) assert.equal(Number(mm.slice(0,3)), chapter+1);
        const [,items,,rule] = book.readings[r];
        if (rule === 'quote' || rule === 'language') assert.equal(items[0][1], '0');
        else assert.ok(items.every(([label,entry]) => label && label !== '?' && Number(entry) > 0));
      }
    }
    assert.ok(used.size > 500, title);
  }
  assert.equal(total, 443336 + 718646);
});

test('displaced chapters in Kallah Rabbati and Ben Sira follow the source order', () => {
  for (const [title,chapter,expected] of [['Tractate Kallah Rabbati',8,5],['Ben Sira',31,34],['Ben Sira',32,35]]) {
    const b = books[title], offset = title === 'Ben Sira' ? 6 : 3;
    const matches = Object.entries(b.units).filter(([a])=>JSON.parse(a)[0]===chapter-1).flatMap(([,u])=>u[2]);
    assert.ok(matches.length > 100);
    for (const r of matches) assert.equal(Number(b.passages[r[2]][1].slice(offset,offset+3)), expected);
  }
  assert.equal(books['Ben Sira'].units['[34,8]'][2].length,0);
});

test('a named section opens its word card and links back from the concordance', async () => {
  const b = books['Tractate Derekh Eretz Zuta'];
  const row = b.units['["Section on Peace",0]'][2].find(r=>r[0]===2);
  const card = cards.card(b,row,null,'local.json');
  assert.equal(card.analyses[0].code,'5262');
  assert.match(card.maagarim.links[0].url,/mishibbur=621000&mm15=000000011010\+04&mismilla=6$/);
  const index = await cards.concordance(card.analyses[0].academy, async (file,get) => {
    script(file);
    return get();
  });
  assert.equal(index.books['minor-tractates'].length,8);
  assert.equal(index.books['aggadic-midrash'].length,11);
  assert.equal(index.books['other-hebrew'].length,3);
  assert.ok(index.rows.flatMap(row=>row.hits).some(hit=>hit.rel==='local.json' && hit.token===2 &&
    hit.path.length===1 && hit.path[0]==='Section on Peace' && hit.label==='1'));
});

test('the second Eliyahu Zuta source links to a nested Sefaria appendix', async () => {
  const b = books['Tanna DeBei Eliyahu Zuta'];
  const address = ['Additions to Seder Eliyahu Zuta','Pirkei Derech Eretz'];
  const row = b.units[JSON.stringify([...address,0])][2].find(r=>r[0]===19);
  const card = cards.card(b,row,null,'zuta.json');
  assert.equal(card.analyses[0].code,'32989');
  assert.match(card.maagarim.links[0].url,/mishibbur=429000&mm15=016000001010\+09&mismilla=12$/);
  const index = await cards.concordance(card.analyses[0].academy,async (file,get) => {
    script(file);
    return get();
  });
  const hit = index.rows.flatMap(row=>row.hits).find(h=>h.rel==='zuta.json' && h.token===19 && h.label==='1');
  assert.deepEqual(Array.from(hit.path),address);
});

test('Sefer Yetzirah keeps the nonsequential source numbering of chapter one', () => {
  const b = books['Sefer Yetzirah'];
  for (const [i,paragraph] of [[4,7],[5,8],[6,6],[7,5]]) {
    const rows = b.units[JSON.stringify([0,i])][2];
    assert.ok(rows.length);
    assert.ok(rows.every(r=>Number(b.passages[r[2]][1].slice(3,6))===paragraph));
  }
});
