// Reiter „Fragen“: oben die Fragen aus „Urim“ zum gewählten Vers (Antwort zum Aufklappen), darunter Abarbanels Fragen zum Abschnitt.
// Die Urim-Fragen kommen aus schlagworte-<Buch>.js (library-schlagworte.js), dort steht auch das Schlagwort „Gute Diskussionsfrage“.
// Abarbanels Fragen (שאלות) und Zweifel (ספקות) zu Tora und Propheten, deutsch in Kurz- und Vollfassung.
// Jeder Abschnitt beginnt bei dem Vers, an dem Abarbanel seine Fragen stellt, und reicht bis vor den nächsten Abschnitt.
// Daten: abarbanel-de-data.js (lazy, erzeugt von tools/abarbanel/build_de.cjs). Den hebräischen Wortlaut öffnet die Bibliothek bzw. Sefaria.
window.LibraryAbarbanel = (() => {
'use strict';
const SRC = 'abarbanel-de-data.js';
const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings',
  'Isaiah', 'Jeremiah', 'Ezekiel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'];
const DE = ['Gen', 'Ex', 'Lev', 'Num', 'Dtn', 'Jos', 'Ri', '1 Sam', '2 Sam', '1 Kön', '2 Kön', 'Jes', 'Jer', 'Ez', 'Hos', 'Joel', 'Am', 'Obd', 'Jona', 'Mi', 'Nah', 'Hab', 'Zef', 'Hag', 'Sach', 'Mal'];
const EN = ['Gen', 'Exod', 'Lev', 'Num', 'Deut', 'Josh', 'Judg', '1 Sam', '2 Sam', '1 Kgs', '2 Kgs', 'Isa', 'Jer', 'Ezek', 'Hos', 'Joel', 'Amos', 'Obad', 'Jonah', 'Mic', 'Nah', 'Hab', 'Zeph', 'Hag', 'Zech', 'Mal'];
const normBook = t => String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
let loading = null, byBook = null;
const data = () => window.ABARBANEL_DE || null;
function load() {
  if (data()) return Promise.resolve(data());
  if (!loading) loading = window.loadScript(SRC, data).then(data);
  return loading;
}
// Abschnitte je Buch (Index in data().s)
function index() {
  if (byBook || !data()) return byBook || new Map();
  byBook = new Map(); data().s.forEach((s, i) => (byBook.get(s[0]) || byBook.set(s[0], []).get(s[0])).push(i));
  return byBook;
}
const has = title => BOOKS.includes(normBook(title));
const inSec = (s, c, v) => (c > s[1] || c === s[1] && v >= s[2]) && (c < s[3] || c === s[3] && v <= s[4]);
const touches = (s, c) => s[1] <= c && s[3] >= c;
const secsOf = title => (index().get(normBook(title)) || []).map(i => [i, data().s[i]]);
// Stelle eines Verses: Abschnitt „3“ + Zeile „5“ oder Zeile „3:5“
function point(chap, label) {
  const l = String(label ?? ''), m = l.match(/^(\d+):(\d+)$/);
  if (m) return [+m[1], +m[2]];
  return /^\d+$/.test(l) && /^\d+$/.test(String(chap ?? '')) ? [+chap, +l] : null;
}

// Fragen eines Urim-Kapitels: kursiver Fragesatz am Anfang eines Absatzes oder Stichpunkts, der Rest und die Unterpunkte sind die Antwort.
// verses = [[Verse, erster, letzter, Überschrift, [[Ebene, HTML, Schlagworte], …]], …] -> [{ v, first, last, head, qs: [{ n, q, a: [HTML, …], talk }] }]
const QUESTION = /^<i>([^<]*\?)<\/i>\s*/;
function urimQuestions(verses, talkTag) {
  return (verses || []).map(([v, first, last, head, units]) => {
    const qs = []; let cur = null;
    units.forEach((u, n) => {
      const m = QUESTION.exec(u[1]), sub = u[0] === 2, talk = talkTag >= 0 && u[2].includes(talkTag);
      if (cur && (sub && cur.level < 2 || cur.wide && !m)) { cur.a.push(u[1]); cur.talk ||= talk; return; } // Unterpunkte gehören zur Frage darüber; steht die Frage allein als Überschrift (Gen 49,10), alles bis zur nächsten
      cur = m ? { n, level: u[0], q: m[1], a: [u[1].slice(m[0].length)].filter(x => x.trim()), talk } : null;
      if (cur && !u[0] && !cur.a.length) cur.wide = true;
      if (cur) qs.push(cur);
    });
    return { v, first, last, head, qs: qs.map(({ level, wide, ...x }) => x) };
  }).filter(x => x.qs.length);
}

function create(host) {
  const { esc, t } = host, $ = s => host.$(s);
  let all = false, qSec = '', qAll = '', open = new Set(), focus = null, whole = false, talkOnly = false, shown = '';
  try { talkOnly = localStorage.getItem('fragenDiskussion') === '1'; } catch { /* ohne Speicher */ }
  const NOTE = () => t('Deutsche Übersetzung der Fragen, mit denen Abarbanel jeden Abschnitt eröffnet; Tora nach der Ausgabe Warschau 1862, Propheten nach Tel Aviv 1960. Kurzfassung aufklappen für den vollen Wortlaut und, wo schon vorhanden, Abarbanels Antwort in Kürze.');
  const kindName = k => t(k ? 'Zweifel' : 'Frage');
  const bookAb = b => { const i = BOOKS.indexOf(b); return i < 0 ? b : (host.lang() === 'de' ? DE : EN)[i]; };
  // „Gen 1,1–2,3“, „Gen 6,9 – Kap. 7“ (bis Kapitelende), „Gen 49,1 – Buchende“
  function range(s) {
    const de = host.lang() === 'de', sep = de ? ',' : ':', a = bookAb(s[0]) + ' ' + s[1] + sep + s[2];
    if (s[3] === 999) return a + ' – ' + t('Buchende');
    if (s[4] === 999) return a + ' – ' + t('Kap. {}', s[3]);
    if (s[3] === s[1]) return s[4] === s[2] ? a : a + '–' + s[4];
    return a + '–' + s[3] + sep + s[4];
  }
  const counts = s => { const f = s[7].filter(q => !q[1]).length, z = s[7].length - f;
    return [f ? t(f === 1 ? '1 Frage' : '{} Fragen', f) : '', z ? t(z === 1 ? '1 Zweifel' : '{} Zweifel', z) : ''].filter(Boolean).join(', '); };
  const edition = s => data().editions[s[5]];
  const link = h => { try { return window.AutoRef ? window.AutoRef.link(h, { last: '' }) : h; } catch { return h; } };
  const mark = (txt, q) => { const e = esc(txt); if (!q) return e; const k = esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return e.replace(new RegExp(k, 'gi'), m => '<mark>' + m + '</mark>'); };
  const match = (x, q) => !q || x[2].toLowerCase().includes(q) || x[3].toLowerCase().includes(q) || !!x[4] && x[4].toLowerCase().includes(q);

  function secHtml(i, s, q) {
    const qs = s[7].filter(x => match(x, q)); if (!qs.length) return '';
    const id = n => i + '.' + n;
    return `<section class="abSec" data-i="${i}"><h4><a class="abGo" data-i="${i}" title="${esc(t('Zum Anfang des Abschnitts'))}">${esc(range(s))}</a> <small class="muted">${esc(counts(s))}</small>`
      + `<a class="abHe" data-ref="${esc(s[6])}" title="${esc(t('Hebräischer Wortlaut bei Abarbanel ({})', edition(s)))}">עברית ↗</a></h4><ol class="abQs">`
      + qs.map(x => { const k = id(s[7].indexOf(x)), o = open.has(k) || (q && !x[2].toLowerCase().includes(q));
        return `<li class="abQ${x[1] ? ' safek' : ''}" data-k="${k}"><details${o ? ' open' : ''}><summary><span class="abN">${esc(kindName(x[1]))} ${x[0]}</span> ${mark(x[2], q)}</summary><div class="abV">${link(mark(x[3], q))}</div>${x[4] ? `<div class="abA"><b>${esc(t('Abarbanels Antwort'))}:</b> ${link(mark(x[4], q))}</div>` : ''}</details></li>`; }).join('')
      + '</ol></section>';
  }
  // ---------- Fragen aus Urim ----------
  const plain = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const allChip = () => `<button type="button" class="apChip" data-ab="all" title="${esc(t('Zwischen diesem Kapitel und allen Fragen Abarbanels (Suche über Tora und Propheten) wechseln'))}">${esc(t('Abarbanel: alle'))}</button>`;
  // Schalter im Kopf wie bei Masora und Kommentaren: ganzes Kapitel oder ausgewählter Vers; aus „Abarbanel: alle“ führt er zurück
  function syncWhole(title, chap) {
    const b = $('#abWhole'), pt = point(chap, host.cmtRow), verse = !!pt && pt[0] === +chap;
    b.hidden = all ? !has(title) : !verse; // ohne gewählten Vers steht ohnehin das ganze Kapitel da
    b.textContent = b.title = t(all ? 'Dieses Kapitel' : whole ? 'Ausgewählter Vers' : 'Ganzes Kapitel');
    b.setAttribute('aria-pressed', String(!all && whole));
  }
  function urimHtml(book, c, v, q) { // v = null: ganzes Kapitel
    const S = window.LibrarySchlagworte; if (!S?.BOOKS.includes(book)) return '';
    const head = n => `<h4 class="abSrc">${esc(t(v == null ? 'Zu diesem Kapitel' : 'Zu diesem Vers'))} · Urim (KI-Entwurf) <small class="muted">${n ? esc(t(n === 1 ? '1 Frage' : '{} Fragen', n)) : ''}</small></h4>`;
    const bar = `<div class="abChips"><button type="button" class="apChip" data-ab="talk" aria-pressed="${talkOnly}" title="${esc(t('Nur Fragen aus Urim, die sich gut für ein Gespräch eignen'))}">${esc(t('Nur gute Diskussionsfragen'))}</button>${allChip()}</div>`;
    if (!S.has(book)) { S.loadBook(book).then(render).catch(() => { const e = $('#abBody .abUrimWait'); if (e) e.textContent = t('Konnte nicht geladen werden.'); }); return head(0) + bar + `<p class="muted abUrimWait">${esc(t('Lädt …'))}</p>`; }
    const D = window.VFV_TAGS, home = book + ' ' + c, tag = D.tags.findIndex(g => g[0] === 'frage');
    const fmt = h => { try { h = window.AutoRef ? window.AutoRef.link(h, { last: '', home }) : h; return window.UrimQuellen ? window.UrimQuellen.mark(h, book) : h; } catch { return h; } };
    const inV = x => v == null || v >= x.first && v <= x.last || v === 1 && !x.first; // Einleitung des Kapitels bei Vers 1
    const xs = urimQuestions(D.books[book]?.[c], tag).filter(inV).map(x => ({ ...x, qs: x.qs.filter(y => (!talkOnly || y.talk) && (!q || (y.q + ' ' + plain(y.a.join(' '))).toLowerCase().includes(q))) })).filter(x => x.qs.length);
    const n = xs.reduce((s, x) => s + x.qs.length, 0);
    const list = xs.map(x => (v == null || xs.length > 1 ? `<h5 class="abVs">${x.v ? `<a class="aref" data-sref="${esc(home + ':' + x.first)}" title="${esc(t('Zum Vers'))}">${esc(c + (host.lang() === 'de' ? ',' : ':') + x.v)}</a> ` : ''}${x.head || esc(t('Einleitung'))}</h5>` : '')
      + '<ol class="abQs">' + x.qs.map(y => { const k = 'u.' + home + '.' + x.v + '.' + y.n, o = open.has(k) || q && !y.q.toLowerCase().includes(q);
        return `<li class="abQ urim" data-k="${esc(k)}"><details${o ? ' open' : ''}><summary>${mark(plain(y.q), q)}</summary><div class="abV">${y.a.map((h, i) => `<p${i ? ' class="sub"' : ''}>${fmt(h)}</p>`).join('')}</div></details></li>`; }).join('') + '</ol>').join('');
    const none = q ? 'Keine Treffer.' : talkOnly ? (v == null ? 'In diesem Kapitel ist keine Diskussionsfrage markiert.' : 'Zu diesem Vers ist keine Diskussionsfrage markiert.') : v == null ? 'Zu diesem Kapitel stellt Urim keine Fragen.' : 'Zu diesem Vers stellt Urim keine Frage.';
    return head(n) + bar + (list || `<p class="muted">${esc(t(none))}</p>`);
  }
  function render() {
    const body = $('#abBody'); if (!body) return;
    if (!data()) { body.innerHTML = `<p class="muted">${esc(t('Lädt …'))}</p>`; load().then(render).catch(() => { body.innerHTML = `<p class="muted">${esc(t('Konnte nicht geladen werden.'))}</p>`; }); return; }
    const v = host.view, title = v && v.group ? normBook(v.group.title) : '', s0 = v && v.sections ? v.sections[v.idx] : null, chap = s0 ? host.apChap(s0) : null;
    if (!has(title) || !/^\d+$/.test(String(chap ?? ''))) all = true;
    syncWhole(title, chap);
    const q = (all ? qAll : qSec).trim().toLowerCase();
    let html = '';
    if (!all) {
      const pt = whole ? null : point(chap, host.cmtRow), vs = pt && pt[0] === +chap ? pt[1] : null;
      const xs = secsOf(title).filter(([i, s]) => i === focus || (vs == null ? touches(s, +chap) : inSec(s, +chap, vs)));
      const where = bookAb(title) + ' ' + chap + (vs == null ? '' : (host.lang() === 'de' ? ',' : ':') + vs);
      $('#abTitle').textContent = where;
      if (shown && shown !== where) $('#abarbPanel').scrollTop = 0; shown = where;
      const urim = urimHtml(title, +chap, vs, q);
      html = (urim || `<div class="abChips">${allChip()}</div>`) + `<h4 class="abSrc">${esc(t(vs == null ? 'Zu den Abschnitten' : 'Zu diesem Abschnitt'))} · Abarbanel</h4>` + `<p class="abNote muted">${esc(NOTE())}</p>` + xs.map(([i, s]) => secHtml(i, s, q)).join('') || `<p class="muted">${esc(t(q ? 'Keine Treffer.' : 'Zu diesem Kapitel stellt Abarbanel keine eigenen Fragen.'))}</p>`;
    } else {
      $('#abTitle').textContent = t('Abarbanel · alle Fragen');
      if (q.length < 2) { // Übersicht: alle Abschnitte je Buch
        html = BOOKS.filter(b => index().has(b)).map(b => `<h4 class="abBook">${esc(host.lang() === 'de' ? (host.deNames(b) || b).split(' / ')[0] : b)}</h4><div class="abChips">`
          + secsOf(b).map(([i, s]) => `<button type="button" class="apChip abGo" data-i="${i}" title="${esc(counts(s))}">${esc(range(s).slice(bookAb(s[0]).length + 1))}</button>`).join('') + '</div>').join('');
      } else {
        let n = 0; const out = [];
        for (const [i, s] of data().s.map((s, i) => [i, s])) { const h = secHtml(i, s, q); if (h) { out.push(h); n += s[7].filter(x => match(x, q)).length; } if (out.length >= 120) break; }
        html = out.length ? `<p class="muted">${esc(t('{} Treffer', n))}</p>` + out.join('') : `<p class="muted">${esc(t('Keine Treffer.'))}</p>`;
      }
    }
    $('#abBody').innerHTML = (all ? `<p class="abNote muted">${esc(NOTE())}</p>` : '') + html;
    markCurrent(host.cmtRow);
    if (focus != null) { const el = $('#abBody .abSec[data-i="' + focus + '"]'); focus = null; if (el) el.scrollIntoView({ block: 'start' }); }
  }
  function syncButton() { const b = $('#abBtn'); if (b) b.hidden = !available(); }
  function available() { const v = host.view; return !!(v && v.group && !v.sres && has(v.group.title)); }
  function select(label) { // anderer Vers gewählt: seine Fragen zeigen
    const p = $('#abarbPanel'); if (!p || p.hidden || all || !data()) return;
    if (!whole) return render();
    const v = host.view, s0 = v?.sections?.[v.idx]; if (s0 && v.group) syncWhole(normBook(v.group.title), host.apChap(s0));
    markCurrent(label);
  }
  function markCurrent(label) {
    if (all || !data()) return;
    const v = host.view, s0 = v && v.sections ? v.sections[v.idx] : null, pt = point(s0 ? host.apChap(s0) : null, label);
    host.$$('#abBody .abSec').forEach(el => el.classList.toggle('cur', !!pt && inSec(data().s[+el.dataset.i], pt[0], pt[1])));
  }
  function openPanel(i) { syncButton(); if (i != null) { all = false; focus = i; } $('#abarbPanel').hidden = false; render(); return true; }
  function refresh() { syncButton(); if (!$('#abarbPanel').hidden) render(); markRows(); }
  // Randmarke am ersten Vers jedes Abschnitts
  function markRows() {
    syncButton(); const v = host.view; if (!v || !v.group || v.sres || !v.sections) return;
    const rows = host.$$('#rOut .row[data-l]'); window.RowBadge.clear(rows, 'abMk');
    if (!has(v.group.title)) return;
    if (!data()) { load().then(markRows).catch(() => {}); return; }
    const chap = host.apChap(v.sections[v.idx]), xs = secsOf(v.group.title);
    for (const r of rows) {
      const pt = point(chap, r.dataset.l); if (!pt) continue;
      const hit = xs.find(([, s]) => s[1] === pt[0] && s[2] === pt[1]); if (!hit) continue;
      const s = hit[1], tip = t('Abarbanel: {}', counts(s)) + ' (' + range(s) + ')\n' + s[7].slice(0, 4).map(x => '• ' + x[2]).join('\n') + (s[7].length > 4 ? '\n…' : '');
      window.RowBadge.add(r, { cls: 'abMk', button: true, text: '❔', tip, aria: t('Abarbanel: {}', counts(s)) }).dataset.ab = hit[0];
    }
  }
  // Überblick: Fragen des Abschnitts, in dem der Vers liegt; ganzes Kapitel: die Abschnitte
  function overview(title, chap, v) {
    if (!has(title) || !/^\d+$/.test(String(chap ?? ''))) return [];
    if (!data()) { load().then(() => host.apSoon()).catch(() => {}); return null; }
    const c = +chap, xs = secsOf(title);
    if (v == null) return xs.filter(([, s]) => touches(s, c)).map(([i, s]) => `<div class="ent"><a class="abGoOv" data-i="${i}">${esc(range(s))}</a> <small class="muted">${esc(counts(s))}</small></div>`);
    const pt = point(chap, v), hit = pt && xs.find(([, s]) => inSec(s, pt[0], pt[1])); if (!hit) return [];
    const [i, s] = hit;
    return s[7].map(x => `<div class="ent abOv"><a class="abGoOv" data-i="${i}" title="${esc(x[3].length > 400 ? x[3].slice(0, 400) + ' …' : x[3])}"><b>${esc(kindName(x[1]))} ${x[0]}</b></a> ${esc(x[2])} <small class="muted">${esc(range(s))}</small></div>`);
  }
  function goto(i, bg) { const s = data().s[i]; openPanel(i); host.jumpTo(s[0] + ' ' + s[1] + ':' + s[2], bg); }

  if ($('#abarbPanel')) {
    $('#abBtn').onclick = () => { if (!$('#abarbPanel').hidden) { $('#abarbPanel').hidden = true; return; } openPanel(); };
    $('#abClose').onclick = () => { $('#abarbPanel').hidden = true; };
    const setAll = on => { all = on; $('#abFilter').value = all ? qAll : qSec; render(); $('#abarbPanel').scrollTop = 0; };
    $('#abWhole').onclick = () => { if (all) return setAll(false); whole = !whole; render(); };
    $('#abOpenAll').onclick = () => { const ds = host.$$('#abBody details'), o = !ds.every(d => d.open); ds.forEach(d => { d.open = o; const k = d.closest('.abQ').dataset.k; if (o) open.add(k); else open.delete(k); }); };
    $('#abFilter').addEventListener('input', () => { const v = $('#abFilter').value; if (all) qAll = v; else qSec = v; render(); });
    let fs = 1; try { fs = +localStorage.getItem('abFontSize') || 1; } catch { /* ohne Speicher */ }
    const setFs = v => { fs = Math.min(1.8, Math.max(0.7, Math.round(v * 10) / 10)); try { localStorage.setItem('abFontSize', String(fs)); } catch { /* ohne Speicher */ } $('#abBody').style.fontSize = fs === 1 ? '' : fs + 'em'; };
    setFs(fs);
    $('#abFsM').onclick = () => setFs(fs - 0.1); $('#abFsP').onclick = () => setFs(fs + 0.1);
    $('#abBody').addEventListener('toggle', e => { const li = e.target.closest && e.target.closest('.abQ'); if (li) { if (e.target.open) open.add(li.dataset.k); else open.delete(li.dataset.k); } }, true);
    $('#abBody').addEventListener('click', e => {
      const bg = e.metaKey || e.ctrlKey;
      const a = e.target.closest('a.aref[data-sref]'); if (a) { e.preventDefault(); Promise.resolve(host.jumpTo(a.dataset.sref, bg)).then(ok => { a.classList.toggle('dmiss', !ok); if (!ok) a.title = t('Dieser Text ist nicht in deiner Bibliothek (Reiter „Herunterladen“).'); }); return; }
      const chip = e.target.closest('button[data-ab]'); if (chip) { if (chip.dataset.ab === 'all') return setAll(true); talkOnly = !talkOnly; try { localStorage.setItem('fragenDiskussion', talkOnly ? '1' : '0'); } catch { /* ohne Speicher */ } render(); return; }
      const he = e.target.closest('.abHe[data-ref]'); if (he) { e.preventDefault(); const r = he.dataset.ref; Promise.resolve(host.jumpTo(r, bg)).then(ok => { if (!ok) window.api?.openExternal?.(window.Refs.sefariaUrl(r)); }); return; }
      const go = e.target.closest('.abGo[data-i]'); if (go) { e.preventDefault(); goto(+go.dataset.i, bg); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#abarbPanel').hidden && !$('#abarbPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) { $('#abarbPanel').hidden = true; e.stopPropagation(); } }, true);
  }
  return { overview, load, markRows, open: openPanel, refresh, select, render, available, goto };
}
return { create, BOOKS, inSec, point, urimQuestions };
})();
