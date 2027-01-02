'use strict';
// Dinge (SDBH-Kategorien aus MACULA/MARBLE): Lev 11 Tiere, Kategoriesuche, deutsche Namen
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global.window || {};
window.I18N = { lang: 'de', t: s => s };
require('../domains/labels.js'); require('../domains/Leviticus.js'); require('../oshb-lemmas.js');
const TH = require('../library-things.js');
window.loadScript = (src) => { require('../' + src); return Promise.resolve(); };

test('Lev 11: Vögel, Gewimmel, Wild- und Haustiere; keine Menschen im Fach „Dinge“', () => {
  const g = TH.inChapter(window.SDBH_DOM.Leviticus, 11, null), names = g.map(x => TH.name(x.code).de);
  for (const n of ['Vögel', 'Gewimmel', 'Wildtiere', 'Haustiere']) assert(names.includes(n), n + ' fehlt: ' + names);
  assert(!g.some(x => x.code.startsWith('001001002003') || x.code.startsWith('001001001')));
  const birds = g.find(x => TH.name(x.code).de === 'Vögel');
  assert(birds.items.length >= 15, 'Vögel in Lev 11: ' + birds.items.length);
});
test('Kategorie im Vers: Lev 11,2 enthält Tiere und Land, Kinship (בְּנֵי) gehört zu den Menschen', () => {
  const g = TH.inChapter(window.SDBH_DOM.Leviticus, 11, 2), names = g.map(x => TH.name(x.code).de);
  assert(names.includes('Tiere') && names.includes('Land'), names);
});
test('Suche nach Kategorie im ganzen Tanach: Musikinstrumente, u. a. Ps 150', async () => {
  const hits = await TH.search('001004001013');
  assert(hits.length > 50, String(hits.length));
  assert(hits.some(h => h.book === 'Psalms' && h.chap === 150));
});
test('jede Kategorie im Zweig „Objects“ hat einen deutschen Namen', () => {
  for (const c of Object.keys(window.SDBH_LABELS).filter(c => !c.startsWith('001001002003') || c === '001001002003')) assert(TH.DE[c], 'kein deutscher Name für ' + c + ' ' + window.SDBH_LABELS[c]);
});
test('Namen: Jericho als Ortsname (Jos 6), Jordan als Gewässername (Jos 3)', () => {
  require('../domains/Joshua.js');
  const g = TH.inChapter(window.SDBH_DOM.Joshua, 6, null).map(x => TH.name(x.code).de);
  assert(g.includes('Ortsnamen'), g);
  const j3 = TH.inChapter(window.SDBH_DOM.Joshua, 3, null).map(x => TH.name(x.code).de);
  assert(j3.includes('Gewässernamen'), j3);
});
test('Überblick Gen 41: Obergruppen, jedes Wort einmal, Namen getrennt, Homonyme richtig (Nacken, Gewand, Haus, Stadt, Byssus)', () => {
  require('../domains/Genesis.js');
  const L = window.OSHB_LEMMAS, o = TH.overview(window.SDBH_DOM.Genesis, 41, null), de = it => (L[it.key] || [])[2];
  assert.deepEqual(o.groups.map(g => g.label).slice(0, 4), ['Körper', 'Tiere und Wesen', 'Pflanzen', 'Nahrung']);
  const all = o.groups.flatMap(g => g.items);
  assert.equal(new Set(all.map(x => x.strong)).size, all.length, 'jedes Wort nur einmal');
  for (const w of ['Hals, Nacken', 'Haus', 'Stadt', 'Byssus', 'Gewand']) assert(all.some(x => de(x) === w), w);
  for (const w of ['Halskette', 'zwischen', 'Erregung', 'Alabaster', 'Treulosigkeit']) assert(!all.some(x => de(x) === w), w);
  assert(o.peoples.some(x => de(x) === 'Hebräer') && o.places.some(x => /Nil/.test(de(x))), 'Völker und Ortsnamen getrennt');
  assert(!all.some(x => x.code.startsWith('003')), 'keine Namen unter „Dinge“');
});
test('Wortkarte: Kategorie eines Wortes nach Strong (נַחַל Land und Natur › Geländeformen; אֶרֶץ Land)', async () => {
  const nahal = await TH.categoriesOf('5158 a');
  assert.equal(nahal[0].top, 'Land und Natur'); assert.equal(nahal[0].fine, 'Geländeformen');
  const eretz = await TH.categoriesOf('776');
  assert.equal(eretz.length, 1); assert.equal(eretz[0].fine, 'Land');
  const elohim = await TH.categoriesOf('430');
  assert.equal(elohim[0].top, 'Wesen'); assert.equal(elohim[0].fine, 'Gottheiten');
  assert.deepEqual(await TH.categoriesOf('xyz'), []);
});
test('Mischna/Tosefta: Kategorien nach Tanach (SDBH), Löw und Krauss', () => {
  const c = { window: {} }; require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../word-card-categories.js'), 'utf8'), c);
  const W = c.window.WORD_CARD_CATEGORIES;
  assert.deepEqual([...W['גפנ'].l[0]], ['Vitis vinifera L – Weinstock', 'Flora der Juden 5:2']);
  assert.equal(W['חטה'].l[0][0], 'Graminaceae');
  assert(W['מנורה'].k.some(([label]) => /Beleuchtungsgeräte/.test(label)));
  assert.equal(TH.describeList(TH.rabbinicSdbh(W['שלחנ'], 'שלחן'))[0].fine, 'Einrichtung');
  assert.equal(TH.rabbinicSdbh(W['ברכה'], 'בְּרָכָה'), null, 'Segen ist kein Teich');
  assert.equal(TH.describeList(TH.rabbinicSdbh(W['ברכה'], 'בְּרֵכָה'))[0].fine, 'Gewässer');
  assert.equal(TH.rabbinicSdbh(W['דבר'], 'דבר'), null, 'דָּבָר überwiegt דֹּבֶר');
  const k = { window: {} }; require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../word-card-categories/mishnah-kelim.js'), 'utf8'), k);
  const P = k.window.WORD_CARD_CATEGORY_PLACES['Mishnah Kelim'];
  assert(P.ch[2].some(([, , h]) => P.heads[h] === 'מנורה'), 'Kelim 2: Leuchter');
  assert(!W['כוס'].l, 'Glossenregister ist kein Pflanzenregister');
});
test('Berichtigte Kategorien: Körperteile, einzelne Wörter, keine Angabe aus wenigen Stellen', async () => {
  require('../domains/lexicon.js'); const top = async id => (await TH.categoriesOf(id)).map(c => c.top + (c.fine ? ' › ' + c.fine : '')).join(' / ');
  for (const id of ['3820 a', '3027', '639', '3709']) assert.equal(await top(id), 'Körper', id);
  assert.equal(await top('3196'), 'Nahrung › Wein'); assert.equal(await top('3685'), 'Land und Natur › Weltall'); assert.equal(await top('120'), 'Wesen › Menschen');
  for (const id of ['3117', '7307', '5315', '4941']) assert.equal(await top(id), '', id);
  const hits = await TH.search('001001002'); assert(hits.some(h => h.key === '3820 a') && hits.some(h => h.key === '3027'));
  assert(hits.every(h => h.code === '001001002') && !hits.some(h => ['120', '929', '5315'].includes(h.key)));
  assert(!(await TH.search('001001002003')).some(h => h.key === '3820 a'));
  assert.equal(TH.rabbinicMain({ s: [['001001002003', 601]], sp: { [TH.pointing('לֵב')]: [['001001002003', 601]] } }, 'לֵב').code, '001001002');
});
