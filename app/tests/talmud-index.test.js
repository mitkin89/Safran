// Talmud-Index (tools/talmud-index/build.cjs): aktuell zu den Wortkarten von Bavli und Jeruschalmi und stellengenau
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const run = (file, ctx) => vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx);
const ctx = { window: {} }; ctx.window.window = ctx.window;
run('talmud-index/catalog.js', ctx);
const cat = ctx.window.TALMUD_INDEX.catalog;
const unpack = s => { let v = 0; return s ? s.split(',').map(d => (v += parseInt(d, 36))) : []; };

test('Index passt zu den aktuellen Wortkarten (Prüfsumme des Lesetexts)', () => {
  for (const b of cat.books) {
    const slug = b.title.replace(/^(Jerusalem Talmud|Tosefta) /, '').replace(/ \(Lieberman\)$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const file = (b.corpus === 'bavli' ? 'gemara/' : b.corpus === 'tosefta' ? 'tosefta-morph/' : 'yerushalmi-context/') + slug + '.js';
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(src.includes(b.hash), `${b.title}: Index veraltet – node tools/talmud-index/build.cjs ausführen`);
  }
});

test('Stichprobe: Grundform und Form an der Stelle wie in den Wortkarten (Berakhot, Jeruschalmi Berakhot)', () => {
  const c = { window: {} }; c.window.window = c.window;
  run('gemara/berakhot.js', c); run('yerushalmi-context/berakhot.js', c);
  const BM = require(path.join(ROOT, 'bavli-core.js'));
  let checked = 0;
  for (let n = 0; n < cat.lch; n++) {
    run('talmud-index/l' + n + '.js', ctx);
    for (const [li, rows] of Object.entries(ctx.window.TALMUD_INDEX['l' + n])) for (const [form, ci, packed] of rows) for (const p of unpack(packed).slice(0, 3)) {
      const seg = cat.segs[(p >> 2) >> 12], b = cat.books[seg[0]], tok = (p >> 2) & 4095, addr = JSON.stringify(seg[1]);
      if (b.title === 'Berakhot') { const g = c.window.GEMARA_CARDS.Berakhot, rd = g.readings[g.units[addr][tok]], o = rd[2][0];
        assert.strictEqual(rd[0], form); assert.strictEqual(cat.codes[ci].split('~')[0], o[1] || ''); assert.strictEqual(cat.lemmas[li][0], BM.headLemma({ lemma: o[0], morph: o[1] || '' }) || o[0].split('/').at(-1)); checked++; }
      if (b.title === 'Jerusalem Talmud Berakhot') { const y = c.window.YERUSHALMI_CONTEXT[b.title], rd = y.readings[y.units[addr][tok]];
        assert.strictEqual(rd[0], form); assert.strictEqual(cat.lemmas[li][0], rd[1]); checked++; }
    }
    if (checked > 2000) break;
  }
  assert.ok(checked > 200, 'zu wenige Stellen geprüft: ' + checked);
});

test('Jeruschalmi-Beschreibungen werden zu OSHB-Codes', () => {
  const { toCode } = require(path.join(ROOT, 'tools/talmud-index/describe.cjs'));
  assert.strictEqual(toCode('Hebr. · Verb · Qal · Perfekt · 3. Pers., m., Sg.'), 'HVqp3ms');
  assert.strictEqual(toCode('Aram. · Peʿal, Partizip m. Pl.'), 'AVqrmpx');
  assert.strictEqual(toCode('Hebr. · Präposition + Pronominalsuffix · 3. Pers., m., Sg.'), 'HR/Sp3ms');
  assert.strictEqual(toCode('Hebr. · Nomen · m., Sg., Status constructus + Pronominalsuffix · 3. Pers., m., Sg.'), 'HNcmsc/Sp3ms');
  assert.strictEqual(toCode('Hebr. · Abkürzung'), '');
});
