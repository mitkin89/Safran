'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const directory = path.resolve(__dirname, '../mishnah-kaufmann-image');

function at(book, chapter, mishnah, position) {
  const d = require(path.join(directory, book + '.js'));
  return d.forms[d.sources[d.title].chapters[chapter - 1][mishnah - 1][position - 1]];
}

test('Kaufmann review keeps counts and evidence tied to occurrences in all six orders', () => {
  const files = fs.readdirSync(directory).filter(file => file.endsWith('.js'));
  assert.equal(files.length, 63);
  let tokens = 0, checked = 0;
  for (const file of files) {
    const d = require(path.join(directory, file));
    const counts = Array(d.forms.length).fill(0);
    const stats = {candidate:0, ambiguous:0, unresolved:0, checked:0};
    for (const id of d.sources[d.title].chapters.flat(2)) {
      if (id == null) continue;
      const f = d.forms[id];
      counts[id]++;
      tokens++;
      const status = ['unresolved', 'candidate'][f.analyses.length] || 'ambiguous';
      assert.equal(f.status, status);
      stats[status]++;
      if (f.contextReview) {
        checked++;
        stats.checked++;
        if (f.maagarim) {
          assert.equal(f.count, 1);
          assert.equal(f.maagarim.links[0].title, d.title);
          assert.match(f.maagarim.links[0].url, /mishibbur=31000&mm15=\d{12}\+(00|10)&mismilla=\d+$/);
        }
      }
    }
    assert.deepEqual(counts, d.forms.map(f => f.count), file);
    assert.deepEqual(stats, d.coverage.contextReview, file);
    assert.equal(stats.unresolved, d.coverage.noAnalysis);
  }
  assert.equal(tokens, 186848);
  assert.equal(checked, 46113);
});

test('same spelling of מטמין retains different stems in the two contexts', () => {
  const a = at('terumot', 3, 4, 43), b = at('kelim', 7, 5, 7);
  assert.equal(a.word, b.word);
  assert.equal(a.analyses[0].morph,'HVprmpa');
  assert.equal(b.analyses[0].morph,'HVtrmpa');
});

test('fragments do not receive a free-standing lemma and a clause break blocks construct', () => {
  assert.equal(at('gittin', 7, 6, 21).maagarim, undefined);
  const f = at('berakhot', 6, 3, 5);
  assert.deepEqual(f.morphologyWordGroup.parts,['גידול','יו']);
  assert.equal(f.analyses.length,0);
  assert.equal(at('horayot', 2, 6, 11).analyses[0].morph, 'HNcfsa');
  assert.equal(at('zevachim', 6, 2, 1).analyses[0].morph, 'HNcfsc');
  assert.equal(at('makkot', 3, 8, 13).analyses[0].morph, 'HVti2ms');
});

test('quoted biblical analysis is attributed and marked as a candidate', () => {
  const f = at('peah', 7, 7, 31);
  assert.match(f.contextReview, /OSHB · Leviticus 19:10/);
  assert.equal(f.status, 'candidate');
  assert.equal(f.analyses[0].lemma, 'עלל');
});
