// Safran am Handy: Leiste oben (Stelle) und unten (Bereiche), Blätter von unten, Zurück-Taste. Bedient nur die vorhandenen Knöpfe der App.
(() => {
'use strict';
const root = document.documentElement; if (window.parent !== window) return;
const $ = s => document.querySelector(s), on = () => root.classList.contains('handy'), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TXT = {
  read: ['Lesen', 'Read', 'קריאה'], books: ['Bücher', 'Books', 'ספרים'], search: ['Suche', 'Search', 'חיפוש'], dict: ['Wörterbuch', 'Dictionary', 'מילון'], more: ['Mehr', 'More', 'עוד'],
  open: ['Stelle öffnen', 'Open a passage', 'פתיחת מקום'], ph: ['Stelle, Wort, Name …', 'Passage, word, name …', 'מקור, מילה, שם …'], go: ['Öffnen', 'Open', 'פתיחה'], chap: ['Kapitel und Abschnitte', 'Chapters and sections', 'פרקים וקטעים'], pick: ['Buch wählen', 'Choose a book', 'בחירת ספר'], outline: ['Gliederung', 'Outline', 'מבנה'], recentBack: ['Zurück zur vorigen Stelle', 'Back to previous passage', 'חזרה למקום הקודם'],
  last: ['Zuletzt gelesen', 'Recently read', 'נקרא לאחרונה'], backS: ['‹ Zurück', '‹ Back', '‹ חזרה'], tora: ['Tora', 'Torah', 'תורה'], neviim: ['Propheten', 'Prophets', 'נביאים'], ketuvim: ['Schriften', 'Writings', 'כתובים'],
  tanach: ['Tanach', 'Tanakh', 'תנ״ך'], mischna: ['Mischna', 'Mishnah', 'משנה'], bavli: ['Bavli', 'Bavli', 'בבלי'], jeruschalmi: ['Jeruschalmi', 'Yerushalmi', 'ירושלמי'], seraim: ['Seraim', 'Zeraim', 'זרעים'], moed: ['Moed', 'Moed', 'מועד'], naschim: ['Naschim', 'Nashim', 'נשים'], nesikin: ['Nesikin', 'Nezikin', 'נזיקין'], kodaschim: ['Kodaschim', 'Kodashim', 'קדשים'], toharot: ['Toharot', 'Tahorot', 'טהרות'],
  view: ['Ansicht', 'View', 'תצוגה'], size: ['Schriftgröße', 'Text size', 'גודל הכתב'], vers: ['Übersetzungen und Fassungen', 'Translations and editions', 'תרגומים ומהדורות'], disp: ['Weitere Anzeige', 'More display settings', 'הגדרות תצוגה'], theme: ['Hell oder dunkel', 'Light or dark', 'בהיר או כהה'], lang: ['Sprache', 'Language', 'שפה'],
  notes: ['Notizen', 'Notes', 'הערות'], tabs: ['Offene Texte', 'Open texts', 'טקסטים פתוחים'], newtab: ['＋ Weiteren Text öffnen', '＋ Open another text', '＋ פתיחת טקסט נוסף'], sheet: ['Kapitel ins Quellenblatt', 'Chapter to source sheet', 'הוספת הפרק לדף מקורות'], exp: ['Als PDF exportieren', 'Export as PDF', 'ייצוא כ־PDF'], own: ['Eigenen Text einbinden', 'Add your own text', 'הוספת טקסט משלך'], get: ['Weitere Texte herunterladen', 'Download more texts', 'הורדת טקסטים נוספים'], about: ['Über Safran und Download', 'About Safran and download', 'על Safran והורדה'], fav: ['Vers merken oder Notiz', 'Bookmark verse or add note', 'סימון הפסוק או הערה'], map: ['Karte', 'Map', 'מפה'],
  start: [') und öffnen. Alle Bücher findest du unten unter „Bücher“.', ') and open it. All books are below under “Books”.', ') ולפתוח. כל הספרים נמצאים למטה תחת „ספרים“.'],
  noRef: ['Diese Stelle gibt es nicht: {}', 'There is no such passage: {}', 'אין מקום כזה: {}'],
  notIn: ['„{}“ ist noch nicht in Safran im Browser enthalten.', '“{}” is not in Safran in the browser yet.', '„{}” עדיין אינו כלול בספרן בדפדפן.'],
  pvNone: ['Keine Vorschau möglich.', 'No preview available.', 'אין תצוגה מקדימה.'], pvLoad: ['Vorschau lädt …', 'Loading preview …', 'טוען תצוגה מקדימה …'], inTab: ['In neuem Tab', 'In new tab', 'בלשונית חדשה'], bgTab: ['In neuem Tab geöffnet', 'Opened in new tab', 'נפתח בלשונית חדשה'], addTab: ['Neuer Tab', 'New tab', 'לשונית חדשה'],
  nums: ['Nummern', 'Numbers', 'מספרים'], heads: ['Überschriften', 'Headings', 'כותרות'], filter: ['Überschriften filtern …', 'Filter headings …', 'סינון כותרות …'], none: ['Nichts gefunden.', 'Nothing found.', 'לא נמצא דבר.'],
  allTan: ['Nur im Tanach suchen', 'Search only the Tanakh', 'חיפוש בתנ״ך בלבד'], allGo: ['Trotzdem alles durchsuchen', 'Search everything anyway', 'לחפש בכול בכל זאת'],
  share: ['Link zum Vers teilen', 'Share link to this verse', 'שיתוף קישור לפסוק'], copied: ['Link kopiert: {}', 'Link copied: {}', 'הקישור הועתק: {}'],
  closeTab: ['Diesen Text schließen', 'Close this text', 'סגירת הטקסט'], also: ['Auch auf {}:', 'Also in {}:', 'גם ב{}:'],
  close: ['Schließen', 'Close', 'סגירה'], prev: ['Voriges Kapitel', 'Previous chapter', 'הפרק הקודם'], next: ['Nächstes Kapitel', 'Next chapter', 'הפרק הבא'], sopt: ['Suchoptionen', 'Search options', 'אפשרויות חיפוש'], drag: ['Blatt größer oder kleiner', 'Make sheet larger or smaller', 'הגדלה או הקטנה'],
  en: ['Englisch', 'English', 'אנגלית'], he: ['Hebräisch', 'Hebrew', 'עברית'], de: ['Deutsch', 'German', 'גרמנית'],
};
const lang = () => (window.I18N && window.I18N.lang) || 'de', t = k => TXT[k][{ de: 0, en: 1, he: 2 }[lang()] ?? 1];
const I = { read: '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2z"/><path d="M12 6.500v14"/>', books: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16.5 5l3.4-.8 3 15.2-3.4.8z" transform="translate(-1.5 0)"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.500L21 21"/>', dict: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h12M9 12l3-6 3 6M10 10h4"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  // Zeilen in „Mehr“ und „Ansicht“: Schlüssel = data-a der Zeile
  notes: '<path d="M4 20l1-4L16.500 4.500l3 3L8 19z"/><path d="M14 7l3 3"/>', zeit: '<path d="M7 3.500h10M7 20.500h10M8 3.500c0 5 8 5.500 8 8.500s-8 3.500-8 8.500M16 3.500c0 5-8 5.500-8 8.500s8 3.500 8 8.500"/>', map: '<path d="M3.500 6.500l5.500-2 6 2 5.500-2v13l-5.500 2-6-2-5.500 2zM9 4.500v13M15 6.500v13"/>',
  sheet: '<path d="M13.500 3.500H6v17h12V8zM13.500 3.500V8H18M12 11v6M9 14h6"/>', exp: '<path d="M12 14.500V3.500M8 7l4-3.500L16 7M4.500 14v6.500h15V14"/>', own: '<path d="M13.500 3.500H6v17h12V8zM13.500 3.500V8H18M9 12h6M9 15.500h6"/>', get: '<path d="M12 3.500v11M8 11l4 3.500 4-3.500M4.500 14v6.500h15V14"/>',
  tour: '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>', about: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500v.1"/>', ver: '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>', disp: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>' };
I.karte = I.map; const svg = k => `<svg class="hI" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`, el = (tag, id, html) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; document.body.append(e); return e; };
const click = s => { const e = $(s); if (e) e.click(); return !!e; }, tab = () => root.dataset.tab || 'read', listOpen = () => { const l = $('.layout'); return !!l && !l.classList.contains('collapsed'); }, list = v => { if (listOpen() !== v) click('#togglePanel'); };
// Lesetext offen? (nicht: neuer Tab, Suchergebnis im Springen-Feld)
const searchTab = () => { const x = $('#tabbar .tab.active span'); return !!$('#rOut .sresv, #rOut .newtab') || (!!x && x.textContent.startsWith((window.I18N ? window.I18N.t('Suche') : 'Suche') + ': ')); }, reads = () => !$('#rMain')?.hidden && !!$('#rSection')?.options.length && !searchTab();
const dock = () => tab() === 'read' && $('aside.docked:not([hidden])'), shown = e => e && !e.hidden && e.getClientRects().length > 0;

// ---------- Leisten ----------
const top = el('div', 'hTop', ''), nav = el('nav', 'hNav', ''), grip = el('div', 'hGriff', ''), veil = el('div', 'hSchleier', ''), strip = el('div', 'hTabs', ''), sheet = el('div', 'hBlatt', ''); sheet.setAttribute('role', 'dialog');
let drawn = '';
function bars() {
  if (drawn !== lang()) {
    drawn = lang();
    top.innerHTML = `<button type="button" id="hVor" aria-label="${t('prev')}">${svg('left')}</button><button type="button" id="hStelle"><span></span></button><button type="button" id="hNach" aria-label="${t('next')}">${svg('right')}</button><button type="button" id="hPlus" aria-label="${t('addTab')}">＋</button><button type="button" id="hAa" aria-label="${t('view')}">Aa</button>`;
    nav.innerHTML = ['read', 'books', 'search', 'dict', 'more'].map(k => `<button type="button" data-h="${k}">${svg(k)}<span>${t(k)}</span></button>`).join('');
    grip.innerHTML = `<button type="button" data-g="fav" aria-label="${t('fav')}" title="${t('fav')}">☆</button><button type="button" data-g="share" aria-label="${t('share')}" title="${t('share')}"><svg class="hI" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-3.500L16 7M6 11H5v9.500h14V11h-1"/></svg></button><b></b><i></i><button type="button" data-g="close" aria-label="${t('close')}">✕</button>`;
  }
  const reading = reads(), name = place();
  if (reading) remember();
  $('#hStelle span').textContent = reading ? name : t('open'); $('#hVor').disabled = !reading || $('#prevSec').disabled; $('#hNach').disabled = !reading || $('#nextSec').disabled; $('#hAa').hidden = !reading;
  const cur = listOpen() ? 'books' : { search: 'search', dict: 'dict', notes: 'more', karte: 'more' }[tab()] || 'read'; for (const b of nav.children) b.setAttribute('aria-current', String(b.dataset.h === cur));
  if (vers) grip.querySelector('b').textContent = `${name}${/\d$/.test(name) ? (lang() === 'de' ? ',' : ':') : ' '}${vers}`; else grip.querySelector('b').textContent = name;
}
const book = () => window.OwnNames.real($('#rTitle')?.firstChild?.textContent.trim() || '');
const deName = b => String(window.Refs?.deNames?.(b) || b).split(' / ')[0];
// Tanach fürs Stellenblatt: [Titel, Kapitelzahl, hebräischer Name]
const TANACH = { tora: [['Genesis', 50, 'בראשית'], ['Exodus', 40, 'שמות'], ['Leviticus', 27, 'ויקרא'], ['Numbers', 36, 'במדבר'], ['Deuteronomy', 34, 'דברים']],
  neviim: [['Joshua', 24, 'יהושע'], ['Judges', 21, 'שופטים'], ['I Samuel', 31, 'שמואל א'], ['II Samuel', 24, 'שמואל ב'], ['I Kings', 22, 'מלכים א'], ['II Kings', 25, 'מלכים ב'], ['Isaiah', 66, 'ישעיהו'], ['Jeremiah', 52, 'ירמיהו'], ['Ezekiel', 48, 'יחזקאל'], ['Hosea', 14, 'הושע'], ['Joel', 4, 'יואל'], ['Amos', 9, 'עמוס'], ['Obadiah', 1, 'עובדיה'], ['Jonah', 4, 'יונה'], ['Micah', 7, 'מיכה'], ['Nahum', 3, 'נחום'], ['Habakkuk', 3, 'חבקוק'], ['Zephaniah', 3, 'צפניה'], ['Haggai', 2, 'חגי'], ['Zechariah', 14, 'זכריה'], ['Malachi', 3, 'מלאכי']],
  ketuvim: [['Psalms', 150, 'תהלים'], ['Proverbs', 31, 'משלי'], ['Job', 42, 'איוב'], ['Song of Songs', 8, 'שיר השירים'], ['Ruth', 4, 'רות'], ['Lamentations', 5, 'איכה'], ['Ecclesiastes', 12, 'קהלת'], ['Esther', 10, 'אסתר'], ['Daniel', 12, 'דניאל'], ['Ezra', 10, 'עזרא'], ['Nehemiah', 13, 'נחמיה'], ['I Chronicles', 29, 'דברי הימים א'], ['II Chronicles', 36, 'דברי הימים ב']] };
// Traktate: Name|deutsch|hebräisch|Kapitel Mischna|Kapitel Jeruschalmi (0: keiner)|letztes Blatt im Bavli als Index (2 = 2a, 0: keiner)
const SEDER = {
  seraim: 'Berakhot|Berachot|ברכות|9|9|126;Peah|Pea|פאה|8|8|0;Demai|Demai|דמאי|7|7|0;Kilayim|Kilajim|כלאים|9|9|0;Sheviit|Schewiit|שביעית|10|10|0;Terumot|Terumot|תרומות|11|11|0;Maasrot|Maasrot|מעשרות|5|5|0;Maaser Sheni|Maaser Scheni|מעשר שני|5|5|0;Challah|Challa|חלה|4|4|0;Orlah|Orla|ערלה|3|3|0;Bikkurim|Bikkurim|ביכורים|4|3|0',
  moed: 'Shabbat|Schabbat|שבת|24|24|313;Eruvin|Eruwin|עירובין|10|10|208;Pesachim|Pesachim|פסחים|10|10|241;Shekalim|Schekalim|שקלים|8|8|0;Yoma|Joma|יומא|8|8|174;Sukkah|Sukka|סוכה|5|5|111;Beitzah|Beza|ביצה|5|5|79;Rosh Hashanah|Rosch ha-Schana|ראש השנה|4|4|68;Taanit|Taanit|תענית|4|4|60;Megillah|Megilla|מגילה|4|4|62;Moed Katan|Moed Katan|מועד קטן|3|3|56;Chagigah|Chagiga|חגיגה|3|3|52',
  naschim: 'Yevamot|Jebamot|יבמות|16|16|243;Ketubot|Ketubbot|כתובות|13|13|223;Nedarim|Nedarim|נדרים|11|11|181;Nazir|Nasir|נזיר|9|9|131;Sotah|Sota|סוטה|9|9|97;Gittin|Gittin|גיטין|9|9|179;Kiddushin|Qidduschin|קידושין|4|4|163',
  nesikin: 'Bava Kamma|Baba Kamma|בבא קמא|10|10|237;Bava Metzia|Baba Mezia|בבא מציעא|10|10|236;Bava Batra|Baba Batra|בבא בתרא|10|10|351;Sanhedrin|Sanhedrin|סנהדרין|11|11|225;Makkot|Makkot|מכות|3|3|47;Shevuot|Schewuot|שבועות|8|8|97;Eduyot|Edujot|עדיות|8|0|0;Avodah Zarah|Awoda Sara|עבודה זרה|5|5|151;Avot|Awot|אבות|5|0|0;Horayot|Horajot|הוריות|3|3|26',
  kodaschim: 'Zevachim|Sebachim|זבחים|14|0|239;Menachot|Menachot|מנחות|13|0|218;Chullin|Chullin|חולין|12|0|282;Bekhorot|Bechorot|בכורות|9|0|120;Arakhin|Arachin|ערכין|9|0|66;Temurah|Temura|תמורה|7|0|66;Keritot|Keritot|כריתות|6|0|55;Meilah|Meila|מעילה|6|0|42;Tamid|Tamid|תמיד|7|0|65;Middot|Middot|מידות|5|0|0;Kinnim|Kinnim|קינים|3|0|0',
  toharot: 'Kelim|Kelim|כלים|30|0|0;Oholot|Ohalot|אהלות|18|0|0;Negaim|Negaim|נגעים|14|0|0;Parah|Para|פרה|12|0|0;Tahorot|Toharot|טהרות|10|0|0;Mikvaot|Mikwaot|מקואות|10|0|0;Niddah|Nidda|נדה|10|4|144;Makhshirin|Machschirin|מכשירין|6|0|0;Zavim|Sawim|זבים|5|0|0;Tevul Yom|Tewul Jom|טבול יום|4|0|0;Yadayim|Jadajim|ידים|4|0|0;Oktzin|Ukzin|עוקצים|3|0|0' };
// Alle Werke der Buchwahl: Werk → Gruppe → Bücher { w, g, k: Name im Werk, t: Titel, de, he, secs: Kapitel oder Blätter }
const WERKE = (() => {
  const upTo = n => Array.from({ length: n }, (_, i) => String(i + 1)), daf = i => ((i >> 1) + 1) + (i % 2 ? 'b' : 'a'), W = { tanach: {}, mischna: {}, bavli: {}, jeruschalmi: {} };
  for (const [g, l] of Object.entries(TANACH)) W.tanach[g] = l.map(([t, n, he]) => ({ w: 'tanach', g, k: t, t, he, secs: upTo(n) }));
  for (const [g, l] of Object.entries(SEDER)) for (const x of l.split(';')) { const [k, de, he, m, y, b] = x.split('|'), add = (w, t, secs) => (W[w][g] ||= []).push({ w, g, k, t, de, he, secs });
    add('mischna', { Taanit: "Mishnah Ta'anit", Avot: 'Pirkei Avot' }[k] || 'Mishnah ' + k, upTo(+m)); if (+y) add('jeruschalmi', 'Jerusalem Talmud ' + k, upTo(+y));
    if (+b) add('bavli', k, Array.from({ length: +b + 1 }, (_, i) => i).filter(i => i >= (k === 'Tamid' ? 49 : 2) && !(k === 'Nazir' && i === 65)).map(daf)); } // Tamid beginnt 25b, Nasir 33b ist ohne Text
  return W;
})(), BUECHER = new Map(Object.values(WERKE).flatMap(w => Object.values(w).flat()).map(x => [x.t, x])), theBook = b => BUECHER.get(b) || null;
// kurz: ohne Werk („Pea“), sonst „Mischna Pea“, „Jeruschalmi Pea“
const bookName = (b, brief) => { const x = theBook(b), l = lang(); if (!x) return l === 'de' ? deName(b) : b; const n = l === 'he' ? x.he : l === 'de' ? x.de || deName(b) : x.k; return brief || x.w === 'tanach' || x.w === 'bavli' ? n : t(x.w) + ' ' + n; };
// Zuletzt gelesen: je Buch die letzte Stelle, neueste zuerst
let lastSeen = ''; const recents = () => { try { const l = JSON.parse(localStorage.getItem('hZuletzt') || '[]'); return Array.isArray(l) ? l.filter(x => Array.isArray(x) && x[0] && x[1]) : []; } catch { return []; } };
function remember() { const b = book(), m = /(?:^|\s)(\d+[ab]?)$/.exec($('#rSection')?.selectedOptions[0]?.textContent.trim() || ''); if (!b || !m || lastSeen === b + m[1]) return; lastSeen = b + m[1]; try { localStorage.setItem('hZuletzt', JSON.stringify([[b, m[1]], ...recents().filter(x => x[0] !== b)].slice(0, 8))); } catch { /* ohne Speicher */ } }
const openRef = async ref => { toRead(); if (!window.__springe || await window.__springe(ref) === false) go(ref); scrollTo(0, 0); };
function place() { const b = book(), s = $('#rSection'), o = s && s.selectedOptions[0] ? s.selectedOptions[0].textContent.trim() : '', n = lang() === 'de' ? bookName(b) : lang() === 'he' ? $('#rTitle small')?.textContent || b : b, m = /^(?:Kapitel|Chapter|פרק)\s+(.+)$/.exec(o); return (n + ' ' + (m ? m[1] : o)).trim(); }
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
  const m = /^\s*(?:(mischnah?|mishnah?|tosefta|talmud yerushalmi|talmud|bavli|jeruschalmi|yerushalmi)\s+)?([^\d]+?)\s+(\d.*)$/i.exec(ref); if (!m) return ref; const pre = (m[1] || '').toLowerCase(), mi = /^mis/.test(pre), daf = /^\d+\s*[ab]\b/i.test(m[3]); const k = key(m[2]);
  if (!pre && !daf) { const x = all.find(x => key(x.t) === k); return x ? `${x.t} ${m[3].replace(/(\d)\s*,\s*(\d)/, '$1:$2')}` : ref; } // „Bereschit Rabba 8,1“
  const want = mi ? 'Mishnah ' : pre === 'tosefta' ? 'Tosefta ' : /y?j?erus/.test(pre) ? 'Jerusalem Talmud ' : '', hit = all.find(x => want ? x.t.startsWith(want) && key(x.t.slice(want.length)) === k : x.talmud && key(x.t) === k); if (!hit) { say(t('notIn').replace('{}', ref.trim())); return null; } return `${hit.t} ${m[3].replace(/(\d)\s*,\s*(\d)/, '$1:$2')}`;
}
async function jump(ref) { try { ref = await wish(ref); } catch { /* wie eingegeben */ } if (!ref) return; go(ref); for (const ms of [150, 600, 1500]) setTimeout(() => { const x = $('#suggest'); if (x) x.hidden = true; }, ms); }
function go(ref) { const j = $('#jump'); if ($('#rMain').hidden) { const n = $('.newtab input'); if (n) { n.value = ref; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return; } } $('#rTitle').click(); j.value = ref; j.dispatchEvent(new Event('input', { bubbles: true })); j.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); j.blur();
  let n = 0; const w = setInterval(() => { if (j.classList.contains('bad')) { clearInterval(w); say(t('noRef').replace('{}', ref)); } else if (++n > 24) clearInterval(w); }, 250); } // das rote Feld sieht man am Handy nicht

// ---------- Blatt: Stelle, Aa, Mehr ----------
const row = (act, label, note = '') => `<button type="button" class="hZeile" data-a="${act}">${I[act] ? svg(act) : ''}<span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</button>`;
let acts = {};
function openSheet(title, html, a) { acts = a; sheet.innerHTML = `<h3><span>${esc(title)}</span><button type="button" data-a="zu" aria-label="${t('close')}">✕</button></h3>${html}`; sheet.setAttribute('aria-label', title); sheet.classList.add('auf'); sheet.scrollTop = 0; sync(); }
const shut = () => { sheet.classList.remove('auf'); sync(); };
sheet.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a; if (k === 'zu') return shut(); if (!b.dataset.keep) shut(); const f = acts[k] || acts['*']; if (f) setTimeout(() => f(b), b.dataset.keep ? 0 : 30); });
veil.addEventListener('click', () => { const l = layer(); if (l && ['blatt', 'fassungen', 'zeilen', 'anzeige'].includes(l[0])) l[2](); setTimeout(sync, 60); });
const fold = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '');
const inLang = (o, k) => (lang() !== 'he' && (o[k + '_' + lang()] || o[k + '_en'])) || o[k] || '';
function sheetPlace() {
  const s = $('#rSection'), reading = reads(), opts = reading ? [...s.options] : [], text = o => o.textContent.trim(), w0 = opts.length ? text(opts[0]).split(/\s+/)[0] : '', same = opts.length > 1 && opts.every(o => text(o).split(/\s+/)[0] === w0), short = o => same ? text(o).slice(w0.length).trim() || text(o) : text(o), small = opts.every(o => short(o).length < 6), natural = small && /^(Kapitel|Chapter|פרק|Daf|דף|Psalm)$/.test(w0);
  const grid = () => `<div class="hKap">${opts.map((o, i) => `<button type="button" data-a="kap" data-i="${i}" aria-current="${o.selected}">${esc(short(o))}</button>`).join('')}</div>`, line = (a, i, label, ref, cur) => `<button type="button" class="hZeile" data-a="${a}" data-i="${i}"${cur ? ' aria-current="true"' : ''}><span dir="auto">${esc(label)}</span>${ref ? `<small dir="ltr">${esc(ref)}</small>` : ''}</button>`;
  const title = reading ? book() : '', mine = theBook(title); let sel = title, wrk = mine?.w || (reading ? '' : 'tanach'), grp = mine?.g || 'tora', wide = !mine && !!wrk; // wide: Bücher der Gruppe aufgeklappt; Buchwahl: Werk (bei anderen Texten zunächst keins), Gruppe, Buch
  const last = recents().filter(x => x[0] !== title).slice(0, 4), many = opts.length > 1, back = !$('#navBack').disabled;
  openSheet(t('open'), `<form class="hForm"><input id="hRef" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(t('ph'))}"><button class="primary" type="submit">${t('go')}</button></form>${last.length || back ? `<h4>${t('last')}</h4><div class="hZul">${back ? `<button type="button" data-a="back" aria-label="${esc(t('recentBack'))}">${t('backS')}</button>` : ''}${last.map(([b, s]) => `<button type="button" data-a="tk" data-ref="${esc(b + ' ' + s)}">${esc(bookName(b) + ' ' + s)}</button>`).join('')}</div>` : ''}<div id="hWerk">${Object.keys(WERKE).map(w => `<button type="button" data-a="we" data-keep="1" data-v="${w}">${t(w)}</button>`).join('')}</div><div id="hGruppe"></div><div id="hKopf"><button type="button" id="hKapT" data-a="klapp" data-keep="1"></button><div id="hArt" hidden><button type="button" data-a="art" data-keep="1" data-v="num">${t('nums')}</button><button type="button" data-a="art" data-keep="1" data-v="tit">${t('heads')}</button></div></div><div class="hBuch" id="hBuecher"></div><input id="hFilter" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(t('filter'))}" hidden><div id="hListe"></div>`,
    { back: () => click('#navBack'), klapp: () => { wide = !wide; books(); }, ol: () => click('#olBtn'), kap: b => { s.selectedIndex = +b.dataset.i; s.dispatchEvent(new Event('change', { bubbles: true })); scrollTo(0, 0); }, gl: b => { const x = items[+b.dataset.i]; go(`${title} ${x.ref.split(/[-–,;]/)[0].trim()}`); }, art: b => { try { localStorage.setItem(natural ? 'hKapArt' : 'hAbsArt', b.dataset.v); } catch { /* ohne Speicher */ } mode = b.dataset.v; draw(); },
      tk: b => openRef(b.dataset.ref),
      we: b => { const old = theBook(sel); wrk = b.dataset.v; const G = WERKE[wrk], same = mine?.w === wrk ? mine : old && Object.values(G).flat().find(x => x.k === old.k); // derselbe Traktat im anderen Werk
        if (same) { sel = same.t; grp = same.g; wide = false; } else { if (!G[grp]) grp = Object.keys(G)[0]; wide = true; } books(); draw(); }, gr: b => { wide = b.dataset.v !== grp || !wide; grp = b.dataset.v; books(); draw(); }, bu: b => { sel = b.dataset.v; wide = false; books(); draw(); } });
  const chosen = () => { const x = theBook(sel); return !!x && x.w === wrk && x.g === grp; }; // das gewählte Buch gehört zur gerade gezeigten Gruppe
  const books = () => {
    const G = WERKE[wrk] || {}, mid = l => { const c = l.querySelector('[aria-pressed=true], [aria-current=true]'); l.scrollLeft = 0; if (c) l.scrollLeft = c.getBoundingClientRect().left - l.getBoundingClientRect().left - (l.clientWidth - c.offsetWidth) / 2; };
    for (const x of sheet.querySelectorAll('#hWerk button')) x.setAttribute('aria-pressed', String(x.dataset.v === wrk));
    const gl = $('#hGruppe'), l = $('#hBuecher'), kt = $('#hKapT'); gl.hidden = !wrk; l.hidden = !wrk || !wide; kt.disabled = !wrk; kt.innerHTML = `<span dir="auto">${esc(chosen() ? bookName(sel, true) : wrk ? t('pick') : many ? t('chap') : '')}</span>${wrk ? '<i aria-hidden="true"></i>' : ''}`; if (wrk) kt.setAttribute('aria-expanded', String(wide)); else kt.removeAttribute('aria-expanded'); gl.innerHTML = Object.keys(G).map(g => `<button type="button" data-a="gr" data-keep="1" data-v="${g}" aria-pressed="${g === grp}">${t(g)}</button>`).join('');
    l.innerHTML = (G[grp] || []).map(x => `<button type="button" data-a="bu" data-keep="1" data-v="${esc(x.t)}" aria-current="${x.t === sel}">${esc(bookName(x.t, true))}</button>`).join('');
    mid(gl);
  };
  books();
  { const f = $('#hRef'); window.__vorschlaege?.(f); f.addEventListener('gewaehlt', () => shut()); f.addEventListener('keydown', e => { if (e.key === 'Escape') f.blur(); else if (e.key === 'Enter' && !e.isTrusted) f.form.requestSubmit(); /* Wochenabschnitt aus der Liste */ }); }
  sheet.querySelector('form').onsubmit = e => { e.preventDefault(); const v = $('#hRef').value.trim(); if (!v) return; const sg = $('#suggest'); if (sg) sg.hidden = true; $('#hRef').blur(); shut(); jump(v); };
  const box = $('#hListe'), filter = $('#hFilter'), here = many ? short(s.selectedOptions[0] || opts[0]) : ''; let items = [], mode = 'num', known = false; const ol0 = reading && shown2('#olBtn');
  const draw = () => {
    const x = chosen() ? theBook(sel) : null, other = wrk ? !x || sel !== title || !many : !many; $('#hArt').hidden = other || !items.length; // anderes Buch gewählt: nur seine Kapitel oder Blätter
    if (other) { filter.hidden = true; box.innerHTML = x ? `<div class="hKap">${x.secs.map(n => `<button type="button" data-a="tk" data-ref="${esc(sel + ' ' + n)}" aria-current="${sel === title && !many}">${n}</button>`).join('')}</div>` : ''; return; }
    const tit = mode === 'tit' && items.length, plain = !tit && !small; for (const x of sheet.querySelectorAll('#hArt button')) x.setAttribute('aria-pressed', String(x.dataset.v === (tit ? 'tit' : 'num'))); filter.hidden = !(tit ? items.length > 12 : plain && opts.length > 12);
    const q = filter.hidden ? [] : fold(filter.value).split(/\s+/).filter(Boolean), ok = x => q.every(w => x.includes(w)); let html = '', n = 0;
    if (tit) { let head = null; const cur = items.reduce((c, x, i) => x.sub || (/^\d+[ab]?/.exec(x.ref) || [''])[0] !== here ? c : c < 0 ? i : c, -1); for (const [i, x] of items.entries()) { if (q.length ? !ok(x.f) : x.sub) continue; if (++n > 500) break; if (x.head !== head) { head = x.head; if (head) html += `<h5 dir="auto">${esc(head)}</h5>`; } html += line('gl', i, x.text, x.ref, i === cur); } }
    else if (plain) opts.forEach((o, i) => { if (ok(fold(text(o))) && ++n <= 500) html += line('kap', i, text(o), '', o.selected); }); else { html = grid(); n = 1; }
    if (ol0 && (tit || (known && !items.length))) html = row('ol', t('outline')) + html;
    box.innerHTML = n ? html : `<p class="muted">${t('none')}</p>`;
  };
  draw(); if (!many) return;
  filter.oninput = draw; const see = () => { const c = box.querySelector('[aria-current=true]'); if (c && !box.querySelector('.hKap')) sheet.scrollTop = Math.max(0, c.offsetTop - sheet.clientHeight / 2); };
  Promise.resolve(window.outline?.get(title)).then(ol => {
    known = true; if (!box.isConnected) return; if (!ol) { draw(); return see(); } const add = (x, head, sub) => { if (x.mz || !x.ref) return; const tx = inLang(x, 'text').replace(/<[^>]+>/g, ''); if (tx) items.push({ ref: String(x.ref), text: tx, head, sub, f: fold(tx + ' ' + x.ref + (sub ? '' : ' ' + head)) }); for (const y of x.sub || []) if (y && typeof y === 'object') add({ ...y, ref: y.ref || x.ref }, head, true); };
    for (const g of ol.sections) for (const x of g.items || []) add(x, ol.sections.length > 1 ? inLang(g, 'head') : '', false);
    if (!items.length) { draw(); return see(); } let v = ''; try { v = localStorage.getItem(natural ? 'hKapArt' : 'hAbsArt') || ''; } catch { /* ohne Speicher */ } mode = v || (natural ? 'num' : 'tit'); $('#hArt').hidden = false; draw(); see();
  }).catch(() => {});
}
const shown2 = s => { const e = $(s); return !!e && !e.hidden && !e.disabled; }; // Knopf der App vorhanden und für diesen Text gedacht (die Leiste selbst ist am Handy unsichtbar)
// Zeichen und Urheberzeile aus dem Menü der großen Ansicht: dort geändert, hier mit geändert
const fuss = () => { const l = $('#moreList .logo'), c = $('#moreList .credit'); return c ? `<div class="hFuss">${l ? l.outerHTML : ''}${c.outerHTML}</div>` : ''; };
function sheetView() {
  const th = $('#uiTheme'), fs = d => () => click(d > 0 ? '#fsPlus' : '#fsMinus');
  openSheet(t('view'), `<h4>${t('size')}</h4><div class="hWahl"><button type="button" data-a="kl" data-keep="1" aria-label="A−">A−</button><button type="button" data-a="gr" data-keep="1" aria-label="A+">A+</button></div><h4></h4>${row('ver', t('vers'), $('#verSummary').textContent.replace(/^\D+/, ''))}${row('disp', t('disp'))}<h4>${t('theme')}</h4><div class="hWahl">${[...th.options].map(o => `<button type="button" data-a="th" data-keep="1" data-v="${o.value}" aria-pressed="${o.selected}">${esc(o.textContent)}</button>`).join('')}</div>${fuss()}`,
    { kl: fs(-1), gr: fs(1), ver: () => { const d = $('#verBox'); if (d.open) d.open = false; click('#verSummary'); }, disp: () => click('#dispBtn'), th: b => { th.value = b.dataset.v; th.dispatchEvent(new Event('change', { bubbles: true })); for (const x of sheet.querySelectorAll('[data-a=th]')) x.setAttribute('aria-pressed', String(x === b)); } });
}
function sheetMore() {
  const reading = reads(), tabs = [...document.querySelectorAll('#tabbar .tab')], lg = $('#uiLang');
  openSheet(t('more'), row('karte', window.I18N.t('Raum & Zeit')) + row('notes', t('notes')) + (reading ? row('sheet', t('sheet')) : '') + `<h4>${t('tabs')}</h4>` + tabs.map((x, i) => `<div class="hTab">${row('tab' + i, x.querySelector('span')?.textContent || '…', x.classList.contains('active') ? '●' : '')}<button type="button" data-a="weg${i}" data-keep="1" aria-label="${t('closeTab')}">✕</button></div>`).join('') + row('new', t('newtab')) + `<h4>${t('lang')}</h4><div class="hWahl">${[...lg.options].map(o => `<button type="button" data-a="lang" data-v="${o.value}" aria-pressed="${o.selected}">${esc(o.textContent)}</button>`).join('')}</div><h4></h4>` + (reading ? row('exp', t('exp')) : '') + row('own', t('own')) + row('get', t('get')) + (window.__tour ? row('tour', window.__tour.text()) : '') + row('about', t('about')),
    { notes: () => { list(false); click('nav [data-tab=notes]'); }, karte: () => { list(false); click('nav [data-tab=karte]'); }, sheet: () => { toRead(); click('#rResearchBtn'); }, new: addTab, exp: () => click('#expBtn'), own: () => click('#addOwn'), get: () => { list(false); click('#goGet'); }, about: () => click('#ueberSafran'), tour: () => window.__tour.start(), lang: b => { lg.value = b.dataset.v; lg.dispatchEvent(new Event('change', { bubbles: true })); }, '*': b => { const w = /^weg(\d+)$/.exec(b.dataset.a); if (w) { tabs[+w[1]].querySelector('[data-x]')?.click(); setTimeout(sheetMore, 60); return; } const m = /^tab(\d+)$/.exec(b.dataset.a); if (m) { from = null; toRead(); tabs[+m[1]].click(); } } });
}
const toRead = () => { list(false); if (tab() !== 'read') click('nav [data-tab=read]'); };
top.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'hVor') { closeDock(); click('#prevSec'); scrollTo(0, 0); } else if (b.id === 'hNach') { closeDock(); click('#nextSec'); scrollTo(0, 0); } else if (b.id === 'hStelle') sheetPlace(); else if (b.id === 'hPlus') addTab(); else sheetView(); });
nav.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.h !== 'more') from = null; const k = b.dataset.h; click('#wpop .wx'); if (k === 'more') return sheetMore(); if (k === 'read') toRead(); else if (k === 'books') { const v = !listOpen(); if (tab() !== 'read') click('nav [data-tab=read]'); setTimeout(() => list(v), 0); } else { list(false); if (tab() !== k) { click(`nav [data-tab=${k}]`); if (k === 'search') setTimeout(() => scrollTo(0, 0), 30); } } sync(); });

// ---------- Werkzeugblatt: Vers bleibt sichtbar, Griff zum Ziehen ----------
let vers = '', height = 44; const setH = h => { height = h; root.style.setProperty('--hBlatt', h ? h + 'dvh' : 'env(safe-area-inset-top, 0px)'); root.classList.toggle('hVoll', !h); }; // Stufen: 44 halb, 9 unter der oberen Leiste, 0 ganz oben (verdeckt sie)
function closeDock() { for (const a of document.querySelectorAll('aside.docked:not([hidden])')) { const c = a.querySelector('[id$=Close]'); if (c) c.click(); else a.hidden = true; } }
function reveal(row) { // gewählten Vers über das Blatt rollen: Ende des Verses an die Blattkante, höchstens bis der Anfang oben steht
  const r = row?.isConnected ? row : $('#rOut .row.hVers'); if (!r || !dock() || height < 30) return false; const q = root.classList.contains('quer'), oben = (strip.offsetHeight ? strip : top).getBoundingClientRect().bottom + 6, unten = q ? innerHeight - nav.offsetHeight : grip.getBoundingClientRect().top - 8, b = r.getBoundingClientRect();
  const d = b.top < oben || b.height > unten - oben ? b.top - oben : b.bottom > unten ? b.bottom - unten : 0; if (Math.abs(d) > 2) scrollBy({ top: d, behavior: row?.isConnected ? 'auto' : 'smooth' }); return true;
}
window.__versSichtbar = row => !!on() && reveal(row); // Zentrieren nach einem Sprung (library.js): über dem Blatt statt in der Bildschirmmitte

document.addEventListener('click', e => { if (!on()) return; const r = e.target.closest?.('#rOut .row[data-l]'); if (r) { for (const x of document.querySelectorAll('#rOut .row.hVers')) x.classList.remove('hVers'); vers = r.dataset.l; if (e.target.closest('.lab')) { r.classList.add('hVers'); if (height < 30) setH(44); setTimeout(reveal, 350); setTimeout(reveal, 1200); } setTimeout(sync, 60); } }, true);
grip.addEventListener('click', e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g === 'close') closeDock(); else if (g === 'share') { const o = $('#rSection').selectedOptions[0]?.textContent.trim() || ''; share(`${book()} ${o.replace(/^\D+/, '') || o}${vers ? ':' + vers : ''}`); } else if (g === 'fav') $(`#rOut .row[data-l="${CSS.escape(vers)}"] .bm`)?.click(); sync(); });
{ let y0 = 0, h0 = 0, drag = false; grip.addEventListener('pointerdown', e => { if (e.target.closest('button') || root.classList.contains('quer')) return; y0 = e.clientY; h0 = height; drag = true; grip.setPointerCapture(e.pointerId); }); grip.addEventListener('pointermove', e => { if (drag) root.style.setProperty('--hBlatt', Math.max(0, Math.min(88, h0 + (e.clientY - y0) / innerHeight * 100)) + 'dvh'); });
  const end = e => { if (!drag) return; drag = false; const d = e.clientY - y0, h = h0 + d / innerHeight * 100; if (Math.abs(d) < 8) setH(height < 30 ? 44 : 9); else if (h > 66) { setH(44); closeDock(); } else setH(h < 5 || (h0 === 9 && d < -20) ? 0 : h < 27 ? 9 : 44); reveal(); sync(); const stop = x => { x.preventDefault(); x.stopPropagation(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 350); }; grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end); }
// Wort: angetipptes Wort über das Wortblatt holen; die Wortkarte füllt fast den Schirm
let pop = null; function word() { const w = $('#wpop'); if (w === pop) return; pop = w; if (!w || root.classList.contains('quer')) return; setTimeout(() => { const s = $('#rOut .w.sel, #rOut .sel'); if (!s || !w.isConnected) return; const d = s.getBoundingClientRect().bottom + 40 - w.getBoundingClientRect().top; if (d > 0) scrollBy({ top: d, behavior: 'smooth' }); }, 120); }
let panel = '', vorKarte = 44; function panelChanged() { const d = dock(), id = d ? d.id : ''; if (id === panel) return; const was = panel; panel = id; const gross = /^(formsPanel|mapPanel)$/; if (id === 'mapPanel') { vorKarte = height; setH(0); } else { if (was === 'mapPanel' && !height) height = vorKarte || 0; if (gross.test(id)) setH(height && 9); else if (!id || (gross.test(was) && height)) setH(44); else setH(height); } if (id) setTimeout(() => { reveal(); $(`#dockTabs [aria-selected=true]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, 200); }

// ---------- Vorschau: Stelle antippen zeigt erst den Text (am Rechner beim Überfahren), geöffnet wird mit dem Knopf ----------
const PV = '#lkBody a[data-ref], #cmtBody a.aref[data-sref], #rOut a.aref[data-sref], #dictOut .dsrc[data-sref], #tpBody a[data-ref], #apBody a[data-ref], #inBody a[data-ref], #mapInfo :is(a, .olr)[data-ref], #formsPanel :is(.fmRL a[data-ref], .dbody .dsrc[data-sref], [data-cc-hit], a[data-pesh-ref], a[data-hover-ref])';
let through = false, pvNo = 0;
const nice = ref => { const m = /^(.+?)\s+(\d.*)$/.exec(ref), d = m && lang() === 'de' && window.Refs?.deNames && String(window.Refs.deNames(m[1]) || '').split(' / ')[0]; return d ? `${d} ${m[2].replace(/:/, ',')}` : ref; };
function preview(a) {
  const no = ++pvNo, d = a.dataset, ref = d.sref || d.ref || d.peshRef || d.hoverRef || a.textContent.trim(), fire = type => a.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body }));
  const open = (more = {}) => { if (!a.isConnected) { go(ref.replace(/(\d[ab]?)-.*$/, '$1')); return; } through = true; try { a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, ...more })); } finally { through = false; } };
  openSheet(nice(ref), `<div class="hVorschau"><p class="muted">${t('pvLoad')}</p></div><div class="hForm"><button type="button" class="primary" data-a="auf">${t('go')}</button><button type="button" data-a="neu">${t('inTab')}</button></div>`, { auf: () => open(), neu: () => { open({ ctrlKey: true, metaKey: true }); say(t('bgTab')); } });
  const box = sheet.querySelector('.hVorschau'), live = () => no === pvNo && box.isConnected && sheet.classList.contains('auf'), none = x => { if (live()) box.innerHTML = `<p class="muted">${esc(x)}</p>`; }; let n = 0;
  fire('mouseout'); fire('mouseover');
  const i = setInterval(() => { const h = $('#lkHover'); if (!live()) { clearInterval(i); fire('mouseout'); return; }
    if (h && !h.hidden) { clearInterval(i); box.innerHTML = h.innerHTML; const b = box.querySelector(':scope > b'); if (b) { sheet.querySelector('h3 span').textContent = nice(b.textContent); b.remove(); } h.hidden = true; fire('mouseout'); } else if (++n > 250) { clearInterval(i); fire('mouseout'); none(t('pvNone')); } }, 60);
  if ((d.sref || d.ref) && !d.previewSource) Promise.resolve(window.links?.preview(ref.replace(/(\d[ab]?)-.*$/, '$1'), ['he', lang() === 'de' ? 'de' : 'en'])).then(r => { if (r && (r.missing || r.nopreview) && box.querySelector('.muted') && box.children.length === 1) { clearInterval(i); fire('mouseout'); none(r.missing ? t('notIn').replace('{}', nice(ref)) : t('pvNone')); if (r.missing && live()) sheet.querySelector('.hForm').remove(); } }).catch(() => {});
}
addEventListener('click', e => { if (!on() || through) return; const a = e.target.closest?.(PV); if (!a || a.parentElement.classList.contains('off')) return; e.preventDefault(); e.stopImmediatePropagation(); preview(a); }, true);

// ---------- Text markieren und kopieren: das Menü des Handys genügt; Safrans eigenes legte sich über die Griffe ----------
addEventListener('contextmenu', e => { if (on() && e.target.closest?.('aside.docked, #tab-dict, #hBlatt') && !e.target.closest('h4[data-ref], a[data-ref]') && !getSelection().isCollapsed) e.stopImmediatePropagation(); }, true);
document.addEventListener('selectionchange', () => { if (!on()) return; const s = getSelection(), a = s.isCollapsed ? null : s.anchorNode?.parentElement?.closest('aside.docked');
  root.classList.toggle('hWahl', !!a); // im Blatt begonnen: der Text dahinter wird nicht mitmarkiert
  if (a) try { CSS.highlights.delete('dictsrc'); } catch { /* ältere Engine */ } // Rest einer früheren Suche im Wörterbuch
  const c = $('#ctxMenu'); if (c?.hidden) delete c.dataset.wahl; else if (c && c.dataset.wahl !== String(s)) { if (c.dataset.wahl != null) { c.hidden = true; delete c.dataset.wahl; } else c.dataset.wahl = String(s); } }); // wer im Text weiter markiert, braucht das Menü nicht mehr

// ---------- Tabs: Leiste unter der Stelle, sobald zwei Texte offen sind; Wischen im Text wechselt zwischen ihnen ----------
const tabEls = () => [...document.querySelectorAll('#tabbar .tab')], tabName = x => { const [b, ...r] = (x.querySelector('span')?.textContent || '…').split(' · '), d = lang() === 'de' && window.Refs?.deNames && String(window.Refs.deNames(b) || '').split(' / ')[0]; return [d || b, r.join(' · ').replace(/^(Kapitel|Chapter|פרק)\s+/, '')].filter(Boolean).join(' '); };
// Jeder Lese-Tab behält sein Blatt: Werkzeug, Vers, Höhe und Leseposition; beim Zurückkommen geht es dort wieder auf
const merk = new WeakMap(); let holNr = 0;
function merke() { const v = window.__sicht?.(), d = dock(), k = $('#dockTabs [aria-selected=true]')?.dataset.panel; holNr++; if (!v) return; if (d && k) { follow(); merk.set(v, { k, id: d.id, vers, h: height, y: d.scrollTop }); } else merk.delete(v); for (const r of document.querySelectorAll('#rOut .row')) r.dataset.alt = ''; }
async function hole() { // nach dem Wechsel: warten, bis der Text des neuen Tabs steht, dann das Blatt öffnen
  const nr = ++holNr, bis = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (nr !== holNr || !on()) return false; if (f()) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
  await new Promise(r => setTimeout(r, 0)); const v = window.__sicht?.(), m = v && merk.get(v); if (!m) return;
  if (!await bis(() => window.__sicht() === v && $('#rOut .row[data-l]') && !$('#rOut .row[data-alt]'), 15000) || dock()) return;
  const r = m.vers && $(`#rOut .row[data-l="${CSS.escape(m.vers)}"] .lab`); if (r) r.click(); else click('#cmtBtn');
  if (!await bis(dock, 3000)) return; if (dock().id !== m.id) { $(`#dockTabs [data-panel="${m.k}"]`)?.click(); await bis(() => dock()?.id === m.id, 3000); }
  if (nr !== holNr) return; sync(); setH(m.h); const d = dock(); if (!d || d.id !== m.id || !m.y) return;
  let halt = false; const stop = () => { halt = true; }; d.addEventListener('touchstart', stop, { once: true, passive: true }); d.addEventListener('pointerdown', stop, { once: true });
  const da = () => halt || (d.scrollHeight - d.clientHeight >= m.y && (m.id !== 'cmtPanel' || (!!$('#cmtBody .cmt') && (!m.vers || $('#cmtTitle').textContent.endsWith(':' + m.vers) || !/:\d+$/.test($('#cmtTitle').textContent)))));
  if (await bis(da, 6000) && !halt) { d.scrollTop = m.y; await new Promise(r => setTimeout(r, 500)); if (!halt && nr === holNr && dock() === d) d.scrollTop = m.y; }
  d.removeEventListener('touchstart', stop); d.removeEventListener('pointerdown', stop);
}
function addTab() { from = null; toRead(); merke(); closeDock(); click('#tabNew'); scrollTo(0, 0); }
function goTab(i) { const l = tabEls(); if (!l[i]) return; from = null; if (l[i].classList.contains('active')) { l[i].click(); return later(); } merke(); closeDock(); l[i].click(); later(); hole(); }
let stripKey = ''; function tabs() {
  const l = tabEls(), k = lang() + l.map(x => tabName(x) + (x.classList.contains('active') ? '*' : '')).join('|'); root.classList.toggle('hMehrTabs', l.length > 1); if (k === stripKey) return; stripKey = k; strip.zeigen(); setTimeout(strip.zeigen, 700);
  strip.innerHTML = l.map((x, i) => `<div class="hT" data-i="${i}" aria-current="${x.classList.contains('active')}"><button type="button">${esc(tabName(x))}</button><button type="button" data-x aria-label="${t('closeTab')}">✕</button></div>`).join('') + `<button type="button" data-neu aria-label="${t('addTab')}">＋</button>`;
  const c = strip.querySelector('[aria-current=true]'); if (c) strip.scrollLeft = c.offsetLeft - (strip.clientWidth - c.offsetWidth) / 2;
}
// Beim Herunterscrollen weicht die Leiste, beim Hochscrollen, am Anfang und beim Tabwechsel ist sie wieder da
{ let y = 0, sum = 0; const show = v => root.classList.toggle('hTabsWeg', !v); addEventListener('scroll', () => { if (!on()) return; const n = Math.max(0, scrollY), d = n - y; y = n; if (n < 60) { sum = 0; return show(true); } if (n + innerHeight > root.scrollHeight - 4) return; sum = Math.sign(d) === Math.sign(sum) ? sum + d : d; if (sum > 24) show(false); else if (sum < -24) show(true); }, { passive: true }); strip.zeigen = () => { sum = 0; show(true); }; }
// Kommentare: Kopf („Kommentatoren“, Sprache, Pfeile, Schrift) beim Lesen nach unten verbergen, beim Zurückscrollen wieder zeigen
{ const P = $('#cmtPanel'), H = $('#cmtHead'); let y = 0, sum = 0, halt = 0; const show = v => { if (v) sum = 0; P.classList.toggle('hKopfWeg', !v); };
  H.addEventListener('pointerdown', () => { halt = Date.now() + 1500; }); H.addEventListener('focusin', () => show(true)); // wer oben tippt (z. B. ▼ mehrmals), behält den Kopf
  P.addEventListener('scroll', () => { const n = Math.max(0, P.scrollTop), d = n - y; y = n; if (!on() || n < 40) return show(true); if (Date.now() < halt || n + P.clientHeight > P.scrollHeight - 4) { sum = 0; return; } sum = Math.sign(d) === Math.sign(sum) ? sum + d : d; if (sum > 24) show(false); else if (sum < -24) show(true); }, { passive: true }); }
strip.addEventListener('click', e => { if (e.target.closest('[data-neu]')) return addTab(); const d = e.target.closest('.hT'); if (!d) return; if (e.target.closest('[data-x]')) { const x = tabEls()[+d.dataset.i]; const war = d.getAttribute('aria-current') === 'true'; if (war) { merke(); closeDock(); } x?.querySelector('[data-x]')?.click(); later(); if (war) hole(); } else goTab(+d.dataset.i); });
{ let p = null; const wide = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true; return false; };
  document.addEventListener('touchstart', e => { const c = e.touches[0]; p = on() && e.touches.length === 1 && tab() === 'read' && !listOpen() && tabEls().length > 1 && e.target.closest?.('#reader') && !e.target.closest('input, select, aside, dialog') && c.clientX > 24 && c.clientX < innerWidth - 24 && !wide(e.target) ? { x: c.clientX, y: c.clientY, t: e.timeStamp } : null; }, { passive: true });
  document.addEventListener('touchcancel', () => { p = null; }, { passive: true });
  document.addEventListener('touchend', e => { const s = p; p = null; if (!s || e.touches.length) return; const c = e.changedTouches[0], dx = c.clientX - s.x, dy = c.clientY - s.y; if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy) || e.timeStamp - s.t > 700 || !getSelection().isCollapsed) return;
    const l = tabEls(), i = l.findIndex(x => x.classList.contains('active')) + (dx < 0 ? 1 : -1); if (!l[i]) return; goTab(i); const o = $('#rOut'); if (o && !matchMedia('(prefers-reduced-motion: reduce)').matches) o.animate([{ transform: `translateX(${dx < 0 ? 40 : -40}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' }); if (root.classList.contains('quer')) say(tabName(l[i])); }, { passive: true }); }


// ---------- Link zu einem Vers: …/safran/#Isaiah_7:14 (am Handy über das Blatt, am Rechner im Rechtsklick-Menü) ----------
const linkTo = (ref, x) => location.origin + location.pathname.replace(/[^/]*$/, '') + window.LibraryShare.hash(ref, x);
async function share(ref, x, label) { // x: { k: Kommentar, a: Absatz }, library-share.js
  const url = linkTo(ref, x), name = label || nice(ref);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: `${name} – Safran`, text: name, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); say(t('copied').replace('{}', name)); } catch { prompt(t('share'), url); }
}
window.__teilen = Object.assign(share, { text: () => t('share'), url: linkTo });
async function fromLink() {
  const z = window.LibraryChronologie?.fromHash(location.hash); // …/#Zeitleiste=chiskijahu: Zeitleiste beim Eintrag, dahinter sein Vers, falls noch nichts offen ist
  if (z != null && window.__zeitleiste) { history.replaceState(history.state, '', location.pathname + location.search); const r = $('.newtab input') && window.__springe && await window.__zeitVers(z).catch(() => null); if (r) await window.__springe(r); await window.__zeitleiste(z); return; }
  if (/^#Wort=/.test(location.hash) && window.__wortkarte) { // …/#Wort=h:1285&t=forms: Wortkarte oder Formentabelle; dahinter Bereschit 1, falls noch nichts offen ist
    const h = location.hash; history.replaceState(history.state, '', location.pathname + location.search); toRead(); if ($('.newtab input') && window.__springe) await window.__springe('Genesis 1:1'); window.__wortkarte(h); return;
  }
  const x = window.LibraryShare.parse(location.hash), ref = x.ref; if (!/ \d/.test(ref) || ref.length > 200) return;
  history.replaceState(history.state, '', location.pathname + location.search);
  const known = (await window.offline.library()).some(e => ref.startsWith(e.title + ' ')); if (!known) return say(t('notIn').replace('{}', nice(ref)));
  toRead(); if (!$('.newtab input')) { click('#tabNew'); await new Promise(f => setTimeout(f, 150)); }
  if (on()) list(false); if (!window.__springe || await window.__springe(ref) === false) go(ref); for (const ms of [150, 600, 1500]) setTimeout(() => { const x = $('#suggest'); if (x) x.hidden = true; }, ms);
  if (x.k) window.__teilenOeffnen?.(x); // …&k=Urim&a=…: Kommentar daneben, Absatz hervorgehoben (library-share.js)
}
addEventListener('hashchange', () => fromLink().catch(() => {}));
// Erster Besuch (start.js): statt der leeren Startseite gleich Bereschit 1,1
if (window.__erstbesuch) { const u = Date.now(), i = setInterval(async () => {
  if (Date.now() - u > 120000) return clearInterval(i); if (!$('#tree .lib-item') || !$('#tabbar .tab') || !window.__springe) return; clearInterval(i);
  try { if ($('.newtab input') && !$('.newtab input').value && location.hash.length < 2) await window.__springe('Genesis 1:1'); localStorage.removeItem('erstbesuch'); } catch { /* Startseite bleibt */ }
}, 80); }
if (location.hash.length > 1) { const u = Date.now(), i = setInterval(() => { if ($('#tree .lib-item') && $('#tabbar .tab')) { clearInterval(i); setTimeout(() => fromLink().catch(() => {}), 400); } else if (Date.now() - u > 120000) clearInterval(i); }, 80); }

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

// Griff zwischen Karte und Text: Höhe des Textes in Prozent, wird gemerkt
{ const sp = $('#mapSplit'), P = $('#mapPanel'); if (sp && P) {
  let y0 = 0, h0 = 0, zieht = false, jetzt = 0; const S = $('#mapScroll'), setT = v => v ? P.style.setProperty('--karteText', v + '%') : P.style.removeProperty('--karteText'), alt = () => { try { return Math.min(85, Math.max(0, +localStorage.getItem('hKarteText') || 0)); } catch { return 0; } };
  setT(alt()); sp.addEventListener('mousedown', e => { if (on()) e.stopImmediatePropagation(); }, true);
  sp.addEventListener('pointerdown', e => { if (!on()) return; y0 = e.clientY; h0 = S.offsetHeight; jetzt = 0; zieht = true; sp.classList.add('zieht'); sp.setPointerCapture(e.pointerId); });
  sp.addEventListener('pointermove', e => { if (!zieht || (!jetzt && Math.abs(e.clientY - y0) < 4)) return; const raum = S.offsetHeight + $('#mapWrap').offsetHeight - parseFloat(getComputedStyle($('#mapWrap')).minHeight || 0); jetzt = Math.max(1, Math.min(raum, h0 + y0 - e.clientY) / P.clientHeight * 100); setT(jetzt); });
  const end = () => { if (!zieht) return; zieht = false; sp.classList.remove('zieht'); if (!jetzt) return click('#mapFold'); /* nur angetippt: Text einklappen */ if (jetzt < 10) { setT(alt()); click('#mapFold'); } else try { localStorage.setItem('hKarteText', String(Math.round(jetzt))); } catch { /* egal */ } };
  sp.addEventListener('pointerup', end); sp.addEventListener('pointercancel', () => { if (jetzt) end(); else { zieht = false; sp.classList.remove('zieht'); } });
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

// ---------- Vorschläge beim Tippen ----------
// Listen der App (Stellen, Wörterbuch, Karte) so legen, dass die Bildschirmtastatur sie nicht verdeckt: unter das Feld, sonst darüber
const FELD = { suggest: () => $('#suggest')?._for, dictSug: () => $('#dictQ'), mapQList: () => $('#mapQ'), hWorte: () => wortFeld };
function fit() {
  if (!on()) return; const vv = window.visualViewport, oben = vv ? vv.offsetTop : 0, unten = oben + (vv ? vv.height : innerHeight) - (nav.offsetHeight || 0);
  for (const id in FELD) { const b = document.getElementById(id), f = FELD[id](); if (!b || b.hidden || !f) continue; const r = f.getBoundingClientRect(), unter = unten - r.bottom - 8, ueber = r.top - oben - 8, s = b.style; s.position = 'fixed'; s.left = '12px'; s.right = '12px'; s.width = 'auto'; s.minWidth = '0'; s.maxWidth = 'none';
    if (unter >= 170 || unter >= ueber) { s.maxHeight = Math.max(120, Math.min(330, unter)) + 'px'; s.top = r.bottom + 4 + 'px'; } else { s.maxHeight = Math.min(330, ueber) + 'px'; s.top = Math.max(oben + 4, r.top - 4 - Math.min(b.scrollHeight + 2, Math.min(330, ueber))) + 'px'; } }
}
new MutationObserver(m => { if (on() && m.some(x => FELD[x.target.id])) fit(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
if (window.visualViewport) for (const e of ['resize', 'scroll']) window.visualViewport.addEventListener(e, fit);
// Suchfelder ohne eigene Liste: Stichwörter der Wörterbücher; angetippt wird in der Textsuche gleich gesucht
const WORTE = '#sq, #gQuery, #sxSubject, #sxVerb, #sxObject'; let wortFeld = null, wortNo = 0, wortZeit = 0;
const worte = el('div', 'hWorte', ''); worte.hidden = true; const wortWeg = () => { wortNo++; clearTimeout(wortZeit); worte.hidden = true; };
document.addEventListener('input', e => { const f = e.target; if (!on() || !f.matches?.(WORTE)) return; clearTimeout(wortZeit); const no = ++wortNo, m = /^(.*?)([^\s"“”„]*)$/s.exec(f.value), pre = m[1], w = m[2]; if (w.replace(/[^\p{L}]/gu, '').length < 2) { worte.hidden = true; return; }
  wortZeit = setTimeout(async () => { let r = []; try { r = (await window.offline.dictSuggest(' ' + w)).list || []; } catch { /* ohne Vorschläge */ } if (no !== wortNo || document.activeElement !== f) return; const heb = f.id !== 'sq', bare = x => x.normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').toLowerCase(), ww = bare(w), seen = new Set([ww]), l = [];
    for (const x of r) { const h = String(x.head).replace(/[\u0591-\u05af*]/g, '').replace(/\s*[([,;].*$/, '').trim(), k = bare(h); if (!k.startsWith(ww) || h.length > 40 || seen.has(k) || (heb && !/[א-ת]/.test(h))) continue; seen.add(k); l.push(h); if (l.length > 7) break; }
    worte.innerHTML = l.map(h => `<div class="si" dir="auto">${esc(h)}</div>`).join(''); worte.dataset.pre = pre; wortFeld = f; worte.hidden = !l.length; fit(); }, 120); });
worte.addEventListener('pointerdown', e => e.preventDefault()); // Feld behält den Fokus
worte.addEventListener('click', e => { const d = e.target.closest('.si'), f = wortFeld; if (!d || !f) return; f.value = worte.dataset.pre + d.textContent.replace(/[\u0591-\u05c7]/g, m => (m === '\u05be' ? ' ' : '')); // ohne Vokalzeichen: findet jede Schreibung
  wortWeg(); if (f.id === 'sq') { f.blur(); click('#sGo'); } else f.focus(); });
document.addEventListener('focusout', e => { if (e.target === wortFeld) setTimeout(() => { if (document.activeElement !== wortFeld) wortWeg(); }, 150); }); document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.(WORTE)) wortWeg(); }, true);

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
  ['kartevoll', () => tab() === 'read' && vis('#mapPanel.mapFull'), () => click('#mapFull')],
  ['quellen', () => !!document.querySelector('.wcQ:popover-open'), () => document.querySelector('.wcQ:popover-open')?.hidePopover()],
  ['fassungen', wahl, () => { $('#verList').hidePopover(); $('#verBox').open = false; }],
  ['anzeige', () => vis('#dispPanel'), () => click('#dispClose')],
  ['wort', () => $('#wpop'), () => click('#wpop .wx')], ['mischna', () => $('#mishnahMorphPopup, #mishnahNotesPopup'), down],
  ['woerterbuecher', () => tab() === 'dict' && vis('#dictSelP'), () => click('#dictSelB')], ['worte', () => !worte.hidden, wortWeg], ['vorschlaege', () => vis('#suggest') || vis('#dictSug'), () => { for (const x of document.querySelectorAll('#suggest, #dictSug')) x.hidden = true; }], ['stichwoerter', () => vis('#dheadPop'), () => { $('#dheadPop').hidden = true; }],
  ['notiz', () => tab() === 'notes' && $('#nwBackToList') && document.querySelector('[data-mobile-view=editor]'), () => click('#nwBackToList')],
  ['liste', () => listOpen() && tab() === 'read' && !$('#rMain').hidden, () => list(false)],
  ['herkunft', () => from && tab() === 'read' && !dock(), () => { const f = from; from = null; click(`nav [data-tab=${f.tab}]`); setTimeout(() => scrollTo(0, f.y), 60); }],
  ['bereich', () => tab() !== 'read', () => click('nav [data-tab=read]')], ['werkzeug', dock, closeDock], ['verlauf', () => !$('#navBack').disabled, () => click('#navBack')],
];
const layer = () => LAYERS.find(l => l[1]());
// Aus Suche oder Wörterbuch geöffnete Stelle: „Zurück“ führt wieder dorthin
let from = null; document.addEventListener('click', e => { if (!on()) return; const b = e.target.closest?.('#sOut, #sTopics') ? 'search' : e.target.closest?.('#dictOut .dsrc, #dictOut a[data-ref]') ? 'dict' : ''; if (!b || tab() !== b) return; const f = { tab: b, y: scrollY }, before = place() + location.hash; let n = 0; const i = setInterval(() => { if (tab() === 'read') { clearInterval(i); from = f; sync(); } else if (b === 'dict' && place() !== before) { clearInterval(i); toRead(); from = f; setTimeout(sync, 60); } else if (++n > 50) clearInterval(i); }, 100); }, true);
try { history.scrollRestoration = 'manual'; } catch { /* alt */ }
let guard = !!(history.state && history.state.safran), ignore = 0;
function guardSync() { if (!on()) return; const l = layer(); if (l && !guard) { history.pushState({ safran: 1 }, ''); guard = true; } }
addEventListener('popstate', () => { if (!on()) return; guard = !!(history.state && history.state.safran); if (ignore) { ignore--; return; } const l = layer(); if (l) { l[2](); setTimeout(sync, 80); } });

const hint = () => { const n = $('.newtab > p')?.lastChild; if (n && n.nodeType === 3 && n.data !== t('start')) n.data = t('start'); };
const star = () => { const b = grip.querySelector('[data-g=fav]'), m = vers && $(`#rOut .row[data-l="${CSS.escape(vers)}"] .bm`), v = m && (m.classList.contains('on') || +m.dataset.noteCount > 0) ? '★' : '☆'; if (b && b.textContent !== v) b.textContent = v; };
let named = null; function names() { const h = $('#rOut .row.head'), first = $('#rOut .row[data-l]'); if (!h || h === named) return; named = h; const n = [...h.children].slice(1).map(x => x.textContent.trim()); if (n.length < 3 && first) return; for (const r of document.querySelectorAll('#rOut .row[data-l]')) [...r.children].slice(1).forEach((c, i) => { if (n[i]) c.dataset.fassung = n[i].replace(/^.*? · /, '').slice(0, 44); }); }
function sync() { if (!on() || !$('#rSection')) return; tabs(); if (!titles && $('#ntCal a')) loadTitles().catch(() => {}); bars(); hint(); star(); names(); follow(); const he = lang() === 'he' ? 'rtl' : 'ltr'; for (const x of [sheet, nav]) if (x.dir !== he) x.dir = he; veil.classList.toggle('auf', ['blatt', 'fassungen', 'zeilen', 'anzeige'].includes((layer() || [])[0])); const lk = $('#dockTabs [data-panel=link] .dock-tab-label'); if (lk && lk.textContent === 'Left') lk.textContent = 'Links'; word(); panelChanged(); searchUi(); guardSync(); missing().catch(() => {}); }
let wait = 0; const later = () => { if (!wait) wait = setTimeout(() => { wait = 0; sync(); }, 90); };
addEventListener('click', e => { if (on() && e.target.closest?.('#tree .lib-item, #recent > *')) { from = null; setTimeout(() => { list(false); sync(); }, 60); } later(); setTimeout(later, 400); }, true);
new MutationObserver(m => { if (m.some(x => !x.target.closest?.('#hTop,#hNav,#hGriff,#hBlatt,#hTabs,#hWorte'))) later(); }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'data-tab', 'open', 'disabled'] });
{ const u = Date.now(), i = setInterval(() => { if ($('#tree .lib-item')) { clearInterval(i); if (on()) list(false); sync(); } else if (Date.now() - u > 60000) clearInterval(i); }, 60); }
addEventListener('resize', () => { if (on() && $('#rOut .row.hVers')) setTimeout(reveal, 250); });
matchMedia('(max-width: 760px)').addEventListener('change', () => { if (on()) { list(false); sync(); } });
})();
