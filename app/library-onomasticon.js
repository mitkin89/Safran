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
// nur Personennamen: Großbuchstabe in der Kurzbedeutung, keine Volks- und Ortsnamen
const isPerson = gloss => /^[A-Z]/.test(gloss || '') && !NOT_PERSON.test(gloss);
// Fundstücke zu einem Lemma (Daten müssen geladen sein); null, wenn kein Personenname oder kein Beleg
function items(head, gloss) {
  const D = data(); if (!D || !head || !isPerson(gloss)) return null;
  const hits = lookup(head); if (!hits || !hits.length) return null;
  return hits.map(h => { const [type, site, unit, bib] = D.art[h.id]; return { ...h, type, site, unit, bib }; });
}
function create(host) {
  const t = (s, ...a) => (window.I18N ? I18N.t(s, ...a) : s), esc = host.esc, nB = n => t(n === 1 ? '{} Beleg' : '{} Belege', n);
  const srcLink = () => `<a class="onomaSrc" data-url="https://www.onomasticon.net/" title="${esc(t('Personennamen der Eisenzeit II auf beschrifteten Fundstücken (Mitka R. Golub, Hebrew University)'))}">onomasticon.net</a>`;
  const listHtml = its => '<ul class="onomaList">' + its.map(x => `<li><span dir="rtl" lang="he">${esc(x.name)}</span>${x.variant ? ` <small class="muted">(${esc(t('Schreibvariante'))})</small>` : ''} · ${esc(t(TYPE[x.type] || x.type))} · ${esc(x.site)}${x.unit ? ` <small class="muted">(${esc(t(UNIT[x.unit] || x.unit))})</small>` : ''} <small class="muted">· ${esc(x.bib)}</small></li>`).join('') + '</ul>';
  const note = () => `<p class="muted onomaNote">${esc(t('Belegt ist der Name, nicht unbedingt dieselbe Person.'))}</p>`;
  const hasSites = its => its.some(x => data().sites[x.site]);
  // Fundorte auf der Karte; je Fundstück eine Zeile mit Namen, Objektart und Literatur
  function showMap(label, its) {
    const D = data(), by = new Map();
    for (const x of its) { const g = D.sites[x.site]; if (!g) continue; if (!by.has(x.site)) by.set(x.site, { n: x.site, lon: g[0], lat: g[1], texts: [] }); by.get(x.site).texts.push({ id: 'onoma ' + x.id, sig: x.name + ' · ' + t(TYPE[x.type] || x.type), title: x.bib }); }
    window.__mapOpenSites?.(label + ' · ' + t('Fundorte'), [...by.values()].map(v => ({ ...v, n: v.n + ' · ' + v.texts.length })));
  }
  const wireSrc = el => el.querySelectorAll('.onomaSrc').forEach(a => a.addEventListener('click', e => { e.preventDefault(); window.api?.openExternal?.('https://www.onomasticon.net/'); }));
  // Abschnitt für die Wortkarte; null, wenn kein Personenname oder kein Beleg
  async function section(lemmaHead, gloss) {
    if (!lemmaHead || !isPerson(gloss)) return null;
    try { await load(); } catch { return null; }
    const its = items(lemmaHead, gloss); if (!its) return null;
    const sec = document.createElement('section'); sec.className = 'wcSec onomaSec';
    sec.innerHTML = `<h4>${esc(t('Auf Fundstücken'))} <small>${srcLink()} · ${esc(nB(its.length))}</small>`
      + (hasSites(its) ? ` <button type="button" class="onomaMap" title="${esc(t('Fundorte auf der Karte zeigen'))}">🗺</button>` : '') + '</h4>'
      + listHtml(its) + note();
    wireSrc(sec);
    sec.querySelector('.onomaMap')?.addEventListener('click', () => showMap(cons(lemmaHead), its));
    return sec;
  }
  // Block für die ANET-Leiste: alle Personennamen eines Kapitels bzw. Verses (lemmas: [[head, gloss, Anzeige], …]) mit Belegen
  async function block(lemmas) {
    if (!lemmas.some(l => isPerson(l[1]))) return null;
    try { await load(); } catch { return null; }
    const names = []; const seen = new Set();
    for (const [head, gloss, shown] of lemmas) { const c = cons(head); if (seen.has(c)) continue; seen.add(c); const its = items(head, gloss); if (its) names.push({ head, shown, its }); }
    if (!names.length) return null;
    const all = names.flatMap(x => x.its), el = document.createElement('div'); el.className = 'onomaSec anOnoma';
    el.innerHTML = `<h4 class="tuHead">${esc(t('Namen auf Fundstücken'))} <small class="muted">${srcLink()} · ${esc(t('{} Namen · {} Belege', names.length, all.length))}</small>`
      + (hasSites(all) ? ` <button type="button" class="onomaMap" data-k="-1" title="${esc(t('Fundorte auf der Karte zeigen'))}">🗺</button>` : '') + '</h4>'
      + names.map((x, k) => `<details class="onomaName"><summary><span dir="rtl" lang="he">${esc(x.head)}</span> ${esc(x.shown)} <small class="muted">· ${esc(nB(x.its.length))}</small>${hasSites(x.its) ? ` <button type="button" class="onomaMap" data-k="${k}" title="${esc(t('Fundorte auf der Karte zeigen'))}">🗺</button>` : ''}</summary>${listHtml(x.its)}</details>`).join('')
      + note();
    wireSrc(el);
    el.querySelectorAll('.onomaMap').forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const k = +b.dataset.k; k < 0 ? showMap(t('Namen auf Fundstücken'), all) : showMap(cons(names[k].head), names[k].its); }));
    return el;
  }
  return { section, block, lookup, load };
}
return { create, lookup, load, isPerson };
})();
