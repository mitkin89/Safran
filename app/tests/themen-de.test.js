'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), vm = require('node:vm');
const T = require('../topics'), Refs = require('../refs.js'), names = require('../themen-de.json'), texts = require('../themen-texte-de.json');
test('Jedes Thema hat einen deutschen Namen, Beschreibungen gehören zu vorhandenen Themen', () => {
  assert.ok(Object.keys(names).length > 4000); assert.equal(names.blessings, 'Segen');
  for (const [k, v] of Object.entries(names)) assert.ok(v && v.trim() === v, k);
  for (const k of Object.keys(texts)) assert.ok(names[k], k);
});
test('Deutsche Namen und Texte kommen in Liste, Abschnitt und Thema an', async () => {
  const lib = fs.mkdtempSync(path.join(os.tmpdir(), 'themen-')), d = path.join(lib, 'topics'); fs.mkdirSync(path.join(d, 't'), {recursive: true}); fs.mkdirSync(path.join(d, 'by_book'));
  fs.writeFileSync(path.join(d, 'index.json'), JSON.stringify([{s: 'blessings', en: 'Blessings', he: 'ברכה', n: 1}, {s: 'nur-englisch', en: 'Only', he: '', n: 1}]));
  fs.writeFileSync(path.join(d, 't', 'blessings.json'), JSON.stringify({slug: 'blessings', en: 'Blessings', he: 'ברכה', desc: {en: 'x'}, links: {'related-to': [{t: 'nur-englisch'}]}, notable: [], sources: [], n: [0, 0]}));
  fs.writeFileSync(path.join(d, 'by_book', 'Genesis.json'), JSON.stringify({'1:22': ['blessings', 'nur-englisch']}));
  const S = new T.TopicStore(lib); assert.equal((await S.list())[0].de, 'Segen');
  const t = await S.topic('blessings'); assert.equal(t.de, 'Segen'); assert.match(t.desc.de, /Priestersegen/); assert.equal(t.desc.en, 'x'); assert.equal(t.links['related-to'][0].en, 'Only');
  const sec = await S.forSection('Genesis', '1'); assert.equal(sec[0].de, 'Segen'); assert.equal(sec[1].de, '');
});
test('Links in Beschreibungen werden zu Sprüngen, nicht zu Rohtext', () => {
  const src = fs.readFileSync(path.join(__dirname, '../library-outline.js'), 'utf8'), a = src.indexOf('  const tpMd = '), b = src.indexOf('\n  };', a) + 5;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const md = vm.runInNewContext(src.slice(a, b) + '\ntpMd', {host: {esc}, window: {Refs}});
  assert.equal(md('the [birds and fish](https://www.sefaria.org/Genesis.1.22?lang=bi&amp;with=all) and'), 'the <a data-ref="Genesis 1:22">birds and fish</a> and');
  assert.equal(md('[priestly blessing](https://www.sefaria.org/topics/priestly-blessing?tab=admin)'), '<a data-slug="priestly-blessing">priestly blessing</a>');
  assert.equal(md('[*sefira*](/topics/sefira2)'), '<a data-slug="sefira2"><i>sefira</i></a>');
  assert.equal(md('[x](/topics/weg)', () => false), 'x'); assert.equal(md('[rabbinic](https://www.sefaria.org/Berakhot?tab=contents) <b>'), 'rabbinic &lt;b&gt;');
  for (const [k, v] of Object.entries(texts)) assert.doesNotMatch(md(v), /\]\(|https?:/, k);
});
