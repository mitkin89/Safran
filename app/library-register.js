// Gemeinsames Register (register-data.js, tools/register/build.py): Personen, Orte und Dinge mit fester Kennung („p:akiba“),
// daran Encyclopaedia Judaica, Jüdisches Lexikon, Hamburger, Bacher, Krauss, Löw, Wortkarte, Karte und Sachkategorie.
// Dazu Sefarias Themen (register-themen.js, tools/register/themen.cjs): am Eintrag, an der Grundform und von der Themenseite zurück.
// Im Wörterbuch steht unter jedem Artikel, wo dieselbe Person, derselbe Ort oder dieselbe Sache sonst noch vorkommt.
window.LibraryRegister = (() => {
  'use strict';
  const EJ = '0a08d56b8c91', HB = { 1: '400f4b85d271', 2: '81da38b78f57', 3: 'f8c81259efeb' }, JL = '4c0e72b934f4', KR = 'a165571fb5cb', LO = '1642ad43f5b7';
  const KIND = { p: 'Person', o: 'Ort', d: 'Sache', t: 'Thema' };
  let host = null, loading = null, ix = null, want = null;
  const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const cons = s => String(s || '').normalize('NFD').replace(/־/g, ' ').replace(/[^א-ת ]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]).replace(/\s+/g, ' ').trim();
  // Gelehrtenname zum Vergleichen: ohne Titel, בר = בן, Schluss-ה = -א (רבי עקיבה = עקיבא)
  const nameKey = s => cons(String(s || '').replace(/(^|\s)[וד]?ר['׳](?=\s|$)/g, '$1רבי')).split(' ').filter(w => w && !/^(רבי|רב|רבנ|ר)$/.test(w)).map(w => /^(בר|ברבי|בריה)$/.test(w) ? 'בנ' : w.length > 2 ? w.replace(/ה$/, 'א') : w).join(' ');
  const titel = h => { const c = cons(h); return c === 'רב' || c === 'רבי' ? c : /^(רבי|רבנ|ר) /.test(c) || /^ר['׳] /.test(h) ? 'y' : /^רב /.test(c) ? 'b' : ''; };
  // Voller Name um ein Wort des Textes: Titel und „ben“ davor und danach mitnehmen (רבי יהודה בן בתירא, egal auf welches Wort man klickt)
  function nameAt(words, i) {
    const w = words.map(x => cons(String(x || '').replace(/['׳]/g, '')) || ''), T = /^[ודלבשכ]?(רבי|רבנ|ברבי|ר)$|^(רב|מר|אבא)$/, B = /^(בנ|בר|ברבי|בריה)$/;
    if (w[i] === 'לקיש' && /ריש$/.test(w[i - 1] || '') || /^[ודל]?ריש$/.test(w[i]) && w[i + 1] === 'לקיש') return 'ריש לקיש';
    let a = i; while (a > 0 && (T.test(w[a - 1]) || B.test(w[a - 1]) || B.test(w[a]) || (T.test(w[a]) && B.test(w[a - 1])))) a--;
    let b = i; if (T.test(w[b]) && w[b + 1]) b++;
    for (let n = 0; n < 2 && B.test(w[b + 1]) && w[b + 2]; n++) { b += 2; while (T.test(w[b]) && w[b + 1]) b++; }
    return w.slice(a, b + 1).map((x, j) => j ? x : x.replace(/^[ודלבשכ](?=רבי$|רבנ$|ר$)/, '')).join(' ');
  }
  // Nachschlagetabellen: Artikel (Wörterbuch:Nummer), Bacher-Kapitel, Sefaria-Gelehrter, Kartenort, Wortkarte, Kennung → Eintrag
  function index(R, TH = []) {
    const x = { id: new Map(), art: new Map(), b: new Map(), r: new Map(), p: new Map(), l: new Map(), he: new Map(), first: new Map(), name: new Map(), meist: new Map(), th: new Map(), ofTh: new Map() };
    for (const n of R) {
      const o = n[3]; x.id.set(n[0], n);
      for (const k of o.e || []) x.art.set(EJ + ':' + k, n);
      for (const [k] of o.j || []) x.art.set(JL + ':' + k, n);
      for (const [v, k] of o.h || []) x.art.set(HB[v] + ':' + k, n);
      for (const [k] of o.k || []) x.art.set(KR + ':' + k, n);
      for (const [k] of o.w || []) x.art.set(LO + ':' + k, n);
      for (const h of o.s || []) { const k = nameKey(h); if (!k) continue; if (!x.name.has(k)) x.name.set(k, []); if (!x.name.get(k).includes(n)) x.name.get(k).push(n); }
      for (const h of o.g || []) x.meist.set(titel(h) + nameKey(h), n);
      if (o.b != null) x.b.set(o.b, n);
      if (o.r != null) x.r.set(o.r, n);
      if (o.p != null && !x.p.has(o.p)) x.p.set(o.p, n);
      for (const h of n[2]) { // hebräisches Wort bzw. Name; bei Personen zusätzlich der erste Name ohne Titel (רבי יהודה בן … → יהודה)
        const c = cons(h), put = (m, k) => { if (!k) return; if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(n)) m.get(k).push(n); };
        put(x.he, c); 
        // nur wenn das Hebräische so viele Vatersnamen hat wie der deutsche Name (sonst stünde „Eleasar ben Isaak“ auch unter bloßem „Rabbi Eleasar“)
        if (o.z && (c.match(/(^| )(בנ|בר|ברבי|בריה)(?= )/g) || []).length === (n[1].replace(/\([^)]*\)/g, '').match(/(^|[ -])(ben|bar|b\.|Be-R|Be-Rabbi|Sohn|ibn)(?=[ .-]|$)/g) || []).length) put(x.name, nameKey(h)); if (n[0][0] === 'p' && o.e && h === n[2][0]) put(x.first, c.split(' ').filter(w => !/^(רבי|רב|רבנ|ר|מר|אבא)$/.test(w))[0] || c.split(' ')[0]);
      }
      for (const l of [o.l, ...(o.m || [])]) if (l != null) { if (!x.l.has(l)) x.l.set(l, []); x.l.get(l).push(n); }
      for (const h of o.c || []) { const c = cons(h); if (!x.he.has(c)) x.he.set(c, []); if (!x.he.get(c).includes(n)) x.he.get(c).push(n); }
    }
    // Themen: am Registereintrag; ohne Eintrag als eigener Eintrag „t:…“ an der Grundform
    for (const T of TH) {
      const [slug, de, , he, reg, lems] = T; if (!reg && !lems.length) { x.th.set(slug, T); continue; } // nur verwandte Einträge: Verweis allein auf der Themenseite
      const n = x.id.get(reg) || ['t:' + slug, de, he ? [he] : [], { l: lems[0] }];
      x.th.set(slug, T); if (!x.ofTh.has(n[0])) x.ofTh.set(n[0], []); x.ofTh.get(n[0]).push(T);
      if (n[0][0] === 't') { x.id.set(n[0], n); const c = cons(he); if (c) { if (!x.he.has(c)) x.he.set(c, []); x.he.get(c).push(n); } }
      for (const l of lems) { if (!x.l.has(l)) x.l.set(l, []); if (!x.l.get(l).includes(n)) x.l.get(l).push(n); }
    }
    return x;
  }
  let avail = null; // eingerichtete Themen: Kennung → Zahl der Quellen
  async function loadTopics() {
    if (avail?.size || !window.topics?.list) return;
    try { avail = new Map((await window.topics.list()).map(t => [t.s, t.n || 0])); } catch { avail = null; }
  }
  const topicName = T => I18N.lang === 'de' ? T[1] : I18N.lang === 'he' ? T[3] || T[2] : T[2], topicsOf = n => avail ? (ix?.ofTh.get(n[0]) || []).filter(T => avail.has(T[0])) : [];
  const load = async () => {
    if (!ix) await (loading ||= Promise.all([window.loadScript('register-data.js', () => window.REGISTER), window.loadScript('register-themen.js', () => window.REGISTER_THEMEN).catch(() => null), window.loadScript('chronologie-verweise.js', () => window.CHRONOLOGIE_VERWEISE).catch(() => null)]).then(() => { ix = index(window.REGISTER, window.REGISTER_THEMEN || []); for (const [l, ns] of Object.entries(window.CHRONOLOGIE_VERWEISE?.lm || {})) if (!ix.l.has(l)) ix.l.set(l, ns.map(n => ix.id.get(n)).filter(Boolean)); }, e => { loading = null; throw e; }));
    await loadTopics(); return ix;
  };
  // Verweise eines Eintrags als Liste { label, title, run }; skip = der gerade gezeigte Artikel („Wörterbuch:Nummer“)
  function links(n, { skip = '', have = null, bacher = null, card = true, map = true, lemma = null } = {}) {
    const o = n[3], t = I18N.t, out = [], art = (id, k, head, label, title) => { if (id + ':' + k !== skip && (!have || have.has(id))) out.push({ art: true, key: id + ':' + k, label, title: title || head, run: () => openArticle(id, k, head, have && have.get(id)) }); };
    if (o.e) art(EJ, o.e[0], n[1], 'Encyclopaedia Judaica');
    for (const [k, h] of o.j || []) art(JL, k, h, 'Jüdisches Lexikon');
    // mehrere Hamburger-Artikel: Band dazu, im selben Band auch das Stichwort („Hamburger II: Parabel“)
    for (const [v, k, h] of o.h || []) art(HB[v], k, h, 'Hamburger' + (o.h.length > 1 ? ' ' + ['', 'I', 'II', 'Suppl.'][v] + (o.h.filter(x => x[0] === v).length > 1 ? ': ' + h : '') : ''));
    for (const [k, h] of (o.w || []).slice(0, 3)) art(LO, k, h, 'Löw', h);
    for (const [k, h] of (o.k || []).slice(0, 3)) art(KR, k, h, 'Krauss' + (o.k.length > 1 ? ': ' + h : ''), h);
    const B = o.b != null && bacher && bacher.p[o.b]; if (B) for (const [ref, lab] of B[2].slice(0, 2)) out.push({ art: true, label: B[2].length > 1 ? 'Bacher: ' + lab.replace(/^Ag\. d\. /, '') : 'Bacher', title: lab, run: () => host.jumpTo(ref) });
    let ths = skip === 'thema' ? [] : topicsOf(n);
    if (lemma != null && ths.some(T => T[5].includes(lemma))) ths = ths.filter(T => T[5].includes(lemma)); // am Wort nur das Thema dieses Wortes (Licht: אור, nicht נגה)
    const lab = T => topicName(T) + (I18N.lang !== 'he' && T[3] && ths.some(U => U !== T && topicName(U) === topicName(T)) ? ' ' + T[3] : '');
    for (const T of ths.slice(0, 3)) out.push({ art: true, topic: T[0], label: (ths.length > 1 ? t('Thema') + ': ' + lab(T) : t('Thema')) + (avail.get(T[0]) ? ` (${avail.get(T[0])})` : ''), title: topicName(T) + (avail.get(T[0]) ? ' · ' + t('{} Quellen', avail.get(T[0])) : ''), run: () => host.openTopic(T[0]) });
    const zl = window.__zeitleiste ? window.CHRONOLOGIE_VERWEISE?.rg[n[0]] || [] : []; // derselbe Name in der Zeitleiste (tools/zeitleiste/verweise.cjs)
    for (const z of zl) { const name = z[I18N.lang === 'de' ? 1 : I18N.lang === 'he' ? 3 : 2]; out.push({ art: true, zeit: true, label: '⏳ ' + (zl.length > 1 ? name : t('Zeitleiste')), title: t('Zeitleiste') + ': ' + name, run: () => window.__zeitleiste(z[0]) }); }
    if (card && o.l != null) out.push({ label: ({ p: o.r != null || o.b != null ? '🎓 ' : '👤 ', o: '📍 ', d: '📦 ' }[n[0][0]] || '') + t('Wortkarte'), title: t('Wortkarte öffnen'), run: () => host.openForms(o.l, { lemma: o.l }, 'card') });
    const pl = placeOf(n); if (map && pl != null) out.push({ label: t('Karte'), title: t('Auf der Karte zeigen'), run: () => host.showPlace(pl) });
    if (o.t) out.push({ label: t('Sachkategorie'), title: t('Alle Dinge dieser Kategorie'), run: () => host.openThings(o.t[0]) });
    return out.filter((l, i) => out.findIndex(m => m.label === l.label) === i); // gleich betitelte Artikel stehen im Wörterbuch ohnehin untereinander
  }
  // Kartenort eines Eintrags: fest zugeordnet (Bibel) oder, bei Orten der rabbinischen Literatur (ALMA), der einzige Ort dieses hebräischen Namens
  function placeOf(n) {
    if (n[3].p != null) return n[3].p; if (n[0][0] !== 'o') return null;
    const P = window.BMAP?.places; if (!P) return null;
    if (!placeOf.ix || placeOf.n !== P.length) { placeOf.ix = new Map(); placeOf.n = P.length; P.forEach((p, i) => { for (const h of String(p[5] || '').split(/[,;/(]/)) { const c = cons(h); if (c.length > 1) placeOf.ix.set(c, placeOf.ix.has(c) && placeOf.ix.get(c) !== i ? -1 : i); } }); }
    for (const h of n[2]) { const i = placeOf.ix.get(cons(h)); if (i >= 0) return i; }
    return null;
  }
  const byPlace = i => { if (!ix) return; if (ix.p.has(i)) return ix.p.get(i); const l = String(window.BMAP?.places?.[i]?.[5] || '').split(/[,;/(]/).flatMap(h => ix.he.get(cons(h)) || []).filter(n => n[0][0] === 'o' && placeOf(n) === i); return l.length === 1 ? l[0] : undefined; };
  // gewöhnlich gemeinter Träger eines bloßen Namens; steht kein Titel dabei (Handschrift lässt ihn weg), gilt der Name mit „Rabbi“
  const meist = h => ix.meist.get(titel(h) + nameKey(h)) || (titel(h) ? null : ix.meist.get('y' + nameKey(h)));
  // Einträge zu einem Wort im Text: Tanach über die Grundform, sonst über das hebräische Wort.
  // Dinge nur, wenn die Bedeutung feststeht: geprüfte Zuordnung zur Grundform oder ein Wort, das der Tanach nicht kennt.
  function forWord({ lemma = null, he = '', names = false, nouns = true, full = '' } = {}) {
    if (!ix) return [];
    if (lemma != null) return [...new Set([...(ix.l.get(lemma) || []), ...(/^[A-ZÄÖÜ]/.test((window.OSHB_LEMMAS || {})[lemma]?.[1] || '') ? (ix.he.get(cons(window.OSHB_LEMMAS[lemma][0])) || []).filter(n => n[0][0] === 'o') : [])])];
    const c = cons(he); if (c.length < 2) return [];
    // voller Gelehrtenname: „Rabbi“ und „Rab“ nicht vermischen
    const a = full && titel(full), k = full && nameKey(full);
    if (full) {
      const m = meist(full), l = (k ? ix.name.get(k) || [] : []).filter(n => { const b = titel(n[2][0]); return !a || !b || a === b; });
      if (m) return [m, ...l.filter(n => n !== m)].slice(0, 3);
      if (l.length) return l.slice(0, 3);
    }
    return (ix.he.get(c) || []).filter(n => n[0][0] === 't' ? nouns && !names && !/^[A-Z]/.test((window.OSHB_LEMMAS || {})[n[3].l]?.[1] || 'A') && single(c) : n[0][0] === 'o' ? names : n[0][0] === 'd' ? nouns && !names && (n[3].c ? n[3].c.some(h => cons(h) === c) || n[3].w : n[3].l != null || n[3].w || !biblical(c)) : false);
  }
  // nur ein Tanach-Wort mit diesen Konsonanten (עם „Volk“ ist im Talmud meist „mit“)
  function single(c) { const L = window.OSHB_LEMMAS; if (!L) return false; if (!single.n) { single.n = new Map(); for (const v of Object.values(L)) { const k = cons(v[0]); single.n.set(k, (single.n.get(k) || 0) + 1); } } return single.n.get(c) === 1; }
  function biblical(c) { const L = window.OSHB_LEMMAS; if (!L) return true; if (!biblical.s) biblical.s = new Set(Object.values(L).map(v => cons(v[0]))); return biblical.s.has(c); }
  // Zeile „Nachschlagen“ für Wort-Popup und Wortkarte: je Eintrag Name, Art und die Artikel; people = weitere Gelehrte dieses Namens in der Judaica
  async function wordRow(q, { before = null, max = 4 } = {}) {
    try { await load(); } catch { return null; }
    const list = forWord(q), t = I18N.t, e = host.esc, usual = q.full ? meist(q.full) : null; let have;
    try { have = new Map((await window.offline.dictList()).list.map(d => [d.id, d.name])); } catch { return null; }
    const B = list.some(n => n[3].b != null) ? await window.loadScript('bacher-rabbis-data.js', () => window.BACHER_RABBIS).then(() => window.BACHER_RABBIS, () => null) : null;
    const rows = list.map(n => [n, links(n, { have, card: false, bacher: B, lemma: q.lemma }).filter(l => l.art)]).filter(r => r[1].length).sort((a, b) => (b[0] === usual) - (a[0] === usual) || b[1].length - a[1].length);
    const all = q.names && q.lemma == null && have.has(EJ) ? ix.first.get(cons(q.he)) || [] : [];
    // deutsche Namensform dazu (יהודה → Jehuda); schreibt die Judaica den Namen verschieden (Eleasar/Elieser), die beiden häufigsten
    const de = all.length > 1 ? [...all.reduce((m, n) => { const w = n[1].split(/[ ,(]/)[0]; return m.set(w, (m.get(w) || 0) + 1); }, new Map())].sort((a, b) => b[1] - a[1]).filter((x, i, l) => x[1] > 1 && x[1] >= l[0][1] * .15).slice(0, 2) : [];
    if (!rows.length && !de.length) return null;
    const div = document.createElement('div'); div.className = 'rgWord';
    div.innerHTML = (q.label ? `<span class="muted rgLab">${e(t(q.label))}</span>` : '') + rows.slice(0, max).map(([n, ls], i) => `<div class="rgRow"><span title="${e(n[0])}"><b>${e(n[0][0] === 't' ? topicName(ix.th.get(n[0].slice(2))) : n[1])}</b> <span class="muted">${n[0][0] === 't' ? '' : e(t(n === usual && rows.length + all.length > 1 ? 'meist gemeint' : KIND[n[0][0]]))}</span></span>${ls.map((l, j) => `<button type="button" class="rgGo${l.zeit ? ' rgZeit' : ''}" data-i="${i}" data-j="${j}" title="${e(l.title)}">${e(l.label)}</button>`).join('')}</div>`).join('')
      + (de.length ? `<div class="rgRow">${de.map((d, i) => `<button type="button" class="rgGo rgAll" data-n="${i}" title="${e(t('Alle Artikel der Encyclopaedia Judaica, die mit diesem Namen beginnen'))}">${e(t('{} in der Encyclopaedia Judaica: alle Artikel', d[0]))}</button>`).join('')}</div>` : '');
    if (q.label) for (const [i, [, ls]] of rows.slice(0, max).entries()) { // Wortkarte: Anfang der Beschreibung des ersten Themas
      const l = ls.find(x => x.topic); if (!l) continue;
      const text = teaser(await window.topics.get(l.topic).catch(() => null)); if (!text) continue;
      const p = document.createElement('div'); p.className = 'rgDesc'; p.textContent = text; div.querySelectorAll('.rgRow')[i].after(p); break;
    }
    div.addEventListener('click', ev => { const b = ev.target.closest('.rgGo'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); before?.(); if (b.classList.contains('rgAll')) host.openDict(de[+b.dataset.n][0] + '*', { id: EJ, name: have.get(EJ) }); else rows[+b.dataset.i][1][+b.dataset.j].run(); });
    return div;
  }
  // die ersten ein, zwei Sätze einer Themenbeschreibung ohne Auszeichnung (nur in der Sprache der Oberfläche)
  function teaser(d) {
    const s = String(d?.desc?.[I18N.lang] || '').split(/\n\s*\n/)[0].replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, '$1').replace(/\*/g, '').replace(/<[^>]+>/g, '').trim();
    if (s.length < 20) return '';
    let out = ''; for (const m of s.matchAll(/.*?(?:(?<=[\p{L}\d)”“"]{3})[.!?](?=\s|$)|$)/gsu)) { if (out && (out + m[0]).length > 230) break; out += m[0]; if (out.length > 150) break; }
    return out.length > 330 ? out.slice(0, out.lastIndexOf(' ', 300)) + ' …' : out.trim();
  }
  // Rückweg von der Themenseite: Artikel, Wortkarte, Karte und Sachkategorie zu einem Thema
  async function topicLinks(slug) {
    try { await load(); } catch { return []; }
    const T = ix.th.get(slug), t = I18N.t; let n = T && ix.id.get(T[4] || 't:' + slug);
    if (!n) { const S = await window.loadScript('rabbis-data.js', () => window.RABBIS).then(() => window.RABBIS, () => null), i = S ? S.findIndex(r => r[0] === slug) : -1; n = i >= 0 ? ix.r.get(i) : null; }
    const rel = (T?.[6] || []).map(x => ix.id.get(x)).filter(x => x && x[0][0] === 'o' && placeOf(x) != null).map(x => ({ label: t('Karte') + ': ' + x[1], title: t('Auf der Karte zeigen'), run: () => host.showPlace(placeOf(x)) }));
    if (!n) return rel;
    let have; try { have = new Map((await window.offline.dictList()).list.map(d => [d.id, d.name])); } catch { have = new Map(); }
    const B = n[3].b != null ? await window.loadScript('bacher-rabbis-data.js', () => window.BACHER_RABBIS).then(() => window.BACHER_RABBIS, () => null) : null;
    const l = T?.[5][0] ?? n[3].l, out = links(n, { skip: 'thema', have, bacher: B, card: false });
    if (l != null) out.push({ label: t('Wortkarte'), title: t('Wortkarte öffnen'), run: () => host.openForms(l, { lemma: l }, 'card') });
    const name = l != null && /^[A-Z]/.test((window.OSHB_LEMMAS || {})[l]?.[1] || '');
    if (name && !out.some(x => x.label === t('Karte')) && window.__mapPlacesForHe) { const p = window.__mapPlacesForHe(window.OSHB_LEMMAS[l][0])[0]; if (p != null) out.push({ label: t('Karte'), title: t('Auf der Karte zeigen'), run: () => host.showPlace(p) }); }
    if (l != null && !name && !out.some(x => x.label === t('Sachkategorie')) && window.LibraryThings?.categoriesOf) { const c = (await window.LibraryThings.categoriesOf(l).catch(() => []))[0]; if (c) out.push({ label: t('Sachkategorie') + ': ' + (c.fine || c.top), title: t('Alle Wörter dieser Kategorie im Tanach'), run: () => host.openThings(c.code) }); }
    out.push(...rel);
    return out;
  }
  // Auszüge aus den Lexika für die Themenseite (register-auszuege.js): erst der eigene Eintrag, dann die verwandten Stichwörter
  const WERK = { e: [EJ, 'Encyclopaedia Judaica'], j: [JL, 'Jüdisches Lexikon'], 1: [HB[1], 'Hamburger I'], 2: [HB[2], 'Hamburger II'], 3: [HB[3], 'Hamburger Suppl.'] };
  async function topicExcerpts(slug) {
    try { await load(); } catch { return []; }
    const T = ix.th.get(slug); if (!T) return [];
    let A, have; try { [A, have] = await Promise.all([window.loadScript('register-auszuege.js', () => window.REGISTER_AUSZUEGE).then(() => window.REGISTER_AUSZUEGE), window.offline.dictList().then(r => new Map(r.list.map(d => [d.id, d.name])))]); } catch { return []; }
    const seen = new Set(), one = (l, name) => (l || []).filter(x => have.has(WERK[x[0]][0]) && !seen.has(x[0] + ':' + x[1]) && seen.add(x[0] + ':' + x[1])).map(([w, k, text, , h]) => { const head = h || name, [id, werk] = WERK[w]; return { key: id + ':' + k, head, werk, text, run: () => openArticle(id, k, head, have.get(id)) }; });
    const own = [...one(A[T[4]], ix.id.get(T[4])?.[1]), ...one(A['t:' + slug], '')], rel = (T[6] || []).map(r => one(A[r], ix.id.get(r)?.[1]));
    // von verwandten Stichwörtern zuerst je einen Artikel, damit beide vorkommen
    return [...own, ...rel.flatMap(l => l.slice(0, 1)), ...rel.flatMap(l => l.slice(1))];
  }
  const hasTopic = slug => !!avail?.has(slug);
  function openArticle(id, k, head, name) { want = { id, k }; host.openDict(head, { id, name: name || '' }); }
  // Nach dem Zeichnen der Artikelliste: gewünschten Artikel (bei Gleichnamigen) zeigen und die Registerzeilen einsetzen
  // Steckbrief: eine Zeile mit Jahren und Kurztext aus der Zeitleiste, sonst die Generation des Gelehrten; aufgeklappt Stellen, Fund und Personenkarte
  async function brief(n) {
    const t = I18N.t, e = host.esc, art = `<span class="muted">${e(t(KIND[n[0][0]]))}</span>`, ids = (window.CHRONOLOGIE_VERWEISE?.rg[n[0]] || []).map(z => z[0]);
    const l = ids.length && window.__zeitBrief ? await window.__zeitBrief(ids).catch(() => []) : [];
    if (!l.length) {
      if (n[3].r == null || !window.__rbGenLabel) return ''; const S = await window.loadScript('rabbis-data.js', () => window.RABBIS).then(() => window.RABBIS, () => null), g = window.__rbGenLabel(S?.[n[3].r]?.[3]);
      return g ? `<div class="rgBrief ut">${art} · ${e(g)}</div>` : '';
    }
    const nenn = x => l.length > 1 || x.ereignis ? `<b>${e(x.name)}</b> ${e(x.wann)}` : `<b>${e(x.wann)}</b>`;
    const mehr = x => (x.fund ? `<button type="button" class="vfZeit rgFund" data-zeit="${e(x.fund.id)}" title="${e(x.fund.name + ', ' + x.fund.wann)}"><i style="background-position:${x.fund.pos}"></i>${e(x.fund.name)}</button>` : '') + x.refs.map(([r, s]) => `<button type="button" class="rgRef" data-ref="${e(r)}">${e(s)}</button>`).join('') + (x.karte ? `<button type="button" class="rgKarte" data-id="${e(x.id)}">${e(t('Personenkarte'))}</button>` : '');
    const kopf = l.length > 1 ? l.map(nenn).join(' · ') : nenn(l[0]) + (l[0].text ? ' · ' + e(l[0].text) : ''), body = l.map(x => (l.length > 1 && x.text ? `<p>${nenn(x)} · ${e(x.text)}</p>` : '') + (mehr(x) ? `<p class="rgMehr">${mehr(x)}</p>` : '')).join('');
    return body ? `<details class="rgBrief ut"><summary><span>${art} · ${kopf}</span></summary>${body}</details>` : `<div class="rgBrief ut">${art} · ${kopf}</div>`;
  }
  // Geschützter Artikel ohne Text: Anfang eines freien Artikels über dieselbe Person oder Sache (register-ersatz.js), wenn er nicht ohnehin unter den Treffern steht
  async function ersatz(key, have, shown) {
    const A = await window.loadScript('register-ersatz.js', () => window.REGISTER_ERSATZ).then(() => window.REGISTER_ERSATZ, () => null);
    const x = (A?.[key] || []).find(([w, k]) => have.has(WERK[w][0]) && !shown.has(WERK[w][0] + ':' + k)); if (!x) return '';
    const [w, k, text, , head] = x, e = host.esc;
    return `<div class="rgErsatz ut"><span class="muted">${e(I18N.t('Frei lesbar'))}: <b>${e(WERK[w][1])}</b>${w === 'j' ? ' (1927–1930)' : w === 'e' ? ' (1928–1934)' : ''}, „${e(head)}“</span><p lang="de" dir="ltr">${e(text)}</p><button type="button" class="rgLies" data-d="${e(WERK[w][0])}" data-k="${k}" data-head="${e(head)}">${e(I18N.t('Ganzen Artikel lesen'))}</button></div>`;
  }
  // Gleichnamige: über den Treffern je Person, Ort oder Sache ein Knopf, der zum Artikel springt (dict-homonyme.js)
  async function gleichnamige(results, root, current, have) {
    await window.loadScript('dict-homonyme.js', () => window.DictHomonyme);
    const q = document.querySelector('#dictQ')?.value || '', rg = window.CHRONOLOGIE_VERWEISE?.rg || {}, gleich = new Map();
    // zwei Registereinträge mit demselben Eintrag der Zeitleiste sind dieselbe Person
    const id = x => { const r = ix.art.get(x.dictId + ':' + x.k)?.[0] || '', z = r && rg[r]?.length === 1 && rg[r][0][0]; return z ? gleich.get(z) || gleich.set(z, r).get(z) : r; }, l = window.DictHomonyme.gruppen(results, q, id); if (l.length < 2) return;
    const t = I18N.t, e = host.esc, werk = g => (Object.values(WERK).find(w => w[0] === g.items[0].dictId)?.[1] || have.get(g.items[0].dictId) || '').replace(/ (?:I|II|Suppl\.)$/, '');
    // ohne eigene Kennzeichnung: Jahre und Kurztext aus der Zeitleiste
    for (const g of l) if (!g.label && window.__zeitBrief) { const ids = (rg[g.id] || []).map(z => z[0]), b = ids.length === 1 && (await window.__zeitBrief(ids).catch(() => []))[0]; if (b) g.label = [b.wann, String(b.text || '').split(/[.;,](?:\s|$)/)[0]].filter(Boolean).join(' · ').slice(0, 80); }
    if (!current() || root.querySelector('.rgGleich')) return;
    const knopf = (g, s) => `<button type="button" class="rgSprung" data-i="${g.i}" title="${e(g.items.map(x => x.head.split(' · ')[0] + ' – ' + x.dict).join('\n'))}">${s}</button>`;
    const zu = l.filter(g => !g.label && !g.frei), B = l.filter(g => g.label || g.frei).map(g => knopf(g, g.label ? `<bdi>${e(g.label)}</bdi>` + (g.lex ? ` <span class="muted">${e(werk(g))}</span>` : '') : `<bdi>${e(g.items[0].head.split(' · ')[0])}</bdi> <span class="muted">${e(werk(g))}</span>`));
    if (zu.length) B.push(knopf(zu[0], `<span class="muted">${e(t(zu.length > 1 ? '{} weitere, Text noch geschützt' : 'ein weiterer, Text noch geschützt', zu.length))}</span>`));
    if (B.length < 2) return;
    root.insertAdjacentHTML('afterbegin', `<div class="rgGleich ut"><span class="muted">${e(t('Mehrere mit diesem Namen'))}:</span><div>${B.slice(0, 8).join('')}</div>${B.length > 8 ? `<details><summary>${e(t('{} weitere', B.length - 8))}</summary><div>${B.slice(8).join('')}</div></details>` : ''}</div>`);
  }
  async function decorate(results, root, current) {
    const w = want; want = null;
    if (w) { const i = results.findIndex(x => x.dictId === w.id && x.k === w.k); if (i > 0) root.querySelector('#dentry' + i)?.scrollIntoView({ block: 'start' }); }
    if (!results.some(x => x.dictId === EJ || x.dictId === JL || x.dictId === LO || x.dictId === KR || Object.values(HB).includes(x.dictId))) return;
    let have, B; try { await load(); have = new Map((await window.offline.dictList()).list.map(d => [d.id, d.name])); } catch { return; }
    if (results.some(x => ix.art.get(x.dictId + ':' + x.k)?.[3].b != null)) B = await window.loadScript('bacher-rabbis-data.js', () => window.BACHER_RABBIS).then(() => window.BACHER_RABBIS, () => null);
    if (!current()) return;
    gleichnamige(results, root, current, have).catch(() => {});
    const shown = new Set(results.map(x => x.dictId + ':' + x.k)), kurz = new Set(); // Steckbrief nur über dem ersten Artikel zur selben Person
    results.forEach((x, i) => {
      const key = x.dictId + ':' + x.k, n = ix.art.get(key), el = n && root.querySelector('#dentry' + i); if (!el || el.querySelector('.rgRow')) return;
      const ls = links(n, { skip: key, have, bacher: B, card: !el.querySelector('.dhead .dwk') }); if ((x.dictId === EJ || x.dictId === JL) && !el.querySelector('.ejp')) ersatz(key, have, shown).then(h => { if (h && current() && !el.querySelector('.rgErsatz')) el.querySelector('.dbody').insertAdjacentHTML('afterend', h); }).catch(() => {});
      if (!kurz.has(n[0]) && kurz.add(n[0])) brief(n).then(h => { if (!h || !current() || el.querySelector('.rgBrief')) return; el.querySelector('.dhead').insertAdjacentHTML('afterend', h); const s = el.querySelector('.rgRow > span.muted'); if (s) s.textContent = I18N.t('auch in'); }).catch(() => {}); // die Art steht dann im Steckbrief
      if (!ls.length) return;
      const row = document.createElement('div'); row.className = 'rgRow'; row.dataset.rg = n[0];
      row.innerHTML = `<span class="muted" title="${host.esc(I18N.t('Register') + ': ' + n[0])}">${host.esc(I18N.t(KIND[n[0][0]]))} · ${host.esc(I18N.t('auch in'))}</span> ` + ls.map((l, j) => `<button type="button" class="rgGo" data-j="${j}" title="${host.esc(l.title)}">${host.esc(l.label)}</button>`).join('');
      el.querySelector('.dhead').after(row);
    });
  }
  // Themen zu einem Suchwort: für die Vorschläge beim Tippen (findTopics) und als Zeile über den Treffern (topicStrip)
  const findTopics = async (q, opts) => { try { return (await window.topics?.find?.(q, opts)) || []; } catch { return []; } };
  const hitName = x => I18N.lang === 'de' ? x.de || x.en : I18N.lang === 'he' ? x.he || x.en : x.en;
  async function topicStrip(q) {
    const l = await findTopics(q, { max: 6, whole: true }), esc = host.esc; if (!l.length) return '';
    return `<div class="tpHits"><span class="muted">🏷 ${esc(I18N.t('Themen'))}</span>` + l.map(x => `<button type="button" class="chip" data-topic="${esc(x.s)}" title="${esc(I18N.t('Themenseite öffnen'))}">${esc(hitName(x))}${x.he && I18N.lang !== 'he' ? ` <span lang="he" dir="rtl" class="muted">${esc(x.he)}</span>` : ''} <span class="muted">(${x.n})</span></button>`).join('') + '</div>';
  }
  function init(h) {
    host = h;
    document.addEventListener('click', e => { const b = e.target.closest?.('.tpHits [data-topic]'); if (b) { e.stopPropagation(); host.openTopic(b.dataset.topic); } });
    host.root.addEventListener('click', async e => { // auch nach dem Wiederherstellen eines Tabs (HTML ohne Zustand) gültig
      const z = e.target.closest('.rgRef, .rgKarte, .rgLies'); if (z) { e.preventDefault(); e.stopPropagation(); if (z.dataset.ref) host.jumpTo(z.dataset.ref); else if (z.dataset.id) window.__zeitKarte(z.dataset.id); else openArticle(z.dataset.d, +z.dataset.k, z.dataset.head, (await window.offline.dictList()).list.find(d => d.id === z.dataset.d)?.name); return; }
      const s = e.target.closest('.rgSprung'); if (s) { e.preventDefault(); e.stopPropagation(); const d = host.root.querySelector('#dentry' + s.dataset.i); if (d) { d.scrollIntoView({ block: 'start' }); d.classList.remove('rgZiel'); void d.offsetWidth; d.classList.add('rgZiel'); } return; }
      const b = e.target.closest('.rgGo'); if (!b) return;
      e.preventDefault(); e.stopPropagation(); await load();
      const el = b.closest('.dentry'), n = ix.id.get(b.closest('.rgRow').dataset.rg); if (!n || !el) return;
      const have = new Map((await window.offline.dictList()).list.map(d => [d.id, d.name])), B = n[3].b != null ? await window.loadScript('bacher-rabbis-data.js', () => window.BACHER_RABBIS).then(() => window.BACHER_RABBIS, () => null) : null;
      links(n, { skip: el.dataset.art, have, bacher: B, card: !el.querySelector('.dhead .dwk') })[+b.dataset.j]?.run();
    });
  }
  return { init, load, decorate, links, openArticle, topicLinks, topicExcerpts, hasTopic, openTopic: slug => host.openTopic(slug), findTopics, topicStrip, hitName, teaser, topicName, byBacher: i => ix && ix.b.get(i), byRabbi: i => ix && ix.r.get(i), byPlace, placeOf, forWord, wordRow, nameAt, nameKey, byLemma: k => (ix && ix.l.get(k)) || [], byArticle: (id, k) => ix && ix.art.get(id + ':' + k), byId: id => ix && ix.id.get(id), index };
})();
