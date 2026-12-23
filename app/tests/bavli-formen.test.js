'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {bavliForm} = require('../bavli-formen.js');
const app = path.join(__dirname, '..'), U = 'Gittin · unsichere Analyse';
test('unsichere Bestimmungen werden nach der Form geklärt', () => {
  assert.deepEqual(bavliForm('יַחְזִיר', 'חזר', 'HNcmsa', U), {lemma:'חזר', morph:'HVhi3ms', gloss:'', label:'Häufige Form durchgesehen (KI) · nicht im Satz', changed:true});
  assert.equal(bavliForm('עֵדִים', 'עוד', 'HVqrmpa', U).gloss, 'Zeugen');
});
test('im Satz geprüfte, mehrdeutige und unbekannte Formen bleiben', () => {
  assert.equal(bavliForm('עֵדִים', 'עוד', 'HVqrmpa', 'KI-Einzelprüfung · weiterhin unsicher'), null);
  assert.equal(bavliForm('עֵדִים', 'עוד', 'HVqrmpa', 'Kontextvergleich'), null);
  assert.equal(bavliForm('לְבָנָה', 'לבן', 'HAafsa', U), null);
  assert.equal(bavliForm('constructor', 'x', 'HNp', U), null);
});
test('Wortkarte zeigt die geklärte Bestimmung, ihre Herkunft und die bisherige', () => {
  const window = {Morph:require('../morph.js'), BavliMorph:require('../bavli-core.js')};
  for (const f of ['library-midrash-rabbah.js', 'rabbinic-lemmas.js', 'bavli-maagarim/bava-batra.js', 'gemara/bava-batra.js', 'bavli-glossen.js', 'bavli-formen.js']) vm.runInNewContext(fs.readFileSync(path.join(app, f), 'utf8'), {window, URL, URLSearchParams});
  const T = 'Bava Batra', b = window.BAVLI_BOOKS[T], g = window.GEMARA_CARDS[T]; let seen = 0;
  for (const [a, l] of Object.entries(g.units)) l.forEach((r, i) => {
    const h = r && g.readings[r]; if (!h || !h[2][0]) return; const fx = window.bavliForm(h[0], h[2][0][0], h[2][0][1], g.labels[h[1]]); if (!fx?.changed || g.verbReviews?.[a]?.[i] || g.sourceReviews?.units[a]?.[i] != null) return;
    const c = window.MidrashRabbah.card(b, b.units[a][2].find(x => x[0] === i), null, 'local', h[0], [a, i]), p = c.analyses.find(x => x.gemara);
    if (c.badge !== fx.label) return; // Formabgleich an der Stelle geht vor
    seen++; assert.equal(p.lemma, fx.lemma); assert.equal(p.morph, fx.morph); assert.match(p.note, /Bisher: /); assert.ok(p.gloss);
  });
  assert.ok(seen > 100, String(seen));
});
