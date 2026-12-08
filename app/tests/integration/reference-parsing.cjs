// Tests für refs.js (Stellenangaben, Verslisten, Notiz-IDs, Links)
const assert = require('assert');
const R = require('../../refs.js');

// Verslisten
assert.strictEqual(R.fmtVerses([1, 2, 3, 4, 5, 9]), '1–5, 9');
assert.strictEqual(R.fmtVerses([3, 1, 2, 2]), '1–3');
assert.strictEqual(R.fmtVerses([1, 2]), '1–2');
assert.strictEqual(R.fmtVerses([7]), '7');
assert.strictEqual(R.fmtVerses([]), '');
{ const p = R.parseVerseList('1-5, 9'); assert.deepStrictEqual([...p.set], [1, 2, 3, 4, 5, 9]); assert.strictEqual(p.vs, '1–5, 9'); }
{ const p = R.parseVerseList('5-3'); assert.deepStrictEqual([...p.set], [3, 4, 5]); }
{ const p = R.parseVerseList('2, 2, x'); assert.deepStrictEqual([...p.set], [2]); }
assert.strictEqual(R.parseVerseList('1-99999').set.size, 501); // Obergrenze

// Zeilen, IDs, verwandte Titel
assert.strictEqual(R.rowVerse('12'), 12);
assert.strictEqual(R.rowVerse('2:5'), 2);
assert.strictEqual(R.rowVerse('a'), null);
assert.strictEqual(R.noteId({ key: 'K' }, '[0]', 'blk:1–3'), 'K|[0]|blk:1–3');
assert(R.relatedTitles('Genesis', 'Rashi on Genesis'));
assert(R.relatedTitles('Genesis', 'Genesis'));
assert(!R.relatedTitles('Genesis', 'Exodus'));
assert(!R.relatedTitles('', 'Exodus'));

// Links
assert.strictEqual(R.sefariaUrl('Genesis 1:3'), 'https://www.sefaria.org/Genesis_1.3');
assert.strictEqual(R.noteUrl({ kind: 'row', title: 'Genesis', secLabel: 'Kapitel 1', row: '3' }), 'https://www.sefaria.org/Genesis_1.3');
assert.strictEqual(R.noteUrl({ kind: 'block', title: 'Genesis', secLabel: 'Kapitel 1', vs: '2–4, 9' }), 'https://www.sefaria.org/Genesis_1.2-4');
assert.strictEqual(R.noteUrl({ kind: 'block', title: 'Genesis', secLabel: 'Kapitel 1', vs: '' }), 'https://www.sefaria.org/Genesis_1');
assert.strictEqual(R.noteUrl({ kind: 'free', title: 'x' }), '');

// Stellen-Eingabe
const books = ['genesis', 'exodus', 'psalms', '1 samuel', '1 kings', 'berakhot'];
const best = b => { const n = R.normT(b); return books.find(x => x.startsWith(n) || x.split(' ').some(w => w.startsWith(n))) ? {} : null; };
const pm = q => { const r = R.parseMulti(q, best, 'Genesis'); return r ? { u: r.units.map(u => `${u.book}|${u.chap}|${u.vs}${u.ab ? '|ab' : ''}`), bad: r.bad } : null; };
const eq = (q, u, bad = []) => assert.deepStrictEqual(pm(q), { u, bad }, q);
assert.strictEqual(pm('gen 1:2-4'), null);            // einzelne Versliste: Sprung, kein Mehrfach-Dialog
assert.strictEqual(pm('genesis 1:1-5, 9'), null);
assert.strictEqual(pm('Psalms 23'), null);
eq('gen 1:3, 2:5', ['gen|1|3', 'gen|2|5']);
eq('gen 1:3; 2:5', ['gen|1|3', 'gen|2|5']);
eq('gen 1:3, ex 2:1', ['gen|1|3', 'ex|2|1']);
eq('gen 1:3, 1 Kings 2:1', ['gen|1|3', '1 Kings|2|1']);
eq('Psalms 23, 24', ['Psalms|23|', 'Psalms|24|']);
eq('Psalms 23-25', ['Psalms|23||ab', 'Psalms|24||ab', 'Psalms|25||ab']);
eq('Berakhot 2-4', ['Berakhot|2||ab', 'Berakhot|3||ab', 'Berakhot|4||ab']);
eq('gen 1:3, 1 Samuel', ['gen|1|3', '1 Samuel|1|']);
eq('genesis 1:1-5,9, exodus 3', ['genesis|1|1–5, 9', 'exodus|3|']);
eq('gen 1:1-2:3', ['gen|1|1–…', 'gen|2|1–3']);
eq('gen 1:3, nirgendwo 4', ['gen|1|3', 'nirgendwo|4|']); // unbekanntes Buch wird erst beim Öffnen gemeldet
assert.strictEqual(pm('gen 1:3, ???'), null); // unlesbarer Rest: kein Mehrfach-Dialog
console.log('refs ok');
{
  const R = require('../../reader.js'), assert = require('assert');
  assert(!/<img|<a /i.test(R.cleanHtml('x <img src=x onerror=alert(1)//')));
  assert.strictEqual(R.cleanHtml('1 < 2 <b>x</b>'), '1 &lt; 2 <b>x</b>');
  // Abkürzungs-Hover: bleibt erhalten, bekommt title, ist idempotent; fremde Attribute fallen weg
  const ab = R.cleanHtml('<span class="ab" data-t="Bereschit Rabba">BR.</span> XII');
  assert.strictEqual(ab, '<span class="ab" data-t="Bereschit Rabba" title="Bereschit Rabba">BR.</span> XII');
  assert.strictEqual(R.cleanHtml(ab), ab);
  assert.strictEqual(R.cleanHtml('<span class="ab" data-t="x" onmouseover="evil()">y</span>'), 'y');
  // Stellenlinks aus dem Text: erlaubt, idempotent; andere <a> und javascript: fallen weg
  const ar = R.cleanHtml('<a class="aref" data-sref="Bereshit Rabbah 12:15"><span class="ab" data-t="Bereschit Rabba">BR.</span> XII, 15</a>');
  assert.strictEqual(ar, '<a class="aref" data-sref="Bereshit Rabbah 12:15" title="Bereshit Rabbah 12:15"><span class="ab" data-t="Bereschit Rabba" title="Bereschit Rabba">BR.</span> XII, 15</a>');
  assert.strictEqual(R.cleanHtml(ar), ar);
  assert.strictEqual(R.cleanHtml('<a href="javascript:x">y</a> <a class="aref" data-sref="x&quot;onclick">z</a>'), 'y z');
  console.log('cleanHtml-Härtung ok');
}
// deutsche Buchnamen
{ const a = require('assert'); a(R.deHit('I Kings', 'kön') && R.deHit('II Kings', 'kön') && R.deHit('I Kings', '1 kön') && !R.deHit('II Kings', '1 kön'));
  a(R.deHit('Judges', 'richter') && R.deHit('Genesis', '1 mose') && R.deHit('Job', 'hiob') && R.deHit('Psalms', 'ps') && !R.deHit('Genesis', 'kön')); console.log('deutsche Buchnamen ok'); }
{ const a = require('assert'); a.strictEqual(R.canonBook('1_Samuel'), 'I Samuel'); a.strictEqual(R.canonBook('2_Kings'), 'II Kings'); a.strictEqual(R.canonBook('Richter'), 'Judges'); a.strictEqual(R.canonBook('Isaiah'), 'Isaiah'); a.strictEqual(R.canonBook('xyz'), ''); console.log('Audio-Buchnamen ok'); }
// Gesenius-Abkürzungen
{ const a = require('assert'), G = require('../../gabk.js');
  const m = G.mark('<b>אֵב</b> (vgl. <a class="dsrc" data-sref="x">Ps 37</a>) m. <i>pl. cstr.</i> Ges. § 23; E. Meyer, EdJ 196; 139 f.; Ps 37; Am Anfang; V. 30');
  a(/<abbr class="gab" data-t="vergleiche">vgl\.<\/abbr>/.test(m)); a(/data-t="status constructus">cstr\./.test(m)); a(/data-t="folgende">f\./.test(m)); a(/data-t="Vers">V\./.test(m));
  a(/data-t="Psalmen">Ps<\/abbr> 37/.test(m)); a(!/>Ps<\/abbr><\/a>/.test(m)); a(!/>Am<\/abbr>/.test(m)); a(!/data-t="Elohist"/.test(m)); a(/>Ges\. §<\/abbr>/.test(m)); a(/>Meyer, EdJ<\/abbr>/.test(m));
  a(G.mark('<b>x</b>') === '<b>x</b>'); console.log('Gesenius-Abkürzungen ok'); }
// Gemeinsamer Stellen-Zerleger: links.js (Main) und refs.js (Oberfläche) sind dieselben Funktionen
{
  const R = require('../../refs.js'), L = require('../../links.js'), a = require('assert');
  a.strictEqual(L.parseTail, R.parseTail); a.strictEqual(L.splitRef, R.splitRef);
  a.deepStrictEqual(R.parseTail('1:3-5'), { chap: '1', v1: 3, v2: 5 });
  a.deepStrictEqual(R.parseTail('2a:3'), { chap: '2a', v1: 3, v2: 3 });
  a.strictEqual(R.parseTail('1:1-6:1').v2, Infinity);
  a.deepStrictEqual(R.splitRef('Mishnah Peah 6:6'), { book: 'Mishnah Peah', tail: '6:6' });
  a.strictEqual(R.splitRef('Bereishit Rabbah 1:1').book, 'Bereshit Rabbah');
  a.ok(R.overlapRange(R.parseTail('1:3-5'), R.parseTail('1:5'))); a.ok(!R.overlapRange(R.parseTail('1:3-5'), R.parseTail('1:6')));
  a.strictEqual(R.bookOf('Shabbat 2a:1-3b'), 'Shabbat'); a.strictEqual(R.bookOf('Tosefta Berakhot (Lieberman) 1:1'), 'Tosefta Berakhot (Lieberman)');
  console.log('Stellen-Zerleger gemeinsam: ok');
}

// Eingaben im Sprungfeld: Sefaria-Links, Kürzel, deutsche Kommaschreibung
{
  const A = require('../../autoref.js'), L = { titleOf: A.titleOf, tractate: A.tractate }, n = q => R.normalizeInputRef(q, L);
  const cases = {
    'Genesis 29,3': 'Genesis 29:3', 'Jes 53,1-12': 'Isaiah 53:1-12', 'Gen 1,1-2,4': 'Genesis 1:1-2:4', 'Ex 20,2.5': 'Exodus 20:2,5',
    'Gen 29,3f': 'Genesis 29:3-4', 'Gen 29,3ff': 'Genesis 29:3', '1 Mose 29,3': 'Genesis 29:3', 'Thren 3,22': 'Lamentations 3:22', '1 Reg 18,21': 'I Kings 18:21',
    'Psalms 23, 24': 'Psalms 23, 24', 'Gen 1:1-5,9': 'Genesis 1:1-5,9',
    'bBer 2a': 'Berakhot 2a', 'm. Ber 1,1': 'Mishnah Berakhot 1:1', 't. Ber 1,1': 'Tosefta Berakhot 1:1', 'y Ber 1,1': 'Jerusalem Talmud Berakhot 1:1', 'Schabb 31a': 'Shabbat 31a',
    'https://www.sefaria.org/Genesis.29.3?lang=bi': 'Genesis 29:3', 'https://www.sefaria.org/Berakhot.2a.5': 'Berakhot 2a:5',
    'www.sefaria.org/Genesis.29.3-30.2': 'Genesis 29:3-30:2', 'https://www.sefaria.org/Mishnah_Berakhot.1.1': 'Mishnah Berakhot 1:1',
    'Midrash Tanchuma, Vaera 16': 'Midrash Tanchuma, Vaera 16', 'Noach': 'Noach',
  };
  for (const [q, want] of Object.entries(cases)) assert.strictEqual(n(q), want, q);
  console.log('Sprungfeld-Eingaben: ok');
}
