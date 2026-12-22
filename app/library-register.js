// Gemeinsames Register (register-data.js, tools/register/build.py): Personen, Orte und Dinge mit fester Kennung („p:akiba“),
// daran Encyclopaedia Judaica, Hamburger, Bacher, Krauss, Löw, Wortkarte, Karte und Sachkategorie.
// Im Wörterbuch steht unter jedem Artikel, wo dieselbe Person, derselbe Ort oder dieselbe Sache sonst noch vorkommt.
window.LibraryRegister = (() => {
  'use strict';
  const EJ = '0a08d56b8c91', HB = { 1: '400f4b85d271', 2: '81da38b78f57', 3: 'f8c81259efeb' }, KR = 'a165571fb5cb', LO = '1642ad43f5b7';
  const KIND = { p: 'Person', o: 'Ort', d: 'Sache' };
  let host = null, loading = null, ix = null, want = null;
  // Nachschlagetabellen: Artikel (Wörterbuch:Nummer), Bacher-Kapitel, Sefaria-Gelehrter, Kartenort, Wortkarte, Kennung → Eintrag
  function index(R) {
    const x = { id: new Map(), art: new Map(), b: new Map(), r: new Map(), p: new Map(), l: new Map() };
    for (const n of R) {
      const o = n[3]; x.id.set(n[0], n);
      for (const k of o.e || []) x.art.set(EJ + ':' + k, n);
      for (const [v, k] of o.h || []) x.art.set(HB[v] + ':' + k, n);
      for (const [k] of o.k || []) x.art.set(KR + ':' + k, n);
      for (const [k] of o.w || []) x.art.set(LO + ':' + k, n);
      if (o.b != null) x.b.set(o.b, n);
      if (o.r != null) x.r.set(o.r, n);
      if (o.p != null && !x.p.has(o.p)) x.p.set(o.p, n);
      if (o.l != null) { if (!x.l.has(o.l)) x.l.set(o.l, []); x.l.get(o.l).push(n); }
    }
    return x;
  }
  const load = () => ix ? Promise.resolve(ix) : (loading ||= window.loadScript('register-data.js', () => window.REGISTER).then(() => (ix = index(window.REGISTER)), e => { loading = null; throw e; }));
  // Verweise eines Eintrags als Liste { label, title, run }; skip = der gerade gezeigte Artikel („Wörterbuch:Nummer“)
  function links(n, { skip = '', have = null, bacher = null, card = true } = {}) {
    const o = n[3], t = I18N.t, out = [], art = (id, k, head, label, title) => { if (id + ':' + k !== skip && (!have || have.has(id))) out.push({ label, title: title || head, run: () => openArticle(id, k, head, have && have.get(id)) }); };
    if (o.e) art(EJ, o.e[0], n[1], 'Encyclopaedia Judaica');
    // mehrere Hamburger-Artikel: Band dazu, im selben Band auch das Stichwort („Hamburger II: Parabel“)
    for (const [v, k, h] of o.h || []) art(HB[v], k, h, 'Hamburger' + (o.h.length > 1 ? ' ' + ['', 'I', 'II', 'Suppl.'][v] + (o.h.filter(x => x[0] === v).length > 1 ? ': ' + h : '') : ''));
    for (const [k, h] of (o.w || []).slice(0, 3)) art(LO, k, h, 'Löw', h);
    for (const [k, h] of (o.k || []).slice(0, 3)) art(KR, k, h, 'Krauss' + (o.k.length > 1 ? ': ' + h : ''), h);
    const B = o.b != null && bacher && bacher.p[o.b]; if (B) for (const [ref, lab] of B[2].slice(0, 2)) out.push({ label: 'Bacher', title: lab, run: () => host.jumpTo(ref) });
    if (card && o.l != null) out.push({ label: t('Wortkarte'), title: t('Wortkarte öffnen'), run: () => host.openForms(o.l, { lemma: o.l }, 'card') });
    if (o.p != null) out.push({ label: t('Karte'), title: t('Auf der Karte zeigen'), run: () => host.showPlace(o.p) });
    if (o.t) out.push({ label: t('Sachkategorie'), title: t('Alle Dinge dieser Kategorie'), run: () => host.openThings(o.t[0]) });
    return out;
  }
  function openArticle(id, k, head, name) { want = { id, k }; host.openDict(head, { id, name: name || '' }); }
  // Nach dem Zeichnen der Artikelliste: gewünschten Artikel (bei Gleichnamigen) zeigen und die Registerzeilen einsetzen
  async function decorate(results, root, current) {
    const w = want; want = null;
    if (w) { const i = results.findIndex(x => x.dictId === w.id && x.k === w.k); if (i > 0) root.querySelector('#dentry' + i)?.scrollIntoView({ block: 'start' }); }
    if (!results.some(x => x.dictId === EJ || x.dictId === LO || x.dictId === KR || Object.values(HB).includes(x.dictId))) return;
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
  return { init, load, decorate, links, openArticle, byBacher: i => ix && ix.b.get(i), byRabbi: i => ix && ix.r.get(i), byPlace: i => ix && ix.p.get(i), byLemma: k => (ix && ix.l.get(k)) || [], byArticle: (id, k) => ix && ix.art.get(id + ':' + k), byId: id => ix && ix.id.get(id), index };
})();
