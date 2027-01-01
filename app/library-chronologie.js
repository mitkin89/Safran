// Zeitleiste: von Awraham bis Raw Hai Gaon, bis 430 v. nach Kitchen (chronologie-data.js), danach nach der Encyclopaedia Judaica (chronologie-spaet.js);
// beide werden erst beim Öffnen geladen. Jahre n. sind negative Zahlen.
// Die Zeit läuft von oben nach unten: Spalten mit Regierungszeiten, rechts die Ereignisse. Ein Klick zeigt Verse, Erklärung und Quelle.
window.LibraryChronologie = (() => {
'use strict';
const BOOK = { Genesis: 'Gen', Exodus: 'Ex', Numbers: 'Num', Deuteronomy: ['Dtn', 'Deut'], Joshua: ['Jos', 'Josh'], Judges: ['Ri', 'Judg'], 'I Samuel': ['1 Sam', '1 Sam'], 'II Samuel': ['2 Sam', '2 Sam'], 'I Kings': ['1 Kön', '1 Kgs'], 'II Kings': ['2 Kön', '2 Kgs'], Isaiah: ['Jes', 'Isa'], Jeremiah: ['Jer', 'Jer'], Ezekiel: ['Ez', 'Ezek'], Hosea: ['Hos', 'Hos'], Amos: 'Am', Micah: ['Mi', 'Mic'], Nahum: 'Nah', Zephaniah: ['Zef', 'Zeph'], Haggai: ['Hag', 'Hag'], Zechariah: ['Sach', 'Zech'], Esther: ['Est', 'Esth'], Daniel: 'Dan', Ezra: ['Esra', 'Ezra'], Nehemiah: ['Neh', 'Neh'], 'II Chronicles': ['2 Chr', '2 Chr'] };
const KURZ = { Leviticus: ['Lev', 'Lev'], Ruth: ['Rut', 'Ruth'], 'I Chronicles': ['1 Chr', '1 Chr'], Joel: ['Joel', 'Joel'], Obadiah: ['Obd', 'Obad'], Jonah: ['Jona', 'Jonah'], Habakkuk: ['Hab', 'Hab'], Malachi: ['Mal', 'Mal'], Psalms: ['Ps', 'Ps'], Proverbs: ['Spr', 'Prov'], Job: ['Ijob', 'Job'], 'Song of Songs': ['Hld', 'Song'], Lamentations: ['Klgl', 'Lam'], Ecclesiastes: ['Koh', 'Eccl'] };
const URIM = new Set(['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah']);
const EINE = new Set(['j', 'i', 'k', 'r', 'ho', 'ha', 'gs', 'gp']), SCHMAL = new Set(['p', 'g', 'ge', 'ei', 'bb', 'pe']); // Spalten mit Nachfolgern; schmale Spalten mit senkrechten Namen
const parse = ref => { const m = /^(.*) (\d+):(\d+)$/.exec(ref); return m ? { book: m[1], ch: +m[2], v: +m[3] } : { book: ref, ch: 0, v: 0 }; };
const refLabel = (ref, de) => { const { book, ch, v } = parse(ref), b = BOOK[book] || KURZ[book]; if (!b) return de && window.Refs?.deRef?.(ref) || ref; return `${Array.isArray(b) ? b[de ? 0 : 1] : b || book} ${ch}${de ? ',' : ':'}${v}`; };
// Balken einer Spalte: gleichzeitige nebeneinander (Teilspalten), sehr kurze Zeiten mindestens min hoch, der nächste rückt nach
function pack(list, y, min, single) { // single: Könige folgen aufeinander, also immer eine Spalte
  const cols = [];
  return list.slice().sort((a, b) => b[2] - a[2] || b[3] - a[3]).map(it => {
    const top = y(it[2]), end = Math.max(y(it[3]), top + 2);
    let c = single && cols.length ? 0 : cols.findIndex(x => x <= top + min); if (c < 0) { c = cols.length; cols.push(0); }
    const t = Math.max(top, cols[c] || 0), h = Math.max(min, end - t); cols[c] = t + h; return { it, c, top: t, h };
  }).map((x, _, all) => ({ ...x, n: cols.length }));
}
// Funde: runde Bilder auf der Höhe ihres Jahres, bei Enge abwechselnd in den Teilspalten und nach unten gerückt
function packFinds(list, y, size, cols) {
  const end = Array(cols).fill(-size / 2);
  return list.slice().sort((a, b) => b[2] - a[2]).map(it => { const at = y(it[2]) - size / 2, c = end.reduce((m, e, i) => Math.max(at, e) < Math.max(at, end[m]) ? i : m, 0), top = Math.max(at, end[c]); end[c] = top + size + 3; return { it, c, top }; });
}
// Waagerechte Ansicht: jeder Eintrag [x, belegt bis] bekommt die erste freie Zeile; belegt reicht so weit wie der Text, der über einen kurzen Balken hinausläuft
function packRows(list, gap = 4) {
  const end = []; return list.map(o => { let z = end.findIndex(e => e + gap <= o.a); if (z < 0) z = end.push(0) - 1; end[z] = o.z; return { ...o, row: z }; }).map((o, _, l) => ({ ...o, rows: Math.max(1, end.length) }));
}
// Eintrag, der am besten zum offenen Kapitel passt: derselbe Abschnitt, sonst der letzte davor im selben Buch
function forChapter(items, book, ch) {
  let best = null; const rank = (it, r) => (it[1] === 'e' ? 2 : 0) + (it[8][0] === r ? 1 : 0); // Ereignisse vor Personen, Hauptstelle vor Nebenstelle
  for (const it of items) for (const r of it[8]) { const p = parse(r); if (p.book !== book || p.ch > ch) continue; if (!best || p.ch > best.ch || p.ch === best.ch && rank(it, r) > best.r) best = { ch: p.ch, it, r: rank(it, r) }; }
  return best && best.it;
}
// Sprungfeld und Suche der Leiste: Einträge zu einem Namen in beliebiger Schreibung („Joschua“ = Jehoschua, Joshua, יהושע; fold aus dict-schreibung.js).
// Reihenfolge: gleicher Name, Wort im Namen, Wortanfang im Namen, danach Ereignisse und Funde, die ihn in der Erklärung nennen. Heißt ein Buch wie eine Person der Leiste,
// zählen auch die Ereignisse dieses Buches („Einzug ins Land“ bei Joschua). Ergebnis: [Eintrag, Rang]
const nameIndex = new WeakMap();
function nameHits(D, q, fold) {
  const k = fold(q); if (k.length < (/[א-ת]/.test(k) ? 2 : 3)) return [];
  let X = nameIndex.get(D); if (!X) nameIndex.set(D, X = [...D.it, ...D.fu, ...(D.ar || [])].map(it => ({ it, n: [5, 6, 7].map(i => fold(it[i])).filter(Boolean), t: [9, 10].map(i => ` ${fold(it[i])} `), b: it[1] === 'e' && it[8][0] ? fold(parse(it[8][0]).book) : '' })));
  const rang = x => x.n.includes(k) ? 0 : x.n.some(n => ` ${n} `.includes(` ${k} `)) ? 1 : x.n.some(n => ` ${n}`.includes(` ${k}`)) ? 2 : 'ef'.includes(x.it[1]) && k.length > 3 && x.t.some(t => t.includes(` ${k} `)) ? 3 : 9;
  const l = X.map(x => [x, rang(x)]), namen = new Set(l.filter(([x, r]) => !r && x.it[1] !== 'e' && x.it[1] !== 'f').flatMap(([x]) => x.n)), seen = new Set();
  return l.map(([x, r]) => [x.it, r === 9 && x.b && namen.has(x.b) ? 3 : r]).filter(x => x[1] < 9)
    .sort((a, b) => a[1] - b[1] || (a[0][1] === 'f') - (b[0][1] === 'f') || b[0][2] - a[0][2])
    .filter(([it]) => { const s = it[1] + bare(it[5]); return !seen.has(s) && seen.add(s); });
}
// Auswahl fürs Sprungfeld: höchstens max Einträge und davon höchstens die Hälfte Personen, solange es genug Ereignisse und Funde gibt
function nameTop(hits, max) {
  const ev = x => 'ef'.includes(x[0][1]), per = hits.filter(x => !ev(x)), e = hits.filter(ev), n = Math.max(max - e.length, Math.ceil(max / 2)), take = new Set([...per.slice(0, n), ...e.slice(0, max - Math.min(n, per.length))]);
  return hits.filter(x => take.has(x));
}
// Wer lebte oder regierte zur selben Zeit? Einträge, die über zwei Abschnitte laufen (Achas, Jeschajahu), zählen als einer
const bare = s => s.replace(/ \(.*\)$/, '');
function people(D) {
  const l = []; for (const it of D.it) { if (it[1] === 'e' || it[1] === 'v') continue; const o = l.find(x => x.lane === it[1] && bare(x.it[5]) === bare(it[5]) && x.from >= it[2] && x.to <= it[2]); if (o) { o.to = it[3]; o.ids.push(it[0]); o.parts.push(it); } else l.push({ lane: it[1], from: it[2], to: it[3], it, ids: [it[0]], parts: [it] }); }
  return l;
}
function sameTime(D, it) {
  const all = people(D), me = all.find(p => p.ids.includes(it[0])), at = it[2], out = {};
  if (it[1] === 'v' || it[1] === 'ar' || it[11].a) return out; // Funde, von denen nur die Spanne bekannt ist: keine Zeitgenossen
  for (const p of all) if (p !== me && (me ? Math.min(me.from, p.from) - Math.max(me.to, p.to) > 0 : p.from >= at && p.to <= at)) (out['smr'.includes(p.lane) ? 'r' : p.lane] ||= []).push(p.parts.find(x => me ? Math.min(me.from, x[2]) > Math.max(me.to, x[3]) : x[2] >= at && x[3] <= at) || p.it);
  return out;
}
// Punkte der Gliederung, die in den Bereichen beginnen: [[Buch, Punkt, Kapitel, Vers]]; Mizwot-Punkte bleiben weg
// Datierte Worte: die eines Propheten (auch wenn sein Balken geteilt ist) oder die aus der Zeit eines Königs von Jehuda bzw. des Darius
function words(D, it) {
  const p = it[1] === 'p' && people(D).find(x => x.ids.includes(it[0])), k = it[1] === 'j' && people(D).find(x => x.ids.includes(it[0]));
  if (p) return D.wo.filter(w => p.ids.includes(w[0]));
  if (k) return D.wo.filter(w => k.ids.includes(w[7]) || !w[7] && w[1] <= k.from && w[1] > k.to);
  return it[0] === 'darius' ? D.wo.filter(w => w[0] === 'chaggai') : [];
}
function outlineItems(ranges, outlines) {
  const out = [];
  for (const [book, c1, v1, c2, v2] of ranges) for (const s of outlines[book]?.sections || []) for (const i of s.items || []) {
    const m = !i.mz && /^(\d+)(?::(\d+))?/.exec(i.ref); if (!m) continue; const c = +m[1], v = +(m[2] || 1);
    if ((c > c1 || c === c1 && v >= v1) && (c < c2 || c === c2 && v <= v2)) out.push([book, i, c, v]);
  }
  return out;
}
// Welcher Eintrag gehört zu einem Punkt der Gliederung („26:7–24“)? Der Reihe nach: ein datiertes Prophetenwort darin, ein Ereignis darin,
// der engste Abschnitt eines Königs, Richters oder Ereignisses, der ihn umfasst, sonst der Prophet, dessen Buch es ist.
// -> { id, wann, name: [deutsch, englisch, hebräisch], genau } oder null; genau: das Ereignis oder Wort steht in diesem Abschnitt selbst
const NEBENBEI = new Set(['geser', 'tirza-ende', 'omri-palaeste', 'hasael-norden', 'norden-zurueck', 'megiddo-pferde', 'schomron-ausbau', 'finsternis', 'abfall-705', 'menasche-e', 'menasche-heer', 'taanach', 'schilo', 'tunnel', 'theben', 'wegfuehrung3', 'jesus', 'kreuzigung', 'jakobus', 'paulus']); // Zeitumstände und Funde: die Stelle erzählt etwas anderes; Christliches bleibt der Zeitleiste selbst vorbehalten
const GEBURT = new Set(['jizchak', 'jaakow']); // ihr Datum ist die Geburt, nicht das ganze Leben
const PROPHET = new Set(['Isaiah', 'Jeremiah', 'Ezekiel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi']);
const ZEITBUCH = new Set([...PROPHET, 'Genesis', 'Exodus', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Daniel', 'Ezra', 'Nehemiah', 'Esther', 'II Chronicles', 'The Book of Maccabees I', 'The Antiquities of the Jews', 'The War of the Jews']);
// Stelle als Zahl: 26:7 -> 26007, dreistufig (Josephus) 12:7:4 -> 12007004
const zahl = ref => { const m = /^(.*?) (\d+):(\d+)(?::(\d+))?$/.exec(ref); return m ? { book: m[1], n: m[4] ? +m[2] * 1e6 + m[3] * 1e3 + +m[4] : +m[2] * 1e3 + +m[3] } : { book: '', n: 0 }; };
function span(ref, bis, stufen) { // bis: Anfang des nächsten Punkts, wenn die Gliederung nur Anfänge nennt; stufen 2: Buch:Kapitel
  const m = /^\s*(\d+)(?::(\d+))?(?:\s*[-–]\s*(\d+)(?::(\d+))?)?/.exec(String(ref)); if (!m) return null; const c = +m[1], v = +(m[2] || 1);
  if (stufen === 2) return [c * 1e6 + v * 1e3, c * 1e6 + v * 1e3 + 999];
  const [d, w] = m[4] ? [+m[3], +m[4]] : m[3] ? (m[2] ? [c, +m[3]] : [+m[3], 999]) : [c, m[2] ? v : 999], n = !m[3] && bis ? zahl('x ' + bis).n : 0;
  return [c * 1e3 + v, Math.max(d * 1e3 + w, n - 1)];
}
function forSection(D, V, book, ref, bis, stufen) {
  const s = ZEITBUCH.has(book) && span(ref, bis, stufen); if (!s) return null; const inside = r => { const p = zahl(r); return p.book === book && p.n >= s[0] && p.n <= s[1]; };
  const out = (it, genau) => ({ id: it[0], wann: it[4], name: it.slice(5, 8), genau }), w = D.wo.filter(x => inside(x[3])); if (w.length === 1) return { id: w[0][0], wann: w[0][2], name: w[0].slice(4, 7), genau: true };
  const ev = D.it.filter(it => it[1] === 'e' && !NEBENBEI.has(it[0]) && it[8].some(inside)), haupt = ev.filter(it => zahl(it[8][0]).book === book && (!GEBURT.has(it[0]) || inside(it[8][0])));
  let eng = null; for (const [id, l] of Object.entries(V.gl)) for (const [b, c1, v1, c2, v2] of l) {
    const a = c1 * 1e3 + v1, z = c2 * 1e3 + v2; if (b !== book || a > s[0] || z < s[0] || s[1] % 1e3 !== 999 && z < s[1]) continue; // „20“ = ganzes Kapitel, sein Ende steht dort nicht
    const it = D.it.find(x => x[0] === id); if (it && (!eng || z - a < eng.n || z - a === eng.n && ev.includes(it))) eng = { n: z - a, it };
  }
  if (haupt.length === 1 || haupt.length && !eng) return out(haupt[0], true);
  if (eng) return out(eng.it, ev.includes(eng.it));
  if (ev.length) return out(ev[0], true);
  if (!PROPHET.has(book)) return null; const l = D.it.filter(it => it[1] === 'p' && it[8].some(r => zahl(r).book === book)), stand = x => Math.max(0, ...x[8].map(zahl).filter(p => p.book === book && p.n <= s[1]).map(p => p.n)), it = l.reduce((m, x) => !m || stand(x) > stand(m) ? x : m, null); return it ? out(it, false) : null;
}
// Link zum Teilen: …/safran/#Zeitleiste, #Zeitleiste=chiskijahu (Eintrag oder Fund) oder #Zeitleiste=exil (Abschnitt)
const WEB = 'https://safran.talmud.de/safran/';
const hash = id => '#Zeitleiste' + (id ? '=' + id : '');
const fromHash = h => { const m = /^#Zeitleiste(?:=([\w-]*))?$/i.exec(h || ''); return m && (m[1] || ''); }; // null: kein Link zur Zeitleiste
function create({ $, esc, jumpTo, showCos, showPlace, showStation, showRoute, openArticle, openTopic, openPerson, openSage, current, onVoll = () => {}, vollGeht = () => false, fest = () => false }) {
  const t = (s, ...a) => window.I18N.t(s, ...a), L = () => window.I18N.lang, de = () => L() === 'de';
  const abJahr = s => s[4], bisJahr = s => s[5], inSec = (s, it) => it[2] <= abJahr(s) && it[2] > bisJahr(s); // jeder Eintrag beginnt in genau einem Abschnitt
  const pick = (a, d = 0) => a[d + (L() === 'he' && a[d + 2] ? 2 : de() ? 0 : 1)];
  const when = s => de() ? s : s.replace(/zwischen (\S+) und (\S+)/, '$1–$2').replace(/ab ca\./, 'from c.').replace(/bis ca\./, 'until c.').replace(/ca\.|um /g, 'c.').replace(/c\.(?=\d)/g, 'c. ').replace('oder', 'or').replace('vor ', 'before ').replace('nach ', 'after ').replace('Ende ', 'late ').replace('Anfang ', 'early ').replace(/(\d)\. Hälfte /g, (_, n) => n === '1' ? 'first half of the ' : 'second half of the ').replace(/(\d+)\.(?=[– ])/g, (_, n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th')).replace('Jh.', 'c.').replace('Herbst', 'autumn').replace('August', 'August').replace('Oktober', 'October').replace('Dezember', 'December').replace('Juni', 'June').replace('Februar ', 'February ').replace('Mitte ', 'mid-').replace(/bis (?=\d)/, 'until ').replace(/ab (?=\d)/, 'from ');
  const HEW = { 'late ': 'סוף ', 'early ': 'ראשית ', 'mid-': 'אמצע ', 'first half of the ': 'מחצית ראשונה של ', 'second half of the ': 'מחצית שנייה של ' };
  const wann = s => L() !== 'he' ? when(s) : when(s).replace(/(late |early |mid-|first half of the |second half of the )?(\d+)(?:th|st|nd|rd)(?:–(\d+)(?:th|st|nd|rd))? c\.(?!\d)/, (_, w, a, b) => `${HEW[w] || ''}המאה ה־${a}${b ? '–' + b : ''}`).replace('until c. ', 'עד בערך ').replace('from c. ', 'מבערך ').replace('until ', 'עד ').replace('from ', 'מ־').replace('after ', 'אחרי ').replace(/c\. (?=\d)/, 'בערך ').replace('August ', 'אוגוסט ').replace('December ', 'דצמבר ');
  // „63 v.“, „70 n.“, „4 v.–6 n.“; ohne Zusatz ist v. gemeint. Nur die Jahre, wo der Abschnitt den Zusatz schon trägt
  const era = s => / [vn]\./.test(s) ? s.split(/(?<= [vn]\.)–|(?<=Jh\.)–(?=\D)/).map((p, i, l) => { const z = / n\.$/.test(p) ? '{} n.' : / v\.$/.test(p) ? '{} v.' : ''; p = wann(p.replace(/ [vn]\.$/, '')); return z ? t(z, p) : p; }).join('–') : t('{} v.', wann(s));
  const kurz = s => (s.match(/ v\./g) || []).length && / n\./.test(s) ? era(s) : / [vn]\./.test(s) ? wann(s.replace(/ [vn]\.$/, '')) : when(s);
  let dlg = null, D = null, V = null, topics = null, alle = false, byId = null, sel = null, bild = null, hidden = new Set(), widthT = 0, lupeT = 0;
  try { hidden = new Set(JSON.parse(localStorage.getItem('chronoAus') || 'null') || (innerWidth < 720 ? ['p', 'g'] : [])); } catch { /* ohne Speicher */ }
  // Waagerecht (Zeit von links nach rechts) nur auf breiten Bildschirmen; die Wahl wird gemerkt
  let querAn = false; try { querAn = localStorage.getItem('chronoQuer') === '1'; } catch { /* ohne Speicher */ }
  const querGeht = () => innerWidth >= 900, quer = () => querAn && querGeht();
  function build() {
    dlg = document.createElement('dialog'); dlg.id = 'zlDlg'; dlg.lang = L(); dlg.setAttribute('aria-labelledby', 'zlTitle');
    dlg.innerHTML = `<div class="zlKopf"><div class="zlHead"><b id="zlTitle"></b><span class="kzW" role="group" aria-label="${t('Ansicht')}"><button type="button" data-kz="karte">🗺 ${t('Karte')}</button><button type="button" data-kz="zeit">⏳ ${t('Zeitleiste')}</button></span><span class="zlSrc muted"></span><button type="button" class="dclose" data-zu="1">✕</button><button type="button" class="zlVollB" data-voll="1"></button><button type="button" class="zlLupeB" data-find="auf"></button><button type="button" class="zlTeil" data-teil="1"></button></div><div class="zlFind" role="search" hidden><input type="search" autocomplete="off" spellcheck="false"><output class="muted"></output><button type="button" data-find="-1">▲</button><button type="button" data-find="1">▼</button><button type="button" data-find="zu">✕</button></div><div class="zlLeiste"><div class="zlNav" role="group"></div><div class="zlZeig" role="group"></div></div></div><div class="zlMain"><div class="zlScroll" tabindex="-1"></div><aside class="zlInfo" hidden></aside></div>`;
    document.body.append(dlg);
    dlg.addEventListener('click', onClick);
    const f = dlg.querySelector('.zlFind input'); f.addEventListener('input', () => { suche(f.value); if (treffer.length) zuTreffer(0); });
    f.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (treffer.length) zuTreffer(ti + (e.shiftKey ? -1 : 1), true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); findZu(); } });
    dlg.addEventListener('cancel', e => { if (document.activeElement === f) { e.preventDefault(); findZu(); } }); // Esc schließt zuerst die Suche
    if (matchMedia('(hover: hover)').matches) { // Maus über einem Fund: das ganze Bild größer daneben
      dlg.addEventListener('mouseover', e => { const f = e.target.closest('.zlFund'); if (f) { clearTimeout(lupeT); lupeT = setTimeout(() => lupe(f), 90); } else lupe(null); });
      dlg.addEventListener('mouseleave', () => lupe(null)); dlg.addEventListener('scroll', () => lupe(null), true);
    }
    { const K = dlg.querySelector('.zlKopf'), b = box(); let y = 0, sum = 0;
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => dlg.style.setProperty('--zlk', K.offsetHeight + 'px')).observe(K);
      K.addEventListener('pointerdown', () => { kopfHalt = Date.now() + 600; }); K.addEventListener('focusin', () => kopfZeigen(true));
      b.addEventListener('scroll', () => { const n = Math.max(0, b.scrollTop), d = n - y; y = n; if (!kopfFrei() || n < 40) { sum = 0; return kopfZeigen(true); }
        if (Date.now() < kopfHalt) { sum = 0; return; }
        sum = Math.sign(d) === Math.sign(sum) ? sum + d : d; if (sum > 24) kopfZeigen(false); else if (sum < -24) kopfZeigen(true); }, { passive: true }); }
    box().addEventListener('wheel', e => { const b = box(); if (!quer() || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; if (e.deltaY > 0 ? b.scrollTop + b.clientHeight < b.scrollHeight - 2 : b.scrollTop > 2) return; // passt nicht alles in die Höhe, rollt das Rad erst dorthin
      e.preventDefault(); b.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 30 : 1); }, { passive: false }); // Mausrad rollt durch die Zeit
    dlg.addEventListener('cancel', () => merken(false)); // Esc
    dlg.addEventListener('close', () => { const q = $('#ctxMenu'); if (q) q.hidden = true; if (voll && !dlg.open) { voll = false; dlg.classList.remove('voll'); onVoll(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && voll && !fest() && dlg.checkVisibility() && $('#ctxMenu')?.hidden !== false && !document.querySelector('dialog[open]:not(#zlDlg)')) { e.preventDefault(); setVoll(false); } }); // Esc: zurück ins Fenster
    addEventListener('resize', () => { clearTimeout(widthT); widthT = setTimeout(() => { if (dlg.open) keep(render); }, 200); });
  }
  // Im ganzen Tab: kein Fenster über allem, sondern Teil des Lesetabs. Die Tableiste bleibt frei, library.js merkt sich je Tab, wo man war
  let voll = false;
  function zeigen() { dlg.classList.toggle('voll', voll); if (!dlg.open) { if (voll) dlg.show(); else dlg.showModal(); } const b = dlg.querySelector('.zlVollB'); b.hidden = !vollGeht(); b.textContent = voll ? '🗗' : '⛶'; b.title = t(voll ? 'Zurück ins Fenster (Esc)' : 'Im ganzen Tab zeigen – beim Tabwechsel bleibt sie stehen'); b.setAttribute('aria-label', b.title); }
  function setVoll(an) { merken(false); const m = stand; voll = false; dlg.close(); voll = an; zeigen(); render(); zurueck(m); onVoll(); }
  function verlassen() { if (!dlg?.open || !voll) return null; merken(false); const m = stand; dlg.close(); voll = false; dlg.classList.remove('voll'); return m; }
  function wieder(m) { voll = true; stand = m; zeigen(); render(); zurueck(m); }
  function lupe(f) {
    clearTimeout(lupeT); dlg.querySelector('.zlLupe')?.remove(); if (!f || !f.isConnected || !dlg.open) return;
    const it = byId.get(f.dataset.id), p = bild.get(it[11].b); if (!p) return;
    const g = document.createElement('figure'); g.className = 'zlLupe'; g.innerHTML = `<img src="vfv-bilder/${encodeURIComponent(p.f)}" alt=""><figcaption><b>${esc(pick(it, 5))}</b> ${esc(era(it[4]))}</figcaption>`;
    const at = () => { // rechts neben der Spalte (die anderen Funde bleiben frei), sonst links; immer ganz im Fenster
      const r = f.getBoundingClientRect(), d = dlg.getBoundingClientRect(), w = g.offsetWidth, h = g.offsetHeight, x = (quer() ? f : f.parentElement).getBoundingClientRect().right + 6, right = x + w <= d.right - 8;
      g.style.left = (right ? x : Math.max(d.left + 8, r.left - 12 - w)) - d.left - dlg.clientLeft + 'px'; g.style.top = Math.min(Math.max(r.top + r.height / 2 - h / 2, d.top + 8), d.bottom - h - 8) - d.top - dlg.clientTop + 'px';
    };
    dlg.append(g); at(); const img = g.firstChild; img.onload = () => { at(); g.classList.add('da'); }; img.onerror = () => g.remove(); if (img.complete && img.naturalWidth) img.onload();
  }
  const box = () => dlg.querySelector('.zlScroll');
  // Auf dem Handy liegt der Kopf über der Liste: beim Herunterrollen weicht er aus, beim Hochrollen kommt er wieder (library.css, .kopfWeg)
  let kopfHalt = 0;
  const kopfFrei = () => getComputedStyle(dlg.querySelector('.zlKopf')).position === 'absolute', kopfZeigen = v => dlg.classList.toggle('kopfWeg', !v);
  // nur die Liste rollen; scrollIntoView würde auch den Rahmen des Fensters verschieben
  function scrollTo(el, off, smooth) { if (!el) return; const b = box();
    if (quer()) { const e = el.getBoundingClientRect(), r = b.getBoundingClientRect(), oben = e.top < r.top + 30 || e.bottom > r.bottom - 10; b.scrollTo({ left: b.scrollLeft + e.left - r.left - (off ? b.clientWidth * 0.3 : 0), top: oben && !el.matches('.zlSec') ? b.scrollTop + e.top - r.top - b.clientHeight / 2 : b.scrollTop, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); return; }
    if (kopfFrei()) { kopfHalt = Date.now() + 900; dlg.style.setProperty('--zlk', dlg.querySelector('.zlKopf').offsetHeight + 'px'); if (!smooth || !dlg.querySelector('.zlFind').hidden) kopfZeigen(true); if (!dlg.classList.contains('kopfWeg')) off = Math.max(off, dlg.querySelector('.zlKopf').offsetHeight + (el.matches('.zlSec') ? 0 : 60)); } // Sprung: das Ziel steht unter dem Kopf, nicht dahinter
    b.scrollTo({ top: b.scrollTop + el.getBoundingClientRect().top - b.getBoundingClientRect().top - off, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); }
  // Stelle, die gerade zu sehen ist, als [Abschnitt, Anteil] – für den Wechsel zwischen senkrecht und waagerecht
  function wo() { const b = box().getBoundingClientRect(), q = dlg.classList.contains('quer'), l = [...box().querySelectorAll('.zlSec')], at = q ? b.left + b.width * 0.3 : b.top + b.height * 0.3; const s = l.filter(x => { const r = x.getBoundingClientRect(); return (q ? r.left : r.top) <= at; }).pop() || l[0]; if (!s) return null; const r = s.getBoundingClientRect(); return [s.id, q ? (at - r.left) / r.width : (at - r.top) / r.height]; }
  function dahin(m) { const s = m && dlg.querySelector('#' + m[0]); if (!s) return; const b = box(), r = s.getBoundingClientRect(), o = b.getBoundingClientRect(); if (quer()) b.scrollLeft += r.left - o.left + m[1] * r.width - o.width * 0.3; else b.scrollTop += r.top - o.top + m[1] * r.height - o.height * 0.3; }
  function drehen() { const a = dlg.querySelector('.zlInfo'), m = wo(); querAn = !querAn; try { localStorage.setItem('chronoQuer', querAn ? '1' : '0'); } catch { /* ohne Speicher */ } render(); box().scrollTop = 0; box().scrollLeft = 0; const e = !a.hidden && sel && dlg.querySelector(`.zlScroll [data-id="${sel}"]`); if (e) scrollTo(e, box().clientHeight * 0.3); else dahin(m); }
  function keep(fn) { if (quer() || dlg.classList.contains('quer')) { const m = wo(); fn(); dahin(m); return; } const b = box(), k = b.scrollHeight ? b.scrollTop / b.scrollHeight : 0; fn(); b.scrollTop = k * b.scrollHeight; }
  function render() {
    dlg.querySelector('#zlTitle').textContent = t('Zeitleiste'); dlg.querySelector('.dclose').title = t('Schließen');
    dlg.querySelector('.zlSrc').dir = 'auto'; dlg.querySelector('.zlSrc').textContent = t('Daten bis 430 v. nach K. A. Kitchen (2003), danach nach der Encyclopaedia Judaica (2. Aufl. 2007) · „ca.“ = ungefähr');
    { const mac = /Mac/.test(navigator.platform), l = dlg.querySelector('.zlLupeB'), f = dlg.querySelector('.zlFind input'); l.textContent = '🔍'; l.title = t('In der Zeitleiste suchen') + ` (${mac ? 'Cmd' : 'Strg'}+F)`; l.setAttribute('aria-label', l.title); f.placeholder = t('Name, Ereignis oder Jahr …'); f.setAttribute('aria-label', t('In der Zeitleiste suchen')); }
    { const b = dlg.querySelector('.zlHead .zlTeil'); b.innerHTML = teilIcon(); b.title = t('Link zur Zeitleiste teilen'); b.setAttribute('aria-label', b.title); }
    dlg.querySelector('.zlNav').innerHTML = D.sec.map(s => `<button type="button" data-sec="${s[0]}">${esc(pick(s, 1))}</button>`).join('');
    // Schalter für zusätzliche Spalten: eigene Reihe und eigene Form, damit sie sich von den Zeiten (Sprungmarken) unterscheiden
    dlg.querySelector('.zlZeig').innerHTML = `<span class="muted">${esc(t('Einblenden:'))}</span>` + ['p', 'g', 'f', 'ar'].map(k => `<button type="button" class="zlTog" role="switch" data-lane="${k}" aria-checked="${!hidden.has(k)}"><i></i>${esc(pick(D.lanes[k]))}</button>`).join('') + (querGeht() ? `<button type="button" class="zlDreh" data-dreh="1" title="${esc(t(quer() ? 'Zeit von oben nach unten zeigen' : 'Zeit von links nach rechts zeigen'))}">${quer() ? '↕ ' + esc(t('Senkrecht')) : '↔ ' + esc(t('Waagerecht'))}</button>` : '');
    dlg.classList.toggle('quer', quer());
    const ende = `<p class="zlEnd muted zlSrcH">${esc(dlg.querySelector('.zlSrc').textContent)}</p><p class="zlEnd muted">${esc(t('Regierungszeiten bis 586 v.: Kitchen, S. 30–32. Nicht jedes Jahr ist sicher: Die Könige zählten ihre Jahre verschieden, und manche regierten zeitweise neben ihrem Vater.'))} ${esc(t('Archäologische Perioden'))}: O. Sergi, A Historical Archaeology of the Kingdom of Israel (2026), ${de() ? 'S.' : 'p.'} 11.</p>`;
    if (quer()) { box().innerHTML = `<div class="zqBand">${D.sec.map(querSec).join('')}<div class="zqEnd">${ende}</div></div>`; if (sel) mark(sel); if (treffer.length) malTreffer(); return; }
    const min = 19, handy = innerWidth < 720, st = handy ? 24 : 30; // st: Breite einer schmalen Teilspalte
    const kurzName = (k, n) => handy && (EINE.has(k) || SCHMAL.has(k)) ? n.replace(/ (ben|bar) /g, ' b. ') : n; // am Handy „Zemach b. Paltoi“
    box().innerHTML = D.sec.map(s => {
      const [id, , , , from, to, px, step, ln] = s, y = v => (from - v) * px, H = (from - to) * px, lanes = ln.filter(k => !hidden.has(k)), hier = it => inSec(s, it);
      const own = k => D.it.filter(it => it[1] === k && hier(it));
      const fz = 36, fn = innerWidth < 720 ? 1 : 2; // Funde: Größe der Bilder, Teilspalten
      const ticks = []; for (let v = Math.floor((from - 1) / step) * step; v > to; v -= step) ticks.push(`<i style="top:${y(v)}px"><b>${Math.abs(v)}</b></i>`);
      const cols = lanes.map(k => {
        if (k === 'f') { const l = packFinds(D.fu.filter(hier), y, fz, fn), cut = v => Math.min(H, Math.max(0, y(v)));
          return { w: `${fn * (fz + 3) + 6}px`, k, html: `<div class="zlLane zl-f">${l.map(({ it, c, top }) => { const x = it[11], i = D.fu.indexOf(it); return `${x.a ? `<i class="zlSpan" data-id="${it[0]}" style="top:${cut(x.a)}px;height:${cut(x.z) - cut(x.a)}px"></i>` : ''}<button type="button" class="zlFund" data-id="${it[0]}" aria-label="${esc(pick(it, 5) + ', ' + era(it[4]))}" style="top:${top}px;inset-inline-start:${6 + c * (fz + 3)}px;background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / (Math.ceil(D.fu.length / 8) - 1) * 100}%"></button>`; }).join('')}</div>` }; }
        const bars = pack(own(k), y, min, EINE.has(k)), n = Math.max(1, ...bars.map(b => b.n)), slim = SCHMAL.has(k);
        return { w: slim ? `${Math.max(handy ? 46 : 66, n * st)}px` : k === 'v' ? '74px' : '1fr', html: `<div class="zlLane zl-${k}">${bars.map(b => `<button type="button" class="zlBar${slim ? ' slim' : ''}${b.it[11].f ? ' offen' : ''}${b.h < 34 ? ' kurz' : ''}" data-id="${b.it[0]}" style="top:${b.top}px;height:${b.h - 1}px;${slim ? `left:${b.c * st}px;width:${st - 1}px` : `left:${b.c / n * 100}%;width:calc(${100 / n}% - 2px)`}" title="${esc(pick(b.it, 5) + ', ' + era(b.it[4]))}"><span>${esc(kurzName(k, pick(b.it, 5)))}</span>${!slim && b.h >= 34 ? `<small>${esc(kurz(b.it[4]))}</small>` : ''}${k === 'p' ? [...new Set(D.wo.filter(w => w[0] === b.it[0]).map(w => Math.round(y(w[1]) - b.top)))].map(v => `<i class="zlWort" style="top:${Math.min(b.h - 7, Math.max(2, v - 3))}px"></i>`).join('') : ''}</button>`).join('')}</div>`, k };
      });
      // Archäologische Perioden: schmales Band neben den Jahren; Grenzen, die Sergi als Spanne angibt (1000/980), als Verlauf
      if (to >= 430 && !hidden.has('ar')) { const cut = v => Math.min(H, Math.max(0, y(v))), P = D.ar.filter(it => it[2] > to && it[3] < from);
        cols.unshift({ w: '22px', k: 'ar', html: `<div class="zlLane zl-ar">${P.map(it => { const x = it[11], a = cut(it[2]), h = cut(it[3]) - a, weich = (v, d) => v[0] === v[1] ? 0 : d * (y(v[1]) - y(v[0])) / 2;
          return `<button type="button" class="zlPer zlPer-${x.t}" data-id="${it[0]}" style="--pi:${D.ar.indexOf(it) % 2};top:${a - weich(x.v, a > 0)}px;height:${h + weich(x.v, a > 0) + weich(x.z, a + h < H)}px;--va:${2 * weich(x.v, a > 0)}px;--vz:${2 * weich(x.z, a + h < H)}px" title="${esc(pick(it, 5) + ', ' + era(it[4]))}"><span>${esc(h > 118 ? pick(it, 5) : h > 60 ? pick(it, 5).replace(/^(Mittel|Spät)bronzezeit/, '$1bronze').replace(/^(Middle|Late) Bronze Age/, '$1 Bronze').replace(/Iron Age/, 'Iron').replace(/Eisenzeit/, 'Eisen').replace(/^תקופת /, '') : '')}</span></button>`; }).join('')}</div>` }); }
      const ev = own('e').sort((a, b) => b[2] - a[2]);
      // am Handy bekommen die Ereignisse genug Platz für „ca. 1260–1250“; reicht die Breite nicht für alle Spalten, lässt sich der Abschnitt seitlich schieben
      const eng = innerWidth < 720, wMin = eng ? 62 : 0, evMin = eng ? 104 : 0, breit = eng ? 32 + evMin + 5 * (cols.length + 1) + cols.reduce((n, c) => n + (c.w === '1fr' ? wMin : parseFloat(c.w)), 0) : 0;
      const grid = `grid-template-columns:var(--zlA) ${cols.map(c => c.w === '1fr' ? `minmax(${wMin}px,var(--zlB))` : c.w).join(' ')} minmax(${evMin}px,1fr)`;
      return `<section id="zl-${id}" class="zlSec"${breit ? ` style="min-width:${breit}px"` : ''}><h3>${esc(pick(s, 1))} <small>${esc(era((id === 'vaeter' ? 'ca. 1900–1600' : id === 'auszug' ? 'ca. 1320–1200' : to < 0 ? `${Math.max(1, -from)}–${-to} n.` : `${from}–${Math.max(1, to)}`)))}</small></h3><div class="zlCols" style="${grid}"><span></span>${cols.map(c => `<span class="zl-${c.k}">${esc(pick(D.lanes[c.k]))}</span>`).join('')}<span>${esc(t('Ereignisse'))}</span></div><div class="zlGrid" style="${grid};height:${H}px"><div class="zlAxis">${ticks.join('')}</div>${cols.map(c => c.html).join('')}<div class="zlEv">${ev.map(it => `<button type="button" class="zlE" data-id="${it[0]}" data-y="${y(it[2])}"><b>${esc(kurz(it[4]))}</b> ${esc(pick(it, 5))}</button>`).join('')}</div></div></section>`;
    }).join('') + ende;
    fit(); place(); if (sel) mark(sel); if (treffer.length) malTreffer();
  }
  // ---------- waagerecht ----------
  let mass = null; const breite = (x, px = 12.5, fett = false) => { mass ||= document.createElement('canvas').getContext('2d'); mass.font = `${fett ? 600 : 400} ${px}px ${getComputedStyle(dlg).fontFamily}`; return mass.measureText(x).width; };
  const titel = it => esc(pick(it, 5) + ', ' + era(it[4]));
  function spanne(s) { const [id, , , , from, to] = s; return era(id === 'vaeter' ? 'ca. 1900–1600' : id === 'auszug' ? 'ca. 1320–1200' : to < 0 ? `${Math.max(1, -from)}–${-to} n.` : `${from}–${Math.max(1, to)}`); }
  // Ein Abschnitt: Jahre, darunter je Spalte eine Zeile mit Balken in wahrer Länge, die Funde und zuletzt die Ereignisse
  function querSec(s) {
    const [id, , , , from, to, px0, step, ln] = s, px = Math.max(px0 * 1.2, 2.2), x = v => (from - v) * px, W = (from - to) * px, hier = it => inSec(s, it), flach = box().clientHeight < 800, rh = flach ? 22 : 25, cut = v => Math.min(W, Math.max(0, x(v)));
    let voll = W; const zeile = (k, hoch, html) => `<div class="zqZ zl-${k}"><span class="zqN">${esc(k === 'e' ? t('Ereignisse') : pick(D.lanes[k]))}</span><div class="zlLane zl-${k}" style="height:${hoch}px">${html}</div></div>`;
    const ticks = []; for (let v = Math.floor((from - 1) / step) * step; v > to; v -= step) ticks.push(`<i style="left:${x(v)}px"><b>${Math.abs(v)}</b></i>`);
    const Z = []; if (to >= 430 && !hidden.has('ar')) Z.push(zeile('ar', 21, D.ar.filter(it => it[2] > to && it[3] < from).map(it => { const g = it[11], a = cut(g.v[0]), z = cut(g.z[1]), va = Math.max(0, cut(g.v[1]) - a), vz = Math.max(0, z - cut(g.z[0]));
      return `<button type="button" class="zlPer zlPer-${g.t}" data-id="${it[0]}" style="--pi:${D.ar.indexOf(it) % 2};left:${a}px;width:${z - a}px;--va:${va}px;--vz:${vz}px" title="${titel(it)}"><span>${z - a > breite(pick(it, 5), 11.5) + 12 ? esc(pick(it, 5)) : ''}</span></button>`; }).join('')));
    for (const k of ln) {
      if (hidden.has(k)) continue;
      if (k === 'f') { const l = packFinds(D.fu.filter(hier), v => x(v) + 18, 36, 2); if (!l.length) continue; voll = Math.max(voll, ...l.map(o => o.top + 40));
        Z.push(zeile('f', l.some(o => o.c) ? 82 : 44, l.map(({ it, c, top }) => { const g = it[11], i = D.fu.indexOf(it); return `${g.a ? `<i class="zlSpan" data-id="${it[0]}" style="left:${cut(g.a)}px;width:${cut(g.z) - cut(g.a)}px"></i>` : ''}<button type="button" class="zlFund" data-id="${it[0]}" aria-label="${titel(it)}" style="left:${top}px;top:${6 + c * 38}px;background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / (Math.ceil(D.fu.length / 8) - 1) * 100}%"></button>`; }).join(''))); continue; }
      const own = D.it.filter(it => it[1] === k && hier(it)).sort((a, b) => b[2] - a[2] || b[3] - a[3]); if (!own.length) continue;
      const l = packRows(own.map(it => { const a = x(it[2]), w = Math.max(4, x(it[3]) - a), n = pick(it, 5), nw = breite(n) + 12, j = kurz(it[4]), jw = breite(j, 10.5) + 6; return { it, a, w, n, j: nw + jw <= w ? j : '', z: Math.max(a + w, a + nw) }; }), 3);
      voll = Math.max(voll, ...l.map(o => o.z));
      Z.push(zeile(k, l[0].rows * rh, l.map(o => `<button type="button" class="zlBar${o.it[11].f ? ' offen' : ''}" data-id="${o.it[0]}" style="left:${o.a}px;width:${o.w - 1}px;top:${o.row * rh}px;height:${rh - 3}px" title="${titel(o.it)}"><span>${esc(o.n)}${o.j ? ` <small>${esc(o.j)}</small>` : ''}</span>${k === 'p' ? [...new Set(D.wo.filter(w => w[0] === o.it[0]).map(w => Math.round(x(w[1]) - o.a)))].map(v => `<i class="zlWort" style="left:${Math.min(o.w - 7, Math.max(2, v - 3))}px"></i>`).join('') : ''}</button>`).join('')));
    }
    // Ereignisse: höchstens zwei Zeilen Text; am Ende des Abschnitts steht der Text links vom Punkt
    const ev = packRows(D.it.filter(it => it[1] === 'e' && hier(it)).sort((a, b) => b[2] - a[2]).map(it => { const at = x(it[2]), ganz = breite(kurz(it[4]) + ' ', 13, true) + breite(pick(it, 5), 13), w = Math.ceil(ganz <= 170 ? ganz + 24 : Math.min(260, Math.max(170, ganz / 2 + 64))), um = at + w > W && at - w >= 0; return { it, at, w, um, a: um ? at - w : at, z: um ? at + 6 : at + w }; }).sort((a, b) => a.a - b.a), 8), eh = flach ? 37 : 39;
    voll = Math.max(voll, ...ev.map(o => o.z));
    if (ev.length) Z.push(zeile('e', ev[0].rows * eh, ev.map(o => `<i class="zqL" style="left:${o.at}px;height:${o.row * eh + 10}px"></i>`).join('') + ev.map(o => `<button type="button" class="zlE${o.um ? ' um' : ''}" data-id="${o.it[0]}" style="left:${o.a}px;width:${o.w}px;top:${o.row * eh}px"><b>${esc(kurz(o.it[4]))}</b> ${esc(pick(o.it, 5))}</button>`).join('')));
    return `<section id="zl-${id}" class="zlSec" style="width:${Math.ceil(voll)}px"><h3>${esc(pick(s, 1))} <small>${esc(spanne(s))}</small></h3><div class="zlGrid"><div class="zlAxis">${ticks.join('')}</div>${Z.join('')}</div></section>`;
  }
  // Ereignisse stehen auf der Höhe ihres Jahres; wo es eng wird, rücken sie nach unten, und ein Strich zeigt auf das Jahr
  // Namen brechen um, statt abgeschnitten zu werden: so viele ganze Zeilen, wie der Balken fasst; reicht es nicht auch für die Jahre, bleiben die weg (sie stehen im Detailblatt)
  function fit() {
    // „Zemach b. Chajim“ passt nicht: nur „Zemach“, der volle Name steht im Detailblatt
    const eng = [...box().querySelectorAll('.zlBar:not(.slim) span')].filter(x => / (b\.|ben|aus|ha-Lewi|ha-Levi|of|בן) /.test(x.textContent + ' ') && (x.scrollWidth > x.clientWidth + 1 || x.offsetHeight > x.parentElement.clientHeight - 2));
    for (const x of eng) x.textContent = x.textContent.replace(/ (b\.|ben|aus|ha-Lewi|ha-Levi|of|בן)( .*)?$/, '');
    const l = [...box().querySelectorAll('.zlBar:not(.slim):not(.kurz)')].map(b => ({ s: b.querySelector('span'), j: b.querySelector('small'), h: b.clientHeight - 6 })); if (!l.length) return;
    for (const x of l) { x.s.style.webkitLineClamp = ''; if (x.j) x.j.hidden = false; }
    const z = parseFloat(getComputedStyle(l[0].s).lineHeight) || 16; for (const x of l) { x.n = x.s.offsetHeight; x.jh = x.j ? x.j.offsetHeight : 0; }
    for (const x of l) { if (x.j && x.n + x.jh > x.h + 1) x.j.hidden = true; if (x.n > x.h + 1) x.s.style.webkitLineClamp = Math.max(1, Math.floor((x.h + 1) / z)); }
  }
  function place() {
    if (quer()) return;
    for (const g of box().querySelectorAll('.zlGrid')) {
      let end = -11; for (const e of g.querySelectorAll('.zlE')) { const y = +e.dataset.y, top = Math.max(y - 11, end); e.style.top = top + 'px'; e.style.setProperty('--zug', `${y - top}px`); end = top + e.offsetHeight + 3; }
      for (const e of g.querySelectorAll('.zlFund, .zlBar')) end = Math.max(end, parseFloat(e.style.top) + e.offsetHeight);
      const h = parseFloat(g.style.height); if (end > h) g.style.height = end + 'px';
    }
  }
  // Suche (Cmd/Strg+F oder Lupe): Namen und Jahre in allen drei Sprachen, danach die Erklärungen; ↵ zum nächsten Treffer, auch in ausgeblendeten Spalten
  let treffer = [], ti = -1;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7'’ʾʿ]/g, '').replace(/ß/g, 'ss');
  function suchListe(q, liste = [...D.it, ...D.fu, ...(D.ar || [])]) {
    const w = norm(q).split(/\s+/).filter(Boolean); if (!w.length) return []; const all = s => w.every(x => s.includes(x)), seen = new Set(), A = [], B = [];
    for (const it of liste.slice().sort((a, b) => b[2] - a[2])) { const n = norm([it[4], it[5], it[6], it[7]].join(' ')), k = it[1] + bare(it[5]) + it[4]; if (seen.has(k)) continue; if (all(n)) { A.push(it[0]); seen.add(k); } else if (all(n + ' ' + norm(it[9] + ' ' + it[10]))) { B.push(it[0]); seen.add(k); } }
    const C = window.DictSchreibung ? nameHits(D, q, window.DictSchreibung.fold).map(x => x[0]).filter(it => liste.includes(it) && !seen.has(it[1] + bare(it[5]) + it[4])).map(it => it[0]) : []; // andere Schreibungen
    return [...A, ...B, ...C];
  }
  function malTreffer() { const S = new Set(treffer); for (const x of dlg.querySelectorAll('.zlScroll [data-id]')) x.classList.toggle('treffer', S.has(x.dataset.id)); }
  function suche(q) { treffer = suchListe(q); ti = -1; malTreffer(); dlg.querySelector('.zlFind output').textContent = q.trim() ? (treffer.length ? `1/${treffer.length}` : t('keine Treffer')) : ''; }
  function zuTreffer(i, auf) { // auf: auch das Detailblatt zeigen (↵ und Pfeile), beim Tippen nur hinrollen
    ti = (i + treffer.length) % treffer.length; const id = treffer[ti], x = byId.get(id); if (hidden.has(x[1])) toggle(x[1]);
    dlg.querySelector('.zlFind output').textContent = `${ti + 1}/${treffer.length}`; if (auf) info(id); else mark(id); malTreffer();
    scrollTo(dlg.querySelector(`.zlScroll [data-id="${id}"]`), box().clientHeight * (auf && innerWidth < 720 ? 0.15 : 0.3));
  }
  function find() { kopfZeigen(true); const f = dlg.querySelector('.zlFind'), i = f.querySelector('input'); f.hidden = false; i.focus(); i.select(); if (i.value) suche(i.value); }
  function findZu() { const f = dlg.querySelector('.zlFind'); f.hidden = true; treffer = []; ti = -1; malTreffer(); box().focus({ preventScroll: true }); }
  document.addEventListener('keydown', e => { if (dlg?.open && dlg.checkVisibility() && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f') { e.preventDefault(); e.stopImmediatePropagation(); find(); } }, true);
  function mark(id) { sel = id; for (const x of dlg.querySelectorAll('[data-id]')) x.classList.toggle('on', x.dataset.id === id); }
  const bilder = () => bild ||= new Map(Object.values(window.VFV_BILDER || {}).flatMap(b => Object.values(b).flat()).map(p => [p.f.replace(/\.\w+$/, ''), p]));
  const bildnachweis = pic => `<small>${pic.l ? esc(pic.q).replace(/CC [A-Z0-9 .-]+\d/, m => `<a class="anExt" data-url="${esc(pic.l)}">${m}</a>`) : esc(pic.q)} · <a class="anExt" data-url="${esc(pic.u)}">${esc(t('Quelle'))}</a></small>`;
  function info(id) {
    const it = byId.get(id), x = it[11], a = dlg.querySelector('.zlInfo'), he = it[7], first = it[8][0], ort = x.p ? placeIndex(x.p) : null;
    const refs = it[8].map(r => `<button type="button" data-ref="${esc(r)}">${esc(refLabel(r, de()))}</button>`).join(' '), u = it[8].find(r => URIM.has(parse(r).book));
    const fund = x.b ? it : D.fu.find(f => f[11].zu?.includes(id)), pic = fund && bild.get(fund[11].b); // eigenes Bild oder das eines Fundes, der dazugehört
    const credit = pic && bildnachweis(pic);
    const img = pic && `<img src="vfv-bilder/${encodeURIComponent(pic.f)}" alt="${esc(pick(fund, 5))}">`, fig = pic ? `<figure class="zlPic">${fund === it ? img : `<button type="button" data-fund="${fund[0]}" title="${esc(t('Zum Fund'))}">${img}</button>`}<figcaption>${fund === it ? '' : `${esc(pick(fund, 5))}, ${esc(era(fund[4]))}`}${credit}</figcaption></figure>` : '';
    const src = it[1] === 'ar' ? `Omer Sergi, A Historical Archaeology of the Kingdom of Israel (Cambridge 2026), ${de() ? 'S.' : 'p.'} ${x.s}` : x.ej ? t('Jahre: {}', `Encyclopaedia Judaica (${de() ? '2. Aufl.' : '2nd ed.'}), ${de() ? `„${x.ej}“` : `“${x.ej}”`}`) : x.b ? (x.o ? t('Deutung umstritten') : '') : [x.s && t('Kitchen, S. {}', x.s), x.q && t('Jahre: {}', de() ? x.q : x.q.replace('S.', 'p.').replace(/Urim zu ([^;]*)/, (_, z) => 'Urim, ' + z.replace(/Ri /, 'Judges ').replace(/(\d) Kön /g, '$1 Kings ').replace(/Jes /, 'Isaiah ').replace(/Jer /, 'Jeremiah ').replace(/(\d),(\d)/g, '$1:$2').replace(/ und /g, ', ')).replace('2. Aufl.', '2nd ed.'))].filter(Boolean).join(' · ') || t('nach den Angaben des Buches, mit Kitchens Königsdaten');
    a.hidden = false; a.innerHTML = `<button type="button" class="dclose" data-info="0" title="${esc(t('Schließen'))}">✕</button><button type="button" class="zlTeil" data-teil="${esc(id)}" title="${esc(t('Link zu diesem Eintrag teilen'))}" aria-label="${esc(t('Link zu diesem Eintrag teilen'))}">${teilIcon()}</button><h4>${esc(pick(it, 5))}${he && L() !== 'he' ? ` <bdi lang="he" dir="rtl">${esc(he)}</bdi>` : ''}</h4><p class="zlWhen">${esc(era(it[4]))}</p>${D.ej[id] ? `<p class="muted zlAnders">${esc(t('nach der Encyclopaedia Judaica: {}', era(D.ej[id])))}</p>` : ''}${fund === it ? fig : ''}<p>${esc(it[de() ? 9 : 10])}</p>${fund === it ? '' : fig}${first ? `<p class="zlRefs">${refs}</p>` : ''}<p class="zlDo">${u && de() ? `<button type="button" data-urim="${esc(u)}">${esc(t('Mit Urim lesen'))}</button>` : ''}${window.__mapZeit && kartenOrt(it) ? `<button type="button" data-station="${esc(id)}" title="${esc(t('Orte und Wege dieser Zeit auf der Karte'))}">🗺 ${esc(t('Karte'))}</button>` : ort != null ? `<button type="button" data-ort="${ort}">🗺 ${esc(t('Karte'))}</button>` : ''}${x.c ? `<button type="button" data-cos="${x.c}">🏛 ${esc(t('Text aus der Umwelt'))}</button>` : ''}</p>${src ? `<p class="muted zlQ">${esc(src)}</p>` : ''}`;
    a.scrollTop = 0; mark(id); place(); alle = false; return more(it);
  }
  // Gelehrte: Bachers Kapitel mit seinen Themen, Lehrer und Schüler (wer selbst in der Leiste steht, führt dorthin, sonst zu Bacher oder zum Thema)
  async function sage(R, el, row, still) {
    const nm = p => p[de() ? 0 : L() === 'he' ? 2 : 1], mensch = p => p[3] ? `<button type="button" class="zlLink" data-hin="${esc(p[3])}">${esc(nm(p))}</button>` : p[4] ? `<button type="button" class="zlLink" data-ref="${esc(p[4])}" title="Bacher">${esc(nm(p))}</button>` : `<button type="button" class="zlLink" data-thema="${esc(p[5])}">${esc(nm(p))}</button>`;
    const leute = (label, l) => l.length ? `<p><span class="muted">${esc(t(label))}:</span> ${l.slice(0, 8).map(mensch).join(', ')}${l.length > 8 ? `<span class="zlRest" hidden>, ${l.slice(8).map(mensch).join(', ')}</span> <button type="button" class="zlLink" data-rest="1">${esc(t('+{} weitere', l.length - 8))}</button>` : ''}</p>` : '';
    const rel = leute('Lehrer', R.L) + leute('Schüler', R.S), O = {};
    for (const [ref] of R.B) { const b = ref.replace(/ \d+:\d+$/, ''); O[b] ??= await window.outline.get(b).catch(() => null); } if (!still()) return;
    const li = R.B.flatMap(([ref, lab, who]) => {
      const m = /^(.*) (\d+):(\d+)$/.exec(ref), head = (who ? who + ': ' : m[3] === '1' ? t('Ganzes Kapitel') + ': ' : '') + lab, all = (O[m[1]]?.sections || []).flatMap(s => s.items || []).map(i => [/^(\d+):(\d+)/.exec(i.ref), i]).filter(([x]) => x && x[1] === m[2]);
      const sub = m[3] === '1' && !who ? all.filter(([x, i]) => +x[2] > 1 && /\p{L}{3}/u.test(i.text)) : []; // eigenes Kapitel: seine Themen; sonst nur die Stelle
      return [[ref, head], ...sub.map(([x, i]) => [`${m[1]} ${x[1]}:${x[2]}`, String(i.text).replace(/[\ue000-\uf8ff]/g, '').replace(/^\d+\.\s*/, '').replace(/\s*\((?:[IV]+, )?S\. [\dIVXLC]+\)$/, '')])];
    });
    el.innerHTML = (li.length ? row(t('Aussprüche bei Bacher'), `<ul>${li.map(([ref, s], i) => `<li><button type="button" class="zlLink" data-ref="${esc(ref)}">${i ? esc(s) : `<b>${esc(s)}</b>`}</button></li>`).join('')}</ul>`) : '') + (rel ? row(t('Lehrer und Schüler'), rel) : '');
  }
  // Personen: Beschreibung, Familie, Stellen je Buch und Wege, wie in der Personenkarte. Verwandte, die selbst in der Leiste stehen, führen dorthin, die anderen zu ihrer Karte
  async function mensch(id, el, row, still) {
    const P = await window.LibraryPersons?.facts(V.ps[id][0]); if (!P || !still()) return;
    const inLeiste = i => Object.keys(V.ps).find(k => V.ps[k][0] === i && byId.has(k));
    const wer = p => { const z = inLeiste(p.i), f = p.flag ? ` <small class="muted">(${esc(t(p.flag))})</small>` : ''; if (z) return `<button type="button" class="zlLink zlDa" data-hin="${esc(z)}" title="${esc(t('In der Zeitleiste zeigen'))}">${esc(byId.get(z)[1] !== 'e' || z === 'awraham' ? bare(pick(byId.get(z), 5)) : de() && /^(\S+) (?:wird|kommt|regiert) /.exec(byId.get(z)[5])?.[1] || p.name)}</button>${f}`;
      return p.key && p.ref ? `<button type="button" class="zlLink" data-wer="${esc(p.key)}" data-wo="${esc(p.ref)}" title="${esc(p.he + ' · ' + t('Personenkarte'))}">${esc(p.name)}</button>${f}` : esc(p.name) + f; };
    const kurz = (l, n = 6) => l.slice(0, n).map(wer).join(', ') + (l.length > n ? `<span class="zlRest" hidden>, ${l.slice(n).map(wer).join(', ')}</span> <button type="button" class="zlLink" data-rest="1">${esc(t('+{} weitere', l.length - n))}</button>` : '');
    const z = (label, h) => h ? `<p><span class="muted">${esc(t(label))}:</span> ${h}</p>` : '', allein = P.partner.filter(x => !x.kinder.length), mit = P.partner.filter(x => x.kinder.length);
    const fam = z('Eltern', kurz(P.eltern)) + z('Geschwister', kurz(P.geschwister)) + (P.partner.length ? `<p><span class="muted">${esc(t(P.sex === 'F' ? 'Partner und Kinder' : 'Frauen und Kinder'))}:</span></p><ul class="zlPaar">${mit.map(x => `<li>${wer(x)} → ${kurz(x.kinder)}</li>`).join('')}${allein.length ? `<li>${kurz(allein)}</li>` : ''}</ul>` : '') + z(P.partner.length ? 'weitere Kinder' : 'Kinder', kurz(P.kinder, 8));
    // je Buch die Zahl der Verse; ein Klick klappt die Stellen auf, eine einzige öffnet sich gleich
    const bname = x => refLabel(x.b + ' 1:1', de()).replace(/ 1[,:]1$/, ''), knopf = (r, l) => `<button type="button" class="zlLink" data-ref="${esc(r)}" title="${esc(refLabel(r, de()))}">${esc(l)}</button>`;
    const buch = P.buecher.map((x, i) => `<span class="zlBuch">${x.n === 1 ? knopf(x.ref, bname(x)) : `<button type="button" class="zlLink" data-buch="${i}" aria-expanded="false" title="${esc(t('Alle Stellen zeigen'))}">${esc(bname(x))}</button>`} <small class="muted">(${x.n}×)</small></span>`).join(' · ');
    const stellen = P.buecher.map((x, i) => { if (x.n === 1) return ''; const l = x.refs.map(r => { const q = parse(r); return knopf(r, `${q.ch}${de() ? ',' : ':'}${q.v}`); }), max = 60;
      return `<p class="zlStellen" data-b="${i}" hidden><span class="muted">${esc(bname(x))}:</span> ${l.slice(0, max).join(' · ')}${l.length > max ? `<span class="zlRest" hidden> · ${l.slice(max).join(' · ')}</span> <button type="button" class="zlLink" data-rest="1">${esc(t('+{} weitere', l.length - max))}</button>` : ''}</p>`; }).join('');
    const wege = window.__safranShowRoute ? P.wege.map(r => `<button type="button" data-weg="${esc(r.id)}" title="${esc(refLabel(r.ref, de()))}">🧭 ${esc(r.name)}</button>`) : [];
    if (P.kennz.length) dlg.querySelector('.zlInfo .zlWhen').insertAdjacentHTML('afterend', `<p class="zlKz">${P.sex === 'F' ? '♀ ' : ''}${P.kennz.slice(0, 2).map(([l, u]) => `${esc(l)}${u ? ` <a class="anExt" data-url="${esc(u)}" title="${esc(t('Artikel bei DAHPN'))}">↗</a>` : ''}`).join(' · ')}</p>`);
    el.innerHTML = (fam ? row(t('Familie'), fam) : '') + (P.verse ? row(`${t('Im Tanach')} (${t(P.verse === 1 ? '1 Vers' : '{} Verse', P.verse)})`, `<p>${buch}</p>${stellen}`) : '') + (wege.length ? row(t('Wege auf der Karte'), `<p class="zlDo">${wege.slice(0, 4).join('')}${wege.length > 4 ? `<span class="zlRest" hidden>${wege.slice(4).join('')}</span><button type="button" class="zlLink" data-rest="1">${esc(t('+{} weitere', wege.length - 4))}</button>` : ''}</p>`) : '') + `<p class="muted zlQ">${esc(t('Familie und Stellen'))}: STEPBible TIPNR${P.kennz.length ? ' · DAHPN' : ''}</p>`;
  }
  // Unter der Erklärung: Zeitgenossen, Abschnitte der Gliederung, Lexikon und Thema
  async function more(it) {
    const a = dlg.querySelector('.zlInfo'), q = a.querySelector('.zlDo'), id = it[0], S = sameTime(D, it), row = (h, x) => `<div class="zlMehr"><h5>${esc(h)}</h5>${x}</div>`;
    if (it[1] === 'ar') { // alle Perioden als Übersicht, auch die, die zwischen zwei Abschnitten der Leiste liegen
      q.insertAdjacentHTML('afterend', row(t('Archäologische Perioden'), `<ul class="zlPerL">${D.ar.map(p => `<li${p[0] === id ? ' class="da"' : ''}><button type="button" class="zlLink" data-hin="${p[0]}">${esc(pick(p, 5))}</button> <span class="muted">${esc(wann(p[4]))}</span></li>`).join('')}</ul><p class="muted">${esc(t('Die Perioden beruhen auf der Keramik, nicht auf Jahreszahlen. Wann die Eisenzeit IIA beginnt, war lange umstritten; andere rechnen etwas anders.'))}</p>`)); return;
    }
    const zeit = ['j', 'i', 'k', 'r', 'w', 'ho', 'ha', 'p', 'ge', 'ei', 'bb', 'gs', 'gp', 'pe', 'g', 'a'].filter(k => S[k]).map(k => `<p><span class="muted">${esc(k === 'r' ? t('Richter') : pick(D.lanes[k]))}:</span> ${S[k].map(x => `<button type="button" class="zlLink" data-hin="${x[0]}">${esc(pick(x, 5))}</button>`).join(', ')}</p>`).join('');
    const lex = (V.lx[id] || []).map(([d, k], i) => `<button type="button" data-lex="${i}">📖 ${esc({ e: 'Encyclopaedia Judaica', j: 'Jüdisches Lexikon', h: 'Hamburger', i: 'Hamburger' }[d])}</button>`).join(''), th = V.th[id] || V.rb[id]?.r;
    if (V.ps[id] && openPerson) q.insertAdjacentHTML('afterbegin', `<button type="button" data-person="${esc(id)}" title="${esc(t('Verwandte und Stellen dieser Person'))}">👤 ${esc(t('Personenkarte'))}</button>`);
    const R = V.rb[id];
    if (R?.w && openSage) q.insertAdjacentHTML('afterbegin', `<button type="button" data-sage="${esc(id)}" title="${esc(t('Lehrer, Schüler und Stellen dieses Gelehrten'))}">👤 ${esc(t('Gelehrtenkarte'))}</button>`);
    if (R?.g && window.__rbGenLabel) a.querySelector('.zlWhen').insertAdjacentHTML('beforeend', ` <small class="muted">· ${esc(window.__rbGenLabel(R.g))}</small>`);
    q.insertAdjacentHTML('afterend', `<div class="zlRb"></div><div class="zlPs"></div><div class="zlGl"></div>${zeit ? row(t('Zur selben Zeit'), zeit) : ''}<div class="zlLex">${lex ? row(t('Nachschlagen'), `<p class="zlDo">${lex}</p>`) : ''}</div>`);
    const W = words(D, it), dazu = it[1] !== 'p';
    if (W.length) a.querySelector('.zlGl').insertAdjacentHTML(dazu ? 'afterend' : 'beforebegin', row(t(dazu ? 'Prophetenworte aus dieser Zeit' : 'Datierte Worte'), `<ul>${W.map(w => `<li><button type="button" class="zlLink" data-ref="${esc(w[3])}"><b>${esc(when(w[2]))}</b> ${esc(refLabel(w[3], de()))}: ${esc(w[de() ? 4 : L() === 'he' ? 6 : 5])}</button></li>`).join('')}</ul>`));
    const still = () => !a.hidden && sel === id;
    if (R) await sage(R, a.querySelector('.zlRb'), row, still);
    if (V.ps[id]) await mensch(id, a.querySelector('.zlPs'), row, still).catch(() => {});
    if (!still()) return;
    if (V.gl[id]) {
      const O = Object.fromEntries(await Promise.all([...new Set(V.gl[id].map(r => r[0]))].map(async b => [b, await window.outline.get(b).catch(() => null)]))); if (!still()) return;
      const l = outlineItems(V.gl[id], O), text = i => (de() ? i.text_de : L() === 'he' ? i.text : i.text_en) || i.text;
      const li = ([b, i, c, v]) => `<li><button type="button" class="zlLink" data-ref="${esc(`${b} ${c}:${v}`)}"><b>${esc(refLabel(`${b} 1:1`, de()).replace(/ 1[,:]1$/, ''))} ${esc(de() ? i.ref.replace(/:/g, ',').replace(/-/g, '–') : i.ref.replace(/-/g, '–'))}</b> <span${text(i) === i.text && L() !== 'he' ? ' lang="he" dir="rtl"' : ''}>${esc(text(i))}</span></button></li>`;
      const zeig = () => { a.querySelector('.zlGl').innerHTML = l.length ? row(t('Was das Buch erzählt'), `<ul>${(alle || l.length <= 7 ? l : l.slice(0, 5)).map(li).join('')}</ul>${!alle && l.length > 7 ? `<p class="zlDo"><button type="button" data-alle="1">${esc(t('Alle {} zeigen', l.length))}</button></p>` : ''}`) : ''; };
      a._zeig = zeig; zeig();
    }
    if (th && window.topics?.list) {
      topics ||= new Set((await window.topics.list().catch(() => [])).map(x => x.s)); if (!still() || !topics.has(th)) return;
      const b = `<button type="button" data-thema="${esc(th)}">🏷 ${esc(t('Thema'))}</button>`, z = a.querySelector('.zlLex');
      if (z.querySelector('.zlDo')) z.querySelector('.zlDo').insertAdjacentHTML('beforeend', b); else z.innerHTML = row(t('Nachschlagen'), `<p class="zlDo">${b}</p>`);
    }
  }
  const teilIcon = () => window.LibraryVerseMenu?.icon('share') || '↗';
  // Handy: Teilen-Menü des Geräts; sonst Link kopieren, die Rückmeldung steht am Knopf (Hinweise der Seite lägen unter dem Fenster)
  async function teile(b) {
    let id = b.dataset.teil, name = t('Zeitleiste');
    if (id === '1') { const o = box().getBoundingClientRect(), s = D.sec.filter(x => { const r = dlg.querySelector('#zl-' + x[0]).getBoundingClientRect(); return quer() ? r.left <= o.left + 90 : r.top <= o.top + 90; }).pop(); id = s && s !== D.sec[0] ? s[0] : ''; if (id) name += ': ' + pick(s, 1); }
    else { const it = byId.get(id); name = `${pick(it, 5)}, ${era(it[4])}`; }
    const url = (window.__teilen ? location.origin + location.pathname.replace(/[^/]*$/, '') : WEB) + hash(id);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: `${name} – Safran`, text: name, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); } catch { prompt(t('Link'), url); return; }
    b.classList.add('ok'); b.textContent = '✓ ' + t('Link kopiert'); setTimeout(() => { if (b.isConnected) { b.classList.remove('ok'); b.innerHTML = teilIcon(); } }, 1600);
  }
  // Vers zu einem geteilten Eintrag, der hinter der Zeitleiste aufgeschlagen wird
  async function vers(id) { await load(); return byId.get(id)?.[8].find(r => BOOK[parse(r).book]) || null; }
  // Stand beim Verlassen: Wer über einen Link (Lexikon, Vers, Karte …) hinausgeht und die Zeitleiste wieder öffnet, kommt an dieselbe Stelle zurück
  let stand = null;
  const kapitel = () => { const c = current?.(); return c && c.book ? c.book + ' ' + c.ch : ''; };
  function merken(link) { const b = box(), a = dlg.querySelector('.zlInfo'); stand = { link, kap: kapitel(), id: a.hidden ? null : sel, alle, oben: b.scrollHeight ? b.scrollTop / b.scrollHeight : 0, links: b.scrollLeft, blatt: a.scrollTop }; }
  function zurueck(m) {
    const b = box(), a = dlg.querySelector('.zlInfo'), hin = () => { b.scrollTop = m.oben * b.scrollHeight; b.scrollLeft = m.links; };
    if (m.id) { const p = info(m.id); alle = m.alle; a.scrollTop = m.blatt; p.then(() => { if (sel === m.id && a.scrollTop < m.blatt) a.scrollTop = m.blatt; }, () => {}); } else shut(); // „Was das Buch erzählt“ kommt erst nach und nach dazu
    hin(); requestAnimationFrame(hin);
  }
  function shut() { dlg.querySelector('.zlInfo').hidden = true; mark(null); place(); }
  function placeIndex(p) { const [n, lon] = p.split('|'), i = (window.BMAP?.places || []).findIndex(x => x[0] === n && String(x[2]).startsWith(lon)); return i < 0 ? null : i; }
  function toggle(k) { hidden.has(k) ? hidden.delete(k) : hidden.add(k); try { localStorage.setItem('chronoAus', JSON.stringify([...hidden])); } catch { /* ohne Speicher */ } keep(render); }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.zu || d.lex || d.sage || d.person || d.thema || d.ref || d.urim || d.ort || d.station || d.cos || d.wer || d.weg) merken(!d.zu);
    if (d.voll) setVoll(!voll);
    else if (d.zu) dlg.close();
    else if (d.teil) teile(b);
    else if (d.info) shut();
    else if (d.find) { if (d.find === 'auf') find(); else if (d.find === 'zu') findZu(); else if (treffer.length) zuTreffer(ti + +d.find, true); }
    else if (d.sec) scrollTo(dlg.querySelector('#zl-' + d.sec), 0, true);
    else if (d.dreh) drehen();
    else if (d.lane) toggle(d.lane);
    else if (d.alle) { alle = true; dlg.querySelector('.zlInfo')._zeig?.(); }
    else if (d.lex) { const [k, n, head] = V.lx[sel][+d.lex]; dlg.close(); openArticle(V.dict[k], n, head); }
    else if (d.buch) { const w = b.closest('.zlMehr'), auf = b.getAttribute('aria-expanded') !== 'true'; for (const x of w.querySelectorAll('[data-buch]')) x.setAttribute('aria-expanded', String(auf && x === b)); for (const x of w.querySelectorAll('.zlStellen')) x.hidden = !(auf && x.dataset.b === d.buch); }
    else if (d.rest) { b.previousElementSibling.hidden = false; b.remove(); }
    else if (d.sage) { const R = V.rb[d.sage]; dlg.close(); openSage(R.w, { r: R.r, b: R.b }); }
    else if (d.person) { const [, key, ref] = V.ps[d.person], p = parse(ref); dlg.close(); openPerson(key, { book: p.book, chap: String(p.ch), verse: p.v }); }
    else if (d.thema) { dlg.close(); openTopic(d.thema); }
    else if (d.hin) { const x = byId.get(d.hin); if (hidden.has(x[1])) toggle(x[1]); info(d.hin); scrollTo(dlg.querySelector(`.zlScroll [data-id="${d.hin}"]`), box().clientHeight * 0.2, true); }
    else if (d.fund) { if (hidden.has('f')) toggle('f'); info(d.fund); scrollTo(dlg.querySelector(`.zlFund[data-id="${d.fund}"]`), box().clientHeight * 0.3, true); }
    else if (d.id) { if (sel === d.id && !dlg.querySelector('.zlInfo').hidden) shut(); else { info(d.id); if (quer()) { const e = b.getBoundingClientRect(), o = box().getBoundingClientRect(); if (Math.min(e.right, e.left + 200) > o.right) scrollTo(b, 1, true); } } }
    else if (d.ref) { if (!voll || !(e.metaKey || e.ctrlKey)) dlg.close(); jumpTo(d.ref, e.metaKey || e.ctrlKey); }
    else if (d.urim) { dlg.close(); Promise.resolve(jumpTo(d.urim)).then(() => window.__teilenOeffnen?.({ ref: d.urim, k: 'Urim' })); }
    else if (d.ort) { dlg.close(); showPlace(+d.ort); }
    else if (d.wer) { const p = parse(d.wo); dlg.close(); openPerson(d.wer, { book: p.book, chap: String(p.ch), verse: p.v }); }
    else if (d.weg) { dlg.close(); showRoute(d.weg); }
    else if (d.station) { dlg.close(); showStation(d.station); }
    else if (d.cos) { dlg.close(); showCos(d.cos); }
  }
  // In „Urim“: über dem Vers die Zeit des Kapitels, unter einem Bild der Weg zum Fund
  async function urim() {
    const c = current?.(), box = [...document.querySelectorAll('#cmtBody .cmt')].find(x => (x.dataset.n || '').startsWith('Urim')); if (!c || !box) return;
    await load(); if (!box.isConnected) return;
    for (const g of box.querySelectorAll('figure.vfBild')) {
      if (g.querySelector('.vfZeit')) continue; const n = decodeURIComponent(g.querySelector('img')?.getAttribute('src') || '').split('/').pop().replace(/\.\w+$/, ''), f = D.fu.find(x => x[11].b === n);
      if (f) g.querySelector('small')?.insertAdjacentHTML('beforeend', ` · <button type="button" class="vfZeit" data-zeit="${f[0]}" title="${esc(t('In der Zeitleiste zeigen'))}">⏳ ${esc(era(f[4]))}</button>`);
    }
    const bar = box.querySelector('.vfCmtBar'), w = D.wo.find(x => { const p = parse(x[3]); return p.book === c.book && p.ch === c.ch; }), it = w ? byId.get(w[0]) : forChapter(D.it, c.book, c.ch);
    if (bar && it && !bar.querySelector('.vfZeit')) bar.insertAdjacentHTML('afterbegin', `<button type="button" class="vfTag vfZeit" data-zeit="${it[0]}" title="${esc(t('In der Zeitleiste zeigen') + ': ' + pick(it, 5))}">⏳ ${esc(era(w ? w[2] : it[4]))}</button> `);
  }
  document.addEventListener('safran:absaetze', () => { urim().catch(() => {}); });
  document.addEventListener('click', e => { const b = e.target.closest?.('.vfZeit'); if (!b) return; e.preventDefault(); e.stopPropagation(); open(b.dataset.zeit); }, true);
  // Gliederung und Ereignisse der Karte: Platzhalter <span class="zeitS" data-zs="Buch|Stelle|nächste Stelle|Stufen"> mit dem passenden Eintrag füllen.
  // Karte: an jeder Zeile. Gliederung (data-folge): Ereignisse und datierte Worte immer, Könige und Propheten nur, wo sie beginnen
  let fuellT = 0;
  function stellen() { if (!fuellT) fuellT = setTimeout(async () => { fuellT = 0; if (!document.querySelector('.zeitS')) return; await load(); const da = new Map(), g = new Map(), fuer = el => { const [book, ref, bis, st] = el.dataset.zs.split('|'); return forSection(D, V, book, ref, bis, +st); };
    const genau = wo => { if (!g.has(wo)) g.set(wo, new Set([...wo.querySelectorAll('.zeitS')].map(fuer).filter(z => z?.genau).map(z => z.id + z.wann))); return g.get(wo); };
    for (const el of document.querySelectorAll('.zeitS')) {
      const z = fuer(el), wo = el.closest('#olBody'); if (wo && !da.has(wo)) da.set(wo, new Set([...wo.querySelectorAll('.olzeit')].map(x => x.dataset.zeit + x.dataset.w)));
      const seen = wo && da.get(wo), k = z && z.id + z.wann; if (!z || seen && (seen.has(k) || !z.genau && genau(wo).has(k))) { el.remove(); continue; } // steht das Ereignis selbst in einem anderen Abschnitt, bekommt nur dieser das Datum
      seen?.add(k);
      const name = z.name[de() ? 0 : L() === 'he' ? 2 : 1], text = !z.genau && GEBURT.has(z.id) ? '' : ' ' + era(z.wann); // z. B. Jaakows Flucht: das Geburtsdatum passt hier nicht
      el.outerHTML = `<button type="button" class="vfZeit ${wo ? 'evZeit olzeit' : 'evZeit'}" data-zeit="${esc(z.id)}" data-w="${esc(z.wann)}" title="${esc(t('In der Zeitleiste zeigen') + ': ' + name)}">⏳${esc(text)}</button>`;
    } }, 0); }
  // Für die Personenkarte: Jahre, Erklärung und Fund zur Person mit dieser Nummer in tipnr-data.js; null, wenn sie in der Zeitleiste fehlt
  async function person(i) {
    await load(); const ids = Object.keys(V.ps).filter(id => V.ps[id][0] === i), it = ids.map(id => byId.get(id)).filter(Boolean).sort((a, b) => (a[1] === 'e') - (b[1] === 'e'))[0]; if (!it) return null;
    const f = D.fu.find(x => x[11].zu?.some(z => ids.includes(z))), n = D.fu.indexOf(f), title = esc(t('In der Zeitleiste zeigen'));
    return `<div class="psZeit">${f ? `<button type="button" class="vfZeit psFund" data-zeit="${f[0]}" title="${esc(pick(f, 5) + ', ' + era(f[4]))}" aria-label="${esc(pick(f, 5))}" style="background-position:${n % 8 / 7 * 100}% ${Math.floor(n / 8) / (Math.ceil(D.fu.length / 8) - 1) * 100}%"></button>` : ''}<div><button type="button" class="vfZeit psJahr" data-zeit="${it[0]}" title="${title}">⏳ ${esc(era(it[4]))}</button> ${esc(it[de() ? 9 : 10])}</div></div>`;
  }
  // Für die Gelehrtenkarte und die Liste der Gelehrten eines Abschnitts: Jahre, wenn er in der Leiste steht, sonst die Zeit seiner Generation
  async function rabbi({ r = '', b = null, g = '' }) {
    await load(); const id = Object.keys(V.rb).find(k => r ? V.rb[k].r === r : b != null && V.rb[k].b.includes(b)) || (r && b != null ? Object.keys(V.rb).find(k => V.rb[k].b.includes(b)) : ''), it = id && byId.get(id);
    if (it) return `<button type="button" class="fmCat vfZeit" data-zeit="${id}" title="${esc(t('In der Zeitleiste zeigen'))}">⏳ ${esc(era(it[4]))}</button>`;
    const m = /^(TA|[ZTA]\d)/.exec(g || ''); return m && V.gen[m[0]] != null ? `<button type="button" class="fmCat vfZeit" data-zeit="gen-${m[0]}" title="${esc(t('Die Zeit dieser Generation in der Zeitleiste zeigen'))}">⏳</button>` : '';
  }
  async function load() {
    await Promise.all([window.loadScript('chronologie-data.js', () => window.CHRONOLOGIE).then(() => window.loadScript('chronologie-spaet.js', () => window.CHRONOLOGIE.neu)), window.loadScript('chronologie-verweise.js', () => window.CHRONOLOGIE_VERWEISE), window.loadScript('dict-schreibung.js', () => window.DictSchreibung).catch(() => {})]);
    D = window.CHRONOLOGIE; V = window.CHRONOLOGIE_VERWEISE; byId ||= new Map([...D.it, ...D.fu, ...D.ar].map(x => [x[0], x]));
  }
  async function open(id) {
    await Promise.all([load(), window.loadScript('map/places.js', () => window.BMAP).catch(() => {}), window.loadScript('chronologie-karte.js', () => window.CHRONOLOGIE_KARTE).catch(() => {})]);
    bilder(); const neu = !dlg; if (neu) build(); if (fest()) { if (dlg.open && !voll) dlg.close(); voll = true; queueMicrotask(onVoll); }
    const m = !dlg.open && (!id || stand?.id === id) && stand; zeigen(); render();
    if (m && (id || m.link || m.kap === kapitel())) return zurueck(m); // sonst wurde inzwischen ein anderes Kapitel aufgeschlagen: dorthin
    const sec = D.sec.find(s => s[0] === id); if (sec) { if (!dlg.querySelector('.zlInfo').hidden) shut(); scrollTo(dlg.querySelector('#zl-' + id), 0); return; }
    const c = current?.(), ba = !id && c && V.bk[c.book]?.[c.ch], gen = /^gen-(\w+)$/.exec(id || ba || '')?.[1];
    if (gen && V.gen[gen] != null) { // Generation: zur ungefähren Zeit rollen und sie kurz bezeichnen
      const y = V.gen[gen], s = D.sec.find(x => y <= x[4] && y > x[5]), g = dlg.querySelector(`#zl-${s[0]} .zlGrid`); if (!dlg.querySelector('.zlInfo').hidden) shut();
      const m = document.createElement('div'); m.className = 'zlGen'; m.style[quer() ? 'left' : 'top'] = (s[4] - y) * (quer() ? Math.max(s[6] * 1.2, 2.2) : s[6]) + 'px'; m.textContent = window.__rbGenLabel?.(gen) || gen; g.append(m); scrollTo(m, box().clientHeight * 0.35); return;
    }
    const it = byId.get(id) || byId.get(ba) || c && c.book && forChapter(D.it, c.book, c.ch);
    if (it && hidden.has(it[1])) { hidden.delete(it[1]); render(); } // ausgeblendete Spalte für diesen Aufruf zeigen
    if (it) { info(it[0]); requestAnimationFrame(() => scrollTo(dlg.querySelector(`.zlScroll [data-id="${it[0]}"]`), box().clientHeight * (innerWidth < 720 ? 0.2 : 0.4))); } else if (neu) box().scrollTop = 0;
  }
  // Vorschläge im Sprungfeld: null, solange die Daten fehlen (dann load() abwarten)
  function vorschlaege(q, max = 4) {
    if (!D || !window.DictSchreibung) return null;
    const all = nameHits(D, q, window.DictSchreibung.fold);
    return { n: all.length, l: nameTop(all, max).map(([it]) => ({ id: it[0], name: pick(it, 5), wann: era(it[4]) })) };
  }
  // Leiste mit eingetragener Suche öffnen, beim ersten Treffer
  async function zeige(q) { await open(vorschlaege(q, 1)?.l[0]?.id); shut(); const f = dlg.querySelector('.zlFind input'); f.value = q; find(); if (treffer.length) zuTreffer(0); }
  // Steckbrief über einem Lexikonartikel: Jahre, Kurztext, Stellen, Fund. Texte mit christlichem Bezug bleiben der Zeitleiste vorbehalten, hier stehen dann nur die Jahre
  async function brief(ids) {
    await load(); const l = ids.map(id => byId.get(id)).filter(Boolean), doppelt = new Set(l.map(it => pick(it, 5))).size < l.length;
    return l.map(it => {
      const f = D.fu.find(x => x[11].zu?.includes(it[0])), n = D.fu.indexOf(f), text = L() === 'he' || /Christ|Paulus|Apostel|Kirche/.test(it[9]) ? '' : it[de() ? 9 : 10];
      return { id: it[0], name: pick(it, 5) + (doppelt && D.lanes[it[1]] ? ` (${pick(D.lanes[it[1]])})` : ''), ereignis: 'ev'.includes(it[1]), wann: era(it[4]), text, refs: it[8].map(r => [r, refLabel(r, de())]),
        fund: f && { id: f[0], name: pick(f, 5), wann: era(f[4]), pos: `${n % 8 / 7 * 100}% ${Math.floor(n / 8) / (Math.ceil(D.fu.length / 8) - 1) * 100}%` }, karte: !!V.ps[it[0]] };
    });
  }
  // Zeitleiste auf der Karte (library-map.js): alle Ereignisse, Funde und Personen, denen ein Ort zugeordnet ist, der Zeit nach
  const kartenOrt = (it, K = window.CHRONOLOGIE_KARTE || {}) => K[it[0]] || (it[1] === 'e' && it[11].p ? { o: [[it[11].p, '', '']] } : null);
  async function stationen() {
    await Promise.all([load(), window.loadScript('chronologie-karte.js', () => window.CHRONOLOGIE_KARTE)]);
    return [...D.it, ...D.fu].filter(it => it[1] === 'f' || kartenOrt(it)).sort((a, b) => b[2] - a[2] || (b[1] === 'e') - (a[1] === 'e')).map(it => { const k = kartenOrt(it) || { o: [] }, s = D.sec.find(x => inSec(x, it)) || D.sec[0], n = D.fu.indexOf(it);
      return { id: it[0], jahr: it[2], fund: it[1] === 'f', bild: n, von: D.fu.length, wann: era(it[4]), name: pick(it, 5), sec: s[0], secName: pick(s, 1), orte: k.o.map(o => ({ key: o[0], n: (L() === 'he' && o[3]) || o[de() ? 1 : 2], f: o[4] === 'f' })), wege: k.r || [], mehr: (window.CHRONOLOGIE_WEGE || {})[it[0]] || [] }; });
  }
  // Station, die zum offenen Kapitel passt
  function stationZu(book, ch) { return forChapter(D.it.filter(it => kartenOrt(it)), book, ch)?.[0]; }
  // Fließtext auf der Karte: Bibelstellen als Links (mit Vorschau), Namen als Links zur Namenskarte. jahr: grenzt gleichnamige Könige ein
  const WEITERE = { Mescha: ['4338', 'II Kings 3:4', 'Mesha'], Mosche: ['4872', 'Exodus 2:10', 'Moses'], Chiram: ['2438', 'I Kings 5:15', 'Hiram'], Aharon: ['175', 'Exodus 4:14', 'Aaron'] }; // ohne eigenen Balken in der Zeitleiste
  const IMMER = new Set(['awraham', 'jizchak', 'jaakow', 'josef', 'david', 'schlomo']); // auch weit nach ihrer Zeit gemeint („Haus David“)
  const werAttr = (key, ref) => `data-wer="${esc(key)}" data-wo="${esc(ref)}" title="${esc(t('Namenskarte'))}"`;
  function namen(jahr) {
    const m = new Map(), spr = de() ? 5 : 6; for (const n in WEITERE) m.set(de() ? n : WEITERE[n][2], WEITERE[n]);
    const l = Object.keys(V.ps).map(id => byId.get(id)).filter(it => it && (IMMER.has(it[0]) || it[1] !== 'e')), fern = it => Math.max(0, jahr - it[2], it[3] - jahr);
    for (const it of l.filter(it => IMMER.has(it[0]) || jahr != null && fern(it) <= 40).sort((a, b) => (jahr == null ? 0 : fern(b) - fern(a)))) { // der zeitlich nächste zuletzt: er gilt
      if (/ (und|and) /.test(it[spr])) continue; m.set(it[spr].replace(/ \(.*/, '').replace(/ [IV]+\.?$/, '').replace(/ (wird|kommt|is|comes) .*/, ''), V.ps[it[0]].slice(1, 3)); }
    return m;
  }
  function verlinkt(text, jahr) {
    if (!V && !verlinkt.laedt) { verlinkt.laedt = true; load().then(() => document.dispatchEvent(new Event('safran:zeitda')), () => {}); } // Namen kommen mit den Daten der Zeitleiste nach
    let h = window.AutoRef ? window.AutoRef.link(esc(text)) : esc(text); const N = V ? namen(jahr) : new Map();
    h = h.replace(/<a class="aref" data-sref="([^"]*)"[^>]*>/g, '<a data-ref="$1">');
    const teile = (s, f) => { let a = 0; return s.split(/(<[^>]*>)/).map(p => { if (p[0] === '<') { a += /^<a/.test(p) ? 1 : /^<\/a/.test(p) ? -1 : 0; return p; } return a ? p : f(p); }).join(''); };
    h = teile(h, p => p.replace(/((?:[12] )?\p{Lu}\p{Ll}{1,5}) (\d+)(?:[–-](\d+))?(?![\d,:.]|–)/gu, (m, b, c, d) => { const T = window.AutoRef?.titleOf(b); return T && BOOK[T] ? `<a data-ref="${esc(T)} ${c}${d ? '-' + d : ''}">${m}</a>` : m; })); // ganze Kapitel: „Ri 1“
    if (!N.size) return h; const re = new RegExp('(?<![\\p{L}-])(' + [...N.keys()].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?=(?:[s’\']|’s)?(?![\\p{L}-]))', 'gu');
    return teile(h, p => p.replace(re, m => { const [key, ref] = N.get(m); return `<a class="wer" ${werAttr(key, ref)}>${m}</a>`; }));
  }
  // Text unter der Karte: Bild, Erklärung, Stellen und wer damals regierte
  function stationText(id) {
    const it = byId.get(id), f = it[1] === 'f' ? it : D.fu.find(x => x[11].zu?.includes(id)), n = D.fu.indexOf(f), S = sameTime(D, it);
    const wer = ['j', 'i', 'k', 'r', 'ho', 'ha', 'p', 'ge', 'g'].filter(k => S[k]).map(k => `<span class="muted">${esc(k === 'r' ? t('Richter') : pick(D.lanes[k]))}:</span> ${S[k].slice(0, 4).map(x => `<button type="button" class="mzLink" ${V.ps[x[0]] ? werAttr(V.ps[x[0]][1], V.ps[x[0]][2]) : `data-zeit="${x[0]}"`}>${esc(pick(x, 5))}</button>`).join(', ')}`).join(' · ');
    const gross = f === it && bilder()?.get(f[11].b); // ein Fund: das Bild ist die Hauptsache
    return `${gross ? `<figure class="mzGross"><img src="vfv-bilder/${encodeURIComponent(gross.f)}" alt="${esc(pick(f, 5))}"><figcaption>${bildnachweis(gross)}</figcaption></figure>` : ''}<div class="mzText">${f && !gross ? `<button type="button" class="mzBild" data-zeit="${f[0]}" title="${esc(pick(f, 5) + ', ' + era(f[4]))}" aria-label="${esc(pick(f, 5))}" style="background-position:${n % 8 / 7 * 100}% ${Math.floor(n / 8) / (Math.ceil(D.fu.length / 8) - 1) * 100}%"></button>` : ''}<div><h4>${esc(pick(it, 5))} <small>${esc(era(it[4]))}</small></h4><p>${verlinkt(it[de() ? 9 : 10], it[2])}</p><p class="vs">${it[8].map(r => `<a data-ref="${esc(r)}">${esc(refLabel(r, de()))}</a>`).join(' ')} <button type="button" class="mzLink" data-zeit="${esc(id)}">⏳ ${esc(t('In der Zeitleiste zeigen'))}</button></p></div></div>${wer ? `<p class="sub">${esc(t('Zur selben Zeit'))}: ${wer}</p>` : ''}`;
  }
  function wer(key, ref) { const p = parse(ref); openPerson(key, { book: p.book, chap: String(p.ch), verse: p.v }); }
  async function karte(id) { await load(); const [, key, ref] = V.ps[id], p = parse(ref); openPerson(key, { book: p.book, chap: String(p.ch), verse: p.v }); }
  return { open, load, vorschlaege, zeige, verlassen, wieder, get voll() { return voll && !!dlg?.open; }, find: () => { if (!dlg?.open || !dlg.checkVisibility()) return false; find(); return true; }, person, stellen, rabbi, vers, brief, karte, stationen, stationZu, stationText, verlinkt, wer };
}
return { create, forSection, ZEITBUCH, hash, fromHash, words, sameTime, outlineItems, pack, packFinds, packRows, forChapter, refLabel, parse, nameHits, nameTop };
})();
