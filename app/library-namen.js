// Alle Eigennamen des Tanach als Liste (Klick auf „👤 Eigenname“ in der Wortkarte): Personen nach TIPNR, Orte nach der Karte und SDBH,
// dazu Völker, Gottheiten und übrige Namen, nach Art geordnet. Ein Eintrag je Schreibung und Name; ein Klick öffnet die Wortkarte.
window.LibraryNamen = (() => {
  'use strict';
  // im Lexikon groß geschrieben, aber keine Namen: Ausrufe, Verweise und gewöhnliche Wörter
  const KEIN = new Set(['17', '434', '528', '595', '994', '1889', '1930', '1945', '349 c', '1665', '2742 b', '2775 a', '2793', '3026 a', '3726', '3726+', '4192', '4387', '4913', '5675', '6332', '6921', '7293', '8351']);
  // was TIPNR und Karte nicht unter dieser Nummer führen
  const PERSON = new Set(['1095', '1112', '1939', '2072', '2217', '3567', '4319', '4333', '4335', '4873', '5664', '5664+', '5831', '5839', '5991', '6549', '6549+', '7598', '7714', '7864', '8340']);
  const ORT = /^(Abel|Almon|Aram|Aschtarot|Baal-(Meon|Zefon)|Beer|Beerot|Bet|Dan-Jaan|En|Hamat|Hazar|Hazezon|Jiftach|Kir|Kirjat|Pas|Ramot|Tachtim|Timnat)\b/;
  // Arten der Liste; ein Name kann in mehreren stehen (Edom: Person, Land und Volk)
  const ARTEN = [['person', 'Personen'], ['stadt', 'Städte und Orte'], ['land', 'Länder und Gebiete'], ['berg', 'Berge und Landschaft'], ['wasser', 'Gewässer'], ['volk', 'Völker und Stämme'], ['gott', 'Gottesnamen'], ['goetze', 'Fremde Götter'], ['monat', 'Monate'], ['rest', 'Andere']];
  const KARTE = { region: 'land', island: 'land', 'people group': 'volk', mountain: 'berg', 'mountain range': 'berg', 'mountain pass': 'berg', hill: 'berg', valley: 'berg', cliff: 'berg', rock: 'berg', 'natural area': 'berg', field: 'berg', forest: 'berg', garden: 'berg', tree: 'berg',
    river: 'wasser', 'body of water': 'wasser', spring: 'wasser', well: 'wasser', pool: 'wasser', wadi: 'wasser', ford: 'wasser', canal: 'wasser' };
  const reihe = (art, ids) => ids.split(',').map(id => [id, art]);
  // von Hand: Ort, dessen Art Karte und SDBH nicht oder falsch angeben …
  const ORTSART = new Map([...reihe('stadt', '682 a,682 b,7542,1440,1520,1601,4051,4081,356,1260,4956,1191,1394,5872,6100,359 a,359 b,6367,8612,7417 a,1567,1483,2334,2679,2699,2800,5346,5697 b,7104,7996,5495,8115,8613,3157,1996,2776'), ...reihe('land', '4693,3061,364,669,836,1410,1835,5113,6678,1912,6152 a,6152 b,8165 b,7024 b,7614,6307'), ...reihe('berg', '6726,131,507,2011,2510,3297,6839,6859,7796,8234,7708,7740,1533,5682,549'), ...reihe('wasser', '6939,6230,7856,7975 b')]);
  // … und die übrigen Namen
  const SONST = new Map([...reihe('volk', '761,7421,2983,8664,1511,1723,1784,4077,4586,5304,5411,5412,5985,6200,7801,671 a,671 b,670,2967,7497 b,7205,8095,3878,3063,1835,5321,1410,836,3485,2074,3130,1144,669,4519'), ...reihe('gott', '3050,3068,7706,3071+'), ...reihe('goetze', '5522,807,1078,1187,1168 b,1170,1286,1408,1712,3594,3645,4432,4781,5015 a,5026,5268,5370,5524,6253,8542,8662,7417 a,152,6048,4507,6252'), ...reihe('monat', '388'), ...reihe('person', '649,791,3433,3433+,1403')]);
  const KEIN_ORT = new Set(['5522', '761', '7421', '2983', '8664', '2887', '143', '4507']);
  // Lexikonglossen, die als Name in der Liste unverständlich wären: [deutsch, englisch]
  const NAME = { 2735: ['Hor-Gidgad', 'Hor-haggidgad'], '2735+': ['Hor-Gidgad', 'Hor-haggidgad'], 3061: ['Jehud (Juda)', 'Yehud (Judah)'], 5522: ['Sikkut', 'Sikkuth'], 5554: ['Sela', 'Sela'], 6251: ['Aschterot-Karnajim', 'Ashteroth-karnaim'], '1044+': ['Bet-Eked', 'Beth-eked'], 2334: ['Hawwot-Jaïr', 'Havvoth-jair'], '5555+': ['Sela-Hammachlekot', 'Sela-hammahlekoth'], 7706: ['Schaddai', 'Shaddai'], 3297: ['Jearim', 'Jearim'], '3071+': ['Adonai-Nissi', 'Adonai-Nissi'], 4125: ['Moabiter', 'Moabite'], 3482: ['Israelitin', 'Israelite woman'], 1408: ['Gad (Glücksgott)', 'Gad (god of fortune)'], 2051: ['Wedan', 'Vedan'], 4693: ['Mazor (Ägypten)', 'Mazor (Egypt)'], 4507: ['Meni (Schicksalsgott)', 'Meni (god of destiny)'], 4176: ['More', 'Moreh'], '6152 a': ['Arabien', 'Arabia'], 4610: ['Maale-Akrabbim', 'Maaleh-akrabbim'], '953 b': ['Bor-Sira', 'Bor-sirah'] };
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
    const L = window.OSHB_LEMMAS, orte = new Map(), de = I18N.lang === 'de'; // Konsonanten → Zahl der Stellen je Art des Kartenortes
    for (const p of window.BMAP?.places || []) if (p[5] && p[4].length) for (const k of new Set(String(p[5]).split(/[,;/(]/).map(kons))) { if (!orte.has(k)) orte.set(k, {}); const o = orte.get(k), a = KARTE[p[1]] || 'stadt'; o[a] = (o[a] || 0) + p[4].length; }
    const ortsart = (id, he, cs) => ORTSART.get(id.replace('+', '')) || (cs.some(c => c === '003001015') ? 'wasser' : cs.some(c => c === '003001008') && !cs.includes('003001010') ? 'berg' : Object.entries(orte.get(he) || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || 'stadt');
    const formen = new Map(), traeger = new Map(); // Strong-Nummer → Namensformen; Zahl der Personen
    for (const p of T?.p || []) for (const n of new Set(p[0].map(f => f[2]))) { traeger.set(n, (traeger.get(n) || 0) + 1); formen.set(n, (formen.get(n) || []).concat(p[0].filter(f => f[2] === n))); }
    const m = new Map();
    for (const id in L) {
      const nr = parseInt(id, 10), fs = (formen.get(nr) || []).filter(f => kons(f[0]) === kons(L[id][0])), name = istName(id);
      if (!name && !(fs.length && /^[A-ZÄÖÜ]/.test(L[id][1] || '') && (window.OSHB_LEMMA_POS || {})[id]?.[0] !== 'N')) continue;
      const n = zahl(D?.lem?.[id]); if (!n) continue;
      const c = /^(\d+)\s*([a-z]?)/.exec(id), cs = [].concat(X?.[c[1].padStart(4, '0') + c[2]] || X?.[c[1].padStart(4, '0')] || []).map(x => Array.isArray(x) ? x[0] : x).map(String);
      const [he, nm0] = TH.lemmaName(id, false, de ? 'de' : 'en'), nm = NAME[id]?.[de ? 0 : 1] || nm0, wer = name && PERSON.has(id) || fs.length > 0 || formen.has(nr), ort = !KEIN_ORT.has(id) && (ORTSART.has(id.replace('+', '')) || orte.has(kons(he)) || cs.some(x => SDBH_ORT.test(x)) || ORT.test(L[id][2] || ''));
      const arten = new Set(); if (wer) arten.add('person'); if (ort) arten.add(ortsart(id, kons(he), cs)); if (SONST.has(id)) arten.add(SONST.get(id));
      if (cs.some(x => /^003001006/.test(x) || /^001001002003(001|006|008)/.test(x) && !wer && !ort)) arten.add('volk'); if (id === '780') arten.delete('volk'); if (cs.includes('003001013')) arten.add('monat'); if (!arten.size) arten.add('rest');
      const show = de && fs.map(P.eigen).find(Boolean) || nm, key = kons(he) + '|' + falte(show), alt = m.get(key);
      if (alt) { alt.n += n; alt.ids.push(id); alt.person ||= wer; alt.ort ||= ort; for (const a of arten) alt.arten.add(a); if (alt.arten.size > 1) alt.arten.delete('rest'); if (n > alt.top) { alt.top = n; alt.id = id; } continue; }
      m.set(key, { id, ids: [id], he, name: show, such: falte([show, nm, L[id][1]].join(' ')), kons: kons(he), n, top: n, person: wer, ort, arten, wie: traeger.get(nr) || 0 });
    }
    fuer = I18N.lang; return (fertig = [...m.values()]);
  }
  const ORTE = ['stadt', 'land', 'berg', 'wasser'], hat = (x, a) => x.arten.has(a);
  // box: leeres Element; lemma: Name, von dem aus geöffnet wurde; art: 'person' | 'ort' | ''. Unter „Alle“ stehen die Arten als aufklappbare Abschnitte
  async function zeigen(box, { D, lemma, art = '', esc, oeffnen }) {
    const t = (s, ...a) => I18N.t(s, ...a); box.innerHTML = `<p class="muted">${esc(t('Lädt …'))}</p>`;
    const alle = await liste(D); if (!box.isConnected) return; const st = { art, q: '', sort: 'de' }, nr = x => x.toLocaleString(I18N.loc), coll = new Intl.Collator(I18N.loc);
    const ich = alle.find(x => x.ids.includes(lemma)); if (st.art === 'ort') st.art = ich && ORTE.find(a => hat(ich, a)) || ''; if (ich && st.art && !hat(ich, st.art)) st.art = '';
    const anfang = x => st.sort === 'he' ? x.kons[0] || '' : st.sort === 'de' ? falte(x.name).replace(/[^\p{L}]/gu, '')[0]?.toUpperCase() || '' : '';
    const SORT = { de: (a, b) => coll.compare(a.name, b.name), he: (a, b) => a.kons < b.kons ? -1 : a.kons > b.kons ? 1 : 0, n: (a, b) => b.n - a.n };
    box.innerHTML = `<div class="nmKopf"><b>${esc(t('Eigennamen im Tanach'))}</b> <small class="muted nmZahl"></small></div><div class="apThTools"><input type="search" class="nmQ" placeholder="${esc(t('Namen filtern …'))}" aria-label="${esc(t('Namen filtern …'))}"> <select class="nmSort" aria-label="${esc(t('Sortierung'))}">${[['de', 'nach Name (A–Z)'], ['he', 'nach Alef-Bet'], ['n', 'nach Häufigkeit']].map(([k, l]) => `<option value="${k}">${esc(t(l))}</option>`).join('')}</select></div>
      <div class="apThSubs nmArt">${[['', 'Alle'], ...ARTEN].filter(([k]) => !k || alle.some(x => hat(x, k))).map(([k, l]) => `<button type="button" class="apThSub" data-art="${k}">${esc(t(l))} <small>${nr(k ? alle.filter(x => hat(x, k)).length : alle.length)}</small></button>`).join('')}</div><div class="nmListe"></div>`;
    const bau = () => {
      const q = falte(st.q).trim(), qh = kons(q), l = alle.filter(x => (!st.art || hat(x, st.art)) && (!q || (qh ? x.kons.includes(qh) : x.such.includes(q)))).sort((a, b) => SORT[st.sort](a, b) || b.n - a.n);
      for (const b of box.querySelectorAll('[data-art]')) b.setAttribute('aria-pressed', String(b.dataset.art === st.art));
      box.querySelector('.nmZahl').textContent = t('{} Namen', nr(l.length));
      const chip = x => `<button type="button" class="apChip apThWord" data-id="${esc(x.id)}"${x === ich ? ' aria-pressed="true"' : ''} title="${esc([t('{} Belege im Tanach', nr(x.n)), x.person && x.wie > 1 && t('{} Personen dieses Namens', x.wie)].filter(Boolean).join(' · '))}"><bdi lang="he" dir="rtl">${esc(x.he)}</bdi> ${esc(x.name)} <small class="muted">${nr(x.n)}</small></button>`;
      const gruppen = xs => { const g = new Map(); for (const x of xs) { const a = anfang(x); if (!g.has(a)) g.set(a, []); g.get(a).push(x); } return [...g].map(([a, ys]) => `${a ? `<h4 class="nmB">${esc(a)}</h4>` : ''}<div class="apThWords">${ys.map(chip).join('')}</div>`).join(''); };
      const ab = st.art ? [] : ARTEN.map(([k, lb]) => [k, lb, l.filter(x => hat(x, k))]).filter(a => a[2].length), ichArt = ich && ab.find(a => a[2].includes(ich))?.[0];
      box.querySelector('.nmListe').innerHTML = !l.length ? `<p class="muted">${esc(t('Keine Treffer.'))}</p>` : st.art ? gruppen(l)
        : ab.map(([k, lb, xs]) => `<details class="nmAb"${q || k === ichArt ? ' open' : ''}><summary>${esc(t(lb))} <small class="muted">${nr(xs.length)}</small></summary>${gruppen(xs)}</details>`).join('');
    };
    bau(); requestAnimationFrame(() => box.querySelector('.apThWord[aria-pressed="true"]')?.scrollIntoView({ block: 'center' }));
    box.addEventListener('input', e => { if (e.target.matches('.nmQ')) { st.q = e.target.value; bau(); } });
    box.addEventListener('change', e => { if (e.target.matches('.nmSort')) { st.sort = e.target.value; bau(); } });
    box.addEventListener('click', e => { const a = e.target.closest('[data-art]'), w = e.target.closest('[data-id]'); if (a) { st.art = a.dataset.art; bau(); } else if (w) oeffnen(w.dataset.id); });
  }
  return { istName, liste, zeigen };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryNamen;
