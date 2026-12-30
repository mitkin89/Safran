// Personen in der Wortkarte (STEPBible TIPNR, CC BY 4.0): welche Person ein Name meint, ihre Verwandten und ihre Stellen im Tanach.
// Daten: tipnr-data.js (tools/tipnr/build.cjs) – nur Fakten (Namensformen, Geschlecht, Eltern, Geschwister, Partner, Nachkommen, Stellen),
// Stellen in hebräischer Zählung. Gibt es mehrere Personen gleichen Namens, steht die der angeklickten Stelle oben.
window.LibraryPersons = (() => {
  'use strict';
  let loading = null;
  // Nahasch als Mutter Davids und seiner Geschwister ist nur eine Deutung von 2 Sam 17,25: als unsicher kennzeichnen
  const unsicher = T => { const n = T ? T.p.findIndex(p => p[1] === 'F' && p[0][0][1] === 'Nahash') : -1; if (n >= 0) for (const c of T.p[n][5]) { const e = T.p[Array.isArray(c) ? c[0] : c][2], k = e.indexOf(n); if (k >= 0) e[k] = [n, '?']; } return T; };
  // TIPNR und dazu die deutschen Kennzeichnungen der Namensträger aus DAHPN (persons-dahpn.js, tools/tipnr/merge-dahpn.cjs)
  const load = () => window.TIPNR && window.PERSONS_DAHPN && window.PERSONS_NAMEN ? Promise.resolve(window.TIPNR) : (loading ||= Promise.all([
    window.TIPNR ? 1 : window.loadScript('tipnr-data.js', () => window.TIPNR),
    window.PERSONS_DAHPN ? 1 : window.loadScript('persons-dahpn.js', () => window.PERSONS_DAHPN).catch(() => null),
    window.PERSONS_NAMEN ? 1 : window.loadScript('persons-namen.js', () => window.PERSONS_NAMEN).catch(() => null),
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
  function personsFor(T, strong, place) {
    const n = num(strong), here = new Set();
    if (place) for (const [s, i] of (T.r[place.book] || {})[place.chap + ':' + place.verse] || []) if (s === n) here.add(i);
    const all = [];
    T.p.forEach((p, i) => { if (p[0].some(f => f[2] === n)) all.push(i); });
    return all.sort((a, b) => (here.has(b) - here.has(a)) || (T.p[b][6] - T.p[a][6])).map(i => ({ i, here: here.has(i) }));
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
  const FLAG = { a: 'Vorfahr', d: 'Stammvater', f: 'Gründer', '?': 'unsicher' };
  function section(lemma, place, { esc, jumpTo, books, filter }) {
    return load().then(T => {
      if (!T) return null;
      const list = personsFor(T, lemma, place); if (!list.length) return null;
      const R = personRefs(T), t = s => I18N.t(s);
      // Namen deutsch (OSHB-Glosse ohne „Vergleiche …“), sonst englisch (TIPNR); das Hebräische steht im Tooltip
      const name = i => { const f = haupt(T.p[i]), key = lemmaKey(f[2], f[0], f[3]), l = key && (window.OSHB_LEMMAS || {})[key];
        const de = I18N.lang === 'de' && l && /^[A-ZÄÖÜ]/.test(l[2] || '') ? cleanGloss(l[2]) : '';
        return { he: f[0], en: f[1], alt: deOk(de, f[1]) ? de : '', show: I18N.lang === 'de' && eigen(f) || (deOk(de, f[1]) ? de : f[1]), key }; };
      const rel = x => { const i = Array.isArray(x) ? x[0] : x, flag = Array.isArray(x) ? x[1] : '', n = name(i);
        return `<button type="button" class="psRel${n.key ? ' wcHL' : ''}"${n.key ? ` data-hl="${esc(n.key)}"` : ''} title="${esc([n.he, n.alt !== n.show && n.alt, n.en].filter(Boolean).join(' · '))}">${esc(n.show)}${flag ? ` <small class="muted">(${esc(t(FLAG[flag] || flag))})</small>` : ''}</button>`; };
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
      // Namensformen als Chips: die des angeklickten Wortes filtert die Verteilung der Wortkarte auf die Stellen dieser Person,
      // die anderen öffnen ihre eigene Wortkarte; Stellen außerhalb des Tanach (Ben Sira) stehen als Zeile darunter
      const refsHtml = (i, sel) => {
        const F = formsOf(i); if (!F.length) return '';
        const k = Math.max(0, F.findIndex(g => g.f[2] === sel)), dl = labels(i)[0]?.[0], who = (I18N.lang === 'de' && eigen(F[k].f) || F[k].f[1]) + (dl ? ' (' + dl + ')' : '');
        // eigener Knopf: Verteilung nur für diese Person; andere Namensformen als Zeile „auch: …“ (Klick öffnet ihre Wortkarte)
        const own = `<button type="button" class="psForm psFilter psOn" data-ps-i="${i}" data-ps-label="${esc(who)}" aria-pressed="false" title="${esc(t('Zeigt in der Verteilung nur die Stellen dieser Person'))}">${esc(t('Nur Stellen dieser Person'))} <small>${F[k].refs.length}</small></button>`;
        const others = F.filter((_, j) => j !== k).map(g => { const key = lemmaKey(g.f[2], g.f[0], g.f[3]), n = `<bdi lang="he" dir="rtl">${esc(g.f[0])}</bdi> <small class="muted">(${g.refs.length})</small>`;
          return key ? `<button type="button" class="psAlt wcHL" data-hl="${esc(key)}" title="${esc(g.f[1] + ' · ' + t('Wortkarte'))}">${n}</button>` : `<span class="psAlt" title="${esc(g.f[1])}">${n}</span>`; });
        const outside = (books ? F[k].refs.filter(r => !books.has(r.replace(/ \d+:\d+$/, ''))) : []);
        const extra = outside.length ? `<div class="psOut muted">${esc(t('außerdem'))} ${outside.map(r => { const m = /^(.*) (\d+):(\d+)$/.exec(r); return m ? `<a href="#" data-ps-ref="${esc(r)}">${esc(bookName(m[1]) + ' ' + m[2] + (I18N.lang === 'de' ? ',' : ':') + m[3])}</a>` : ''; }).join(' · ')}</div>` : '';
        return `<div class="psRefs"><div class="psForms">${own}${others.length ? `<span class="muted">${esc(t('auch:'))}</span> ${others.join('<span class="psSep">·</span>')}` : ''}</div>${extra}</div>`;
      };
      // Wege auf der Karte: Routen, deren Titel den Namen der Person trägt („Abrams Reise nach Haran“)
      const routesHtml = i => { const R = window.BROUTES || [], forms = T.p[i][0].map(f => { const key = lemmaKey(f[2], f[0], f[3]), l = key && (window.OSHB_LEMMAS || {})[key]; return [f[1], l && /^[A-ZÄÖÜ]/.test(l[2] || '') ? cleanGloss(l[2]) : '']; }).flat(); // alle Namensformen (Abram und Abraham)
        const nm = [...new Set(forms.filter(x => x && /^\p{Lu}/u.test(x)))].map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (!nm.length || !window.__safranShowRoute) return ''; const re = new RegExp('(^|[^\\p{L}])(' + nm.join('|') + ')s?(?=[^\\p{L}]|$)', 'u');
        const rs = R.filter(r => re.test(r.de) || re.test(r.en)); if (!rs.length) return '';
        return `<div class="psFRow"><span class="psFKey muted">${esc(t('Wege auf der Karte'))}</span><div class="psFVal">${rs.slice(0, 12).map(r => `<button type="button" class="psRoute" data-route="${esc(r.id)}" title="${esc(r.ref)}">🧭 ${esc(I18N.lang === 'de' ? r.de : r.en)}</button>`).join(' ')}</div></div>`; };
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
      const kz = ([label, id]) => `${esc(label)}${id ? ` <a class="dahpnSrc" href="#" data-url="${esc(DURL(id))}" title="${esc(t('Artikel bei DAHPN'))}">↗</a>` : ''}`;
      const verses = n => esc(I18N.t(n === 1 ? '1 Vers' : '{} Verse', n));
      const person = ({ i, here }, k) => {
        const p = T.p[i], refs = R.get(i) || [], f = p[0].find(x => x[2] === num(lemma)) || p[0][0], ks = kennz(i, f[0]);
        const fk = lemmaKey(f[2], f[0], f[3]), fl = fk && (window.OSHB_LEMMAS || {})[fk], fde = I18N.lang === 'de' && fl ? cleanGloss(fl[2]) : '';
        const alt = deOk(fde, f[1]) ? fde : '', nm = { ...name(i), show: I18N.lang === 'de' && eigen(f) || alt || f[1], alt: alt || f[1] }, sex = p[1] === 'F' ? '♀' : p[1] === 'M' ? '♂' : '';
        if (k > 0) // weitere Namensträger: eine Zeile – Kennzeichnung (oder Name), rechts die Zahl der Verse
          return `<details class="psPerson psOther"><summary><span class="psTitle">${ks.length ? kz(ks[0]) : `${esc(nm.show)} <bdi lang="he" dir="rtl" class="muted">${esc(f[0])}</bdi>`}</span><span class="psN muted">${verses(refs.length)}</span></summary>`
            + `<div class="psBody">${ks.length > 1 ? `<div class="psAlso muted">${esc(t('auch:'))} ${ks.slice(1).map(kz).join(' · ')}</div>` : ''}${tree(i)}${routesHtml(i)}${refsHtml(i, num(lemma))}</div></details>`;
        // die gemeinte Person (an dieser Stelle, sonst die häufigste): Karte mit Akzent
        return `<details class="psPerson psMain" open><summary><span class="psTitle"><span class="psMe" title="${esc(f[0] + ' · ' + f[1])}">${sex ? `<span class="psSex">${sex}</span> ` : ''}${esc(nm.show)} <small>${esc(nm.alt !== nm.show ? nm.alt : f[1] !== nm.show ? f[1] : '')}</small></span>${ks.length ? `<span class="psKz">${kz(ks[0])}</span>` : ''}</span>`
          + `<span class="psN">${here ? `<b class="psHere">${esc(t('an dieser Stelle'))}</b> ` : ''}<span class="muted">${verses(refs.length)}</span></span></summary>`
          + `<div class="psBody">${ks.length > 1 ? `<div class="psAlso muted">${esc(t('auch:'))} ${ks.slice(1).map(kz).join(' · ')}</div>` : ''}${tree(i)}${routesHtml(i)}${refsHtml(i, num(lemma))}</div></details>`;
      };
      const sec = document.createElement('section'); sec.className = 'wcSec psSec';
      const ps = list.slice(0, 40).map(person);
      sec.innerHTML = `<h4>${esc(t(list.length === 1 ? 'Person' : 'Wer ist gemeint?'))}${list.length > 1 ? ` <small>${esc(I18N.t('{} Personen dieses Namens', list.length))}</small>` : ''}<span class="wcSrc">STEPBible TIPNR · <a class="dahpnSrc" href="#" data-url="https://www.dahpn.gwi.uni-muenchen.de/" title="${esc(t('Datenbank „Althebräische Personennamen“ (LMU München), CC BY-SA 4.0'))}">DAHPN</a></span></h4>`
        + ps[0] + (ps.length > 1 ? `<div class="psOthersH muted">${esc(t('Weitere Namensträger'))}</div>` + ps.slice(1).join('') : '');
      // Zeitleiste: Jahre, Erklärung und Fund oben in die Karte der Person (library-chronologie.js)
      if (window.__zeitPerson) sec.querySelectorAll('.psPerson').forEach((el, k) => window.__zeitPerson(list[k].i).then(h => { if (h) el.querySelector('.psBody')?.insertAdjacentHTML('afterbegin', h); }).catch(() => {}));
      sec.addEventListener('click', e => {
        const a = e.target.closest('[data-ps-ref]'); if (a) { e.preventDefault(); jumpTo(a.dataset.psRef); return; }
        const ro = e.target.closest('.psRoute'); if (ro) { window.__safranShowRoute?.(ro.dataset.route); return; }
        const mo = e.target.closest('.psMore'); if (mo) { mo.hidden = true; mo.nextElementSibling.hidden = false; return; }
        const fb = e.target.closest('.psFilter'); if (fb && filter) { const on = fb.getAttribute('aria-pressed') !== 'true';
          sec.querySelectorAll('.psFilter').forEach(x => x.setAttribute('aria-pressed', String(on && x === fb)));
          filter(on ? filterRefs(+fb.dataset.psI) : null, fb.dataset.psLabel); return; }
        const d = e.target.closest('.dahpnSrc'); if (d) { e.preventDefault(); e.stopPropagation(); window.api?.openExternal?.(d.dataset.url); }
      });
      return sec;
    });
  }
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
    const nm = [...new Set(p[0].flatMap(f => [f[1], glosse(f)]).filter(x => /^\p{Lu}/u.test(x)))].map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), re = nm.length && new RegExp('(^|[^\\p{L}])(' + nm.join('|') + ')s?(?=[^\\p{L}]|$)', 'u');
    const GEN = /\b(Sohn|Tochter|Frau|Mann|Vater|Mutter|Bruder|Schwester|Enkel|Nachfahre|Nachkomme|Vorfahre|Großvater|Ahn)/;
    return { sex: p[1], kennz: lang === 'de' ? labels(i).filter(([l]) => !/[Nn]ame (von|der|des) /.test(l)).sort((a, b) => GEN.test(a[0]) - GEN.test(b[0])).map(([l, id]) => [l, id ? DURL(id) : '']) : [], eltern: p[2].map(who), geschwister: p[3].map(who), partner, kinder: kinder.get(-1) || [],
      verse: alle.length, buecher: [...buch].map(([b, x]) => ({ b, ...x })), wege: re ? (window.BROUTES || []).filter(r => re.test(r.de) || re.test(r.en)).map(r => ({ id: r.id, name: lang === 'de' ? r.de : r.en, ref: r.ref })) : [] };
  }
  const refs = i => (window.TIPNR ? personRefs(window.TIPNR).get(i) : null) || [];
  return { load, personsFor, lemmaKey, labels, refs, facts, section, cleanGloss, deOk, eigen };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryPersons;
