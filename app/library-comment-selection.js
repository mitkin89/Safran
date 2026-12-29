// Kommentatorenauswahl: Sprache, gemerkte Auswahl, Schnellauswahl und Namensfilter.
// Jeder Leser besitzt seine eigene Instanz; die Auswahl wird pro Sprache gespeichert.
window.LibraryCommentSelection = (() => {
  'use strict';
  const OWN = ['Urim (KI-Entwurf)', 'Tummim (KI-Entwurf)']; // Safrans eigene Kommentare: immer gewählt, bis man sie abwählt, und ganz oben
  const ownFirst = (a, b) => { const r = n => (OWN.indexOf(n) + OWN.length + 1) % (OWN.length + 1); return r(a) - r(b); };
  function create({ $, $$, CMT_PRIO, renderCmt }) {
    // Umbenannt im Dezember 2026: „Vers für Vers“ heißt Urim, „Wort für Wort“ heißt Tummim; eine gemerkte Auswahl gilt weiter
    try { for (const k of ['cmtSel', 'cmtByLang']) { const v = localStorage.getItem(k); if (v && /(?:Vers für Vers|Wort für Wort) \(KI-Entwurf\)/.test(v)) localStorage.setItem(k, v.replaceAll('Vers für Vers (KI-Entwurf)', 'Urim (KI-Entwurf)').replaceAll('Wort für Wort (KI-Entwurf)', 'Tummim (KI-Entwurf)')); } } catch { /* egal */ }
    let cmtTouched = false, cmtLastChosen = [];
    try { cmtTouched = localStorage.getItem('cmtTouched') === '1'; } catch { /* egal */ }
    // Auswahl der Kommentatoren: steht offen über den Kommentaren und scrollt mit weg; zugeklappt nur auf Wunsch
    let cmtChipsOpen = true;
    try { cmtChipsOpen = localStorage.getItem('cmtAuswahlZu') !== '1'; } catch { /* egal */ }
    let cmtSel = new Set();
    let ownOff = new Set(); // ausdrücklich abgewählte eigene Kommentare, in jeder Sprache
    try { ownOff = new Set(JSON.parse(localStorage.getItem('cmtEigeneAb') || '[]')); } catch { /* egal */ }
    const lang0 = ['en', 'de', 'he'].includes(window.I18N?.lang) ? window.I18N.lang : 'en'; // am Anfang die Sprache der Oberfläche
    let cmtLang = lang0;
    try { cmtSel = new Set(JSON.parse(localStorage.getItem('cmtSel') || '[]')); cmtLang = localStorage.getItem('cmtLang') || lang0; } catch { /* egal */ }
    if (!['en', 'de', 'he'].includes(cmtLang)) cmtLang = lang0;
    $('#cmtLang').value = cmtLang;
    // „Alle“ ist jetzt ein eigener Zustand (früher bedeutete eine leere Auswahl „alle“); ältere Einstellungen werden übernommen
    let cmtAll = false;
    try { const a = localStorage.getItem('cmtAll'); cmtAll = a === '1' || (a == null && cmtTouched && cmtSel.size === 0); } catch { /* egal */ }
    let cmtFilterV = '', cmtAvailNames = [];
    // Die Kommentar-Auswahl wird pro Sprache gemerkt (z. B. Deutsch: Hirsch, Englisch: etwas anderes) und beim Umschalten der Sprache wiederhergestellt
    let cmtByLang = {};
    try { cmtByLang = JSON.parse(localStorage.getItem('cmtByLang') || '{}') || {}; } catch { cmtByLang = {}; }
    if (!cmtByLang[cmtLang]) cmtByLang[cmtLang] = { sel: [...cmtSel], all: cmtAll, touched: cmtTouched }; // bisherige Einstellung gilt für die zuletzt benutzte Sprache
    else { const s0 = cmtByLang[cmtLang]; cmtSel = new Set(s0.sel || []); cmtAll = !!s0.all; cmtTouched = !!s0.touched; }
    const saveCmt = () => { try {
      cmtByLang[cmtLang] = { sel: [...cmtSel], all: cmtAll, touched: cmtTouched };
      localStorage.setItem('cmtByLang', JSON.stringify(cmtByLang));
      localStorage.setItem('cmtSel', JSON.stringify([...cmtSel])); localStorage.setItem('cmtLang', cmtLang); localStorage.setItem('cmtAll', cmtAll ? '1' : '0'); localStorage.setItem('cmtEigeneAb', JSON.stringify([...ownOff]));
    } catch { /* egal */ } };
    $('#cmtLang').onchange = () => {
      saveCmt(); // Auswahl der bisherigen Sprache sichern
      cmtLang = $('#cmtLang').value;
      const s0 = cmtByLang[cmtLang] || { sel: [], all: false, touched: false };
      cmtSel = new Set(s0.sel || []); cmtAll = !!s0.all; cmtTouched = !!s0.touched; cmtLastChosen = [];
      saveCmt(); renderCmt();
    };
    const chipsAway = () => { const c = $('#cmtChips'), p = $('#cmtPanel'); return !c.hidden && c.offsetHeight > 0 && p.scrollTop > c.offsetHeight - 12; }; // offen, aber weggescrollt
    const markSum = () => { const b = $('#cmtSum'), open = cmtChipsOpen && !chipsAway(), s = b.textContent.replace(/[▴▾]$/, open ? '▴' : '▾'); if (s !== b.textContent) b.textContent = s; b.setAttribute('aria-expanded', String(open)); };
    $('#cmtPanel').addEventListener('scroll', markSum, { passive: true });
    $('#cmtSum').onclick = () => {
      if (cmtChipsOpen && chipsAway()) { $('#cmtPanel').scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
      cmtChipsOpen = !cmtChipsOpen; if (cmtChipsOpen) $('#cmtPanel').scrollTop = 0;
      try { localStorage.setItem('cmtAuswahlZu', cmtChipsOpen ? '0' : '1'); } catch { /* egal */ }
      renderCmt();
    };
    $('#cmtChips').addEventListener('click', e => {
      const c = e.target.closest('.chip');
      if (!c || c.classList.contains('off')) return;
      const n = c.dataset.n;
      cmtTouch();
      if (cmtAll) { cmtAll = false; cmtSel = new Set(cmtAvailNames); }
      if (selected().has(n)) { cmtSel.delete(n); if (OWN.includes(n)) ownOff.add(n); } else { cmtSel.add(n); ownOff.delete(n); }
      saveCmt(); renderCmt();
    });
    const selected = () => new Set([...OWN.filter(n => !ownOff.has(n)), ...cmtSel]);
    function cmtTouch() { if (!cmtTouched) { cmtTouched = true; cmtSel = new Set(cmtLastChosen); try { localStorage.setItem('cmtTouched', '1'); } catch { /* egal */ } } }
    // Schnellauswahl: Alle / Keine / Klassische; Filterfeld für die Namen
    $('#cmtChips').addEventListener('click', e => {
      const q = e.target.closest('button[data-q]');
      if (!q) return;
      cmtTouch(); ownOff = new Set(q.dataset.q === 'all' ? [] : OWN); // „Keine“ und „Klassische“ wählen auch die eigenen ab
      if (q.dataset.q === 'all') { cmtAll = true; cmtSel = new Set(); }
      else if (q.dataset.q === 'none') { cmtAll = false; cmtSel = new Set(); }
      else { cmtAll = false; cmtSel = new Set(cmtAvailNames.filter(n => CMT_PRIO.includes(n))); }
      saveCmt(); renderCmt();
    });
    const applyCmtFilter = () => {
      const f = cmtFilterV.trim().toLowerCase();
      $$('#cmtChips .chip').forEach(c => { c.hidden = !!f && !c.dataset.n.toLowerCase().includes(f); });
    };
    $('#cmtChips').addEventListener('input', e => { if (e.target.id === 'cmtFilter') { cmtFilterV = e.target.value; applyCmtFilter(); } });

    return {
      get touched() { return cmtTouched; },
      get lang() { return cmtLang; },
      get all() { return cmtAll; },
      get selected() { return selected(); }, own: OWN,
      get chipsOpen() { return cmtChipsOpen; }, chipsAway,
      get filter() { return cmtFilterV; },
      get lastChosen() { return cmtLastChosen; },
      set lastChosen(names) { cmtLastChosen = names; },
      get availableNames() { return cmtAvailNames; },
      set availableNames(names) { cmtAvailNames = names; },
      // andere Sprache nur für diese Sitzung (geteilter Link), ohne die Wahl zu merken
      useLang(l) { const s0 = cmtByLang[l] || { sel: [], all: false, touched: false }; cmtLang = l; $('#cmtLang').value = l; cmtSel = new Set(s0.sel || []); cmtAll = !!s0.all; cmtTouched = !!s0.touched; cmtLastChosen = []; },
      applyFilter: applyCmtFilter,
    };
  }
  return { create, ownFirst };
})();
