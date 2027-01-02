// Personen in der Wortkarte (STEPBible TIPNR, CC BY 4.0): welche Person ein Name meint, ihre Verwandten und ihre Stellen im Tanach.
// Daten: tipnr-data.js (tools/tipnr/build.cjs) – nur Fakten (Namensformen, Geschlecht, Eltern, Geschwister, Partner, Nachkommen, Stellen),
// Stellen in hebräischer Zählung. Gibt es mehrere Personen gleichen Namens, steht die der angeklickten Stelle oben.
window.LibraryPersons = (() => {
  'use strict';
  let loading = null;
  // Nahasch als Mutter Davids und seiner Geschwister ist nur eine Deutung von 2 Sam 17,25: als unsicher kennzeichnen
  const unsicher = T => { const n = T ? T.p.findIndex(p => p[1] === 'F' && p[0][0][1] === 'Nahash') : -1; if (n >= 0) for (const c of T.p[n][5]) { const e = T.p[Array.isArray(c) ? c[0] : c][2], k = e.indexOf(n); if (k >= 0) e[k] = [n, '?']; } return T; };
  // TIPNR und dazu die deutschen Kennzeichnungen der Namensträger aus DAHPN (persons-dahpn.js, tools/tipnr/merge-dahpn.cjs)
  const load = () => window.TIPNR && window.PERSONS_DAHPN && window.PERSONS_NAMEN && window.PERSONS_KURZ ? Promise.resolve(window.TIPNR) : (loading ||= Promise.all([
    window.TIPNR ? 1 : window.loadScript('tipnr-data.js', () => window.TIPNR),
    window.PERSONS_DAHPN ? 1 : window.loadScript('persons-dahpn.js', () => window.PERSONS_DAHPN).catch(() => null),
    window.PERSONS_NAMEN ? 1 : window.loadScript('persons-namen.js', () => window.PERSONS_NAMEN).catch(() => null),
    window.PERSONS_KURZ ? 1 : window.loadScript('persons-kurz.js', () => window.PERSONS_KURZ).catch(() => null),
  ]).then(() => unsicher(window.TIPNR) || null, () => null));
  const DURL = id => `https://www.dahpn.gwi.uni-muenchen.de/name/?id=${id}&type=bib&db=261`;
  const num = id => parseInt(String(id || ''), 10);
  const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'I Chronicles', 'II Chronicles',
    'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
    'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'];
  // Stellen je Person (einmal je Vers) und je Person und Strong-Nummer der Namensform
  let refsOf = null, formRefsOf = null;
  function personRefs(T) {
    if (refsOf) return refsOf;
    refsOf = new Map(); formRefsOf = new Map();
    for (const b of BOOKS) {
      const cvs = Object.keys(T.r[b] || {}).sort((x, y) => { const [a1, a2] = x.split(':').map(Number), [b1, b2] = y.split(':').map(Number); return a1 - b1 || a2 - b2; });
      for (const cv of cvs) for (const [s, i] of T.r[b][cv]) {
        const r = b + ' ' + cv, add = (m, k) => { if (!m.has(k)) m.set(k, []); const l = m.get(k); if (l[l.length - 1] !== r) l.push(r); };
        add(refsOf, i); add(formRefsOf, i + '|' + s);
      }
    }
    return refsOf;
  }
  const bookIx = r => BOOKS.indexOf(r.slice(0, r.lastIndexOf(' ')));
  const cmpRef = (x, y) => { const [b1, c1, v1] = [bookIx(x), ...x.slice(x.lastIndexOf(' ') + 1).split(':').map(Number)], [b2, c2, v2] = [bookIx(y), ...y.slice(y.lastIndexOf(' ') + 1).split(':').map(Number)]; return b1 - b2 || c1 - c2 || v1 - v2; };
  function personsFor(T, strong, place, who = -1) { // who: diese Person zuerst (Pfeil ↗ und Namen der Verwandten)
    const n = num(strong), here = new Set();
    if (place) for (const [s, i] of (T.r[place.book] || {})[place.chap + ':' + place.verse] || []) if (s === n) here.add(i);
    const all = [];
    T.p.forEach((p, i) => { if (p[0].some(f => f[2] === n)) all.push(i); });
    return all.sort((a, b) => ((b === who) - (a === who)) || (here.has(b) - here.has(a)) || (T.p[b][6] - T.p[a][6])).map(i => ({ i, here: here.has(i) }));
  }
  // OSHB-Schlüssel zu einer Namensform (Strong-Nummer, ggf. mit Buchstaben wie „3837 a“), damit ein Klick die Wortkarte öffnet
  function lemmaKey(strong, he, letter) {
    const L = window.OSHB_LEMMAS || {}, n = String(strong), plain = s => String(s || '').replace(/[^א-ת]/g, '');
    const keys = Object.keys(L).filter(k => k.split(' ')[0] === n).sort(), same = keys.filter(k => plain(L[k][0]) === plain(he));
    return (letter && same.find(k => k === n + ' ' + letter)) || same[0] || keys[0] || null;
  }
  // DAHPN-Kennzeichnungen einer Person: zur gezeigten Namensform passend (Jakob statt „Ehrenname von Jakob“), sonst alle; ohne Doppelte
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const cons = s => String(s || '').replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]);
  function labels(i, he) {
    const all = ((window.PERSONS_DAHPN || {})[i] || []).map(x => [namenText(x[0]), ...x.slice(1)]), k = he ? cons(he) : '', pick = all.filter(x => x[3] === k);
    const seen = new Set(); return (pick.length ? pick : all).filter(x => !seen.has(x[0]) && seen.add(x[0]));
  }
  // deutsche Glosse als Name nur, wenn sie zum TIPNR-Namen passt (gleicher Anlaut-Typ, nicht nur verlängert: „Dan“ ≠ „Daniel“, „Ohel“ ≠ „Zelt“)
  const ANL = c => /[AEIOUÄÖÜJYH]/.test(c) ? 'V' : /[KCQ]/.test(c) ? 'K' : /[SZTX]/.test(c) ? 'S' : /[VWFP]/.test(c) ? 'F' : c;
  const deOk = (de, en) => !!de && ANL(de[0].toUpperCase()) === ANL(en[0].toUpperCase()) && !(de.toLowerCase().startsWith(en.toLowerCase()) && de.length > en.length + 2);
  const cleanGloss = g => String(g || '').replace(/\.\s+(Vergleiche|Siehe auch|Compare|See also)\b.*$/, '').trim();
  const haupt = p => p[0].find(f => f[2] === 3290) || p[0][0]; // Jaakow heißt unter Verwandten Jaakow, nicht Israel
  // Deutscher Name in der Schreibweise von „Urim“ (persons-namen.js): Jischai, Riwka; f = Namensform aus TIPNR
  const eigen = f => (window.PERSONS_NAMEN || {})[f[0]] || '';
  // dieselben Namen in den Kurzbeschreibungen („Sohn des Jizchak und der Riwka“): geläufige Form → eigene; bei Gleichnamigen gilt die häufigere Person
  const MEHR = { Josia: 'Joschijahu', Elisa: 'Elischa', Josua: 'Jehoschua', Mordochai: 'Mordechai', Simeon: 'Schimon', Juda: 'Jehuda', Hiskia: 'Chiskijahu', Hiskija: 'Chiskijahu', Joas: 'Joasch', Ahimelek: 'Achimelech', Artahsasta: 'Artachschasta', 'Ägypten': 'Ägypten', Elia: 'Elijahu', Serubbabel: 'Serubbawel', Jojachin: 'Jehojachin', Jojakim: 'Jehojakim', Kyros: 'Koresch', Xerxes: 'Achaschwerosch', Thora: 'Tora' };
  let ersatz = null;
  function namenText(s) {
    if (!window.PERSONS_NAMEN || !window.TIPNR || !window.OSHB_LEMMAS) return s;
    if (!ersatz) { const m = new Map(); for (const p of window.TIPNR.p) for (const f of p[0]) { const g = glosse(f), e = eigen(f); if (e && g && /^[\p{L}-]+$/u.test(g) && deOk(g, f[1]) && (m.get(g)?.[1] ?? -1) < p[6]) m.set(g, [e, p[6]]); } ersatz = new Map([...m].map(([g, x]) => [g, x[0]])); for (const k in MEHR) ersatz.set(k, MEHR[k]); }
    return s.replace(/\p{Lu}[\p{L}-]*/gu, w => ersatz.get(w) || (/s$/.test(w) && ersatz.has(w.slice(0, -1)) ? ersatz.get(w.slice(0, -1)) + 's' : w));
  }
  // Wer ist das? für Namensträger ohne DAHPN-Kennzeichnung: eigener Text (persons-kurz.js), sonst nach Verwandten, sonst nach der Stelle
  const LISTE = [[/^Ezra 10:(1[89]|[234]\d)$/, 'Liste der Mischehen'], [/^Nehemiah 10:([2-9]|1\d|2[0-8])$/, 'Unterzeichner des Bundes'], [/^(Ezra 2|Nehemiah 7):/, 'Liste der Heimkehrer'], [/^Ezra 8:/, 'Heimkehrer mit Esra'], [/^Nehemiah 3:/, 'beim Bau der Mauer'], [/^Nehemiah 8:[4-7]$/, 'bei Esras Lesung der Tora'], [/^Nehemiah 12:([1-9]|1\d|2[0-6])$/, 'Liste der Priester und Leviten'], [/^Nehemiah 12:(3[1-9]|4[0-3])$/, 'bei der Einweihung der Mauer'], [/^I Chronicles 24:/, 'Liste der Priester und Leviten']];
  // eigene Übersetzungen, nicht in i18n.js: dort würde „Sohn des {}“ auch die deutschen DAHPN-Texte halb übersetzen
  const KT = {
    'Tochter des {}': ['daughter of {}', 'בת {}'],
    'Tochter der {}': ['daughter of {}', 'בת {}'],
    'Sohn des {}': ['son of {}', 'בן {}'],
    'Sohn der {}': ['son of {}', 'בן {}'],
    'Frau des {}': ['wife of {}', 'אשת {}'],
    'Mann der {}': ['husband of {}', 'בעל {}'],
    'Mutter des {}': ['mother of {}', 'אם {}'],
    'Mutter der {}': ['mother of {}', 'אם {}'],
    'Vater des {}': ['father of {}', 'אבי {}'],
    'Vater der {}': ['father of {}', 'אבי {}'],
    'genannt in {}': ['mentioned in {}', 'נזכר ב־{}'],
    'Liste der Mischehen': ['list of mixed marriages', 'רשימת הנישואים עם נשים נוכריות'],
    'Unterzeichner des Bundes': ['signer of the covenant', 'מחותמי האמנה'],
    'Liste der Heimkehrer': ['list of returnees', 'רשימת השבים'],
    'Heimkehrer mit Esra': ['returnee with Ezra', 'מהעולים עם עזרא'],
    'beim Bau der Mauer': ['at the building of the wall', 'בבניין החומה'],
    'bei Esras Lesung der Tora': ['at Ezra’s reading of the Torah', 'בקריאת התורה של עזרא'],
    'Liste der Priester und Leviten': ['list of priests and Levites', 'רשימת הכוהנים והלוויים'],
    'bei der Einweihung der Mauer': ['at the dedication of the wall', 'בחנוכת החומה']
  };
  const dName = i => { const f = haupt(window.TIPNR.p[i]), l = I18N.lang; return l === 'he' ? f[0] : l === 'de' && eigen(f) || f[1].split(';')[0]; };
  function kurz(i) {
    const T = window.TIPNR, p = T && T.p[i]; if (!p) return '';
    const k = (window.PERSONS_KURZ || {})[i], l = I18N.lang, t = (s, x = '') => (l === 'de' ? s : KT[s][l === 'he' ? 1 : 0]).replace('{}', x); if (k && l !== 'he' && k[0] === p[0][0][1]) return l === 'de' ? k[1] : k[2];
    const idx = x => Array.isArray(x) ? x[0] : x, sicher = xs => xs.filter(x => !Array.isArray(x)).map(idx), w = p[1] === 'F', von = (a, j) => t(a, dName(j));
    const E = sicher(p[2]), el = E.find(j => T.p[j][1] !== 'F') ?? E[0], pa = sicher(p[4])[0], ki = sicher(p[5])[0], F = j => T.p[j][1] === 'F';
    if (el != null) return von(w ? (F(el) ? 'Tochter der {}' : 'Tochter des {}') : F(el) ? 'Sohn der {}' : 'Sohn des {}', el);
    if (pa != null) return von(w ? 'Frau des {}' : 'Mann der {}', pa);
    if (ki != null) return von(w ? (F(ki) ? 'Mutter der {}' : 'Mutter des {}') : F(ki) ? 'Vater der {}' : 'Vater des {}', ki);
    const r = refs(i)[0], m = /^(.*) (\d+):(\d+)$/.exec(r || ''); if (!m) return '';
    const wo = `${l === 'de' ? String(window.Refs?.deNames?.(m[1]) || m[1]).split(' / ')[0] : m[1]} ${m[2]}${l === 'de' ? ',' : ':'}${m[3]}`, li = LISTE.find(([re]) => re.test(r));
    return li ? `${t(li[1])} (${wo})` : t('genannt in {}', wo);
  }
  // Wege auf der Karte: der Titel nennt den Namen, und die Person kommt dort auch vor (höchstens ein Kapitel entfernt); bei Gleichnamigen gilt, wer der Stelle am nächsten ist
  const WEG_WER = { 110: 'Shishak', '096': 'Sheba', 137: 'Jeroboam' }, WEG_IST = { 110: 2421, '096': 2273, 137: 1396 }; // Schewas Aufstand beginnt erst in Kap. 20; Jerowam II. steht in 2 Könige 14 neben Jerowam I.; Schischak fehlt in TIPNR an der Stelle des Weges
  function wegeOf(i) {
    const T = window.TIPNR, p = T.p[i], namen = q => [...new Set(q[0].flatMap(f => [f[1], glosse(f)]).filter(x => x && /^\p{Lu}/u.test(x)))].map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const nm = namen(p); if (!nm.length) return []; const re = new RegExp('(^|[^\\p{L}])(' + nm.join('|') + ')s?(?=[^\\p{L}]|$)', 'u'), rs = (window.BROUTES || []).filter(r => re.test(r.de) || re.test(r.en)); if (!rs.length) return [];
    const st = new Set(p[0].map(f => f[2])), gleich = T.p.map((q, j) => j).filter(j => j !== i && T.p[j][0].some(f => st.has(f[2])));
    const weit = (j, r) => { const m = /^(.*) (\d+):(\d+)$/.exec(r.ref); let d = Infinity; if (m) for (const x of refs(j)) { const k = x.lastIndexOf(' '); if (x.slice(0, k) !== m[1]) continue; const [c, v] = x.slice(k + 1).split(':'); d = Math.min(d, Math.abs(c - m[2]) * 200 + Math.abs(v - m[3])); } return d; };
    return rs.filter(r => { if (WEG_IST[r.id] && p[0].some(f => f[1] === WEG_WER[r.id])) return WEG_IST[r.id] === i; const d = weit(i, r); return d < 400 && !gleich.some(j => weit(j, r) < d); });
  }
  const FLAG = { a: 'Vorfahr', d: 'Stammvater', f: 'Gründer', '?': 'unsicher' };
  function section(lemma, place, { esc, jumpTo, books, filter, who }) {
    return load().then(T => {
      if (!T) return null;
      const list = personsFor(T, lemma, place, who); if (!list.length) return null;
      const R = personRefs(T), t = s => I18N.t(s);
      // Namen deutsch (OSHB-Glosse ohne „Vergleiche …“), sonst englisch (TIPNR); das Hebräische steht im Tooltip
      const name = i => { const f = haupt(T.p[i]), key = lemmaKey(f[2], f[0], f[3]), l = key && (window.OSHB_LEMMAS || {})[key];
        const de = I18N.lang === 'de' && l && /^[A-ZÄÖÜ]/.test(l[2] || '') ? cleanGloss(l[2]) : '';
        return { he: f[0], en: f[1], alt: deOk(de, f[1]) ? de : '', show: I18N.lang === 'de' && eigen(f) || (deOk(de, f[1]) ? de : f[1]), key }; };
      const rel = x => { const i = Array.isArray(x) ? x[0] : x, flag = Array.isArray(x) ? x[1] : '', n = name(i);
        return `<button type="button" class="psRel${n.key ? ' wcHL' : ''}"${n.key ? ` data-hl="${esc(n.key)}" data-who="${i}"` : ''} title="${esc([n.he, n.alt !== n.show && n.alt, n.en].filter(Boolean).join(' · '))}">${esc(n.show)}${flag ? ` <small class="muted">(${esc(t(FLAG[flag] || flag))})</small>` : ''}</button>`; };
      const row = (label, xs) => xs.length ? `<div class="psRow"><span class="muted">${esc(t(label))}</span> ${xs.map(rel).join(' ')}</div>` : '';
      const bookName = b => I18N.lang === 'de' ? String(window.Refs?.deNames?.(b) || b).split(' / ')[0] : b;
      // Stellen je Namensform (Jakob / Israel …), nach Buch und Kapitel; Verse, die nur DAHPN diesem Träger zuschreibt, markiert
      const formsOf = i => {
        const p = T.p[i], F = p[0].map(f => ({ f, refs: [...(formRefsOf.get(i + '|' + f[2]) || [])], dahpn: new Set() }));
        // Strong-Nummern ohne eigene Namensform (z. B. Gentilizia) zur ersten Form
        for (const k of formRefsOf.keys()) { const [pi, s] = k.split('|'); if (+pi === i && !p[0].some(f => f[2] === +s)) F[0].refs.push(...formRefsOf.get(k)); }
        for (const [, , , key, extra] of (window.PERSONS_DAHPN || {})[i] || []) {
          const g = F.find(x => cons(x.f[0]) === key) || F[0];
          for (const r of extra || []) if (!g.refs.includes(r)) { g.refs.push(r); g.dahpn.add(r); }
        }
        for (const g of F) g.refs = [...new Set(g.refs)].sort(cmpRef);
        return F.filter(g => g.refs.length);
      };
      // Weitere Namensformen der Person öffnen ihre eigene Wortkarte; Stellen außerhalb des Tanach (Ben Sira) stehen als Zeile darunter
      const refsHtml = (i, sel) => {
        const F = formsOf(i); if (!F.length) return '';
        const k = Math.max(0, F.findIndex(g => g.f[2] === sel));
        // andere Namensformen als Zeile „auch: …“ (Klick öffnet ihre Wortkarte)
        const mm = meist(i, sel, kennz(i, F[k].f[0]).map(x => x[0]).join(' ') || kurz(i)), others = F.filter((g, j) => j !== k && g.f !== mm?.g.f).map(g => { const key = lemmaKey(g.f[2], g.f[0], g.f[3]), n = `<bdi lang="he" dir="rtl">${esc(g.f[0])}</bdi> <small class="muted">(${g.refs.length})</small>`;
          return key ? `<button type="button" class="psAlt wcHL" data-hl="${esc(key)}" title="${esc(g.f[1] + ' · ' + t('Wortkarte'))}">${n}</button>` : `<span class="psAlt" title="${esc(g.f[1])}">${n}</span>`; });
        const outside = (books ? F[k].refs.filter(r => !books.has(r.replace(/ \d+:\d+$/, ''))) : []);
        const extra = outside.length ? `<div class="psOut muted">${esc(t('außerdem'))} ${outside.map(r => { const m = /^(.*) (\d+):(\d+)$/.exec(r); return m ? `<a href="#" data-ps-ref="${esc(r)}">${esc(bookName(m[1]) + ' ' + m[2] + (I18N.lang === 'de' ? ',' : ':') + m[3])}</a>` : ''; }).join(' · ')}</div>` : '';
        return others.length || extra ? `<div class="psRefs">${others.length ? `<div class="psForms"><span class="muted">${esc(t('auch:'))}</span> ${others.join('<span class="psSep">·</span>')}</div>` : ''}${extra}</div>` : '';
      };
      const wer = i => { const F = formsOf(i), f = (F.find(g => g.f[2] === num(lemma)) || F[0])?.f || T.p[i][0][0], dl = labels(i)[0]?.[0] || kurz(i); return (I18N.lang === 'de' && eigen(f) || f[1]) + (dl ? ' (' + dl + ')' : ''); };
      // Wege auf der Karte: Routen, deren Titel den Namen der Person trägt („Abrams Reise nach Haran“)
      const routesHtml = i => { const rs = window.__safranShowRoute ? wegeOf(i) : []; if (!rs.length) return '';
        return `<div class="psFRow"><span class="psFKey muted">${esc(t('Wege auf der Karte'))}</span><div class="psFVal">${rs.slice(0, 12).map(r => `<button type="button" class="psRoute" data-route="${esc(r.id)}" title="${esc(r.ref)}">🧭 ${esc(I18N.lang === 'de' ? r.de : r.en)}</button>`).join(' ')}</div></div>`; };
      // Heißt die Person anderswo häufiger anders („meist Achimelech genannt“)? Nur wirkliche Namen; „Israel“ meint meist das Volk; steht der Name schon in der Beschreibung, entfällt der Hinweis
      const meist = (i, sel, text) => {
        const F = formsOf(i), da = F.find(g => g.f[2] === sel), m = F.slice().sort((a, b) => b.refs.length - a.refs.length)[0]; if (!da || !m || m === da || m.refs.length <= da.refs.length || m.f[2] === 3478 || !eigen(da.f) || !eigen(m.f) || eigen(da.f) === eigen(m.f)) return null;
        const nm = I18N.lang === 'de' ? eigen(m.f) : I18N.lang === 'he' ? m.f[0] : m.f[1].split(';')[0]; return String(text || '').includes(nm) ? null : { g: m, nm, key: lemmaKey(m.f[2], m.f[0], m.f[3]) };
      };
      const meistHtml = (i, sel, text) => { const m = meist(i, sel, text); if (!m) return ''; const [a, b] = I18N.t('meist {} genannt', '\u0001').split('\u0001'), nm = `${esc(m.nm)}${I18N.lang === 'he' ? '' : ` <bdi lang="he" dir="rtl">${esc(m.g.f[0])}</bdi>`}`;
        return `<span class="psMeist muted">${esc(a)}${m.key ? `<button type="button" class="psAlt wcHL" data-hl="${esc(m.key)}" data-who="${i}" title="${esc(t('Wortkarte'))}">${nm}</button>` : nm}${esc(b)} (${m.g.refs.length}×)</span>`; };
      const filterRefs = i => { const F = formsOf(i); return new Set(F.flatMap(g => g.refs)); };
      // Stammbaum, zeilenweise: Eltern (jeweils mit deren Eltern), Geschwister, die Person, dann je Partner die gemeinsamen Kinder
      // (wie in den Daten der Kinder angegeben), zuletzt Kinder ohne genannten anderen Elternteil; jeder Name öffnet seine Wortkarte
      const idx = x => Array.isArray(x) ? x[0] : x;
      const list6 = (xs, n = 6) => xs.length <= n ? xs.map(rel).join('<span class="psSep">·</span>')
        : xs.slice(0, n).map(rel).join('<span class="psSep">·</span>') + ` <button type="button" class="psMore">${esc(I18N.t('+{} weitere', xs.length - n))}</button><span class="psRest" hidden><span class="psSep">·</span>${xs.slice(n).map(rel).join('<span class="psSep">·</span>')}</span>`;
      const tree = i => {
        const p = T.p[i];
        if (!p[2].length && !p[3].length && !p[4].length && !p[5].length) return '';
        const row = (label, html) => `<div class="psFRow"><span class="psFKey muted">${esc(t(label))}</span><div class="psFVal">${html}</div></div>`;
        // Eltern, dahinter in Klammern deren Eltern: „Israel (← Isaak, Rebekka) · Rahel (← Laban)“
        const pars = p[2].map(x => { const gp = T.p[idx(x)][2];
          return `<span class="psFPair">${rel(x)}${gp.length ? ` <span class="psFUp muted" title="${esc(I18N.t('Eltern von {}', name(idx(x)).show))}">(← ${gp.map(rel).join(', ')})</span>` : ''}</span>`; }).join('<span class="psSep">·</span>');
        // Kinder nach dem anderen Elternteil gruppieren (wie in den Daten der Kinder); Partner ohne gemeinsame Kinder ans Ende
        const groups = new Map(), partners = p[4].map(idx);
        for (const c of p[5]) {
          const other = T.p[idx(c)][2].map(idx).find(j => j !== i);
          const k = other == null ? -1 : other; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c);
        }
        const order = [...groups.keys()].filter(k => k !== -1);
        for (const j of partners) if (!groups.has(j)) order.push(j);
        const couples = order.map(j => `<div class="psFCpl">${rel(p[4].find(x => idx(x) === j) ?? j)}${(groups.get(j) || []).length ? ` <span class="muted">→</span> ${groups.get(j).map(rel).join('<span class="psSep">·</span>')}` : ''}</div>`).join('');
        const rest = groups.get(-1) || [];
        return `<div class="psFam">`
          + (p[2].length ? row('Eltern', pars) : '')
          + (p[3].length ? row('Geschwister', list6(p[3])) : '')
          + (couples ? row(p[1] === 'F' ? 'Partner und Kinder' : 'Frauen und Kinder', couples) : '')
          + (rest.length ? row(couples ? 'weitere Kinder' : 'Kinder', list6(rest, 8)) : '')
          + '</div>';
      };
      // Kennzeichnungen (DAHPN): die zur angeklickten Namensform; genealogische zuerst, poetische/umschreibende („po. …“) zuletzt
      const GEN = /\b(Sohn|Tochter|Frau|Mann|Vater|Mutter|Bruder|Schwester|Enkel|Nachfahre|Nachkomme|Vorfahre|Großvater|Ahn)/;
      const kennz = (i, he) => labels(i, he).slice().sort((a, b) => (GEN.test(b[0]) - GEN.test(a[0])) || (/^[a-zäöü]/.test(a[0]) - /^[a-zäöü]/.test(b[0])));
      const kzAll = (i, he) => { const ks = kennz(i, he), k = ks.length ? '' : kurz(i); return k ? [[k]] : ks; };
      const kz = ([label]) => esc(label);
      // ↗ öffnet die Karte dieser Person unter dem Namen, von dem man kommt (wie die Suche): Awimelech ben Ewjatar bleibt bei Awimelech, sein anderer Name steht dort unter „auch“;
      const auf = i => { const key = T.p[i][0].some(f => f[2] === num(lemma)) ? lemma : name(i).key; return key ? ` <button type="button" class="psAuf wcHL" data-hl="${esc(key)}" data-who="${i}" title="${esc(I18N.t('Karte dieser Person öffnen'))}" aria-label="${esc(I18N.t('Karte dieser Person öffnen'))}">↗</button>` : ''; };
      const TIP = '<span title="' + esc(t('Personen, Verwandte und Stellen')) + '">STEPBible TIPNR</span>';
      const quelle = `<div class="psQu muted">${TIP} · DAHPN</div>`;
      const verses = n => esc(I18N.t(n === 1 ? '1 Vers' : '{} Verse', n));
      // Trägt die Person mehrere Namen: wie oft unter dem Namen dieser Karte, wie oft insgesamt (Awimelech ben Ewjatar heißt viermal Achimelech)
      const anzahl = i => { const n = filterRefs(i).size; return { n, da: formsOf(i).find(g => g.f[2] === num(lemma))?.refs.length ?? n }; };
      const TITEL = () => esc(t('So oft steht die Person unter diesem Namen; die übrigen Verse nennen sie anders'));
      const zahl = i => { const { n, da } = anzahl(i); return da < n ? `<span title="${TITEL()}">${verses(da)} · ${esc(I18N.t('{} mit allen Namen', n))}</span>` : verses(n); };
      const knopf = (i, h) => filter ? `<button type="button" class="psFilter" data-ps-i="${i}" aria-pressed="false" title="${esc(t('Zeigt die Stellen dieser Person'))}">${h}</button>` : h;
      const zahlZeile = (i, nm) => { const { n, da } = anzahl(i); return da < n ? `<div class="psZahl muted" title="${TITEL()}">${knopf(i, esc(I18N.t(da === 1 ? '1 Vers als {}' : '{} Verse als {}', ...(da === 1 ? [nm] : [da, nm]))))} · ${esc(I18N.t('{} mit allen Namen', n))}</div>` : ''; };
      const volkZeile = i => { const v = volkArt(T.p[i], num(lemma)); return v ? `<div class="psVolk muted">${esc(t(v))}</div>` : ''; };
      const person = ({ i, here }, k) => {
        const p = T.p[i], f = p[0].find(x => x[2] === num(lemma)) || p[0][0], ks = kzAll(i, f[0]);
        const fk = lemmaKey(f[2], f[0], f[3]), fl = fk && (window.OSHB_LEMMAS || {})[fk], fde = I18N.lang === 'de' && fl ? cleanGloss(fl[2]) : '';
        const alt = deOk(fde, f[1]) ? fde : '', nm = { ...name(i), show: I18N.lang === 'de' && eigen(f) || alt || f[1], alt: alt || f[1] }, sex = p[1] === 'F' ? '♀' : p[1] === 'M' ? '♂' : '';
        if (k > 0) // weitere Namensträger: eine Zeile – Kennzeichnung (oder Name), rechts die Zahl der Verse
          return `<details class="psPerson psOther" data-ps-i="${i}"><summary title="${esc(t('Zeigt die Stellen dieser Person'))}"><span class="psTitle"><span>${ks.length ? kz(ks[0]) : `${esc(nm.show)} <bdi lang="he" dir="rtl" class="muted">${esc(f[0])}</bdi>`}${auf(i)}</span>${meistHtml(i, num(lemma), ks.map(x => x[0]).join(' '))}</span><span class="psN muted">${zahl(i)}</span></summary>`
            + `<div class="psBody">${volkZeile(i)}${ks.length > 1 ? `<div class="psAlso muted">${esc(t('auch:'))} ${ks.slice(1).map(kz).join(' · ')}</div>` : ''}${tree(i)}${routesHtml(i)}${refsHtml(i, num(lemma))}<div class="psStellen"></div></div></details>`;
        // die gemeinte Person (an dieser Stelle, sonst die häufigste): Karte mit Akzent
        return `<div class="psPerson psMain"><div class="psKopfZ"><span class="psTitle"><span class="psMe" title="${esc(f[0] + ' · ' + f[1])}">${sex ? `<span class="psSex">${sex}</span> ` : ''}${esc(nm.show)}</span>${ks.length ? `<span class="psKz">${kz(ks[0])}</span>` : ''}${meistHtml(i, num(lemma), ks.map(x => x[0]).join(' '))}</span>`
          + `<span class="psN">${here ? `<b class="psHere">${esc(t('in diesem Vers gemeint'))}</b>` : ''}${zahlZeile(i, nm.show) ? '' : `<span class="muted">${here ? ' · ' : ''}${knopf(i, verses(anzahl(i).n))}</span>`}</span></div>`
          + `<div class="psBody">${zahlZeile(i, nm.show)}${volkZeile(i)}${ks.length > 1 ? `<div class="psAlso muted">${esc(t('auch:'))} ${ks.slice(1).map(kz).join(' · ')}</div>` : ''}${tree(i)}${routesHtml(i)}${refsHtml(i, num(lemma))}${quelle}</div></div>`;
      };
      // kopf: die gemeinte Person, kommt kompakt in den Kopf der Wortkarte; sec: die weiteren Namensträger (null, wenn es keine gibt)
      const ps = list.slice(0, 40).map(person), kopf = document.createElement('div'); kopf.className = 'psSec psKopf'; kopf.innerHTML = ps[0];
      const sec = document.createElement('section'); sec.className = 'wcSec psSec';
      sec.innerHTML = `<h4>${esc(t('Weitere Namensträger'))} <small>${esc(list.length === 2 ? t('1 weitere Person dieses Namens') : I18N.t('{} weitere Personen dieses Namens', list.length - 1))}</small><span class="wcSrc">STEPBible TIPNR · <a class="dahpnSrc" href="#" data-url="https://www.dahpn.gwi.uni-muenchen.de/" title="${esc(t('Datenbank „Althebräische Personennamen“ (LMU München), CC BY-SA 4.0'))}">DAHPN</a></span></h4>` + ps.slice(1).join('');
      const alle = sel => [kopf, sec].flatMap(x => [...x.querySelectorAll(sel)]);
      // Zeitleiste: Jahre, Erklärung und Fund oben in die Karte der Person (library-chronologie.js)
      if (window.__zeitPerson) alle('.psPerson').forEach((el, k) => window.__zeitPerson(list[k].i).then(h => { if (h) el.querySelector('.psBody')?.insertAdjacentHTML('afterbegin', h); }).catch(() => {}));
      const zu = () => { alle('.psOther').forEach(x => { x.open = false; }); alle('.psFilter').forEach(x => x.setAttribute('aria-pressed', 'false')); };
      const klick = e => {
        const a = e.target.closest('[data-ps-ref]'); if (a) { e.preventDefault(); jumpTo(a.dataset.psRef); return; }
        const ro = e.target.closest('.psRoute'); if (ro) { window.__safranShowRoute?.(ro.dataset.route); return; }
        const mo = e.target.closest('.psMore'); if (mo) { mo.hidden = true; mo.nextElementSibling.hidden = false; return; }
        const fb = e.target.closest('.psFilter'); if (fb && filter) { const on = fb.getAttribute('aria-pressed') !== 'true';
          zu(); fb.setAttribute('aria-pressed', String(on)); filter(on ? filterRefs(+fb.dataset.psI) : null, wer(+fb.dataset.psI), null, +fb.dataset.psI); return; }
        // Klick auf einen Namensträger: aufklappen und gleich seine Stellen zeigen; der zuvor offene schließt sich, die Zeile bleibt unter der Maus stehen
        const su = e.target.closest('.psOther > summary'); if (su && filter && !e.target.closest('button, a')) { e.preventDefault(); const el = su.parentElement, on = !el.open, i = +el.dataset.psI, P = el.closest('#formsPanel'), y = su.getBoundingClientRect().top;
          zu(); el.open = on; filter(on ? filterRefs(i) : null, wer(i), el.querySelector('.psStellen'), i); if (P) P.scrollTop += su.getBoundingClientRect().top - y; return; }
        const d = e.target.closest('.dahpnSrc'); if (d) { e.preventDefault(); e.stopPropagation(); window.api?.openExternal?.(d.dataset.url); }
      };
      kopf.addEventListener('click', klick); sec.addEventListener('click', klick);
      return { kopf, sec: ps.length > 1 ? sec : null, ort: [2741, 2742, 2745].includes(list[0].i) }; // Gedor, Giwon, Schechem: in TIPNR als Person geführt, gemeint ist der Ort
    });
  }
  // TIPNR zählt bei diesen Namen den Mann und die nach ihm benannte Gruppe zusammen (Edom, Moaw, Dan … sind dort schon getrennt); Schlüssel = Strong-Nummer + Kennbuchstabe der Person
  const VOLK = {
    'Person und Volk zusammen gezählt': ['3478', '3290', '6938', '2845'], // Israel, Jaakow („Haus Jaakow“), Kedar, Chet
    'Person, Stamm und Königreich zusammen gezählt': ['3063g', '669g'], // Jehuda, Efrajim
    'Person und Stamm zusammen gezählt': ['7205', '8095g', '3878', '5321g', '1410g', '836', '3485g', '2074', '3130g', '1144g', '4519g'],
    'Person und Sippe zusammen gezählt': ['4353g', '1648', '6955', '4847'], // Machir, Gerschon, Kehat, Merari
  };
  const volkArt = (p, strong) => { const f = p[0].find(x => x[2] === strong); return f ? Object.keys(VOLK).find(k => VOLK[k].includes(f[2] + (f[3] || ''))) || '' : ''; };
  // Für die Zeitleiste: Beschreibung, Familie, Stellen je Buch und Wege einer Person als Daten; Verwandte als { i, name, he, key, ref, flag }
  const glosse = f => { const key = lemmaKey(f[2], f[0], f[3]), l = key && (window.OSHB_LEMMAS || {})[key]; return l && /^[A-ZÄÖÜ]/.test(l[2] || '') ? cleanGloss(l[2]) : ''; };
  async function facts(i) {
    const [T] = await Promise.all([load(), window.loadScript('oshb-lemmas.js', () => window.OSHB_LEMMAS).catch(() => null)]); if (!T || !T.p[i]) return null;
    const R = personRefs(T), p = T.p[i], idx = x => Array.isArray(x) ? x[0] : x, lang = I18N.lang;
    const who = x => { const j = idx(x), f = haupt(T.p[j]), de = lang === 'de' ? glosse(f) : ''; return { i: j, he: f[0], name: lang === 'he' ? f[0] : lang === 'de' && eigen(f) ? eigen(f) : deOk(de, f[1]) ? de : f[1].split(';')[0], key: lemmaKey(f[2], f[0], f[3]), ref: (formRefsOf.get(j + '|' + f[2]) || R.get(j) || [])[0], flag: Array.isArray(x) ? FLAG[x[1]] || x[1] : '' }; };
    const kinder = new Map(); for (const c of p[5]) { const o = T.p[idx(c)][2].map(idx).find(j => j !== i) ?? -1; if (!kinder.has(o)) kinder.set(o, []); kinder.get(o).push(who(c)); }
    const partner = [...new Set([...kinder.keys(), ...p[4].map(idx)])].filter(j => j !== -1).map(j => ({ ...who(p[4].find(x => idx(x) === j) ?? j), kinder: kinder.get(j) || [] }));
    const volk = p[0].length > 1 && p[0].some(f => f[2] === 3478), alle = volk ? [...new Set(p[0].filter(f => f[2] !== 3478).flatMap(f => formRefsOf.get(i + '|' + f[2]) || []))].sort(cmpRef) : R.get(i) || []; // „Israel“ meint meist das Volk: für Jaakow zählen nur die Stellen mit seinem ersten Namen
    const buch = new Map(); for (const r of alle) { const b = r.slice(0, r.lastIndexOf(' ')); if (!buch.has(b)) buch.set(b, { ref: r, n: 0, refs: [] }); buch.get(b).n++; buch.get(b).refs.push(r); }
    const GEN = /\b(Sohn|Tochter|Frau|Mann|Vater|Mutter|Bruder|Schwester|Enkel|Nachfahre|Nachkomme|Vorfahre|Großvater|Ahn)/;
    return { sex: p[1], kennz: lang === 'de' ? labels(i).filter(([l]) => !/[Nn]ame (von|der|des) /.test(l)).sort((a, b) => GEN.test(a[0]) - GEN.test(b[0])).map(([l, id]) => [l, id ? DURL(id) : '']) : [], eltern: p[2].map(who), geschwister: p[3].map(who), partner, kinder: kinder.get(-1) || [],
      verse: alle.length, buecher: [...buch].map(([b, x]) => ({ b, ...x })), wege: wegeOf(i).map(r => ({ id: r.id, name: lang === 'de' ? r.de : r.en, ref: r.ref })) };
  }
  const refs = i => (window.TIPNR ? personRefs(window.TIPNR).get(i) : null) || [];
  return { load, volkArt, personsFor, lemmaKey, labels, refs, facts, kurz, wegeOf, section, cleanGloss, deOk, eigen };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryPersons;
