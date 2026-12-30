// Formentabelle der Talmud-Wortkarte in derselben Gestalt wie im Tanach (forms.js): Vorsilben abgetrennt, gleiche Formen zusammengezählt,
// dazu die Wiedergaben (Goldschmidt, Guggenheimer) je Form. Reine Rechnung ohne DOM; läuft auch in Node (Tests).
(root => {
  'use strict';
  const nfd = s => String(s || '').normalize('NFD');
  const fold = s => nfd(s).replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
  const letters = s => nfd(s).match(/[\u05d0-\u05ea][\u0591-\u05c7]*|[^\u05d0-\u05ea]+/g) || [];
  const VOWEL = /[\u05b0-\u05bb\u05c7]/, DAGESH = '\u05bc';
  // Vorsilbe je Bestandteil der Bestimmung (C Bindewort, R Präposition, Tr Relativpartikel, T Partikel קא …)
  const PREFIX = { C: ['ו', 'אי', 'או'], Tr: ['ד', 'ש', 'די'], R: ['ב', 'כ', 'ל', 'מ', 'א', 'כי'], Rd: ['ב', 'כ', 'ל'], T: ['ק', 'קא', 'ה', 'כ'], Ti: ['ה'], Tm: ['ה', 'ק', 'קא'], Ta: ['ה'] };
  const mainOf = code => { const s = code.slice(1).split('/'), i = s.findIndex(x => /^[VNA]/.test(x)); return i < 0 ? Math.max(0, s.findIndex(x => /^P/.test(x))) : i; };
  // Wortanfang wie für sich stehend: Dagesch lene in בגדכפת, kein Dagesch forte in den übrigen Buchstaben
  const bare = (ls, cut) => {
    const [a = '', ...rest] = ls, l = a[0], m = a.slice(1);
    if (/[בגדכפת]/.test(l)) return ((m.includes(DAGESH) ? a : l + m + DAGESH) + rest.join('')).normalize('NFD');
    const shuruk = l === 'ו' && !VOWEL.test(m);
    return ((cut && !shuruk ? l + m.replace(DAGESH, '') : a) + rest.join('')).normalize('NFD');
  };
  // Hat der erste Buchstabe nach dem Abtrennen noch einen Vokal? (לִימֵי ohne ל wäre unlesbar: Form bleibt dann wie belegt)
  const readable = ls => ls.length > 1 && (VOWEL.test(ls[0]) || /^ו[\u0591-\u05c7]*[\u05b9\u05ba\u05bc]/.test(ls[1] || ''));
  // Mögliche Reste nach dem Abtrennen der Vorsilben
  function rests(ls, segs) {
    if (!segs.length) return [ls];
    const out = [];
    for (const p of PREFIX[segs[0]] || []) if (ls.length > p.length && [...p].every((c, i) => ls[i][0] === c)) out.push(...rests(ls.slice(p.length), segs.slice(1)));
    return out;
  }
  // ohne Genusangabe („3. Pl.“) dieselbe Zeile wie „3. c. Pl.“; die 1. Person hat kein Genus
  const person = main => /^V.[pqiwjh]/.test(main) ? main.replace(/^(V..)(1)[mfx]/, '$1$2c').replace(/^(V.[pq])3x/, '$13c') : main;
  // Mischna: Die Bestimmung nennt nur das Wort selbst (HVqp3ms für וְשָׁמַע). Vorsilben ergeben sich daraus, womit die Form beginnen muss:
  // Imperfekt mit א י נ ת, Hif‘il mit ה bzw. im Partizip מ, sonst mit dem ersten Buchstaben der Grundform.
  function begins(main, lem) {
    if (main[0] !== 'V') return lem[0] || '';
    const s = main[1], tn = main[2], pre = !/[qpPQ]/.test(s);
    if (/[ijwh]/.test(tn)) return 'אינת';
    if (tn === 'r' || tn === 's') return s === 'q' || tn === 's' && s === 'q' ? lem[0] : s === 'N' ? 'נ' : 'מ';
    return !pre ? lem[0] : s === 'N' ? 'נה' : /[hH]/.test(s) ? 'ה' : 'הנ';
  }
  function unprefix(ls, main, lem, known) {
    const need = begins(main, lem), inf = /^V.c/.test(main), nominal = !/^V.[^rs]/.test(main), same = a => known.has(fold(a.join('')));
    if (/^V.[wq]/.test(main)) return { ls, art: false }; // wajjiqtol und wᵉqatal mit ihrem ו
    let a = ls, art = false, last = '';
    while (a.length > 2) {
      const c = a[0][0], rest = a.slice(1), ok = need.includes(c);
      if (ok && !(need.includes(rest[0][0]) && !fold(a.join('')).startsWith(lem.slice(0, 2)) && (same(rest) || fold(rest.join('')).startsWith(lem.slice(0, 2))))) break;
      if (inf && !/[ושד]/.test(c)) break; // Infinitiv mit Präposition bleibt zusammen
      if (nominal && c === 'ה' && last !== 'ה') { if (same(rest) || need.includes(rest[0][0])) art = true; break; } // Artikel bleibt wie im Tanach stehen
      if (!(/[ושד]/.test(c) || nominal && /[בכלמ]/.test(c) || /[כלמ]/.test(c) && rest[0][0] === 'ש') || c === last && c !== 'ש') break;
      a = rest; last = c;
    }
    if (a === ls) return { ls, art };
    // Handschrift oft nur teilweise punktiert (ובית): ohne eigenen Vokal nur, wenn er nicht in der Vorsilbe steckt (בִּימֵי)
    const fine = a.length > 1 && (readable(a) || !/[\u05b4\u05b5]/.test(ls[ls.length - a.length - 1])) && (art || inf || same(a) || need.includes(a[0][0]));
    return fine ? { ls: a, art, cut: true } : { ls, art: false };
  }
  // rows: Zeilen des Talmud-Index ({ form, morph, subj, features, hits }) → Einträge für Forms.tabulate; i = Nummer der Zeile
  function mishnahItems(rows) {
    const known = new Map(), skel = f => nfd(f).replace(/^([\u05d0-\u05ea][\u0591-\u05c7]*)/, x => x.replace(DAGESH, '')), spell = new Map();
    const pre = rows.map((r, i) => {
      const code = String(r.morph || 'HT'), main = person(code.slice(1).split('/')[mainOf(code)] || 'T'), lem = r.features?.lemma?.[0] || '', k = lem + '|' + main, n = r.hits.reduce((s, h) => s + (h.n || 1), 0);
      if (!known.has(k)) known.set(k, new Set()); known.get(k).add(fold(r.form));
      const s = k + '|' + skel(r.form), e = spell.get(s); if (!e || n > e.n) spell.set(s, { f: nfd(r.form), n });
      return { i, r, k, main, lem, n, lang: code[0] === 'A' ? 'A' : 'H' };
    });
    return pre.map(x => {
      const u = unprefix(letters(x.r.form), x.main, fold(x.lem.split('|')[0]), known.get(x.k));
      let f = nfd(x.r.form); // belegte Form bleibt, wie die Handschrift sie hat
      if (u.cut) { const b = u.art ? u.ls.join('').normalize('NFD') : bare(u.ls, true); f = spell.get(x.k + '|' + skel(b))?.f || b; }
      return { i: x.i, f, n: x.n, pre: false, waw: false, lang: x.lang, code: x.main, art: u.art, suf: '', lem: x.lem, key: x.lang + x.main + (u.art ? '*' : '') };
    });
  }
  function items(rows) {
    if (rows[0]?.corpus === 'Mishnah') return mishnahItems(rows);
    const known = new Map(), pre = rows.map((r, i) => {
      const code = String(r.morph || 'Tx'), segs = code.slice(1).split('/'), m = mainOf(code), main = person(segs[m] || 'T'), lem = r.features?.lemma?.[0] || '';
      let cut = m; const art = segs.slice(0, m).includes('Td') && main[0] !== 'V' || segs[m - 1] === 'Td';
      if (art) cut = segs.indexOf('Td'); // Artikel bleibt stehen wie im Tanach
      if (/^V.c/.test(main)) { const k = segs.slice(0, m).findIndex(x => /^R/.test(x)); if (k >= 0) cut = k; } // Infinitiv mit Präposition ebenso
      if (/^V.[wq]/.test(main) && cut && segs[cut - 1] === 'C') cut--; // wajjiqtol und wᵉqatal mit ihrem ו
      const suf = segs.slice(m + 1).find(x => /^S/.test(x)) || '', x = { i, r, main, lem, art, suf, lang: code[0] === 'A' ? 'A' : 'H', front: segs.slice(0, cut), n: r.hits.reduce((s, h) => s + (h.n || 1), 0) };
      if (!x.front.length) { const k = lem + '|' + main; if (!known.has(k)) known.set(k, new Map()); const s = known.get(k), f = fold(r.form); s.set(f, (s.get(f) || 0) + x.n); }
      return x;
    });
    return pre.map(x => {
      const ls = letters(x.r.form); let f = bare(ls, false), kept = false;
      if (x.front.length) {
        const all = rests(ls, x.front), seen = known.get(x.lem + '|' + x.main), rest = all.find(a => seen?.has(fold(a.join('')))) || all[0];
        if (rest && readable(rest)) f = bare(rest, true); else { f = nfd(x.r.form); kept = true; }
      }
      else if (/^[ושד]/.test(ls[0] || '') && !/^V.[wq]/.test(x.main)) { // Vorsilbe in der Bestimmung nicht vermerkt (Jeruschalmi: שֶׁאָמַר), die Form ohne sie aber beim selben Wort belegt
        const seen = known.get(x.lem + '|' + x.main), rest = ls.slice(1);
        if (readable(rest) && seen.has(fold(rest.join('')))) f = bare(rest, true);
      }
      const subj = x.r.subj && /^V.[rs]/.test(x.main) ? x.r.subj.replace(/^1[mf]/, '1c') : '', suf = subj ? 'Sb' + subj : x.suf;
      return { i: x.i, f, n: x.n, pre: kept, waw: false, lang: x.lang, code: x.main, art: x.art, suf, lem: x.lem, key: x.lang + x.main + (x.art ? '*' : '') + (suf ? '/' + suf : '') };
    });
  }
  function model(rows, F, t = s => s) {
    const all = items(rows), by = new Map();
    for (const x of all) { if (!by.has(x.lem)) by.set(x.lem, []); by.get(x.lem).push(x); }
    const sum = a => a.reduce((s, x) => s + x.n, 0), groups = [...by].sort((a, b) => sum(b[1]) - sum(a[1]));
    return { forms: rows, total: sum(all), sections: groups.flatMap(([lem, a]) => F.tabulate(a, t).map(s => (groups.length > 1 ? { ...s, lemma: lem } : s))) };
  }
  // ---------- Wiedergaben ----------
  const CJ = { de: /^((?:und|denn|daß|dass|wenn|weil|so|da) )+(?=(?:… )?\p{L})/iu, en: /^((?:and|but|for|that|because|if|when|since) )+(?=(?:… )?\p{L})/iu };
  const SMALL = { de: new Set('er sie es ich wir ihr du man der die das den dem des ein eine einer eines einen einem ist sind war waren wird werden hat haben und so da wenn als wie nicht dies dieses diese dieser zu in im von vom mit für'.split(' ')), en: new Set('he she it we you they the a an is are was were will and if when that this not to in of for with'.split(' ')) };
  const EMPTY = { de: new Set('und als auch so da daß dass denn wie die der das den dem des wenn aber nämlich'.split(' ')), en: new Set('and but the a an of to that for if as'.split(' ')) };
  // „wenn du aber willst“ enthält nur Nebenwörter und ein Modalverb: Grundform ist dann das Modalverb
  const MODAL = [['wollen', /^(will|willst|wollt|woll(e|en|et|test|te|ten|tet))$/], ['sollen', /^soll(e|en|st|t|te|ten|test|tet)?$/], ['müssen', /^(muß|muss|mußt|musst|müss?en|müsse|müßte[n]?|müsste[n]?|mußte[n]?|musste[n]?|müßtest|müsstest)$/], ['können', /^(kann|kannst|könn(e|en|t|te|ten|test)|konnte[n]?)$/], ['dürfen', /^(darf|darfst|dürf(e|en|te|ten|test)|durfte[n]?)$/], ['mögen', /^(mag|magst|mög(e|en|t)|möchte[n]?|möchtest)$/]];
  const SIDE = new Set('aber doch ja nämlich auch noch nur nun also mich dich sich mir dir ihn ihm ihnen man daß dass weil denn'.split(' '));
  const modal = s => { const w = (s.toLowerCase().match(/\p{L}+/gu) || []), m = w.map(x => MODAL.find(([, re]) => re.test(x))?.[0]), i = m.findLastIndex(Boolean); return i >= 0 && w.every((x, j) => m[j] || SMALL.de.has(x) || SIDE.has(x)) ? m[i] : ''; };
  // groups: [[Grundwort, Stellen], …] aus der Bündelung des Überblicks; clean: Randzeichen und Großschrift wie dort
  function renderings(rows, { groups, clean, lang = 'de', text = h => h.tr }) {
    const labels = [], of = new Map(), lower = new Set();
    groups.forEach(([label, hits]) => { const mv = lang === 'de' && modal(label); if (mv) label = mv; const same = mv ? labels.findIndex(l => l?.forms[0] === mv) : -1, g = same >= 0 ? same : labels.push(/\p{L}/u.test(label) ? { forms: [label] } : null) - 1; for (const h of hits) of.set(h.id, g); });
    const texts = new Map();
    for (const r of rows) for (const h of r.hits) if (text(h)) {
      const s = clean(text(h)).replace(/^[\s.,;:!?–—\-[\]…]+|[\s.,;:!?–—\-[\]…]+$/g, ''); if (!s) continue;
      texts.set(h.id, s); for (const w of s.match(/\p{L}+/gu) || []) if (w[0] === w[0].toLowerCase()) lower.add(w);
    }
    const down = s => { const w = s.match(/^\p{L}+/u)?.[0]; if (!w) return s; const l = w.toLowerCase(); return w !== l && w !== 'I' && (SMALL[lang].has(l) || lower.has(l)) ? l + s.slice(w.length) : s; };
    for (const l of labels) if (l) l.forms[0] = down(l.forms[0]);
    return { labels, total: texts.size, entry(indices) {
      const cm = new Map(), gm = new Map(); let n = 0;
      for (const i of indices) for (const h of rows[i]?.hits || []) {
        const full = texts.get(h.id); if (!full) continue;
        if ((full.match(/\p{L}+/gu) || []).every(w => EMPTY[lang].has(w.toLowerCase()))) continue; // nur das Bindewort zugeordnet
        const m = full.match(CJ[lang]), cj = m && m[0].length < full.length ? m[0].trim().toLowerCase() : '', t = down((m ? full.slice(m[0].length) : full).replace(/^… /, '')), g = of.get(h.id) ?? -1;
        n++; let x = cm.get(t); if (!x) cm.set(t, x = { t, c: 0, g, cjs: new Map() }); x.c++;
        if (cj) x.cjs.set(cj, (x.cjs.get(cj) || 0) + 1);
        gm.set(g, (gm.get(g) || 0) + 1);
      }
      if (!n) return null;
      const cores = [...cm.values()].map(({ cjs, ...x }) => { const [cj, cjn] = [...cjs].sort((a, b) => b[1] - a[1])[0] || ['', 0]; return { ...x, cj, cjn }; }).sort((a, b) => b.c - a.c || a.t.length - b.t.length);
      return { n, k: cores.length, cores, groups: [...gm].sort((a, b) => b[1] - a[1]), col: null, de: true };
    } };
  }
  const api = { items, model, renderings };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TalmudForms = api;
})(typeof window === 'undefined' ? globalThis : window);
