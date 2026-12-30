'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
global.Morph = require('../morph.js'); const F = require('../forms.js'), T = require('../talmud-forms.js');
let id = 0; const row = (form, morph, n = 1, o = {}) => ({ form, morph, features: { lemma: ['בעי (aram.)'] }, hits: Array.from({ length: n }, (_, i) => ({ id: 'tal-' + id++, n: 1, tr: o.tr?.[i] })), ...o });
const nfd = s => s.normalize('NFD'), tables = (rows, title) => T.model(rows, F).sections[0].blocks.find(b => b.title === title).tables;
test('prefixes are split off and equal forms are counted together', () => {
  const t = tables([row('בָּעֵית', 'AVqp2ms', 3), row('וְאִיבָּעֵית', 'AC/C/Vqp2ms', 5), row('דְּבָעֵית', 'ATr/Vqp2ms'), row('כְּבָעֵית', 'AR/Vqp2ms')], 'Perfekt')[0];
  assert.equal(t.rows.length, 1); assert.equal(t.rows[0].label, '2. m. Sg. – du');
  assert.deepEqual(t.rows[0].cells[0].map(x => [x.f, x.n]), [[nfd('בָּעֵית'), 10]]);
});
test('a form that would be unreadable without its prefix stays as attested', () => {
  const [x] = T.items([row('בִּימֵי', 'AR/Ncmpc')]); assert.equal(x.f, nfd('בִּימֵי')); assert.equal(x.pre, true);
});
test('unmarked prefix, infinitive, wajjiqtol, clitic pronoun', () => {
  const f = (...r) => T.items(r).map(x => x.f);
  assert.deepEqual(f(row('אָמַר', 'HVqp3ms', 2), row('שֶׁאָמַר', 'HVqp3ms')), [nfd('אָמַר'), nfd('אָמַר')]);
  assert.deepEqual(f(row('לִשְׁמוֹעַ', 'HR/Vqc')), [nfd('לִשְׁמוֹעַ')]);
  assert.deepEqual(f(row('וַיֹּאמֶר', 'HC/Vqw3ms')), [nfd('וַיֹּאמֶר')]);
  const t = tables([row('בָּעֵינָא', 'AVqrmsa', 1, { subj: '1cs' })], 'Partizip aktiv'); assert.equal(t[0].rows[0].label, '1. c. Sg. – ich');
});
test('rows without gender join the common row', () => {
  const t = tables([row('אָמְרוּ', 'HVqp3cp'), row('אָמְרוּ', 'HVqp3xp')], 'Perfekt')[0]; assert.equal(t.rows.length, 1); assert.equal(t.rows[0].cells[0][0].n, 2);
});
test('renderings: conjunction set apart, capitals and punctuation ignored', () => {
  const r = [row('וְאִיבָּעֵית', 'AC/C/Vqp2ms', 4, { tr: ['Wenn du willst,', 'wenn du willst', 'und wenn du willst.', 'und'] })];
  const E = T.renderings(r, { groups: [['willst', r[0].hits]], clean: s => s }).entry([0]);
  assert.equal(E.n, 3); assert.equal(E.cores.length, 1); assert.equal(E.cores[0].t, 'du willst'); assert.equal(E.cores[0].cj, 'wenn');
  const R = T.renderings(r, { groups: [['Wenn du willst', r[0].hits.slice(0, 1)], ['du aber willst', r[0].hits.slice(1)]], clean: s => s }); assert.equal(R.labels[R.entry([0]).groups[0][0]].forms[0], 'wollen'); assert.equal(R.entry([0]).groups.length, 1);
});
const mi = (form, morph, lemma, n = 1) => ({ form, morph, corpus: 'Mishnah', features: { lemma: [lemma] }, hits: Array.from({ length: n }, () => ({ id: 'x' + id++, n: 1 })) });
test('Mishnah: prefixes follow from head word and stem, attested spelling is kept', () => {
  const f = (...r) => T.items(r).map(x => [x.f, x.art]);
  assert.deepEqual(f(mi('שָׁמַע', 'HVqp3ms', 'שמע|V'), mi('וְשָׁמַע', 'HVqp3ms', 'שמע|V'), mi('שֶׁיִּשְׁמַע', 'HVqi3ms', 'שמע|V')), [[nfd('שָׁמַע'), false], [nfd('שָׁמַע'), false], [nfd('יִשְׁמַע'), false]]);
  assert.deepEqual(f(mi('וְהַכֹּהֲנִים', 'HNcmpa', 'כהנ|N')), [[nfd('הַכֹּהֲנִים'), true]]); // Artikel bleibt
  assert.deepEqual(f(mi('בְּבֵית', 'HNcmsc', 'בית|N'), mi('ובית', 'HNcmsc', 'בית|N'), mi('בֵית', 'HNcmsc', 'בית|N', 5)).map(x => x[0]), [nfd('בֵית'), nfd('בּית'), nfd('בֵית')]);
  assert.deepEqual(f(mi('מִסְפָּר', 'HNcmsa', 'מספר|N'), mi('לִשְׁמוֹעַ', 'HVqc', 'שמע|V'), mi('בִּימֵי', 'HNcmpc', 'יומ|N'), mi('מְסַפֵּר', 'HVprmsa', 'ספר|V')).map(x => x[0]), ['מִסְפָּר', 'לִשְׁמוֹעַ', 'בִּימֵי', 'מְסַפֵּר'].map(nfd));
});
