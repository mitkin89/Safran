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
script('bavli-maagarim/berakhot.js');
script('rabbinic-lemmas.js');
const book = window.BAVLI_BOOKS.Berakhot;
const cards = window.MidrashRabbah;
const open = (word, title = 'Berakhot') => cards.card({title}, null, null, 'local.json', word);

test('a language note keeps its positional link and gains a separate dictionary suggestion', () => {
  const row = book.units['[2,5]'][2][1];
  const base = cards.card(book, row, null, 'local.json');
  const next = cards.card(book, row, null, 'local.json', 'הֵיכָא');
  assert.equal(base.analyses.length,0);
  assert.deepEqual(next.maagarim, base.maagarim);
  assert.ok(next.hints.includes(base.unknown));
  assert.equal(next.analyses[0].lemma, 'הֵיכָא');
  assert.equal(next.analyses[0].academy, undefined);
  assert.equal(next.analyses[0].dictionaries.map(d=>d.label).join(','),'Jastrow,Levy');
});

test('dictionary proposals never supersede an Academy analysis or extend to Mishnah', () => {
  const row = book.units['[2,5]'][2][4];
  const base = cards.card(book, row, null, 'local.json');
  assert.ok(base.analyses[0].academy);
  assert.deepEqual(cards.card(book, row, null, 'local.json', 'הֵיכָא'),base);
  assert.equal(open('הֵיכָא','Mishnah Berakhot').analyses.length,0);
  assert.equal(open('ר׳').analyses.length,0);
  assert.equal(open('שבת').analyses.length,0);
});

test('pointed comparisons distinguish the lemma from an inflected or prefixed form', () => {
  assert.equal(open('אוֹמֵר').analyses[0].lemma,'אמר');
  assert.equal(open('פִּי').analyses[0].lemma,'פֶּה'.normalize('NFD'));
  assert.equal(open('לֵיהּ').analyses[0].lemma,'לְ־');
  assert.equal(open('מִינֵּיהּ').analyses[0].lemma,'מִן');
  assert.match(open('דְּאָמַר').analyses[0].description,/Vorsilbe ד/);
  assert.notEqual(open('לֵיהּ','Jerusalem Talmud Berakhot').analyses[0]?.method,'grammar');
  assert.equal(open('ליה').analyses.length,0);
});

test('all generated proposals identify their lexical sources and keep grammar rules local', () => {
  const {forms,dictionaries} = window.RABBINIC_LEMMAS;
  for (const [scope,table] of Object.entries(forms)) {
    for (const [word,[head,method,count,ids]] of Object.entries(table)) {
      assert.match(word,/^[א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7]+$/u);
      assert.equal(word,word.normalize('NFD'));
      assert.ok(head && (ids.length || method === 'grammar') && ids.every(i=>dictionaries[i]));
      if (method === 'parallel') assert.ok(count >= 3 && scope === 'general');
      if (method === 'plain') assert.ok(ids.length >= 2);
      if (method === 'grammar') {
        assert.equal(scope,'bavli');
        const [analysis,,page,,marked] = window.RABBINIC_LEMMAS.grammar[word];
        assert.ok(analysis && page && typeof marked === 'boolean');
        assert.equal(cards.suggestion(word,'bavli','language').method,'grammar');
        assert.notEqual(cards.suggestion(word,'bavli','quote')?.method,'grammar');
        if (marked) assert.notEqual(cards.suggestion(word,'bavli','open')?.method,'grammar');
      }
    }
  }
});

test('Bavli forms distinguish personal suffixes, participles and citation formulae', () => {
  const match = word => cards.suggestion(word,'bavli','language');
  assert.match(match('לֵיהּ').description, /3. Person m. Sg./);
  assert.match(match('לַהּ').description, /3. Person f. Sg./);
  assert.match(match('לַן').description, /1. Person Pl./);
  assert.match(match('מִינֵּיהּ').note, /Sokoloff .*683.*Siegal .*92–93/);
  assert.equal(match('תְּנַן').lemma, 'תני');
  assert.match(match('תְּנַן').description, /1. Person Pl./);
  assert.match(match('תַּנְיָא').description, /Partizip Passiv/);
  assert.match(match('קָאָמַר').description, /Partizip Aktiv/);
  assert.equal(match('דִּכְתִיב').lemma, 'כתב');
  assert.equal(match('מַאי').gloss, 'was?');
  assert.notEqual(cards.suggestion('לֵיהּ','tosefta','language')?.method,'grammar');
});
