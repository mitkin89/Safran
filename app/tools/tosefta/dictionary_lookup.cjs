'use strict';
// Headword lookup in Jastrow, Levy and Krauss for Vienna Tosefta words without a Maʾagarim analysis.
// A hit is a search result, not an analysis of the word in its sentence.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib'), crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '../..');
const VERSION = 'Codex Vienna (ÖNB Cod. hebr. 20), Digital Mishnah transcription';
const IDS = ['d895bc1c727b', 'e8d290b744f6', 'd701423861c6']; // Jastrow, Levy, Krauss
const consonants = s => String(s).normalize('NFD').replace(/[^א-ת]/g, '');
const FINAL = {'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ'}, TO_FINAL = {'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ'};
const final = s => s.slice(0, -1) + (TO_FINAL[s.slice(-1)] || s.slice(-1));
const medial = s => s.replace(/^./, c => FINAL[c] || c);

function dictionaries() {
  return IDS.map(id => {
    const bytes = fs.readFileSync(path.join(ROOT, 'bundled/dict', id + '.json.gz')), d = JSON.parse(zlib.gunzipSync(bytes)), index = new Map();
    d.heads.forEach((heads, entry) => heads.forEach(head => {
      if (/[׳']/.test(head)) return; // truncated cross-reference heads (e.g. Jastrow's כַּלְ׳)
      const k = consonants(head); if (k.length < 2) return;
      const list = index.get(k) || []; if (!list.some(h => h.entry === entry)) list.push({entry, head}); index.set(k, list);
    }));
    return {id, name: d.name, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), index};
  });
}

// Search targets in tiers: the written form, then without one proclitic, then without two.
// Each tier also tries a singular for -ים/-ין/-ות. Only the first tier with a headword is kept.
function queries(word) {
  if (/['׳"״]/.test(word)) return []; // abbreviations are not looked up
  const tiers = [], seen = new Set();
  let rest = consonants(word);
  for (let depth = 0; depth < 3; depth++) {
    const kind = depth ? 'proclitic' : 'surface', tier = [];
    const add = (key, k) => { if (key.length >= 2 && !seen.has(key)) { seen.add(key); tier.push({key, kind: k}); } };
    add(rest, kind);
    const m = /^(.{2,})(ים|ין|ות)$/.exec(rest);
    if (m) { add(final(m[1]), kind + '-plural'); if (m[2] === 'ות') add(m[1] + 'ה', kind + '-plural'); }
    tiers.push(tier);
    if (!/^[ובכלמשה]/.test(rest) || rest.length <= 3) break;
    rest = rest.slice(1);
  }
  return tiers;
}

function openWords() {
  const ctx = {window: {}}, dir = path.join(ROOT, 'tosefta-maagarim'), words = new Map(), analysed = new Map();
  for (const f of fs.readdirSync(dir)) vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
  for (const book of Object.values(ctx.window.TOSEFTA_MAAGARIM_BOOKS)) {
    const file = path.join(ROOT, 'bundled/own', book.title, 'he', VERSION + '.json');
    const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const [ref, unit] of Object.entries(book.units)) {
      const [c, h] = ref.split(':').map(Number), text = doc.text[c - 1]?.[h - 1];
      if (!text) throw Error('Text missing: ' + book.title + ' ' + ref);
      const tokens = text.split(' ');
      if (tokens.length !== unit.length) throw Error('Token count differs: ' + book.title + ' ' + ref);
      unit.forEach((w, i) => {
        const k = consonants(tokens[i]); if (!k) return;
        if (Array.isArray(w)) { // the same written form with an Academy analysis elsewhere in the Tosefta
          const [passage, position, , analyses] = w, mm = book.passages[passage][0];
          const lemmas = analyses.map(a => book.entries[a[0]][0].trim()).filter(l => l && l !== 'ציטוט'); // ציטוט marks a Bible quotation, not a lemma
          if (!lemmas.length || /['׳"״]/.test(tokens[i])) return;
          const lemma = [...new Set(lemmas)].join(' | '), byLemma = analysed.get(k) || new Map(), r = byLemma.get(lemma) || {count: 0};
          if (!r.count) Object.assign(r, {title: book.title.replace(' (Lieberman)', ''), ref, mm, position});
          r.count++; byLemma.set(lemma, r); analysed.set(k, byLemma); return;
        }
        const r = words.get(k) || {word: tokens[i], count: 0}; r.count++; words.set(k, r); });
    }
  }
  return {words, analysed};
}

function build() {
  const dicts = dictionaries(), {words, analysed} = openWords(), forms = {}, elsewhere = {};
  let positions = 0, hitPositions = 0, elsewherePositions = 0;
  for (const [key, r] of words) {
    positions += r.count;
    const hits = [];
    for (const tier of queries(r.word)) {
      for (const q of tier) for (const [d, dict] of dicts.entries())
        for (const h of dict.index.get(q.key) || dict.index.get(medial(q.key)) || [])
          if (!hits.some(x => x[0] === d && x[1] === h.entry)) hits.push([d, h.entry, h.head, q.kind]);
      if (hits.length) break;
    }
    if (hits.length) { forms[key] = hits; hitPositions += r.count; }
    const other = analysed.get(key);
    if (other) { elsewhere[key] = [...other].sort((a, b) => b[1].count - a[1].count).slice(0, 4)
      .map(([lemma, x]) => [lemma, x.count, x.title + ' ' + x.ref, x.mm, x.position]); elsewherePositions += r.count; }
  }
  const summary = {forms: words.size, positions, formsWithHit: Object.keys(forms).length, positionsWithHit: hitPositions, formsAnalysedElsewhere: Object.keys(elsewhere).length, positionsAnalysedElsewhere: elsewherePositions};
  const out = {version: 1, dictionaries: dicts.map(({id, name, sha256}) => ({id, name, sha256})), summary, forms, elsewhere};
  fs.writeFileSync(path.join(ROOT, 'tosefta-dictionary.js'), '// Generated headword search for open Vienna Tosefta words; hits are not analyses.\nwindow.TOSEFTA_DICTIONARY = ' + JSON.stringify(out) + ';\n');
  console.log(summary);
}
module.exports = {consonants, queries};
if (require.main === module) build();
