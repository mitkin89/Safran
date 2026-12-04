// Wortkarte: biblischer Personenname auf beschrifteten Fundstücken der Eisenzeit II (onomasticon.net, M. R. Golub).
// Nur Fakten je Fundstück (Objektart, Fundort, politische Einheit, Literatur); Daten lazy aus onomasticon-data.js.
window.LibraryOnomasticon = (() => {
'use strict';
let loading = null;
const data = () => window.ONOMASTICON || null;
function load() {
  if (data()) return Promise.resolve(data());
  return loading ||= new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'onomasticon-data.js'; s.onload = () => ok(data()); s.onerror = e => { loading = null; fail(e); }; document.head.appendChild(s); });
}
const cons = s => String(s || '').replace(/[֑-ׇ]/g, '');
const TYPE = { ostracon: 'Ostrakon', 'stamped jar': 'Krugstempel', bulla: 'Bulle', seal: 'Siegel', 'inscribed jar': 'Beschrifteter Krug', inscription: 'Inschrift', papyrus: 'Papyrus' };
const UNIT = { Judah: 'Juda', Israel: 'Israel', Ammon: 'Ammon', Philistia: 'Philistäa', Edom: 'Edom', Moab: 'Moab', Phoenicia: 'Phönizien', Aram: 'Aram' };
const NOT_PERSON = /^(?:Gilgal|Tyre|Salem|Jabneh|Edom|Egypt\w*|Sheol|Shᵉ’ōl)\b|(?:ites?|ians?)\b/;
// Treffer für ein vokalisiertes Lemma: genau gleiche Konsonanten, sonst Schreibvariante -יה/-יהו bzw. יהו-/יו-
function lookup(head) {
  const D = data(); if (!D) return null; const c = cons(head); if (!c) return null;
  const alts = [c, c.replace(/יהו$/, 'יה'), c.replace(/יה$/, 'יהו'), c.replace(/^יהו/, 'יו'), c.replace(/^יו/, 'יהו')];
  const out = []; const seen = new Set();
  alts.forEach((n, k) => { if (k && n === c) return; for (const a of D.names[n] || []) if (!seen.has(a)) { seen.add(a); out.push({ id: a, name: n, variant: k > 0 }); } });
  return out;
}
function create(host) {
  const t = (s, ...a) => (window.I18N ? I18N.t(s, ...a) : s), esc = host.esc;
  // Abschnitt für die Wortkarte; null, wenn kein Personenname oder kein Beleg
  async function section(lemmaHead, gloss) {
    // nur Personennamen: Großbuchstabe in der Kurzbedeutung, keine Volks- und Ortsnamen
    if (!lemmaHead || !/^[A-Z]/.test(gloss || '') || NOT_PERSON.test(gloss)) return null;
    try { await load(); } catch { return null; }
    const hits = lookup(lemmaHead); if (!hits || !hits.length) return null;
    const D = data(), sec = document.createElement('section'); sec.className = 'wcSec onomaSec';
    const items = hits.map(h => { const [type, site, unit, bib] = D.art[h.id]; return { ...h, type, site, unit, bib }; });
    const sites = [...new Set(items.map(x => x.site))];
    sec.innerHTML = `<h4>${esc(t('Auf Fundstücken'))} <small><a class="onomaSrc" data-url="https://www.onomasticon.net/" title="${esc(t('Personennamen der Eisenzeit II auf beschrifteten Fundstücken (Mitka R. Golub, Hebrew University)'))}">onomasticon.net</a> · ${esc(t('{} Belege', items.length))}</small>`
      + (sites.some(s => D.sites[s]) ? ` <button type="button" class="onomaMap" title="${esc(t('Fundorte auf der Karte zeigen'))}">🗺</button>` : '') + '</h4>'
      + '<ul class="onomaList">' + items.map(x => `<li><span dir="rtl" lang="he">${esc(x.name)}</span>${x.variant ? ` <small class="muted">(${esc(t('Schreibvariante'))})</small>` : ''} · ${esc(t(TYPE[x.type] || x.type))} · ${esc(x.site)}${x.unit ? ` <small class="muted">(${esc(t(UNIT[x.unit] || x.unit))})</small>` : ''} <small class="muted">· ${esc(x.bib)}</small></li>`).join('') + '</ul>'
      + `<p class="muted onomaNote">${esc(t('Belegt ist der Name, nicht unbedingt dieselbe Person.'))}</p>`;
    sec.querySelector('.onomaSrc').addEventListener('click', e => { e.preventDefault(); window.api?.openExternal?.('https://www.onomasticon.net/'); });
    sec.querySelector('.onomaMap')?.addEventListener('click', () => {
      const by = new Map();
      for (const x of items) { const g = D.sites[x.site]; if (!g) continue; if (!by.has(x.site)) by.set(x.site, { n: x.site, lon: g[0], lat: g[1], texts: [] }); by.get(x.site).texts.push({ id: 'onoma ' + x.id, sig: t(TYPE[x.type] || x.type), title: x.bib }); }
      window.__mapOpenSites?.(cons(lemmaHead) + ' · ' + t('Fundorte'), [...by.values()].map(v => ({ ...v, n: v.n + ' · ' + v.texts.length })));
    });
    return sec;
  }
  return { section, lookup, load };
}
return { create, lookup, load };
})();
