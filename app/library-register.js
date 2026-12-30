// Gemeinsames Register (register-data.js, tools/register/build.py): Personen, Orte und Dinge mit fester Kennung („p:akiba“),
// daran Encyclopaedia Judaica, Jüdisches Lexikon, Hamburger, Bacher, Krauss, Löw, Wortkarte, Karte und Sachkategorie.
// Im Wörterbuch steht unter jedem Artikel, wo dieselbe Person, derselbe Ort oder dieselbe Sache sonst noch vorkommt.
window.LibraryRegister = (() => {
  'use strict';
  const EJ = '0a08d56b8c91', HB = { 1: '400f4b85d271', 2: '81da38b78f57', 3: 'f8c81259efeb' }, JL = '4c0e72b934f4', KR = 'a165571fb5cb', LO = '1642ad43f5b7';
  const KIND = { p: 'Person', o: 'Ort', d: 'Sache' };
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
  function index(R) {
    const x = { id: new Map(), art: new Map(), b: new Map(), r: new Map(), p: new Map(), l: new Map(), he: new Map(), first: new Map(), name: new Map(), meist: new Map() };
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
    return x;
  }
  const load = () => ix ? Promise.resolve(ix) : (loading ||= window.loadScript('register-data.js', () => window.REGISTER).then(() => (ix = index(window.REGISTER)), e => { loading = null; throw e; }));
  // Verweise eines Eintrags als Liste { label, title, run }; skip = der gerade gezeigte Artikel („Wörterbuch:Nummer“)
  function links(n, { skip = '', have = null, bacher = null, card = true, map = true } = {}) {
    const o = n[3], t = I18N.t, out = [], art = (id, k, head, label, title) => { if (id + ':' + k !== skip && (!have || have.has(id))) out.push({ art: true, label, title: title || head, run: () => openArticle(id, k, head, have && have.get(id)) }); };
    if (o.e) art(EJ, o.e[0], n[1], 'Encyclopaedia Judaica');
    for (const [k, h] of o.j || []) art(JL, k, h, 'Jüdisches Lexikon');
    // mehrere Hamburger-Artikel: Band dazu, im selben Band auch das Stichwort („Hamburger II: Parabel“)
    for (const [v, k, h] of o.h || []) art(HB[v], k, h, 'Hamburger' + (o.h.length > 1 ? ' ' + ['', 'I', 'II', 'Suppl.'][v] + (o.h.filter(x => x[0] === v).length > 1 ? ': ' + h : '') : ''));
    for (const [k, h] of (o.w || []).slice(0, 3)) art(LO, k, h, 'Löw', h);
    for (const [k, h] of (o.k || []).slice(0, 3)) art(KR, k, h, 'Krauss' + (o.k.length > 1 ? ': ' + h : ''), h);
    const B = o.b != null && bacher && bacher.p[o.b]; if (B) for (const [ref, lab] of B[2].slice(0, 2)) out.push({ art: true, label: B[2].length > 1 ? 'Bacher: ' + lab.replace(/^Ag\. d\. /, '') : 'Bacher', title: lab, run: () => host.jumpTo(ref) });
    if (card && o.l != null) out.push({ label: t('Wortkarte'), title: t('Wortkarte öffnen'), run: () => host.openForms(o.l, { lemma: o.l }, 'card') });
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
    return (ix.he.get(c) || []).filter(n => n[0][0] === 'o' ? names : n[0][0] === 'd' ? nouns && !names && (n[3].c ? n[3].c.some(h => cons(h) === c) || n[3].w : n[3].l != null || n[3].w || !biblical(c)) : false);
  }
  function biblical(c) { const L = window.OSHB_LEMMAS; if (!L) return true; if (!biblical.s) biblical.s = new Set(Object.values(L).map(v => cons(v[0]))); return biblical.s.has(c); }
  // Zeile „Nachschlagen“ für Wort-Popup und Wortkarte: je Eintrag Name, Art und die Artikel; people = weitere Gelehrte dieses Namens in der Judaica
  async function wordRow(q, { before = null, max = 4 } = {}) {
    try { await load(); } catch { return null; }
    const list = forWord(q), t = I18N.t, e = host.esc, usual = q.full ? meist(q.full) : null; let have;
    try { have = new Map((await window.offline.dictList()).list.map(d => [d.id, d.name])); } catch { return null; }
    const B = list.some(n => n[3].b != null) ? await window.loadScript('bacher-rabbis-data.js', () => window.BACHER_RABBIS).then(() => window.BACHER_RABBIS, () => null) : null;
    const rows = list.map(n => [n, links(n, { have, card: false, bacher: B }).filter(l => l.art)]).filter(r => r[1].length).sort((a, b) => (b[0] === usual) - (a[0] === usual) || b[1].length - a[1].length);
    const all = q.names && q.lemma == null && have.has(EJ) ? ix.first.get(cons(q.he)) || [] : [];
    // deutsche Namensform dazu (יהודה → Jehuda); schreibt die Judaica den Namen verschieden (Eleasar/Elieser), die beiden häufigsten
    const de = all.length > 1 ? [...all.reduce((m, n) => { const w = n[1].split(/[ ,(]/)[0]; return m.set(w, (m.get(w) || 0) + 1); }, new Map())].sort((a, b) => b[1] - a[1]).filter((x, i, l) => x[1] > 1 && x[1] >= l[0][1] * .15).slice(0, 2) : [];
    if (!rows.length && !de.length) return null;
    const div = document.createElement('div'); div.className = 'rgWord';
    div.innerHTML = (q.label ? `<span class="muted rgLab">${e(t(q.label))}</span>` : '') + rows.slice(0, max).map(([n, ls], i) => `<div class="rgRow"><span title="${e(n[0])}"><b>${e(n[1])}</b> <span class="muted">${e(t(n === usual && rows.length + all.length > 1 ? 'meist gemeint' : KIND[n[0][0]]))}</span></span>${ls.map((l, j) => `<button type="button" class="rgGo" data-i="${i}" data-j="${j}" title="${e(l.title)}">${e(l.label)}</button>`).join('')}</div>`).join('')
      + (de.length ? `<div class="rgRow">${de.map((d, i) => `<button type="button" class="rgGo rgAll" data-n="${i}" title="${e(t('Alle Artikel der Encyclopaedia Judaica, die mit diesem Namen beginnen'))}">${e(t('{} in der Encyclopaedia Judaica: alle Artikel', d[0]))}</button>`).join('')}</div>` : '');
    div.addEventListener('click', ev => { const b = ev.target.closest('.rgGo'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); before?.(); if (b.classList.contains('rgAll')) host.openDict(de[+b.dataset.n][0] + '*', { id: EJ, name: have.get(EJ) }); else rows[+b.dataset.i][1][+b.dataset.j].run(); });
    return div;
  }
  function openArticle(id, k, head, name) { want = { id, k }; host.openDict(head, { id, name: name || '' }); }
  // Nach dem Zeichnen der Artikelliste: gewünschten Artikel (bei Gleichnamigen) zeigen und die Registerzeilen einsetzen
  async function decorate(results, root, current) {
    const w = want; want = null;
    if (w) { const i = results.findIndex(x => x.dictId === w.id && x.k === w.k); if (i > 0) root.querySelector('#dentry' + i)?.scrollIntoView({ block: 'start' }); }
    if (!results.some(x => x.dictId === EJ || x.dictId === JL || x.dictId === LO || x.dictId === KR || Object.values(HB).includes(x.dictId))) return;
    let have, B; try { await load(); have = new Map((await window.offline.dictList()).list.map(d => [d.id, d.name])); } catch { return; }
    if (results.some(x => ix.art.get(x.dictId + ':' + x.k)?.[3].b != null)) B = await window.loadScript('bacher-rabbis-data.js', () => window.BACHER_RABBIS).then(() => window.BACHER_RABBIS, () => null);
    if (!current()) return;
    results.forEach((x, i) => {
      const key = x.dictId + ':' + x.k, n = ix.art.get(key), el = n && root.querySelector('#dentry' + i); if (!el || el.querySelector('.rgRow')) return;
      const ls = links(n, { skip: key, have, bacher: B, card: !el.querySelector('.dhead .dwk') }); if (!ls.length) return;
      const row = document.createElement('div'); row.className = 'rgRow'; row.dataset.rg = n[0];
      row.innerHTML = `<span class="muted" title="${host.esc(I18N.t('Register') + ': ' + n[0])}">${host.esc(I18N.t(KIND[n[0][0]]))} · ${host.esc(I18N.t('auch in'))}</span> ` + ls.map((l, j) => `<button type="button" class="rgGo" data-j="${j}" title="${host.esc(l.title)}">${host.esc(l.label)}</button>`).join('');
      el.querySelector('.dhead').after(row);
    });
  }
  function init(h) {
    host = h;
    host.root.addEventListener('click', async e => { // auch nach dem Wiederherstellen eines Tabs (HTML ohne Zustand) gültig
      const b = e.target.closest('.rgGo'); if (!b) return;
      e.preventDefault(); e.stopPropagation(); await load();
      const el = b.closest('.dentry'), n = ix.id.get(b.closest('.rgRow').dataset.rg); if (!n || !el) return;
      const have = new Map((await window.offline.dictList()).list.map(d => [d.id, d.name])), B = n[3].b != null ? await window.loadScript('bacher-rabbis-data.js', () => window.BACHER_RABBIS).then(() => window.BACHER_RABBIS, () => null) : null;
      links(n, { skip: el.dataset.art, have, bacher: B, card: !el.querySelector('.dhead .dwk') })[+b.dataset.j]?.run();
    });
  }
  return { init, load, decorate, links, openArticle, byBacher: i => ix && ix.b.get(i), byRabbi: i => ix && ix.r.get(i), byPlace, placeOf, forWord, wordRow, nameAt, nameKey, byLemma: k => (ix && ix.l.get(k)) || [], byArticle: (id, k) => ix && ix.art.get(id + ':' + k), byId: id => ix && ix.id.get(id), index };
})();
