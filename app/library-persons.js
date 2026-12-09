// Personen in der Wortkarte (STEPBible TIPNR, CC BY 4.0): welche Person ein Name meint, ihre Verwandten und ihre Stellen im Tanach.
// Daten: tipnr-data.js (tools/tipnr/build.cjs) – nur Fakten (Namensformen, Geschlecht, Eltern, Geschwister, Partner, Nachkommen, Stellen),
// Stellen in hebräischer Zählung. Gibt es mehrere Personen gleichen Namens, steht die der angeklickten Stelle oben.
window.LibraryPersons = (() => {
  'use strict';
  let loading = null;
  // TIPNR und dazu die deutschen Kennzeichnungen der Namensträger aus DAHPN (persons-dahpn.js, tools/tipnr/merge-dahpn.cjs)
  const load = () => window.TIPNR && window.PERSONS_DAHPN ? Promise.resolve(window.TIPNR) : (loading ||= Promise.all([
    window.TIPNR ? 1 : window.loadScript('tipnr-data.js', () => window.TIPNR),
    window.PERSONS_DAHPN ? 1 : window.loadScript('persons-dahpn.js', () => window.PERSONS_DAHPN).catch(() => null),
  ]).then(() => window.TIPNR || null, () => null));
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
    const all = (window.PERSONS_DAHPN || {})[i] || [], k = he ? cons(he) : '', pick = all.filter(x => x[3] === k);
    const seen = new Set(); return (pick.length ? pick : all).filter(x => !seen.has(x[0]) && seen.add(x[0]));
  }
  const FLAG = { a: 'Vorfahr', d: 'Stammvater', f: 'Gründer', '?': 'unsicher' };
  function section(lemma, place, { esc, jumpTo, books, filter }) {
    return load().then(T => {
      if (!T) return null;
      const list = personsFor(T, lemma, place); if (!list.length) return null;
      const R = personRefs(T), t = s => I18N.t(s);
      const name = i => { const f = T.p[i][0][0]; return { he: f[0], en: f[1], key: lemmaKey(f[2], f[0], f[3]) }; };
      const rel = x => { const i = Array.isArray(x) ? x[0] : x, flag = Array.isArray(x) ? x[1] : '', n = name(i);
        return `<button type="button" class="psRel${n.key ? ' wcHL' : ''}"${n.key ? ` data-hl="${esc(n.key)}"` : ''} title="${esc(n.en)}"><bdi lang="he" dir="rtl">${esc(n.he)}</bdi> <small>${esc(n.en)}</small>${flag ? ` <small class="muted">(${esc(t(FLAG[flag] || flag))})</small>` : ''}</button>`; };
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
        const k = Math.max(0, F.findIndex(g => g.f[2] === sel)), dl = labels(i)[0]?.[0], who = F[k].f[1] + (dl ? ' (' + dl + ')' : '');
        const chip = (g, j) => { const n = `<bdi lang="he" dir="rtl">${esc(g.f[0])}</bdi> ${esc(g.f[1])} <small>${g.refs.length}</small>`;
          if (j === k) return `<button type="button" class="psForm psFilter psOn" data-ps-i="${i}" data-ps-label="${esc(who)}" aria-pressed="false" title="${esc(t('Zeigt in der Verteilung nur die Stellen dieser Person'))}">${n}</button>`;
          const key = lemmaKey(g.f[2], g.f[0], g.f[3]);
          return key ? `<button type="button" class="psForm wcHL" data-hl="${esc(key)}" title="${esc(t('Wortkarte'))}">${n}</button>` : `<span class="psForm">${n}</span>`; };
        const outside = (books ? F[k].refs.filter(r => !books.has(r.replace(/ \d+:\d+$/, ''))) : []);
        const extra = outside.length ? `<div class="psOut muted">${esc(t('außerdem'))} ${outside.map(r => { const m = /^(.*) (\d+):(\d+)$/.exec(r); return m ? `<a href="#" data-ps-ref="${esc(r)}">${esc(bookName(m[1]) + ' ' + m[2] + (I18N.lang === 'de' ? ',' : ':') + m[3])}</a>` : ''; }).join(' · ')}</div>` : '';
        return `<div class="psRefs"><div class="psForms">${F.map(chip).join('')}</div>${extra}</div>`;
      };
      const filterRefs = i => { const F = formsOf(i); return new Set(F.flatMap(g => g.refs)); };
      // Stammbaum, zeilenweise: Eltern (jeweils mit deren Eltern), Geschwister, die Person, dann je Partner die gemeinsamen Kinder
      // (wie in den Daten der Kinder angegeben), zuletzt Kinder ohne genannten anderen Elternteil; jeder Name öffnet seine Wortkarte
      const idx = x => Array.isArray(x) ? x[0] : x;
      const tree = i => {
        const p = T.p[i];
        if (!p[2].length && !p[3].length && !p[4].length && !p[5].length) return '';
        const row = (label, html, cls = '') => `<div class="psFRow${cls}"><span class="psFKey muted">${esc(t(label))}</span><div class="psFVal">${html}</div></div>`;
        const nameOf = j => name(j).en;
        // Eltern, darunter klein deren Eltern
        const pars = p[2].map(x => { const gp = T.p[idx(x)][2];
          return `<div class="psFPair">${rel(x)}${gp.length ? `<span class="psFUp" title="${esc(I18N.t('Eltern von {}', nameOf(idx(x))))}"><span class="muted">←</span> ${gp.map(rel).join('')}</span>` : ''}</div>`; }).join('');
        const f = p[0].find(x => x[2] === num(lemma)) || p[0][0]; // die Namensform des angeklickten Wortes (Jakob, nicht Israel)
        const me = `<span class="psMe"><bdi lang="he" dir="rtl">${esc(f[0])}</bdi> <small>${esc(f[1])}</small></span>`;
        // Kinder nach dem anderen Elternteil gruppieren; Reihenfolge der Gruppen nach dem ersten Kind
        const groups = new Map(), partners = p[4].map(idx);
        for (const c of p[5]) {
          const other = T.p[idx(c)][2].map(idx).find(j => j !== i);
          const k = other == null ? -1 : other; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c);
        }
        const kids = xs => xs.length ? `<span class="psFKids"><span class="muted">→</span> ${xs.map(rel).join('')}</span>` : '';
        const order = [...groups.keys()].filter(k => k !== -1);
        for (const j of partners) if (!groups.has(j)) order.push(j); // Partner ohne gemeinsame Kinder ans Ende
        const couples = order.map(j => `<div class="psFPair psFCpl">${rel(p[4].find(x => idx(x) === j) ?? j)}${kids(groups.get(j) || [])}</div>`).join('');
        const rest = groups.get(-1) || [];
        return `<div class="psFam">`
          + (p[2].length ? row('Eltern', pars, ' psFDown') : '')
          + (p[3].length ? row('Geschwister', p[3].map(rel).join('')) : '')
          + `<div class="psFRow psFMe"><span class="psFKey"></span><div class="psFVal">${me}</div></div>`
          + (couples ? row(p[1] === 'F' ? 'Partner und Kinder' : 'Frauen und Kinder', couples, ' psFDown') : '')
          + (rest.length ? row(couples ? 'weitere Kinder' : 'Kinder', `<div class="psFPair">${rest.map(rel).join('')}</div>`, ' psFDown') : '')
          + '</div>';
      };
      const person = ({ i, here }, k) => {
        const p = T.p[i], refs = R.get(i) || [], sex = p[1] === 'F' ? '♀' : p[1] === 'M' ? '♂' : '';
        const forms = p[0].map(f => `<bdi lang="he" dir="rtl">${esc(f[0])}</bdi> <small>${esc(f[1])}</small>`).join(' · ');
        const open = here || (k === 0 && list.length === 1);
        const dahpn = labels(i); // [[Kennzeichnung, Artikel-ID, Nummer, Name], …]
        const who = dahpn.length ? `<div class="psWho">${dahpn.map(([label, id]) => `${esc(label)}${id ? ` <a class="dahpnSrc" href="#" data-url="${esc(DURL(id))}" title="${esc(t('Artikel bei DAHPN'))}">↗</a>` : ''}`).join(' · ')}</div>` : '';
        return `<details class="psPerson"${open ? ' open' : ''}><summary>${sex ? `<span class="psSex">${sex}</span> ` : ''}${forms}${here ? ` <b class="psHere">${esc(t('an dieser Stelle'))}</b>` : ''} <small class="muted">${esc(I18N.t(refs.length === 1 ? '1 Stelle' : '{} Stellen', refs.length))}</small>${who}</summary>`
          + tree(i)
          + refsHtml(i, num(lemma)) + '</details>';
      };
      const sec = document.createElement('section'); sec.className = 'wcSec psSec';
      sec.innerHTML = `<h4>${esc(t(list.length === 1 ? 'Person' : 'Personen dieses Namens'))}${list.length > 1 ? ` <small>(${list.length})</small>` : ''} <small>STEPBible TIPNR · <a class="dahpnSrc" href="#" data-url="https://www.dahpn.gwi.uni-muenchen.de/" title="${esc(t('Datenbank „Althebräische Personennamen“ (LMU München), CC BY-SA 4.0'))}">DAHPN</a></small></h4>` + list.slice(0, 40).map(person).join('');
      sec.addEventListener('click', e => {
        const a = e.target.closest('[data-ps-ref]'); if (a) { e.preventDefault(); jumpTo(a.dataset.psRef); return; }
        const fb = e.target.closest('.psFilter'); if (fb && filter) { const on = fb.getAttribute('aria-pressed') !== 'true';
          sec.querySelectorAll('.psFilter').forEach(x => x.setAttribute('aria-pressed', String(on && x === fb)));
          filter(on ? filterRefs(+fb.dataset.psI) : null, fb.dataset.psLabel); return; }
        const d = e.target.closest('.dahpnSrc'); if (d) { e.preventDefault(); e.stopPropagation(); window.api?.openExternal?.(d.dataset.url); }
      });
      return sec;
    });
  }
  const refs = i => (window.TIPNR ? personRefs(window.TIPNR).get(i) : null) || [];
  return { load, personsFor, lemmaKey, labels, refs, section };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryPersons;
