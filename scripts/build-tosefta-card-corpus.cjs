'use strict';
// Vienna Tosefta words in the shared word-card index. Only words the Academy's Maʾagarim analyses
// at the passage are indexed (app/tosefta-maagarim). Maʾagarim gives the lemma and, for verbs,
// stem and tense; no further grammar is inferred here.
module.exports = function ({out, add, root}) {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
  const STEM = {'קל': 'Qal', 'נפעל': 'Nif‘al', 'פיעל': 'Pi‘el', 'פועל': 'Pu‘al', 'הפעיל': 'Hif‘il', 'הופעל': 'Hof‘al', 'התפעל': 'Hitpa‘el', 'נתפעל': 'Nitpa‘el', 'פולל': 'Polel'};
  const TENSE = {'עבר': 'Perfekt', 'עתיד': 'Imperfekt', 'בינוני': 'Partizip aktiv', 'בינוני פעל': 'Partizip aktiv', 'בינוני פעול': 'Partizip passiv', 'מקור': 'Infinitiv', 'ציווי': 'Imperativ'};
  const NIQ = /[֑-ׇ]/g;
  function analysis(raw, rootEntry = '') {
    let h = String(raw || '').trim(), tag = null, gloss = '', homonym = '';
    let m = /\s*\[([^\[\]]*)\]\s*$/.exec(h); if (m) { tag = m[1]; h = h.slice(0, m.index); }
    m = /\s*\((.*)\)\s*$/.exec(h); if (m) { gloss = m[1]; h = h.slice(0, m.index); }
    m = /\s+(\d+)$/.exec(h); if (m) { homonym = m[1]; h = h.slice(0, m.index); }
    h = h.trim();
    if (!/^[א-ת֑-ׇ"׳״' ,]+$/.test(h)) return null;
    const lemma = h.split(',')[0].trim();
    if (!lemma || lemma.replace(NIQ, '') === 'ציטוט') return null;
    const f = {lemma: [lemma + (homonym ? ' ' + homonym : '') + (gloss ? ' (' + gloss + ')' : '')]};
    if (tag) {
      const [stem, tense] = tag.split(',', 2).map(x => x.trim().replace(NIQ, ''));
      if (TENSE[tense]) { f.pos = ['Verb']; if (STEM[stem]) f.stem = [STEM[stem]]; f.tense = [TENSE[tense]]; }
      else if (/שם פרטי|שם ייחוס|שם מקום/.test(tag.replace(NIQ, ''))) f.pos = ['Eigenname'];
    }
    if (!f.pos && (/^מילת|^כינוי/.test(gloss.replace(NIQ, '')) || /- מילת|כינוי/.test(String(rootEntry).replace(NIQ, '')))) f.pos = ['Partikel']; // Präpositionen, Pronomina u. ä. nach Maʾagarims Glosse oder Wurzeleintrag
    return {lemma, f};
  }
  const ctx = {window: {}}, dir = path.join(root, 'tosefta-maagarim');
  for (const file of fs.readdirSync(dir).sort()) vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), ctx);
  const books = Object.values(ctx.window.TOSEFTA_MAAGARIM_BOOKS).sort((a, b) => a.passages[0][0].localeCompare(b.passages[0][0]));
  let words = 0, indexed = 0; const meta = {};
  for (const book of books) {
    const rel = path.join('own', book.title, 'he', book.versionTitle + '.json');
    const doc = JSON.parse(fs.readFileSync(path.join(root, 'bundled', rel), 'utf8'));
    if (crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex') !== book.textHash) throw Error('Tosefta text hash mismatch ' + book.title);
    const wi = out.works.push([book.title, book.versionTitle, rel, 'Tosefta']) - 1;
    // Traktat der Mischna mit demselben Namen (Kelim Kamma/Metzia/Batra → Kelim): Reihenfolge und Vergleich in der Wortkarte
    const name = book.title.replace(/^Tosefta | \(Lieberman\)$/g, '').replace(/^Kelim (Kamma|Metzia|Batra)$/, 'Kelim'), mt = 'Mishnah ' + ({Taanit: "Ta'anit", Oktsin: 'Oktzin'}[name] || name);
    const mo = out.mishnah?.books?.[mt]?.order, before = words;
    const parsed = book.entries.map(e => analysis(e[0], e[1]));
    doc.text.forEach((chapter, c) => (chapter || []).forEach((text, h) => {
      const unit = book.units[(c + 1) + ':' + (h + 1)];
      if (!unit) return;
      const tokens = text.split(' ');
      if (tokens.length !== unit.length) throw Error('Tosefta token mismatch ' + book.title + ' ' + (c + 1) + ':' + (h + 1));
      const loc = out.places.push([wi, [c], String(h + 1)]) - 1;
      unit.forEach((w, token) => {
        words++;
        const form = tokens[token].replace(/^[^\u05d0-\u05ea]+|[^\u05d0-\u05ea'׳"״]+$/g, '') || tokens[token];
        const found = Array.isArray(w) ? [...new Map(w[3].map(a => parsed[a[0]]).filter(Boolean).map(a => [JSON.stringify(a), a])).values()] : [];
        if (!found.length) { if (/[\u05d0-\u05ea]/.test(form)) (out.gaps[loc] ||= []).push(token, form); return; } // context only
        indexed++;
        for (const a of found) add('hebrew', a.lemma, form, a.f, loc, token, found.length > 1 ? 'candidate' : 'source');
      });
    }));
    meta[book.title] = {order: mo ? [mo[0], mo[1] + (/Metzia/.test(book.title) ? .1 : /Batra/.test(book.title) ? .2 : 0)] : [7, 0], words: words - before, mishnah: mo ? mt : null};
  }
  out.tosefta = {books: meta};
  out.coverage.tosefta = {books: books.length, words, indexed};
};
