// Alle Eigennamen des Tanach als Liste (Klick auf „👤 Eigenname“ in der Wortkarte): Personen nach TIPNR, Orte nach der Karte und SDBH,
// dazu Völker, Gottheiten und übrige Namen. Ein Eintrag je Schreibung und Name; ein Klick öffnet die Wortkarte.
window.LibraryNamen = (() => {
  'use strict';
  // im Lexikon groß geschrieben, aber keine Namen: Ausrufe, Verweise und gewöhnliche Wörter
  const KEIN = new Set(['17', '434', '528', '595', '994', '1889', '1930', '1945', '349 c', '1665', '2742 b', '2775 a', '2793', '3026 a', '3726', '3726+', '4192', '4387', '4913', '5675', '6332', '6921', '7293', '8351']);
  // was TIPNR und Karte nicht unter dieser Nummer führen
  const PERSON = new Set(['1095', '1112', '1939', '2072', '2217', '3567', '4319', '4333', '4335', '4873', '5664', '5664+', '5831', '5839', '5991', '6549', '6549+', '7598', '7714', '7864', '8340']);
  const ORT = /^(Abel|Almon|Aram|Aschtarot|Baal-(Meon|Zefon)|Beer|Beerot|Bet|Dan-Jaan|En|Hamat|Hazar|Hazezon|Jiftach|Kir|Kirjat|Pas|Ramot|Tachtim|Timnat)\b/;
  const SDBH_ORT = /^003001(003|008|010|011|015)/;
  const falte = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]).toLowerCase();
  const kons = s => falte(s).replace(/[^\u05d0-\u05ea]/g, '');
  const istName = id => { const p = (window.OSHB_LEMMA_POS || {})[id], l = (window.OSHB_LEMMAS || {})[id]; return !!l && !KEIN.has(id) && (p ? p[0] === 'Np' : /^[A-Z]/.test(l[1] || '')); };
  // Zahl der Belege ohne die ganze Formentabelle (Aufbau: forms.js, model)
  const zahl = raw => { let n = 0; for (const g of String(raw || '').split(';')) for (const f of g.slice(g.indexOf('=') + 1).split(',')) n += (f.length - f.indexOf(':') - 1) / 3; return Math.round(n); };
  let fertig = null, fuer = '';
  async function liste(D) {
    if (fertig && fuer === I18N.lang) return fertig;
    const TH = window.LibraryThings, P = window.LibraryPersons, [T, X] = await Promise.all([P.load(), TH.loadLexicon(), window.loadScript('oshb-lemmas.js', () => window.OSHB_LEMMAS), window.loadScript('oshb-lemma-pos.js', () => window.OSHB_LEMMA_POS).catch(() => null), window.loadScript('map/places.js', () => window.BMAP).catch(() => null)]);
    const L = window.OSHB_LEMMAS, orte = new Set((window.BMAP?.places || []).filter(p => p[5] && p[4].length).flatMap(p => String(p[5]).split(/[,;/(]/).map(kons))), de = I18N.lang === 'de';
    const formen = new Map(), traeger = new Map(); // Strong-Nummer → Namensformen; Zahl der Personen
    for (const p of T?.p || []) for (const n of new Set(p[0].map(f => f[2]))) { traeger.set(n, (traeger.get(n) || 0) + 1); formen.set(n, (formen.get(n) || []).concat(p[0].filter(f => f[2] === n))); }
    const m = new Map();
    for (const id in L) {
      const nr = parseInt(id, 10), fs = (formen.get(nr) || []).filter(f => kons(f[0]) === kons(L[id][0])), name = istName(id);
      if (!name && !(fs.length && /^[A-ZÄÖÜ]/.test(L[id][1] || '') && (window.OSHB_LEMMA_POS || {})[id]?.[0] !== 'N')) continue;
      const n = zahl(D?.lem?.[id]); if (!n) continue;
      const c = /^(\d+)\s*([a-z]?)/.exec(id), cs = [].concat(X?.[c[1].padStart(4, '0') + c[2]] || X?.[c[1].padStart(4, '0')] || []).map(x => Array.isArray(x) ? x[0] : x).map(String);
      const [he, nm] = TH.lemmaName(id, false, de ? 'de' : 'en'), wer = name && PERSON.has(id) || fs.length > 0 || formen.has(nr), ort = orte.has(kons(he)) || cs.some(x => SDBH_ORT.test(x)) || ORT.test(L[id][2] || '');
      const show = de && fs.map(P.eigen).find(Boolean) || nm, key = kons(he) + '|' + falte(show), alt = m.get(key);
      if (alt) { alt.n += n; alt.ids.push(id); alt.person ||= wer; alt.ort ||= ort; if (n > alt.top) { alt.top = n; alt.id = id; } continue; }
      m.set(key, { id, ids: [id], he, name: show, such: falte([show, nm, L[id][1]].join(' ')), kons: kons(he), n, top: n, person: wer, ort, wie: traeger.get(nr) || 0 });
    }
    fuer = I18N.lang; return (fertig = [...m.values()]);
  }
  const ART = { person: x => x.person, ort: x => x.ort, rest: x => !x.person && !x.ort };
  // box: leeres Element; lemma: Name, von dem aus geöffnet wurde; art: 'person' | 'ort' | ''
  async function zeigen(box, { D, lemma, art = '', esc, oeffnen }) {
    const t = (s, ...a) => I18N.t(s, ...a); box.innerHTML = `<p class="muted">${esc(t('Lädt …'))}</p>`;
    const alle = await liste(D); if (!box.isConnected) return; const st = { art, q: '', sort: 'de' }, nr = x => x.toLocaleString(I18N.loc), coll = new Intl.Collator(I18N.loc);
    const ich = alle.find(x => x.ids.includes(lemma)); if (ich && st.art && !ART[st.art](ich)) st.art = '';
    const anfang = x => st.sort === 'he' ? x.kons[0] || '' : st.sort === 'de' ? falte(x.name).replace(/[^\p{L}]/gu, '')[0]?.toUpperCase() || '' : '';
    const SORT = { de: (a, b) => coll.compare(a.name, b.name), he: (a, b) => a.kons < b.kons ? -1 : a.kons > b.kons ? 1 : 0, n: (a, b) => b.n - a.n };
    box.innerHTML = `<div class="nmKopf"><b>${esc(t('Eigennamen im Tanach'))}</b> <small class="muted nmZahl"></small></div><div class="apThTools"><input type="search" class="nmQ" placeholder="${esc(t('Namen filtern …'))}" aria-label="${esc(t('Namen filtern …'))}"> <select class="nmSort" aria-label="${esc(t('Sortierung'))}">${[['de', 'nach Name (A–Z)'], ['he', 'nach Alef-Bet'], ['n', 'nach Häufigkeit']].map(([k, l]) => `<option value="${k}">${esc(t(l))}</option>`).join('')}</select></div>
      <div class="apThSubs nmArt">${[['', 'Alle'], ['person', '👤 Personen'], ['ort', '📍 Orte'], ['rest', 'Völker und andere']].map(([k, l]) => `<button type="button" class="apThSub" data-art="${k}">${esc(t(l))} <small>${nr(k ? alle.filter(ART[k]).length : alle.length)}</small></button>`).join('')}</div><div class="nmListe"></div>`;
    const bau = () => {
      const q = falte(st.q).trim(), qh = kons(q), l = alle.filter(x => (!st.art || ART[st.art](x)) && (!q || (qh ? x.kons.includes(qh) : x.such.includes(q)))).sort((a, b) => SORT[st.sort](a, b) || b.n - a.n), g = new Map();
      for (const x of l) { const a = anfang(x); if (!g.has(a)) g.set(a, []); g.get(a).push(x); }
      for (const b of box.querySelectorAll('[data-art]')) b.setAttribute('aria-pressed', String(b.dataset.art === st.art));
      box.querySelector('.nmZahl').textContent = t('{} Namen', nr(l.length));
      const chip = x => `<button type="button" class="apChip apThWord" data-id="${esc(x.id)}"${x === ich ? ' aria-pressed="true"' : ''} title="${esc([t('{} Belege im Tanach', nr(x.n)), x.person && x.wie > 1 && t('{} Personen dieses Namens', x.wie)].filter(Boolean).join(' · '))}"><bdi lang="he" dir="rtl">${esc(x.he)}</bdi> ${esc(x.name)} <small class="muted">${nr(x.n)}</small></button>`;
      box.querySelector('.nmListe').innerHTML = l.length ? [...g].map(([a, xs]) => `${a ? `<h4 class="nmB">${esc(a)}</h4>` : ''}<div class="apThWords">${xs.map(chip).join('')}</div>`).join('') : `<p class="muted">${esc(t('Keine Treffer.'))}</p>`;
    };
    bau(); requestAnimationFrame(() => box.querySelector('.apThWord[aria-pressed="true"]')?.scrollIntoView({ block: 'center' }));
    box.addEventListener('input', e => { if (e.target.matches('.nmQ')) { st.q = e.target.value; bau(); } });
    box.addEventListener('change', e => { if (e.target.matches('.nmSort')) { st.sort = e.target.value; bau(); } });
    box.addEventListener('click', e => { const a = e.target.closest('[data-art]'), w = e.target.closest('[data-id]'); if (a) { st.art = a.dataset.art; bau(); } else if (w) oeffnen(w.dataset.id); });
  }
  return { istName, liste, zeigen };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryNamen;
