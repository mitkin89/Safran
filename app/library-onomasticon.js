// Wortkarte: biblischer Personenname auf beschrifteten Fundstücken der Eisenzeit II (onomasticon.net, M. R. Golub).
// Nur Fakten je Fundstück (Objektart, Fundort, politische Einheit, Literatur); Daten lazy aus onomasticon-data.js.
window.LibraryOnomasticon = (() => {
'use strict';
let loading = null;
const data = () => window.ONOMASTICON || null;
function load() {
  if (data()) return Promise.resolve(data());
  return loading ||= window.loadScript('onomasticon-data.js', data).then(data, e => { loading = null; throw e; });
}
let rLoading = null;
const rdata = () => window.RICHELLE || null;
function loadR() {
  if (rdata()) return Promise.resolve(rdata());
  return rLoading ||= window.loadScript('richelle-data.js', rdata).then(rdata, e => { rLoading = null; throw e; });
}
let dLoading = null;
const ddata = () => window.DAHPN || null;
function loadD() {
  if (ddata()) return Promise.resolve(ddata());
  return dLoading ||= window.loadScript('dahpn-data.js', ddata).then(ddata, e => { dLoading = null; throw e; });
}
// Kommentare (Begründung der Deutung), getrennt und erst für die Namensdeutung geladen
let cLoading = null;
const cdata = () => window.DAHPN_COMMENTS || null;
function loadC() {
  if (cdata()) return Promise.resolve(cdata());
  return cLoading ||= window.loadScript('dahpn-comments.js', cdata).then(cdata, e => { cLoading = null; throw e; });
}
const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const dkey = c => c.replace(/[ךםןףץ]/g, x => FIN[x]);
// Übersetzung des Namens nach DAHPN: zuerst die inschriftliche, sonst die biblische Analyse
const dahpnGloss = c => { const D = ddata(); if (!D) return ''; const k = dkey(c), e = (D.e[k] || D.b[k] || [])[0]; return e ? e[2] : ''; };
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
  const R = rdata();
  const out = hits.map(h => { const [type, site, unit, bib] = D.art[h.id]; return { ...h, type, site, unit, bib, rich: (R?.art[h.id + '|' + h.name] || []).map(i => R.e[i]) }; });
  return out.sort((a, b) => (b.rich.length ? 1 : 0) - (a.rich.length ? 1 : 0));
}
function create(host) {
  const t = (s, ...a) => (window.I18N ? I18N.t(s, ...a) : s), esc = host.esc, nB = n => t(n === 1 ? '{} Beleg' : '{} Belege', n);
  const srcLink = () => `<a class="onomaSrc" data-url="https://www.onomasticon.net/" title="${esc(t('Personennamen der Eisenzeit II auf beschrifteten Fundstücken (Mitka R. Golub, Hebrew University)'))}">onomasticon.net</a>`;
  const listHtml = its => '<ul class="onomaList">' + its.map(x => `<li><span dir="rtl" lang="he">${esc(x.name)}</span>${x.variant ? ` <small class="muted">(${esc(t('Schreibvariante'))})</small>` : ''}${dahpnGloss(x.name) ? ` <small class="muted dahpnGl" title="${esc(t('Deutung nach DAHPN'))}">„${esc(dahpnGloss(x.name))}“</small>` : ''} · ${esc(t(TYPE[x.type] || x.type))} · ${esc(x.site)}${x.unit ? ` <small class="muted">(${esc(t(UNIT[x.unit] || x.unit))})</small>` : ''} <small class="muted">· ${esc(x.bib)}</small>${(x.rich || []).map(richLine).join('')}</li>`).join('') + '</ul>';
  // Bibelstelle als Link: „Jer 36,10“ (de) bzw. „Jeremiah 36:10“
  const bookName = b => (I18N.lang === 'de' && window.Refs?.deNames ? (window.Refs.deNames(b).split(' / ')[0] || b) : b);
  const vs = (v1, v2) => !v1 ? '' : v2 > v1 ? v1 + '–' + v2 : String(v1);
  const refLink = ([b, c, v1, v2]) => `<a class="onomaRef" data-ref="${esc(b + ' ' + c + (v1 ? ':' + v1 : ''))}">${esc(bookName(b) + ' ' + c + (v1 ? (I18N.lang === 'de' ? ',' : ':') + vs(v1, v2) : ''))}</a>`;
  const RICH = () => { const r = rdata()?.src; return r ? `${r.au}, ${r.t} (${r.s}), ${r.y}` : ''; };
  const ST = { id: 'gleichgesetzt mit', erw: 'Gleichsetzung erwogen:' };
  const richCite = e => `<abbr title="${esc(RICH())}">Richelle</abbr> ${esc(t('S. {}', e.p))}`;
  const richLine = e => `<div class="onomaRich">${richCite(e)}: ${esc(t(ST[e.st]))} ${esc(e.who)}${e.refs.length ? ` (${e.refs.map(refLink).join('; ')})` : ''}</div>`;
  const wireRefs = el => el.addEventListener('click', e => { const a = e.target.closest('a.onomaRef[data-ref]'); if (!a) return; e.preventDefault(); e.stopPropagation(); host.jumpTo?.(a.dataset.ref, e.metaKey || e.ctrlKey); });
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
    try { await load(); await Promise.all([loadR().catch(() => null), loadD().catch(() => null)]); } catch { return null; }
    const its = items(lemmaHead, gloss); if (!its) return null;
    const sec = document.createElement('section'); sec.className = 'wcSec onomaSec';
    sec.innerHTML = `<h4>${esc(t('Auf Fundstücken'))} <small>${srcLink()} · ${esc(nB(its.length))}</small>`
      + (hasSites(its) ? ` <button type="button" class="onomaMap" title="${esc(t('Fundorte auf der Karte zeigen'))}">🗺</button>` : '') + '</h4>'
      + listHtml(its) + note();
    wireSrc(sec); wireRefs(sec);
    sec.querySelector('.onomaMap')?.addEventListener('click', () => showMap(cons(lemmaHead), its));
    return sec;
  }
  // Block für die ANET-Leiste: alle Personennamen eines Kapitels bzw. Verses (lemmas: [[head, gloss, Anzeige], …]) mit Belegen
  // m: Suchfilter der Leiste (Text → bool) oder null
  const itemHay = x => [x.name, x.type, t(TYPE[x.type] || x.type), x.site, x.unit, t(UNIT[x.unit] || x.unit), x.bib, dahpnGloss(x.name), ...(x.rich || []).flatMap(e => [e.who, 'Richelle'])].join(' ');
  async function block(lemmas, m, openAll) {
    if (!lemmas.some(l => isPerson(l[1]))) return null;
    try { await load(); await Promise.all([loadR().catch(() => null), loadD().catch(() => null)]); } catch { return null; }
    const names = []; const seen = new Set();
    for (const [head, gloss, shown] of lemmas) { const c = cons(head); if (seen.has(c)) continue; seen.add(c); let its = items(head, gloss); if (!its) continue;
      if (m && !m([head, c, shown, dahpnGloss(c)].join(' '))) its = its.filter(x => m(itemHay(x)));
      if (its.length) names.push({ head, shown, its, open: !!m || !!openAll }); }
    if (!names.length) return null;
    const all = names.flatMap(x => x.its), el = document.createElement('div'); el.className = 'onomaSec anOnoma';
    el.innerHTML = `<h4 class="tuHead">${esc(t('Namen auf Fundstücken'))} <small class="muted">${srcLink()} · ${esc(t('{} Namen · {} Belege', names.length, all.length))}</small>`
      + (hasSites(all) ? ` <button type="button" class="onomaMap" data-k="-1" title="${esc(t('Fundorte auf der Karte zeigen'))}">🗺</button>` : '') + '</h4>'
      + names.map((x, k) => `<details class="onomaName"${x.open ? ' open' : ''}><summary><span dir="rtl" lang="he">${esc(x.head)}</span> ${esc(x.shown)}${dahpnGloss(cons(x.head)) ? ` <small class="muted dahpnGl" title="${esc(t('Deutung nach DAHPN'))}">„${esc(dahpnGloss(cons(x.head)))}“</small>` : ''} <small class="muted">· ${esc(nB(x.its.length))}</small>${hasSites(x.its) ? ` <button type="button" class="onomaMap" data-k="${k}" title="${esc(t('Fundorte auf der Karte zeigen'))}">🗺</button>` : ''}</summary>${listHtml(x.its)}</details>`).join('')
      + note();
    wireSrc(el); wireRefs(el);
    el.querySelectorAll('.onomaMap').forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const k = +b.dataset.k; k < 0 ? showMap(t('Namen auf Fundstücken'), all) : showMap(cons(names[k].head), names[k].its); }));
    return el;
  }
  const richHay = e => [e.obj, e.sig, e.site, e.k, e.who, e.p, 'Richelle', ...e.refs.map(([b, c, v1, v2]) => b + ' ' + bookName(b) + ' ' + c + (v1 ? ':' + v1 + ' ' + c + ',' + v1 : ''))].join(' ');
  const richRow = (e, head, also) => `<div class="anE richE"><div class="anH">${head}<span>${e.st === 'par' ? esc(e.k) : esc(t(ST[e.st])) + ' <b>' + esc(e.who) + '</b>'}</span></div>`
    + `<div class="anT">${esc(e.obj)}${e.sig ? ` <small class="muted">${esc(e.sig)}</small>` : ''}${e.site ? ` <small class="muted">· ${esc(e.site)}</small>` : ''}</div>`
    + `<div class="anW muted">${richCite(e)}${also.length ? ' · ' + (head ? esc(t('auch:')) + ' ' : '') + also.map(refLink).join('; ') : ''}</div></div>`;
  const richHead = (n, label) => `<h4 class="tuHead">${esc(t('Althebräische Inschriften'))} <small class="muted"><abbr title="${esc(RICH())}">Richelle 2025</abbr> · ${esc(t(n === 1 ? '{} Eintrag' : '{} Einträge', n))}${label ? ' · ' + esc(label) : ''}</small></h4>`;
  // Block für die ANET-Leiste: Richelles Verweise zwischen Inschrift und Bibelstelle in diesem Kapitel (v: nur dieser Vers; m: Suchfilter)
  async function richelle(key, v, m) {
    let R; try { R = await loadR(); } catch { return null; }
    const hits = (R?.ch[key] || []).filter(([, a, b]) => v == null || a === 0 || (a <= v && v <= b));
    const seen = new Set(), rows = [];
    for (const [i, a, b] of hits.sort((x, y) => x[1] - y[1])) { if (seen.has(i)) continue; seen.add(i); if (!m || m(richHay(R.e[i]))) rows.push([R.e[i], a, b]); }
    if (!rows.length) return null;
    const el = document.createElement('div'); el.className = 'onomaSec anRich';
    el.innerHTML = richHead(rows.length) + rows.map(([e, a, b]) => richRow(e, `<span class="anVs">${a ? `<a class="onomaRef" data-ref="${esc(key + ':' + a)}">${esc(vs(a, b))}</a>` : esc(t('ganzes Kapitel'))}</span>`, e.refs.length > 1 ? e.refs.filter(r => !(r[0] + ' ' + r[1] === key && r[2] === a)) : [])).join('');
    wireRefs(el);
    return el;
  }
  // Katalogsuche: alle Einträge Richelles, die zur Suche passen, mit ihren Bibelstellen
  async function richelleSearch(m) {
    let R; try { R = await loadR(); } catch { return null; }
    const rows = (R?.e || []).filter(e => m(richHay(e)));
    if (!rows.length) return null;
    const el = document.createElement('div'); el.className = 'onomaSec anRich anRichCat';
    el.innerHTML = richHead(rows.length) + rows.map(e => richRow(e, '', e.refs)).join('');
    wireRefs(el);
    return el;
  }
  // Wortkarte: Namensdeutung nach DAHPN (biblische Analyse; gleiche Konsonanten, Schlussformen gleich)
  const DURL = id => `https://www.dahpn.gwi.uni-muenchen.de/name/?id=${id}&type=bib&db=261`;
  // Bibelstellen im Kommentar („Gen 25,26“) verlinken; der Kommentar ist beim Bauen auf wenige Tags bereinigt
  const link = h => { try { return window.AutoRef ? window.AutoRef.link(h, { last: '' }) : h; } catch { return h; } };
  async function dahpn(lemmaHead, gloss) {
    if (!lemmaHead || !isPerson(gloss)) return null;
    let D, C = null; try { [D, C] = await Promise.all([loadD(), loadC().catch(() => null)]); } catch { return null; }
    const es = D?.b[dkey(cons(lemmaHead))]; if (!es || !es.length) return null;
    const sec = document.createElement('section'); sec.className = 'wcSec dahpnSec';
    // Kopfzeile: Form, Umschrift, Übersetzung; darunter ein zweispaltiges Raster (Bezeichnung | Wert); Belegzahl nur im Tooltip des ↗
    const cell = (lab, v) => v ? `<span class="muted">${esc(t(lab))}</span><span>${v}</span>` : '';
    sec.innerHTML = `<h4>${esc(t('Namensdeutung'))}<span class="wcSrc"><a class="dahpnSrc" data-url="https://www.dahpn.gwi.uni-muenchen.de/" title="${esc(t('Datenbank „Althebräische Personennamen“ (LMU München), CC BY-SA 4.0'))}">DAHPN</a></span></h4>`
      + es.map(([form, tr, ue, sem, str, bas, wur, wkl, lxx, vg, dist, sex, id]) => `<div class="dahpnE">`
        + `<div class="dahpnHead"><span dir="rtl" lang="he">${esc(form)}</span>${tr ? ` <i>${esc(tr)}</i>` : ''}${ue ? ` · <b>„${esc(ue)}“</b>` : ''}${id ? ` <a class="dahpnSrc" data-url="${esc(DURL(id))}" title="${esc(t('Artikel bei DAHPN') + (dist ? ' · ' + dist.split(':')[0] : ''))}">↗</a>` : ''}</div>`
        + `<div class="dahpnGrid">${[cell('Bedeutungsfeld', esc(sem)), cell('Bau', esc([str, sex === 'f' ? t('weiblich') : ''].filter(Boolean).join(', '))), cell('Basis', esc(bas)), cell('Wurzel', esc([wur, wkl].filter(Boolean).join(', '))), cell('LXX', esc(lxx)), cell('Vulgata', esc(vg))].join('')}</div>`
        + (C?.b?.[id] ? `<details class="dahpnKom"><summary>${esc(t('Begründung der Deutung'))}</summary><div class="dahpnKomT">${link(C.b[id])}</div></details>` : '')
        + `</div>`).join('')
      + `<p class="muted onomaNote">${esc(t('Quelle: DAHPN (LMU München), CC BY-SA 4.0'))}</p>`;
    const ue0 = es.find(e => e[2]); if (ue0) { sec.dataset.meaning = ue0[2]; sec.dataset.he = ue0[0]; }
    sec.querySelectorAll('.dahpnSrc').forEach(a => a.addEventListener('click', e => { e.preventDefault(); window.api?.openExternal?.(a.dataset.url); }));
    sec.addEventListener('click', e => { const a = e.target.closest('a.aref[data-sref]'); if (!a) return; e.preventDefault(); e.stopPropagation(); host.jumpTo?.(a.dataset.sref, e.metaKey || e.ctrlKey); });
    return sec;
  }
  return { section, block, richelle, richelleSearch, dahpn, lookup, load };
}
return { create, lookup, load, isPerson };
})();
