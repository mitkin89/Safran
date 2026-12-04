// Inschriften zur Stelle: rabbinische Stellen, die die Inschriften-Corpora selbst nennen –
// CIIP I–V (Corpus Inscriptionum Iudaeae/Palaestinae, aus den Kommentaren und Einleitungen) und
// JIGRE (Horbury/Noy, Jewish Inscriptions of Graeco-Roman Egypt, Register „Hebrew and Aramaic“).
// Nur Verweisdaten (Nummer, Titel, Fundort, Seite); Daten: inscr-data.js (lazy).
window.LibraryInscr = (() => {
'use strict';
const SRC = 'inscr-data.js';
const TG_BOOK = /^(?:Onkelos |Targum Jonathan on |Aramaic Targum to |Targum of )/; // Targum-Stellen (Sefaria-Titel) gehören zum Bibelvers
let loading = null, idx = null;
const data = () => window.INSCR_DATA || null;
function load() {
  if (data() && window.INSCR_SOURCES) return Promise.resolve(data());
  const script = (src, ready) => window.loadScript(src, ready); // gemeinsamer Nachlader (load-script.js)
  if (!loading) loading = Promise.all([script(SRC, data), script('inscr-sources.js', () => window.INSCR_SOURCES)]).then(data);
  return loading;
}
function onlineSources(id) {
  const x = data()?.ins[id], sources = window.INSCR_SOURCES;
  if (!x || !sources) return [];
  const key = x.c + (x.vol ? ' ' + x.vol : ''), volume = sources.editions[key];
  return [...(sources.entries[id] || []), ...(volume ? [volume] : [])];
}
// „Tosefta Kippurim (Lieberman)“ und „Tosefta Kippurim“ sind dasselbe Werk
const normBook = t => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
// Verweis zerlegen: „Mishnah Sukkah 5:5“ -> { book, a: '5', b: 5, b2: 5 }, „Shabbat 35b“ -> { book, a: '35b' }, „Jerusalem Talmud Yoma 8:7“ -> { book, a: '8:7', jt: true }
// Abschnitt eines mehrstufigen Werks ohne Kapitelzählung („Kedoshim › Chapter 11“ in Sifra, „Petichta“ in Echa Rabba): Schlüssel = Abschnittsname
const nodeKey = s => s && Array.isArray(s.path) && s.path.length && s.path.every(x => typeof x === 'string') ? String(s.label).toLowerCase() : null;
// „Sifra, Kedoshim, Chapter 11:8“ -> Buch „Sifra“, Abschnitt „kedoshim › chapter 11“, Zeile 8; „Eikhah Rabbah, Petichta 17“ -> „eikhah rabbah“, „petichta“, Zeile 17
function parseNode(ref) {
  const m = String(ref).match(/^([^,]+),\s*(.+?)\s+(\d+)(?::(\d+))?$/); if (!m) return null;
  const parts = m[2].split(/\s*,\s*/), last = parts.pop();
  if (parts.length) { const a = parts.concat(last + ' ' + m[3]).join(' › ').toLowerCase(), b = m[4] ? +m[4] : null; return { book: normBook(m[1]), a, b, b2: b, node: true }; }
  if (m[4]) return null; return { book: normBook(m[1]), a: last.toLowerCase(), b: +m[3], b2: +m[3], node: true };
}
function parse(ref) {
  const j3 = String(ref).match(/^(.*\S)\s+(\d+):(\d+):(\d+)$/); // Josephus: Buch:Kapitel:Abschnitt
  if (j3) { const b = +j3[4]; return { book: normBook(j3[1]), a: j3[2] + ':' + j3[3], b, b2: b }; }
  const m = String(ref).match(/^(.*\S)\s+(\d+[ab]|\d+(?::\d+(?:-\d+)?)?)$/); if (!m) return null;
  const book = normBook(m[1].replace(TG_BOOK, '')), loc = m[2], jt = /^Jerusalem Talmud /.test(book);
  if (/[ab]$/.test(loc)) return { book, a: loc };
  const [a, rest] = loc.split(':');
  if (jt) return { book, a: rest ? a + ':' + String(rest).split('-')[0] : a, jt };
  if (!rest) return { book, a };
  const [b, b2] = rest.split('-').map(Number);
  return { book, a, b, b2: b2 || b };
}
function index() {
  if (idx) return idx;
  const d = data(); if (!d) return new Map();
  idx = new Map();
  const put = (p, i) => (idx.get(p.book) || idx.set(p.book, []).get(p.book)).push({ p, i });
  d.refs.forEach((r, i) => { if (!r[0]) return; const p = parse(r[0]); if (p) put(p, i); const q = /,/.test(r[0]) && parseNode(r[0]); if (q) put(q, i); }); // beide Lesarten: das Buch mit Komma im Titel oder Werk mit Abschnitt
  return idx;
}
// A Josephus book can be shown as one section with chapter:paragraph rows,
// as chapter sections with numeric rows, or with Niese paragraph numbers.
function viewPoint(title, chap, verse) {
  let c=String(chap), v=verse;
  if (/^\d+$/.test(c) && /^\d+:\d+$/.test(String(v))) {
    const [chapter,paragraph]=String(v).split(':'); c+=':'+chapter; v=+paragraph;
  } else if (v!=null && /^\d+$/.test(c)) {
    const ref=window.JosephusNiese?.[normBook(title)]?.[c+'.'+v];
    if(ref){const parts=ref.split(':');c=parts.slice(0,-1).join(':');v=+parts.at(-1);}
  }
  return {c,v};
}
// Treffer zu Buch/Abschnitt/Vers (v = null: ganzer Abschnitt)
function hits(title, chap, v) {
  const xs = index().get(normBook(title)); if (!xs || chap == null) return [];
  const {c,v:verse} = viewPoint(title,chap,v);
  return xs.filter(({ p }) => {
    if (!p.node && /[ab]$/.test(p.a)) return p.a === c;                          // Talmud-Blatt
    if (p.jt) { const [pc, ph] = p.a.split(':'), [cc, ch] = c.split(':'); return pc === cc && (!ph || !ch || ph === ch); } // Jeruschalmi: Kapitel:Halacha bzw. nur Kapitel
    if (p.a !== c) return verse == null && /^\d+$/.test(c) && p.a.startsWith(c+':');
    return verse == null || p.b == null || (verse >= p.b && verse <= p.b2);
  });
}
// Anbieter im gemeinsamen Verweismodell (xref-registry.js): Stelle -> Inschriften, mit Beleg (Seite und Stelle, wie die Edition sie druckt)
const pageT = n => (window.I18N ? window.I18N.t('S. {}', n) : 'S. ' + n); // Seitenangabe in der Oberflächensprache
const kindOf = x => x.intro ? 'einleitung' : x.c === 'HLE' ? 'aufsatz' : 'inschrift';
function xrefs(title, chap, v) {
  const d = data(); if (!d) return [];
  return hits(title, chap, v).map(h => {
    const r = d.refs[h.i], x = d.ins[r[1]] || {};
    return { from: { title, chap: String(chap), v1: h.p.b ?? null, v2: h.p.b2 ?? h.p.b ?? null }, target: 'inscr:' + r[1], kind: kindOf(x), source: x.c,
      proof: [(x.c || '') + (x.vol ? ' ' + x.vol : '') + (r[3] ? ', ' + pageT(r[3]) : ''), r[2]].filter(Boolean).join(' · '), checked: true, data: { i: h.i, id: r[1] } };
  });
}
function xrefsBack(scheme, key) { // Rückverweise: Stellen, die die Edition zu dieser Nummer nennt
  const d = data(); if (!d || scheme !== 'inscr') return [];
  return d.refs.filter(r => r[1] === key && r[0]).map(r => { const p = parse(r[0]); return p && { title: r[0].replace(/\s+\d[\dab:.\-–]*$/, ''), chap: p.a, v1: p.b ?? null, v2: p.b2 ?? p.b ?? null, ref: r[0], proof: [r[2], r[3] ? pageT(r[3]) : ''].filter(Boolean).join(' · ') }; }).filter(Boolean);
}
if (window.Xref) window.Xref.register('inscr', { schemes: ['inscr'], has: title => !!data() && index().has(normBook(title)), query: xrefs, reverse: xrefsBack });
function create(host) {
  const esc = s => host.esc(s), t = (s, ...a) => host.t(s, ...a), en = () => host.lang() !== 'de';
  const insOf = id => (data()?.ins[id]) || {};
  // echte Inschrift bzw. Papyrus (nicht Einleitung einer Edition, nicht Aufsatz aus HLE)
  const isObj = id => { const x = insOf(id); return x.c !== 'HLE' && !x.intro; };
  // kurze Form eines Verweises zum Anklicken (wie im Corpus zitiert)
  const refLink = r => r[0] ? `<a data-ref="${esc(r[0])}" title="${esc(r[0])}">${esc(r[2])}</a>` : `<span class="muted" title="${esc(t('nicht aufgelöst'))}">${esc(r[2])}</span>`;
  const tr = (x, k) => (en() && x[k + '_en'] ? x[k + '_en'] : x[k]) || '';
  const BOOK = 'Halakhah in Light of Epigraphy';
  // Kennung, Beschreibung und Fundstelle eines Eintrags (CIIP, JIGRE, JIWE, Beitrag in HLE)
  function desc(id) {
    const x = insOf(id);
    if (x.c === 'HLE') return { b: x.au, d: '„' + x.t + '“', w: BOOK + ', ' + t('S. {}', x.p), ic: '📚' };
    if (x.intro) return { b: x.c + ' ' + x.vol, d: x.t ? tr(x, 'site') + ': ' + tr(x, 't') : t('Einleitung zu {}', x.site || t('diesem Band')), w: '', ic: '📖' };
    const id2 = x.c === 'JIWE' || x.c === 'IJO' ? x.c + ' ' + x.vol + ' ' + (x.sig || x.n) : x.c + ' ' + x.n; // IJO III: „Syr72“, „Cyp8“, „App23“  // CPJ: fortlaufende Nummern über alle Bände
    if (x.c === 'CIIP') return { b: id2, d: x.t, w: [x.site, tr(x, 'date'), x.p ? t('Bd. {}, S. {}', x.vol, x.p) : t('Bd. {}', x.vol)].filter(Boolean).join(' · '), ic: '🪨' };
    return { b: id2, d: tr(x, 't'), w: [tr(x, 'site'), tr(x, 'date'), x.c === 'CPJ' ? t('Bd. {}', x.vol) : '', x.p ? t('S. {}', x.p) : ''].filter(Boolean).join(' · '), ic: x.c === 'CPJ' ? '📜' : '🪨' };
  }
  function head(id) {
    const o = desc(id);
    return `<b>${esc(o.b)}</b> ${esc(o.d)}${o.w ? ` <small class="muted">${esc(o.w)}</small>` : ''}`;
  }
  // Überblick: eine Zeile je Inschrift, darunter alle übrigen rabbinischen Stellen dieser Inschrift
  function overview(title, chap, v) {
    if (!data()) { if (!loading) load().then(() => host.apSoon()).catch(() => {}); return null; }
    const d = data(), hs = hits(title, chap, v); if (!hs.length) return [];
    const byIns = new Map();
    for (const { i } of hs) { const r = d.refs[i]; (byIns.get(r[1]) || byIns.set(r[1], []).get(r[1])).push(r); }
    const order = id => { const x = insOf(id); return ({ CIIP: 0, JIGRE: 1e6, CPJ: 1.5e6, IJO: 1.8e6, JIWE: 2e6, HLE: 3e6 }[x.c] || 0) + (x.intro ? 5e5 : 0) + (x.n || 0); };
    return [...byIns.keys()].sort((a, b) => order(a) - order(b)).map(id => {
      const here = byIns.get(id), x = insOf(id);
      const pages = x.intro || x.c === 'HLE' ? [...new Set(here.map(r => r[3]).filter(Boolean))] : [];
      const rest = d.refs.filter(r => r[1] === id && !here.includes(r)), also = rest.filter(r => !r[4]).slice(0, 15), other = rest.filter(r => r[4]).slice(0, 12);
      const tip = [x.find ? t('Fundort: {}', x.find) : '', here.map(r => r[2]).join('; ')].filter(Boolean).join('\n');
      const k = (en() ? x.k_en : x.k) || '';
      return `<div class="ent inscr" title="${esc(tip)}">${k ? `<div class="inKw">${esc(k)}</div>` : ''}${desc(id).ic} ${head(id)}${pages.length ? ` <small class="muted">${esc(x.c === 'HLE' ? t('hier S. {}', pages.join(', ')) : t('Bd. {}, S. {}', x.vol, pages.join(', ')))}</small>` : ''}${also.length ? `<div class="inAlso"><small>${esc(t('weitere Stellen:'))} ${also.map(refLink).join(' · ')}</small></div>` : ''}${other.length ? `<div class="inAlso"><small>${esc(t('Bibel, Josephus, Qumran:'))} ${other.map(refLink).join(' · ')}</small></div>` : ''}</div>`;
    });
  }
  // Zeichen 🪨 unter der Versnummer jeder Zeile, zu der eine Inschrift gehört (Klick: „Alles zu dieser Stelle“)
  function markRows() {
    const v = host.view; if (!v || !v.group || v.sres || !v.sections) return;
    const s = v.sections[v.idx], chap = s && (host.apChap(s) ?? nodeKey(s)), rows = host.$$('#rOut .row[data-l]');
    window.RowBadge.clear(rows, 'inMk');
    if (chap == null || !index().size && data()) return;
    if (!data()) { if (!loading) load().then(() => markRows()).catch(() => {}); else loading.then(() => markRows()).catch(() => {}); return; }
    if (!index().has(normBook(v.group.title))) return;
    for (const r of rows) {
      const n = rowVerse(r.dataset.l); if(n==null)continue;
      const hs = xrefs(v.group.title, chap, n).filter(r => r.kind === 'inschrift'); if (!hs.length) continue; // nur Inschriften und Papyri (gemeinsames Verweismodell)
      const ids = [...new Set(hs.map(r => r.data.id))];
      const names = ids.map(id => { const x = insOf(id), o = desc(id), k = tr(x, 'k'); return o.b + ': ' + (x.c === 'HLE' ? BOOK : o.d) + (k ? ' – ' + k : ''); });
      window.RowBadge.add(r, { cls: 'inMk', button: true, text: '🪨', tip: t('Inschriften zu dieser Stelle') + ':\n' + names.join('\n'), aria: t('Inschriften zu dieser Stelle') + ': ' + ids.length });
    }
  }
  // ---------- Reiter „Inschriften“: Stellen des Abschnitts und Katalog aller Inschriften, beide durchsuchbar ----------
  const $ = q => (host.$ ? host.$(q) : null);
  let catalog = false, qSec = '', qCat = '';
  // Verlauf für „← Zurück“ (Abschnitt → Katalog → Eintrag → …), wie im ANET-Reiter
  const nav = [];
  const pushNav = () => { nav.push({ catalog, qCat, qSec, art, title: $('#inTitle').textContent, scroll: $('#inscrPanel').scrollTop }); if (nav.length > 30) nav.shift(); };
  function popNav() { const st = nav.pop(); if (!st) return; ({ catalog, qCat, qSec, art } = st); $('#inFilter').value = catalog ? qCat : qSec; render(); $('#inscrPanel').scrollTop = st.scroll; }
  const backHtml = () => { if (!nav.length) return ''; const st = nav[nav.length - 1];
    const lbl = st.catalog ? (st.qCat ? t('Zurück zur Suche „{}“', st.qCat) : t('Zurück zum Katalog')) : t('Zurück zu {}', (st.title || '').replace(/^[^·]*·\s*/, '') || t('diesem Abschnitt'));
    return `<p class="anBackP"><a class="anBack inBack">← ${esc(lbl)}</a></p>`; };
  const kw = x => (en() ? x.k_en : x.k) || '';
  const book = () => { const v = host.view; return v && v.group && !v.sres && v.sections ? v.group.title : null; };
  const secChap = () => { const v = host.view; if (!book()) return null; const s = v.sections[v.idx]; return s ? host.apChap(s) ?? nodeKey(s) : null; };
  // Reiter in jedem Buch; nennt keine Edition dieses Buch, öffnet er gleich den durchsuchbaren Katalog
  const available = () => !!book();
  const bookHas = () => { const b = book(); return !b || !data() || index().has(normBook(b)); };
  function syncButton() { const b = $('#inBtn'); if (b) b.hidden = !available(); }
  // Zeile eines Eintrags: Stichwort, Inschrift, Zitat wie gedruckt, weitere Stellen
  const vsOf = p => (p && p.b != null ? p.b + (p.b2 > p.b ? '-' + p.b2 : '') : '');
  const rowVerse = label => /^\d+(?::\d+)?$/.test(String(label)) ? String(label) : null;
  function sectionVerse(p) {
    if(!p||p.b==null)return '';
    const chap=secChap();
    for(const row of host.$$('#rOut .row[data-l]')){
      const label=rowVerse(row.dataset.l);if(label==null)continue;
      const point=viewPoint(book(),chap,label);
      if(point.c===p.a && point.v>=p.b && point.v<=p.b2)return label;
    }
    return p.a===chap ? vsOf(p) : p.a.startsWith(chap+':') ? p.a.slice(chap.length+1)+':'+p.b : vsOf(p);
  }

  // Art des Bezugs (wie bei ANET): Etikett hinter dem Stichwort, Klick filtert
  const ART = { name: 'Name', quote: 'Zitat', rabbinic: 'Rabbinisch', history: 'Geschichte', place: 'Ort', priest: 'Priester', magic: 'Amulett/Fluch', word: 'Wort', motif: 'Motiv' };
  let art = '';
  const artBtn = x => x.a ? ` <button type="button" class="anA inArt${art === x.a ? ' on' : ''}" data-art="${esc(x.a)}" title="${esc(t('Nur Einträge dieser Art zeigen'))}">${esc(t(ART[x.a] || x.a))}</button>` : '';
  // Siglen der Corpora: Erklärung beim Darüberfahren
  const CORP = { CIIP: 'Corpus Inscriptionum Iudaeae/Palaestinae (Cotton u. a., 2010–2023)', CPJ: 'Corpus Papyrorum Judaicarum (Tcherikover, Fuks, Stern 1957–1964; Bd. IV 2016)',
    IJO: 'Inscriptiones Judaicae Orientis (Bd. II: Kleinasien, Ameling 2004; Bd. III: Syrien und Zypern, Noy und Bloedhorn 2004)', JIGRE: 'Jewish Inscriptions of Graeco-Roman Egypt (Horbury, Noy 1992)',
    JIWE: 'Jewish Inscriptions of Western Europe (Noy 1993–1995)', CIJ: 'Corpus Inscriptionum Judaicarum (Frey 1936–1952)', HLE: 'Halakhah in Light of Epigraphy (Baumgarten u. a., 2011)' };
  const abbr = txt => esc(txt).replace(/\b(CIIP|CPJ|IJO|JIGRE|JIWE|CIJ|HLE)\b/g, k => `<abbr title="${esc(t(CORP[k]))}">${k}</abbr>`);
  // Kopf: Sigle fett, Titel kursiv, Datierung, Fundort als Knopf zur Karte – wie die COS-Zeile bei ANET
  function docLine(id) {
    const x = insOf(id), o = desc(id);
    const date = x.c !== 'CIIP' && !x.intro ? tr(x, 'date') : '';
    return `<b>${abbr(o.b)}</b> <span class="anDoc">${esc(o.d)}</span>${date ? ` <small class="muted">${esc(date)}</small>` : ''}`;
  }
  // grau: Band und Seite, wie gedruckt zitiert
  function whereLine(id, here, pg) {
    const x = insOf(id), o = desc(id);
    const w = x.c === 'HLE' ? BOOK + (pg.length ? ', ' + t('S. {}', pg.join(', ')) : '') : x.intro ? `${x.c} ${x.vol}${pg.length ? ', ' + t('S. {}', pg.join(', ')) : ''}` : (o.w || '').split(' · ').filter(z => z !== (tr(x, 'site') || x.site)).join(' · ');
    return [w, here && here.length ? t('zitiert:') + ' ' + here.map(r => r[2]).join(' · ') : ''].filter(Boolean).map(esc).join(' · ');
  }
  // Erwähnte Personen nach dem Namensregister der Edition (CIIP; IJO III: biblische Gestalten); lange Listen gekürzt, ganz im Tooltip
  function pnLine(id) {
    const x = insOf(id), pn = (en() && x.pn_en) || x.pn; if (!pn || !pn.length) return '';
    const show = pn.slice(0, 6).join(', ') + (pn.length > 6 ? ' ' + t('und {} weitere', pn.length - 6) : '');
    return `<span class="inPn" title="${esc(t('Personen laut Namensregister der Edition') + (pn.length > 6 ? ': ' + pn.join(', ') : ''))}">${esc(t('Personen:'))} ${esc(show)}</span>`;
  }
  function onlineHtml(id) {
    const labels = { volume:'Editionsband / Vorschau (Zugang ggf. erforderlich)', digital:'Digitale Edition / Datensatz', museum:'Museum / digitalisierte Sammlung', preview:'Verlagsleseprobe (Auszug)' };
    const all = onlineSources(id).filter(x => window.AnetExternal.allowed(x.url));
    // Lesetexte (digitale Editionen, Leseproben) als eigener 📖-Knopf wie bei ANET; ⓘ behält Band und Museum
    const read = all.filter(x => x.kind === 'digital' || x.kind === 'preview'), links = all.filter(x => !read.includes(x));
    const head = x => x.kind === 'preview' ? t('Leseprobe') : x.label.split(' · ')[0];
    const dup = h => read.filter(x => head(x) === h).length > 1;
    const reads = read.map(x => { const h = head(x), n = dup(h) && x.kind !== 'preview' ? ' ' + (x.label.split(' · ')[1] || '') : '';
      return ` <a class="inExt anRead" href="${esc(x.url)}" data-in-url="${esc(x.url)}" title="${esc(x.label + ' · ' + t(labels[x.kind]))}">📖 ${esc(h + n)}</a>`; }).join('');
    if (!links.length) return reads;
    return reads + ` <details class="inSources anInfo"><summary title="${esc(t('Online-Quellen und Editionen'))}" aria-label="${esc(t('Online-Quellen und Editionen'))}">ⓘ</summary><ul>${links.map(x => `<li><a class="inExt" href="${esc(x.url)}" data-in-url="${esc(x.url)}">${esc(x.label)} ↗</a> <small class="muted">· ${esc(t(labels[x.kind]))}</small></li>`).join('')}</ul></details>`;
  }
  // weitere Stellen derselben Inschrift: zugeklappt, rabbinische zuerst
  function moreHtml(id, here) {
    const rest = data().refs.filter(r => r[1] === id && !(here || []).includes(r)); if (!rest.length) return '';
    const rr = rest.filter(r => !r[4]), oo = rest.filter(r => r[4]);
    return `<details class="inMore"><summary>${esc(t('Weitere Stellen'))} <small class="muted">${rest.length}</small></summary>${rr.length ? `<div class="anW">${rr.map(refLink).join(' · ')}</div>` : ''}${oo.length ? `<div class="anW">${esc(t('Bibel, Josephus, Qumran:'))} ${oo.map(refLink).join(' · ')}</div>` : ''}</details>`;
  }
  function entryHtml(id, here, { verse = true } = {}) {
    const x = insOf(id), p = here[0] && parse(here[0][0]);
    const sv = verse && p && p.b != null ? sectionVerse(p) : '', svShow = sv && /^\d+$/.test(sv) && p.b2 > p.b ? sv + '–' + (+sv + p.b2 - p.b) : sv.replace('-', '–'); // „4:1-3“ zeigt 1–3, springt zu 1
    const vs = sv ? `<a class="anV" data-v="${esc(sv)}" title="${esc(t('Zum Vers springen'))}">${esc(svShow)}</a>` : '';
    const pg = [...new Set(here.map(r => r[3]).filter(Boolean))];
    return `<div class="anE inE" data-id="${esc(id)}" data-vs="${esc(here.map(r => vsOf(parse(r[0] || '')) || '').filter(Boolean).join(','))}"${x.find ? ` title="${esc(t('Fundort: {}', x.find))}"` : ''}>`
      + `<div class="anH${vs ? '' : ' nov'}">${vs ? `<span class="anVs">${vs}</span>` : ''}<span><span class="anS2">${esc(kw(x))}</span>${artBtn(x)}</span></div>`
      + `<div class="anT">${docLine(id)}${onlineHtml(id)}</div><div class="anW muted">${[whereLine(id, here, pg), pnLine(id), xInline(id)].filter(Boolean).join(' · ')}</div>${moreHtml(id, here)}</div>`;
  }
  const xInline = id => { const x = insOf(id); if (!x.x || !x.x.length) return '';
    return `${esc(t('auch:'))} ${x.x.map(k => data().ins[k] ? `<a class="inGo" data-ins="${esc(k)}" title="${esc(t(CORP[k.split(' ')[0]] || '') + ' – ' + t('Eintrag im Katalog zeigen'))}">${esc(k)}</a>` : abbr(k)).join(', ')}`; };
  const hay = id => { const x = insOf(id); return [id, ...(x.x || []), x.t, x.t_en, x.site, x.site_en, x.find, x.k, x.k_en, x.au, x.c === 'HLE' && BOOK, x.a && t(ART[x.a] || ''), x.date, x.date_en, ...(x.pn || []), ...(x.pn_en || []), x.vol && x.c + ' ' + x.vol, ...data().refs.filter(r => r[1] === id).flatMap(r => [r[0], r[2]])].filter(Boolean).join(' ').toLowerCase(); };
  // Zeitraum („1. Jh. v.“, „70–135“): Einträge, deren Datierung sich damit überschneidet; sonst Wortsuche
  const spanOf = q => /\d/.test(q) && /j[ht]\.|\bv\.|^\s*\d{2,4}\s*[–-]\s*\d{1,4}\s*$/i.test(q) && window.Dating ? window.Dating.parse(q.replace(/\bjh\./i, 'Jh.').replace(/\bjt\./i, 'Jt.')) : null;
  const match = (id, q) => { if (!q) return true; const s = spanOf(q); if (s) { const r = window.Dating.parse(insOf(id).date); return !!r && r[0] <= s[1] && r[1] >= s[0]; } return q.split(/\s+/).every(w => hay(id).includes(w)); };
  function renderSection() {
    const body = $('#inBody'), title = $('#inTitle'), b = book(), c = secChap();
    const name = b ? (en() ? b : (host.deNames(b).split(' / ')[0] || b)) : '';
    title.textContent = t('Inschriften') + (b ? ' · ' + name + (c ? ' ' + c : '') : '');
    const hs = b && c != null ? hits(b, c, null) : [], d = data(), q = qSec.toLowerCase().trim();
    const by = new Map(); for (const { i } of hs) { const r = d.refs[i]; (by.get(r[1]) || by.set(r[1], []).get(r[1])).push(r); }
    const first = rs => sectionVerse(parse(rs[0][0])) || '0';
    let ids = [...by.keys()].filter(id => match(id, q)).sort((a, z) => first(by.get(a)).localeCompare(first(by.get(z)),undefined,{numeric:true}) || (insOf(a).n || 0) - (insOf(z).n || 0));
    if (!hs.length) { body.innerHTML = backHtml() + `<p class="muted">${esc(t('Zu diesem Abschnitt ist hier nichts verzeichnet.'))}</p><p><button type="button" class="wholeBtn inCat">${esc(t('Alle Inschriften'))}</button></p>`; return; }
    const arts = new Map(); for (const id of ids) { const a = insOf(id).a; if (a) arts.set(a, (arts.get(a) || 0) + 1); }
    if (art && !arts.has(art)) art = '';
    if (art) ids = ids.filter(id => insOf(id).a === art);
    const chips = arts.size > 1 ? `<div class="anChips">${[...arts].sort((a, b) => b[1] - a[1]).map(([k, c]) => `<button type="button" class="anA inArt${art === k ? ' on' : ''}" data-art="${esc(k)}" title="${esc(t('Nur Einträge dieser Art zeigen'))}">${esc(t(ART[k] || k))} <small>${c}</small></button>`).join('')}</div>` : '';
    // oben die Inschriften und Papyri; Einleitungen der Editionen und Forschungsliteratur getrennt und zugeklappt
    const objs = ids.filter(isObj), intros = ids.filter(id => insOf(id).intro), lit = ids.filter(id => insOf(id).c === 'HLE');
    const part = (xs, label, tip) => xs.length ? `<details class="tuBand inPart"${q || !objs.length ? ' open' : ''}><summary title="${esc(t(tip))}">${esc(t(label))} <small class="muted">${xs.length}</small></summary>${xs.map(id => entryHtml(id, by.get(id))).join('')}</details>` : '';
    body.innerHTML = backHtml() + `<p class="muted anSum">${esc(t('{} Inschriften und Papyri · {} aus Einleitungen · {} Aufsätze', objs.length, intros.length, lit.length))}</p>` + chips
      + (ids.length ? (objs.length ? objs.map(id => entryHtml(id, by.get(id))).join('') : `<p class="muted">${esc(t('Keine Inschrift und kein Papyrus nennt diesen Abschnitt.'))}</p>`)
        + part(intros, '📖 Aus den Einleitungen der Editionen', 'Die Edition bespricht einen Ort, eine Landschaft oder einen Band und zitiert dabei diese Stelle')
        + part(lit, '📚 Forschungsliteratur (Halakhah in Light of Epigraphy)', 'Aufsätze über Halacha im Licht von Inschriften und Papyri (Baumgarten u. a., 2011)')
        : `<p class="muted">${esc(t('Nichts gefunden.'))}</p>`);
    select(host.cmtRow);
  }
  const VOLS = [['I/1', 'Jerusalem'], ['I/2', 'Jerusalem'], ['II', 'Caesarea'], ['III', ''], ['IV/1', 'Iudaea/Idumaea'], ['IV/2', 'Iudaea/Idumaea'], ['V/1', 'Galilaea'], ['V/2', 'Galilaea'], ['VI/1', 'Negev'], ['VI/3', 'Nachträge']];
  function renderCatalog() {
    const body = $('#inBody'), d = data(), q = qCat.toLowerCase().trim();
    $('#inTitle').textContent = t('Alle Inschriften');
    const all = Object.keys(d.ins).filter(id => match(id, q));
    const card = id => { const x = insOf(id), pg = [...new Set(d.refs.filter(r => r[1] === id).map(r => r[3]).filter(Boolean))];
      return `<div class="anE inE nv" data-id="${esc(id)}"${x.find ? ` title="${esc(t('Fundort: {}', x.find))}"` : ''}><div class="anH nov"><span><span class="anS2">${esc(kw(x))}</span>${artBtn(x)}</span></div><div class="anT">${docLine(id)}${onlineHtml(id)}</div><div class="anW muted">${[whereLine(id, null, pg), xInline(id)].filter(Boolean).join(' · ')}</div>${moreHtml(id, null).replace('<details class="inMore">', `<details class="inMore"${q ? ' open' : ''}>`)}</div>`; };
    const groups = [...VOLS.map(([v, reg]) => [`CIIP ${v}${reg ? ' · ' + reg : ''}`, all.filter(id => insOf(id).c === 'CIIP' && insOf(id).vol === v)]), ['JIGRE · ' + t('Ägypten'), all.filter(id => insOf(id).c === 'JIGRE')], ['CPJ I–IV · ' + t('Papyri aus Ägypten'), all.filter(id => insOf(id).c === 'CPJ')], ['IJO II · ' + t('Kleinasien'), all.filter(id => insOf(id).c === 'IJO' && insOf(id).vol === 'II')], ['IJO III · ' + t('Syrien und Zypern'), all.filter(id => insOf(id).c === 'IJO' && insOf(id).vol === 'III')], ['JIWE · ' + t('Westeuropa'), all.filter(id => insOf(id).c === 'JIWE')], ['📚 ' + t('Literatur') + ': ' + BOOK + ' (2011)', all.filter(id => insOf(id).c === 'HLE')]].filter(g => g[1].length);
    const order = id => (insOf(id).intro ? 1e6 : 0) + (insOf(id).n || 0) + (insOf(id).vol === 'II' && insOf(id).c === 'JIWE' ? 1e4 : 0);
    body.innerHTML = backHtml() + `<p class="muted anSum">${esc(t('{} Einträge · {} Verweise', all.length, d.refs.filter(r => all.includes(r[1])).length))}</p>`
      + (groups.length ? groups.map(([h, ids]) => `<details class="tuBand"${q || groups.length === 1 ? ' open' : ''}><summary>${abbr(h)} <small class="muted">${ids.length}</small></summary>${ids.sort((a, z) => order(a) - order(z)).map(card).join('')}</details>`).join('') : `<p class="muted">${esc(t('Nichts gefunden.'))}</p>`);
  }
  // roter Punkt am 🗺-Knopf, wenn ein angezeigter Eintrag einen Fundort hat (die Orte stehen nicht mehr an jedem Eintrag)
  function markMap() { const b = $('#inMap'); if (!b || !data()) return; const on = host.$$('#inBody .inE[data-id]').some(e => insOf(e.dataset.id).g);
    b.classList.toggle('hasSites', on); b.title = t(on ? 'Fundorte der angezeigten Einträge auf der Karte zeigen' : 'Für die angezeigten Einträge ist kein Fundort auf der Karte verzeichnet.'); }
  function render() { renderBody(); markMap(); }
  function renderBody() {
    const panel = $('#inscrPanel'); if (!panel || panel.hidden) return;
    const fi = $('#inFilter'), body = $('#inBody');
    $('#inAll').classList.toggle('on', catalog); $('#inAll').textContent = t(catalog ? 'Zum Abschnitt' : 'Alle Inschriften');
    fi.placeholder = t(catalog ? 'Alle Inschriften durchsuchen (z. B. Ossuar, Caesarea, Qorban, Taanit, CIIP 9) …' : 'Abschnitt filtern (z. B. Name, Priester, Synagoge) …');
    if (fi.value !== (catalog ? qCat : qSec)) fi.value = catalog ? qCat : qSec;
    if (!data() || !window.INSCR_SOURCES) { body.innerHTML = `<p class="muted">${esc(t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(t('Die Daten konnten nicht geladen werden.'))}</p>`; }); return; }
    if (catalog || !book()) renderCatalog(); else renderSection();
  }
  // gewählten Vers hervorheben
  function select(label) {
    if ($('#inscrPanel')?.hidden || catalog) return;
    const v = rowVerse(label), active=new Set(v==null?[]:hits(book(),secChap(),v).map(h=>data().refs[h.i][1]));
    host.$$('#inBody .inE').forEach(el => el.classList.toggle('cur',active.has(el.dataset.id)));
  }
  // Für die Gliederung: Zahl der Inschriften, deren Edition Verse dieses Abschnitts nennt (spans wie in der Gliederung)
  window.__inscrCountFor = (title, spans) => {
    if (!spans?.length) return 0;
    if (!data()) { load().then(() => window.dispatchEvent(new Event('safran:olcounts'))).catch(() => {}); return null; }
    const xs = index().get(normBook(title)); if (!xs) return 0;
    const ids = new Set();
    for (const { p, i } of xs) {
      if (p.node || p.jt || !/^\d+$/.test(p.a)) continue;
      const c = +p.a, a = c * 10000 + (p.b ?? 0), b = c * 10000 + (p.b == null ? 9999 : p.b2);
      if (spans.some(([lo, hi]) => a <= hi && b >= lo)) ids.add(data().refs[i][1]);
    }
    return ids.size;
  };
  window.__inscrOpen = () => { if ($('#inscrPanel').hidden) open(); };
  function open() { syncButton(); if (!available() || !bookHas()) catalog = true; $('#inscrPanel').hidden = false; render(); return true; }
  function refresh() { syncButton(); if (!$('#inscrPanel').hidden) { if (!bookHas()) catalog = true; render(); } markRows(); }
  if ($('#inscrPanel')) {
    $('#inBtn').onclick = () => { if (!$('#inscrPanel').hidden) { $('#inscrPanel').hidden = true; return; } open(); };
    $('#inClose').onclick = () => { $('#inscrPanel').hidden = true; };
    $('#inAll').onclick = () => { pushNav(); catalog = !catalog; $('#inFilter').value = catalog ? qCat : qSec; render(); $('#inscrPanel').scrollTop = 0; };
    // Fundorte der gerade angezeigten Einträge auf der Karte
    // Fundorte von Einträgen auf der Karte; all = alle Inschriften (Knopf 🪨 in der Karte)
    const mapIds = (ids, label, all = false) => {
      const by = new Map();
      for (const id of ids) { const x = insOf(id); if (!x.g) continue; const k = x.g.join(','); if (!by.has(k)) by.set(k, { n: tr(x, 'site') || desc(id).b, lon: x.g[0], lat: x.g[1], texts: [] }); const o = desc(id); by.get(k).texts.push({ id, sig: o.b, title: x.intro ? o.d : o.d, note: kw(x) }); }
      if (!by.size) { $('#inMap').title = t('Für die angezeigten Einträge ist kein Fundort auf der Karte verzeichnet.'); return; }
      for (const v of by.values()) v.n += ' · ' + (v.texts.length === 1 ? t('1 Eintrag') : t('{} Einträge', v.texts.length));
      window.__mapOpenSites(label, [...by.values()], id => { pushNav(); if (all) catalog = true; qSec = id; if (catalog) qCat = id; $('#inFilter').value = id; $('#inscrPanel').hidden = false; render(); });
    };
    $('#inMap').onclick = () => { if (!data() || !window.__mapOpenSites) return; mapIds([...new Set(host.$$('#inBody .inE[data-id]').map(e => e.dataset.id))], $('#inTitle').textContent); };
    if (window.Xref) window.Xref.register('inscr', { schemes: ['inscr'], has: title => !!data() && index().has(normBook(title)), query: xrefs, reverse: xrefsBack,
      show: (_, id) => load().then(() => { pushNav(); catalog = true; qSec = id; qCat = id; $('#inFilter').value = id; $('#inscrPanel').hidden = false; render(); }).catch(() => {}),
      label: (_, id) => { if (!data() || !data().ins[id]) return ''; const o = desc(id); return o.b + ' · ' + o.d; } });
    window.__inscrMapAll = async () => { await load(); return mapIds(Object.keys(data().ins), t('Inschriften · alle Fundorte'), true); };
    $('#inFilter').addEventListener('input', () => { const v = $('#inFilter').value; if (catalog) qCat = v; else qSec = v; render(); });
    let fs = 1; try { fs = +localStorage.getItem('inFontSize') || 1; } catch { /* ohne Speicher */ }
    const setFs = v => { fs = Math.min(1.8, Math.max(0.7, Math.round(v * 10) / 10)); try { localStorage.setItem('inFontSize', String(fs)); } catch { /* ohne Speicher */ } $('#inBody').style.fontSize = fs === 1 ? '' : fs + 'em'; };
    setFs(fs);
    $('#inFsM').onclick = () => setFs(fs - 0.1); $('#inFsP').onclick = () => setFs(fs + 0.1);
    $('#inBody').addEventListener('click', e => {
      const external = e.target.closest('a.inExt[data-in-url]');
      if (external) { e.preventDefault(); const url = external.dataset.inUrl; if (window.AnetExternal.allowed(url)) window.api?.openExternal?.(window.AnetExternal.current(url)); return; }
      const a = e.target.closest('a[data-ref]'); if (a) { // Targum ohne eigenes Buch in der Bibliothek: hilfsweise der Vers (mit den Targum-Spalten)
        e.preventDefault(); const r = a.dataset.ref, bg = e.metaKey || e.ctrlKey, base = r.replace(TG_BOOK, '');
        Promise.resolve(host.jumpTo(r, bg)).then(ok => ok || base === r ? ok : host.jumpTo(base, bg)); return; }
      const v = e.target.closest('.anV[data-v]'); if (v) { // Vers fehlt in der geöffneten Fassung: sagen statt stumm bleiben
        if(v.dataset.v.includes(':')){host.jumpTo(book()+' '+secChap()+':'+v.dataset.v,e.metaKey||e.ctrlKey);return;}
        const ok = host.gotoVerse(+v.dataset.v); v.classList.toggle('dmiss', ok === false);
        if (ok === false) v.title = t('Diese Stelle gibt es in der geöffneten Fassung nicht.'); return; }
      if (e.target.closest('.inBack')) { popNav(); return; }
      const ab = e.target.closest('.inArt[data-art]'); if (ab) { if (catalog) { pushNav(); qCat = t(ART[ab.dataset.art] || ab.dataset.art); $('#inFilter').value = qCat; } else art = art === ab.dataset.art ? '' : ab.dataset.art; render(); return; }
      if (e.target.closest('.inCat')) { pushNav(); catalog = true; render(); }
      const go = e.target.closest('.inGo[data-ins]'); if (go) { pushNav(); catalog = true; qCat = go.dataset.ins; $('#inFilter').value = qCat; render(); $('#inscrPanel').scrollTop = 0; }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#inscrPanel').hidden && !$('#inscrPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) { $('#inscrPanel').hidden = true; e.stopPropagation(); } }, true);
  }
  return { overview, load, markRows, open, refresh, select, render, available };
}
return { create, parse, parseNode, nodeKey, hits, xrefs, load, normBook, onlineSources };
})();
