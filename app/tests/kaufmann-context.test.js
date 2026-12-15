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
  const totals = {Form:0, Kontext:0, Gruppe:0};
  for (const file of files) {
    const d = require(path.join(directory, file));
    const decisions = {};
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
      if (f.secondReview) {
        const method = f.secondReview;
        assert.ok(Object.hasOwn(totals, method));
        decisions[method] = (decisions[method] || 0) + 1;
        totals[method]++;
        assert.equal(f.count, 1);
        assert.equal(f.status, method === 'Gruppe' ? 'unresolved' : 'candidate');
        if (method === 'Gruppe') assert.ok(f.morphologyWordGroup.parts.length > 1);
        if (method === 'Form') assert.ok(f.maagarim);
      }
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
    assert.deepEqual(decisions, d.coverage.secondReview, file);
    assert.equal(stats.unresolved, d.coverage.noAnalysis);
  }
  assert.equal(tokens, 186848);
  assert.equal(checked, 46113);
  assert.deepEqual(totals, {Form:2506, Kontext:2172, Gruppe:236});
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

test('second review distinguishes the local subject of the same participle', () => {
  const masculine = at('negaim', 6, 3, 23), feminine = at('negaim', 9, 3, 28);
  for (const f of [masculine, feminine]) {
    assert.equal(f.secondReview, 'Form');
    assert.equal(f.analyses[0].lemma, 'פשה');
    assert.equal(f.maagarim.scope, 'passage');
  }
  assert.equal(masculine.analyses[0].morph, 'HVqrmsa');
  assert.equal(feminine.analyses[0].morph, 'HVqrfsa');
  assert.equal(at('moed-katan', 3, 4, 39).analyses[0].morph, 'HC/Vqrmsa');
  assert.equal(at('ketubot', 7, 6, 35).analyses[0].morph, 'HC/Vqrfsa');
});

test('second review records group readings separately and retains uncertain suffixes', () => {
  const f = at('makhshirin', 1, 1, 22);
  assert.deepEqual(f.morphologyWordGroup.parts, ['י','ותן']);
  assert.match(f.hints[0], /יותן/);
  assert.equal(f.status, 'unresolved');
  assert.deepEqual(f.analyses, []);
  assert.equal(at('berakhot', 1, 1, 59).status, 'ambiguous');
  const g = at('berakhot', 1, 4, 4);
  assert.equal(g.secondReview, 'Kontext');
  assert.equal(g.analyses[0].morph, 'HR/Ncmpc/Sp3fs');
  assert.ok(g.analyses[0].rules.includes('kaufmann-second-review'));
});

test('suffixed numerals agree with the feminine count in Menachot 3:7', () => {
  for (const token of [42, 48]) {
    const f = at('menachot', 3, 7, token);
    assert.match(f.maagarim.analyses[0], /לנקבה/);
    assert.match(f.analyses[0].morph, /Acfsc\/Sp3cp$/);
  }
});
