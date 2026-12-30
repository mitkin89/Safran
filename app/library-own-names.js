// Urim und Tummim: in Dateien, Links und Einstellungen heißen sie „… (KI-Entwurf)“, angezeigt wird überall „… (KI aus Büchern)“.
// Nur die Anzeige ändert sich: Schlüssel (data-*, Titel im Speicher, geteilte Links) bleiben, wie sie sind.
window.OwnNames = (() => {
  'use strict';
  const KEY = 'KI-Entwurf', l = window.I18N?.lang, NAMES = { de: 'KI aus Büchern', en: 'AI, from books', he: 'בינה מלאכותית, מתוך ספרים' }, NEW = NAMES[l] || NAMES.de, ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  const SEL = ATTRS.map(a => `[${a}*="${KEY}"]`).join(',');
  const show = s => String(s).split(`(${KEY})`).join(`(${NEW})`), real = s => Object.values(NAMES).reduce((x, n) => x.split(`(${n})`).join(`(${KEY})`), String(s)); // auch aus einer anderen Sprache eingefügt;
  const text = n => { if (n.data.includes(KEY) && !n.parentElement?.closest('script,style,textarea')) { const s = show(n.data); if (s !== n.data) n.data = s; } }; // nur bei echter Änderung schreiben, sonst meldet der Beobachter unten endlos
  const attrs = el => { for (const a of ATTRS) { const v = el.getAttribute(a); if (v && v.includes(KEY)) { const s = show(v); if (s !== v) el.setAttribute(a, s); } } };
  function walk(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1) return;
    attrs(n); if (n.firstElementChild) for (const e of n.querySelectorAll(SEL)) attrs(e);
    if (!n.textContent.includes(KEY)) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) text(t);
  }
  const start = () => {
    walk(document.documentElement);
    new MutationObserver(list => { for (const m of list) { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'attributes') attrs(m.target); else text(m.target); } })
      .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  if (typeof document !== 'undefined') { if (document.body) start(); else document.addEventListener('DOMContentLoaded', start); }
  return { show, real };
})();
