'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const window = {};
for (const file of ['library-midrash-rabbah.js', 'yerushalmi-maagarim/berakhot.js', 'yerushalmi-context/berakhot.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {window, URL, URLSearchParams});
}
const book = window.YERUSHALMI_BOOKS['Jerusalem Talmud Berakhot'];
const data = window.YERUSHALMI_CONTEXT[book.title];
function at(section, pos, word, edition = book, chapter = 1, halakha = 1) {
  const address = JSON.stringify([chapter - 1, halakha - 1, section - 1]);
  const index = pos - 1;
  const row = edition.units[address]?.[2].find(r => r[0] === index);
  return window.MidrashRabbah.card(edition, row, null, 'local', word, [address, index]);
}

test('Berakhot covers all nine chapters, excluding the Mishnah and headings', () => {
  assert.equal(data.textHash, book.textHash);
  assert.deepEqual(Object.keys(data.units), Object.keys(book.units));
  assert.equal(Object.keys(data.units).length, 597);
  const chapters = Array(9).fill(0);
  const halakhot = new Set();
  for (const [address, [size, , rows, start]] of Object.entries(book.units)) {
    const [ch, hal, section] = JSON.parse(address);
    assert.ok(section > 0);
    halakhot.add(ch + ':' + hal);
    const ids = data.units[address];
    assert.equal(ids.length, size);
    for (let i = 0; i < start; i++) assert.equal(ids[i], null);
    for (let i = start; i < size; i++) {
      const [word, lemma, grammar, gloss, status] = data.readings[ids[i]];
      assert.ok(word && lemma && grammar && gloss);
      const card = at(section + 1, i + 1, word, book, ch + 1, hal + 1);
      const proposal = card.analyses[0];
      assert.equal(proposal.lemma, lemma);
      assert.equal(proposal.description, grammar);
      assert.equal(proposal.method, 'grammar');
      if (status === 'Formvergleich') assert.match(card.badge, /Formvergleich/);
      if (status === 'Nachprüfen') assert.equal(card.status, 'partial');
      if (rows.some(r => r[0] === i)) assert.ok(card.maagarim.links.length);
      chapters[ch]++;
    }
  }
  assert.equal(halakhot.size, 58);
  assert.deepEqual(chapters, [5794, 5639, 3887, 5208, 3359, 3129, 2354, 2632, 6143]);
});

test('sentence evidence and split tokens stay at their own positions', () => {
  for (const [ch, hal, sec, pos, word, gloss] of [
    [1,2,4,26,'חַכִּים','erkennt'], [2,3,13,32,'פְלִיגָא','steht im Widerspruch'],
    [3,4,15,10,'קָטַר','bindend'], [4,1,33,278,'מְחָטִין','Nadeln'],
    [5,2,5,65,'אִדְכָּר','erwähnte im Gebet'], [6,8,2,82,'חַמְרָא','Wein'],
    [7,5,5,48,'טָעַם','kostet'], [8,1,9,8,'עֲבִד','handelte'], [9,2,3,6,'זִיקָא','Komet']
  ]) {
    const a = at(sec, pos, word, book, ch, hal).analyses[0];
    assert.equal(a.gloss, gloss);
    assert.match(a.note, /Sokoloff.*Satzbeleg/);
  }
  for (const [i, word] of ['בְּהִמָּ','צְאוֹ'].entries()) {
    const card = at(12, 33 + i, word, book, 5, 1);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'מצא');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 2'));
  }
});

test('same root, distinct verbal forms, also without a positional Academy record', () => {
  const first = at(9, 6, 'מִתְחַמְיָא');
  const second = at(9, 11, 'מִתְחַמְיָא');
  assert.equal(first.maagarim, undefined);
  assert.ok(second.maagarim.links.length);
  assert.equal(first.analyses[0].lemma, 'חמי');
  assert.match(first.analyses[0].description, /Infinitiv/);
  assert.match(first.analyses[0].note, /Dalman.*349/);
  assert.notEqual(first.analyses[0].note, second.analyses[0].note);
  const finite = at(9, 22, 'דְּיִתְחַמּוּן').analyses[0];
  assert.equal(finite.lemma, 'חמי');
  assert.match(finite.description, /Imperfekt 3. m. Pl./);
  assert.equal(at(6, 17, 'שְׁנַיִם').analyses[0].gloss, 'zwei');
  assert.equal(at(23, 68, 'שָׁנִים').analyses[0].gloss, 'Jahre');
});

test('preserves differing Academy analyses and rejects other addresses, readings and editions', () => {
  const card = at(12, 8, 'לְשַׁקֵּעַ');
  assert.equal(card.status, 'partial');
  assert.match(card.analyses[0].description, /Piʿel oder Qal/);
  assert.equal(card.analyses[0].cardEntry, undefined);
  const same = at(2, 11, 'נִכְנָסִין');
  assert.equal(same.analyses[0].cardEntry, same.analyses[1]);
  assert.ok(same.analyses[1].academy.code);
  assert.match(card.analyses[1].description, /Qal/);
  assert.equal(card.analyses[1].academy.corpus, 'yerushalmi');
  for (const other of [at(9, 6, 'מתחמיא'), at(9, 6, 'מִתְחַמְיָא', {...book, textHash:'wrong'}),
    at(9, 5, 'מִתְחַמְיָא'), at(1, 1, 'מִתְחַמְיָא')]) {
    assert.ok(!other.analyses.some(a => a.method === 'grammar'));
  }
});
