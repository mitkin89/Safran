// Suche nach Verlinkungen: „Quelle verlinkt auf Ziel“. Quelle = Buch oder Wörterbuch (z. B. Graetz, Flora, Krauss), Ziel = Buch, Kapitel/Blatt oder Vers.
// Nutzt die Verknüpfungen der Bibliothek (Sefaria-Links und mitgelieferte Links eigener Bücher) und die Stellenangaben der Wörterbuchartikel.
window.LibraryLinkSearch = (() => {
  'use strict';
  function init({ $, esc, jumpTo, openDict, getGroups, attachSuggest, selectedTitles }) {
    const O = window.offline, LK = window.links, t = s => (window.I18N ? I18N.t(s) : s);
    let busy = 0;
    const row = r => `<div class="lkRow"><a class="lkRef" data-ref="${esc(r.ref)}">${esc(r.ref)}</a> <span class="lkArrow">→</span> <a class="lkRef" data-ref="${esc(r.other)}">${esc(r.other)}</a>${r.cat ? ` <span class="muted">${esc(r.cat)}</span>` : ''}</div>`;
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
      $('#sOut').innerHTML = (by ? `<p class="muted lkBy">${by}</p>` : '') + r.links.rows.map(row).join('') + (r.dict.rows.length ? `<h4 class="lkH">${esc(t('Wörterbuchartikel'))}</h4>` + r.dict.rows.map(drow).join('') : '');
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
