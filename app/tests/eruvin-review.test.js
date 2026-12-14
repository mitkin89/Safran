'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const window = {Morph:require('../morph.js'), BavliMorph:require('../bavli-core.js')};
for (const name of ['library-midrash-rabbah', 'rabbinic-lemmas', 'bavli-maagarim/eruvin',
                    'bavli-context/eruvin', 'gemara/eruvin']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', name+'.js'), 'utf8'),
                     {window, URL, URLSearchParams});
}

function at(address, wordNumber, word) {
  const book = window.BAVLI_BOOKS.Eruvin;
  const i = wordNumber - 1;
  return window.MidrashRabbah.card(book, book.units[address][2].find(r=>r[0]===i),
                                   null, 'local', word, [address, i]);
}

test('Eruvin 6a distinguishes a prepositional complement from the name Ilai', () => {
  const card = at('[10,3]', 20, 'עִלַּאי');
  assert.match(card.badge, /KI-Einzelprüfung im Satz/);
  const a = card.analyses[0];
  assert.equal(a.lemma, 'על');
  assert.equal(a.gloss, 'mir');
  assert.match(a.description, /Präposition.*Pronominalsuffix.*1. Pers.*Sg/);
  assert.match(a.note, /לא תפלוג/);
  assert.doesNotMatch(at('[10,3]', 20, 'עילאי').badge || '', /Einzelprüfung/);
});

test('Eruvin 92a shows competing stem assignments and the agricultural context', () => {
  const card = at('[182,9]', 8, 'מִנַּכְרָא');
  assert.match(card.badge, /weiterhin unsicher/);
  assert.match(card.analyses[0].description, /Itpe.*Partizip.*f\., Sg/);
  assert.match(card.analyses[0].note, /Ithpa.*Jastrow/);
  const seeds = at('[182,12]', 10, 'זְרָעִין').analyses[0];
  assert.equal(seeds.gloss, 'die Saaten');
  assert.match(seeds.description, /Hebräisch.*Pl\..*Subjekt/);
});
