// Werkzeug „ANET“: altorientalische Parallelen zum Kapitel – Randverweise aus „The Context of Scripture“ (COS I–IV)
// mit eigenem Stichwort, Art des Bezugs, Fundstelle im Band und der ANET-Seite (Konkordanz). Daten: anet-data.js (lazy).
// Dazu TUAT/TUAT.NF: wo derselbe Text deutsch steht (Konkordanz), Bibelstellen, die TUAT selbst nennt, und der Katalog aller
// TUAT-Texte („Alle Texte“). Daten: tuat-data.js (lazy, nur Verweisdaten).
window.LibraryAnet = (() => {
'use strict';
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
function create(host) {
  const $ = s => host.$(s), esc = s => host.esc(s);
  let loading = null, cur = { key: '', verse: null }, whole = true, scrolled = '', catalog = false;
  const TANAKH = new Set('Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,I Samuel,II Samuel,I Kings,II Kings,Isaiah,Jeremiah,Ezekiel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Psalms,Proverbs,Job,Song of Songs,Ruth,Lamentations,Ecclesiastes,Esther,Daniel,Ezra,Nehemiah,I Chronicles,II Chronicles'.split(','));
  const data = () => (window.ANET_DATA && window.TUAT_DATA) ? window.ANET_DATA : null;
  const tuat = () => window.TUAT_DATA || { t: {}, c: {}, r: {} };
  const script = (src, ready) => ready() ? Promise.resolve() : new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  function load() {
    if (data()) return Promise.resolve(data());
    if (!loading) loading = Promise.all([script('anet-data.js', () => window.ANET_DATA), script('tuat-data.js', () => window.TUAT_DATA)]).then(data);
    return loading;
  }
  // Kapitel des aktuellen Abschnitts: „Genesis 1“ oder null (nur Bücher des Tanach mit Kapitelzählung)
  function chapterKey() {
    const v = host.view; if (!v || !v.group || v.sres || !v.sections) return null;
    const s = v.sections[v.idx], chap = s && host.apChap(s);
    return TANAKH.has(v.group.title) && /^\d+$/.test(chap || '') ? v.group.title + ' ' + chap : null;
  }
  const covers = (e, v) => v == null || e[0] === 0 || (e[0] <= v && v <= e[1]);
  // Einträge eines Kapitels (optional nur die, die einen Vers berühren); null = Daten noch nicht geladen
  function entries(key, v) { const d = data(); if (!d) return null; return (d.refs[key] || []).filter(e => covers(e, v)); }
  const docOf = id => (data()?.docs[id]) || ['', '', '', '', '', 0];
  const verseLabel = e => e[0] === 0 ? I18N.t('ganzes Kapitel') : e[1] === 999 ? I18N.t('ab V. {}', e[0]) : e[1] > e[0] ? `${e[0]}–${e[1]}` : String(e[0]);
  function where(e) { // „COS I, S. 243 · Rand b (rechts) · CTA 1 (ii ?-13)“
    const d = docOf(e[2]);
    return [`COS ${ROMAN[d[5]] || ''}, ${I18N.t('S. {}', e[3])}`, e[4] ? I18N.t('Rand {}', e[4]) + (e[5] && e[5] !== 'Einleitung' ? ` (${I18N.t(e[5])})` : '') : '', e[5] === 'Einleitung' ? I18N.t('Einleitung') : '', e[6]].filter(Boolean).join(' · ');
  }
  // TUAT: Fundstelle eines Textes („TUAT III/4, S. 646“) und Link zur Hethitologie-Konkordanz bei CTH-Nummern
  const tuText = id => tuat().t[id] || null;
  const tuWhere = t => `${t[0]}, ${I18N.t('S. {}', t[1])}`;
  // Links zu freien Editionen (hethiter.net, ETCSL, ORACC, CDLI): [[Beschriftung, URL], …]
  const EXT = /^https:\/\/(www\.hethport\.uni-wuerzburg\.de|etcsl\.orinst\.ox\.ac\.uk|oracc\.museum\.upenn\.edu|cdli\.mpiwg-berlin\.mpg\.de)\//;
  const extLinks = t => (t[8] || []).filter(([, u]) => EXT.test(u)).map(([l, u]) => `<a class="anExt" data-url="${esc(u)}" title="${esc(u)}">${esc(l)} ↗</a>`).join(' · ');
  function tuLine(cos) { // „deutsch: TUAT III/4, S. 646 (Das akkadische Gilgamesch-Epos)“
    const xs = (tuat().c[cos] || []).map(([id, part]) => { const t = tuText(id); return t ? `<span class="anTuRef" title="${esc(t[2])}${t[3] ? ' · ' + esc(t[3]) : ''}">${esc(tuWhere(t))}${part ? ` <small>(${esc(I18N.t('Auszug'))})</small>` : ''}</span>${extLinks(t) ? ' ' + extLinks(t) : ''}` : ''; }).filter(Boolean);
    return xs.length ? `<div class="anTu"><span class="muted">${esc(I18N.t('deutsch:'))}</span> ${xs.join('; ')}</div>` : '';
  }
  // TUAT-Erwähnungen eines Kapitels: [v1, v2, Text-ID, Seite, Anm.]
  function tuEntries(key, v) { return (tuat().r[key] || []).filter(e => covers(e, v)); }
  function tuItem(e, { verse = true } = {}) {
    const t = tuText(e[2]) || ['', '', '', '', '', 0, '', []];
    return `<div class="anE tuE" data-v="${e[0]}" data-b="${e[1]}"><div class="anT">${verse ? `<a class="anV" data-v="${e[0]}" title="${esc(I18N.t('Zum Vers springen'))}">${esc(verseLabel(e))}</a> ` : ''}<b>${esc(t[0])}</b> <span class="anDoc">${esc(t[2])}</span></div>`
      + `<div class="anW muted">${esc([I18N.t('S. {}', e[3]) + (e[4] ? ' ' + e[4] : ''), t[3], t[7].length ? 'COS ' + t[7].join(', ') : ''].filter(Boolean).join(' · '))}</div>${extLinks(t) ? `<div class="anW tuExt">${extLinks(t)}</div>` : ''}</div>`;
  }
  function catItem(id) {
    const t = tuText(id); if (!t) return '';
    const ext = extLinks(t);
    return `<div class="anE tuE${t[5] ? ' tuSec' : ''}"><div class="anT"><b>${esc(tuWhere(t))}</b> <span class="anDoc">${esc(t[2])}</span></div>`
      + `<div class="anW muted">${esc([t[3], t[4], t[6], t[7].length ? 'COS ' + t[7].join(', ') : ''].filter(Boolean).join(' · '))}</div>${ext ? `<div class="anW tuExt">${ext}</div>` : ''}</div>`;
  }
  // „Alle Texte“: Katalog von TUAT und TUAT.NF, nach Band gruppiert; mit Filter als Trefferliste
  function renderCatalog() {
    const body = $('#anBody'), q = ($('#anFilter').value || '').trim().toLowerCase();
    $('#anTitle').textContent = I18N.t('TUAT · Alle Texte'); $('#anWhole').hidden = true;
    const ids = Object.keys(tuat().t);
    if (q) {
      const hit = ids.filter(id => { const t = tuText(id); return [t[0], t[1], t[2], t[3], t[4], t[6], t[7].join(' ')].join(' ').toLowerCase().includes(q); });
      body.innerHTML = `<p class="muted anSum">${esc(I18N.t('{} Texte gefunden', hit.length))}${hit.length > 400 ? ' · ' + esc(I18N.t('die ersten 400')) : ''}</p>` + (hit.length ? hit.slice(0, 400).map(catItem).join('') : `<p class="muted">${esc(I18N.t('Nichts gefunden.'))}</p>`);
      return;
    }
    const bands = []; for (const id of ids) { const b = tuText(id)[0]; if (!bands.length || bands[bands.length - 1][0] !== b) bands.push([b, []]); bands[bands.length - 1][1].push(id); }
    body.innerHTML = `<p class="muted anSum">${esc(I18N.t('{} Texte in TUAT und TUAT.NF · Band, Seite, Übersetzer und Editionsnummern; „COS …“ = derselbe Text in The Context of Scripture', ids.length))}</p>`
      + bands.map(([b, xs], i) => `<details class="tuBand" data-i="${i}"><summary><b>${esc(b)}</b> <span class="muted">${esc(I18N.t('{} Einträge', xs.length))}</span></summary></details>`).join('');
    body.querySelectorAll('details.tuBand').forEach(d => d.addEventListener('toggle', () => { if (d.open && !d.dataset.done) { d.dataset.done = '1'; d.insertAdjacentHTML('beforeend', bands[+d.dataset.i][1].map(catItem).join('')); } }));
  }
  // Ein Eintrag als HTML: COS-Nummer und Titel, Stichwort, Art, Fundstelle, ANET
  function item(e, { verse = true } = {}) {
    const d = docOf(e[2]), anet = d[3] ? `ANET ${d[3]}` : '';
    return `<div class="anE" data-v="${e[0]}" data-b="${e[1]}"><div class="anT">${verse ? `<a class="anV" data-v="${e[0]}" title="${esc(I18N.t('Zum Vers springen'))}">${esc(verseLabel(e))}</a> ` : ''}<b>COS ${esc(e[2])}</b> <span class="anDoc" dir="auto">${esc(d[0])}</span>${d[1] ? ` <small class="muted">${esc(d[1])}</small>` : ''}</div>`
      + `<div class="anS">${esc(e[7] || '')}${e[8] ? ` <span class="anA">${esc(e[8])}</span>` : ''}</div>`
      + `<div class="anW muted">${esc(where(e))}${anet ? ` · <span title="${esc(d[4] || '')}">${esc(anet)}</span>` : ''}</div>${tuLine(e[2])}</div>`;
  }
  function available() { return !!chapterKey(); }
  function syncButton() { const b = $('#anBtn'); if (b) b.hidden = !available(); }
  function render() {
    const panel = $('#anetPanel'); if (!panel || panel.hidden) return;
    const key = chapterKey(), body = $('#anBody'), title = $('#anTitle');
    $('#anAll').classList.toggle('on', catalog); $('#anAll').textContent = I18N.t(catalog ? 'Zum Kapitel' : 'Alle Texte');
    if (catalog) { if (!data()) { body.innerHTML = `<p class="muted">${esc(I18N.t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(I18N.t('Die Daten konnten nicht geladen werden.'))}</p>`; }); return; } renderCatalog(); return; }
    if (!key) { title.textContent = 'ANET'; body.innerHTML = `<p class="muted">${esc(I18N.t('Öffne ein Buch des Tanach.'))}</p>`; return; }
    if (!data()) { body.innerHTML = `<p class="muted">${esc(I18N.t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(I18N.t('Die Daten konnten nicht geladen werden.'))}</p>`; }); return; }
    const v = host.verseOf(host.cmtRow), only = !whole && v != null;
    const q = ($('#anFilter').value || '').trim().toLowerCase();
    let list = entries(key, only ? v : null), tlist = tuEntries(key, only ? v : null);
    if (q) list = list.filter(e => { const d = docOf(e[2]); return [e[2], e[7], e[8], e[6], d[0], d[1], d[2], d[3], d[4], ...(tuat().c[e[2]] || []).map(([id]) => (tuText(id) || []).slice(0, 4).join(' '))].join(' ').toLowerCase().includes(q); });
    if (q) tlist = tlist.filter(e => { const t = tuText(e[2]) || []; return [t[0], t[2], t[3], t[4], 'tuat'].join(' ').toLowerCase().includes(q); });
    const bookName = I18N.lang === 'de' && host.deNames ? (host.deNames(host.view.group.title).split(' / ')[0] || host.view.group.title) : host.view.group.title;
    title.textContent = `ANET · ${bookName} ${key.split(' ').pop()}${only ? (I18N.lang === 'de' ? ',' : ':') + v : ''}`;
    const wb = $('#anWhole'); wb.hidden = v == null; wb.textContent = I18N.t(only ? 'Ganzes Kapitel' : 'Nur V. {}', v ?? ''); wb.title = I18N.t(only ? 'Alle Parallelen des Kapitels zeigen' : 'Nur die Parallelen dieses Verses zeigen');
    const tuHtml = tlist.length ? `<h4 class="tuHead">${esc(I18N.t('Erwähnungen in TUAT'))} <small class="muted">${esc(I18N.t('Bibelstellen, die TUAT/TUAT.NF in Einleitung oder Anmerkung nennt'))}</small></h4>` + tlist.map(e => tuItem(e)).join('') : '';
    if (!list.length && !tlist.length) { body.innerHTML = `<p class="muted">${esc(I18N.t(q ? 'Nichts gefunden.' : only ? 'Zu diesem Vers ist in COS keine Parallele am Rand verzeichnet.' : 'Zu diesem Kapitel ist in COS keine Parallele am Rand verzeichnet.'))}</p>`; return; }
    const n = list.length, docsN = new Set(list.map(e => e[2])).size;
    body.innerHTML = (list.length ? `<p class="muted anSum">${esc(I18N.t('{} Verweise auf {} Texte · Randverweise aus „The Context of Scripture“ I–IV, ANET-Seiten nach der Konkordanz', n, docsN))}</p>`
      + list.map(e => item(e)).join('') : `<p class="muted">${esc(I18N.t(q ? 'Nichts gefunden.' : only ? 'Zu diesem Vers ist in COS keine Parallele am Rand verzeichnet.' : 'Zu diesem Kapitel ist in COS keine Parallele am Rand verzeichnet.'))}</p>`) + tuHtml;
    mark(v);
  }
  // Einträge des gewählten Verses hervorheben und (einmal pro Vers) in den Blick holen
  function mark(v) {
    let first = null;
    for (const el of document.querySelectorAll('#anBody .anE')) { const a = +el.dataset.v, b = +el.dataset.b, hit = v != null && a > 0 && a <= v && v <= b; el.classList.toggle('cur', hit); if (hit && !first) first = el; }
    const sig = chapterKey() + '|' + v;
    if (first && scrolled !== sig) { scrolled = sig; first.scrollIntoView({ block: 'nearest' }); }
  }
  function open() { syncButton(); if (!available()) return false; $('#anetPanel').hidden = false; render(); return true; }
  // Überblick: Einträge zu Vers bzw. Kapitel als fertige Zeilen; null, solange die Daten laden (lädt nach und meldet sich über apSoon)
  function overview(title, chap, v) {
    if (!TANAKH.has(title) || !/^\d+$/.test(chap || '')) return [];
    if (!data()) { load().then(() => host.apSoon()).catch(() => {}); return null; }
    const key = title + ' ' + chap;
    return [...entries(key, v).map(e => item(e, { verse: v == null })), ...tuEntries(key, v).map(e => tuItem(e, { verse: v == null }))];
  }
  // Verdrahtung
  $('#anBtn').onclick = () => { if (!$('#anetPanel').hidden) { $('#anetPanel').hidden = true; return; } open(); };
  $('#anClose').onclick = () => { $('#anetPanel').hidden = true; };
  $('#anWhole').onclick = () => { whole = !whole; render(); };
  $('#anAll').onclick = () => { catalog = !catalog; $('#anFilter').value = ''; render(); };
  $('#anFilter').addEventListener('input', render);
  // Schriftgröße der Leiste (bleibt gespeichert)
  let fs = 1; try { fs = +localStorage.getItem('anFontSize') || 1; } catch { /* ohne Speicher */ }
  const setFs = v => { fs = Math.min(1.8, Math.max(0.7, Math.round(v * 10) / 10)); try { localStorage.setItem('anFontSize', String(fs)); } catch { /* ohne Speicher */ } $('#anBody').style.fontSize = fs === 1 ? '' : fs + 'em'; };
  setFs(fs);
  $('#anFsM').addEventListener('click', () => setFs(fs - 0.1));
  $('#anFsP').addEventListener('click', () => setFs(fs + 0.1));
  // Zum Vers springen und ihn auswählen (aus dem Reiter und aus dem Überblick)
  function gotoVerse(v, before) {
    v = +v; if (!v) return false;
    const row = host.$$('#rOut .row[data-l]').find(r => host.verseOf(r.dataset.l) === v);
    if (!row) return false;
    row.scrollIntoView({ block: 'center' }); row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1200);
    if (before) before(); host.setCmtRow(row.dataset.l); return true;
  }
  $('#anBody').addEventListener('click', e => {
    const x = e.target.closest('a.anExt'); if (x) { e.preventDefault(); if (EXT.test(x.dataset.url)) window.api?.openExternal?.(x.dataset.url); return; }
    const a = e.target.closest('.anV'); if (a) gotoVerse(a.dataset.v);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#anetPanel').hidden && !$('#anetPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) { $('#anetPanel').hidden = true; e.stopPropagation(); } }, true);
  return {
    open, render, available, overview, load, gotoVerse,
    refresh() { syncButton(); if (!$('#anetPanel').hidden) { if (!available()) $('#anetPanel').hidden = true; else render(); } },
    select() { if (!$('#anetPanel').hidden && !catalog) { if (!whole) render(); else mark(host.verseOf(host.cmtRow)); } },
  };
}
return { create };
})();
