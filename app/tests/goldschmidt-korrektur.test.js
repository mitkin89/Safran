// Berichtigter Goldschmidt-Text: Anwenden auf die Sefaria-Datei, beim Laden und auf schon geladene Traktate.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs/promises'), os = require('os'), path = require('path');
const GK = require('../goldschmidt-korrektur'), { Library, relPathOf } = require('../offline'), DATA = require('../goldschmidt-korrekturen.json');
const V = 'Talmud Bavli. German trans. by Lazarus Goldschmidt, 1929 [de]';
const entry = { title: 'Shabbat', language: 'English', versionTitle: V, categories: ['Talmud', 'Bavli', 'Seder Moed'], json_url: 'https://storage.googleapis.com/sefaria-export/json/Talmud/Bavli/Seder Moed/Shabbat/English/' + V + '.json' };
// Stelle, die auf Sefaria um das Wort „der“ und das vorangehende „Die“ zu kurz ist (98b:6), hier mit ihrem alten Text
const line = 6, ALT = '<sup class="footnote-marker">55</sup><i class="footnote">Ex. 26,1.</i> <i>Stiftshütte sollst du aus zehn Vorhängen anfertigen</i>.<sup class="footnote-marker">56</sup><i class="footnote">Ib. V. 3.</i> <i>Jeder Vorhang soll achtundzwanzig Ellen lang sein</i>. Wenn man sie ihrer Länge nach über die Breite Stiftshütte spannte, waren auf jeder Seite, da ihre Länge achtundzwanzig Ellen maß, von denen die Breite für das Dach zehn einnahm, neun Ellen überschüssig; somit blieb nach R. Jehuda eine Elle von den Unterschwellen und nach R. Neḥemja eine Elle auch von den Brettern unbedeckt.';
const doc = seg => { const text = Array.from({ length: 196 }, () => []); text[195] = ['', '', '', '', 'x', seg]; return Buffer.from(JSON.stringify({ title: 'Shabbat', language: 'en', versionTitle: V, text })); };
const segment = async file => JSON.parse(await fs.readFile(file, 'utf8')).text[195][line - 1];
async function fixture(t) { const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'safran-gk-')); t.after(() => fs.rm(dir, { recursive: true, force: true })); return dir; }

test('Berichtigungen: alle 37 Traktate, Stellen wohlgeformt und innerhalb eines Abschnitts aufsteigend', () => {
  assert.equal(Object.keys(DATA.texte).length, 37); let n = 0;
  for (const fixes of Object.values(DATA.texte)) for (const [ref, [sum, ...ch]] of Object.entries(fixes)) {
    assert.match(ref, /^\d+[ab]:\d+$/); assert(Number.isInteger(sum) && ch.length); n++; let end = 0;
    for (const [at, len, put] of ch) { assert(at >= end && len >= 0 && typeof put === 'string'); end = at + len; }
  }
  assert(n > 18000);
});
test('beim Laden berichtigt; die Größe der Sefaria-Datei bleibt vermerkt', async t => {
  const dir = await fixture(t), raw = doc(ALT), lib = await new Library(dir, async () => raw).load(), r = await lib.downloadEntries([entry]);
  assert.deepEqual(r.failed, []); const rel = relPathOf(entry), s = await segment(path.join(dir, rel));
  assert.match(s, /<i>Die Stiftshütte sollst du/); assert.match(s, /über die Breite der Stiftshütte spannte/);
  assert.equal(lib.index.entries[rel].bytes, raw.length); assert.equal(lib.index.entries[rel].corrected, DATA.stand);
  assert.deepEqual((await lib.checkUpdates([entry], async () => raw.length)).changed, []);
});
test('schon geladener Traktat wird beim Start einmal berichtigt, geänderter Text bleibt unberührt', async t => {
  const dir = await fixture(t), rel = relPathOf(entry), file = path.join(dir, rel), own = 'auf Sefaria inzwischen geändert';
  for (const [seg, want] of [[ALT, /<i>Die Stiftshütte/], [own, /^auf Sefaria inzwischen geändert$/]]) {
    await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, doc(seg));
    await fs.writeFile(path.join(dir, 'library.json'), JSON.stringify({ version: 1, entries: { [rel]: { rel, title: 'Shabbat', language: 'English', versionTitle: V, categories: entry.categories, kind: 'de', bytes: 1 } } }));
    const lib = await new Library(dir).load(); assert.match(await segment(file), want);
    assert.equal(lib.index.entries[rel].corrected, DATA.stand); const before = (await fs.stat(file)).mtimeMs;
    await new Library(dir).load(); assert.equal((await fs.stat(file)).mtimeMs, before);
  }
});
test('andere Fassungen und eigene Texte bleiben unberührt', async () => {
  const b = doc(ALT); assert.equal(await GK.correct({ ...entry, versionTitle: 'William Davidson Edition - English' }, b), b); assert.equal(await GK.correct({ ...entry, own: true }, b), b);
});
