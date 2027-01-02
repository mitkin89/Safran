// Schlagworte zu „Urim“: Absätze und Stichpunkte nach Thema, Ausleger und Text filtern, im Kapitel oder über alle verschlagworteten Kapitel.
// Daten: schlagworte-<Buch>.js (lazy, je Buch; erzeugt von tools/vers-fuer-vers/schlagworte.cjs aus den Markdown-Kapiteln und den Schlagwort-Listen).
window.LibrarySchlagworte = (() => {
'use strict';
const LIMIT = 100;
const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel'], AB = { Genesis: 'Gen', Exodus: 'Ex', Leviticus: 'Lev', Numbers: 'Num', Deuteronomy: 'Dtn', Joshua: 'Jos', Judges: 'Ri', 'I Samuel': '1 Sam', 'II Samuel': '2 Sam', 'I Kings': '1 Kön', 'II Kings': '2 Kön', Isaiah: 'Jes', Jeremiah: 'Jer', Ezekiel: 'Ez' };
const normBook = t => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
const plain = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const data = () => window.VFV_TAGS || null;
const has = b => !!(data() && data().books[b]), loading = {};
const loadBook = b => has(b) ? Promise.resolve() : loading[b] ||= window.loadScript(`schlagworte-${b.replace(/ /g, '_')}.js`, () => has(b)).catch(e => { delete loading[b]; throw e; });
const load = bs => Promise.all(bs.map(loadBook));
// Der Kommentar nennt biblische Personen mit hebräischem Namen; wer „Mose“ oder „Abraham“ eintippt, findet sie trotzdem
const NAMEN = new Map('mose:mosche aaron:aharon abraham:awraham abram:awram isaak:jizchak rebekka:riwka jakob:jaakow esau:esaw rahel:rachel ruben:reuwen simeon:schimon juda:jehuda issachar:jissachar sebulon:sewulun benjamin:binjamin ephraim:efrajim efraim:efrajim manasse:menasche ismael:jischmael laban:lawan nahor:nachor noah:noach sem:schem ham:cham jafet:jefet eva:chawa kain:kajin abel:hewel set:schet henoch:chanoch lamech:lemech eleasar:elasar nadab:nadaw nadav:nadaw abihu:awihu avihu:awihu josua:jehoschua kaleb:kalew abiram:awiram bileam:bilam hur:chur oholiab:oholiaw jochebed:jochewed sihon:sichon samuel:schmuel saul:schaul salomo:schlomo jerobeam:jerowam rehabeam:rechawam elija:elijahu jesaja:jeschajahu jeremia:jirmejahu ezechiel:jecheskel hosea:hoschea hiskija:chiskija josia:joschija nehemia:nechemja gideon:gidon simson:schimschon debora:dewora abimelech:awimelech melchisedek:malkizedek hamor:chamor ahab:achaw isebel:isewel hanna:channa batseba:batschewa absalom:awschalom abner:awner joab:joaw sacharja:secharja haggai:chagai maleachi:malachi rahab:rachaw'.split(' ').map(x => x.split(':'))), query = v => { const q = v.trim().toLowerCase(); return NAMEN.get(q) || q; };
const low = new WeakMap(), lower = u => { let s = low.get(u); if (s === undefined) low.set(u, s = plain(u[1]).toLowerCase()); return s; };
// Einheit: [Ebene, HTML, Schlagworte, Ausleger]; f = { tags: Set, name: Nummer | -1, q: Kleinbuchstaben }
const hit = (u, f) => [...f.tags].every(k => u[2].includes(k)) && (f.name < 0 || u[3].includes(f.name)) && (!f.q || lower(u).includes(f.q));
// Treffer eines Verses mit Zusammenhang: über einem Unterpunkt steht seine Frage, unter einer passenden Frage stehen ihre Unterpunkte
function pick(units, f) {
  const act = f.tags.size || f.name >= 0 || f.q, out = []; let parent = null, shown = false, n = 0;
  for (const u of units) {
    if (u[0] < 2) { parent = u; shown = false; }
    const m = !act || hit(u, f);
    if (m) { n++; if (u[0] === 2 && parent && !shown && act) { out.push([parent, true]); shown = true; } out.push([u, false]); if (u[0] < 2) shown = true; }
    else if (u[0] === 2 && parent && hit(parent, f)) out.push([u, false]);
  }
  return { n, out };
}

function create(host) {
  const { esc, t } = host, $ = s => host.$(s);
  let all = false, book = '', max = LIMIT, sig = ''; const f = { tags: new Set(), name: -1, q: '' };
  const mark = h => { if (!f.q) return h; const r = new RegExp(esc(f.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); return h.split(/(<[^>]+>|&[a-z]+;)/).map(x => /^[<&]/.test(x) ? x : x.replace(r, '<mark>$&</mark>')).join(''); };
  const names = (h, home) => window.UrimQuellen ? window.UrimQuellen.mark(h, home.replace(/ \d+$/, '')) : h; // Ausleger mit Werk beim Überfahren (urim-quellen.js)
  const link = (h, home) => { try { return names(window.AutoRef ? window.AutoRef.link(h, { last: '', home }) : h, home); } catch { return h; } }; // home: „9,15“ und „V. 4“ gehören zum kommentierten Buch und Kapitel
  const chapOf = () => { const v = host.view, s = v && v.sections ? v.sections[v.idx] : null, c = s ? host.apChap(s) : null; return /^\d+$/.test(String(c ?? '')) ? +c : null; };
  const title = () => { const v = host.view; return v && v.group ? normBook(v.group.title) : ''; };
  const available = () => { const v = host.view; return !!(v && v.group && !v.sres && BOOKS.includes(title())); };
  function chapters() {
    const D = data(), b = title(), c = chapOf();
    if (!all) return D.books[b] && D.books[b][c] ? [[b, c, D.books[b][c]]] : [];
    return BOOKS.filter(x => !book || x === book).flatMap(x => Object.keys(D.books[x] || {}).map(Number).sort((p, q) => p - q).map(n => [x, n, D.books[x][n]]));
  }
  function verseHtml(b, c, x, got) {
    const D = data();
    return `<section class="vfVerse" data-v1="${x[1]}" data-v2="${x[2]}"><h4>${x[0] ? `<a class="vfGo" data-ref="${esc(b + ' ' + c + ':' + x[1])}" title="${esc(t('Zum Vers'))}">${esc((all ? AB[b] + ' ' : '') + c + ',' + x[0])}</a> ` : ''}${x[3] || esc(t('Einleitung'))}</h4>`
      + got.out.map(([u, ctx]) => `<div class="vfU l${u[0]}${ctx ? ' ctx' : ''}">${link(mark(u[1]), b + ' ' + c)}${ctx ? '' : u[2].map(k => ` <button type="button" class="vfTag" data-k="${k}" title="${esc(t('Nach diesem Schlagwort filtern'))}">${esc(t(D.tags[k][1]))}</button>`).join('')}</div>`).join('') + '</section>';
  }
  function render() {
    const body = $('#vfBody'); if (!body) return;
    const need = (all ? BOOKS : [title()]).filter(b => BOOKS.includes(b));
    if (!need.every(has)) { body.innerHTML = `<p class="muted">${esc(t('Lädt …'))}</p>`; load(need).then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(t('Konnte nicht geladen werden.'))}</p>`; }); return; }
    { const s = [all, all ? book : title() + chapOf(), ...f.tags, f.name, f.q].join('|'); if (s !== sig) { sig = s; max = LIMIT; } } // neue Auswahl: wieder von vorn
    const bs = $('#vfBook'); bs.hidden = !all; if (all) bs.innerHTML = `<option value="">${esc(t('Alle Bücher'))}</option>` + BOOKS.map(b => `<option value="${b}"${b === book ? ' selected' : ''}>${esc(AB[b])}</option>`).join('');
    const D = data(), xs = chapters(), units = xs.flatMap(x => x[2]).flatMap(x => x[4]), act = f.tags.size || f.name >= 0 || f.q;
    $('#vfTitle').textContent = all ? t('Schlagworte · alle Kapitel') : t('Schlagworte zu {}', AB[title()] ? AB[title()] + ' ' + (chapOf() ?? '') : '');
    $('#vfAll').textContent = t(all ? 'Dieses Kapitel' : 'Alle Kapitel');
    const pool = units.filter(u => hit(u, f)), cnt = D.tags.map((_, k) => pool.reduce((n, u) => n + u[2].includes(k), 0));
    $('#vfTags').innerHTML = D.tags.map((g, k) => cnt[k] || f.tags.has(k) ? `<button type="button" class="apChip vfTog" data-k="${k}" aria-pressed="${f.tags.has(k)}">${esc(t(g[1]))} <small>${cnt[k]}</small></button>` : '').join('');
    const nc = D.names.map((_, i) => units.reduce((n, u) => n + u[3].includes(i), 0));
    $('#vfName').innerHTML = `<option value="-1">${esc(t('Alle Ausleger'))}</option>` + D.names.map((x, i) => [x, i]).filter(([, i]) => nc[i] || f.name === i).sort((p, q) => nc[q[1]] - nc[p[1]]).map(([x, i]) => `<option value="${i}"${f.name === i ? ' selected' : ''}>${esc(x)} (${nc[i]})</option>`).join('');
    $('#vfReset').hidden = !act;
    let n = 0, shownN = 0, html = '';
    if (all && !act) html = `<p class="muted">${esc(t('Wähle oben ein Schlagwort oder einen Ausleger, oder suche im Text.'))}</p>`
      + BOOKS.filter(b => D.books[b] && (!book || b === book)).map(b => `<p><b>${esc(AB[b])}</b> ` + Object.keys(D.books[b]).map(c => `<button type="button" class="apChip vfGo" data-ref="${esc(b + ' ' + c + ':1')}">${c}</button>`).join(' ') + '</p>').join('');
    else for (const [b, c, vs] of xs) for (const x of vs) { const got = pick(x[4], f); if (!got.n) continue; if (n < max || !all) { html += verseHtml(b, c, x, got); shownN += got.n; } n += got.n; }
    if (n > shownN && html) html += `<p><button type="button" class="apChip vfMore">${esc(t('Weitere {} zeigen', Math.min(LIMIT, n - shownN)))}</button></p>`;
    if (!xs.length) html = `<p class="muted">${esc(t('Dieses Kapitel ist noch nicht verschlagwortet.'))}</p>`;
    else if (!html) html = `<p class="muted">${esc(t('Keine Treffer.'))}</p>`;
    $('#vfCount').textContent = act ? t('{} von {} Abschnitten', n, units.length) : t('{} Abschnitte', units.length);
    body.innerHTML = html; select(host.cmtRow); host.refreshFind?.(); // Cmd+F-Markierungen in der neuen Liste
  }
  function select(label) {
    const p = $('#vfvPanel'); if (!p || p.hidden || all) return;
    const m = String(label ?? '').match(/(\d+)$/), v = m ? +m[1] : 0;
    host.$$('#vfBody .vfVerse').forEach(el => el.classList.toggle('cur', !!v && v >= +el.dataset.v1 && v <= +el.dataset.v2));
  }
  function syncButton() { const b = $('#vfBtn'); if (b) b.hidden = true; } // kein Eintrag in der Leiste; der Weg führt über den Kommentar „Urim“
  function open() { syncButton(); $('#vfvPanel').hidden = false; render(); return true; }
  function refresh() { syncButton(); if (!$('#vfvPanel').hidden) render(); }
  const toggle = k => { if (f.tags.has(k)) f.tags.delete(k); else f.tags.add(k); render(); };
  // ---------- Im Kommentar „Urim“ selbst: Schlagworte an jedem Absatz, darüber eine Leiste zum Eingrenzen ----------
  const inCmt = new Set(), norm = s => s.replace(/^[\s•◦–·]+/, '').replace(/\s+/g, ' ').trim();
  function split(ct) { // Absätze sind durch <br> getrennt; je Absatz ein eigenes Element, damit man ihn ausblenden kann
    if (ct.querySelector('.vfSeg')) return [...ct.querySelectorAll('.vfSeg')];
    const segs = []; let cur = null, ended = false;
    for (const n of [...ct.childNodes]) {
      const br = n.nodeName === 'BR';
      if (!cur || (ended && !br)) { cur = document.createElement('span'); cur.className = 'vfSeg'; ct.insertBefore(cur, n); segs.push(cur); ended = false; }
      if (br) ended = true; cur.appendChild(n);
    }
    // Ebene sichtbar machen: Punkt (l1) und Unterpunkt (l2) rücken als Block ein, das Zeichen steht in einem eigenen Element davor
    for (const el of segs) {
      const n = el.firstChild, m = n && n.nodeType === 3 && /^\s*([•◦])\s*/.exec(n.nodeValue); if (!m) continue;
      const pt = document.createElement('span'); pt.className = 'vfPt'; pt.textContent = m[0]; n.nodeValue = n.nodeValue.slice(m[0].length);
      el.insertBefore(pt, n); el.classList.add(m[1] === '•' ? 'l1' : 'l2');
    }
    return segs;
  }
  function decorate() {
    const box = host.$$('#cmtBody .cmt').find(x => x.dataset.n.startsWith('Urim')); if (!box || !available()) return;
    if (!has(title())) { load([title()]).then(decorate).catch(() => {}); return; }
    const D = data(), vs = (D.books[title()] || {})[chapOf()]; if (!vs) return;
    const by = new Map(vs.flatMap(x => x[4]).map(u => [norm(plain(u[1])), u])), cts = [...box.querySelectorAll('.ct')].map(ct => {
      const segs = split(ct).map(el => { if (el.vfUnit === undefined) { el.vfUnit = by.get(norm(el.textContent)) || null; if (el.vfUnit) { const at = el.querySelector('br'), g = document.createElement('span'); g.innerHTML = el.vfUnit[2].map(k => ` <button type="button" class="vfTag" data-k="${k}" title="${esc(t('Nach diesem Schlagwort filtern'))}">${esc(t(D.tags[k][1]))}</button>`).join(''); el.insertBefore(g, at); } } return el; });
      return { ct, segs };
    });
    if (host.paragraphs) host.paragraphs(cts.flatMap(c => c.segs.map(s => [s, s.vfUnit ? plain(s.vfUnit[1]) : ''])), title(), chapOf()); // Verweise auf altorientalische Texte und Bilder (library-umwelt.js)
    document.dispatchEvent(new CustomEvent('safran:absaetze')); // Teilen-Knopf je Absatz (library-share.js)
    const units = cts.flatMap(c => c.segs.map(s => s.vfUnit).filter(Boolean)), cnt = D.tags.map((_, k) => units.filter(u => u[2].includes(k)).length);
    if (!units.length) return;
    let bar = box.querySelector('.vfCmtBar'); if (!bar) { bar = document.createElement('div'); bar.className = 'vfCmtBar'; box.querySelector('h4').after(bar); }
    // Gilt ein Schlagwort im neuen Vers nicht, steht dort alles; die Wahl bleibt für die folgenden Verse erhalten
    const on = new Set([...inCmt].filter(k => cnt[k])), flt = { tags: on, name: -1, q: '' };
    bar.innerHTML = D.tags.map((g, k) => cnt[k] ? `<button type="button" class="vfTag" data-k="${k}" aria-pressed="${on.has(k)}">${esc(t(g[1]))} ${cnt[k]}</button>` : '').join(' ')
      + (on.size ? ` <button type="button" class="vfTag" data-act="off">${esc(t('Alles zeigen'))}</button>` : '') + ` <button type="button" class="vfTag" data-act="all">${esc(t('In allen Kapiteln suchen'))}</button>`;
    for (const { ct, segs } of cts) {
      const us = segs.map(s => s.vfUnit).filter(Boolean), got = on.size ? pick(us, flt) : null, keep = got && new Set(got.out.map(x => x[0]));
      for (const s of segs) s.hidden = !!got && !(s.vfUnit ? keep.has(s.vfUnit) : got.n && s.querySelector('b'));
      const seg = ct.closest('.cmtSegment') || ct; seg.hidden = !!got && !got.n;
      const vh = seg.previousElementSibling; if (vh && vh.classList.contains('cvn')) vh.hidden = seg.hidden;
    }
  }
  document.addEventListener('safran:commentary', decorate);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#cmtBody .vfTag'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.act === 'all') { f.tags = new Set(inCmt); f.name = -1; f.q = ''; $('#vfFilter').value = ''; all = true; open(); return; }
    if (b.dataset.act === 'off') inCmt.clear(); else { const k = +b.dataset.k; if (inCmt.has(k)) inCmt.delete(k); else inCmt.add(k); }
    decorate();
  }, true);
  if ($('#vfvPanel')) {
    const close = () => { $('#vfvPanel').hidden = true; };
    $('#vfBtn').onclick = () => { if ($('#vfvPanel').hidden) open(); else close(); };
    $('#vfClose').onclick = close;
    $('#vfAll').onclick = () => { all = !all; render(); $('#vfvPanel').scrollTop = 0; };
    $('#vfReset').onclick = () => { f.tags.clear(); f.name = -1; f.q = ''; $('#vfFilter').value = ''; render(); };
    $('#vfFilter').addEventListener('input', () => { f.q = query($('#vfFilter').value); render(); $('#vfvPanel').scrollTop = 0; });
    $('#vfBook').addEventListener('change', () => { book = $('#vfBook').value; render(); });
    $('#vfName').addEventListener('change', () => { f.name = +$('#vfName').value; render(); });
    $('#vfvPanel').addEventListener('click', e => {
      const bg = e.metaKey || e.ctrlKey, a = e.target.closest('a.aref[data-sref]');
      if (a) { e.preventDefault(); Promise.resolve(host.jumpTo(a.dataset.sref, bg)).then(ok => { a.classList.toggle('dmiss', !ok); if (!ok) a.title = t('Dieser Text ist nicht in deiner Bibliothek (Reiter „Herunterladen“).'); }); return; }
      if (e.target.closest('.vfMore')) { max += LIMIT; const p = $('#vfvPanel'), y = p.scrollTop; render(); p.scrollTop = y; return; }
      const g = e.target.closest('.vfTog[data-k], .vfTag[data-k]'); if (g) { toggle(+g.dataset.k); return; }
      const go = e.target.closest('.vfGo[data-ref]'); if (go) { e.preventDefault(); host.jumpTo(go.dataset.ref, bg); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#vfvPanel').hidden && !$('#vfvPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) { close(); e.stopPropagation(); } }, true);
  }
  return { open, refresh, select, render, available, load };
}
return { query, create, pick, hit, BOOKS, loadBook, has };
})();
