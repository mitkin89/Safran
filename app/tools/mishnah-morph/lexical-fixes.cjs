'use strict';
// Gezielte Berichtigungen der automatischen Kandidatenanalysen, die eine Form regelhaft falsch lesen.
// Wird von den Build-Skripten auf die Formenliste angewendet und kann bestehende Dateien nachträglich berichtigen
// (node tools/mishnah-morph/lexical-fixes.cjs).
//
// 1) נָשִׂיא „Fürst, Nasi“: mit Artikel oder ו+Artikel (הַנָּשִׂיא, וְהַנָּשִׂיא) las die Analyse ein Hif'il von נשׂא
//    (Imperativ/Infinitiv). Mit Chireq unter dem שׂ ist es das Nomen נשיא; die Verbanalysen entfallen.
const PRE = [['', [], []], ['ו', ['C'], ['ו']], ['ה', ['Td'], ['ה']], ['וה', ['C', 'Td'], ['ו', 'ה']], ['ב', ['R'], ['ב']], ['ל', ['R'], ['ל']], ['ש', ['Tr'], ['ש']], ['שה', ['Tr', 'Td'], ['ש', 'ה']]];
const bare = w => String(w).normalize('NFD').replace(/[^א-ת]/g, '');
function nasi(form) {
  const w = String(form.word || '').normalize('NFD');
  if (!/ש[ׁׂ]?[ִ]ׂ?י|שׂ?ִי/.test(w) && !/ִׂ|ִׂ/.test(w)) return false; // Chireq am שׂ
  const b = bare(w);
  for (const [pre, codes, lems] of PRE) {
    if (b !== pre + 'נשיא') continue;
    const verbs = (form.analyses || []).filter(a => /(^|\/)נשא$/.test(a.lemma || ''));
    if (!verbs.length) return false;
    const keep = form.analyses.filter(a => !verbs.includes(a));
    if (!keep.some(a => /(^|\/)נשיא$/.test(a.lemma || ''))) keep.unshift({ lemma: [...lems, 'נשיא'].join('/'), morph: 'H' + [...codes, 'Ncmsa'].join('/'), rules: ['lexical-fix'], method: 'lexical-fix-nasi', note: 'נָשִׂיא (Fürst, Nasi) mit Präfix; die Hif\'il-Lesung von נשׂא ist ausgeschlossen (Chireq unter dem שׂ).' });
    form.analyses = keep; if (keep.length === 1) form.status = 'candidate';
    return true;
  }
  return false;
}
const FIXES = [nasi];
// forms: Liste oder beliebig verschachtelte Daten; berichtigt wird jeder Eintrag mit word und analyses
function apply(forms) { let n = 0; const seen = new Set();
  const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    if (typeof o.word === 'string' && Array.isArray(o.analyses)) { for (const fix of FIXES) if (fix(o)) n++; return; }
    for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v); };
  walk(forms); return n; }
module.exports = { apply };
if (require.main === module) {
  // Bestehende Dateien berichtigen: Kaufmann-Bildpunktierung und Mischna-Kandidatendaten
  const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..');
  const files = [...fs.readdirSync(path.join(ROOT, 'mishnah-kaufmann-image')).filter(f => f.endsWith('.js')).map(f => 'mishnah-kaufmann-image/' + f),
    ...fs.readdirSync(ROOT).filter(f => /^mishnah-.*-data\.js$/.test(f) || f === 'mishnah-morph-data.js')];
  let total = 0;
  for (const rel of files) {
    const p = path.join(ROOT, rel), s = fs.readFileSync(p, 'utf8'), i = s.indexOf('})(') + 3, j = s.lastIndexOf(');');
    if (i < 3 || j < i) continue;
    let D; try { D = JSON.parse(s.slice(i, j)); } catch { continue; }
    const n = apply(D);
    if (n) { fs.writeFileSync(p, s.slice(0, i) + JSON.stringify(D) + s.slice(j)); console.log(rel, n); total += n; }
  }
  console.log('berichtigt:', total);
}
