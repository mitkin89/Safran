// Markierten Lesetext kopieren: nur Verstext mit Versnummer, ohne die Zeichen am Rand (Aufnahme, Lesezeichen, Inschriften …).
window.LibraryCopy = (() => {
  'use strict';
  // parts: [{ label, rel, dir, text }] in der Reihenfolge des Lesetextes; Versnummern nur, wenn mehrere Verse markiert sind
  function rows(parts) {
    const out = [];
    for (const p of parts) { const last = out.at(-1); if (last && last.label === p.label) last.cells.push(p); else out.push({ label: p.label, cells: [p] }); }
    return out;
  }
  function plain(parts) {
    const R = rows(parts), wide = R.some(r => r.cells.length > 1);
    return R.map(r => (R.length > 1 ? r.label + ' ' : '') + r.cells.map(c => c.text).join('\n')).join(wide ? '\n\n' : '\n');
  }
  function html(parts) {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), R = rows(parts);
    return R.map(r => r.cells.map((c, i) => `<p dir="${c.dir === 'rtl' ? 'rtl' : 'ltr'}">${R.length > 1 && !i ? `<sup>${esc(r.label)}</sup> ` : ''}${esc(c.text).replace(/\n/g, '<br>')}</p>`).join('')).join('\n');
  }
  // Markierung nach Versen und Spalten zerlegen; null, wenn sie nicht (nur) im Lesetext liegt
  function read(root) {
    const sel = window.getSelection(); if (!sel?.rangeCount || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0).cloneRange(); if (!root.contains(range.commonAncestorContainer)) return null;
    const cells = [...root.querySelectorAll('.row[data-l] .cell .txt')].filter(t => range.intersectsNode(t)); if (!cells.length) return null;
    const back = [sel.anchorNode, sel.anchorOffset, sel.focusNode, sel.focusOffset], parts = [];
    for (const t of cells) { // je Zelle auswählen und lesen: so bleibt Ausgeblendetes draußen, wie man es sieht
      const r = document.createRange(); r.selectNodeContents(t);
      if (range.compareBoundaryPoints(Range.START_TO_START, r) > 0) r.setStart(range.startContainer, range.startOffset);
      if (range.compareBoundaryPoints(Range.END_TO_END, r) < 0) r.setEnd(range.endContainer, range.endOffset);
      sel.removeAllRanges(); sel.addRange(r); const text = String(sel).trim(), c = t.closest('.cell');
      if (text) parts.push({ label: t.closest('.row').dataset.l, rel: c.dataset.rel || '', dir: c.getAttribute('dir'), text });
    }
    sel.setBaseAndExtent(...back);
    return parts.length ? parts : null;
  }
  function create({ root, t, nameOf }) {
    const write = parts => { const p = navigator.clipboard; (window.ClipboardItem && p.write ? p.write([new ClipboardItem({ 'text/plain': new Blob([plain(parts)], { type: 'text/plain' }), 'text/html': new Blob([html(parts)], { type: 'text/html' }) })]) : Promise.reject()).catch(() => p.writeText(plain(parts))).catch(() => {}); };
    // Cmd/Strg+C; innerhalb eines einzigen Verstextes bleibt das gewöhnliche Kopieren (mit Auszeichnung)
    document.addEventListener('copy', e => {
      if (e.defaultPrevented || e.target.closest?.('input,textarea,[contenteditable]')) return;
      const parts = read(root); if (!parts || parts.length < 2) return;
      e.preventDefault(); e.clipboardData.setData('text/plain', plain(parts)); e.clipboardData.setData('text/html', html(parts));
    });
    // Einträge für das Rechtsklick-Menü: bei mehreren markierten Spalten jede einzeln
    function items(parts) {
      const rels = [...new Set(parts.map(p => p.rel))]; if (rels.length < 2) return [{ icon: 'copy', label: t('Kopieren'), fn: () => write(parts) }];
      return [{ title: t('Kopieren') }, ...rels.map(rel => ({ icon: 'copy', label: nameOf(rel), fn: () => write(parts.filter(p => p.rel === rel)) })), { icon: 'list', label: t('Alles zusammen'), fn: () => write(parts) }, { sep: true }];
    }
    return { read: () => read(root), items, plain };
  }
  return { create, plain, html };
})();
