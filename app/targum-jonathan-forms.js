// Targum Jonathan: Bücher mit Wortbestimmung, Beschreibung der Kürzel und Merkmale für die Grammatiksuche (Daten: targum-jonathan-morph/<Buch>.js). Gemeinsam für Wort-Popup und Suche.
(function (root) {
  'use strict';
  const BOOKS = ['Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'];
  const file = title => 'targum-jonathan-morph/' + title.replace(/ /g, '_') + '.js';
  const SP = { subs: 'Substantiv', verb: 'Verb', prep: 'Präposition', conj: 'Konjunktion', advb: 'Adverb', adjv: 'Adjektiv', intj: 'Interjektion', nmpr: 'Eigenname', numr: 'Zahlwort', nega: 'Verneinung', rela: 'Relativpartikel', inrg: 'Fragewort', prps: 'Personalpronomen', prde: 'Demonstrativpronomen', prin: 'Fragepronomen' };
  const VS = { G: 'Peal', D: 'Pael', C: 'Aphel', Gt: 'Itpeel', Dt: 'Itpaal', Ct: 'Ittaphal', Sh: 'Schaphel', Sht: 'Ischtaphal', PO: 'Polel', POT: 'Itpolel', Q: 'Vierradikalig', Qt: 'Vierradikalig reflexiv' };
  const VT = { perf: 'Perfekt', impf: 'Imperfekt', impv: 'Imperativ', inf: 'Infinitiv', ptca: 'Partizip', ptcp: 'Partizip passiv' }, ST = { a: 'Absolutus', c: 'Constructus', e: 'Emphaticus', s: 'mit Suffix' };
  const G = { m: 'maskulin', f: 'feminin' }, N = { s: 'Singular', p: 'Plural' };
  function describe(tag, t) {
    const [main, suffix] = tag.split('~'), x = main.split('.'), pgn = s => { const m = /^([123])?([mfc])?([sp])$/.exec(s || ''); return m ? [m[1] && t(m[1] + '. Person'), G[m[2]] && t(G[m[2]]), t(N[m[3]])].filter(Boolean) : []; };
    const out = [t(SP[x[0]] || x[0])];
    if (x[0] === 'verb') out.push(t(VS[x[1]] || x[1]), t(VT[x[2]] || x[2]), ...pgn(x[3]), ...(x[4] ? [t(ST[x[4]])] : []));
    else if (x[0] === 'numr') out.push(t(G[x[1]]), t(ST[x[2]])); else out.push(...pgn(x[1]), ...(x[2] ? [t(ST[x[2]])] : []));
    return { main: out, suffix: suffix ? pgn(suffix) : null };
  }
  // Merkmale mit den Werten der Auswahlfelder „Wortmerkmale“ (Aramäisch): q Peal, p Pael, a Aphel, i Itpeel, P Itpaal, G Ittaphal; die übrigen Stämme mit eigenem Kürzel (EXTRA_STEMS)
  const POS = { subs: 'Nc', nmpr: 'Np', verb: 'V', adjv: 'A', numr: 'A', prps: 'P', prde: 'P', prin: 'P', prep: 'R', conj: 'C', advb: 'D', nega: 'T', rela: 'T', inrg: 'T', intj: 'T' };
  const STEM = { G: 'q', D: 'p', C: 'a', Gt: 'i', Dt: 'P', Ct: 'G', Q: 'QU', Qt: 'QT' }, TENSE = { perf: 'p', impf: 'i', impv: 'v', inf: 'I', ptca: 'r', ptcp: 's' }, STATE = { a: 'a', c: 'c', e: 'd' };
  function gram(tag) {
    const [main, suffix] = tag.split('~'), x = main.split('.'), g = { code: POS[x[0]] || 'T', pos: (POS[x[0]] || 'T')[0], suffix: !!suffix }, pgn = s => { const m = /^([123])?([mfc])?([sp])$/.exec(s || ''); if (m) { if (m[1]) g.person = m[1]; if (m[2]) g.gender = m[2]; g.number = m[3]; } };
    let st = x[2];
    if (x[0] === 'verb') { g.stem = STEM[x[1]] || x[1]; g.tense = TENSE[x[2]]; pgn(x[3]); st = x[4]; } else if (x[0] === 'numr') g.gender = x[1]; else pgn(x[1]);
    if (STATE[st]) g.state = STATE[st];
    return g;
  }
  const words = verse => String(verse || '').replace(/<[^>]+>/g, '').split(/\s+/).filter(w => /[א-ת]/.test(w)).map(w => w.replace(/[:.,׃;]+$/, ''));
  // alle Wortteile eines Buches: { c, v, w (ab 0), at/len (Zeichen im Wort), lex: Eintrag aus L, tag }
  function* parts(D) {
    for (let c = 0; c < D.V.length; c++) for (let v = 0; v < D.V[c].length; v++) { const ws = D.V[c][v].split(' ');
      for (let w = 0; w < ws.length; w++) { let at = 0; for (const p of ws[w].split('+')) { const [len, l, m] = p.split('/').map(Number); yield { c, v, w, at, len, lex: D.L[l], tag: D.T[m] }; at += len; } } }
  }
  // Lexem für die Wortkarte: Nummer des ETCBC-Targum-Lexikons, sonst Grundform und Bedeutung
  const lexId = l => l[3] || 'j:' + l[0] + '|' + l[2];
  const api = { BOOKS, file, lexId, describe, gram, words, parts, EXTRA_STEMS: ['Sh', 'Sht', 'PO', 'POT', 'Q', 'Qt'].map(k => [STEM[k] || k, VS[k]]) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TargumJonathanForms = api;
})(typeof window !== 'undefined' ? window : globalThis);
