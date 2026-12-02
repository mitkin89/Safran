// Inschriften zur Stelle: rabbinische Stellen, die die Inschriften-Corpora selbst nennen –
// CIIP I–V (Corpus Inscriptionum Iudaeae/Palaestinae, aus den Kommentaren und Einleitungen) und
// JIGRE (Horbury/Noy, Jewish Inscriptions of Graeco-Roman Egypt, Register „Hebrew and Aramaic“).
// Nur Verweisdaten (Nummer, Titel, Fundort, Seite); Daten: inscr-data.js (lazy).
window.LibraryInscr = (() => {
'use strict';
const SRC = 'inscr-data.js';
let loading = null, idx = null;
const data = () => window.INSCR_DATA || null;
function load() {
  if (data()) return Promise.resolve(data());
  if (!loading) loading = new Promise((ok, fail) => { const s = document.createElement('script'); s.src = SRC; s.onload = () => ok(data()); s.onerror = fail; document.head.appendChild(s); });
  return loading;
}
// „Tosefta Kippurim (Lieberman)“ und „Tosefta Kippurim“ sind dasselbe Werk
const normBook = t => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
// Verweis zerlegen: „Mishnah Sukkah 5:5“ -> { book, a: '5', b: 5, b2: 5 }, „Shabbat 35b“ -> { book, a: '35b' }, „Jerusalem Talmud Yoma 8:7“ -> { book, a: '8:7', jt: true }
function parse(ref) {
  const m = String(ref).match(/^(.*\S)\s+(\d+[ab]|\d+(?::\d+(?:-\d+)?)?)$/); if (!m) return null;
  const book = normBook(m[1]), loc = m[2], jt = /^Jerusalem Talmud /.test(book);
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
  d.refs.forEach((r, i) => { if (!r[0]) return; const p = parse(r[0]); if (!p) return; (idx.get(p.book) || idx.set(p.book, []).get(p.book)).push({ p, i }); });
  return idx;
}
// Treffer zu Buch/Abschnitt/Vers (v = null: ganzer Abschnitt)
function hits(title, chap, v) {
  const xs = index().get(normBook(title)); if (!xs || chap == null) return [];
  const c = String(chap);
  return xs.filter(({ p }) => {
    if (/[ab]$/.test(p.a)) return p.a === c;                          // Talmud-Blatt
    if (p.jt) { const [pc, ph] = p.a.split(':'), [cc, ch] = c.split(':'); return pc === cc && (!ph || !ch || ph === ch); } // Jeruschalmi: Kapitel:Halacha bzw. nur Kapitel
    if (p.a !== c) return false;
    return v == null || p.b == null || (v >= p.b && v <= p.b2);
  });
}
function create(host) {
  const esc = s => host.esc(s), t = (s, ...a) => host.t(s, ...a), en = () => host.lang() !== 'de';
  const insOf = id => (data()?.ins[id]) || {};
  // kurze Form eines Verweises zum Anklicken (wie im Corpus zitiert)
  const refLink = r => r[0] ? `<a data-ref="${esc(r[0])}" title="${esc(r[0])}">${esc(r[2])}</a>` : `<span class="muted" title="${esc(t('nicht aufgelöst'))}">${esc(r[2])}</span>`;
  function head(id) {
    const x = insOf(id);
    if (x.c === 'JIGRE') return `<b>JIGRE ${x.n}</b> ${esc(en() ? x.t_en : x.t)} <small class="muted">${esc(en() ? x.site_en : x.site)} · ${esc(en() ? x.date_en : x.date)}</small>`;
    if (x.intro) return `<b>CIIP ${esc(x.vol)}</b> ${esc(t('Einleitung zu {}', x.site || t('diesem Band')))}`;
    return `<b>CIIP ${x.n}</b> ${esc(x.t)} <small class="muted">${esc(x.site || '')}${x.p ? ' · ' + esc(t('Bd. {}, S. {}', x.vol, x.p)) : ' · ' + esc(t('Bd. {}', x.vol))}</small>`;
  }
  // Überblick: eine Zeile je Inschrift, darunter alle übrigen rabbinischen Stellen dieser Inschrift
  function overview(title, chap, v) {
    if (!data()) { if (!loading) load().then(() => host.apSoon()).catch(() => {}); return null; }
    const d = data(), hs = hits(title, chap, v); if (!hs.length) return [];
    const byIns = new Map();
    for (const { i } of hs) { const r = d.refs[i]; (byIns.get(r[1]) || byIns.set(r[1], []).get(r[1])).push(r); }
    const order = id => { const x = insOf(id); return (x.c === 'JIGRE' ? 1e6 : 0) + (x.intro ? 5e5 : 0) + (x.n || 0); };
    return [...byIns.keys()].sort((a, b) => order(a) - order(b)).map(id => {
      const here = byIns.get(id), x = insOf(id);
      const pages = x.intro ? [...new Set(here.map(r => r[3]).filter(Boolean))] : [];
      const also = d.refs.filter(r => r[1] === id && !here.includes(r));
      const tip = [x.find ? t('Fundort: {}', x.find) : '', here.map(r => r[2]).join('; ')].filter(Boolean).join('\n');
      return `<div class="ent inscr" title="${esc(tip)}">🪨 ${head(id)}${pages.length ? ` <small class="muted">${esc(t('Bd. {}, S. {}', x.vol, pages.join(', ')))}</small>` : ''}${also.length ? `<div class="inAlso"><small>${esc(t('weitere Stellen:'))} ${also.map(refLink).join(' · ')}</small></div>` : ''}</div>`;
    });
  }
  // Zeichen 🪨 unter der Versnummer jeder Zeile, zu der eine Inschrift gehört (Klick: „Alles zu dieser Stelle“)
  function markRows() {
    const v = host.view; if (!v || !v.group || v.sres || !v.sections) return;
    const s = v.sections[v.idx], chap = s && host.apChap(s), rows = host.$$('#rOut .row[data-l]');
    rows.forEach(r => r.querySelectorAll('.inMk').forEach(x => x.remove()));
    if (chap == null || !index().size && data()) return;
    if (!data()) { if (!loading) load().then(() => markRows()).catch(() => {}); else loading.then(() => markRows()).catch(() => {}); return; }
    if (!index().has(normBook(v.group.title))) return;
    for (const r of rows) {
      const n = host.verseOf(r.dataset.l), hs = hits(v.group.title, chap, n); if (!hs.length) continue;
      const ids = [...new Set(hs.map(h => data().refs[h.i][1]))];
      const names = ids.map(id => { const x = insOf(id); return x.intro ? 'CIIP ' + x.vol + ' (' + t('Einleitung zu {}', x.site || t('diesem Band')) + ')' : (x.c + ' ' + x.n + (x.t ? ': ' + (en() && x.t_en ? x.t_en : x.t) : '')); });
      const lab = r.querySelector('.lab'); if (!lab) continue;
      lab.insertAdjacentHTML('beforeend', `<button type="button" class="inMk" title="${esc(t('Inschriften zu dieser Stelle') + ':\n' + names.join('\n'))}" aria-label="${esc(t('Inschriften zu dieser Stelle') + ': ' + ids.length)}">🪨</button>`);
    }
  }
  return { overview, load, markRows };
}
return { create, parse, hits, load, normBook };
})();
