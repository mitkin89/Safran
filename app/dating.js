// Datierungstexte („3.–2. Jh. v.“, „um 1225/20–1215 v.“, „1. Jh. v.–1. Jh.“) als Jahresspanne [von, bis]
// (vor der Zeitenwende negativ, ohne Jahr 0). Was sich nicht eindeutig umrechnen lässt („Neues Reich“,
// „19. Dynastie“, „vor 70“), ergibt null – es wird nichts geraten.
// Läuft in Node (Tests) und als <script> (window.Dating).
(function () {
'use strict';
const BCE = /\bv\.(?!\s*d\.)|\bv\.\s*d\.\s*Z\./;
// ein Glied ohne Bereichsstrich: „spätes 9. Jh. v.“, „um 1225/20 v.“, „2. Hälfte 4. Jh.“, „1. Jt. v.“
function one(s, bce) {
  s = s.replace(/\(\?\)|\?/g, '').replace(/\b(?:um|ca\.|etwa|circa)\s+/g, '').replace(/\bv\.(?:\s*d\.\s*Z\.)?/g, '').replace(/\bn\.(?:\s*d\.\s*Z\.)?/g, '').trim();
  let m;
  const sign = y => bce ? -y : y;
  const span = (a, b) => (a <= b ? [a, b] : [b, a]);
  if ((m = s.match(/^(?:(früh\w*|Anfang(?:\s+des)?|Mitte(?:\s+des)?|spät\w*|Ende(?:\s+des)?|([12])\.\s*Hälfte(?:\s+des)?)\s+)?(\d{1,2})\.\s*(Jh|Jt)\.?$/))) {
    const n = +m[3], size = m[4] === 'Jt' ? 1000 : 100;
    // Jahrhundert n: v. = −n·100 … −(n−1)·100−1, n. = (n−1)·100+1 … n·100 (als fortlaufende Zahl von früh nach spät)
    const lo = bce ? -n * size : (n - 1) * size + 1, hi = bce ? -(n - 1) * size - 1 : n * size;
    const len = hi - lo + 1, part = (f, t) => [Math.round(lo + len * f), Math.round(lo + len * t) - 1];
    const mod = m[1] || '';
    if (m[2] === '1') return part(0, .5);
    if (m[2] === '2') return part(.5, 1);
    if (/^früh|^Anfang/.test(mod)) return part(0, .3);
    if (/^Mitte/.test(mod)) return part(.35, .65);
    if (/^spät|^Ende/.test(mod)) return part(.7, 1);
    return [lo, hi];
  }
  // Jahr, auch „1225/20“ oder „279/78“ (Doppeljahr bzw. unsicher zwischen beiden)
  if ((m = s.match(/^(\d{1,4})(?:\/(\d{1,4}))?$/))) {
    const a = +m[1]; let b = a;
    if (m[2]) { const t = m[2]; b = +(m[1].slice(0, m[1].length - t.length) + t); }
    return span(sign(a), sign(b));
  }
  return null;
}
function parse(text) {
  let s = String(text || '').trim().replace(/\bAnf\.\s*/g, 'Anfang ');
  if (!s || /\bvor\b|\bnach\b|\bab\b|oder später|\bJahr\s+\d/.test(s)) return null;
  // Zusatz in Klammern bzw. nach Komma: Hauptangabe zuerst („… (30 v.?)“ ist nur eine engere Vermutung), sonst die Zahl darin
  // („Ramessidenzeit (um 1292–1070 v.)“, „Ende des Neuen Reiches, um 1100 v.“)
  const par = s.match(/^(.*?)\s*\(([^()]*\d[^()]*)\)\s*$/) || s.match(/^([^,]*?),\s*(.*\d.*)$/);
  if (par) return parse(par[1]) || parse(par[2]);
  if (/Dynastie|Reich|Zeit\b|zeit\b|Periode/.test(s)) return null;
  // „2./1. Jh. v.“, „spätes 3./frühes 2. Jh. v.“: Schrägstrich zwischen Jahrhunderten wie ein Bereich
  s = s.replace(/(\d{1,2})\.\/(?=(?:\D{0,12}\s)?\d{1,2}\.\s*J[ht]\.)/g, '$1.–');
  // „2. oder 1. Jh. v.“: die erste Zahl bekommt die Einheit der zweiten
  s = s.replace(/^(\d{1,2})\.\s+oder\s+(\d{1,2}\.\s*(J[ht])\..*)$/, (_, a, rest, u) => a + '.–' + rest);
  // „A oder B“: beide Möglichkeiten zusammen
  if (/\soder\s/.test(s)) { const xs = s.split(/\s+oder\s+/).map(parse); if (xs.some(x => !x)) return null; return [Math.min(...xs.map(x => x[0])), Math.max(...xs.map(x => x[1]))]; }
  const parts = s.split(/\s*[–—]\s*|(?<=\d)\s*-\s*(?=\d|\w)/);
  if (parts.length > 2) return null;
  const right = parts[parts.length - 1], rightBce = BCE.test(right);
  if (parts.length === 1) return one(s, rightBce);
  const left = parts[0];
  // „1. Jh. v.–1. Jh.“: links v., rechts n.; „3.–2. Jh. v.“ / „180–30 v.“: v. gilt für beide; „2.–5. Jh.“: beide n.
  const leftBce = BCE.test(left) || (rightBce && !/\bn\./.test(left));
  let l = one(left, leftBce), r = one(right, rightBce);
  if (!l && /^\D*\d{1,2}\.?$/.test(left.replace(/\(\?\)/g, '').trim())) l = one(left.replace(/\.?\s*$/, '.') + ' ' + (right.match(/(Jh|Jt)\./) || ['Jh.'])[0], leftBce); // „3.–2. Jh.“
  if (!l || !r) return null;
  const lo = Math.min(l[0], r[0]), hi = Math.max(l[1], r[1]);
  return hi - lo > 5000 ? null : [lo, hi];
}
// [von, bis] lesbar („−900 bis −801“) – für Tests und Anzeigen
const fmt = r => r ? r.map(y => (y < 0 ? '−' + -y : String(y))).join(' bis ') : '';
const api = { parse, fmt };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.Dating = api;
})();
