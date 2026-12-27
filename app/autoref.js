// Erkennt Bibelstellen im Fließtext (Hebräisch „שמות לא יח“, Englisch „Exodus 24:10“, Deutsch „Ex. 24, 10“, „ibid. 31:18“) und macht sie anklickbar.
// Reine Textfunktion ohne Oberfläche; läuft in Node (Tests: tests/integration/autoref.cjs) und als <script> (window.AutoRef).
(function () {
'use strict';
// Versumrechnung (versemap.js): Stellen aus Texten, die nicht hebräisch zählen, kommen in Sefarias Zählung; fehlt die Tabelle, bleibt alles wie angegeben
let VM = null;
try { VM = typeof module !== 'undefined' && module.exports ? require('./versemap.js') : window.VerseMap; } catch { VM = null; }
// Seitenregister zu Graetz, Geschichte der Juden (graetz-pages.js, erzeugt von tools/graetz/pages.py)
let GP = null;
try { GP = typeof module !== 'undefined' && module.exports ? require('./graetz-pages.js') : window.GraetzPages; } catch { GP = null; }
// Jeruschalmi: Blatt/Spalte Venedig = Krotoschin -> Guggenheimer-Zählung (yerushalmi-pages.js, erzeugt von tools/yerushalmi/pages.js)
let YP = null;
try { YP = typeof module !== 'undefined' && module.exports ? require('./yerushalmi-pages.js') : window.YerushalmiPages; } catch { YP = null; }
const YCOL = { 'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c', 'ᵈ': 'd', 'ª': 'a', a: 'a', b: 'b', c: 'c', d: 'd' };
// Anfang der Spalte (K:H:S) im Kapitel ch; null, wenn die Spalte nicht in diesem Kapitel liegt
function yerPage(tr, folio, col, ch) {
  const v = YP && YP[tr] && YP[tr][folio + YCOL[col]]; if (!v) return null;
  const starts = v.split(' ');
  for (const st of starts) if (+st.split(':')[0] === ch) return st;
  return null;
}
// Schreibweisen -> Sefaria-Titel (Kleinbuchstaben, ohne Punkt)
const EN = {
  'Genesis': 'gen genesis gn', 'Exodus': 'ex exod exodus', 'Leviticus': 'lev leviticus lv', 'Numbers': 'num numbers nu', 'Deuteronomy': 'deut deuteronomy dt dtn',
  'Joshua': 'josh joshua jos', 'Judges': 'judg judges ri', 'I Samuel': '1 sam|1 samuel|i sam|i samuel', 'II Samuel': '2 sam|2 samuel|ii sam|ii samuel',
  'I Kings': '1 kings|1 kgs|1 kg|i kings|1 kön|1 könige', 'II Kings': '2 kings|2 kgs|2 kg|ii kings|2 kön|2 könige',
  'Isaiah': 'isa isaiah jes jesaja', 'Jeremiah': 'jer jeremiah jeremia', 'Ezekiel': 'ezek ezekiel ez hes hesekiel ezechiel', 'Hosea': 'hos hosea', 'Joel': 'joel', 'Amos': 'amos',
  'Obadiah': 'obad obadiah ob obadja', 'Jonah': 'jonah jon jona', 'Micah': 'mic micah mi micha', 'Nahum': 'nah nahum', 'Habakkuk': 'hab habakkuk habakuk',
  'Zephaniah': 'zeph zephaniah zef zefanja', 'Haggai': 'hag haggai', 'Zechariah': 'zech zechariah sach sacharja', 'Malachi': 'mal malachi maleachi',
  'Psalms': 'ps psalm psalms psalmen pss', 'Proverbs': 'prov proverbs spr sprüche', 'Job': 'job hiob ijob hi', 'Song of Songs': 'song of songs|cant|hohelied|hld',
  'Ruth': 'ruth rut', 'Lamentations': 'lam lamentations klgl klagelieder echa', 'Ecclesiastes': 'eccl ecclesiastes koh kohelet prediger qoh', 'Esther': 'esth esther est ester',
  'Daniel': 'dan daniel dn', 'Ezra': 'ezra esr esra', 'Nehemiah': 'neh nehemiah nehemia',
  'I Chronicles': '1 chron|1 chr|1 chronicles|i chron|i chronicles|1 chronik', 'II Chronicles': '2 chron|2 chr|2 chronicles|ii chron|ii chronicles|2 chronik'
};
const ALIAS = new Map();
for (const [title, s] of Object.entries(EN)) {
  const parts = s.includes('|') ? s.split('|') : s.split(' ');
  for (const a of parts) ALIAS.set(a, title);
  ALIAS.set(title.toLowerCase(), title);
}
// deutsche Nummern „1 Mose“ usw.
// ältere Kürzel (z. B. in Ginzbergs Noten): „Genes.“, „Jerem.“, „Ezech.“, „Jud.“ …
Object.entries({ 'genes': 'Genesis', 'numb': 'Numbers', 'jerem': 'Jeremiah', 'ezech': 'Ezekiel', 'jud': 'Judges', 'habak': 'Habakkuk', 'eccles': 'Ecclesiastes', 'lament': 'Lamentations', 'nehem': 'Nehemiah', 'is': 'Isaiah' }).forEach(([k, v]) => ALIAS.set(k, v));
Object.entries({ '1 mose': 'Genesis', '2 mose': 'Exodus', '3 mose': 'Leviticus', '4 mose': 'Numbers', '5 mose': 'Deuteronomy', 'gen': 'Genesis',
  '1 mos': 'Genesis', '2 mos': 'Exodus', '3 mos': 'Leviticus', '4 mos': 'Numbers', '5 mos': 'Deuteronomy', 'b mos': '' }).forEach(([k, v]) => { if (v) ALIAS.set(k, v); });
// Schreibweisen des 19. Jahrhunderts (Pinner, Sammter, Rawicz, Kautzsch …)
Object.entries({ 'jesaia': 'Isaiah', 'jesaias': 'Isaiah', 'jesai': 'Isaiah', 'jeremias': 'Jeremiah', 'ezechiel': 'Ezekiel', 'zacharia': 'Zechariah', 'zachar': 'Zechariah', 'zach': 'Zechariah',
  'secharja': 'Zechariah', 'zephania': 'Zephaniah', 'zeph': 'Zephaniah', 'klagel': 'Lamentations', 'klagl': 'Lamentations', 'klagelied': 'Lamentations', 'klag': 'Lamentations', 'threni': 'Lamentations',
  'hohel': 'Song of Songs', 'hoheslied': 'Song of Songs', 'hl': 'Song of Songs', 'kohel': 'Ecclesiastes', 'pred': 'Ecclesiastes', 'richt': 'Judges', 'richter': 'Judges', 'jos': 'Joshua', 'josua': 'Joshua',
  'exod': 'Exodus', 'levit': 'Leviticus', 'numer': 'Numbers', 'deuter': 'Deuteronomy', 'iob': 'Job', 'esth': 'Esther', 'nehem': 'Nehemiah', 'chron': '', 'spr': 'Proverbs', 'sprüch': 'Proverbs',
  'obadja': 'Obadiah', 'habakuk': 'Habakkuk', 'jona': 'Jonah', 'maleachi': 'Malachi', 'mich': 'Micah', 'psalm': 'Psalms', 'psalmen': 'Psalms', 'psal': 'Psalms',
  'jirm': 'Jeremiah', 'jir': 'Jeremiah', 'jirmeja': 'Jeremiah', 'jesch': 'Isaiah', 'jeschaja': 'Isaiah', 'josch': 'Joshua', 'jech': 'Ezekiel', 'jechesk': 'Ezekiel', 'jecheskel': 'Ezekiel',
  'sech': 'Zechariah', 'hosch': 'Hosea', 'nech': 'Nehemiah', 'chab': 'Habakkuk', 'am': 'Amos', '1 schem': 'I Samuel', '2 schem': 'II Samuel', 'i kön': 'I Kings', 'ii kön': 'II Kings',
  'i chronik': 'I Chronicles', 'ii chronik': 'II Chronicles', 'i chr': 'I Chronicles', 'ii chr': 'II Chronicles', 'i könige': 'I Kings', 'ii könige': 'II Kings', 'i könig': 'I Kings', 'ii könig': 'II Kings', 'i samuel': 'I Samuel', 'ii samuel': 'II Samuel', 'i chronica': 'I Chronicles', 'ii chronica': 'II Chronicles',
  '1 m': 'Genesis', '2 m': 'Exodus', '3 m': 'Leviticus', '4 m': 'Numbers', '5 m': 'Deuteronomy',
  '1 sam': 'I Samuel', '2 sam': 'II Samuel', '1 kön': 'I Kings', '2 kön': 'II Kings', '1 könige': 'I Kings', '2 könige': 'II Kings', '1 chron': 'I Chronicles', '2 chron': 'II Chronicles', '1 chronik': 'I Chronicles', '2 chronik': 'II Chronicles' }).forEach(([k, v]) => { if (v && !ALIAS.has(k)) ALIAS.set(k, v); });
// weitere Schreibweisen: Hirsch/ADRN („1. B. M. 15, 1“), Philippson („2 Mr.“, „Schel.“, „Jehosch.“), Wünsche („1 Reg.“, „Thren.“), Graetz („Numeri“, „I. Makkab.“)
['1', '2', '3', '4', '5', 'i', 'ii', 'iii', 'iv', 'v'].forEach((n, k) => { const b = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'][k % 5]; for (const x of ['b. m', 'mr', 'mo']) if (!ALIAS.has(n + ' ' + x)) ALIAS.set(n + ' ' + x, b); });
Object.entries({ 'schel': 'Proverbs', 'sprch': 'Proverbs', 'sprchw': 'Proverbs', 'sprichw': 'Proverbs', 'proverb': 'Proverbs', 'jehosch': 'Joshua', 'jecheskl': 'Ezekiel', 'jecheśk': 'Ezekiel', 'hesek': 'Ezekiel', 'jesek': 'Ezekiel', 'esek': 'Ezekiel', 'hesk': 'Ezekiel',
  'secharj': 'Zechariah', 'sechari': 'Zechariah', 'sachar': 'Zechariah', 'chabak': 'Habakkuk', 'jerm': 'Jeremiah', 'jesaj': 'Isaiah', 'jeschaj': 'Isaiah', 'nechem': 'Nehemiah', 'nechemj': 'Nehemiah', 'zephan': 'Zephaniah',
  'michah': 'Micah', 'nachum': 'Nahum', 'hagg': 'Haggai', 'male': 'Malachi', 'malea': 'Malachi', 'malach': 'Malachi', 'obad': 'Obadiah', 'danij': 'Daniel', 'cantic': 'Song of Songs', 'hohesl': 'Song of Songs', 'hoheslb': 'Song of Songs',
  'levitic': 'Leviticus', 'deuteron': 'Deuteronomy', 'deuteronom': 'Deuteronomy', 'deuteronomium': 'Deuteronomy', 'deutron': 'Deuteronomy', 'numeri': 'Numbers', 'thren': 'Lamentations',
  '1 reg': 'I Kings', '2 reg': 'II Kings', 'i reg': 'I Kings', 'ii reg': 'II Kings', '1 sch': 'I Samuel', '2 sch': 'II Samuel',
  // Apokryphen und Pseudepigraphen (eigene Texte in Safran)
  'jub': 'Book of Jubilees', 'jubil': 'Book of Jubilees', 'jubilees': 'Book of Jubilees', 'jubiläen': 'Book of Jubilees', 'sib or': 'Die Sibyllinischen Orakel', 'sib. or': 'Die Sibyllinischen Orakel', 'sib.or': 'Die Sibyllinischen Orakel', 'or sib': 'Die Sibyllinischen Orakel', 'sib': 'Die Sibyllinischen Orakel',
  '1 en': 'Das Buch Henoch', '1 enoch': 'Das Buch Henoch', 'i en': 'Das Buch Henoch', 'i enoch': 'Das Buch Henoch', 'äth hen': 'Das Buch Henoch',
  'weish': 'The Wisdom of Solomon', 'tob': 'Book of Tobit', 'sir': 'Ben Sira', 'bar': 'Das Buch Baruch', 'hen': 'Das Buch Henoch', 'henoch': 'Das Buch Henoch', 'judith': 'Book of Judith',
  '1 makkab': 'The Book of Maccabees I', 'i makkab': 'The Book of Maccabees I', '1 makk': 'The Book of Maccabees I', 'i makk': 'The Book of Maccabees I', '1 macc': 'The Book of Maccabees I',
  '2 makkab': 'The Book of Maccabees II', 'ii makkab': 'The Book of Maccabees II', '2 makk': 'The Book of Maccabees II', 'ii makk': 'The Book of Maccabees II', '2 macc': 'The Book of Maccabees II' }).forEach(([k, v]) => { if (!ALIAS.has(k)) ALIAS.set(k, v); });
['2 hen', 'ii hen', '2 henoch', 'ii henoch', '3 hen', '3 henoch', 'slav hen'].forEach(k => ALIAS.set(k, '')); // anderes Werk: nicht verlinken
// Bücher und Namen der Septuaginta (bzw. Vulgata): eigene Texte in Safran oder Bibelbücher in griechischer/lateinischer Zählung (TRAD_OF)
const TRAD_OF = new Map();
{ const add = (keys, title, trad) => keys.split('|').forEach(k => { ALIAS.set(k, title); if (trad) TRAD_OF.set(k.replace(/\s/g, ''), trad); });
  add('3 macc|iii macc|3 makk|iii makk|3 makkab|iii makkab|3 mac|3 ma', 'Das dritte Buch der Makkabäer');
  add('4 macc|iv macc|4 makk|iv makk|4 makkab|iv makkab|4 mac|4 ma', 'Das vierte Buch der Makkabäer');
  add('pss sol|ps sol|pss. sol|ps. sol|pssal|pssol|ps sal|ps. sal|psal sal|psalm sal|psalmen sal', 'Die Psalmen Salomos');
  add('1 esdr|i esdr|1 esd|i esd|3 esr|iii esr|3 esra|iii esra|3 esdr|iii esdr|esdr a', 'Esdras I (Septuaginta)');
  add('odes|oden', 'Oden (Septuaginta)'); // nicht „Od.“: Odyssee
  add('sus|susanna', 'Susanna (Septuaginta)'); add('bel', 'Bel und der Drache (Septuaginta)');
  add('ep jer|epjer|ep. jer|epist jer|brief jer|br jer|let jer', 'Der Brief Jeremias');
  add('pr man|prman|or man|orman|gebet man|prayer man', 'Prayer of Manasseh');
  add('1 kgdms|i kgdms|1 kgdm|1 kingdoms|i kingdoms|1 regn|i regn|1 bas|i bas', 'I Samuel', 'grk'); add('2 kgdms|ii kgdms|2 kgdm|2 kingdoms|ii kingdoms|2 regn|ii regn|2 bas|ii bas', 'II Samuel', 'grk');
  add('3 kgdms|iii kgdms|3 kgdm|3 kingdoms|iii kingdoms|3 regn|iii regn|3 bas|iii bas', 'I Kings', 'grk'); add('4 kgdms|iv kgdms|4 kgdm|4 kingdoms|iv kingdoms|4 regn|iv regn|4 bas|iv bas', 'II Kings', 'grk');
  add('3 reg|iii reg|3 rg', 'I Kings', 'lat'); add('4 reg|iv reg|4 rg', 'II Kings', 'lat');
  add('1 par|i par|1 paral|i paral|1 paralip|i paralip|1 paralipomenon', 'I Chronicles', 'grk'); add('2 par|ii par|2 paral|ii paral|2 paralip|ii paralip|2 paralipomenon', 'II Chronicles', 'grk');
  add('2 esdr|ii esdr|esdr b', 'Ezra', 'esdrB');
  add('add esth|addesth|add est|zus est|zus esth|st est|stück est|gr esth|gk esth', 'Zusätze zu Esther', 'addEsth'); }
// Zusätze zu Esther (Kautzsch, Stück A–F = Kapitel 1–6) aus der Vulgata-/NRSV-Zählung 10,4–16,24
function addEsth(c, v) {
  if (c === 10 && v >= 4 && v <= 13) return [6, v - 3]; if (c === 11 && v === 1) return [6, 11];
  if (c === 11 && v >= 2) return [1, v - 1]; if (c === 12) return [1, 11 + v];
  if (c === 13 && v <= 7) return [2, v]; if (c === 13) return [3, v - 7]; if (c === 14) return [3, 11 + v];
  if (c === 15 && v <= 16) return [4, v]; if (c === 16) return [5, v]; return null;
}
// „Add Esth A 3“, „Zus. Est. C, 12“ (Stück und Vers)
const ESTL_RE = /(?<![\p{L}\d])(?:Add\.?\s?Esth?|AddEsth|Zus\.?\s?Esth?|Gr\.?\s?Esth|Esth)\.?\s*([A-F])\s*[,:.]?\s*(\d{1,2})(?![\d\p{L}])/gu; // 2 Esdras = Esra (1–10) und Nehemia (11–23)
// einkapitelige Bücher werden oft nur mit Vers zitiert: „Sus 22“, „Bel 3“, „EpJer 5“, „Pr Man 4“
const ONE_RE = /(?<![\p{L}\d])(Sus|Susanna|Bel|Ep\.?\s?Jer|EpJer|Pr\.?\s?Man|PrMan|Or\.?\s?Man|OrMan)\.?\s*(\d{1,2})(?![\d\p{L}]|\s*[,:.]\s*\d)/gu;
// hebräische Namen
const HE = {
  'בראשית': 'Genesis', 'שמות': 'Exodus', 'ויקרא': 'Leviticus', 'במדבר': 'Numbers', 'דברים': 'Deuteronomy', 'יהושע': 'Joshua', 'שופטים': 'Judges',
  'ישעיהו': 'Isaiah', 'ישעיה': 'Isaiah', 'ירמיהו': 'Jeremiah', 'ירמיה': 'Jeremiah', 'יחזקאל': 'Ezekiel', 'הושע': 'Hosea', 'יואל': 'Joel', 'עמוס': 'Amos',
  'עובדיה': 'Obadiah', 'יונה': 'Jonah', 'מיכה': 'Micah', 'נחום': 'Nahum', 'חבקוק': 'Habakkuk', 'צפניה': 'Zephaniah', 'חגי': 'Haggai', 'זכריה': 'Zechariah', 'מלאכי': 'Malachi',
  'תהלים': 'Psalms', 'משלי': 'Proverbs', 'איוב': 'Job', 'שיר השירים': 'Song of Songs', 'רות': 'Ruth', 'איכה': 'Lamentations', 'קהלת': 'Ecclesiastes', 'אסתר': 'Esther',
  'דניאל': 'Daniel', 'עזרא': 'Ezra', 'נחמיה': 'Nehemiah'
};
const HE2 = { 'שמואל': ['I Samuel', 'II Samuel'], 'מלכים': ['I Kings', 'II Kings'], 'דברי הימים': ['I Chronicles', 'II Chronicles'] };
const GEM = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
function gem(s) { // „לא“ -> 31, „כ״ד“ -> 24, „קמ“ -> 140
  const t = s.replace(/[׳״'"’”]/g, '');
  if (!/^[א-ת]{1,4}$/.test(t)) return 0;
  let n = 0; for (const c of t) n += GEM[c] || 0;
  return n;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// Alle lateinischen Namen/Kürzel, längste zuerst (damit „1 Kings“ vor „Kings“ gewinnt)
const LAT = [...ALIAS.keys()].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/^([1-5]|i{1,3}|iv|v) /, '$1\\.?\\s?').replace(/ /g, '\\s?'));
const CHVS = '(\\d{1,3})\\s*(?::|,\\s?)\\s*(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?';
const LAT_RE = new RegExp('(?<![\\p{L}\\d])(' + LAT.join('|') + ')\\.?,?\\s*' + CHVS + '(?![\\d])', 'giu');
// römische Kapitelzahl: „Jerem. XXIII, 24“, „Ps. CXLV, 15“, „I Sam. XIV, 24-25“
const ROM_RE = new RegExp('(?<![\\p{L}\\d])(' + LAT.join('|') + ')\\.?\\s*([IVXLC]{1,8}),\\s?(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?(?![\\d\\p{L}])', 'giu');
function roman(r) { const v = { I: 1, V: 5, X: 10, L: 50, C: 100 }; let n = 0; for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]] || 0; n += a < b ? -a : a; } return n; }
const IBID_RE = new RegExp('(?<![\\p{L}\\d])(ibid|ib|ebd|ebenda|idem)\\.?\\s*' + CHVS + '(?![\\d])', 'giu');
const HEBK = Object.keys(HE).concat(Object.keys(HE2)).sort((a, b) => b.length - a.length).join('|');
const HE_RE = new RegExp('(?<=[(\\[])(' + HEBK + ')(?:\\s+([אב])(?![\\u05D0-\\u05EA]))?\\s+([א-ת][א-ת׳״\'"]{0,4})[,:]?\\s*([א-ת][א-ת׳״\'"]{0,4})(?![א-ת])', 'g');
function norm(name) { return name.toLowerCase().replace(/\.$/, '').replace(/^([1-5]|i{1,3}|iv|v)\.\s*/, '$1 ').replace(/\s+/g, ' ').trim(); }
function titleOf(name) {
  let n = norm(name); if (ALIAS.has(n)) return ALIAS.get(n);
  n = n.replace(/\s/g, ''); for (const [k, v] of ALIAS) if (k.replace(/\s/g, '') === n) return v;
  return '';
}
// Rabbinische Stellen in der Schreibweise von S. Krauss (Talmudische Archäologie): bSabb 109ᵇ, jBerakh 1,2, MKel 2,3, TSabb 2,4, Gen R 14,6
const romanNum = r => { const V = { I: 1, V: 5, X: 10 }; let n = 0; for (let i = 0; i < r.length; i++) { const v = V[r[i]], w = V[r[i + 1]] || 0; n += v < w ? -v : v; } return n; };
const nk = s => String(s).normalize('NFD').replace(/[̀-ͯʾʿ'’`]/g, '').toLowerCase();
const TRK = {}; // normalisiertes Kürzel -> [Sefaria-Titel, Bavli?, Jeruschalmi?]
const tr = (t, keys, b, j) => keys.split(' ').forEach(k => { TRK[k] = [t, b, j]; });
tr('Berakhot', 'berakh berakhoth berakhot', 1, 1); tr('Peah', 'pea peah', 0, 1); tr('Demai', 'demai', 0, 1); tr('Kilayim', 'kil kilaim', 0, 1);
tr('Sheviit', 'sebiith schebiith seb sebiith sebith', 0, 1); tr('Terumot', 'terum terumoth ter', 0, 1); tr('Maasrot', 'maas maaser maaseroth', 0, 1);
tr('Maaser Sheni', 'ms', 0, 1); tr('Challah', 'challa challah', 0, 1); tr('Orlah', 'orla', 0, 1); tr('Bikkurim', 'bikk bikkurim', 0, 1);
tr('Shabbat', 'sabb sab saab sabbat sabbath', 1, 1); tr('Eruvin', 'erub erubin', 1, 1); tr('Pesachim', 'pesach pes pesakh pesachim', 1, 1);
tr('Shekalim', 'sekal sekalim', 0, 1); tr('Yoma', 'joma yoma', 1, 1); tr('Sukkah', 'sukka sukkah', 1, 1); tr('Beitzah', 'beza beitzah', 1, 1);
tr('Rosh Hashanah', 'rh', 1, 1); tr('Taanit', 'taan taanith thaanith', 1, 1); tr('Megillah', 'meg megilla megillah', 1, 1);
tr('Moed Katan', 'mk', 1, 1); tr('Chagigah', 'chag chagiga chagigah', 1, 1); tr('Yevamot', 'jebam jeban jebamoth', 1, 1);
tr('Ketubot', 'keth kethub kethuboth', 1, 1); tr('Nedarim', 'nedar nedarim ned', 1, 1); tr('Nazir', 'nazir', 1, 1); tr('Sotah', 'sota sotah', 1, 1);
tr('Gittin', 'gitt gittin', 1, 1); tr('Kiddushin', 'kidd kiddushin kidduschin', 1, 1); tr('Bava Kamma', 'bk', 1, 1); tr('Bava Metzia', 'bm', 1, 1);
tr('Bava Batra', 'bb babb', 1, 1); tr('Sanhedrin', 'sanh synh synhedrin', 1, 1); tr('Makkot', 'makk makkoth', 1, 1); tr('Shevuot', 'sebuoth', 1, 1);
tr('Avodah Zarah', 'az', 1, 1); tr('Horayot', 'horaj horajoth', 1, 1); tr('Zevachim', 'zebach zeb zebakh zabach', 1, 0); tr('Menachot', 'menach', 1, 0);
tr('Chullin', 'chull chullin', 1, 0); tr('Bekhorot', 'bekhor', 1, 0); tr('Arakhin', 'arach', 1, 0); tr('Temurah', 'temura', 1, 0); tr('Keritot', 'kerith', 1, 0);
tr('Meilah', 'meila', 1, 0); tr('Tamid', 'tamid', 1, 0); tr('Niddah', 'nidda niddah', 1, 1); tr('Middot', 'midd', 0, 0);
tr('Kelim', 'kel kelim', 0, 0); tr('Oholot', 'ohal ohaloth ahil ahiloth', 0, 0); tr('Negaim', 'neg negaim', 0, 0); tr('Parah', 'para', 0, 0); tr('Tahorot', 'tohar toh toharoth', 0, 0);
tr('Eduyot', 'eduj eduyot', 0, 0); tr('Oktzin', 'ukz uk ukzin', 0, 0); tr('Avot', 'aboth abot', 0, 0); tr('Kinnim', 'kinnim', 0, 0); tr('Mikvaot', 'mikw mkw', 0, 0); tr('Makhshirin', 'makhs', 0, 0); tr('Zavim', 'zab zabim', 0, 0); tr('Tevul Yom', 'tj', 0, 0); tr('Yadayim', 'jad', 0, 0);
tr('Chagigah', 'hagigah hagiga haggigah', 1, 1); tr('Sanhedrin', 'sanhedr sanhedrin snh', 1, 1); tr('Sheviit', 'svi sebi', 0, 1); tr('Sotah', 'sot', 1, 1); tr('Berakhot', 'ber berach berachoth berachot', 1, 1); tr('Ketubot', 'ketub', 1, 1); tr('Nedarim', 'nedarim', 1, 1); // weitere Schreibungen (Ginzberg, Graetz, Levy, Löw)
const RABBA = { 'gen': 'Bereshit', 'ex': 'Shemot', 'lev': 'Vayikra', 'num': 'Bamidbar', 'dt': 'Devarim', 'deut': 'Devarim', 'koh': 'Kohelet', 'thr': 'Eikhah', 'cant': 'Shir HaShirim', 'esth': 'Esther' };
const RN = '([ʾʿ]?[A-ZŠḤṢḲ][A-Za-zʾʿ’šṣḳḥŠḤṢḲ]{1,11})';
const FOLIO = '[abᵃᵇª]';
const BAV_RE = new RegExp('(?<![\\p{L}\\d])b' + RN + '\\.?\\s*(\\d{1,3})\\s*(' + FOLIO + ')(?![\\p{L}])', 'gu');
const YER_RE = new RegExp('(?<![\\p{L}\\d])j' + RN + '\\.?\\s*(\\d{1,2})\\s*,\\s*(\\d{1,3})\\s*([ᵃᵇᶜᵈª])?(?:\\s*,\\s*(\\d{1,3})\\s*([ᵃᵇᶜᵈ]))?', 'gu');
const MIS_RE = new RegExp('(?<![\\p{L}\\d])([MT])' + RN + '\\.?\\s*(?:(bḳ|bk|bm|bb)\\.?\\s*)?(\\d{1,2})\\s*,\\s*(\\d{1,2})(?![\\d])', 'gu');
// Tosefta mit Wort oder Kürzel vor dem Traktat und römischem oder arabischem Kapitel: „Tosefta Hagigah II, 5“, „Tosef. Sot. VI, 4“, „Tos. Nedar. 7, 1“, „T Bm XI, 10“
const TOSL_RE = new RegExp('(?<![\\p{L}\\d])(?:Tosefta|Tosef\\.|Tos\\.|T)\\s?' + RN + '\\.?\\s*(?:(bḳ|bk|bm|bb)\\.?\\s*)?([IVX]{1,5}|\\d{1,2})\\s*,\\s*(\\d{1,2})(?![\\d])', 'gu');
const RAB_RE = new RegExp('(?<![\\p{L}\\d])(Gen|Ex|Lev|Num|Dt|Deut|Ḳoh|Koh|Thr|Cant|Esth)\\.? R\\.?\\s*(\\d{1,3})\\s*,\\s*(\\d{1,3})(?![\\d])', 'gu');
// Bavli-Blattangaben in deutscher/älterer Schreibweise („Sanh. 98a“, „Bab. mez. 96 a“, „Baba bathra 133 b“, „Rosch Hasch. 17a“) und Folgeblätter („bKidd 13ᵃ. 22ᵇ. 25ᵇ. 28ᵃᵇ“)
const TRF = {};
const tf = (t, keys) => keys.split('|').forEach(k => { TRF[k.replace(/[\s.]/g, '')] = t; });
// Schreibweise der Kommentare „Urim“ und „Tummim“
tf('Berakhot', 'berachot'); tf('Eruvin', 'eruvin|eruwin'); tf('Pesachim', 'pessachim'); tf('Yevamot', 'jevamot|jewamot'); tf('Ketubot', 'ketubbot|ketubot'); tf('Bava Kamma', 'bava kamma|bawa kamma'); tf('Bava Metzia', 'bava mezia|bawa mezia'); tf('Bava Batra', 'bava batra|bawa batra');
tf('Avodah Zarah', 'avoda sara|awoda sara'); tf('Zevachim', 'sevachim|sewachim'); tf('Shevuot', 'schevuot|schewuot'); tf('Bekhorot', 'bechorot'); tf('Keritot', 'keritot'); tf('Horayot', 'horajot'); tf('Temurah', 'temura'); tf('Meilah', 'meila'); tf('Niddah', 'nidda'); tf('Beitzah', 'beiza|bejza');
tf('Berakhot', 'berachoth|berakhot|brakhot|berakoth|ber|berach|berakh|brachoth'); tf('Shabbat', 'sabb|sabbath|sabbat|schabbat|schab|shabbat|sab');
tf('Eruvin', 'erub|erubh|erubin|erubhin|eruw'); tf('Pesachim', 'pes|pesach|pesachim|pesakh'); tf('Yoma', 'joma|yoma|jom'); tf('Sukkah', 'sukka|sukkah|suk|succa');
tf('Beitzah', 'beza|bez|beitzah|jom tob'); tf('Rosh Hashanah', 'rosch hasch|rosch haschana|rh|r h|rosh hashanah'); tf('Taanit', 'taan|thaan|taanit|thaanith|taanith');
tf('Megillah', 'meg|megilla|megillah'); tf('Moed Katan', 'moed kat|moed katan|mo ed katan|m k|mk'); tf('Chagigah', 'chag|chagiga|chagigah');
tf('Yevamot', 'jeb|jebam|jebamoth|jebamot'); tf('Ketubot', 'keth|kethub|kethuboth|ketub'); tf('Nedarim', 'ned|nedar|nedarim'); tf('Nazir', 'naz|nasir|nazir');
tf('Sotah', 'sota|sotah|sot'); tf('Gittin', 'git|gitt|gittin'); tf('Kiddushin', 'kid|kidd|kiddusch|kiddushin|kidduschin');
tf('Bava Kamma', 'b kam|b kama|bab kam|baba kama|baba kamma|b k|b kamma'); tf('Bava Metzia', 'b mez|b mezia|bab mez|baba mezia|baba metzia|b m|b metzia');
tf('Bava Batra', 'b bath|b bathra|bab bath|baba bathra|baba batra|b b'); tf('Sanhedrin', 'sanh|sanhedr|sanhedrin|sanhedrim|synh|synhedrin');
tf('Makkot', 'mak|makk|makkoth|makkot'); tf('Shevuot', 'schebu|schebuoth|sebuoth|schebuot|shevuot'); tf('Avodah Zarah', 'ab sar|aboda sara|abodah sara|abod sar|az|ab zar|aboda zara|abodah zarah|ab sara');
tf('Horayot', 'hor|horajoth|horayot'); tf('Zevachim', 'seb|sebach|sebachim|zebach|zebachim|zeb|sebah'); tf('Menachot', 'men|menach|menachoth|menachot');
tf('Chullin', 'chul|chull|chulin|chullin|hul'); tf('Bekhorot', 'bech|bechor|bechoroth|bekhorot'); tf('Arakhin', 'erech|erach|arach|arachin|erachin');
tf('Temurah', 'tem|temura|temurah'); tf('Keritot', 'ker|kerith|kerithoth|keritot'); tf('Meilah', 'meil|meila|meilah'); tf('Tamid', 'tamid'); tf('Niddah', 'nid|nidda|niddah');
// Raschi (Bamberger), Kizzur u. a.: „Bab. batr. 15a“, „Peß. 96a“, „Naß. 34b“, „Krit. 5b“, „Abod. zar. 55a“
tf('Bava Batra', 'bab batr|bab b|b batr'); tf('Bava Kamma', 'bab k|bab kam'); tf('Bava Metzia', 'bab m|bab mez'); tf('Pesachim', 'peß|pess|pesſ'); tf('Nazir', 'naß|nass');
tf('Keritot', 'krit|kerit'); tf('Sukkah', 'succ|sukk'); tf('Ketubot', 'ket'); tf('Avodah Zarah', 'abod zar|abod z|ab z|aboda zar');
const FOL_RE = /(?<![\p{L}\d])(\d{1,3})\s?([abᵃᵇª]{1,2})(?![\p{L}\d])/gu;
const CONT_RE = /^\s*[.;,]?\s*(\d{1,3})\s?([abᵃᵇª]{1,2})(?![\p{L}\d])/u; // Folgeblätter einer Aufzählung
const sideOf = f => (/^[aᵃª]/.test(f) ? 'a' : 'b');
function chain(text, end, tract, matches) { // „bKidd 13ᵃ. 22ᵇ. 25ᵇ“: die weiteren Blätter gehören zum selben Traktat
  let m;
  while ((m = CONT_RE.exec(text.slice(end)))) {
    const d = +m[1]; if (!d || d > 176) break;
    const s0 = end + m[0].search(/\d/), e = end + m[0].length;
    matches.push({ s: s0, e, ref: `${tract} ${d}${sideOf(m[2])}`, book: tract, nolast: true });
    end = e;
  }
}
function folios(text, matches) {
  let m; FOL_RE.lastIndex = 0;
  while ((m = FOL_RE.exec(text))) {
    const d = +m[1]; if (!d || d > 176) continue;
    const from = Math.max(0, m.index - 40);
    let pre = text.slice(from, m.index), off = from;
    if (from > 0) { const cut = pre.search(/\s/); if (cut < 0) continue; pre = pre.slice(cut); off += cut; } // angeschnittenes erstes Wort weg
    if (!/^[\s.,;]*$/.test(pre.replace(/[\p{L}'’ʾʿ.\s]+$/u, ''))) pre = pre.replace(/^[\s\S]*?([\p{L}'’ʾʿ.\s]+)$/u, (x, y) => { off += x.length - y.length; return y; }); // nur das zusammenhängende Wortstück vor der Zahl
    const toks = [...pre.matchAll(/[\p{L}'’ʾʿ]+\.?/gu)].map(x => ({ t: x[0], i: x.index }));
    if (!toks.length || !/^[\s]*$/.test(pre.slice(toks[toks.length - 1].i + toks[toks.length - 1].t.length))) continue; // Name muss unmittelbar vor der Zahl stehen
    let tract = '', st = 0;
    for (let k = Math.min(3, toks.length); k >= 1; k--) {
      const part = toks.slice(-k), key = nk(part.map(x => x.t).join('')).replace(/[\s.]/g, '');
      if (TRF[key]) { tract = TRF[key]; st = off + part[0].i; break; }
    }
    if (!tract) continue;
    const e = m.index + m[0].length;
    matches.push({ s: st, e, ref: `${tract} ${d}${sideOf(m[2])}`, book: tract, nolast: true });
    chain(text, e, tract, matches);
  }
}
// Josephus: „Ant. XI, 8, 6“, „Jos. Antt. 14, 9. 4“, „B. J. VI 3, 4“, „c. Ap. II, 24“ – in Whistons Zählung (Buch:Kapitel:Abschnitt)
const JNUM = '([IVXL]{1,5}|\\d{1,2})';
const JSEP = '\\s*[,.]?\\s*';
const JOS_ANT = new RegExp('(?<![\\p{L}\\d])(?:Jos(?:eph)?\\.?,?\\s*)?(?:Antt?|Antiqu?|Antiquit|Alterth|Altert|Jüd\\.?\\s*Altert|AJ|A\\.\\s?J)\\.?\\s*' + JNUM + JSEP + '(\\d{1,3})(?:' + JSEP + '(\\d{1,3}))?(?![\\d\\p{L}])', 'gu');
const JOS_BJ = new RegExp('(?<![\\p{L}\\d])(?:Jos(?:eph)?\\.?,?\\s*)?(?:B\\.\\s?J|BJ|Bell\\.?\\s?Jud|Bellum|[Jj]üd(?:\\.|ischer?)?\\s*Kr(?:ieg)?)\\.?\\s*' + JNUM + JSEP + '(\\d{1,3})(?:' + JSEP + '(\\d{1,3}))?(?![\\d\\p{L}])', 'gu');
const JOS_AP = new RegExp('(?<![\\p{L}\\d])(?:(?:Jos(?:eph)?\\.?,?\\s*)?(?:c|cont|contra)\\.?\\s*Ap(?:ion(?:em)?)?|Jos(?:eph)?\\.?\\s*Ap(?:ion)?)\\.?\\s*' + JNUM + JSEP + '(\\d{1,3})(?![\\d\\p{L}])', 'gu');
const jnum = x => (/^[IVXL]+$/.test(x) ? roman(x) : +x);
// Niese-Paragraphen („BJ 5.194“, „AJ 15,417“) -> Whiston (josephus-niese.js, aus dem Clementz-Text); nächstkleinerer Paragraph, wenn genau dieser fehlt
let JN = null;
try { JN = typeof module !== 'undefined' && module.exports ? require('./josephus-niese.js') : window.JosephusNiese; } catch { JN = null; }
const JNK = {};
function niese(title, b, n) {
  const m = JN && JN[title]; if (!m) return null;
  if (!JNK[title]) { JNK[title] = {}; for (const k of Object.keys(m)) { const [bb, nn] = k.split('.'); (JNK[title][bb] = JNK[title][bb] || []).push(+nn); } for (const k in JNK[title]) JNK[title][k].sort((x, y) => x - y); }
  const ks = JNK[title][b]; if (!ks) return null; let lo = -1; for (const k of ks) { if (k <= n) lo = k; else break; }
  return lo < 0 ? null : m[b + '.' + lo];
}
function josephus(text, matches) {
  let m;
  for (const [re, title, three] of [[JOS_ANT, 'The Antiquities of the Jews', true], [JOS_BJ, 'The War of the Jews', true], [JOS_AP, 'Against Apion', false]]) {
    re.lastIndex = 0;
    while ((m = re.exec(text))) {
      const b = jnum(m[1]), c = +m[2], p = three && m[3] ? +m[3] : 0;
      if (!b || !c || b > (title === 'Against Apion' ? 2 : 20)) continue;
      if (!p && c > (title === 'Against Apion' ? 41 : 25)) { // zwei Zahlen und großer Paragraph: Zählung nach Niese
        const w = niese(title, b, c); if (w) matches.push({ s: m.index, e: m.index + m[0].length, ref: `${title} ${w}`, book: title, nolast: true });
        continue;
      }
      matches.push({ s: m.index, e: m.index + m[0].length, ref: `${title} ${b}:${c}` + (p ? ':' + p : ''), book: title, nolast: true });
    }
  }
}
// Philo (Open Greek Corpus, Paragraphen nach Cohn/Wendland): „Flacc. 122“, „Legat. 132“, „Mos. 2:216“, „Spec. 3.67“, „spec. leg. 3, 67“, „Philo, Decal. 51“
const PHILO = [['Opif|De opificio mundi', 'Philo: De Opificio Mundi'], ['Leg\\.?\\s*All|Legum allegoriae|All', 'Philo: Legum Allegoriarum Libri I-Iii', 3], ['Cher|De cherubim', 'Philo: De Cherubim'],
  ['Sacr', 'Philo: De Sacrificiis Abelis Et Caini'], ['Det', 'Philo: Quod Deterius Potiori Insidiari Soleat'], ['Post', 'Philo: De Posteritate Caini'], ['Gig', 'Philo: De Gigantibus'],
  ['Deus|Immut', 'Philo: Quod Deus Sit Immutabilis'], ['Agr', 'Philo: De Agricultura'], ['Plant', 'Philo: De Plantatione'], ['Ebr', 'Philo: De Ebrietate'], ['Sobr', 'Philo: De Sobrietate'],
  ['Conf', 'Philo: De Confusione Linguarum'], ['Migr', 'Philo: De Migratione Abrahami'], ['Her|Rer\\.?\\s*Div\\.?\\s*Her|Quis rerum divinarum heres sit', 'Philo: Quis Rerum Divinarum Heres Sit'],
  ['Congr', 'Philo: De Congressu Eruditionis Gratia'], ['Fug', 'Philo: De Fuga Et Inventione'], ['Mut', 'Philo: De Mutatione Nominum'], ['Somn', 'Philo: De Somniis (Lib. I-Ii)', 2],
  ['Abr|De Abrahamo', 'Philo: De Abrahamo'], ['Ios|Jos|De Josepho', 'Philo: De Josepho'], ['Mos|Vit\\.?\\s*Mos|De vita Mosis', 'Philo: De Vita Mosis (Lib. I-Ii)', 2],
  ['Decal|De Decalogo', 'Philo: De Decalogo'], ['Spec\\.?(?:\\s*Leg)?|De specialibus legibus', 'Philo: De Specialibus Legibus (Lib. I-Iv)', 4], ['Virt|De Virtutibus', 'Philo: De Virtutibus'],
  ['Praem|Exsecr', 'Philo: De Praemiis Et Poenis + De Exsecrationibus'], ['Prob|Quod omnis probus', 'Philo: Quod Omnis Probus Liber Sit'], ['Contempl|Vit\\.?\\s*Cont|De vita contemplativa', 'Philo: De Vita Contemplativa'],
  ['Aet|De aeternitate mundi', 'Philo: De Aeternitate Mundi'], ['Flacc|In Flaccum', 'Philo: In Flaccum'], ['Legat|Leg\\.?\\s*(?:ad\\s*)?Gai|Legatio(?: ad Gaium)?', 'Philo: Legatio Ad Gaium']];
// Kurzformen, die auch anderes bedeuten (Mos, Jos, Her, Det, Post, Deus, All, Abr, Conf, Fug, Mut, Prob, Aet …), nur nach „Philo“ im selben Zitat
const PH_SAFE = /^(Opif|Cher|Sacr|Gig|Agr|Plant|Ebr|Sobr|Migr|Congr|Somn|Decal|Spec|Virt|Praem|Exsecr|Contempl|Flacc|Legat|Leg\\.?\\s*All|Leg\\.?\\s*(?:ad\\s*)?Gai|Vit\\.?\\s*Mos|Vit\\.?\\s*Cont|Rer|Immut|De |In |Legatio|Quis|Quod|Legum)/i;
const PH_RE = new RegExp('(?<![\\p{L}\\d])(Philo(?:n)?(?:,|\\s)\\s*)?(' + PHILO.map(x => x[0]).join('|') + ')\\.?,?\\s*(?:([IVX]{1,3}|[1-4])\\s*[.,:]\\s*)?(\\d{1,3})(?:\\s?[-–]\\s?\\d{1,3})?(?![\\d\\p{L}])', 'giu');
const PH_ALT = PHILO.map(([a, t, n]) => [new RegExp('^(?:' + a + ')$', 'i'), t, n || 0]);
function philo(text, matches) {
  let m; PH_RE.lastIndex = 0;
  while ((m = PH_RE.exec(text))) {
    const ab = m[2].replace(/\\.$/, ''); if (!m[1] && !PH_SAFE.test(ab + ' ') && !/\bPhil(?:o|on)\b/.test(text.slice(Math.max(0, m.index - 90), m.index))) continue;
    const w = PH_ALT.find(([re]) => re.test(ab) || re.test(ab + '.')); if (!w) continue;
    const books = w[2], bk = m[3] ? (/^[IVX]+$/i.test(m[3]) ? roman(m[3].toUpperCase()) : +m[3]) : 0, para = +m[4];
    if (books && (!bk || bk > books)) continue; if (!books && bk) continue;
    if (/\\d[.\\s]*$/.test(text.slice(Math.max(0, m.index - 3), m.index)) && !m[1]) continue; // „2. Mos. 21, 5“ = Exodus
    matches.push({ s: m.index, e: m.index + m[0].length, ref: w[1] + ' ' + (books ? bk + ':' : '') + para, book: w[1], nolast: true });
  }
  // Aristeasbrief: „Arist. 310“, „Ep. Arist. 49“, „Aristeas 310“
  const AR = /(?<![\p{L}\d])(?:Ep\.?\s*|Let\.?\s*)?Arist(?:eas|\.)?\s*(\d{1,3})(?![\d\p{L}:,.]\d)/gu; AR.lastIndex = 0;
  while ((m = AR.exec(text))) if (+m[1] <= 322) matches.push({ s: m.index, e: m.index + m[0].length, ref: 'Letter of Aristeas ' + m[1], book: 'Letter of Aristeas', nolast: true });
}
// Qumran (nichtbiblische Rollen): „1QS 6:1“, „1QS vi 1“, „CD 12,3“, „11QT 45:7“, „4Q251 1-2 4“ -> Abschnitt:Zeile im Safran-Buch (qumran-cols.js aus den ETCBC-Daten)
let QC = null;
try { QC = typeof module !== 'undefined' && module.exports ? require('./qumran-cols.js') : window.QumranCols; } catch { QC = null; }
const QSIG = { '11QT': '11Q19', '11QTa': '11Q19', '11QTb': '11Q20', '1QH': '1QHa', '1QapGen': '1Q20' };
const QUM_RE = /(?<![\p{L}\d])(CD|1QS|1QM|1QHa|1QH|1QpHab|1QapGen|1Q\d{1,2}|11QTa?|11QTb|11Q\d{1,2}|4Q\d{2,3}[a-z]?)\s*(?:(?:frg?s?\.?|f)\s*)?(\d{1,3}(?:[-–]\d{1,3})?|[ivxlIVXL]{1,6})(?:\s+([ivx]{1,4}))?[\s:.,]+(\d{1,2})(?![\d:])/gu;
function qumran(text, matches) {
  if (!QC) return; let m; QUM_RE.lastIndex = 0;
  while ((m = QUM_RE.exec(text))) {
    const e = QC[QSIG[m[1]] || m[1]]; if (!e) continue;
    const [book, fr] = e, c = /^[ivxl]+$/i.test(m[2]) ? String(roman(m[2].toUpperCase())) : m[2], sub = m[3] || '', f = 'f' + c.replace(/[-–]/g, '_');
    const sec = [c, f + sub, f, 'f' + c + sub, c + sub].map(k => fr[k]).find(Boolean); if (!sec) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${book} ${sec}`, book, nolast: true }); // Abschnitt; die Zeilenzählung im Buch folgt der Rolle nicht immer
  }
}
// Mechiltha (Winter/Wünsche): „Mech. Pischa 7“, „Mechilta Beschallach 3, 2“, „Mech. R. Jischm. Bachodesch 5“ – Traktat, Kapitel, Abschnitt
const MEK_TR = { pischa: 'Pischa', bo: 'Pischa', beschallach: 'Vayehi Beshalach', beshalach: 'Vayehi Beshalach', wajehi: 'Vayehi Beshalach', vajehi: 'Vayehi Beshalach', schira: 'Shirah', shirah: 'Shirah', wajissa: 'Vayassa', vajissa: 'Vayassa', wajassa: 'Vayassa', amalek: 'Amalek', bachodesch: 'Bachodesh', bachodesh: 'Bachodesh', jithro: 'Bachodesh', jitro: 'Bachodesh', nesikin: 'Nezikin', nezikin: 'Nezikin', kaspa: 'Kaspa', schabbata: 'Shabbata', shabbata: 'Shabbata' };
const MEK_RE = new RegExp('(?<![\\p{L}\\d])Me[ch]{1,2}(?:[ih]l[ht]?a?h?)?\\.?\\s*(?:d\\.?\\s*R\\.?\\s*Ji?[sš]ch?m\\.?\\s*|R\\.?\\s*Ji?[sš]ch?m(?:ael|\\.)?\\s*)?(' + Object.keys(MEK_TR).join('|') + ')\\.?\\s*(\\d{1,2})(?:' + JSEP + '(\\d{1,3}))?(?![\\d\\p{L}])', 'giu');
function mekhilta(text, matches) {
  let m;
  MEK_RE.lastIndex = 0;
  while ((m = MEK_RE.exec(text))) {
    const t = MEK_TR[m[1].toLowerCase()], c = +m[2], p = m[3] ? +m[3] : 0;
    if (!t || !c) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `Mekhilta DeRabbi Yishmael, Tractate ${t} ${c}` + (p ? ':' + p : ''), book: 'Mekhilta DeRabbi Yishmael', nolast: true });
  }
}
// Mischna ohne vorangestelltes „M“: „Aboth 1, 13“, „Ber. I, 4“, „Ohol. III, 5“, „Joma VII. 1“, „B. kam. 3, 2“ (Kapitel: Halacha). Nur gültige Stellen
// (Kapitel/Halacha-Zahl nach der Kaufmann-Mischna); nicht nach „jer.“, „Tos.“, „b.“, „r.“ usw. (dann ist es Jeruschalmi, Tosefta, Talmud oder Midrasch)
const MSHAPE = {"Arakhin":[4,6,5,4,6,5,5,7,8],"Avodah Zarah":[9,7,10,12,12],"Bava Batra":[6,14,8,9,11,8,4,8,10,8],"Bava Kamma":[4,6,11,9,7,6,7,7,12,10],"Bava Metzia":[8,11,12,12,11,8,11,9,13,6],"Beitzah":[10,10,8,7,7],"Bekhorot":[7,9,4,10,6,12,7,10,8],"Berakhot":[5,8,6,7,5,8,5,8,5],"Bikkurim":[11,11,12,5],"Chagigah":[8,7,8],"Challah":[9,8,10,11],"Chullin":[7,10,7,7,5,7,6,6,8,4,2,5],"Demai":[4,5,6,7,11,12,8],"Eduyot":[14,10,12,12,7,3,9,7],"Eruvin":[10,6,9,11,9,10,11,11,4,15],"Gittin":[6,7,8,9,9,7,9,10,10],"Horayot":[5,7,8],"Kelim":[9,8,8,4,11,4,6,11,8,8,9,8,8,8,6,8,17,9,10,7,3,10,5,17,9,9,12,10,8,4],"Keritot":[7,6,10,3,8,9],"Ketubot":[10,10,9,12,9,7,10,8,9,6,6,4,11],"Kiddushin":[10,10,13,14],"Kilayim":[9,11,7,9,8,9,8,6,10],"Kinnim":[4,5,6],"Maaser Sheni":[7,10,13,12,15],"Maasrot":[8,8,10,6,8],"Makhshirin":[6,11,8,10,11,8],"Makkot":[10,8,16],"Megillah":[11,6,6,10],"Meilah":[4,9,8,6,5,6],"Menachot":[4,5,7,5,9,7,6,7,9,9,9,5,11],"Middot":[9,6,8,7,4],"Mikvaot":[8,10,4,5,6,11,7,5,7,8],"Moed Katan":[10,5,9],"Nazir":[7,10,7,7,7,11,4,2,5],"Nedarim":[4,5,11,8,6,10,9,7,10,8,12],"Negaim":[6,5,8,11,5,8,5,10,3,10,12,7,12,13],"Niddah":[7,7,7,7,9,14,5,4,11,8],"Oholot":[8,7,7,3,7,7,6,6,16,7,9,8,6,7,10,5,5,10],"Oktzin":[6,10,12],"Orlah":[9,17,9],"Parah":[4,5,11,4,9,5,12,11,9,6,9,11],"Peah":[6,8,8,11,8,11,8,9],"Pesachim":[7,8,8,9,10,6,13,8,11,9],"Rosh Hashanah":[9,9,8,9],"Sanhedrin":[6,5,8,5,5,6,11,7,6,6,6],"Shabbat":[11,7,6,2,4,10,4,7,7,6,6,6,7,4,3,8,8,3,6,5,3,6,5,5],"Shekalim":[7,5,4,9,6,6,7,8],"Sheviit":[8,10,10,10,9,6,7,11,9,9],"Shevuot":[7,5,11,13,5,7,8,6],"Sotah":[9,6,8,5,5,4,8,7,15],"Sukkah":[11,9,15,10,8],"Tahorot":[9,8,8,13,9,10,9,9,9,8],"Tamid":[4,5,9,3,6,3,4],"Temurah":[6,3,5,4,6,5,6],"Terumot":[10,6,9,13,9,6,7,12,7,12,10],"Tevul Yom":[5,8,6,7],"Yadayim":[5,4,5,8],"Yevamot":[4,10,10,13,6,6,6,6,6,9,7,6,13,9,10,7],"Yoma":[8,7,11,6,7,8,5,9],"Zavim":[6,4,3,7,12],"Zevachim":[4,5,6,6,8,7,6,12,7,8,8,6,8,10],"Avot":[18,16,16,22,23,11],"Taanit":[7,10,9,8]};
const MKEY = {};
Object.entries({ 'Maaser Sheni': 'maaser scheni', 'Berakhot': 'berachot|ber|berach|berachoth|berachot|berakhot|brachoth|berakh', 'Peah': 'pea|peah', 'Demai': 'demai|dem', 'Kilayim': 'kil|kilaj|kilajim|kilaim|kilaïm', 'Sheviit': 'schewiit|schebi|schebiith|schebiit|sebiith|schebiʿith|sebiʿith', 'Terumot': 'terumot|ter|terum|terumoth', 'Maasrot': 'maasrot|maas|maasr|maaseroth', 'Challah': 'chal|challa|challah', 'Orlah': 'orl|orla', 'Bikkurim': 'bikk|bikkurim|bik', 'Shabbat': 'sabb|sab|schabb|schab|sabbath|schabbat', 'Eruvin': 'eruvin|eruwin|erub|erubin|erubh', 'Pesachim': 'pessachim|pes|pesach|pesachim', 'Shekalim': 'schek|schekal|sekal|schekalim', 'Yoma': 'joma|jom', 'Sukkah': 'succa|sukka|suk|sukkah', 'Beitzah': 'bez|beza', 'Rosh Hashanah': 'rosch haschana|rosch hasch|roschhasch', 'Taanit': 'taan|taanit|taanith|thaan', 'Megillah': 'meg|megilla|megill', 'Moed Katan': 'moed katan|moed kat', 'Chagigah': 'chag|chagiga|chagig', 'Yevamot': 'jevamot|jewamot|jeb|jebam|jebamoth', 'Ketubot': 'ketubbot|ketubot|keth|ket|kethub|ketub|kethuboth', 'Nedarim': 'ned|nedar|nedarim', 'Nazir': 'nasir|naz|nazir', 'Sotah': 'sota|sotah', 'Gittin': 'git|gitt|gittin', 'Kiddushin': 'kid|kidd|kidduschin|kiddusch|kiduschin', 'Bava Kamma': 'bava kamma|bawa kamma|baba kamma|baba kama|b kamma|bab kam|b kam|b k', 'Bava Metzia': 'bava mezia|bawa mezia|baba mezia|bab mez|b mez|b m', 'Bava Batra': 'bava batra|bawa batra|baba bathra|bab bath|b bath|b b', 'Sanhedrin': 'sanh|sanhedr|sanhedrin|sanhed|synh|synhedrin', 'Makkot': 'makkot|makk|makkoth', 'Shevuot': 'schewuot|schevuot|schebu|schebuoth', 'Eduyot': 'edujot|edij|eduj|edujoth', 'Avot': 'avot|aboth|abot|awot', 'Avodah Zarah': 'avoda sara|awoda sara|aboda sara|abod sar|abod zar|ab zar|ab sar', 'Horayot': 'horaj|horajoth', 'Zevachim': 'sevachim|sewachim|sebach|zebach|sebachim', 'Menachot': 'menachot|menach|menachoth', 'Chullin': 'chul|chull|chullin', 'Bekhorot': 'bechorot|bech|bechor|bechoroth', 'Arakhin': 'arach|arachin|erachin', 'Temurah': 'tem|temura', 'Keritot': 'keritot|ker|kerith|kerithoth', 'Meilah': 'meil|meila', 'Tamid': 'tamid', 'Middot': 'middot|midd|middoth|midoth', 'Kinnim': 'kinnim', 'Kelim': 'kel|kelim', 'Oholot': 'oholot|ohalot|ohol|ohal|oholoth|ahil|ahiloth', 'Negaim': 'neg|negaim', 'Parah': 'para|parah', 'Tahorot': 'toharot|toh|tohar|toharoth', 'Mikvaot': 'mikw|mikwaoth|mikwaot', 'Niddah': 'nid|nidda|niddah', 'Makhshirin': 'machsch|machschirin|makhs|makhsch', 'Zavim': 'zab|zabim', 'Yadayim': 'jad|jadaim|jadajim', 'Oktzin': 'ukz|ukzin' }).forEach(([t, ks]) => ks.split('|').forEach(k => { MKEY[k.replace(/[\s.]/g, '')] = t; }));
const misTitle = t => (t === 'Avot' ? 'Pirkei Avot' : t === 'Taanit' ? "Mishnah Ta'anit" : 'Mishnah ' + t);
const MNUM_RE = /(?<![\p{L}\d.,])([IVX]{1,5}|\d{1,2})(\s?,\s?|\.\s)(\d{1,2})(?![\d\p{L}₀-₉]|\s?[a-d]\b|\s?[ᵃᵇᶜᵈ])/gu;
const MPRE = /(?:^|[^\p{L}])(?:jer|jerus|jerusch|jeruschalmi|j|pal|tos|tosef|tosefta|tosifta|t|b|bab|babli|talm|gem|gemara|r|rab|rabba|midr|mech|sifre|sifra|pesikta|tanch|jalk|maim|hil|y|yer)\.?\s*$/iu;
let CTX = ''; // Text unmittelbar vor dem aktuellen Textstück (über Tags hinweg, z. B. „<abbr>Jerus.</abbr> Sota I, 17“)
const YPRE = /(?:^|[^\p{L}])(?:jer|jerus|jerusch|jeruschalmi|j|y|yer|pal|jerusalmi)\.?\s*$/iu;
function mishnaPlain(text, matches, opt) {
  let m; MNUM_RE.lastIndex = 0;
  while ((m = MNUM_RE.exec(text))) {
    const rom = /^[IVX]+$/.test(m[1]);
    const ch = rom ? romanNum(m[1]) : +m[1], h = +m[3];
    const dotFolio = m[2] === '. ' && !rom && !(opt && opt.dot); // „Sanh. 56. 2“ = Blatt 56b (Philippson), nicht Mischna
    const from = Math.max(0, m.index - 30); let pre = text.slice(from, m.index);
    const toks = [...pre.matchAll(/[\p{L}ʾʿ'’]+\.?/gu)].map(x => ({ t: x[0], i: from + x.index }));
    if (!toks.length) continue;
    const last = toks[toks.length - 1]; if (!/^\s*$/.test(text.slice(last.i + last.t.length, m.index))) continue; // Name direkt vor der Zahl
    let tract = '', st = 0, used = 0;
    for (let k = Math.min(3, toks.length); k >= 1; k--) {
      const part = toks.slice(-k);
      if (k > 1 && part.some((x, j) => j && !/^\s+$/.test(text.slice(part[j - 1].i + part[j - 1].t.length, x.i)))) continue;
      const key = nk(part.map(x => x.t).join('')).replace(/[\s.]/g, '');
      if (MKEY[key]) { tract = MKEY[key]; st = part[0].i; used = k; break; }
    }
    if (!tract || !/^\p{Lu}/u.test(text[st] === 'ʾ' || text[st] === 'ʿ' ? text[st + 1] : text[st])) continue; // Traktat groß geschrieben
    const before = (st < 16 ? CTX.slice(-16) : '') + text.slice(Math.max(0, st - 16), st);
    const shape = MSHAPE[tract];
    const bad = !shape || !ch || !h || ch > shape.length || h > shape[ch - 1];
    if (dotFolio || bad) { // Blatt und Seite (1 = a, 2 = b), nur Bavli-Traktate und nicht nach „jer.“/„Tos.“/Midrasch
      if (rom || (h !== 1 && h !== 2) || ch < 2 || ch > 176 || YPRE.test(before) || MPRE.test(before) || /\d\.?\s*$/.test(before)) continue;
      if (!Object.values(TRK).some(x => x[0] === tract && x[1])) continue;
      matches.push({ s: st, e: m.index + m[0].length, ref: `${tract} ${ch}${h === 1 ? 'a' : 'b'}`, book: tract, nolast: true }); continue;
    }
    if (YPRE.test(before)) { // „Jeruschalmi Pea 8. 9“, „Jer. Ber. I, 4“: Jeruschalmi nach Kapitel und Halacha
      const name = 'Jerusalem Talmud ' + tract, s0 = st - before.length + before.search(YPRE) + (before.match(YPRE)[0].match(/^[^\p{L}]*/u) || [''])[0].length;
      if (!Object.values(TRK).some(x => x[0] === tract && x[2])) continue; // Traktat ohne Jeruschalmi
      matches.push({ s: s0 < 0 ? st : s0, e: m.index + m[0].length, ref: `${name} ${ch}:${h}`, book: name, nolast: true }); continue;
    }
    if (MPRE.test(before) || /\d\.?\s*$/.test(before)) continue; // Tosefta/Talmud/Midrasch oder „1 Makk.“
    if (HOME) { // „im Jerusalemer Talmud (Megilla 3,8)“, „in der Tosefta (Para 4,10)“
      const vor = (st < 40 ? CTX : '') + text.slice(Math.max(0, st - 40), st);
      if (/(?:Tosefta|(?<!Jerusalemer )Talmud)[^.;()]{0,4}\(?$/.test(vor)) continue;
      if (/Jerusalemer Talmud[^.;()]{0,4}\(?$/.test(vor)) { const name = 'Jerusalem Talmud ' + tract; if (Object.values(TRK).some(x => x[0] === tract && x[2])) matches.push({ s: st, e: m.index + m[0].length, ref: `${name} ${ch}:${h}`, book: name, nolast: true }); continue; }
    }
    const name = misTitle(tract);
    matches.push({ s: st, e: m.index + m[0].length, ref: `${name} ${ch}:${h}`, book: name, nolast: true });
  }
}

// Tosefta ohne Traktatnamen in einer Talmud-Übersetzung („Tos. 5, 1“, „Tosifta 1,4“ in Ketubot): Traktat = das Werk selbst (st.work)
let WORK = '';
const TOSB_RE = /(?<![\p{L}\d])(?:Tos|Tosef|Tosefta|Tosifta|Tosephta)\.?\s*(?:ibid\.?\s*|das\.?\s*)?([IVX]{1,5}|\d{1,2})\s*[,.]\s*(\d{1,2})(?![\d\p{L}])/gu;
function toseftaBare(text, matches) {
  if (!WORK || !MSHAPE[WORK === "Ta'anit" ? 'Taanit' : WORK]) return;
  let m; TOSB_RE.lastIndex = 0;
  while ((m = TOSB_RE.exec(text))) {
    const ch = /^[IVX]+$/.test(m[1]) ? romanNum(m[1]) : +m[1], h = +m[2]; if (!ch || !h || ch > 30 || h > 40) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `Tosefta ${WORK} ${ch}:${h}`, book: 'Tosefta ' + WORK, nolast: true });
  }
}
// Midrasch rabba in älterer Schreibweise: „Gen. rabb. 98, 8“, „Beresch. r. Par. 49“, „Ber. rab. 44, 51“, „Echa rab. 4, 11“, „Num. r. 4, 12“, „Schem. rab. 5“
const MRB = { gen: 'Bereshit', genes: 'Bereshit', beresch: 'Bereshit', bereschith: 'Bereshit', bereschit: 'Bereshit', ber: 'Bereshit', b: 'Bereshit', ex: 'Shemot', exod: 'Shemot', schem: 'Shemot', schemoth: 'Shemot', schemot: 'Shemot',
  lev: 'Vayikra', levit: 'Vayikra', wajikra: 'Vayikra', wajj: 'Vayikra', vajikra: 'Vayikra', num: 'Bamidbar', bem: 'Bamidbar', bemidb: 'Bamidbar', bamidbar: 'Bamidbar', bemidbar: 'Bamidbar',
  deut: 'Devarim', debar: 'Devarim', dewarim: 'Devarim', debarim: 'Devarim', koh: 'Kohelet', kohel: 'Kohelet', kohelet: 'Kohelet', devarim: 'Devarim', esther: 'Esther', rut: 'Ruth', echa: 'Eikhah', thr: 'Eikhah', threni: 'Eikhah', klgl: 'Eikhah',
  cant: 'Shir HaShirim', schir: 'Shir HaShirim', schirhasch: 'Shir HaShirim', schirhaschirim: 'Shir HaShirim', 'schirha-schirim': 'Shir HaShirim', hl: 'Shir HaShirim', esth: 'Esther', ruth: 'Ruth' };
const MRB_RE = new RegExp('(?<![\\p{L}\\d])(' + Object.keys(MRB).sort((a, b) => b.length - a.length).map(k => k === 'schirhasch' ? 'Schir\\s?hasch' : k === 'schirhaschirim' ? 'Schir\\s?haschirim' : k === 'schirha-schirim' ? 'Schir ha-Schirim' : k[0].toUpperCase() + k.slice(1)).join('|') + ')\\.?\\s*(?:r|rab|rabb|rabba|rabbah|Rabba|R)\\.?\\s*(?:(?:Par|Parascha|Par\\.\\s*|P|sct|c|cap)\\.?\\s*)?(\\d{1,3})(?:\\s*[,:]\\s*(\\d{1,3}))?(?![\\d\\p{L}])', 'gu');
function midrash(text, matches) {
  let m; MRB_RE.lastIndex = 0;
  while ((m = MRB_RE.exec(text))) {
    const b = MRB[nk(m[1]).replace(/\s/g, '')]; if (!b) continue;
    const a = +m[2], c = m[3] ? +m[3] : 0; if (!a || a > 120) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${b} Rabbah ${a}` + (c ? ':' + c : ''), book: b + ' Rabbah', nolast: true });
    if (HOME && c && /^(?:Kohelet|Shir HaShirim)$/.test(b)) { const d = /^,(\d{1,3})(?![\d,])/.exec(text.slice(m.index + m[0].length)), x = matches[matches.length - 1]; if (d) { x.e += d[0].length; x.ref += ':' + d[1]; } } // „Kohelet Rabba 1,1,9“: Kapitel, Vers, Absatz
  }
}
// Jalkut Schimoni: „Jalk. I, 195“ (Tora, Remes 195), „Jalk. II, 34“ (Propheten und Schriften), „Jalk. Esth. § 1049“
// Jalkut Schimoni nach Remes: „Jalk. II § 302“, „Yalk. Num. 744“, „Jalk Esth § 1049“, „Jalkut I. § 165“, „Jalkut zu 1 M. §. 61“, „Jalkut zu Lev. Nr. 469“,
// „Jalk. Lev. 571 f. 164“, „Jalkut Samuel § 141“, „Jalkut Abschn. Emor Nr. 631“. Angaben nach Blatt und Spalte der Ausgabe Venedig 1566 („Jalk. I, 195ᵃ“, Levy)
// sind keine Remes-Nummern und bleiben hier unverlinkt. Jede Nummer wird gegen den Remes-Bereich des genannten Buches geprüft (Sefaria-Zählung).
const YR = {"Torah":{"Genesis":[1,162],"Exodus":[162,427],"Leviticus":[427,682],"Numbers":[683,788],"Deuteronomy":[788,966]},"Nach":{"Joshua":[1,37],"Judges":[37,76],"I Samuel":[76,141],"II Samuel":[141,165],"I Kings":[166,223],"II Kings":[224,252],"Isaiah":[385,514],"Jeremiah":[253,335],"Ezekiel":[336,384],"Hosea":[515,533],"Joel":[533,538],"Amos":[538,549],"Obadiah":[549,549],"Jonah":[549,551],"Micah":[551,560],"Nahum":[560,561],"Habakkuk":[561,566],"Zephaniah":[566,567],"Haggai":[567,568],"Zechariah":[569,586],"Malachi":[586,595],"Psalms":[610,890],"Proverbs":[929,964],"Job":[891,928],"Song of Songs":[980,994],"Ruth":[596,609],"Lamentations":[995,1043],"Ecclesiastes":[965,979],"Esther":[1044,1059],"Daniel":[1059,1066],"Ezra":[1067,1069],"Nehemiah":[1069,1071],"I Chronicles":[1072,1083],"II Chronicles":[1083,1085]},"Parasha":{"Bereishit":[1,47],"Noach":[48,62],"Lech Lecha":[62,82],"Vayera":[83,102],"Chayei Sara":[102,110],"Toldot":[110,116],"Vayetzei":[117,130],"Vayishlach":[130,140],"Vayeshev":[140,147],"Miketz":[147,150],"Vayigash":[150,154],"Vayechi":[154,162],"Shemot":[162,176],"Vaera":[176,186],"Bo":[186,225],"Beshalach":[225,268],"Yitro":[268,306],"Mishpatim":[306,363],"Terumah":[363,375],"Tetzaveh":[375,386],"Ki Tisa":[386,408],"Vayakhel":[408,414],"Pekudei":[414,427],"Vayikra":[427,479],"Tzav":[479,519],"Shmini":[519,547],"Tazria":[547,552],"Metzora":[552,571],"Achrei Mot":[571,601],"Kedoshim":[601,626],"Emor":[626,658],"Behar":[658,669],"Bechukotai":[670,682],"Bamidbar":[683,695],"Nasso":[696,719],"Beha'alotcha":[719,742],"Sh'lach":[742,750],"Korach":[750,759],"Chukat":[759,765],"Balak":[765,771],"Pinchas":[771,783],"Matot":[783,786],"Masei":[786,788],"Devarim":[788,810],"Vaetchanan":[810,846],"Eikev":[846,875],"Re'eh":[875,907],"Shoftim":[907,924],"Ki Teitzei":[924,938],"Ki Tavo":[938,940],"Nitzavim":[940,940],"Vayeilech":[940,941],"Ha'Azinu":[941,949],"V'Zot HaBerachah":[949,966]}};
const YALT = { Isaiah: [253, 382, 132], Jeremiah: [383, 465, -130], Ezekiel: [466, 514, -130] }; // ältere Drucke: Jesaja vor Jeremia und Ezechiel
const ysk = s => nk(s).replace(/sch/g, 's').replace(/w/g, 'v').replace(/tz|ts|z/g, 'z').replace(/ck|c/g, 'k').replace(/[aeiouyh'’\s.-]/g, '').replace(/(.)\1+/g, '$1');
const YPAR = Object.entries(YR.Parasha).map(([k, v]) => [ysk(k), v]);
const JALK_RE = /(?<![\p{L}\d])(?:Jalk|Jalkut|Jalq|Yalk|Yalkut)\.?(?:\s*(?:Schim|Schimeoni|Shim)\.?)?\s*(?:(II|I)\.?\s*,?\s*)?((?:zu|z\.)\s*)?((?:[1-5]\.?\s*(?:B\.\s*)?(?:M|Mos|Mose)\.?|ψ|[A-ZÄÖÜ][\p{L}’']{1,13}\.?)(?:\s+(?:[A-Z][\p{L}’']{1,12}|[a-zäöü]{1,8}\.)(?=\s*(?:§|Nr|n\.|\d)))?)?\s*(?:Abschn(?:itt)?\.?\s*[A-ZÄÖÜ][\p{L}’' ]{1,14}?\.?\s*)?,?\s*(§\s*\.?\s*|§§\s*|Nr\.\s*|n\.\s*|No\.\s*|Abschn(?:itt)?\.?\s*|Remes\s*)?(\d{1,4})(?![\d\p{L}ᵃᵇᶜᵈ₀-₉]|\s?[a-d]\b|\s?[,.]\s?\d)/gu;
function yBook(w) {
  if (!w) return null;
  if (/^ψ$/.test(w)) return 'Psalms';
  const m5 = w.match(/^([1-5])\.?\s*(?:B\.\s*)?M(?:os|ose)?\.?$/); if (m5) return ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'][+m5[1] - 1];
  const t = titleOf(w.replace(/\s+[a-zäöü]{1,8}\.$/, '')) || titleOf(w.split(/\s+/)[0]); if (t) return t;
  const k = ysk(w.split(/\s+/)[0]);
  for (const [b, x] of Object.entries({ beres: 'Genesis', beresit: 'Genesis', bresit: 'Genesis', semot: 'Exodus', vajikra: 'Leviticus', vaikra: 'Leviticus', bemidbar: 'Numbers', bamidbar: 'Numbers', debarim: 'Deuteronomy', devarim: 'Deuteronomy', dbarim: 'Deuteronomy',
    tehilim: 'Psalms', tilim: 'Psalms', misle: 'Proverbs', ijob: 'Job', samuel: 'Samuel', semuel: 'Samuel', sam: 'Samuel', kon: 'Kings', konige: 'Kings', melakim: 'Kings', khr: 'Chronicles', jirmeja: 'Jeremiah', jesaja: 'Isaiah', jekezkel: 'Ezekiel' })) if (k === ysk(b)) return x;
  const kk = ysk(w); for (const [pk, r] of YPAR) if ((kk.length >= 2 && pk === kk) || (k.length >= 3 && pk === k)) return { parasha: r };
  return null;
}
function jalkut(text, matches) {
  const pre = /(?:Jalk|Jalkut|Jalq|Yalk|Yalkut)\.?\s*$/.test(CTX) && !/^\s*[,.;)]/.test(text) ? 'Jalk. ' : ''; // Kürzel als eigenes Element davor (<abbr>Jalk</abbr> Esth § 1049)
  const T = pre + text; let m; JALK_RE.lastIndex = 0;
  while ((m = JALK_RE.exec(T))) {
    if (pre && m.index > 0 && m.index < pre.length) continue;
    const part0 = m[1], zu = !!m[2], mark = !!m[4], n = +m[5]; if (!n) continue;
    const word = (m[3] && m[3].trim()) || ((m[0].match(/Abschn(?:itt)?\.?\s*([A-ZÄÖÜ][\p{L}’']{1,14}(?:\s+[a-z][\p{L}’']{1,10})?)/u) || [])[1]);
    if (zu && !mark) continue; // „Jalkut zu Ps. 90“: Kapitel, nicht Remes
    if (!word && !part0) continue;
    if (part0 && !word && !mark && /^\s*,/.test(T.slice(m.index).replace(/^\S+\s*(?:Schim\S*\s*)?I{1,2}\.?/, ''))) continue; // „Jalk. I, 195“ (Blatt)
    let part = part0 === 'II' ? 'Nach' : part0 === 'I' ? 'Torah' : '', num = n, ok = !word;
    const b = yBook(word);
    if (b && b.parasha) { part = 'Torah'; ok = n >= b.parasha[0] - 2 && n <= b.parasha[1] + 2; }
    else if (b) {
      const cands = b === 'Samuel' ? ['I Samuel', 'II Samuel'] : b === 'Kings' ? ['I Kings', 'II Kings'] : b === 'Chronicles' ? ['I Chronicles', 'II Chronicles'] : [b];
      for (const c of cands) {
        const tr = YR.Torah[c], na = YR.Nach[c];
        if (tr && n >= tr[0] - 2 && n <= tr[1] + 2) { part = 'Torah'; ok = true; break; }
        if (na && n >= na[0] - 2 && n <= na[1] + 2) { part = 'Nach'; ok = true; break; }
        const al = YALT[c]; if (al && n >= al[0] && n <= al[1]) { part = 'Nach'; num = n + al[2]; ok = true; break; }
      }
    } else if (word) ok = false;
    if (!ok || !part || num > (part === 'Torah' ? 966 : 1085)) continue;
    let s0 = pre && m.index === 0 ? 0 : m.index - pre.length; const e0 = m.index + m[0].length - pre.length;
    while (s0 < e0 && /\s/.test(text[s0])) s0++;
    matches.push({ s: s0, e: e0, ref: `Yalkut Shimoni on ${part} ${num}`, book: 'Yalkut Shimoni on ' + part, nolast: true });
  }
}
// Jeruschalmi in älterer deutscher Schreibweise (Bacher, Agada der Tannaiten): „j. Sota 19 a“, „j. Chag. 77 c“ (Blatt und Spalte Krotoschin),
// „j. Nedarim 5, 7“ (Kapitel, Halacha), „j. Berach. 4, 7 d“ (Kapitel, Blatt); Blatt -> Guggenheimer-Zählung über yerushalmi-pages.js
const TRJ = { pea: 'Peah', peah: 'Peah', demai: 'Demai', kilajim: 'Kilayim', kil: 'Kilayim', schebiith: 'Sheviit', schebi: 'Sheviit', terumoth: 'Terumot', terum: 'Terumot', ter: 'Terumot',
  maaseroth: 'Maasrot', maas: 'Maasrot', maasersch: 'Maaser Sheni', maaserscheni: 'Maaser Sheni', challa: 'Challah', orla: 'Orlah', bikkurim: 'Bikkurim', bikk: 'Bikkurim',
  schekalim: 'Shekalim', schekal: 'Shekalim', schek: 'Shekalim', schebuoth: 'Shevuot', schebu: 'Shevuot', moedkatan: 'Moed Katan', moedkat: 'Moed Katan', mk: 'Moed Katan' };
const YERG_RE = /(?<![\p{L}\d])(?:j|[Jj]er)\.\s?((?:[A-ZÄÖÜ][a-zäöüâêôû]*\.?\s?){1,2}?)\s*(?:(\d{1,2})\s*,\s*(\d{1,2})(?![\d])(?=(?:\s*\(\s*(\d{1,2})\s*([a-d])\b)?)|(\d{1,2})\s?([a-d])(?:\s?([a-d]))?)(?![\p{L}\d])/gu;
function yerGerman(text, matches) {
  let m; YERG_RE.lastIndex = 0;
  while ((m = YERG_RE.exec(text))) {
    const key = nk(m[1]).replace(/[\s.]/g, ''), t = TRJ[key] || TRF[key]; if (!t || !YP || !YP[t]) continue;
    let tail = '';
    if (m[2]) { // Kapitel, Halacha (bei „4, 7 d“: Kapitel und Blatt)
      const ch = +m[2], h = +m[3];
      if (m[4] && m[5]) { const x = yerPage(t, +m[4], m[5], ch); tail = x && +x.split(':')[1] === h ? x : ch + ':' + h; }
      else if (/^\s*[a-d](?![\p{L}])/u.test(text.slice(m.index + m[0].length))) { const x = yerPage(t, h, text.slice(m.index + m[0].length).trim()[0], ch); if (!x) continue; tail = x; } // „j. Berach. 4, 7 d“
      else tail = ch + ':' + h;
    } else { const v = YP[t][+m[6] + m[7]]; if (!v) continue; tail = v.split(' ')[0]; }
    let e = m.index + m[0].length; const after = /^\s*[a-d](?![\p{L}])/u.exec(text.slice(e)); if (m[2] && !m[4] && after) e += after[0].length;
    matches.push({ s: m.index, e, ref: `Jerusalem Talmud ${t} ${tail}`, book: 'Jerusalem Talmud ' + t, nolast: true });
  }
}
// Sifrê nach Piska (Friedmann): „Sifrê zu Num. 11, 4 (§ 86“, „Sifrê zu Deut. § 203“; Aboth di R. Nathan nach Kapitel („c. 4“, nicht die 2. Version);
// Tosefta Kelim mit Pforte: „Tos. Kelim I, 1, 6“ (Bava Kamma, Bava Metzia, Bava Batra)
const SIFRE_RE = /(?<![\p{L}\d])Sifr[êe](?:<\/i>)?\s+(?:zu|z\.)\s+(Num(?:eri)?|Deut(?:eronomium)?)\.?(?:\s*,)?(?:\s*\d{1,2}(?:\s*,\s*\d{1,3})?)?\s*[(,]?\s*(§\s*)(\d{1,3})(?![\d])/gu;
const ARN_RE = /(?<![\p{L}\d])(?:Aboth|Ab\.)\s+di\s+R\.\s*Nathan(?!,?\s*2\.)\s*,?\s*(?:c\.|Cap\.|Kap\.)\s*(\d{1,2})(?![\d])/gu;
const TOSP_RE = /(?<![\p{L}\d])Tos\.\s?([A-ZÄÖÜ][a-zäöü]+)\.?\s*(\d{1,2})\s*\((\d{1,2})\)\s*,\s*(\d{1,2})(?![\d])/gu; // „Tos. Sabb. 15 (16), 3“
const TKEL_RE = /(?<![\p{L}\d])Tos\.\s*Kelim\s+(I{1,3})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})(?![\d])/gu;
function bacherExtra(text, matches) {
  let m; SIFRE_RE.lastIndex = 0;
  while ((m = SIFRE_RE.exec(text))) {
    const deut = /^D/.test(m[1]), n = +m[3]; if (!n || n > (deut ? 357 : 161)) continue;
    const s = m.index + m[0].lastIndexOf(m[2]);
    matches.push({ s, e: m.index + m[0].length, ref: `${deut ? 'Sifrei Devarim' : 'Sifrei Bamidbar'} ${n}`, book: deut ? 'Sifrei Devarim' : 'Sifrei Bamidbar', nolast: true });
  }
  ARN_RE.lastIndex = 0;
  while ((m = ARN_RE.exec(text))) { const n = +m[1]; if (n && n <= 41) matches.push({ s: m.index, e: m.index + m[0].length, ref: `Avot DeRabbi Natan ${n}`, book: 'Avot DeRabbi Natan', nolast: true }); }
  TOSP_RE.lastIndex = 0;
  while ((m = TOSP_RE.exec(text))) { const t = TRK[nk(m[1])]; if (!t || t[0] === 'Avot') continue; const ch = +m[2], h = +m[4]; if (!ch || !h || ch > 30) continue; matches.push({ s: m.index, e: m.index + m[0].length, ref: `Tosefta ${t[0]} ${ch}:${h}`, book: 'Tosefta ' + t[0], nolast: true }); }
  TKEL_RE.lastIndex = 0;
  while ((m = TKEL_RE.exec(text))) { const g = ['Bava Kamma', 'Bava Metzia', 'Bava Batra'][m[1].length - 1]; matches.push({ s: m.index, e: m.index + m[0].length, ref: `Tosefta Kelim ${g} ${+m[2]}:${+m[3]}`, book: 'Tosefta Kelim ' + g, nolast: true }); }
}
function rabbinic(text, matches) {
  let m;
  bacherExtra(text, matches);
  yerGerman(text, matches);
  BAV_RE.lastIndex = 0;
  while ((m = BAV_RE.exec(text))) {
    const t = TRK[nk(m[1])]; if (!t || !t[1]) continue;
    const d = +m[2]; if (!d || d > 176) continue;
    const side = /[aᵃª]/.test(m[3]) ? 'a' : 'b';
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${t[0]} ${d}${side}`, book: t[0], nolast: true });
    chain(text, m.index + m[0].length, t[0], matches);
  }
  YER_RE.lastIndex = 0;
  while ((m = YER_RE.exec(text))) {
    const t = TRK[nk(m[1])]; if (!t || !t[2]) continue;
    const ch = +m[2], h = +m[3]; if (!ch || !h) continue;
    const page = !!m[4]; // „jSabb 6,8ᵇ“: Kapitel und Blatt (Halacha fehlt)
    let tail = page ? String(ch) : ch + ':' + h;
    if (page) { const x = yerPage(t[0], h, m[4], ch); if (x) tail = x; } // Blatt -> genaue Stelle
    else if (m[5]) { const x = yerPage(t[0], +m[5], m[6], ch); if (x && +x.split(':')[1] === h) tail = x; } // „jSabb 2,3, 4ᵈ“
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `Jerusalem Talmud ${t[0]} ${tail}`, book: 'Jerusalem Talmud ' + t[0], nolast: true });
  }
  MIS_RE.lastIndex = 0;
  while ((m = MIS_RE.exec(text))) {
    const t = TRK[nk(m[2])]; if (!t) continue;
    const ch = +m[4], v = +m[5]; if (!ch || !v) continue;
    let name = t[0];
    if (m[1] === 'T') { if (name === 'Kelim' && m[3]) name += ' ' + { bk: 'Bava Kamma', 'bḳ': 'Bava Kamma', bm: 'Bava Metzia', bb: 'Bava Batra' }[m[3]]; name = 'Tosefta ' + name; } else name = misTitle(name);
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${name} ${ch}:${v}`, book: name, nolast: true });
  }
  TOSL_RE.lastIndex = 0;
  while ((m = TOSL_RE.exec(text))) {
    const t = TRK[nk(m[1])]; if (!t || t[0] === 'Avot') continue;
    const ch = /^[IVX]+$/.test(m[3]) ? romanNum(m[3]) : +m[3], v = +m[4]; if (!ch || !v || ch > 30) continue;
    if (matches.some(x => x.s < m.index + m[0].length && x.e > m.index)) continue; // schon als Mischna/Tosefta erkannt
    let name = t[0];
    if (name === 'Kelim' && m[2]) name += ' ' + { bk: 'Bava Kamma', 'bḳ': 'Bava Kamma', bm: 'Bava Metzia', bb: 'Bava Batra' }[m[2]];
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `Tosefta ${name} ${ch}:${v}`, book: 'Tosefta ' + name, nolast: true });
  }
  folios(text, matches);
  mishnaPlain(text, matches);
  toseftaBare(text, matches);
  midrash(text, matches);
  jalkut(text, matches);
  josephus(text, matches);
  qumran(text, matches);
  philo(text, matches);
  mekhilta(text, matches);
  RAB_RE.lastIndex = 0;
  while ((m = RAB_RE.exec(text))) {
    const b = RABBA[nk(m[1])]; if (!b) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${b} Rabbah ${+m[2]}:${+m[3]}`, book: b + ' Rabbah' });
  }
}

// Maimonides in Krauss' Schreibweise: „Maim. zu MKel 5,1“ (Mischna-Kommentar), „Maim. Kel 5,1“ und „Maim. הל׳ כלים 5,1“ (Mischne Tora)
const HIL = {
  'יסודי התורה': 'Foundations of the Torah', 'דעות': 'Human Dispositions', 'תלמוד תורה': 'Torah Study', 'עבודה זרה': 'Foreign Worship and Customs of the Nations', 'ע״ז': 'Foreign Worship and Customs of the Nations', 'תשובה': 'Repentance',
  'קריאת שמע': 'Reading the Shema', 'תפילה': 'Prayer and the Priestly Blessing', 'תפילין': 'Tefillin, Mezuzah and the Torah Scroll', 'ציצית': 'Fringes', 'ברכות': 'Blessings', 'מילה': 'Circumcision',
  'שבת': 'Sabbath', 'עירובין': 'Eruvin', 'שביתת עשור': 'Rest on the Tenth of Tishrei', 'שביתת יום טוב': 'Rest on a Holiday', 'חמץ ומצה': 'Leavened and Unleavened Bread', 'שופר': 'Shofar, Sukkah and Lulav', 'סוכה': 'Shofar, Sukkah and Lulav',
  'שקלים': 'Shekalim', 'קידוש החודש': 'Sanctification of the New Month', 'תעניות': 'Fasts', 'מגילה': 'Scroll of Esther and Hanukkah', 'חנוכה': 'Scroll of Esther and Hanukkah',
  'אישות': 'Marriage', 'גירושין': 'Divorce', 'יבום': 'Levirate Marriage and Release', 'נערה בתולה': 'Virgin Maiden', 'סוטה': 'Woman Suspected of Infidelity',
  'איסורי ביאה': 'Forbidden Intercourse', 'מאכלות אסורות': 'Forbidden Foods', 'שחיטה': 'Ritual Slaughter',
  'שבועות': 'Oaths', 'נדרים': 'Vows', 'נזירות': 'Nazariteship', 'ערכין': 'Appraisals and Devoted Property',
  'כלאים': 'Diverse Species', 'מתנות עניים': 'Gifts to the Poor', 'תרומות': 'Heave Offerings', 'מעשרות': 'Tithes', 'מעשר שני': 'Second Tithes and Fourth Year\'s Fruit', 'בכורים': 'First Fruits and other Gifts to Priests Outside the Sanctuary', 'שמיטה': 'Sabbatical Year and the Jubilee',
  'בית הבחירה': 'Chosen Temple', 'כלי המקדש': 'Vessels of the Sanctuary and Those Who Serve Therein', 'ביאת המקדש': 'Admission into the Sanctuary', 'איסורי מזבח': 'Things Forbidden on the Altar', 'מעשה הקרבנות': 'Sacrificial Procedure', 'תמידין': 'Daily Offerings and Additional Offerings', 'פסולי המוקדשין': 'Sacrifices Rendered Unfit', 'עבודת יום הכפורים': 'Service on the Day of Atonement', 'מעילה': 'Trespass',
  'קרבן פסח': 'Paschal Offering', 'חגיגה': 'Festival Offering', 'בכורות': 'Firstlings', 'שגגות': 'Offerings for Unintentional Transgressions', 'מחוסרי כפרה': 'Offerings for Those with Incomplete Atonement', 'תמורה': 'Substitution',
  'טומאת מת': 'Defilement by a Corpse', 'פרה אדומה': 'Red Heifer', 'טומאת צרעת': 'Defilement by Leprosy', 'משכב ומושב': 'Those Who Defile Bed and Seat', 'שאר אבות הטומאות': 'Other Sources of Defilement', 'טומאת אוכלין': 'Defilement of Foodstuffs', 'כלים': 'Vessels', 'מקוואות': 'Mikvaot',
  'נזקי ממון': 'Damages to Property', 'גניבה': 'Theft', 'גזילה': 'Robbery and Lost Property', 'חובל': 'One Who Injures a Person or Property', 'רוצח': 'Murderer and the Preservation of Life',
  'מכירה': 'Sales', 'זכייה': 'Ownerless Property and Gifts', 'שכנים': 'Neighbors', 'שלוחין': 'Agents and Partners', 'עבדים': 'Slaves',
  'שכירות': 'Hiring', 'שאלה': 'Borrowing and Deposit', 'מלווה': 'Creditor and Debtor', 'טוען': 'Plaintiff and Defendant', 'נחלות': 'Inheritances',
  'סנהדרין': 'Sanhedrin and the Penalties Within Their Jurisdiction', 'עדות': 'Testimony', 'ממרים': 'Rebels', 'אבל': 'Mourning', 'מלכים': 'Kings and Wars'
};
const HIL_LAT = { kel: 'Vessels', kelim: 'Vessels', sabb: 'Sabbath', erub: 'Eruvin', mikw: 'Mikvaot', mkw: 'Mikvaot' };
const MAIM = '(?<![\\p{L}\\d])Maim(?:onides|ûnis)?\\.?,?\\s*';
const MAIM_MIS_RE = new RegExp(MAIM + '(?:zu\\s+|erklärt\\s+)?M' + RN + '\\.?\\s*(\\d{1,2})\\s*,\\s*(\\d{1,2})(?![\\d])', 'gu');
const MAIM_LAT_RE = new RegExp(MAIM + RN + '\\.?\\s*(\\d{1,2})\\s*,\\s*(\\d{1,3})(?![\\d])', 'gu');
const MAIM_HE_RE = new RegExp(MAIM + '\\(?הל[׳\'’]\\s*((?:[א-ת״׳\']+\\s*){1,3}?)\\s*(\\d{1,2})\\s*,\\s*(\\d{1,2})(?![\\d])', 'gu');
function hilTitle(words) { // längste passende Wortfolge (bis 3 Wörter)
  const w = words.trim().split(/\s+/);
  for (let n = Math.min(3, w.length); n >= 1; n--) { const k = w.slice(0, n).join(' ').replace(/["״]/g, '״'); if (HIL[k]) return HIL[k]; }
  return '';
}
function maimonides(text, matches) {
  let m;
  MAIM_MIS_RE.lastIndex = 0;
  while ((m = MAIM_MIS_RE.exec(text))) {
    const t = TRK[nk(m[1])]; if (!t) continue; const ch = +m[2], v = +m[3]; if (!ch || !v) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `Rambam on Mishnah ${t[0]} ${ch}:${v}`, book: 'Rambam on Mishnah ' + t[0], nolast: true });
  }
  MAIM_LAT_RE.lastIndex = 0;
  while ((m = MAIM_LAT_RE.exec(text))) {
    const h = HIL_LAT[nk(m[1])]; if (!h) continue; const ch = +m[2], v = +m[3]; if (!ch || !v) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `Mishneh Torah, ${h} ${ch}:${v}`, book: 'Mishneh Torah, ' + h, nolast: true });
  }
  MAIM_HE_RE.lastIndex = 0;
  while ((m = MAIM_HE_RE.exec(text))) {
    const h = hilTitle(m[1]); if (!h) continue; const ch = +m[2], v = +m[3]; if (!ch || !v) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `Mishneh Torah, ${h} ${ch}:${v}`, book: 'Mishneh Torah, ' + h, nolast: true });
  }
}
// text: reiner Text (nach dem Entfernen der Tags); st.last: zuletzt genannte Schrift (für „ibid.“); st.trad: Zähltradition der Stellenangaben
// ('heb' | 'eng' | 'lat' | 'grk', siehe versemap.js); st.vers === false schaltet die Umrechnung ab; st.note(Angabe, hebräische Stelle, Tradition): eigener Hinweistext
// Septuaginta-Zählung: „Ps 21,5 (LXX)“, „LXX Ps 22,1“, „Ps. 28:3 LXX“ -> Stelle in griechischer Zählung, auf die hebräische umgerechnet (Ps 22:5, 23:1, 29:3)
const LXX_PRE = /(?<![\p{L}])(?:LXX|Septuaginta|Sept\.|G)\s*$/u, LXX_POST = /^\s*(?:\((?:LXX|Septuaginta|Sept\.|G)\)|LXX\b)/u;
function septuagint(text, matches) {
  for (const x of matches) {
    if (!x.book || x.ibid || x.trad) continue;
    const post = LXX_POST.exec(text.slice(x.e, x.e + 16)), pre = !post && LXX_PRE.exec(text.slice(Math.max(0, x.s - 14), x.s));
    if (pre && /G\s*$/.test(pre[0]) && !/(?:^|[\s(;,])G\s*$/.test(text.slice(Math.max(0, x.s - 3), x.s))) continue;
    if (!post && !pre) continue;
    x.trad = 'grk'; if (post) x.e += post[0].length;
  }
}
// Targum-Zitate: „Targ. Onq. Gen 15:2“, „Tg. Ps.-J. Num 24:17“, „Targ Nev Isa 22:15“, „Targum Cant. 5,14“, „Targ.O. Ex. XXV, 39“, „Aramaic Targum to Ps 34,22“.
// Die Bibelstelle ist schon erkannt; steht davor ein Targum-Hinweis, zeigt der Link auf das Targum (Sefaria-Titel) und hilfsweise (data-alt) auf den Vers,
// bei dem in Safran Onkelos, Pseudo-Jonathan und Neofiti (ETCBC) als Spalten mitkommen.
const TG_PRE = /(?<![\p{L}])(?:Aramaic\s+|Aram\.\s*)?(?:Targum|Targ\.?|Tg\.?|Trg\.?)\s*(?:(Onq(?:elos)?|Onk(?:elos)?|O|Ps\.?\s?-?\s?J(?:on(?:athan)?)?|Jon(?:athan)?|Neof(?:iti)?(?:\s*(?:Margin|mg))?|N|Nev|Jer(?:uschalmi|\.)?\s*I{1,2}|Frag(?:m)?)\.?\s*)?(?:,\s*)?(?:(?:to|zu|on|ad|of|on the)\s+)?$/iu;
const TORAH = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'];
const NEVIIM = ['Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'];
const KETUVIM = ['Psalms', 'Proverbs', 'Job', 'Song of Songs', 'Ruth', 'Lamentations', 'Ecclesiastes', 'Esther'];
function targum(text, matches) {
  for (const x of matches) {
    if (!x.book || x.ibid || x.tg) continue;
    const pre = text.slice(Math.max(0, x.s - 40), x.s), m = TG_PRE.exec(pre); if (!m) continue;
    const b = x.book, v = x.ref.slice(b.length + 1); let w = (m[1] || '').toLowerCase().replace(/[\s.-]/g, '');
    let t = '', lab = 'Targum';
    if (TORAH.includes(b)) {
      if (/^jer.*ii$/.test(w)) w = 'frag';
      if (/^(psj|psjon|psjonathan|jon|jonathan|jer|ps)/.test(w)) { t = 'Targum Jonathan on ' + b; lab = 'Targum Pseudo-Jonathan'; }
      else if (/^(neof|n$|jer|frag)/.test(w)) { t = ''; lab = /^neof|^n$/.test(w) ? 'Targum Neofiti' : 'Fragmententargum'; }
      else { t = 'Onkelos ' + b; lab = 'Targum Onkelos'; }
    } else if (NEVIIM.includes(b)) { t = 'Targum Jonathan on ' + b; lab = 'Targum Jonathan'; }
    else if (KETUVIM.includes(b)) t = 'Aramaic Targum to ' + b;
    else if (/^I{1,2} Chronicles$/.test(b)) t = 'Targum of ' + b;
    else continue;
    x.s -= m[0].length; x.tg = lab + ' · ' + x.ref; x.alt = x.ref; x.ref = t ? t + ' ' + v : x.ref; x.nolast = true;
  }
}
// „Ag. d. pal. Am. II, 97“ (Bacher, Agada der palästinensischen/babylonischen Amoräer) ist nicht Amos
const AMOR = (text, m) => /^Am(?:or|m)?$/.test(m[1]) && /(?:pal|p|bab|b|palästinensischen|babylonischen|tann|Tann)\.?\s*(?:<\/?[a-z][^>]*>)?\s*$/.test(text.slice(Math.max(0, m.index - 30), m.index));
function linkText(text, st) {
  const out = [];
  let i = 0;
  const matches = [];
  let m;
  LAT_RE.lastIndex = 0;
  while ((m = LAT_RE.exec(text))) {
    if (/^[a-zäöü]/.test(m[1])) continue; // „Ex. 24:10“, nicht „ex 24:10“ mitten im Satz
    if (m[1] === 'BAR') continue; // Biblical Archaeology Review, nicht Baruch
    if (AMOR(text, m)) continue;
    const t = titleOf(m[1]); if (!t) continue;
    const ch = +m[2], v = +m[3]; if (!ch || !v || ch > 150) continue;
    if (HOME && m[4] && /^,\s?\d/.test(text.slice(m.index + m[0].length))) { m[0] = m[0].replace(/\s*[-–]\s*\d+$/, ''); m[4] = ''; } // „Ex 15,22–16,3“ ist 15,22 bis 16,3, nicht 15,22–16 (Kommentar „Urim“; das Ende verlinkt ownRefs)
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${t} ${ch}:${v}` + (m[4] ? '-' + m[4] : ''), book: t, trad: TRAD_OF.get(norm(m[1]).replace(/\s/g, '')) });
  }
  ESTL_RE.lastIndex = 0;
  while ((m = ESTL_RE.exec(text))) matches.push({ s: m.index, e: m.index + m[0].length, ref: `Zusätze zu Esther ${'ABCDEF'.indexOf(m[1]) + 1}:${+m[2]}`, book: 'Zusätze zu Esther', nolast: true });
  ONE_RE.lastIndex = 0;
  while ((m = ONE_RE.exec(text))) { const t = titleOf(m[1]); if (t) matches.push({ s: m.index, e: m.index + m[0].length, ref: `${t} 1:${+m[2]}`, book: t, nolast: true }); }
  ROM_RE.lastIndex = 0;
  while ((m = ROM_RE.exec(text))) {
    if (/^[a-zäöü]/.test(m[1])) continue;
    if (AMOR(text, m)) continue;
    const t = titleOf(m[1]); if (!t) continue;
    if (!/^[IVXLC]+$/.test(m[2])) continue;
    if (/^[IVXLC]/.test(text.charAt(m.index + m[1].length))) continue; // „LVIII,1“ (Tafel) ist nicht „Lv III,1“
    const ch = roman(m[2]), v = +m[3]; if (!ch || !v || ch > 150) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${t} ${ch}:${v}` + (m[4] ? '-' + m[4] : ''), book: t });
  }
  IBID_RE.lastIndex = 0;
  while ((m = IBID_RE.exec(text))) {
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${+m[2]}:${+m[3]}` + (m[4] ? '-' + m[4] : ''), ibid: true }); // Buch wird erst beim Zusammensetzen eingesetzt
  }
  HE_RE.lastIndex = 0;
  while ((m = HE_RE.exec(text))) {
    let t = HE[m[1]];
    if (!t) { const p = HE2[m[1]]; t = p && p[m[2] === 'ב' ? 1 : 0]; }
    const ch = gem(m[3]), v = gem(m[4]); if (!t || !ch || !v || ch > 150 || v > 176) continue;
    matches.push({ s: m.index, e: m.index + m[0].length, ref: `${t} ${ch}:${v}`, book: t });
  }
  rabbinic(text, matches);
  maimonides(text, matches);
  septuagint(text, matches);
  targum(text, matches);
  for (const x of matches) { // Zusätze zu Esther (Vulgata-Zählung) und Daniel 3,24–90 griechisch (Gebet Asarjas, Lied der drei Männer)
    const cv = /^(.*) (\d+):(\d+)(?:-(\d+))?$/.exec(x.ref || ''); if (!cv) continue; const c = +cv[2], v = +cv[3];
    if (x.trad === 'addEsth') { const r = addEsth(c, v); x.trad = undefined; x.nolast = true; if (r) x.ref = `Zusätze zu Esther ${r[0]}:${r[1]}`; else x.drop = true; }
    else if (x.book === 'Daniel' && c === 3 && (v > 33 && v <= 90 || x.trad === 'grk' && v >= 24 && v <= 90)) { x.ref = `Zusätze zu Daniel 1:${v - 23}`; x.book = 'Zusätze zu Daniel'; x.trad = undefined; x.nolast = true; }
  }
  for (const x of matches) if (x.trad === 'esdrB') { const c = +x.ref.split(' ').pop().split(':')[0]; x.trad = undefined; if (c > 10) { x.book = 'Nehemiah'; x.ref = x.ref.replace(/^Ezra (\d+)/, () => 'Nehemiah ' + (c - 10)); } if (VM && VM.valid && !VM.valid(x.ref.replace(/-\d+$/, ''))) x.drop = true; } // „2 Esdr 7, 48“ gibt es nicht (gemeint wohl 4 Esra = engl. 2 Esdras)
  for (let k = matches.length - 1; k >= 0; k--) if (matches[k].drop) matches.splice(k, 1);
  // Sibyllinen (Kautzsch): Abschnitt 1 = Proömium, 2–4 = Buch III–V; andere Bücher fehlen
  for (let i = matches.length - 1; i >= 0; i--) { const x = matches[i], m = /^Die Sibyllinischen Orakel (\d+)(:.*)?$/.exec(x.ref || ''); if (!m) continue; const k = { 3: 2, 4: 3, 5: 4 }[m[1]]; if (k) x.ref = 'Die Sibyllinischen Orakel ' + k + (m[2] || ''); else matches.splice(i, 1); }
  matches.sort((a, b) => a.s - b.s || b.e - a.e);
  for (const x of matches) {
    if (x.s < i) continue; // Überlappung: erste gewinnt
    if (x.ibid) { if (!st.last) continue; x.book = st.last; x.ref = st.last + ' ' + x.ref; }
    out.push(esc2(text.slice(i, x.s)));
    // Zählung: st.trad = Tradition, nach der dieser Text zitiert (Standard hebräisch); umgerechnete Stellen behalten die Angabe des Textes in data-oref
    const r = VM && (!x.nolast || x.trad) && st.vers !== false ? VM.resolve(x.ref, x.trad || st.trad || 'heb') : null;
    if (r && r.from) out.push(`<a class="aref" data-sref="${esc(r.ref)}" data-oref="${esc(x.ref)}" data-vt="${r.from}" title="${esc((st.note || VM.note)(x.ref, r.ref, r.from))}">${esc2(text.slice(x.s, x.e))}</a>`);
    else if (x.tg) out.push(`<a class="aref" data-sref="${esc(x.ref)}"${x.alt !== x.ref ? ` data-alt="${esc(x.alt)}"` : ''} title="${esc(x.tg)}">${esc2(text.slice(x.s, x.e))}</a>`);
    else out.push(`<a class="aref" data-sref="${esc(x.ref)}" title="${esc(x.ref)}">${esc2(text.slice(x.s, x.e))}</a>`);
    st.last = x.nolast ? '' : x.book; i = x.e;
  }
  out.push(esc2(text.slice(i)));
  return out.join('');
}
// bereits maskierte Textstücke (HTML-Entitäten) bleiben unverändert, deshalb nur sehr sparsam maskieren
const esc2 = s => s;
// Zitate von Graetz, Geschichte der Juden („GRAETZ, Gesch. 4³ 172“, „Grätz, Gesch. d. J. IV. B. S. 244“, „Grätz III² S. 473“,
// „Grätz, Gesch. II, 1 S. 38“, „Grätz, Geschichte der Juden Band 4, Note 31“) -> Stelle im mitgelieferten Text nach Band und Seite.
// Die Seiten sind die der Ausgabe auf zeno.org; zitiert ein Text eine andere Auflage, trifft der Sprung nur ungefähr.
// Band II (zwei Hälften, beide ab S. 1) nur mit Angabe der Hälfte oder bei Seiten, die es nur in II/1 gibt; Band III läuft durch (III/2 ab S. 369).
const GR_SUP = '(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+|<sup>\\d</sup>|<sub>\\d</sub>)';
const GR_RE = new RegExp('(?<![-\\p{L}])(?:GRAETZ|GRÄTZ|Graetz|Grätz)(?:</(?:i|b|abbr|em)>)?' +
  '(?:,?\\s*Gesch(?:ichte|\\.)?(?:\\s*d(?:er|\\.)\\s*J(?:uden|\\.))?(?:</abbr>)?' + GR_SUP + '?)?[,.]?\\s*' +
  '(?:Band|Bd\\.|B\\.)?\\s*(XI|X|IX|VIII|VII|VI|V|IV|III|II|I|1[01]|[1-9])(?![\\dA-Za-z])' + // Band
  '(?:\\s*\\.?\\s*(?:Band|Bd\\.|B\\.))?' +
  '(?:' + GR_SUP + '|\\.?\\s*,?\\s*\\d\\.\\s*Aufl\\.,?)?' + // Auflage
  '(?:(?<=II|2)[\\s.,]+([12])(?=[\\s.,]+(?:S\\.\\s*)?\\d))?' + // Hälfte von Band II
  '\\.?(?:' + GR_SUP + ')?[\\s,.]*(?:(?:Note|Nota)\\s*(\\d{1,2})(?!\\d)|(?:S[.,]|Seite|p\\.)?\\s*(\\d{1,3})(?![\\d,]\\d)(?:\\s*(?:Note|Nota)\\s*(\\d{1,2})(?!\\d))?)', 'gu');
const ROMV = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11 };
const RNUM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function graetzRef(vol, half, note, page) {
  if (!GP) return null;
  const n = ROMV[vol] || +vol, r = RNUM[n]; if (!r) return null;
  const parts = r === 'II' ? (half ? ['II/' + half] : ['II/1', 'II/2']) : r === 'III' ? ['III/1', 'III/2'] : [r];
  if (note) { for (const v of parts) { const s = GP.notes[v] && GP.notes[v][note]; if (s) return { ref: `${GP.title} ${s}:1`, label: `Bd. ${v}, Note ${note}` }; } return null; }
  const hits = [];
  for (const v of parts) {
    const d = GP.vols[v]; if (!d) continue;
    const a = d.refs.split(' '), i = page - d.from;
    if (i >= 0 && i < a.length && a[i]) hits.push({ ref: `${GP.title} ${a[i]}`, label: `Bd. ${v}, S. ${page}` });
  }
  return hits.length === 1 ? hits[0] : null; // Band II ohne Hälfte und Seite in beiden: offen lassen
}
function graetz(html) {
  if (!GP || !/GRAETZ|GRÄTZ|Graetz|Grätz/.test(html)) return html;
  let out = '', i = 0, m;
  GR_RE.lastIndex = 0;
  while ((m = GR_RE.exec(html))) {
    const before = html.slice(0, m.index);
    if (before.lastIndexOf('<') > before.lastIndexOf('>')) continue; // in einem Attribut (z. B. abbr data-t)
    if ((before.match(/<a[\s>]/gi) || []).length > (before.match(/<\/a>/gi) || []).length) continue; // schon verlinkt
    const note = m[3] || m[5], page = note ? 0 : +m[4];
    const g = graetzRef(m[1], m[2], note, page); if (!g) continue;
    let s = m.index + m[0].search(/(?:Band|Bd\.|B\.)?\s*(?:XI|X|IX|VIII|VII|VI|V|IV|III|II|I|1[01]|[1-9])(?![\dA-Za-z])/), e = m.index + m[0].length;
    const span = html.slice(s, e); if (span.includes('>')) s += span.lastIndexOf('>') + 1;
    while (s < e && /\s/.test(html[s])) s++;
    const tip = `Graetz, Geschichte der Juden, ${g.label} – Seitenzählung der Ausgabe auf zeno.org; die zitierte Auflage kann abweichen`;
    out += html.slice(i, s) + `<a class="aref" data-sref="${esc(g.ref)}" title="${esc(tip)}">` + html.slice(s, e) + '</a>';
    i = e;
  }
  return i ? out + html.slice(i) : html;
}
// ---------- Kommentar „Urim“: Stellen ohne Buchnamen gehören zum kommentierten Buch ----------
// „9,15“, „V. 4“, „V. 5–6 und 8“, „Kap. 11“, dazu Fortsetzungen („Dtn 20,10; 7,2“, „Ex 3,5.9“) und ganze Kapitel („Num 20“).
// home: „Joshua 2“, „Joshua 2:5“ oder der Titel des Kommentars mit Stelle („Urim (KI-Entwurf) on Joshua 2:5“)
let HOME = null;
const homeOf = s => { const m = /^(?:Urim .*? on )?(.+?) (\d+)(?::\d+(?:[-–]\d+)?)?$/.exec(String(s || '')); return m && VM && VM.valid && VM.valid(m[1] + ' 1:1') ? { b: m[1], c: +m[2] } : null; };
// „bei Jirmejahu (48,45)“, „die Sprüche (24,23)“: das Buch steht als Name davor
const BYNAME = { Jeschajahu: 'Isaiah', Jirmejahu: 'Jeremiah', Jecheskel: 'Ezekiel', Hoschea: 'Hosea', Amos: 'Amos', Micha: 'Micah', Obadja: 'Obadiah', Jona: 'Jonah', Kohelet: 'Ecclesiastes', Ijob: 'Job', Joel: 'Joel', Zefanja: 'Zephaniah', Maleachi: 'Malachi', Nechemja: 'Nehemiah', Esra: 'Ezra', Rut: 'Ruth', Sprüche: 'Proverbs', Sprüchen: 'Proverbs', Psalmen: 'Psalms', Psalm: 'Psalms', Klagelieder: 'Lamentations', Klageliedern: 'Lamentations', Hohelied: 'Song of Songs', Hohelieds: 'Song of Songs', Exodus: 'Exodus', Daniel: 'Daniel', Sacharja: 'Zechariah', Secharja: 'Zechariah' };
const UNIT = /^\s?(?:%|(?:mal|m|km|cm|mm|g|kg|l|ha|v|n|Uhr|Mio)(?![\p{L}])|Meter|Kilomet|Zentimet|Millimet|Millionen|Milliarden|Kilo|Prozent|Liter|Gramm|Hektar|Quadrat|Kubik|Tonnen|Sekel|Ellen|Jahr|Tage|Stunden|Grad|(?:oder|und|bis) (?:etwa |rund |knapp )?\d{1,3}(?:,\d+)? ?(?:(?:cm|km|m)(?![\p{L}])|Meter|Kilomet|Zentimet|Liter|Gramm|Tonnen))/u; // auch „1,2 oder 3,6 Liter“
// Großgeschriebenes Wort davor: Titel eines anderen Werks („Sota 7,3“, „Bereschit Rabba 1,4“) – außer am Satzanfang üblichen Wörtern
const LEADIN = new Set('In Nach Zu Von Auch Schon Erst Ab Seit Siehe Vers Verse Versen Kap Kapitel Bei Mit Und Vgl Dass Wie Aus An Auf Bis Für Gegen Ohne Um Vor Über Unter Durch Nur Noch Nicht So Denn Aber Oder Weil Wenn Wo Während Wegen Zwischen Sogar Selbst Gerade Ebenso Genau Ähnlich Anders Dagegen Dort Hier Dann Später Früher Zuerst Zuletzt Zudem Dazu Im Am Zum Zur Vom Beim Laut Gemeint Ist Die Der Das Dem Den Einmal Zweimal Wieder Etwa Heißt Steht Sagt Lies Ankündigung Ankündigungen Befehl Vorlage Bericht Erfüllung Parallele Parallelen Rückblick Verweis Gesetz Gesetze Rahmen Abschnitt Abschnitte Stelle Stellen Vergleiche Gebot Gebote Verbot Weder Warum Damit Sarna Fröschen Brunnen Tages Osten Hat Wer Was Kalender Drohung Kinderopfer Friedensangebot Hauptstelle'.split(' '));
const BKRE = new RegExp('(?<![\\p{L}\\d])(' + LAT.join('|') + ')\\.?\\s$', 'iu');
const aTag = (ref, txt) => `<a class="aref" data-sref="${esc(ref)}" title="${esc(ref)}">${txt}</a>`;
const vlist = (b, c, s) => s.replace(/(\d{1,3})(b?)(?:(\s?[–-]\s?)(\d{1,3})(b?))?/g, (x, v, h, d, w) => { const r = `${b} ${c}:${v}`; return VM.valid(r) ? aTag(r + (w && +w > +v && VM.valid(`${b} ${c}:${w}`) ? '-' + w : ''), x) : x; });
// Fortsetzungen nach einer verlinkten Stelle: „Kap. 13 und 14“, „Ps 78 und 105“, „Dtn 7; 20“ sind Kapitel; „V. 3; 31“, „Lev 23,6 und 34“ sind Verse, „12,10–20; 20“ wieder ein Kapitel
const TAIL = /(<a class="aref" data-sref="([^":]+) (\d+):\d+(?:-\d+)?"[^>]*>([^<]*)<\/a>)((?:(?:; |, | und | oder |[–-])\d{1,3}(?:[–-]\d{1,3})?(?![\d%]|[,.:–-]\d|\. \p{Ll}))+)(?= [\p{Ll}(]|[).;,:?!]|$)/gu;
function tails(html, H) {
  return html.replace(TAIL, (all, a, b, c, txt, t, at, full) => {
    if (!VM.valid(b + ' 1:1')) return all;
    const rest = full.slice(at + all.length); if (/^ (?:mal|bis \d|v\.|n\.|km|cm|m|g)(?![\p{L}])/u.test(rest) || /^\. (?:Jh|Jahr|Tag|Monat|Dynastie|und \d+\. )/.test(rest)) return all;
    const chap = !/,|V/.test(txt) && /[\p{L}]/u.test(txt); if (chap && !H.whole) return all;
    let isChap = chap;
    return a + t.replace(/(; |, | und | oder |[–-])(\d{1,3})([–-]\d{1,3})?/g, (x, sep, n, w) => {
      if (/^[–-]$/.test(sep)) return x; // Bereich gehört zur Zahl davor
      if (sep === '; ' && !chap && !/^V/.test(txt)) isChap = true;
      const r = isChap ? `${b} ${n}:1` : `${b} ${c}:${n}`; if (!VM.valid(r) || (isChap && !H.whole)) return x;
      return sep + aTag(isChap ? r : r + (w && VM.valid(`${b} ${c}:${w.slice(1)}`) ? w.replace('–', '-') : ''), n + (w || ''));
    });
  });
}
function ownRefs(html, H) {
  html = html.replace(/<a class="aref" data-sref="([^"]+) (\d+:\d+)(?:-\d+)?"[^>]*>([^<]*)<\/a>/g, (x, b, cv, t) => VM.valid(b + ' 1:1') && !VM.valid(`${b} ${cv}`) ? t : x); // „Ps 105, 96 und 106“: keine Stelle
  let inA = 0, prev = '', pc = '', gap = '', skip = false, keep = ''; // prev, pc: Buch und Kapitel der letzten Stelle; gap: Text seither (ohne Tags); skip: die letzte Stelle gehörte zu einem anderen Werk
  const chain = () => /^\s*(?:[;,–-]|und|oder|sowie|bis|u\.)?\s*$/.test(gap) && gap !== '';
  const RE = /(?<![\p{L}\d.,:])(?:(V\.|Verse?n?|Vv\.)\s?(\d{1,3}b?(?:\s?[–-]\s?\d{1,3}b?)?(?:(?:, | und |\.)\d{1,3}b?(?!,?\d|\.? (?:Jahr|Jh|Monat|Tag))(?:\s?[–-]\s?\d{1,3}b?)?)*)(?!,\d)|(Kap\.|Kapiteln?)\s?(\d{1,3})(?:\s?[–-]\s?\d{1,3})?(?!\d|,\d| (?:Sam|Kön|Chr)(?![\p{L}]))|(\d{1,3}),(\d{1,3})(b?)(?:(\s?[–-]\s?)(\d{1,3})(?![\d]*,\d)(b?))?((?:\.\d{1,3}(?:[–-]\d{1,3})?(?!\d))*)(?![\d,]\d))/gu;
  return html.split(/(<[^>]*>)/).map(p => {
    if (p.startsWith('<')) {
      if (/^<a[\s>]/i.test(p)) { inA++; const r = /data-sref="([^"]+) (\d+):[^"]*"/.exec(p); if (r) { prev = r[1]; pc = r[2]; skip = !VM.valid(prev + ' 1:1'); } gap = ''; }
      else if (/^<\/a>/i.test(p)) { inA = Math.max(0, inA - 1); gap = ''; }
      return p;
    }
    if (inA) return p;
    // ganze Kapitel mit Buchnamen: „Num 20“, „Ps 78“ (nur geläufige Kürzel dieses Kommentars)
    if (prev && pc && !gap && /^\.\d/.test(p)) p = p.replace(/^(?:\.\d{1,3}(?:[–-]\d{1,3})?(?![\d,]))+/, x => { const y = vlist(prev, pc, x); return y; }), p = p.includes('<a') ? (keep = p.slice(0, p.lastIndexOf('</a>') + 4), p.slice(keep.length)) : p; // „Ex 3,5.9“
    let out = keep, i = 0, m; keep = ''; const push = (s, e, h) => { out += p.slice(i, s) + h; i = e; };
    const all = [];
    const BK = /(?<![\p{L}\d])((?:[12] )?(?:Gen|Ex|Lev|Num|Dtn|Jos|Ri|Rut|Sam|Kön|Jes|Jer|Ez|Hos|Joel|Jona|Am|Mi|Nah|Hab|Zef|Hag|Sach|Mal|Ps|Psalm(?:en)?|Spr|Ijob|Hld|Klgl|Koh|Est|Dan|Esr|Neh|Chr)) (\d{1,3})(?:\s?[–-]\s?\d{1,3})?(?![\d]|[,:]\d)/gu, OB = /(?<![\p{L}\d])Obd? (?:1,)?(\d{1,2})(?:[–-](\d{1,2}))?((?:\.\d{1,2}(?:[–-]\d{1,2})?)*)(?!\d|,\d)/gu; // Obadja hat nur ein Kapitel
    while ((m = BK.exec(p))) { const t = titleOf(m[1]); if (t && VM.valid(`${t} ${m[2]}:1`)) all.push({ s: m.index, e: m.index + m[0].length, k: 'b', t, c: m[2], x: m[0] }); }
    while ((m = OB.exec(p))) if (VM.valid(`Obadiah 1:${m[1]}`)) all.push({ s: m.index, e: m.index + m[0].length, k: 'o', r: `Obadiah 1:${m[1]}${m[2] ? '-' + m[2] : ''}`, x: m[0].slice(0, m[0].length - m[3].length), t: m[3] });
    RE.lastIndex = 0; while ((m = RE.exec(p))) all.push({ s: m.index, e: m.index + m[0].length, m, x: m[0] });
    all.sort((a, b) => a.s - b.s);
    for (const a of all) {
      if (a.s < i) continue;
      gap += p.slice(i, a.s); const g = gap, link = chain();
      if (a.k === 'o') { push(a.s, a.e, aTag(a.r, a.x) + vlist('Obadiah', 1, a.t)); prev = 'Obadiah'; pc = '1'; skip = false; gap = ''; continue; }
      if (a.k) { push(a.s, a.e, H.whole ? aTag(`${a.t} ${a.c}:1`, a.x) : a.x); prev = a.t; skip = false; gap = ''; continue; }
      m = a.m;
      if (m[1]) { if (/(?:Hammurabi|Zeile|Psalm|Ps)\s*$/.test(g)) continue; const pre = a.x.slice(0, a.x.length - m[2].length), L = vlist(H.b, H.c, m[2]); push(a.s, a.e, L.startsWith('<a') ? L.replace('>', '>' + pre) : pre + L); prev = H.b; skip = false; gap = ''; continue; }
      if (m[3]) { if (/(?:Traktat|Avot|Tosefta|Talmud|Altertümer|Acht Kapitel|Elijahu|Rabbati|Elieser|Buch \d+)[^.;()]{0,20}[(,]?\s*$/.test(g)) continue; const r = `${H.b} ${m[4]}:1`; if (VM.valid(r)) { push(a.s, a.e, H.whole ? aTag(r, a.x) : a.x); prev = ''; gap = ''; } continue; }
      const w = /([\p{L}ʿʾ’-]+)[.,]?\s*[("„]?\s*$/u.exec(g), after = p.slice(a.e);
      if (UNIT.test(after) || /\d\s?(?:mal|zu|:)\s?$/.test(g)) { gap = a.x; push(a.s, a.e, a.x); continue; }
      let b = H.b; const nb = w && Object.hasOwn(BYNAME, w[1]) && /[\p{L}]\s\(?$/u.test(g) ? BYNAME[w[1]] : '';
      if (nb && VM.valid(`${nb} ${m[5]}:${m[6]}`)) b = nb; else
      if (link) { if (skip) { push(a.s, a.e, a.x); gap = ''; continue; } if (prev) b = prev; }
      else if (w && /[\p{L}]\s?$/u.test(g) && /^\p{Lu}/u.test(w[1]) && !LEADIN.has(w[1]) || /(?:Altertümer|Krieg|Mischna|Talmud|Tosefta|Midrasch)[^;.()]{0,12}$/.test(g)) { skip = true; prev = ''; gap = ''; push(a.s, a.e, a.x); continue; }
      if (!VM.valid(`${b} ${m[5]}:${m[6]}`) && b !== H.b) b = H.b;
      const r = `${b} ${m[5]}:${m[6]}`; if (!VM.valid(r)) { gap = a.x; push(a.s, a.e, a.x); continue; }
      const tail = m[11] || '', headTxt = a.x.slice(0, a.x.length - tail.length), end = m[9] && +m[9] > +m[6] && VM.valid(`${b} ${m[5]}:${m[9]}`) ? '-' + m[9] : '';
      push(a.s, a.e, aTag(r + end, headTxt) + vlist(b, m[5], tail)); prev = b; skip = false; gap = '';
    }
    gap += p.slice(i);
    return out + p.slice(i);
  }).join('');
}
// html: Zellen-HTML. Tags bleiben unverändert; in Textstücken außerhalb von <a> werden Stellenangaben verlinkt.
function link(html, st) {
  st = st || { last: '' };
  WORK = st.work || ''; HOME = st.home ? homeOf(st.home) : null; if (HOME) HOME.whole = st.chapters !== false; // chapters: false – ganze Kapitel („Num 20“, „Kap. 11“) nicht verlinken (Verknüpfungen, tools/ownlinks)
  if (!html || !/[\d׳״א-ת]/.test(html)) return html;
  html = graetz(String(html));
  const parts = String(html).split(/(<[^>]*>)/);
  let inA = 0, out = '', tail = '';
  for (const p of parts) {
    if (p.startsWith('<')) {
      if (/^<a[\s>]/i.test(p)) inA++; else if (/^<\/a>/i.test(p)) inA = Math.max(0, inA - 1);
      out += p;
    } else { CTX = tail; out += inA ? p : linkText(p, st); tail = (tail + p).slice(-40); }
  }
  CTX = '';
  if (HOME) { out = tails(ownRefs(out, HOME), HOME); HOME = null; }
  return out;
}
const tractate = s => { const t = TRK[nk(s)]; return t ? { title: t[0], bavli: !!t[1], yer: !!t[2] } : null; }; // Traktat-Kürzel (z. B. „Sabb“) -> Sefaria-Titel
// nur die Mischna-Angaben ohne „M“ verlinken (für Wörterbücher, deren Stellen beim Bauen fest eingetragen werden): Klasse und Attribut wie dort üblich
function linkMishna(html, cls = 'dsrc', opt) {
  let inA = 0, tail = '';
  return String(html).split(/(<[^>]*>)/).map(p => {
    if (p.startsWith('<')) { if (/^<a[\s>]/i.test(p)) inA++; else if (/^<\/a>/i.test(p)) inA = Math.max(0, inA - 1); return p; }
    const ctx = tail; tail = (tail + p).slice(-40);
    if (inA || !/\d/.test(p)) return p;
    const ms = []; CTX = ctx; mishnaPlain(p, ms, opt); midrash(p, ms); jalkut(p, ms); CTX = ''; if (!ms.length) return p;
    ms.sort((a, b) => a.s - b.s); let out = '', i = 0;
    for (const x of ms) { if (x.s < i) continue; out += p.slice(i, x.s) + `<a class="${cls}" data-sref="${esc(x.ref)}">` + p.slice(x.s, x.e) + '</a>'; i = x.e; }
    return out + p.slice(i);
  }).join('');
}
const api = { link, gem, titleOf, tractate, RN, linkMishna };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.AutoRef = api;
})();
