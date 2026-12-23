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
  notIn: ['„{}“ ist noch nicht in Safran im Browser enthalten.', '“{}” is not in Safran in the browser yet.', '„{}” עדיין אינו כלול בספרן בדפדפן.'],
  closeTab: ['Diesen Text schließen', 'Close this text', 'סגירת הטקסט'], also: ['Auch auf {}:', 'Also in {}:', 'גם ב{}:'],
  close: ['Schließen', 'Close', 'סגירה'], prev: ['Voriges Kapitel', 'Previous chapter', 'הפרק הקודם'], next: ['Nächstes Kapitel', 'Next chapter', 'הפרק הבא'], sopt: ['Suchoptionen', 'Search options', 'אפשרויות חיפוש'], drag: ['Blatt größer oder kleiner', 'Make sheet larger or smaller', 'הגדלה או הקטנה'],
  en: ['Englisch', 'English', 'אנגלית'], he: ['Hebräisch', 'Hebrew', 'עברית'], de: ['Deutsch', 'German', 'גרמנית'],
};
const lang = () => (window.I18N && window.I18N.lang) || 'de', t = k => TXT[k][{ de: 0, en: 1, he: 2 }[lang()] ?? 1];
const I = { read: '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2z"/><path d="M12 6.500v14"/>', books: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16.5 5l3.4-.8 3 15.2-3.4.8z" transform="translate(-1.5 0)"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.500L21 21"/>', dict: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h12M9 12l3-6 3 6M10 10h4"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>' };
const svg = k => `<svg class="hI" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`, el = (tag, id, html) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; document.body.append(e); return e; };
const click = s => { const e = $(s); if (e) e.click(); return !!e; }, tab = () => root.dataset.tab || 'read', listOpen = () => { const l = $('.layout'); return !!l && !l.classList.contains('collapsed'); }, list = v => { if (listOpen() !== v) click('#togglePanel'); };
// Lesetext offen? (nicht: neuer Tab, Suchergebnis im Springen-Feld)
const searchTab = () => { const x = $('#tabbar .tab.active span'); return !!$('#rOut .sresv, #rOut .newtab') || (!!x && x.textContent.startsWith((window.I18N ? window.I18N.t('Suche') : 'Suche') + ': ')); }, reads = () => !$('#rMain')?.hidden && !!$('#rSection')?.options.length && !searchTab();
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
  const reading = reads(), name = place();
  $('#hStelle span').textContent = reading ? name : t('open'); $('#hVor').disabled = !reading || $('#prevSec').disabled; $('#hNach').disabled = !reading || $('#nextSec').disabled; $('#hAa').hidden = !reading;
  const cur = listOpen() ? 'books' : { search: 'search', dict: 'dict', notes: 'more' }[tab()] || 'read'; for (const b of nav.children) b.setAttribute('aria-current', String(b.dataset.h === cur));
  if (vers) grip.querySelector('b').textContent = `${name}${/\d$/.test(name) ? (lang() === 'de' ? ',' : ':') : ' '}${vers}`; else grip.querySelector('b').textContent = name;
}
const book = () => $('#rTitle')?.firstChild?.textContent.trim() || '';
function place() { const b = book(), s = $('#rSection'), o = s && s.selectedOptions[0] ? s.selectedOptions[0].textContent.trim() : '', n = lang() === 'de' && window.Refs?.deNames ? String(window.Refs.deNames(b) || b).split(' / ')[0] : lang() === 'he' ? $('#rTitle small')?.textContent || b : b, m = /^(?:Kapitel|Chapter|פרק)\s+(.+)$/.exec(o); return (n + ' ' + (m ? m[1] : o)).trim(); }
// Hebräische Stellen („ישעיהו ז, יד“, „ברכות ב ע״א“) und deutsch geschriebene Traktate („Mischna Pea 6,6“, „Schabbat 31a“) in die Schreibung der Bibliothek bringen
let sayT = 0; function say(x) { let d = $('#hMeldung'); if (!d) { d = document.createElement('div'); d.id = 'hMeldung'; d.setAttribute('role', 'status'); document.body.append(d); } d.textContent = x; d.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { d.hidden = true; }, 4500); }
// Tageskalender: fehlt der Traktat, öffnete sich sonst die Mischna gleichen Namens oder gar nichts
document.addEventListener('click', e => { const a = on() && e.target.closest?.('#ntCal a.calLink'); if (!a || !titles) return; const b = a.dataset.ref.replace(/\s+\d+[ab]?(:.*)?$/, ''); if (/^Jerusalem Talmud|\d[ab]$/.test(a.dataset.ref) && !titles.has(b)) { e.preventDefault(); e.stopPropagation(); say(t('notIn').replace('{}', a.textContent)); } }, true);
let titles = null; const GEM = { א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50, ס: 60, ע: 70, פ: 80, צ: 90, ק: 100, ר: 200, ש: 300, ת: 400 };
const heb = x => x.normalize('NFD').replace(/[\u0591-\u05c7'"׳״`’”]/g, ''), num = x => /^\d+$/.test(x) ? +x : [...heb(x)].reduce((n, c) => n + (GEM[c] || NaN), 0);
const key = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/sch/g, '$').replace(/sh/g, '$').replace(/tz/g, 'z').replace(/[ck]h?|q/g, 'k').replace(/ph/g, 'p').replace(/h/g, '').replace(/[vw]/g, 'b').replace(/j/g, 'y').replace(/(.)\1+/g, '$1').trim();
async function loadTitles() {
  if (!titles) { const l = await window.offline.library(); titles = new Map(); for (const e of l) { const c = (e.categories || [])[0], r = ['Tanakh', 'Talmud', 'Mishnah'].indexOf(c); if (/ on |, /.test(e.title)) continue; const x = titles.get(e.title) || { t: e.title, he: '', r: r < 0 ? 9 : r, talmud: c === 'Talmud' }; if (e.heTitle) x.he = heb(e.heTitle); titles.set(e.title, x); } }
}
async function wish(ref) {
  await loadTitles();
  const all = [...titles.values()].sort((a, b) => a.r - b.r);
  if (/[א-ת]/.test(ref)) {
    const q = heb(ref).replace(/[־–-]/g, ' ').replace(/\s+/g, ' ').trim(), bare = x => x.replace(/[יו]/g, ''), qw = q.split(' '), len = x => { const n = x.he.split(' ').length; return bare(qw.slice(0, n).join(' ').replace(/[,.:;]+$/, '')) === bare(x.he) ? n : 0; }, hit = all.map(x => [x, x.he ? len(x) : 0]).filter(x => x[1] && bare(x[0].he)).sort((a, b) => b[1] - a[1] || (q.startsWith(b[0].he) - q.startsWith(a[0].he)) || a[0].r - b[0].r).map(x => ({ ...x[0], n: x[1] }))[0]; if (!hit) return ref;
    const w = qw.slice(hit.n).join(' ').replace(/[,.:;]/g, m => (hit.talmud && m !== ',' ? (m === ':' ? ' ב' : ' א') : ' ')).split(' ').filter(x => x && !/^(פרק|דף|פסוק|משנה|עמוד)$/.test(x)); if (!w.length) return hit.t; const a = num(w[0]); if (!a) return ref;
    if (hit.talmud) return `${hit.t} ${a}${/ב$/.test(w[1] || '') ? 'b' : 'a'}`; const v = w[1] ? num(w[1]) : 0; return `${hit.t} ${a}${v ? ':' + v : ''}`;
  }
  const m = /^\s*(mischnah?|mishnah?|tosefta|talmud|bavli)?\s*([^\d]+?)\s+(\d.*)$/i.exec(ref); if (!m) return ref; const pre = (m[1] || '').toLowerCase(), mi = /^mis/.test(pre), daf = /^\d+\s*[ab]\b/i.test(m[3]); if (!pre && !daf) return ref;
  const k = key(m[2]), want = mi ? 'Mishnah ' : pre === 'tosefta' ? 'Tosefta ' : '', hit = all.find(x => want ? x.t.startsWith(want) && key(x.t.slice(want.length)) === k : x.talmud && key(x.t) === k); if (!hit) { say(t('notIn').replace('{}', ref.trim())); return null; } return `${hit.t} ${m[3].replace(/(\d)\s*,\s*(\d)/, '$1:$2')}`;
}
async function jump(ref) { try { ref = await wish(ref); } catch { /* wie eingegeben */ } if (!ref) return; go(ref); for (const ms of [150, 600, 1500]) setTimeout(() => { const x = $('#suggest'); if (x) x.hidden = true; }, ms); }
function go(ref) { const j = $('#jump'); if ($('#rMain').hidden) { const n = $('.newtab input'); if (n) { n.value = ref; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return; } } $('#rTitle').click(); j.value = ref; j.dispatchEvent(new Event('input', { bubbles: true })); j.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); j.blur(); }

// ---------- Blatt: Stelle, Aa, Mehr ----------
const row = (act, label, note = '') => `<button type="button" class="hZeile" data-a="${act}"><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</button>`;
let acts = {};
function openSheet(title, html, a) { acts = a; sheet.innerHTML = `<h3><span>${esc(title)}</span><button type="button" data-a="zu" aria-label="${t('close')}">✕</button></h3>${html}`; sheet.setAttribute('aria-label', title); sheet.classList.add('auf'); sheet.scrollTop = 0; sync(); }
const shut = () => { sheet.classList.remove('auf'); sync(); };
sheet.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a; if (k === 'zu') return shut(); if (!b.dataset.keep) shut(); const f = acts[k] || acts['*']; if (f) setTimeout(() => f(b), b.dataset.keep ? 0 : 30); });
veil.addEventListener('click', () => { const l = layer(); if (l && ['blatt', 'fassungen', 'zeilen', 'anzeige'].includes(l[0])) l[2](); setTimeout(sync, 60); });
function sheetPlace() {
  const s = $('#rSection'), reading = reads(), opts = reading ? [...s.options] : [], short = o => o.textContent.trim().replace(/^(Kapitel|Chapter|פרק)\s+/, ''), small = opts.every(o => short(o).length < 6);
  openSheet(t('open'), `<form class="hForm"><input id="hRef" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(t('ph'))}"><button class="primary" type="submit">${t('go')}</button></form>${!$('#navBack').disabled ? row('back', t('recentBack')) : ''}${row('books', t('allBooks'))}${reading && shown2('#olBtn') ? row('ol', t('outline')) : ''}${opts.length > 1 ? `<h4>${t('chap')}</h4>` + (small ? `<div class="hKap">${opts.map((o, i) => `<button type="button" data-a="kap" data-i="${i}" aria-current="${o.selected}">${esc(short(o))}</button>`).join('')}</div>` : opts.map((o, i) => `<button type="button" class="hZeile" data-a="kap" data-i="${i}">${esc(o.textContent)}</button>`).join('')) : ''}`,
    { back: () => click('#navBack'), books: () => list(true), ol: () => { click('#olBtn'); }, kap: b => { s.selectedIndex = +b.dataset.i; s.dispatchEvent(new Event('change', { bubbles: true })); scrollTo(0, 0); } });
  sheet.querySelector('form').onsubmit = e => { e.preventDefault(); const v = $('#hRef').value.trim(); if (!v) return; $('#hRef').blur(); shut(); jump(v); };
}
const shown2 = s => { const e = $(s); return !!e && !e.hidden && !e.disabled; }; // Knopf der App vorhanden und für diesen Text gedacht (die Leiste selbst ist am Handy unsichtbar)
function sheetView() {
  const th = $('#uiTheme'), fs = d => () => click(d > 0 ? '#fsPlus' : '#fsMinus');
  openSheet(t('view'), `<h4>${t('size')}</h4><div class="hWahl"><button type="button" data-a="kl" data-keep="1" aria-label="A−">A−</button><button type="button" data-a="gr" data-keep="1" aria-label="A+">A+</button></div><h4></h4>${row('ver', t('vers'), $('#verSummary').textContent.replace(/^\D+/, ''))}${shown2('#ilBtn') || $('#rOut .cell[data-mt]') ? row('il', t('il')) : ''}${row('disp', t('disp'))}<h4>${t('theme')}</h4><div class="hWahl">${[...th.options].map(o => `<button type="button" data-a="th" data-keep="1" data-v="${o.value}" aria-pressed="${o.selected}">${esc(o.textContent)}</button>`).join('')}</div>`,
    { kl: fs(-1), gr: fs(1), ver: () => { const d = $('#verBox'); if (d.open) d.open = false; click('#verSummary'); }, il: () => { let n = 0; const i = setInterval(() => { if (shown2('#ilBtn')) { clearInterval(i); click('#ilBtn'); } else if (++n > 150) clearInterval(i); }, 100); }, disp: () => click('#dispBtn'), th: b => { th.value = b.dataset.v; th.dispatchEvent(new Event('change', { bubbles: true })); for (const x of sheet.querySelectorAll('[data-a=th]')) x.setAttribute('aria-pressed', String(x === b)); } });
}
function sheetMore() {
  const reading = reads(), tabs = [...document.querySelectorAll('#tabbar .tab')], lg = $('#uiLang');
  openSheet(t('more'), row('notes', t('notes')) + (reading ? row('inbook', t('inbook')) + (shown2('#mapBtn') ? row('map', t('map')) : '') + row('sheet', t('sheet')) : '') + `<h4>${t('tabs')}</h4>` + tabs.map((x, i) => `<div class="hTab">${row('tab' + i, x.querySelector('span')?.textContent || '…', x.classList.contains('active') ? '●' : '')}<button type="button" data-a="weg${i}" data-keep="1" aria-label="${t('closeTab')}">✕</button></div>`).join('') + row('new', t('newtab')) + `<h4>${t('lang')}</h4><div class="hWahl">${[...lg.options].map(o => `<button type="button" data-a="lang" data-v="${o.value}" aria-pressed="${o.selected}">${esc(o.textContent)}</button>`).join('')}</div><h4></h4>` + (reading ? row('exp', t('exp')) : '') + row('own', t('own')) + row('get', t('get')),
    { notes: () => { list(false); click('nav [data-tab=notes]'); }, inbook: () => click('#bookSearch'), map: () => { toRead(); click('#mapBtn'); }, sheet: () => { toRead(); click('#rResearchBtn'); }, new: () => { toRead(); click('#tabNew'); }, exp: () => click('#expBtn'), own: () => click('#addOwn'), get: () => { list(false); click('#goGet'); }, lang: b => { lg.value = b.dataset.v; lg.dispatchEvent(new Event('change', { bubbles: true })); }, '*': b => { const w = /^weg(\d+)$/.exec(b.dataset.a); if (w) { tabs[+w[1]].querySelector('[data-x]')?.click(); setTimeout(sheetMore, 60); return; } const m = /^tab(\d+)$/.exec(b.dataset.a); if (m) { from = null; toRead(); tabs[+m[1]].click(); } } });
}
const toRead = () => { list(false); if (tab() !== 'read') click('nav [data-tab=read]'); };
top.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'hVor') { closeDock(); click('#prevSec'); scrollTo(0, 0); } else if (b.id === 'hNach') { closeDock(); click('#nextSec'); scrollTo(0, 0); } else if (b.id === 'hStelle') sheetPlace(); else sheetView(); });
nav.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.h !== 'more') from = null; const k = b.dataset.h; click('#wpop .wx'); if (k === 'more') return sheetMore(); if (k === 'read') toRead(); else if (k === 'books') { const v = !listOpen(); if (tab() !== 'read') click('nav [data-tab=read]'); setTimeout(() => list(v), 0); } else { list(false); if (tab() !== k) { click(`nav [data-tab=${k}]`); if (k === 'search') setTimeout(() => scrollTo(0, 0), 30); } } sync(); });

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
  const end = e => { if (!drag) return; drag = false; const d = e.clientY - y0, h = h0 + d / innerHeight * 100; if (Math.abs(d) < 8) setH(height < 30 ? 44 : 9); else if (h > 66) { setH(44); closeDock(); } else setH(h < 27 ? 9 : 44); reveal(); sync(); const stop = x => { x.preventDefault(); x.stopPropagation(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 350); }; grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end); }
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

function follow() { if (dock()?.id !== 'cmtPanel') return; const v = /[:,](\d+)$/.exec($('#cmtTitle').textContent)?.[1]; if (!v || v === vers) return; const r = $(`#rOut .row[data-l="${v}"]`); if (!r) return; for (const x of document.querySelectorAll('#rOut .row.hVers')) x.classList.remove('hVers'); vers = v; r.classList.add('hVers'); bars(); reveal(); }

// ---------- Kommentare, die es in der gewählten Sprache nicht gibt ----------
let kinds = null, missKey = '';
async function missing() {
  const body = $('#cmtBody'), p = $('#cmtPanel'); if (!body || p.hidden || !window.links) return; const L = $('#cmtLang').value, b = book(), s = $('#rSection').selectedOptions[0]?.textContent.match(/\d+/)?.[0], ttl = $('#cmtTitle').textContent, v = /:(\d+)$/.exec(ttl)?.[1], key = [b, s, v, L, lang()].join('|'); if (key === missKey && $('#cmtFehlt')) return; missKey = key; $('#cmtFehlt')?.remove(); if (!s) return;
  if (!kinds) { kinds = new Map(); for (const e of await window.offline.library()) { if (!/ on /.test(e.title)) continue; if (!kinds.has(e.title)) kinds.set(e.title, new Set()); kinds.get(e.title).add(e.kind); } }
  const names = new Map(); for (const l of await window.links.section(b, s)) { const o = String(l.other), k = o.replace(/ \d.*$/, ''); if (!kinds.has(k) || !k.endsWith(' on ' + b) || kinds.get(k).has(L)) continue; if (v && !new RegExp(`:${v}(?::|$|-)`).test(o)) continue; names.set(k.slice(0, -(4 + b.length)), kinds.get(k)); }
  if (key !== missKey || !names.size) return; const zahl = k => k === L ? -1 : [...names.values()].filter(x => x.has(k)).length, want = ['en', 'he', 'de'].sort((x, y) => zahl(y) - zahl(x))[0], list = [...names.keys()], d = document.createElement('div'); d.id = 'cmtFehlt'; $('#cmtFehlt')?.remove();
  d.innerHTML = `<button type="button"><span>${esc(t('also').replace('{}', t(want)))} <b>${esc(list.filter(x => names.get(x).has(want)).join(', '))}</b></span></button>`; d.querySelector('button').onclick = () => { const s2 = $('#cmtLang'); s2.value = want; s2.dispatchEvent(new Event('change', { bubbles: true })); }; body.before(d);
}

// ---------- Suche und Wörterbuch ----------
function searchUi() { if ($('#hSuchOpt') || !$('#sCorpora')) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'hSuchOpt'; b.onclick = () => { document.body.classList.toggle('hSuchOpt'); }; b.textContent = t('sopt') + ' ▾'; $('#sCorpora').after(b); if (on() && !localStorage.getItem('hKorpus')) { localStorage.setItem('hKorpus', '1'); $('#sCorpora [data-sc-corpus=Tanakh]')?.click(); } } // Voreinstellung am Handy: Tanach (alles zu durchsuchen lädt sehr viel)
document.addEventListener('keydown', e => { if (on() && e.key === 'Enter' && e.target.matches?.('#sq, #dictQ')) { const f = e.target; setTimeout(() => { f.blur(); for (const s of document.querySelectorAll('#suggest, #dictSug')) s.hidden = true; }, 60); } });
{ const vv = window.visualViewport; if (vv) vv.addEventListener('resize', () => document.body.classList.toggle('hTastatur', on() && innerHeight - vv.height > 150 && /INPUT|TEXTAREA/.test(document.activeElement?.tagName))); }
document.addEventListener('focusout', () => setTimeout(() => { if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) document.body.classList.remove('hTastatur'); }, 80));

// ---------- Zurück-Taste: schließt erst, was offen ist, dann vorige Stelle ----------
// Reihenfolge = was zuoberst liegt: [Name, offen?, schließen]
const down = () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), vis = q => shown($(q)), wahl = () => $('#verList')?.matches(':popover-open');
const LAYERS = [
  ['blatt', () => sheet.classList.contains('auf'), shut],
  ['dialog', () => $('dialog[open]'), () => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d.dispatchEvent(new Event('cancel', { cancelable: true })) && d.open) d.close(); }],
  ['fassungen', wahl, () => { $('#verList').hidePopover(); $('#verBox').open = false; }],
  ['zeilen', () => vis('#ilPop'), () => click('#ilBtn')], ['anzeige', () => vis('#dispPanel'), () => click('#dispClose')],
  ['wort', () => $('#wpop'), () => click('#wpop .wx')], ['mischna', () => $('#mishnahMorphPopup, #mishnahNotesPopup'), down],
  ['woerterbuecher', () => tab() === 'dict' && vis('#dictSelP'), () => click('#dictSelB')], ['stichwoerter', () => vis('#dheadPop'), () => { $('#dheadPop').hidden = true; }],
  ['notiz', () => tab() === 'notes' && $('#nwBackToList') && document.querySelector('[data-mobile-view=editor]'), () => click('#nwBackToList')],
  ['liste', () => listOpen() && tab() === 'read' && !$('#rMain').hidden, () => list(false)],
  ['herkunft', () => from && tab() === 'read' && !dock(), () => { const f = from; from = null; click(`nav [data-tab=${f.tab}]`); setTimeout(() => scrollTo(0, f.y), 60); }],
  ['bereich', () => tab() !== 'read', () => click('nav [data-tab=read]')], ['werkzeug', dock, closeDock], ['verlauf', () => !$('#navBack').disabled, () => click('#navBack')],
];
const layer = () => LAYERS.find(l => l[1]());
// Aus Suche oder Wörterbuch geöffnete Stelle: „Zurück“ führt wieder dorthin
let from = null; document.addEventListener('click', e => { if (!on()) return; const b = e.target.closest?.('#sOut') ? 'search' : e.target.closest?.('#dictOut .dsrc, #dictOut a[data-ref]') ? 'dict' : ''; if (!b || tab() !== b) return; const f = { tab: b, y: scrollY }, before = place() + location.hash; let n = 0; const i = setInterval(() => { if (tab() === 'read') { clearInterval(i); from = f; sync(); } else if (b === 'dict' && place() !== before) { clearInterval(i); toRead(); from = f; setTimeout(sync, 60); } else if (++n > 50) clearInterval(i); }, 100); }, true);
try { history.scrollRestoration = 'manual'; } catch { /* alt */ }
let guard = !!(history.state && history.state.safran), ignore = 0;
function guardSync() { if (!on()) return; const l = layer(); if (l && !guard) { history.pushState({ safran: 1 }, ''); guard = true; } }
addEventListener('popstate', () => { if (!on()) return; guard = !!(history.state && history.state.safran); if (ignore) { ignore--; return; } const l = layer(); if (l) { l[2](); setTimeout(sync, 80); } });

const hint = () => { const n = $('.newtab > p')?.lastChild; if (n && n.nodeType === 3 && n.data !== t('start')) n.data = t('start'); };
const star = () => { const b = grip.querySelector('[data-g=fav]'), m = vers && $(`#rOut .row[data-l="${CSS.escape(vers)}"] .bm`), v = m && (m.classList.contains('on') || +m.dataset.noteCount > 0) ? '★' : '☆'; if (b && b.textContent !== v) b.textContent = v; };
let named = null; function names() { const h = $('#rOut .row.head'), first = $('#rOut .row[data-l]'); if (!h || h === named) return; named = h; const n = [...h.children].slice(1).map(x => x.textContent.trim()); if (n.length < 3 && first) return; for (const r of document.querySelectorAll('#rOut .row[data-l]')) [...r.children].slice(1).forEach((c, i) => { if (n[i]) c.dataset.fassung = n[i].replace(/^.*? · /, '').slice(0, 44); }); }
function sync() { if (!on() || !$('#rSection')) return; if (!titles && $('#ntCal a')) loadTitles().catch(() => {}); bars(); hint(); star(); names(); follow(); const he = lang() === 'he' ? 'rtl' : 'ltr'; for (const x of [sheet, nav]) if (x.dir !== he) x.dir = he; veil.classList.toggle('auf', ['blatt', 'fassungen', 'zeilen', 'anzeige'].includes((layer() || [])[0])); const lk = $('#dockTabs [data-panel=link] .dock-tab-label'); if (lk && lk.textContent === 'Left') lk.textContent = 'Links'; word(); panelChanged(); searchUi(); guardSync(); missing().catch(() => {}); }
let wait = 0; const later = () => { if (!wait) wait = setTimeout(() => { wait = 0; sync(); }, 90); };
addEventListener('click', e => { if (on() && e.target.closest?.('#tree .lib-item, #recent > *')) { from = null; setTimeout(() => { list(false); sync(); }, 60); } later(); setTimeout(later, 400); }, true);
new MutationObserver(m => { if (m.some(x => !x.target.closest?.('#hTop,#hNav,#hGriff,#hBlatt'))) later(); }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'data-tab', 'open', 'disabled'] });
{ const u = Date.now(), i = setInterval(() => { if ($('#tree .lib-item')) { clearInterval(i); if (on()) list(false); sync(); } else if (Date.now() - u > 60000) clearInterval(i); }, 60); }
addEventListener('resize', () => { if (on() && $('#rOut .row.hVers')) setTimeout(reveal, 250); });
matchMedia('(max-width: 760px)').addEventListener('change', () => { if (on()) { list(false); sync(); } });
})();
