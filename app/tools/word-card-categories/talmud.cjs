// Sachkategorien für Bavli und Yerushalmi: Register wie für Mischna und Tosefta (word-card-categories/<slug>.js),
// aus den Ma'agarim-Wortbelegen (bavli-maagarim, yerushalmi-maagarim). Nur hebräische Grundformen mit Lexikonnummer,
// keine Verben (Binjan-Angabe in eckigen Klammern) und keine Zitate; Kategorie erst beim Anzeigen über word-card-categories.js.
// Aufruf: node tools/word-card-categories/talmud.cjs (läuft auch am Ende von build.cjs)
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..'), outDir = path.join(ROOT, 'word-card-categories');
const fold = s => String(s || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const W = (() => { const c = {window: {}}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'word-card-categories.js'), 'utf8'), c); return c.window.WORD_CARD_CATEGORIES; })();
// Punktierung zum Vergleich wie in build.cjs; je Konsonantenfolge die Punktierungen der Substantive in Mischna und Tosefta
const pointing = s => String(s || '').normalize('NFD').replace(/[\u0591-\u05af\u05bc\u05bd\u05bf\u05c0\u05c3-\u05c6]/g, '').replace(/[^\u05b0-\u05bb\u05c1\u05c2\u05c7\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const loose = p => p.replace(/[\u05b0-\u05bb\u05c7]/g, c => ({'\u05b2': '\u05b7', '\u05b3': '\u05b8', '\u05b1': '\u05b6', '\u05c7': '\u05b8', '\u05b5': '\u05b6', '\u05b9': '\u05b9'})[c] || c); // Chatef = Vollvokal, Zere ≈ Segol
const NOUNP = (() => { const c = {window: {}}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'word-card-corpora-data.js'), 'utf8'), c); const D = c.window.WORD_CARD_CORPORA, m = new Map();
  for (const [h, rows] of Object.entries(D.hebrew)) for (const [, morph, packed] of rows) { const corpus = D.works[D.places[packed[0]][0]][3]; if (corpus !== 'Mishnah' && corpus !== 'Tosefta') continue;
    const noun = corpus === 'Mishnah' ? /^[NA]/.test(String(morph).replace(/^H/, '').split('/').find(p => /^[NVA]/.test(p)) || '') : !morph?.pos?.includes('Verb');
    if (!noun || !/[\u05b0-\u05bb]/.test(h.normalize('NFD'))) continue; const k = fold(h); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(loose(pointing(h))); }
  return m; })();
const slugOf = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const head = label => { const s = String(label); if (/\[[^\]]*\]/.test(s)) return null; // Verb (Binjan, Form)
  const h = s.split(/\s*\(|,|\s+\d/)[0].trim(); return /^[א-תְ-ׇ]+$/.test(h) ? h : null; };
const index = JSON.parse(/=(.*);\s*$/s.exec(fs.readFileSync(path.join(outDir, 'index.js'), 'utf8'))[1]);
const stats = {};
for (const [corpus, dir, reg] of [['Bavli', 'bavli-maagarim', 'BAVLI_BOOKS'], ['Yerushalmi', 'yerushalmi-maagarim', 'YERUSHALMI_BOOKS']]) {
  const files = fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.js')), list = [];
  for (const f of files) {
    const c = {window: {}}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'), c);
    for (const [title, B] of Object.entries(c.window[reg] || {})) {
      const heads = [], hi = new Map(), ch = {}; let n = 0;
      for (const [addr, unit] of Object.entries(B.units)) {
        const a = JSON.parse(addr); let chap, verse;
        if (corpus === 'Bavli') { if (a.length !== 2) continue; chap = Math.floor(a[0] / 2) + (a[0] % 2 ? 'b' : 'a'); verse = a[1] + 1; }
        else { if (a.length !== 3) continue; chap = (a[0] + 1) + ':' + (a[1] + 1); verse = a[2] + 1; }
        for (const [tok, r] of unit[2]) {
          const rd = B.readings[r]; if (!rd || rd[3]) continue; // Aramäisch, Zitat usw.
          const lem = (rd[1] || []).find(x => x[1] !== '0'); if (!lem) continue;
          const h = head(lem[0]); if (!h || !W[fold(h)]) continue;
          if (/\((?:[^)]*\s)?(?:מספר|שם המספר|מילת|מילית|כינוי|תואר)/.test(lem[0])) continue; // Zahl-, Funktions- und Eigenschaftswörter
          const w = W[fold(h)]; if (w.gn || w.gu || !(w.r || w.gc || w.lb || w.ed || (w.l && !w.gu))) continue; // nur durch die Mischna (Wiedergaben, Kurzbedeutung) oder Löw gesicherte Sachwörter
          const np = NOUNP.get(fold(h)); if (!np || !np.has(loose(pointing(h)))) continue; // nur Substantive gleicher Punktierung (kein Homograph)
          if (!hi.has(h)) hi.set(h, heads.push(h) - 1);
          // gleich geschriebene Wörter mit eigener Punktierung (אַמָּה Elle – אֻמָּה Volk): Kategorie der passenden Punktierung an der Stelle
          const sp = w.sp && Object.keys(w.sp).length > 1 && w.sp[pointing(h)], code = sp && [...sp].sort((a, b) => b[1] - a[1])[0][0];
          (ch[chap] ||= []).push(code ? [verse, tok, hi.get(h), code] : [verse, tok, hi.get(h)]); n++;
        }
      }
      if (!n) continue;
      const name = corpus === 'Bavli' ? 'Bavli ' + title : title, slug = slugOf(corpus === 'Bavli' ? 'bavli ' + title : title);
      fs.writeFileSync(path.join(outDir, slug + '.js'), 'window.WORD_CARD_CATEGORY_PLACES=window.WORD_CARD_CATEGORY_PLACES||{};window.WORD_CARD_CATEGORY_PLACES[' + JSON.stringify(title) + ']=' + JSON.stringify({heads, ch}) + ';\n');
      list.push([title, slug]); stats[corpus] = (stats[corpus] || 0) + n;
    }
  }
  index[corpus] = list;
}
fs.writeFileSync(path.join(outDir, 'index.js'), 'window.WORD_CARD_CATEGORY_INDEX=' + JSON.stringify(index) + ';\n');
console.log('talmud', stats, Object.fromEntries(Object.entries(index).map(([k, v]) => [k, v.length])));
