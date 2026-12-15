'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const title = 'Bereshit Rabbah';
const window = {Morph:require('../morph.js'), MishnahMorph:require('../mishnah-morph.js')};
function script(file) {
  vm.runInNewContext(fs.readFileSync(require.resolve('../'+file), 'utf8'), {window, URL, URLSearchParams});
}
script('library-midrash-rabbah.js');
script('midrash-rabbah-maagarim/bereshit.js');
script('midrash-rabbah-context/bereshit.js');
const book = window.MIDRASH_RABBAH_BOOKS[title];
const data = window.MIDRASH_RABBAH_CONTEXT[title];
const api = window.MidrashRabbah;
function at(p, n, word, edition=book) {
  const address = JSON.stringify([0,p-1]);
  const record = book.units[address][2].find(r=>r[0]===n-1);
  return api.card(edition,record,null,'local',word ?? data.units[address][n-1][0],[address,n-1]);
}

test('Bereshit Rabbah loads the context supplement only for the Hebrew edition', async () => {
  const files = [];
  const lazy = async (file,get) => { files.push(file); return get(); };
  await api.load({entry:{title,kind:'de'},textHash:book.textHash},lazy);
  assert.equal(files.length,0);
  await api.load({entry:{title,kind:'he'},textHash:book.textHash},lazy);
  assert.ok(files.includes('midrash-rabbah-context/bereshit.js'));
});

test('Bereshit Rabbah 1 preserves all positions and local Academy links', () => {
  assert.equal(data.textHash,book.textHash);
  let count=0, linked=0, uncertain=0;
  for (const [address, entries] of Object.entries(data.units)) {
    const [chapter,paragraph]=JSON.parse(address);
    assert.equal(chapter,0);
    assert.equal(entries.length,book.units[address][0]);
    for (const [i,entry] of entries.entries()) {
      const result=at(paragraph+1,i+1);
      const [first]=result.analyses;
      assert.equal(first.corpus,'midrash-rabbah');
      assert.ok(first.lemma && first.morph && first.description && first.gloss && first.note);
      assert.equal(result.status==='partial',entry[5]==='unsicher');
      assert.equal(first.academy,undefined);
      if (result.maagarim) {
        assert.ok(result.analyses.some(a=>a.academy));
        linked++;
      }
      if (result.status==='partial') uncertain++;
      count++;
    }
  }
  assert.deepEqual([count,linked,uncertain],[2446,573,141]);
});

test('identical pointed words keep different senses, roles and languages', () => {
  assert.equal(at(1,7).status,'partial');
  assert.match(at(1,14).analyses[1].description,/Stellenzuordnung/);
  assert.equal(at(1,19).analyses[0].head,'אית');
  assert.equal(at(4,12).analyses[0].head,'יש');
  assert.match(at(4,12).analyses[0].description,/Konjunktion.*Existenzpartikel/);
  assert.equal(at(1,60).analyses[0].morph,'HNp');
  assert.match(at(1,61).analyses[0].description,/Subjektklitikon.*1\. Pers\./);
  assert.equal(at(1,117).analyses[0].gloss,'kleine Türen');
  assert.equal(at(3,25).analyses[0].gloss,'Luft darin');
  assert.equal(at(3,35).analyses[0].gloss,'sein Lebensatem');
  assert.match(at(4,170).badge,/unsicher/);
  assert.match(at(4,170).analyses[0].note,/Levy.*Krauss.*Jastrow/);
  assert.match(at(6,17,'יָדַע').analyses[0].description,/Hebräisch.*Perfekt/);
  assert.match(at(6,59,'יָדַע').analyses[0].description,/Aramäisch.*Partizip/);
  assert.match(at(7,69).analyses[0].note,/Endung/);
  assert.equal(at(15,362).analyses[0].gloss,'wie das andere');
});

test('another pointing, an unreviewed chapter or a mismatched index keeps the base card', () => {
  for (const result of [at(1,14,'פדגוג'), at(1,14,'פִּדְּגוֹג'), at(1,14,undefined,{...book,textHash:'different'}),
      api.card(book,null,null,'local','רַבִּי',['[1,0]',0])]) {
    assert.ok(!result.analyses.some(a=>a.corpus==='midrash-rabbah'));
  }
  assert.equal(at(1,14).maagarim.links[0].title,'Wortbeleg 114639');
  assert.equal(at(1,24).maagarim.links[0].title,'Wortbeleg 114649');
});
