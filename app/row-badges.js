// Randmarken am Versrand (.row .lab): eine gemeinsame Stelle zum Setzen und Entfernen,
// damit Talmud-, Tosefta-, Inschriften- und ANET-Marken gleich gebaut sind und sich nicht gegenseitig löschen.
// Läuft als <script> (window.RowBadge); ohne DOM nur die HTML-Erzeugung (Tests).
(function () {
'use strict';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// { cls, text, tip, aria, button, attrs: { 'data-ref': … } } -> HTML
function html(o) {
  const tag = o.button ? 'button' : 'span', attrs = Object.entries(o.attrs || {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
  return `<${tag}${o.button ? ' type="button"' : ''} class="${esc(o.cls)}"${o.dir ? ` dir="${esc(o.dir)}"` : ''}${attrs}${o.tip ? ` title="${esc(o.tip)}"` : ''}${o.aria ? ` aria-label="${esc(o.aria)}"` : ''}>${esc(o.text)}</${tag}>`;
}
// Marke an eine Zeile hängen (am Ende des Versrands)
function add(row, o) { const lab = row && row.querySelector('.lab'); if (!lab) return null; lab.insertAdjacentHTML('beforeend', html(o)); return lab.lastElementChild; }
// alle Marken einer Klasse entfernen (in einer Zeile oder in allen übergebenen Zeilen); nur genau diese Klasse
function clear(rows, cls) { for (const r of [].concat(rows || [])) r.querySelectorAll('.lab .' + cls).forEach(x => x.remove()); }
const api = { html, add, clear };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.RowBadge = api;
})();
