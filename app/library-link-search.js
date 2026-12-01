// Suche nach Verlinkungen: „Quelle verlinkt auf Ziel“. Quelle = Buch oder Wörterbuch (z. B. Graetz, Flora, Krauss), Ziel = Buch, Kapitel/Blatt oder Vers.
// Nutzt die Verknüpfungen der Bibliothek (Sefaria-Links und mitgelieferte Links eigener Bücher) und die Stellenangaben der Wörterbuchartikel.
window.LibraryLinkSearch = (() => {
  'use strict';
  function init({ $, esc, jumpTo, openDict, getGroups, attachSuggest, selectedTitles }) {
    const O = window.offline, LK = window.links, t = s => (window.I18N ? I18N.t(s) : s);
    let busy = 0, rowsAll = [], shown = 0, io = null;
    const PAGE = 25;
    const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const clip = (t, n = 700) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t;
    // Eine Karte je Quellstelle; mehrere Ziele derselben Stelle stehen zusammen
    const tail = (ref, base) => { const a = String(ref), b = String(base || ''); const m = b && a.match(/^(.*?)\s(\S+)$/), n = b.match(/^(.*?)\s(\S+)$/); return m && n && m[1] === n[1] ? m[2] : a; };
    const row = (g, i) => `<div class="lkCard" data-i="${i}"><div class="lkHead"><a class="lkRef" data-ref="${esc(g.ref)}">${esc(g.ref)}</a> <span class="lkArrow">→</span> ${g.to.map((x, k) => `<a class="lkRef" data-ref="${esc(x.other)}">${esc(k ? tail(x.other, g.to[0].other) : x.other)}</a>`).join(' · ')}${g.to[0].cat ? ` <span class="muted">${esc(g.to[0].cat)}</span>` : ''}</div><div class="lkTxt lkSrcTxt" dir="auto"></div><div class="lkTxt lkTgtTxt muted" dir="auto"></div></div>`;
    // Ausschnitt um die Verweisstelle(n): Verweise auf das Ziel markieren, rundherum etwa 160 Zeichen
    const norm = r => String(r || '').replace(/-.*$/, '').trim();
    const hitsTarget = (sref, targets) => { const a = norm(sref); return targets.some(t0 => { const b = norm(t0); return a === b || b.startsWith(a + ':') || a.startsWith(b + ':'); }); };
    const S1 = '\u0001', S2 = '\u0002';
    function snippet(html, targets, work) {
      const tpl = document.createElement('template');
      let h = html;
      if (!/data-sref=/.test(h) && window.AutoRef) { try { h = window.AutoRef.link(h, { last: '', work }); } catch { /* ohne Verlinkung */ } }
      tpl.innerHTML = h;
      let n = 0;
      for (const a of tpl.content.querySelectorAll('a[data-sref]')) if (hitsTarget(a.dataset.sref, targets)) { a.before(S1); a.after(S2); n++; }
      const txt = tpl.content.textContent.replace(/\s+/g, ' ').trim();
      if (!n) return esc(clip(txt));
      const W = 160, spans = [];
      for (let i = txt.indexOf(S1); i >= 0; i = txt.indexOf(S1, i + 1)) { const e = txt.indexOf(S2, i); const s0 = Math.max(0, i - W), e0 = Math.min(txt.length, (e < 0 ? i : e) + W); if (spans.length && s0 <= spans[spans.length - 1][1]) spans[spans.length - 1][1] = e0; else spans.push([s0, e0]); }
      const cut = (a, b) => { let x = txt.slice(a, b); if (a > 0) x = x.replace(/^\S*\s/, ''); if (b < txt.length) x = x.replace(/\s\S*$/, ''); return x; };
      const out = spans.map(([a, b]) => (a > 0 ? '… ' : '') + esc(cut(a, b)).replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>') + (b < txt.length ? ' …' : ''));
      return out.join(' <span class="muted">[…]</span> ').replace(/<mark>([^<]*)$/, '<mark>$1</mark>');
    }
    const drow = r => `<div class="lkRow"><a class="lkDict" data-q="${esc(r.head)}" data-did="${esc(r.dictId)}">${esc(r.head)}</a> <span class="muted">${esc(r.dict)}</span> <span class="lkArrow">→</span> <a class="lkRef" data-ref="${esc(r.ref)}">${esc(r.ref)}</a></div>`;
    // Wörterbuchnamen für die Vorschau beim Tippen (Bücher und Autoren liefert die gemeinsame Vorschau des Lesers)
    let dictNames = [];
    const loadDicts = async () => { try { const d = await O.dictList(); dictNames = ((d && d.list) || (Array.isArray(d) ? d : [])).map(x => x.name).filter(Boolean); } catch { dictNames = []; } };
    loadDicts();
    const dictExtra = q => dictNames.filter(n => n.toLowerCase().split(/[\s,.()–-]+/).some(w => w.startsWith(q))).map(n => ({ x: n, sub: t('Wörterbuch') }));
    if (attachSuggest) { attachSuggest($('#lkSrc'), { extra: dictExtra }); attachSuggest($('#lkTgt')); }
    async function run() {
      const source = $('#lkSrc').value.trim(), target = $('#lkTgt').value.trim(), sources = selectedTitles ? selectedTitles() : [], id = ++busy;
      if (!source && !target && !sources.length) { $('#lkInfo').textContent = t('Bitte eine Quelle oder ein Ziel angeben.'); return; }
      $('#lkInfo').textContent = t('Suche …'); $('#sOut').replaceChildren();
      const r = await LK.search({ source, target, sources });
      if (id !== busy) return;
      if (r.error) { $('#lkInfo').textContent = r.error; return; }
      const n = r.links.total + r.dict.total;
      $('#lkInfo').textContent = n ? `${n} ${t('Verlinkungen')}${n > 500 ? ' · ' + t('die ersten 500 pro Quelle werden angezeigt') : ''}` : t('Keine Verlinkungen gefunden.');
      const by = r.links.byBook.map(([b, c]) => `${esc(b)} (${c})`).join(' · ');
      rowsAll = []; { const at = new Map(); for (const x of r.links.rows) { let g = at.get(x.ref); if (!g) { g = { ref: x.ref, to: [] }; at.set(x.ref, g); rowsAll.push(g); } if (!g.to.some(y => y.other === x.other)) g.to.push(x); } } shown = 0;
      if (rowsAll.length && rowsAll.length < r.links.rows.length) $('#lkInfo').textContent += ` · ${rowsAll.length} ${t('Stellen')}`;
      $('#sOut').innerHTML = (by ? `<p class="muted lkBy">${by}</p>` : '') + '<div id="lkList"></div><div id="lkMore" class="muted" hidden></div>' + (r.dict.rows.length ? `<h4 class="lkH">${esc(t('Wörterbuchartikel'))}</h4>` + r.dict.rows.map(drow).join('') : '');
      more(id);
    }
    // Textstellen in Päckchen nachladen: Quelle (bevorzugt deutsch) und Ziel (bevorzugt hebräisch)
    async function more(id) {
      const list = $('#lkList'); if (!list || shown >= rowsAll.length) return;
      const from = shown, part = rowsAll.slice(from, from + PAGE); shown += part.length;
      list.insertAdjacentHTML('beforeend', part.map((r, k) => row(r, from + k)).join(''));
      const card = k => list.querySelector(`.lkCard[data-i="${from + k}"]`);
      const book = ref => String(ref).replace(/\s+\S+$/, '');
      const src = async () => {
        let tx = {}; try { tx = await LK.texts([...new Set(part.map(g => g.ref))], 'de', false) || {}; } catch { /* ohne Text */ }
        if (id !== busy) return;
        part.forEach((g, k) => { const el = card(k)?.querySelector('.lkSrcTxt'); const x = tx[g.ref]; if (el && x && x.items) el.innerHTML = snippet(x.items.join(' '), g.to.map(y => y.other), book(g.ref)); });
      };
      const tgt = async () => {
        let tx = {}; try { tx = await LK.texts([...new Set(part.flatMap(g => g.to.map(y => y.other)))], 'he', false) || {}; } catch { /* ohne Text */ }
        if (id !== busy) return;
        part.forEach((g, k) => { const el = card(k)?.querySelector('.lkTgtTxt'); if (!el) return;
          el.innerHTML = g.to.map(y => { const x = tx[y.other], txt = x && x.items ? plain(x.items.join(' ')) : ''; return txt ? `<div class="lkTgtLine" dir="auto">${g.to.length > 1 ? `<b>${esc(String(y.other).split(' ').pop())}</b> ` : ''}${esc(clip(txt, 400))}</div>` : ''; }).join(''); });
      };
      await Promise.all([src(), tgt()]);
      const mo = $('#lkMore');
      if (mo) { mo.hidden = shown >= rowsAll.length; mo.textContent = shown < rowsAll.length ? `${shown} / ${rowsAll.length} …` : ''; }
      if (io) io.disconnect();
      if (shown < rowsAll.length && mo && 'IntersectionObserver' in window) { io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); more(id); } }, { rootMargin: '600px' }); io.observe(mo); }
    }
    $('#lkForm').addEventListener('submit', e => { e.preventDefault(); run(); });
        $('#sOut').addEventListener('click', e => {
      const a = e.target.closest('a.lkRef, a.lkDict'); if (!a || !$('#sLinks') || $('#sLinks').hidden) return;
      e.preventDefault();
      if (a.classList.contains('lkDict')) openDict(a.dataset.q, a.dataset.did); else jumpTo(a.dataset.ref.replace(/-.*$/, ''), e.metaKey || e.ctrlKey);
    });
  }
  return { init };
})();
