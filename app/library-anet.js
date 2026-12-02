// Werkzeug „ANET“: altorientalische Parallelen zum Kapitel – Randverweise aus „The Context of Scripture“ (COS I–IV)
// mit eigenem Stichwort, Art des Bezugs, Fundstelle im Band und der ANET-Seite (Konkordanz). Daten: anet-data.js (lazy).
window.LibraryAnet = (() => {
'use strict';
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
function create(host) {
  const $ = s => host.$(s), esc = s => host.esc(s);
  let loading = null, cur = { key: '', verse: null }, whole = true, scrolled = '';
  const TANAKH = new Set('Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,I Samuel,II Samuel,I Kings,II Kings,Isaiah,Jeremiah,Ezekiel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Psalms,Proverbs,Job,Song of Songs,Ruth,Lamentations,Ecclesiastes,Esther,Daniel,Ezra,Nehemiah,I Chronicles,II Chronicles'.split(','));
  const data = () => window.ANET_DATA || null;
  function load() {
    if (data()) return Promise.resolve(data());
    if (!loading) loading = new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'anet-data.js'; s.onload = () => ok(data()); s.onerror = fail; document.head.appendChild(s); });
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
  // Ein Eintrag als HTML: COS-Nummer und Titel, Stichwort, Art, Fundstelle, ANET
  function item(e, { verse = true } = {}) {
    const d = docOf(e[2]), anet = d[3] ? `ANET ${d[3]}` : '';
    return `<div class="anE" data-v="${e[0]}" data-b="${e[1]}"><div class="anT">${verse ? `<a class="anV" data-v="${e[0]}" title="${esc(I18N.t('Zum Vers springen'))}">${esc(verseLabel(e))}</a> ` : ''}<b>COS ${esc(e[2])}</b> <span class="anDoc" dir="auto">${esc(d[0])}</span>${d[1] ? ` <small class="muted">${esc(d[1])}</small>` : ''}</div>`
      + `<div class="anS">${esc(e[7] || '')}${e[8] ? ` <span class="anA">${esc(e[8])}</span>` : ''}</div>`
      + `<div class="anW muted">${esc(where(e))}${anet ? ` · <span title="${esc(d[4] || '')}">${esc(anet)}</span>` : ''}</div></div>`;
  }
  function available() { return !!chapterKey(); }
  function syncButton() { const b = $('#anBtn'); if (b) b.hidden = !available(); }
  function render() {
    const panel = $('#anetPanel'); if (!panel || panel.hidden) return;
    const key = chapterKey(), body = $('#anBody'), title = $('#anTitle');
    if (!key) { title.textContent = 'ANET'; body.innerHTML = `<p class="muted">${esc(I18N.t('Öffne ein Buch des Tanach.'))}</p>`; return; }
    if (!data()) { body.innerHTML = `<p class="muted">${esc(I18N.t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(I18N.t('Die Daten konnten nicht geladen werden.'))}</p>`; }); return; }
    const v = host.verseOf(host.cmtRow), only = !whole && v != null;
    const q = ($('#anFilter').value || '').trim().toLowerCase();
    let list = entries(key, only ? v : null);
    if (q) list = list.filter(e => { const d = docOf(e[2]); return [e[2], e[7], e[8], e[6], d[0], d[1], d[2], d[3], d[4]].join(' ').toLowerCase().includes(q); });
    const bookName = I18N.lang === 'de' && host.deNames ? (host.deNames(host.view.group.title).split(' / ')[0] || host.view.group.title) : host.view.group.title;
    title.textContent = `ANET · ${bookName} ${key.split(' ').pop()}${only ? (I18N.lang === 'de' ? ',' : ':') + v : ''}`;
    const wb = $('#anWhole'); wb.hidden = v == null; wb.textContent = I18N.t(only ? 'Ganzes Kapitel' : 'Nur V. {}', v ?? ''); wb.title = I18N.t(only ? 'Alle Parallelen des Kapitels zeigen' : 'Nur die Parallelen dieses Verses zeigen');
    if (!list.length) { body.innerHTML = `<p class="muted">${esc(I18N.t(q ? 'Nichts gefunden.' : only ? 'Zu diesem Vers ist in COS keine Parallele am Rand verzeichnet.' : 'Zu diesem Kapitel ist in COS keine Parallele am Rand verzeichnet.'))}</p>`; return; }
    const n = list.length, docsN = new Set(list.map(e => e[2])).size;
    body.innerHTML = `<p class="muted anSum">${esc(I18N.t('{} Verweise auf {} Texte · Randverweise aus „The Context of Scripture“ I–IV, ANET-Seiten nach der Konkordanz', n, docsN))}</p>`
      + list.map(e => item(e)).join('');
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
    return entries(title + ' ' + chap, v).map(e => item(e, { verse: v == null }));
  }
  // Verdrahtung
  $('#anBtn').onclick = () => { if (!$('#anetPanel').hidden) { $('#anetPanel').hidden = true; return; } open(); };
  $('#anClose').onclick = () => { $('#anetPanel').hidden = true; };
  $('#anWhole').onclick = () => { whole = !whole; render(); };
  $('#anFilter').addEventListener('input', render);
  // Zum Vers springen und ihn auswählen (aus dem Reiter und aus dem Überblick)
  function gotoVerse(v, before) {
    v = +v; if (!v) return false;
    const row = host.$$('#rOut .row[data-l]').find(r => host.verseOf(r.dataset.l) === v);
    if (!row) return false;
    row.scrollIntoView({ block: 'center' }); row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1200);
    if (before) before(); host.setCmtRow(row.dataset.l); return true;
  }
  $('#anBody').addEventListener('click', e => { const a = e.target.closest('.anV'); if (a) gotoVerse(a.dataset.v); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#anetPanel').hidden && !$('#anetPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) { $('#anetPanel').hidden = true; e.stopPropagation(); } }, true);
  return {
    open, render, available, overview, load, gotoVerse,
    refresh() { syncButton(); if (!$('#anetPanel').hidden) { if (!available()) $('#anetPanel').hidden = true; else render(); } },
    select() { if (!$('#anetPanel').hidden) { if (!whole) render(); else mark(host.verseOf(host.cmtRow)); } },
  };
}
return { create };
})();
