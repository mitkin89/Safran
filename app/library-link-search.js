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
    const row = (r, i) => `<div class="lkCard" data-i="${i}"><div class="lkHead"><a class="lkRef" data-ref="${esc(r.ref)}">${esc(r.ref)}</a> <span class="lkArrow">→</span> <a class="lkRef" data-ref="${esc(r.other)}">${esc(r.other)}</a>${r.cat ? ` <span class="muted">${esc(r.cat)}</span>` : ''}</div><div class="lkTxt lkSrcTxt" dir="auto"></div><div class="lkTxt lkTgtTxt muted" dir="auto"></div></div>`;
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
      rowsAll = r.links.rows; shown = 0;
      $('#sOut').innerHTML = (by ? `<p class="muted lkBy">${by}</p>` : '') + '<div id="lkList"></div><div id="lkMore" class="muted" hidden></div>' + (r.dict.rows.length ? `<h4 class="lkH">${esc(t('Wörterbuchartikel'))}</h4>` + r.dict.rows.map(drow).join('') : '');
      more(id);
    }
    // Textstellen in Päckchen nachladen: Quelle (bevorzugt deutsch) und Ziel (bevorzugt hebräisch)
    async function more(id) {
      const list = $('#lkList'); if (!list || shown >= rowsAll.length) return;
      const from = shown, part = rowsAll.slice(from, from + PAGE); shown += part.length;
      list.insertAdjacentHTML('beforeend', part.map((r, k) => row(r, from + k)).join(''));
      const fill = async (field, pick, prefer) => {
        let tx = {}; try { tx = await LK.texts([...new Set(part.map(pick))], prefer, false) || {}; } catch { /* ohne Text */ }
        if (id !== busy) return;
        part.forEach((r, k) => { const el = list.querySelector(`.lkCard[data-i="${from + k}"] .${field}`); if (!el) return; const x = tx[pick(r)]; const txt = x && x.items ? plain(x.items.join(' ')) : ''; el.textContent = txt ? clip(txt) : '';});
      };
      await Promise.all([fill('lkSrcTxt', r => r.ref, 'de'), fill('lkTgtTxt', r => r.other, 'he')]);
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
