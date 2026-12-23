// Safran am Handy: Leiste oben (Stelle) und unten (Bereiche), Blätter von unten, Zurück-Taste. Bedient nur die vorhandenen Knöpfe der App.
(() => {
'use strict';
const root = document.documentElement; if (window.parent !== window) return;
const $ = s => document.querySelector(s), on = () => root.classList.contains('handy'), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TXT = {
  read: ['Lesen', 'Read', 'קריאה'], books: ['Bücher', 'Books', 'ספרים'], search: ['Suche', 'Search', 'חיפוש'], dict: ['Wörterbuch', 'Dictionary', 'מילון'], more: ['Mehr', 'More', 'עוד'],
  open: ['Stelle öffnen', 'Open a passage', 'פתיחת מקום'], ph: ['z. B. Jes 7,14 oder Berachot 2a', 'e.g. Isaiah 7:14 or Berakhot 2a', 'למשל ישעיהו ז, יד'], go: ['Öffnen', 'Open', 'פתיחה'], chap: ['Kapitel und Abschnitte', 'Chapters and sections', 'פרקים וקטעים'], allBooks: ['Alle Bücher', 'All books', 'כל הספרים'], outline: ['Gliederung', 'Outline', 'מבנה'], recentBack: ['Zurück zur vorigen Stelle', 'Back to previous passage', 'חזרה למקום הקודם'],
  view: ['Ansicht', 'View', 'תצוגה'], size: ['Schriftgröße', 'Text size', 'גודל הכתב'], vers: ['Übersetzungen und Fassungen', 'Translations and editions', 'תרגומים ומהדורות'], il: ['Zeilen unter den Wörtern', 'Lines under the words', 'שורות מתחת למילים'], disp: ['Weitere Anzeige', 'More display settings', 'הגדרות תצוגה'], theme: ['Hell oder dunkel', 'Light or dark', 'בהיר או כהה'], lang: ['Sprache', 'Language', 'שפה'],
  notes: ['Notizen', 'Notes', 'הערות'], tabs: ['Offene Texte', 'Open texts', 'טקסטים פתוחים'], newtab: ['＋ Weiteren Text öffnen', '＋ Open another text', '＋ פתיחת טקסט נוסף'], inbook: ['In diesem Buch suchen', 'Search in this book', 'חיפוש בספר זה'], sheet: ['Kapitel ins Quellenblatt', 'Chapter to source sheet', 'הוספת הפרק לדף מקורות'], exp: ['Als PDF exportieren', 'Export as PDF', 'ייצוא כ־PDF'], own: ['Eigenen Text einbinden', 'Add your own text', 'הוספת טקסט משלך'], get: ['Weitere Texte herunterladen', 'Download more texts', 'הורדת טקסטים נוספים'], fav: ['Vers merken oder Notiz', 'Bookmark verse or add note', 'סימון הפסוק או הערה'], map: ['Karte', 'Map', 'מפה'],
  start: [') und öffnen. Alle Bücher findest du unten unter „Bücher“.', ') and open it. All books are below under “Books”.', ') ולפתוח. כל הספרים נמצאים למטה תחת „ספרים“.'],
  close: ['Schließen', 'Close', 'סגירה'], prev: ['Voriges Kapitel', 'Previous chapter', 'הפרק הקודם'], next: ['Nächstes Kapitel', 'Next chapter', 'הפרק הבא'], sopt: ['Suchoptionen', 'Search options', 'אפשרויות חיפוש'], drag: ['Blatt größer oder kleiner', 'Make sheet larger or smaller', 'הגדלה או הקטנה'],
  missDe: ['Nicht auf Deutsch vorhanden:', 'Not available in German:', 'אינו קיים בגרמנית:'], missEn: ['Nicht auf Englisch vorhanden:', 'Not available in English:', 'אינו קיים באנגלית:'], missHe: ['Nicht auf Hebräisch vorhanden:', 'Not available in Hebrew:', 'אינו קיים בעברית:'], showIn: ['anzeigen auf', 'show in', 'הצגה ב'], en: ['Englisch', 'English', 'אנגלית'], he: ['Hebräisch', 'Hebrew', 'עברית'], de: ['Deutsch', 'German', 'גרמנית'],
};
const lang = () => (window.I18N && window.I18N.lang) || 'de', t = k => TXT[k][{ de: 0, en: 1, he: 2 }[lang()] ?? 1];
const I = { read: '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2z"/><path d="M12 6.500v14"/>', books: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16.5 5l3.4-.8 3 15.2-3.4.8z" transform="translate(-1.5 0)"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.500L21 21"/>', dict: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h12M9 12l3-6 3 6M10 10h4"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>' };
const svg = k => `<svg class="hI" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`, el = (tag, id, html) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; document.body.append(e); return e; };
const click = s => { const e = $(s); if (e) e.click(); return !!e; }, tab = () => root.dataset.tab || 'read', listOpen = () => { const l = $('.layout'); return !!l && !l.classList.contains('collapsed'); }, list = v => { if (listOpen() !== v) click('#togglePanel'); };
const dock = () => tab() === 'read' && $('aside.docked:not([hidden])'), shown = e => e && !e.hidden && e.getClientRects().length > 0;

// ---------- Leisten ----------
const top = el('div', 'hTop', ''), nav = el('nav', 'hNav', ''), grip = el('div', 'hGriff', ''), veil = el('div', 'hSchleier', ''), sheet = el('div', 'hBlatt', ''); sheet.setAttribute('role', 'dialog');
let drawn = '';
function bars() {
  if (drawn !== lang()) {
    drawn = lang();
    top.innerHTML = `<button type="button" id="hVor" aria-label="${t('prev')}">${svg('left')}</button><button type="button" id="hStelle"><span></span></button><button type="button" id="hNach" aria-label="${t('next')}">${svg('right')}</button><button type="button" id="hAa" aria-label="${t('view')}">Aa</button>`;
    nav.innerHTML = ['read', 'books', 'search', 'dict', 'more'].map(k => `<button type="button" data-h="${k}">${svg(k)}<span>${t(k)}</span></button>`).join('');
    grip.innerHTML = `<button type="button" data-g="fav" aria-label="${t('fav')}" title="${t('fav')}">☆</button><b></b><button type="button" data-g="close" aria-label="${t('close')}">✕</button>`;
  }
  const reading = !$('#rMain')?.hidden && !!$('#rSection')?.options.length, name = place();
  $('#hStelle span').textContent = reading ? name : t('open'); $('#hVor').disabled = !reading || $('#prevSec').disabled; $('#hNach').disabled = !reading || $('#nextSec').disabled; $('#hAa').hidden = !reading;
  const cur = listOpen() ? 'books' : { search: 'search', dict: 'dict', notes: 'more' }[tab()] || 'read'; for (const b of nav.children) b.setAttribute('aria-current', String(b.dataset.h === cur));
  if (vers) grip.querySelector('b').textContent = `${name}${/\d$/.test(name) ? (lang() === 'de' ? ',' : ':') : ' '}${vers}`; else grip.querySelector('b').textContent = name;
}
const book = () => $('#rTitle')?.firstChild?.textContent.trim() || '';
function place() { const b = book(), s = $('#rSection'), o = s && s.selectedOptions[0] ? s.selectedOptions[0].textContent.trim() : '', n = lang() === 'de' && window.Refs?.deNames ? String(window.Refs.deNames(b) || b).split(' / ')[0] : lang() === 'he' ? $('#rTitle small')?.textContent || b : b, m = /^(?:Kapitel|Chapter|פרק)\s+(.+)$/.exec(o); return (n + ' ' + (m ? m[1] : o)).trim(); }
function jump(ref) { const j = $('#jump'); if ($('#rMain').hidden) { const n = $('.newtab input'); if (n) { n.value = ref; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return; } } $('#rTitle').click(); j.value = ref; j.dispatchEvent(new Event('input', { bubbles: true })); j.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); j.blur(); }

// ---------- Blatt: Stelle, Aa, Mehr ----------
const row = (act, label, note = '') => `<button type="button" class="hZeile" data-a="${act}"><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</button>`;
let acts = {};
function openSheet(title, html, a) { acts = a; sheet.innerHTML = `<h3><span>${esc(title)}</span><button type="button" data-a="zu" aria-label="${t('close')}">✕</button></h3>${html}`; sheet.setAttribute('aria-label', title); sheet.classList.add('auf'); veil.classList.add('auf'); sheet.scrollTop = 0; sync(); }
const shut = () => { sheet.classList.remove('auf'); veil.classList.remove('auf'); sync(); };
sheet.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a; if (k === 'zu') return shut(); if (!b.dataset.keep) shut(); const f = acts[k] || acts['*']; if (f) setTimeout(() => f(b), b.dataset.keep ? 0 : 30); });
veil.addEventListener('click', shut);
function sheetPlace() {
  const s = $('#rSection'), reading = !$('#rMain').hidden, opts = reading ? [...s.options] : [], short = o => o.textContent.trim().replace(/^(Kapitel|Chapter|פרק)\s+/, ''), small = opts.every(o => short(o).length < 6);
  openSheet(t('open'), `<form class="hForm"><input id="hRef" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(t('ph'))}"><button class="primary" type="submit">${t('go')}</button></form>${reading && !$('#navBack').disabled ? row('back', t('recentBack')) : ''}${row('books', t('allBooks'))}${reading && shown2('#olBtn') ? row('ol', t('outline')) : ''}${opts.length > 1 ? `<h4>${t('chap')}</h4>` + (small ? `<div class="hKap">${opts.map((o, i) => `<button type="button" data-a="kap" data-i="${i}" aria-current="${o.selected}">${esc(short(o))}</button>`).join('')}</div>` : opts.map((o, i) => `<button type="button" class="hZeile" data-a="kap" data-i="${i}">${esc(o.textContent)}</button>`).join('')) : ''}`,
    { back: () => click('#navBack'), books: () => list(true), ol: () => { click('#olBtn'); }, kap: b => { s.selectedIndex = +b.dataset.i; s.dispatchEvent(new Event('change', { bubbles: true })); scrollTo(0, 0); } });
  sheet.querySelector('form').onsubmit = e => { e.preventDefault(); const v = $('#hRef').value.trim(); if (!v) return; $('#hRef').blur(); shut(); jump(v); };
}
const shown2 = s => { const e = $(s); return !!e && !e.hidden && !e.disabled; }; // Knopf der App vorhanden und für diesen Text gedacht (die Leiste selbst ist am Handy unsichtbar)
function sheetView() {
  const th = $('#uiTheme'), fs = d => () => click(d > 0 ? '#fsPlus' : '#fsMinus');
  openSheet(t('view'), `<h4>${t('size')}</h4><div class="hWahl"><button type="button" data-a="kl" data-keep="1" aria-label="A−">A−</button><button type="button" data-a="gr" data-keep="1" aria-label="A+">A+</button></div><h4></h4>${row('ver', t('vers'), $('#verSummary').textContent.replace(/^\D+/, ''))}${shown2('#ilBtn') ? row('il', t('il')) : ''}${row('disp', t('disp'))}<h4>${t('theme')}</h4><div class="hWahl">${[...th.options].map(o => `<button type="button" data-a="th" data-keep="1" data-v="${o.value}" aria-pressed="${o.selected}">${esc(o.textContent)}</button>`).join('')}</div>`,
    { kl: fs(-1), gr: fs(1), ver: () => { const d = $('#verBox'); if (d.open) d.open = false; click('#verSummary'); }, il: () => click('#ilBtn'), disp: () => click('#dispBtn'), th: b => { th.value = b.dataset.v; th.dispatchEvent(new Event('change', { bubbles: true })); for (const x of sheet.querySelectorAll('[data-a=th]')) x.setAttribute('aria-pressed', String(x === b)); } });
}
function sheetMore() {
  const reading = !$('#rMain').hidden, tabs = [...document.querySelectorAll('#tabbar .tab')], lg = $('#uiLang');
  openSheet(t('more'), row('notes', t('notes')) + (reading ? row('inbook', t('inbook')) + (shown2('#mapBtn') ? row('map', t('map')) : '') + row('sheet', t('sheet')) : '') + `<h4>${t('tabs')}</h4>` + tabs.map((x, i) => row('tab' + i, x.querySelector('span')?.textContent || '…', x.classList.contains('active') ? '●' : '')).join('') + row('new', t('newtab')) + `<h4>${t('lang')}</h4><div class="hWahl">${[...lg.options].map(o => `<button type="button" data-a="lang" data-v="${o.value}" aria-pressed="${o.selected}">${esc(o.textContent)}</button>`).join('')}</div><h4></h4>` + (reading ? row('exp', t('exp')) : '') + row('own', t('own')) + row('get', t('get')),
    { notes: () => { list(false); click('nav [data-tab=notes]'); }, inbook: () => click('#bookSearch'), map: () => { toRead(); click('#mapBtn'); }, sheet: () => { toRead(); click('#rResearchBtn'); }, new: () => { toRead(); click('#tabNew'); }, exp: () => click('#expBtn'), own: () => click('#addOwn'), get: () => { list(false); click('#goGet'); }, lang: b => { lg.value = b.dataset.v; lg.dispatchEvent(new Event('change', { bubbles: true })); }, '*': b => { const m = /^tab(\d+)$/.exec(b.dataset.a); if (m) { toRead(); tabs[+m[1]].click(); } } });
}
const toRead = () => { list(false); if (tab() !== 'read') click('nav [data-tab=read]'); };
top.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'hVor') { closeDock(); click('#prevSec'); scrollTo(0, 0); } else if (b.id === 'hNach') { closeDock(); click('#nextSec'); scrollTo(0, 0); } else if (b.id === 'hStelle') sheetPlace(); else sheetView(); });
nav.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.h; click('#wpop .wx'); if (k === 'more') return sheetMore(); if (k === 'read') toRead(); else if (k === 'books') { const v = !listOpen(); if (tab() !== 'read') click('nav [data-tab=read]'); setTimeout(() => list(v), 0); } else { list(false); if (tab() !== k) { click(`nav [data-tab=${k}]`); if (k === 'search') setTimeout(() => scrollTo(0, 0), 30); } } sync(); });

// ---------- Werkzeugblatt: Vers bleibt sichtbar, Griff zum Ziehen ----------
let vers = '', height = 44; const setH = h => { height = h; root.style.setProperty('--hBlatt', h + 'dvh'); };
function closeDock() { for (const a of document.querySelectorAll('aside.docked:not([hidden])')) { const c = a.querySelector('[id$=Close]'); if (c) c.click(); else a.hidden = true; } }
function reveal() { // gewählten Vers über das Blatt rollen: Ende des Verses an die Blattkante, höchstens bis der Anfang oben steht
  const r = $('#rOut .row.hVers'); if (!r || !dock() || height < 30) return; const q = root.classList.contains('quer'), oben = top.getBoundingClientRect().bottom + 6, unten = q ? innerHeight - nav.offsetHeight : grip.getBoundingClientRect().top - 8, b = r.getBoundingClientRect();
  const d = b.top < oben || b.height > unten - oben ? b.top - oben : b.bottom > unten ? b.bottom - unten : 0; if (Math.abs(d) > 2) scrollBy({ top: d, behavior: 'smooth' });
}
document.addEventListener('click', e => { if (!on()) return; const r = e.target.closest?.('#rOut .row[data-l]'); if (r) { for (const x of document.querySelectorAll('#rOut .row.hVers')) x.classList.remove('hVers'); vers = r.dataset.l; if (e.target.closest('.lab')) { r.classList.add('hVers'); if (height < 30) setH(44); setTimeout(reveal, 350); setTimeout(reveal, 1200); } setTimeout(sync, 60); } }, true);
grip.addEventListener('click', e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g === 'close') closeDock(); else if (g === 'fav') $(`#rOut .row[data-l="${CSS.escape(vers)}"] .bm`)?.click(); sync(); });
{ let y0 = 0, h0 = 0, drag = false; grip.addEventListener('pointerdown', e => { if (e.target.closest('button') || root.classList.contains('quer')) return; y0 = e.clientY; h0 = height; drag = true; grip.setPointerCapture(e.pointerId); }); grip.addEventListener('pointermove', e => { if (drag) root.style.setProperty('--hBlatt', Math.max(8, Math.min(88, h0 + (e.clientY - y0) / innerHeight * 100)) + 'dvh'); });
  const end = e => { if (!drag) return; drag = false; const d = e.clientY - y0, h = h0 + d / innerHeight * 100; if (Math.abs(d) < 8) setH(height < 30 ? 44 : 9); else if (h > 66) { setH(44); closeDock(); } else setH(h < 27 ? 9 : 44); reveal(); sync(); }; grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end); }
// Wort: angetipptes Wort über das Wortblatt holen; die Wortkarte füllt fast den Schirm
let pop = null; function word() { const w = $('#wpop'); if (w === pop) return; pop = w; if (!w || root.classList.contains('quer')) return; setTimeout(() => { const s = $('#rOut .w.sel, #rOut .sel'); if (!s || !w.isConnected) return; const d = s.getBoundingClientRect().bottom + 40 - w.getBoundingClientRect().top; if (d > 0) scrollBy({ top: d, behavior: 'smooth' }); }, 120); }
let panel = ''; function panelChanged() { const d = dock(), id = d ? d.id : ''; if (id === panel) return; const was = panel; panel = id; const gross = /^(formsPanel|mapPanel)$/; if (gross.test(id)) setH(9); else if (gross.test(was) || !id) setH(44); if (id) setTimeout(() => { reveal(); $(`#dockTabs [aria-selected=true]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, 200); }

// ---------- Karte: kennt nur Maus und Mausrad; Finger werden übersetzt (gilt auch für Tablets) ----------
{ const cv = $('#mapCv'); if (cv) {
  let one = null, two = null, last = { t: 0, x: 0, y: 0 };
  const fire = (type, x, y, at = cv, more = {}) => at.dispatchEvent(new (type === 'wheel' ? WheelEvent : MouseEvent)(type, { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0, ...more }));
  const pair = l => { const [a, b] = l; return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 }; }, drop = () => fire('mouseup', 0, 0, window); // Loslassen neben der Karte wählt keinen Ort
  cv.addEventListener('touchstart', e => { e.preventDefault(); const l = e.targetTouches; if (l.length === 1) { one = { x: l[0].clientX, y: l[0].clientY, moved: false }; two = null; } else if (l.length === 2) { if (one && one.moved) drop(); one = null; two = pair(l); fire('mousedown', two.x, two.y); } }, { passive: false });
  cv.addEventListener('touchmove', e => { e.preventDefault(); const l = e.targetTouches;
    if (two && l.length >= 2) { const n = pair(l); fire('mousemove', n.x, n.y); fire('wheel', n.x, n.y, cv, { ctrlKey: true, deltaY: -Math.log(n.d / two.d) / 0.012 }); fire('mousedown', n.x, n.y); two = n; }
    else if (one && l.length === 1) { const { clientX: x, clientY: y } = l[0]; if (!one.moved) { if (Math.hypot(x - one.x, y - one.y) < 8) return; one.moved = true; fire('mousedown', one.x, one.y); } fire('mousemove', x, y); } }, { passive: false });
  const end = e => { e.preventDefault(); if (two) { drop(); two = null; const l = e.targetTouches; one = l.length === 1 ? { x: l[0].clientX, y: l[0].clientY, moved: true } : null; if (one) fire('mousedown', one.x, one.y); return; }
    if (!one) return; const { x, y, moved } = one; one = null; if (moved) return drop(); if (e.type === 'touchcancel') return;
    if (e.timeStamp - last.t < 320 && Math.hypot(x - last.x, y - last.y) < 30) { last.t = 0; fire('dblclick', x, y); return; } last = { t: e.timeStamp, x, y }; fire('mousedown', x, y); fire('mouseup', x, y); };
  cv.addEventListener('touchend', end, { passive: false }); cv.addEventListener('touchcancel', end, { passive: false });
} }

// ---------- Kommentare, die es in der gewählten Sprache nicht gibt ----------
let kinds = null, missKey = '';
async function missing() {
  const body = $('#cmtBody'), p = $('#cmtPanel'); if (!body || p.hidden || !window.links) return; const L = $('#cmtLang').value, b = book(), s = $('#rSection').selectedOptions[0]?.textContent.match(/\d+/)?.[0], ttl = $('#cmtTitle').textContent, v = /:(\d+)$/.exec(ttl)?.[1], key = [b, s, v, L, lang()].join('|'); if (key === missKey && $('#cmtFehlt')) return; missKey = key; $('#cmtFehlt')?.remove(); if (!s) return;
  if (!kinds) { kinds = new Map(); for (const e of await window.offline.library()) { if (!/ on /.test(e.title)) continue; if (!kinds.has(e.title)) kinds.set(e.title, new Set()); kinds.get(e.title).add(e.kind); } }
  const names = new Map(); for (const l of await window.links.section(b, s)) { const o = String(l.other), k = o.replace(/ \d.*$/, ''); if (!kinds.has(k) || !k.endsWith(' on ' + b) || kinds.get(k).has(L)) continue; if (v && !new RegExp(`:${v}(?::|$|-)`).test(o)) continue; names.set(k.slice(0, -(4 + b.length)), kinds.get(k)); }
  if (key !== missKey || !names.size) return; const zahl = k => k === L ? -1 : [...names.values()].filter(x => x.has(k)).length, want = ['en', 'he', 'de'].sort((x, y) => zahl(y) - zahl(x))[0], list = [...names.keys()], d = document.createElement('div'); d.id = 'cmtFehlt'; $('#cmtFehlt')?.remove();
  d.innerHTML = `${esc(t({ de: 'missDe', en: 'missEn', he: 'missHe' }[L]))} <b>${esc(list.slice(0, 5).join(', '))}${list.length > 5 ? ' …' : ''}</b><br><button type="button">${esc(t('showIn'))}${lang() === 'he' ? '' : ' '}${esc(t(want))}</button>`; d.querySelector('button').onclick = () => { const s2 = $('#cmtLang'); s2.value = want; s2.dispatchEvent(new Event('change', { bubbles: true })); }; body.before(d);
}

// ---------- Suche und Wörterbuch ----------
function searchUi() { if ($('#hSuchOpt') || !$('#sCorpora')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'hSuchOpt'; b.onclick = () => { document.body.classList.toggle('hSuchOpt'); }; b.textContent = t('sopt') + ' ▾'; $('#sCorpora').after(b); if (on() && !localStorage.getItem('hKorpus')) { localStorage.setItem('hKorpus', '1'); $('#sCorpora [data-sc-corpus=Tanakh]')?.click(); } } // Voreinstellung am Handy: Tanach (alles zu durchsuchen lädt sehr viel)
document.addEventListener('keydown', e => { if (on() && e.key === 'Enter' && e.target.matches?.('#sq, #dictQ')) { const f = e.target; setTimeout(() => { f.blur(); for (const s of document.querySelectorAll('#suggest, #dictSug')) s.hidden = true; }, 60); } });
{ const vv = window.visualViewport; if (vv) vv.addEventListener('resize', () => document.body.classList.toggle('hTastatur', on() && innerHeight - vv.height > 150 && /INPUT|TEXTAREA/.test(document.activeElement?.tagName))); }
document.addEventListener('focusout', () => setTimeout(() => { if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) document.body.classList.remove('hTastatur'); }, 80));

// ---------- Zurück-Taste: schließt erst, was offen ist, dann vorige Stelle ----------
const layer = () => sheet.classList.contains('auf') ? 'sheet' : $('dialog[open]') ? 'dialog' : shown($('#verList')) && $('#verList').matches(':popover-open') ? 'ver' : shown($('#ilPop')) ? 'il' : shown($('#dispPanel')) ? 'disp' : $('#wpop') ? 'wort' : listOpen() && tab() === 'read' && !$('#rMain').hidden ? 'liste' : tab() !== 'read' ? 'tab' : dock() ? 'dock' : !$('#navBack').disabled ? 'verlauf' : '';
const close = { sheet: shut, dialog: () => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d.dispatchEvent(new Event('cancel', { cancelable: true })) && d.open) d.close(); }, ver: () => { const d = $('#verBox'); if (d.open) d.open = false; click('#verSummary'); }, il: () => click('#ilBtn'), disp: () => click('#dispClose'), wort: () => click('#wpop .wx'), liste: () => list(false), tab: () => click('nav [data-tab=read]'), dock: closeDock, verlauf: () => click('#navBack') };
try { history.scrollRestoration = 'manual'; } catch { /* alt */ }
let guard = !!(history.state && history.state.safran), ignore = 0;
function guardSync() { if (!on()) return; const l = layer(); if (l && !guard) { history.pushState({ safran: 1 }, ''); guard = true; } }
addEventListener('popstate', () => { if (!on()) return; guard = !!(history.state && history.state.safran); if (ignore) { ignore--; return; } const l = layer(); if (l) { close[l](); setTimeout(sync, 80); } });

const hint = () => { const n = $('.newtab > p')?.lastChild; if (n && n.nodeType === 3 && n.data !== t('start')) n.data = t('start'); };
function sync() { if (!on() || !$('#rSection')) return; bars(); hint(); word(); panelChanged(); searchUi(); guardSync(); missing().catch(() => {}); }
let wait = 0; const later = () => { if (!wait) wait = setTimeout(() => { wait = 0; sync(); }, 90); };
addEventListener('click', e => { if (on() && e.target.closest?.('#tree .lib-item, #recent > *')) setTimeout(() => { list(false); sync(); }, 60); later(); setTimeout(later, 400); });
new MutationObserver(m => { if (m.some(x => !x.target.closest?.('#hTop,#hNav,#hGriff,#hBlatt'))) later(); }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'data-tab', 'open', 'disabled'] });
{ const u = Date.now(), i = setInterval(() => { if ($('#tree .lib-item')) { clearInterval(i); if (on()) list(false); sync(); } else if (Date.now() - u > 60000) clearInterval(i); }, 60); }
matchMedia('(max-width: 760px)').addEventListener('change', () => { if (on()) { list(false); sync(); } });
})();
