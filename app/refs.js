// Reine Hilfsfunktionen für Stellenangaben, Verslisten, Notiz-IDs und Links (kein Zugriff auf die Oberfläche).
// Läuft in Node (Tests: tests/integration/reference-parsing.cjs) und als <script> in der Oberfläche (window.Refs).
(function () {
'use strict';
const normT = x => String(x).toLowerCase().replace(/[.\s]+/g, ' ').trim().replace(/^bereishit rabbah\b/, 'bereshit rabbah'); // ältere Sefaria-Schreibung (Themen)
const rowVerse = lab => { const m = String(lab || '').match(/^(\d+)/); return m ? +m[1] : null; };
const noteId = (g, sk, row) => `${g.key}|${sk}|${row}`;
// „1-5, 9“ -> { set: Set{1..5,9}, vs: "1–5, 9" }
function parseVerseList(txt) {
  const set = new Set(), parts = [];
  for (const part of String(txt).split(',')) {
    const [a, b] = part.split(/[-–]/).map(x => parseInt(x, 10));
    if (!Number.isFinite(a)) continue;
    const lo = Number.isFinite(b) ? Math.min(a, b) : a, hi = Number.isFinite(b) ? Math.min(Math.max(a, b), lo + 500) : a;
    for (let v = lo; v <= hi; v++) set.add(v);
    parts.push(lo === hi ? String(lo) : lo + '–' + hi);
  }
  return { set, vs: parts.join(', ') };
}
const fmtVerses = arr => { // [1,2,3,4,5,9] -> „1–5, 9“
  const a = [...new Set(arr)].sort((x, y) => x - y), out = [];
  for (let i = 0; i < a.length;) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; out.push(j > i ? a[i] + '–' + a[j] : String(a[i])); i = j + 1; }
  return out.join(', ');
};
function relatedTitles(a, b) {
  const n = x => ' ' + String(x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  const x = n(a), y = n(b);
  return x.trim() !== '' && y.trim() !== '' && (x.includes(y) || y.includes(x));
}
const sefariaUrl = ref => 'https://www.sefaria.org/' + encodeURIComponent(ref.replace(/ /g, '_').replace(/:/g, '.')).replace(/%2C/g, ',').replace(/%2F/g, '/');
// Link zur Stelle einer Notiz auf sefaria.org (freie Notizen haben keine Stelle)
function noteUrl(n) {
  const k = n.kind || 'row';
  if (k === 'free' || !n.title) return '';
  const chap = String(n.secLabel || '').replace(/^\D+/, '') || String(n.secLabel || '');
  let v = k === 'block' ? String(n.vs || '').split(',')[0].trim().replace(/[–]/g, '-') : String(n.row || '');
  const ref = (v.includes(':') ? `${n.title} ${v}` : `${n.title} ${chap}${v ? ':' + v : ''}`).replace(/\s+/g, ' ').trim();
  return sefariaUrl(ref);
}
// Deutsche Buchnamen und Kürzel (Luther/Einheitsübersetzung/Gesenius) -> Sefaria-Titel; für „Springen zu“ und Buchvorschläge
const DE_BOOKS = {
  'Genesis': ['1 Mose', 'Genesis', 'Gn'], 'Exodus': ['2 Mose', 'Exodus', 'Ex'], 'Leviticus': ['3 Mose', 'Levitikus', 'Lv'],
  'Numbers': ['4 Mose', 'Numeri', 'Nu'], 'Deuteronomy': ['5 Mose', 'Deuteronomium', 'Dtn', 'Dt'],
  'Joshua': ['Josua', 'Jos'], 'Judges': ['Richter', 'Ri'], 'I Samuel': ['1 Samuel', '1 Sam', '1 S'], 'II Samuel': ['2 Samuel', '2 Sam', '2 S'],
  'I Kings': ['1 Könige', '1 Kön', '1 Kg', '1 K'], 'II Kings': ['2 Könige', '2 Kön', '2 Kg', '2 K'],
  'Isaiah': ['Jesaja', 'Jes'], 'Jeremiah': ['Jeremia', 'Jer'], 'Ezekiel': ['Ezechiel', 'Hesekiel', 'Hes', 'Ez'],
  'Hosea': ['Hosea', 'Hos'], 'Joel': ['Joel'], 'Amos': ['Amos'], 'Obadiah': ['Obadja', 'Ob'], 'Jonah': ['Jona', 'Jon'], 'Micah': ['Micha', 'Mi'],
  'Nahum': ['Nahum', 'Nah'], 'Habakkuk': ['Habakuk', 'Hab'], 'Zephaniah': ['Zefanja', 'Zephanja', 'Zef'], 'Haggai': ['Haggai', 'Hag'],
  'Zechariah': ['Sacharja', 'Sach'], 'Malachi': ['Maleachi', 'Mal'],
  'Psalms': ['Psalmen', 'Psalm', 'Ps'], 'Proverbs': ['Sprüche', 'Sprichwörter', 'Spr'], 'Job': ['Hiob', 'Ijob', 'Hi'],
  'Song of Songs': ['Hohelied', 'Hoheslied', 'Hld'], 'Ruth': ['Ruth', 'Rut'], 'Lamentations': ['Klagelieder', 'Klgl'],
  'Ecclesiastes': ['Kohelet', 'Prediger', 'Koh'], 'Esther': ['Ester', 'Esther', 'Est'], 'Daniel': ['Daniel', 'Dn'], 'Ezra': ['Esra', 'Esr'],
  'Nehemiah': ['Nehemia', 'Neh'], 'I Chronicles': ['1 Chronik', '1 Chr', '1 Chron'], 'II Chronicles': ['2 Chronik', '2 Chr', '2 Chron']
};
const fold = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const DE_BY_TITLE = new Map(Object.entries(DE_BOOKS).map(([t, l]) => [fold(t), l.map(fold)]));
const wordHit = (t, b) => t.startsWith(b) || t.split(' ').some(w => w.startsWith(b)) || (b.includes(' ') && b.split(' ').every(k => t.split(' ').some(w => w.startsWith(k))));
// passt die Eingabe b (Anfang eines deutschen Namens/Kürzels) zum Sefaria-Titel?
const deHit = (title, b) => { const l = DE_BY_TITLE.get(fold(title)), q = fold(b); return !!(l && q && l.some(a => wordHit(a, q))); };
// deutsche Namen zu einem Titel, für die Anzeige
const deNames = title => { const l = DE_BOOKS[title]; return l ? l.filter(x => x.length > 3).slice(0, 2).join(' / ') : ''; };
// Buchname aus Dateinamen („1_Samuel“, „Richter“, „2 Kön“) -> Sefaria-Titel („I Samuel“, „Judges“) oder ''
const nkBook = x => { let f = fold(x); const m = f.match(/^([123])\s*(?=[a-z])|^(i{1,3})\s+/); if (m) f = ({ '1': 'i', '2': 'ii', '3': 'iii' }[m[1]] || m[2]) + ' ' + f.slice(m[0].length); return f; };
const BOOK_BY_NAME = new Map(); for (const [t, l] of Object.entries(DE_BOOKS)) { BOOK_BY_NAME.set(nkBook(t), t); for (const a of l) if (!BOOK_BY_NAME.has(nkBook(a))) BOOK_BY_NAME.set(nkBook(a), t); }
const canonBook = x => BOOK_BY_NAME.get(nkBook(String(x).replace(/[_]+/g, ' '))) || '';
// Hebräische Buchnamen in deutscher oder englischer Umschrift („Bereschit 22“, „Tehillim 23“, „Schmuel I 3“, „Pirke Awot 1“) -> Sefaria-Titel.
// Verglichen wird nach dem Klang, damit Bereschit, Bereshit und Berejschit dasselbe sind
const sound = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.-]/g, '').replace(/sch/g, '$').replace(/sh/g, '$').replace(/tz/g, 'z').replace(/[ck]h?|q/g, 'k').replace(/ph/g, 'p').replace(/h/g, '').replace(/[vw]/g, 'b').replace(/ei|ej|ey/g, 'e').replace(/j/g, 'y').replace(/(.)\1+/g, '$1').replace(/\s+/g, ' ').trim();
const HEB_NAMES = new Map(Object.entries({
  'Genesis': 'Bereschit, Breschit', 'Exodus': 'Schemot, Schmot', 'Leviticus': 'Wajikra, Vayikra', 'Numbers': 'Bamidbar, Bemidbar', 'Deuteronomy': 'Dewarim, Dvarim',
  'Joshua': 'Jehoschua, Yehoshua', 'Judges': 'Schoftim, Schofetim', 'Samuel': 'Schmuel, Schemuel', 'Kings': 'Melachim, Melakhim', 'Isaiah': 'Jeschajahu, Jeschaja, Yeshayahu, Yeshaya',
  'Jeremiah': 'Jirmejahu, Jirmijahu, Jirmeja, Yirmiyahu, Yirmeyahu, Yirmiya', 'Ezekiel': 'Jecheskel, Yechezkel, Jechezkel', 'Hosea': 'Hoschea', 'Joel': 'Joel, Yoel', 'Obadiah': 'Owadja, Ovadia, Ovadya', 'Jonah': 'Jona, Yona',
  'Micah': 'Micha, Mikha', 'Nahum': 'Nachum', 'Habakkuk': 'Chawakuk, Chabakuk', 'Zephaniah': 'Zefanja, Tzefania, Zefania', 'Haggai': 'Chaggai, Chagai', 'Zechariah': 'Secharja, Zecharja, Zekharia', 'Malachi': 'Malachi, Maleachi',
  'Psalms': 'Tehillim, Tehilim, Thillim', 'Proverbs': 'Mischle, Mischlej, Mishlei', 'Job': 'Ijow, Ijob, Iyov, Iow', 'Song of Songs': 'Schir haSchirim, Schir ha Schirim, Schir', 'Lamentations': 'Echa, Ejcha, Eikhah, Eicha',
  'Ecclesiastes': 'Kohelet, Kohelet, Qohelet', 'Daniel': 'Danijel', 'Ezra': 'Esra', 'Nehemiah': 'Nechemja, Nechemia', 'Chronicles': 'Diwre haJamim, Diwre ha Jamim, Divrei Hayamim',
  'Pirkei Avot': 'Awot, Avot, Abot, Aboth, Pirke Awot, Pirkei Avot, Pirkej Awot, Pirke Abot, Sprüche der Väter'
}).flatMap(([t, l]) => l.split(',').map(x => [sound(x), t])));
function hebName(x) {
  const m = String(x).trim().match(/^(?:([12]|i{1,2})\.?\s+)?(.*?)(?:\s+(i{1,2}))?$/i), t = m && HEB_NAMES.get(sound(m[2])); if (!t) return '';
  const n = { 1: 'I', 2: 'II', i: 'I', ii: 'II' }[(m[1] || m[3] || '').toLowerCase()], two = /^(Samuel|Kings|Chronicles)$/.test(t);
  return two ? (n || 'I') + ' ' + t : n ? '' : t;
}
function parseMulti(q, bestGroup, defaultBook) {
  // Aufteilen: „;“ trennt immer. „,“ trennt, wenn danach ein Buchname („gen“, „1 Kings 2:1“) oder Kapitel:Vers („2:5“) folgt;
  // eine bloße Zahl gehört zur Versliste („gen 1:1-5, 9“), außer die Stelle davor hat noch kein „:“ („Psalms 23, 24“ = zwei Kapitel)
  const segs = [];
  for (const chunk of String(q).split(';')) {
    let cur = null;
    for (const t of chunk.split(',')) {
      const tt = t.trim(); if (!tt) continue;
      if (cur === null) { cur = tt; continue; }
      const startsNew = /^\p{L}/u.test(tt) || /^\d+\s*:/.test(tt) || /^\d+\s+\p{L}/u.test(tt) || !cur.includes(':');
      if (startsNew) { segs.push(cur); cur = tt; } else cur += ', ' + tt;
    }
    if (cur !== null) segs.push(cur);
  }
  const units = [], bad = [];
  let multi = segs.length > 1, lastBook = '';
  const NUM = '\\d+', RNG = '(?:\\d+(?:\\s*[-–]\\s*\\d+)?)';
  for (const seg of segs) {
    let m;
    if ((m = seg.match(new RegExp('^(.*?)\\s*(' + NUM + ')\\s*:\\s*(' + NUM + ')\\s*[-–]\\s*(' + NUM + ')\\s*:\\s*(' + NUM + ')$')))) {
      multi = true; const book = m[1].trim() || lastBook; lastBook = book;
      const c1 = +m[2], v1 = +m[3], c2 = +m[4], v2 = +m[5];
      if (c2 < c1 || c2 - c1 > 60) { bad.push(seg); continue; }
      for (let c = c1; c <= c2; c++) units.push({ book, chap: String(c), vs: (c === c1 ? `${v1}–` : '1–') + (c === c2 ? v2 : '…'), pred: v => (c !== c1 || v >= v1) && (c !== c2 || v <= v2) });
    } else if ((m = seg.match(new RegExp('^(.*?)\\s*(?<![:\\d])(' + NUM + ')\\s*[-–]\\s*(' + NUM + ')$')))) {
      multi = true; const book = m[1].trim() || lastBook; lastBook = book;
      const c1 = +m[2], c2 = +m[3];
      if (c2 < c1 || c2 - c1 > 60) { bad.push(seg); continue; }
      for (let c = c1; c <= c2; c++) units.push({ book, chap: String(c), vs: '', pred: null, ab: true }); // ab: beim Talmud beide Seiten (2a und 2b)
    } else if ((m = seg.match(new RegExp('^(.*?)\\s*(?:\\b(?:daf|kapitel|chapter|kap)\\s*)?(\\d+[ab]?)(?:\\s*:\\s*(' + RNG + '(?:\\s*,\\s*' + RNG + ')*))?$', 'i')))) {
      const book = m[1].trim() || lastBook || defaultBook || ''; lastBook = book;
      let set = null, vs = '';
      if (m[3]) {
        const pv = parseVerseList(m[3]); set = pv.set; vs = pv.vs;
      }
      units.push({ book, chap: m[2].toLowerCase(), vs, pred: set ? (v => set.has(v)) : null });
    } else if (/\p{L}/u.test(seg) && bestGroup(seg)) { // nur ein Buchname („1 Samuel“): erstes Kapitel
      lastBook = seg; units.push({ book: seg, chap: '1', vs: '', pred: null }); // ein einzelner Buchname ist keine Stellenliste (jumpTo öffnet das Buch selbst)
    } else bad.push(seg);
  }
  return multi ? { units, bad } : null;
}
// "Genesis 1:5-7" -> { chap: '1', v1: 5, v2: 7 } ; "Berakhot 2a:3" -> chap '2a'; Bereich über Kapitel -> v2 = Infinity
function parseTail(tail) {
  const m = String(tail).trim().match(/^(\d+[ab]?)(?::(\d+))?(?:(-)(\d+[ab]?)?(?::(\d+))?)?/i);
  if (!m) return null;
  const chap = m[1].toLowerCase();
  if (m[2] == null) return { chap, v1: 0, v2: m[3] ? Infinity : 0 };
  const v1 = +m[2];
  let v2 = v1;
  if (m[3]) {
    if (m[5] != null) v2 = Infinity;                 // 1:1-6:1
    else if (m[4] && /^\d+$/.test(m[4])) v2 = +m[4]; // 1:3-5
  }
  return { chap, v1, v2 };
}

// "Mishnah Peah 6:6" -> { book: 'Mishnah Peah', tail: '6:6' }
// Ältere Sefaria-Schreibungen, die in Themen- und Linkdaten noch vorkommen („Bereishit Rabbah“ statt „Bereshit Rabbah“)
const BOOK_FIX = { 'Bereishit Rabbah': 'Bereshit Rabbah' };
function splitRef(ref) {
  const m = String(ref).trim().match(/^(.*?)\s+(\d+[ab]?(?::\d+)*(?:-\d+[ab]?(?::\d+)*)?)$/i);
  const r = m ? { book: m[1], tail: m[2] } : { book: String(ref).trim(), tail: '' };
  if (BOOK_FIX[r.book]) r.book = BOOK_FIX[r.book];
  return r;
}

// Überschneiden sich zwei Stellen (aus parseTail)? Fehlt eine Seite, gilt das ganze Kapitel bzw. Buch.
const overlapRange = (p, q) => !q || !p || (p.chap === q.chap && (!q.v1 || !p.v1 || (p.v1 <= q.v2 && p.v2 >= q.v1)));
// Nur der Buchtitel einer Stelle („Mishnah Peah 6:6“ -> „Mishnah Peah“); auch bei freieren Bereichen („Shabbat 2a:1-3b“)
const bookOf = ref => { const r = splitRef(ref); if (r.tail) return r.book; const m = String(ref).match(/^(.*?)\s+\d+[ab]?(?::\d+)*(?:-.*)?$/i); return m ? m[1] : String(ref).trim(); };
// Eingabe im Sprungfeld in die von jumpTo verstandene Form bringen (nur für getippte oder eingefügte Stellen, nicht für interne Verweise):
//  - Sefaria-Link: „https://www.sefaria.org/Genesis.29.3-5?lang=bi“ -> „Genesis 29:3-5“, „…/Berakhot.2a.5“ -> „Berakhot 2a:5“
//  - Vorsilbe b/m/t/y/j vor einem Traktatkürzel: „bBer 2a“ -> „Berakhot 2a“, „m. Ber 1,1“ -> „Mishnah Berakhot 1:1“, „y Ber“ -> „Jerusalem Talmud Berakhot“
//  - Buchkürzel der deutschen Literatur („Thren“, „1 Reg“) über lookups.titleOf (AutoRef)
//  - deutsche Kommaschreibung, wenn die Stelle keinen Doppelpunkt hat: „Jes 53,1-12“ -> „Jes 53:1-12“, „Gen 1,1-2,4“ -> „Gen 1:1-2:4“,
//    „Ex 20,2.5“ -> „Ex 20:2,5“, „Gen 29,3f“ -> „Gen 29:3-4“, „3ff“ -> „3“; „Ps 23, 24“ (mit Leerzeichen) bleibt eine Liste zweier Kapitel
function sefariaLinkRef(q) {
  const m = String(q).trim().match(/^(?:https?:\/\/)?(?:www\.)?sefaria\.org(?:\.il)?\/([^?#\s]+)/i); if (!m) return null;
  let path; try { path = decodeURIComponent(m[1]); } catch { path = m[1]; }
  path = path.replace(/^texts\//, '').replace(/_/g, ' ').replace(/\/+$/, '');
  const r = path.match(/^(.+?)\.(\d+[ab]?(?:\.\d+)*)(?:-(\d+[ab]?(?:\.\d+)*))?$/i);
  if (!r) return path;
  const a = r[2].split('.'), b = r[3] ? r[3].split('.') : null;
  return r[1] + ' ' + a.join(':') + (b ? '-' + b.join(':') : '');
}
const TRACT_PRE = { b: '', m: 'Mishnah ', t: 'Tosefta ', y: 'Jerusalem Talmud ', j: 'Jerusalem Talmud ' };
function normalizeInputRef(q, lookups = {}) {
  let s = String(q || '').trim(); if (!s) return s;
  const link = sefariaLinkRef(s); if (link != null) return link;
  const tract = x => lookups.tractate ? (lookups.tractate(x) || lookups.tractate(x.replace(/sch/gi, 's'))) : null;
  return s.split(';').map(chunk => {
    let c = chunk.trim();
    // Buchteil und Rest (ab der ersten Kapitelzahl)
    const bm = c.match(/^((?:[1-5]|i{1,3})?\.?\s*\p{L}[\p{L}.' ]*?)\s*(?=\d)(.*)$/iu);
    if (bm) {
      let book = bm[1].trim(), rest = bm[2];
      const pm = book.match(/^([bmtyj])\.?\s*(\p{Lu}[\p{L}. ]*)$/u), pt = pm && tract(pm[2].replace(/\.$/, '').trim());
      if (pt) book = TRACT_PRE[pm[1].toLowerCase()] + pt.title;
      else { const t = lookups.titleOf && lookups.titleOf(book) || hebName(book); if (t) book = t; else if (/^\d+[ab]\b/.test(rest)) { const t2 = tract(book.replace(/\.$/, '')); if (t2 && t2.bavli) book = t2.title; } }
      if (/^(?:m\.?\s*|Mishnah\s+)?(?:avot|abot|aboth)$/i.test(book.trim())) book = 'Pirkei Avot'; // „Avot 1:1“, „mAvot 1,1“: die Mischna (Pirke Avot), nicht Avot deRabbi Natan
      c = book + ' ' + rest;
    }
    else if (/\p{L}/u.test(c)) { const t = hebName(c); if (t && !/^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Judges)$/.test(t)) c = t; } // ohne Zahl; Bereschit, Schoftim … bleiben Wochenabschnitte
    if (!c.includes(':')) {
      let done = false;
      c = c.replace(/(\d+[ab]?),(?=\d)/, (all, n) => { done = true; return n + ':'; });
      if (done) {
        c = c.replace(/([-–]\s*\d+),(?=\d)/g, '$1:'); // „1,1-2,4“: Ende eines Bereichs über Kapitelgrenzen
        const k = c.indexOf(':'); c = c.slice(0, k) + c.slice(k).replace(/(\d)\.(?=\d)/g, '$1,'); // „20,2.5“: Punkt trennt Verse
      }
    }
    c = c.replace(/([:,]\s*)(\d+)(ff?)(?![\p{L}\d])/gu, (all, pre, n, f) => pre + n + (f === 'f' ? '-' + (+n + 1) : '')); // „3f“ = 3–4, „3ff“ = ab 3
    return c;
  }).join('; ');
}
// Tosefta nach Zuckermandel (z. B. ALMA) -> Halacha in Safrans/Sefarias Einteilung; Z = window.TOSEFTA_ZUCK
// ({"Tosefta X": [Zieltitel, {"C:H": "C:H"}, Form]}). Fehlt die Halacha in der Wiener Handschrift, gilt die vorige des Kapitels (approx).
function toseftaZuck(ref, Z) {
  const m = /^(Tosefta .+?) (\d+):(\d+)$/.exec(ref || ''); if (!m || !Z) return null;
  const T = Z[m[1]] || Z[m[1].replace(/['’]/g, '')]; if (!T) return null;
  const [tt, mm, sh] = T, c = +m[2], h = +m[3], ok = k => c <= sh.length && k <= sh[c - 1];
  let r = mm[c + ':' + h] || (ok(h) ? c + ':' + h : ''), approx = false;
  for (let k = h - 1; !r && k > 0; k--) { r = mm[c + ':' + k] || (ok(k) ? c + ':' + k : ''); approx = !!r; }
  return r ? { ref: tt + ' ' + r, approx } : null;
}
const api = { toseftaZuck, parseTail, normalizeInputRef, sefariaLinkRef, splitRef, overlapRange, bookOf, normT, rowVerse, noteId, parseVerseList, fmtVerses, relatedTitles, sefariaUrl, noteUrl, parseMulti, deHit, deNames, canonBook, hebName };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.Refs = api;
})();
