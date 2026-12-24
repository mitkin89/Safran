// Schlagworte zu „Vers für Vers“: Absätze und Stichpunkte nach Thema, Ausleger und Text filtern, im Kapitel oder über alle verschlagworteten Kapitel.
// Daten: schlagworte-data.js (lazy, erzeugt von tools/vers-fuer-vers/schlagworte.cjs aus den Markdown-Kapiteln und den Schlagwort-Listen).
window.LibrarySchlagworte = (() => {
'use strict';
const SRC = 'schlagworte-data.js', LIMIT = 150;
const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers'], AB = { Genesis: 'Gen', Exodus: 'Ex', Leviticus: 'Lev', Numbers: 'Num' };
const normBook = t => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
const plain = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const data = () => window.VFV_TAGS || null;
let loading = null;
function load() {
  if (data()) return Promise.resolve(data());
  if (!loading) loading = window.loadScript(SRC, data).then(data).catch(e => { loading = null; throw e; });
  return loading;
}
// Einheit: [Ebene, HTML, Schlagworte, Ausleger]; f = { tags: Set, name: Nummer | -1, q: Kleinbuchstaben }
const hit = (u, f) => [...f.tags].every(k => u[2].includes(k)) && (f.name < 0 || u[3].includes(f.name)) && (!f.q || plain(u[1]).toLowerCase().includes(f.q));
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
  let all = false; const f = { tags: new Set(), name: -1, q: '' };
  const mark = h => { if (!f.q) return h; const r = new RegExp(esc(f.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); return h.split(/(<[^>]+>|&[a-z]+;)/).map(x => /^[<&]/.test(x) ? x : x.replace(r, '<mark>$&</mark>')).join(''); };
  const link = h => { try { return window.AutoRef ? window.AutoRef.link(h, { last: '' }) : h; } catch { return h; } };
  const chapOf = () => { const v = host.view, s = v && v.sections ? v.sections[v.idx] : null, c = s ? host.apChap(s) : null; return /^\d+$/.test(String(c ?? '')) ? +c : null; };
  const title = () => { const v = host.view; return v && v.group ? normBook(v.group.title) : ''; };
  const available = () => { const v = host.view; return !!(v && v.group && !v.sres && BOOKS.includes(title())); };
  function chapters() {
    const D = data(), b = title(), c = chapOf();
    if (!all) return D.books[b] && D.books[b][c] ? [[b, c, D.books[b][c]]] : [];
    return BOOKS.flatMap(x => Object.keys(D.books[x] || {}).map(Number).sort((p, q) => p - q).map(n => [x, n, D.books[x][n]]));
  }
  function verseHtml(b, c, x, got) {
    const D = data();
    return `<section class="vfVerse" data-v1="${x[1]}" data-v2="${x[2]}"><h4>${x[0] ? `<a class="vfGo" data-ref="${esc(b + ' ' + c + ':' + x[1])}" title="${esc(t('Zum Vers'))}">${esc((all ? AB[b] + ' ' : '') + c + ',' + x[0])}</a> ` : ''}${x[3] || esc(t('Einleitung'))}</h4>`
      + got.out.map(([u, ctx]) => `<div class="vfU l${u[0]}${ctx ? ' ctx' : ''}">${link(mark(u[1]))}${ctx ? '' : u[2].map(k => ` <button type="button" class="vfTag" data-k="${k}" title="${esc(t('Nach diesem Schlagwort filtern'))}">${esc(t(D.tags[k][1]))}</button>`).join('')}</div>`).join('') + '</section>';
  }
  function render() {
    const body = $('#vfBody'); if (!body) return;
    if (!data()) { body.innerHTML = `<p class="muted">${esc(t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(t('Konnte nicht geladen werden.'))}</p>`; }); return; }
    const D = data(), xs = chapters(), units = xs.flatMap(x => x[2]).flatMap(x => x[4]), act = f.tags.size || f.name >= 0 || f.q;
    $('#vfTitle').textContent = all ? t('Schlagworte · alle Kapitel') : t('Schlagworte zu {}', AB[title()] ? AB[title()] + ' ' + (chapOf() ?? '') : '');
    $('#vfAll').textContent = t(all ? 'Dieses Kapitel' : 'Alle Kapitel');
    const pool = units.filter(u => hit(u, f)), cnt = D.tags.map((_, k) => pool.reduce((n, u) => n + u[2].includes(k), 0));
    $('#vfTags').innerHTML = D.tags.map((g, k) => cnt[k] || f.tags.has(k) ? `<button type="button" class="apChip vfTog" data-k="${k}" aria-pressed="${f.tags.has(k)}">${esc(t(g[1]))} <small>${cnt[k]}</small></button>` : '').join('');
    const nc = D.names.map((_, i) => units.reduce((n, u) => n + u[3].includes(i), 0));
    $('#vfName').innerHTML = `<option value="-1">${esc(t('Alle Ausleger'))}</option>` + D.names.map((x, i) => [x, i]).filter(([, i]) => nc[i] || f.name === i).sort((p, q) => nc[q[1]] - nc[p[1]]).map(([x, i]) => `<option value="${i}"${f.name === i ? ' selected' : ''}>${esc(x)} (${nc[i]})</option>`).join('');
    $('#vfReset').hidden = !act;
    let n = 0, html = '';
    if (all && !act) html = `<p class="muted">${esc(t('Wähle oben ein Schlagwort oder einen Ausleger, oder suche im Text.'))}</p>`
      + BOOKS.filter(b => D.books[b]).map(b => `<p><b>${esc(AB[b])}</b> ` + Object.keys(D.books[b]).map(c => `<button type="button" class="apChip vfGo" data-ref="${esc(b + ' ' + c + ':1')}">${c}</button>`).join(' ') + '</p>').join('');
    else for (const [b, c, vs] of xs) for (const x of vs) { const got = pick(x[4], f); if (!got.n) continue; if (n < LIMIT) html += verseHtml(b, c, x, got); n += got.n; }
    if (!xs.length) html = `<p class="muted">${esc(t('Dieses Kapitel ist noch nicht verschlagwortet.'))}</p>`;
    else if (!html) html = `<p class="muted">${esc(t('Keine Treffer.'))}</p>`;
    $('#vfCount').textContent = act ? t('{} von {} Abschnitten', n, units.length) + (n > LIMIT ? ' · ' + t('Die ersten Treffer werden gezeigt; grenze die Auswahl weiter ein.') : '') : t('{} Abschnitte', units.length);
    body.innerHTML = html; select(host.cmtRow);
  }
  function select(label) {
    const p = $('#vfvPanel'); if (!p || p.hidden || all) return;
    const m = String(label ?? '').match(/(\d+)$/), v = m ? +m[1] : 0;
    host.$$('#vfBody .vfVerse').forEach(el => el.classList.toggle('cur', !!v && v >= +el.dataset.v1 && v <= +el.dataset.v2));
  }
  function syncButton() { const b = $('#vfBtn'); if (b) b.hidden = !available(); }
  function open() { syncButton(); $('#vfvPanel').hidden = false; render(); return true; }
  function refresh() { syncButton(); if (!$('#vfvPanel').hidden) render(); }
  const toggle = k => { if (f.tags.has(k)) f.tags.delete(k); else f.tags.add(k); render(); };
  if ($('#vfvPanel')) {
    const close = () => { $('#vfvPanel').hidden = true; };
    $('#vfBtn').onclick = () => { if ($('#vfvPanel').hidden) open(); else close(); };
    $('#vfClose').onclick = close;
    $('#vfAll').onclick = () => { all = !all; render(); $('#vfvPanel').scrollTop = 0; };
    $('#vfReset').onclick = () => { f.tags.clear(); f.name = -1; f.q = ''; $('#vfFilter').value = ''; render(); };
    $('#vfFilter').addEventListener('input', () => { f.q = $('#vfFilter').value.trim().toLowerCase(); render(); });
    $('#vfName').addEventListener('change', () => { f.name = +$('#vfName').value; render(); });
    $('#vfvPanel').addEventListener('click', e => {
      const bg = e.metaKey || e.ctrlKey, a = e.target.closest('a.aref[data-sref]');
      if (a) { e.preventDefault(); Promise.resolve(host.jumpTo(a.dataset.sref, bg)).then(ok => { a.classList.toggle('dmiss', !ok); if (!ok) a.title = t('Dieser Text ist nicht in deiner Bibliothek (Reiter „Herunterladen“).'); }); return; }
      const g = e.target.closest('.vfTog[data-k], .vfTag[data-k]'); if (g) { toggle(+g.dataset.k); return; }
      const go = e.target.closest('.vfGo[data-ref]'); if (go) { e.preventDefault(); host.jumpTo(go.dataset.ref, bg); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#vfvPanel').hidden && !$('#vfvPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) { close(); e.stopPropagation(); } }, true);
  }
  return { open, refresh, select, render, available, load };
}
return { create, pick, hit, BOOKS };
})();
