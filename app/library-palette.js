// Befehlspalette (Strg/Cmd+P): Stelle, Buch, hebräisches Wort, Suche und Werkzeuge in einem Feld; „?“ zeigt die Tastenkürzel.
(function () {
'use strict';
function create({ $, esc, jumpTo, inputRef, jumpSearch, openBook, books, openWord, openDict, commands }) {
  const t = (s, ...a) => window.I18N ? I18N.t(s, ...a) : s;
  const mac = /Mac/.test(navigator.platform), mod = mac ? '⌘' : 'Strg';
  const KEYS = [[mod + '+P', 'Befehlspalette'], [mod + '+K', 'Kommentare'], [mod + '+I', 'Alles zu dieser Stelle'], [mod + '+B', 'Seitenleiste ein/aus'],
    [mod + '+F', 'Im Buch suchen'], [mod + '+T', 'Neuer Tab'], [mod + '+W', 'Tab schließen'], [mod + '+⇧+T', 'Geschlossenen Tab wieder öffnen'],
    [mod + '+1 … 9', 'Zu Tab 1 … 9'], [mod + '+⌥+← / →', 'Vorheriger / nächster Tab'], [mod + '+⇧+O', 'Offline-Bibliothek'], ['j / k', 'Nächster / vorheriger Kommentar'],
    ['Doppelklick', 'Wortkarte des Wortes'], ['Rechtsklick', 'Wortkarte, gleiche Form, Suche, Notiz'], ['Esc', 'Fenster oder Leiste schließen'], ['?', 'Diese Übersicht']];
  const dlg = document.createElement('dialog'); dlg.id = 'palDlg'; document.body.append(dlg);
  let items = [], sel = 0, mode = 'pal';
  const heb = q => /[א-ת]/.test(q) && !/\s/.test(q.trim());
  function build(q) {
    const out = [], s = q.trim(), lc = s.toLowerCase();
    if (s) {
      const ref = inputRef(s); if (ref && /\d/.test(ref)) out.push({ icon: '📖', label: t('Zur Stelle: {}', ref), run: () => jumpTo(ref) });
      for (const b of books().filter(b => b.title.toLowerCase().includes(lc) || (b.heTitle || '').includes(s)).slice(0, 6)) out.push({ icon: '📚', label: b.title + (b.heTitle ? ' · ' + b.heTitle : ''), run: () => openBook(b) });
      if (heb(s)) { out.push({ icon: 'א', label: t('Wortkarte: {}', s), run: () => openWord(s) }); out.push({ icon: '📕', label: t('Im Wörterbuch nachschlagen: „{}“', s), run: () => openDict(s) }); }
      out.push({ icon: '🔎', label: t('In der Bibliothek suchen: „{}“', s), run: () => jumpSearch(s) });
    }
    for (const c of commands()) if (!s || t(c.label).toLowerCase().includes(lc)) out.push({ icon: c.icon || '⚙', label: t(c.label), key: c.key, run: c.run });
    out.push(...(!s || t('Tastenkürzel').toLowerCase().includes(lc) ? [{ icon: '⌨', label: t('Tastenkürzel'), key: '?', run: () => keys() }] : []));
    return out.slice(0, 14);
  }
  // Themen kommen aus dem Hauptprozess nach: vor die Suche einfügen, solange die Eingabe dieselbe ist
  async function topics(inp) {
    const v = inp.value, l = await (window.LibraryRegister?.findTopics(v, { max: 3 }) || []); if (!l.length || !inp.isConnected || inp.value !== v) return;
    const at = items.findIndex(x => x.icon === '🔎'), cur = items[sel]; items.splice(at < 0 ? items.length : at, 0, ...l.map(x => ({ icon: '🏷', label: t('Thema') + ': ' + window.LibraryRegister.hitName(x) + (x.he ? ' · ' + x.he : ''), run: () => window.LibraryRegister.openTopic(x.s) })));
    if (sel) sel = Math.max(0, items.indexOf(cur)); render();
  }
  function render() {
    const list = dlg.querySelector('.palList'); if (!list) return;
    list.innerHTML = items.map((x, i) => `<button type="button" class="palItem" role="option" aria-selected="${i === sel}" data-i="${i}"><span class="palIcon">${esc(x.icon)}</span><span>${esc(x.label)}</span>${x.key ? `<kbd>${esc(x.key)}</kbd>` : ''}</button>`).join('') || `<p class="muted">${esc(t('Keine Treffer.'))}</p>`;
    list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }
  function run(i) { const x = items[i]; if (!x) return; dlg.close(); setTimeout(() => x.run(), 0); }
  function open() {
    mode = 'pal'; dlg.innerHTML = `<input class="palIn" type="search" placeholder="${esc(t('Stelle, Buch, Wort oder Befehl …'))}" aria-label="${esc(t('Befehlspalette'))}"><div class="palList" role="listbox"></div><p class="muted palHint">${esc(t('↑↓ wählen · Enter ausführen · Esc schließen'))}</p>`;
    const inp = dlg.querySelector('.palIn'); items = build(''); sel = 0; render();
    inp.addEventListener('input', () => { items = build(inp.value); sel = 0; render(); topics(inp); });
    inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); render(); } else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); render(); } else if (e.key === 'Enter') { e.preventDefault(); run(sel); } });
    dlg.querySelector('.palList').addEventListener('click', e => { const b = e.target.closest('.palItem'); if (b) run(+b.dataset.i); });
    if (!dlg.open) dlg.showModal(); inp.focus();
  }
  function keys() {
    mode = 'keys'; dlg.innerHTML = `<h3>${esc(t('Tastenkürzel'))}</h3><table class="palKeys">${KEYS.map(([k, l]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(t(l))}</td></tr>`).join('')}</table><p><button type="button" class="palClose">${esc(t('Schließen'))}</button></p>`;
    dlg.querySelector('.palClose').onclick = () => dlg.close(); if (!dlg.open) dlg.showModal();
  }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); dlg.close(); } }); // andere Esc-Handler verhindern sonst das Schließen
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && dlg.open) { e.preventDefault(); e.stopImmediatePropagation(); dlg.close(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'p') { e.preventDefault(); open(); }
    else if (e.key === '?' && !typing && !e.metaKey && !e.ctrlKey && !dlg.open) { e.preventDefault(); keys(); }
  }, true);
  return { open, keys };
}
// Esc schließt die Palette vor allen anderen Esc-Handlern (beim Laden registriert, also zuerst an der Reihe)
window.addEventListener('keydown', e => { const d = document.getElementById('palDlg'); if (e.key === 'Escape' && d?.open) { e.preventDefault(); e.stopImmediatePropagation(); d.close(); } }, true);
window.LibraryPalette = { create };
})();
