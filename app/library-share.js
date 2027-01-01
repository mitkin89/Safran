// Kommentare und einzelne Absätze aus Urim und Tummim teilen und kopieren; geteilte Links öffnen.
// Link: …/safran/#Genesis_12:6&k=Urim (Vers, daneben der Kommentar) und …&a=warum-gerade-sichem (dieser Absatz, hervorgehoben).
// Das Absatz-Kürzel kommt aus der Frage oder dem Stichwort am Anfang; ändert sich nur der Rest des Absatzes, gilt der Link weiter.
window.LibraryShare = (() => {
  'use strict';
  const WEB = 'https://safran.talmud.de/safran/';
  const short = name => String(name).replace(/\s*\(KI-Entwurf\)$/, '');
  const same = (name, k) => name === k || short(name) === k;
  const slug = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f'’ʾʿʻʼ`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  const hash = (ref, { k = '', a = '' } = {}) => '#' + encodeURI(String(ref).trim().replace(/\s+/g, '_')).replace(/[#&]/g, encodeURIComponent) + (k ? '&k=' + encodeURIComponent(k.replace(/\s+/g, '_')) : '') + (a ? '&a=' + encodeURIComponent(a) : '');
  function parse(h) {
    const [r, ...rest] = String(h).replace(/^#/, '').split('&'), out = { ref: '', k: '', a: '' }, dec = s => { try { return decodeURIComponent(s); } catch { return ''; } };
    out.ref = dec(r).replace(/_/g, ' ').trim();
    for (const x of rest) { const m = /^([ka])=(.*)$/.exec(x); if (m) out[m[1]] = m[1] === 'k' ? dec(m[2]).replace(/_/g, ' ').trim() : dec(m[2]); }
    return out;
  }
  // Wortkarte und Formentabelle: …/safran/#Wort=h:1285&t=forms&c=Mishnah. Art: h Tanach, g Septuaginta, t Targum, p Peschitta, s Syrisch, c andere Texte (m: Angaben zur Lesung);
  // t: Reiter, c: Textbereich, w: ganze Wortfamilie, v/x: Übersetzung und Vergleich im Überblick
  const VON = { h: x => ({ greek: false, lemma: x, info: null }), g: x => ({ greek: true, lemma: x, info: null }), t: x => ({ greek: false, lemma: 'tg:' + x, info: { targum: true } }), p: x => ({ greek: false, lemma: 'ps:' + x, info: { peshitta: true, id: x } }), s: x => ({ greek: false, lemma: 'sy:' + x, info: { syriac: true, query: x } }) };
  // Angaben aus einem Link sind fremder Text: nur einfache Werte, ohne Zeichen, die in HTML etwas bedeuten
  const rein = (v, tief = 0) => typeof v === 'string' ? v.replace(/[<>"&]/g, '').slice(0, 300) : typeof v === 'number' || typeof v === 'boolean' ? v : !v || typeof v !== 'object' || tief > 2 ? undefined : Array.isArray(v) ? v.slice(0, 12).map(x => rein(x, tief + 1)).filter(x => x !== undefined) : Object.fromEntries(Object.entries(v).slice(0, 20).filter(([k]) => /^\w{1,30}$/.test(k) && k !== '__proto__').map(([k, x]) => [k, rein(x, tief + 1)]).filter(([, x]) => x !== undefined && x !== ''));
  function wordHash(h) { // h: Eintrag im Verlauf der Wortkarte; '' = lässt sich nicht verlinken
    const i = h.info || {}, enc = s => encodeURIComponent(String(s).replace(/ /g, '_')); if (i.aramaicRoot) return '';
    let id = i.corpus ? (i.greek ? 'c:gr:' : 'c:') + enc(i.head) : i.syriac ? 's:' + enc(i.query) : i.peshitta ? 'p:' + enc(i.id) : i.targum ? 't:' + enc(h.lemma.slice(3)) : (h.greek ? 'g:' : 'h:') + enc(h.lemma);
    const q = { t: h.tab && h.tab !== 'card' ? h.tab : '', c: h.corpus?.scope || '', w: h.family ? 1 : '', v: h.tab === 'card' && h.tr?.cur || '', x: h.tab === 'card' && h.tr?.cmp || '' };
    for (const [k, v] of Object.entries(q)) if (v) id += `&${k}=${enc(v)}`;
    if (i.mishnah) { const { dictionaries, sage, ...m } = i.mishnah, r = rein(m); if (Object.keys(r).length) id += '&m=' + encodeURIComponent(JSON.stringify(r)); }
    return '#Wort=' + id;
  }
  function wordParse(hash) {
    const m = /^#Wort=([a-z]):([^&]+)((?:&[a-z]=[^&]*)*)$/.exec(String(hash || '')); if (!m) return null;
    let q, x; try { x = decodeURIComponent(m[2]).replace(/_/g, ' '); q = Object.fromEntries(m[3].split('&').filter(Boolean).map(z => [z[0], decodeURIComponent(z.slice(2))])); } catch { return null; }
    if (/[<>"&]/.test(x) || x.length > 80) return null; let h;
    if (m[1] === 'c') { let k = null; try { k = q.m ? rein(JSON.parse(q.m)) : null; } catch { /* ohne Angaben */ } const greek = x.startsWith('gr:'); h = { greek, info: { corpus: true, head: greek ? x.slice(3) : x, greek, mishnah: k || undefined } }; } else h = VON[m[1]]?.(x);
    if (!h) return null; const wort = (s, max = 60) => /^[\w ()+.-]+$/.test(s || '') && s.length <= max ? s.replace(/_/g, ' ') : '';
    return { ...h, family: q.w === '1', tab: ['forms', 'concordance'].includes(q.t) ? q.t : 'card', corpus: wort(q.c) ? { scope: wort(q.c), filters: {} } : null, tr: wort(q.v) ? { lemma: h.lemma, cur: wort(q.v), cmp: wort(q.x, 120) || null, f: {}, open: null, sameLimits: {} } : null, book: '', chip: null, fchip: null, scroll: 0 };
  }
  // Kürzel der Absätze eines Kommentars: [[Anfang, voller Text], …]; gleiche Anfänge bekommen eine Nummer
  function ids(list) {
    const seen = new Map();
    return list.map(([lead, text]) => { const s = slug(lead) || slug(text.split(/\s+/).slice(0, 6).join(' ')) || 'absatz', n = (seen.get(s) || 0) + 1; seen.set(s, n); return n > 1 ? `${s}-${n}` : s; });
  }
  const find = (all, a) => { const i = all.indexOf(a); return i >= 0 ? i : all.findIndex(x => a.length > 7 && (x.startsWith(a) || (x.length > 7 && a.startsWith(x)))); };

  function create(host) {
    const { $, esc } = host, t = (s, ...a) => window.I18N.t(s, ...a), body = $('#cmtBody');
    const DROP = 'button,figure,.note,.vfPt,sup', own = n => /^(Urim|Tummim) /.test(n);
    const cmtOf = el => el.closest('.cmt'), nameOf = c => c.dataset.n;
    // Absätze eines Textblocks: bei Urim die Elemente der Schlagworte (.vfSeg), sonst die Knoten zwischen zwei Zeilenumbrüchen
    function paras(ct) {
      const segs = [...ct.querySelectorAll('.vfSeg')]; let out = segs.map(el => ({ el, nodes: [...el.childNodes] }));
      if (!segs.length) { let cur = []; for (const n of [...ct.childNodes, null]) { if (!n || n.nodeName === 'BR') { if (cur.length) out.push({ nodes: cur }); cur = []; } else cur.push(n); } }
      out = out.map(p => {
        const box = document.createElement('div'); for (const n of p.nodes) box.append(n.cloneNode(true));
        const level = /^\s*◦/.test(box.textContent) ? 2 : /^\s*•/.test(box.textContent) ? 1 : 0;
        box.querySelectorAll(DROP).forEach(n => n.remove()); const text = box.textContent.replace(/^[\s•◦]+/, '').replace(/\s+/g, ' ').trim();
        const f = [...box.childNodes].find(n => n.nodeType !== 3 || /[^\s•◦]/.test(n.nodeValue)), lead = f && /^(I|B|EM|STRONG)$/.test(f.nodeName) ? f.textContent : '';
        return { ...p, text, lead, level, head: f?.nodeName === 'B' && lead.trim() === text };
      }).filter(p => p.text);
      ids(out.map(p => [p.lead, p.text])).forEach((id, i) => { out[i].id = id; });
      return out;
    }
    const all = c => [...c.querySelectorAll('.ct')].flatMap(paras);
    const paraAt = el => { const E = el.nodeType === 3 ? el.parentElement : el, ct = E.closest?.('.ct'), c = E.closest?.('.cmt'); if (!ct || !c || !own(nameOf(c))) return null; return paras(ct).find(p => (p.el ? p.el.contains(el) : p.nodes.some(n => n === el || n.contains?.(el)))) || null; };
    // Vers, zu dem der Abschnitt gehört: im ganzen Kapitel die Zwischenüberschrift davor, sonst der gewählte Vers
    function refFor(el) {
      let s = el.closest('.cmtSegment'), l = null; while (s && l == null) { s = s.previousElementSibling; if (s?.classList.contains('cvn')) l = s.dataset.l; }
      return host.refOf(l ?? host.row);
    }
    const shown = s => window.OwnNames ? window.OwnNames.show(s) : s;
    const label = (c, ref) => shown(t('{} zu {}', host.dispName(nameOf(c)), ref));
    const source = (c, seg) => { const b = seg?.querySelector('.cmtNote'), v = b && !own(nameOf(c)) ? host.versionTitle(b.dataset.rel) : ''; return v ? `, ${v.replace(/\s*\[[a-z]{2}\]$/, '')}` : ''; };
    const linkOf = (ref, x) => window.__teilen ? window.__teilen.url(ref, x) : own(x.k + ' ') ? WEB + hash(ref, x) : '';
    const write = (text, done) => navigator.clipboard.writeText(text).then(() => done?.(), () => {});
    const text = ps => ps.map(p => (p.level === 2 ? '  ◦ ' : p.level === 1 ? '• ' : '') + p.text).join('\n');
    const cited = (body, c, ref, seg, x) => { const url = linkOf(ref, x); return `${body}\n\n(${label(c, ref)}${source(c, seg)})${url ? '\n' + url : ''}`; };
    const flash = b => { if (!b) return; const s = b.innerHTML; b.textContent = '✓'; setTimeout(() => { b.innerHTML = s; }, 1200); };
    function actions(el, p, from) {
      const c = cmtOf(el), seg = el.closest('.cmtSegment') || c.querySelector('.cmtSegment'), ref = refFor(seg || el), k = short(nameOf(c)), send = window.__teilen;
      const one = p && { copy: () => write(cited(p.text, c, ref, seg, { k, a: p.id }), () => flash(from)), share: send && (() => send(ref, { k, a: p.id }, label(c, ref))) };
      const whole = { copy: () => write(cited(text(own(nameOf(c)) ? all({ querySelectorAll: s => (seg || c).querySelectorAll(s) }) : [...(seg || c).querySelectorAll('.ct')].flatMap(paras)), c, ref, seg, { k }), () => flash(from)), share: send && (() => send(ref, { k }, label(c, ref))) };
      return { c, ref, one, whole };
    }
    const quick = (x, a, b) => ({ quick: [{ icon: 'copy', label: t('Kopieren'), title: t(a), fn: x.copy }, x.share && { icon: 'share', label: t('Teilen'), title: t(b), fn: x.share }].filter(Boolean) });
    // Einträge für das Rechtsklick-Menü im Kommentar und für den Knopf am Absatz
    // at: Mausereignis; steht der Text ohne eigenes Element da, entscheidet die Stelle unter dem Zeiger
    function items(el, at) {
      const c = cmtOf(el); if (!c) return [];
      const n = at && document.caretRangeFromPoint?.(at.clientX, at.clientY)?.startContainer, p = paraAt(el) || (n?.parentElement && el.contains(n) ? paraAt(n) : null), x = actions(el, p && !p.head ? p : null), out = [];
      if (x.one) out.push({ title: t('Dieser Absatz'), note: p.text.length > 60 ? p.text.slice(0, 58).replace(/\s+\S*$/, '') + ' …' : p.text }, quick(x.one, 'Absatz mit Quelle kopieren', 'Link zu diesem Absatz teilen'));
      out.push({ title: label(c, x.ref) }, quick(x.whole, 'Kommentar mit Quelle kopieren', 'Link zu Vers und Kommentar teilen'));
      return out;
    }
    const button = () => `<button type="button" class="shPar" title="${esc(t('Absatz teilen oder kopieren'))}" aria-label="${esc(t('Absatz teilen oder kopieren'))}">${window.LibraryVerseMenu.icon('share')}</button>`;
    function decorate() {
      for (const c of body.querySelectorAll('.cmt')) if (own(nameOf(c))) for (const p of [...c.querySelectorAll('.ct')].flatMap(paras)) {
        if (p.head || p.text.length < 40 || p.nodes.some(n => n.nodeType === 1 && (n.matches('.shPar') || n.querySelector('.shPar')))) continue;
        const last = p.el ? p.el.querySelector('br') : p.nodes.at(-1), tp = document.createElement('template'); tp.innerHTML = button();
        if (p.el) p.el.insertBefore(tp.content, last); else last.after(tp.content);
      }
    }
    document.addEventListener('safran:commentary', () => { setTimeout(decorate, 0); });
    document.addEventListener('safran:absaetze', decorate); // die Schlagworte haben den Text in Absätze geteilt
    body.addEventListener('click', e => {
      const b = e.target.closest('.shPar'), a = e.target.closest('.shCopy,.shSend'); if (!b && !a) return; e.preventDefault(); e.stopPropagation();
      if (b) { const r = b.getBoundingClientRect(), list = items(b); setTimeout(() => host.ctxShow({ clientX: r.left, clientY: r.bottom + 2, preventDefault() {} }, list), 0); return; }
      const x = actions(a, null, a).whole; (a.classList.contains('shCopy') ? x.copy : x.share)();
    }, true);
    const bar = () => `<button type="button" class="shCopy" title="${esc(t('Kommentar mit Quelle kopieren'))}">⧉ ${esc(t('Kopieren'))}</button>${window.__teilen ? `<button type="button" class="shSend" title="${esc(t('Link zu Vers und Kommentar teilen'))}">${window.LibraryVerseMenu.icon('share')}${esc(t('Teilen'))}</button>` : ''}`;

    // Geteilten Link öffnen: Vers ist schon da; Kommentar daneben zeigen, zum Absatz gehen und ihn hervorheben
    let run = 0;
    async function open({ ref, k, a }) {
      const my = ++run, lab = (/(?::|\s)(\d+)(?:-\d+)?$/.exec(ref) || [])[1], until = async (f, ms) => { for (let u = 0; u < ms; u += 100) { if (my !== run) return null; const x = f(); if (x) return x; await new Promise(r => setTimeout(r, 100)); } return null; };
      if (!k || !lab || !await until(() => host.refOf(lab) === ref.replace(/-\d+$/, '') && document.querySelector(`#rOut .row[data-l="${lab}"]`), 20000)) return false;
      host.showComment(k, lab);
      const c = await until(() => [...body.querySelectorAll('.cmt')].find(x => same(nameOf(x), k) && x.querySelector('.ct')), 20000); if (!c) return false;
      if (c.classList.contains('closed')) c.querySelector('h4')?.click();
      await new Promise(r => setTimeout(r, 350));
      const ps = a ? all(c) : [], i = a ? find(ps.map(p => p.id), a) : -1, p = ps[i]; let el = c;
      if (p) { if (p.el) el = p.el; else { el = document.createElement('span'); p.nodes[0].before(el); el.append(...p.nodes); } el.classList.add('shHit'); }
      // Bilder laden nach und verschieben den Text: nachfassen, bis jemand selbst scrollt
      const P = $('#cmtPanel'); let hands = false; const stop = () => { hands = true; }; for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) P.addEventListener(ev, stop, { once: true, passive: true });
      for (const ms of [0, 500, 900, 1600]) { await new Promise(r => setTimeout(r, ms)); if (hands || my !== run || !el.isConnected) break; P.scrollTop += el.getBoundingClientRect().top - $('#cmtHead').getBoundingClientRect().bottom - (p ? 46 : 6); }
      return true;
    }
    return { items, bar, open, paras };
  }
  return { create, hash, parse, wordHash, wordParse, WEB, slug, ids, find, same, short };
})();
