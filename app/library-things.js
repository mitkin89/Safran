// Dinge im Text: Bedeutungskategorien des Semantic Dictionary of Biblical Hebrew (SDBH) je Wort, aus MACULA Hebrew / MARBLE (CC BY-SA 4.0).
// Daten: domains/<Buch>.js und domains/labels.js (tools/macula-domains/build.py). Personen und Gottheiten stehen im Fach „Personen“,
// hier Tiere, Pflanzen, Erzeugnisse, Landschaft, Bauten und Stoffe sowie Namen von Orten, Landformen, Gewässern, Völkern u. a. Die deutschen Namen der Kategorien sind Bedienbezeichnungen
// für die englischen SDBH-Namen; der englische Name steht jeweils als Hinweis daneben.
window.LibraryThings = (() => {
  'use strict';
  const HE = {"001": "דברים", "001001": "יצורים", "001001001": "אלילים", "001001002": "גוף", "001001002001": "בעלי חיים", "001001002001001": "חיות בר", "001001002001002": "בהמות בית", "001001002001003": "בעלי חיים קטנים", "001001002001004": "בעלי חיים ימיים", "001001002001005": "עופות", "001001002001006": "שרצים", "001001002002": "רוחות", "001001002003": "בני אדם", "001002": "חלקים", "001003": "עולם הצומח", "001003001": "צמחים", "001003002": "עצים", "001004": "תוצרים", "001004001": "חפצים", "001004001001": "דגלים", "001004001002": "לבוש", "001004001003": "כלים", "001004001004": "חבלים", "001004001005": "כיסויים", "001004001006": "כלי פולחן", "001004001007": "תנורים", "001004001008": "ריהוט", "001004001009": "אבנים טובות", "001004001010": "צלמים", "001004001011": "תכשיטים", "001004001012": "מנורות", "001004001013": "כלי נגינה", "001004001014": "מגילות", "001004001015": "ספינות", "001004001016": "סימנים", "001004001017": "כלי עבודה", "001004001018": "מלכודות", "001004001019": "כלי רכב", "001004001020": "כלי נשק", "001004002": "הפרשות", "001004003": "מזון", "001004003001": "לחם", "001004003002": "תבואה", "001004003003": "מוצרי חלב", "001004003004": "פירות", "001004003005": "יין", "001005": "סביבה", "001005001": "מבנים", "001005001001": "בניינים", "001005001002": "מקומות פולחן", "001005001003": "ביצורים", "001005001004": "מצבות", "001005001005": "נמלים", "001005001006": "בתי סוהר", "001005001007": "דירים", "001005001008": "אוהלים", "001005001009": "קברים", "001005001010": "ערים", "001005001011": "חומות", "001005001012": "בארות ובורות", "001005002": "קרקע", "001005003": "תבליטי שטח", "001005004": "נופים", "001005005": "דרכים", "001005006": "היקום", "001005007": "מים", "001006": "חומרים", "001006001": "אוויר", "001006002": "זפת", "001006003": "אריגים", "001006004": "עננים", "001006005": "עפר", "001006006": "אש", "001006007": "נוזלים", "001006008": "מתכות", "001006009": "מינרלים", "001006010": "צבע", "001006011": "גשם", "001006012": "בורית", "001006013": "תבלינים", "001006014": "רוח", "001006015": "אבן", "001006016": "עץ", "003": "שמות", "003001": "שמות", "003001001": "שמות ספרים", "003001002": "מזלות", "003001003": "שמות מבנים", "003001005": "שמות כתבים", "003001006": "עמים וקבוצות", "003001008": "הרים ותבליטי שטח", "003001009": "לשונות", "003001010": "שמות מקומות", "003001011": "שמות דרכים", "003001013": "שמות זמנים", "003001014": "שמות עצים", "003001015": "שמות מקווי מים"}; // hebräische Namen der Kategorien (Safran)
  const DE = {
    '001': 'Dinge', '001001': 'Wesen', '001001001': 'Gottheiten', '001001002': 'Körper', '001001002001': 'Tiere', '001001002001001': 'Wildtiere',
    '001001002001002': 'Haustiere', '001001002001003': 'Kleintiere', '001001002001004': 'Wassertiere', '001001002001005': 'Vögel', '001001002001006': 'Gewimmel',
    '001001002002': 'Geister', '001001002003': 'Menschen', '001002': 'Teile', '001003': 'Pflanzenwelt', '001003001': 'Pflanzen', '001003002': 'Bäume',
    '001004': 'Erzeugnisse', '001004001': 'Gegenstände', '001004001001': 'Banner', '001004001002': 'Kleidung', '001004001003': 'Gefäße', '001004001004': 'Schnüre',
    '001004001005': 'Decken und Hüllen', '001004001006': 'Kultgegenstände', '001004001007': 'Öfen', '001004001008': 'Einrichtung', '001004001009': 'Edelsteine',
    '001004001010': 'Bilder', '001004001011': 'Schmuck', '001004001012': 'Leuchter', '001004001013': 'Musikinstrumente', '001004001014': 'Schriftrollen',
    '001004001015': 'Schiffe', '001004001016': 'Zeichen', '001004001017': 'Werkzeuge', '001004001018': 'Fallen', '001004001019': 'Fahrzeuge', '001004001020': 'Waffen',
    '001004002': 'Ausscheidungen', '001004003': 'Nahrung', '001004003001': 'Brot', '001004003002': 'Feldfrüchte', '001004003003': 'Milchprodukte', '001004003004': 'Früchte',
    '001004003005': 'Wein', '001005': 'Umgebung', '001005001': 'Bauten', '001005001001': 'Gebäude', '001005001002': 'Kultstätten', '001005001003': 'Befestigungen',
    '001005001004': 'Denkmäler', '001005001005': 'Häfen', '001005001006': 'Gefängnisse', '001005001007': 'Ställe', '001005001008': 'Zelte', '001005001009': 'Gräber',
    '001005001010': 'Städte', '001005001011': 'Mauern', '001005001012': 'Brunnen und Zisternen', '001005002': 'Land', '001005003': 'Geländeformen',
    '001005004': 'Landschaften', '001005005': 'Wege', '001005006': 'Weltall', '001005007': 'Gewässer', '001006': 'Stoffe', '001006001': 'Luft', '001006002': 'Asphalt',
    '001006003': 'Gewebe', '001006004': 'Wolken', '001006005': 'Staub', '001006006': 'Feuer', '001006007': 'Flüssigkeiten', '001006008': 'Metalle', '001006009': 'Mineralien',
    '001006010': 'Farbe', '001006011': 'Regen', '001006012': 'Seife', '001006013': 'Gewürze', '001006014': 'Geist', '001006015': 'Stein', '001006016': 'Holz',
    '003': 'Namen', '003001': 'Namen', '003001001': 'Namen von Büchern', '003001002': 'Sternbilder', '003001003': 'Namen von Bauten', '003001005': 'Namen von Schriften',
    '003001006': 'Völker und Gruppen', '003001008': 'Berge und Landformen', '003001009': 'Sprachen', '003001010': 'Ortsnamen', '003001011': 'Namen von Wegen',
    '003001013': 'Namen von Zeiten', '003001014': 'Namen von Bäumen', '003001015': 'Gewässernamen',
  };
  const PEOPLE = ['001001001', '001001002003']; // Gottheiten und Menschen: Fach „Personen“
  const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'I Chronicles', 'II Chronicles',
    'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
    'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'];
  const loading = new Map();
  const loadLabels = () => window.SDBH_LABELS ? Promise.resolve(window.SDBH_LABELS) : (loading.get('labels') || (loading.set('labels', window.loadScript('domains/labels.js', () => window.SDBH_LABELS).then(() => window.SDBH_LABELS || null, () => null)), loading.get('labels')));
  function load(book) {
    if (window.SDBH_DOM && window.SDBH_DOM[book]) return Promise.resolve(berichtigt(window.SDBH_DOM[book]));
    if (!loading.has(book)) loading.set(book, window.loadScript('domains/' + book + '.js', () => window.SDBH_DOM && window.SDBH_DOM[book]).then(() => berichtigt(window.SDBH_DOM && window.SDBH_DOM[book]) || null, () => null));
    return loading.get(book);
  }
  const name = code => { if (String(code).startsWith('grp:')) { const g = GROUPS.find(x => x[0] === code.slice(4)); const de = g ? g[1] : code; return { de: window.I18N ? I18N.t(de) : de, en: de }; } const L = window.SDBH_LABELS || {}; const lang = window.I18N && window.I18N.lang; return { de: (lang === 'de' && DE[code]) || (lang === 'he' && HE[code]) || L[code] || code, en: L[code] || code }; };
  // Berichtigungen zu SDBH (Lexikonnummern ohne führende Null). KOERPER: Körperteile, die SDBH unter „Menschen“ oder „Tiere“ führt.
  const KOERPER = new Set('600 639 1465 1472 1480 1512 1538 1539 1627 1717 2206 2436 2651 2872 2953 3027 3028 3409 3629 3709 3820 3820a 3821 3824 3825 3894 3930 4578 6447 6856 6936 7166 7361 7926 8270 7699b 193a 4057a 1803a 1460a 451'.split(' '));
  // ANDERS: falsche oder zu grobe Kategorie (Orion unter „Gruppen“, Wein unter „Feldfrüchte“)
  const ANDERS = { 3685: '001005006', 339: '001005002', 1417: '001005003', 670: '003001006', '671a': '003001006', 2967: '003001006', 100: '001003001', 3712: '001003001', 3917: '001001002002', 7700: '001001002002', 913: '001006008', 8392: '001004001015',
    2562: '001004003005', 3196: '001004003005', 3295: '001004003', '3293b': '001004003', 7603: '001004003001', 224: '001004001006', 8550: '001004001006', 8500: '001001002001005', 2467: '001001002001003', 7090: '001001002001003', 2876: '001001002003010', 3768: '001006003' };
  // nur für die Wortkarte: Die Kategorie gilt bloß einzelnen Stellen, oder der Buchstabe der Lexikonnummer meint in MACULA ein anderes Wort als in OSHB
  const KARTE = { '352d': '001003002', '352c': '001001002003006', '6677b': '001004001011', '5158b': '001003002', '5178a': '001006008', '6211b': '001003001', '8577a': '001001002001001', 8179: '001005001', 6010: '001005003', 1709: '001001002001004' };
  // ohne Kategorie in der Wortkarte: Sie träfe weniger als die Hälfte der Belege (Tag: 38 von 2303 „Buch der Chronik“) oder das Wort benennt kein Ding
  const KEINE = new Set('136 187 202 205 216 226 319 446 473 505 561 672 692 794 817 851 898 905 907 996 1065 1162 1242 1281 1293 1322 1347 1353 1369 1446 1473 1488 1530 1730 1800 1864 1892 1926 2012 2142 2282 2341 2351 2377 2384 2428 2429 2555 2696 2757 2803 2898 2942 2964 2992 3092 3117 3148 3157 3199 3232 3258 3289 3309 3316 3335 3336 3344 3519 3603 3605 3643 3908 4109 4161 4174 4186 4194 4341 4347 4363 4395 4421 4503 4525 4570 4583 4601 4692 4762 4800 4878 4941 4960 4974 5032 5048 5145 5305 5462 5658 5797 5820 5964 6063 6085 6108 6116 6184 6343 6391 6780 6822 6843 6944 6967 7019 7075 7095 7210 7225 7379 7588 7639 7854 8416 8426 8441 8646 2859b 7227a 2131b 6862b 657a 3724a 310a 7110a 8077a 5798a 2764a 219a 4060a 3499a 1719a 1430a 8649b 5713b 3733b 2721b 4686b 3581b 2742a 5315 7307 7308 6471 1331 5332 1707 5040 2049 4645 4943 5657 5659 7137 2223 7907 3244 4215 7722a 2667 5708 6169 5621 2303 4163 547 7000 1004a 7347'.split(' '));
  const nrOf = id => String(id || '').replace(/^0+|[\s+]/g, '');
  const KOERPER_CODE = '001001002', vomKoerper = c => c.startsWith('001001002003') || c.startsWith('001001002001') || c === '001002';
  function richtig(id, c) { // Kategorie c an einer Stelle des Wortes id; null: keine
    if (KOERPER.has(id) && vomKoerper(c)) return KOERPER_CODE;
    if (ANDERS[id] && c.startsWith('001')) return ANDERS[id];
    return id === '5315' && c === KOERPER_CODE || (id === '7307' || id === '7308') && c === '001001001' ? null : c; // Seele ist kein Körperteil, Wind und Geist keine Gottheit
  }
  function berichtigt(D) { // einmal je Buch, gleich nach dem Laden
    if (!D || D.berichtigt) return D; D.berichtigt = true; const nr = new Map(D.codes.map((c, i) => [c, i]));
    for (const words of Object.values(D.ch)) for (const k in words) {
      const list = words[k], id = nrOf(list[list.length - 1]); if (!(KOERPER.has(id) || ANDERS[id] || id === '5315' || id === '7307' || id === '7308')) continue;
      const cs = [...new Set(list.slice(0, -1).map(i => richtig(id, D.codes[i])).filter(Boolean))]; if (!cs.length) { delete words[k]; continue; }
      words[k] = [...cs.map(c => { if (!nr.has(c)) { nr.set(c, D.codes.length); D.codes.push(c); } return nr.get(c); }), list[list.length - 1]];
    }
    return D;
  }
  const isPeople = code => PEOPLE.some(p => code.startsWith(p));
  // OSHB-Schlüssel aus MACULAs Strong-Nummer („0929“ -> „929“, „2416c“ -> „2416 c“)
  const lemmaKey = strong => { const m = /^0*(\d+)([a-z]?)$/.exec(String(strong || '')); if (!m) return null; const L = window.OSHB_LEMMAS || {}; const k = m[1] + (m[2] ? ' ' + m[2] : ''); return L[k] ? k : L[m[1]] ? m[1] : L[m[1] + ' a'] ? m[1] + ' a' : null; }; // ohne Buchstaben: nicht raten (der Bau schreibt den passenden Buchstaben dazu)
  // Dinge im Kapitel bzw. Vers: [{code, items:[{strong, key, n, pos:[[v,i]]}]}], Reihenfolge der SDBH-Gliederung
  function inChapter(D, chap, verse) {
    const by = new Map();
    for (const [k, list] of Object.entries(D.ch[String(chap)] || {})) {
      const [v, i] = k.split(':').map(Number); if (verse != null && v !== verse) continue;
      const strong = list[list.length - 1];
      for (const ci of list.slice(0, -1)) {
        const code = D.codes[ci]; if (isPeople(code)) continue;
        if (!by.has(code)) by.set(code, new Map());
        const m = by.get(code); if (!m.has(strong)) m.set(strong, { strong, key: lemmaKey(strong), pos: [] });
        m.get(strong).pos.push([v, i]);
      }
    }
    return [...by].sort((a, b) => a[0].localeCompare(b[0])).map(([code, m]) => ({ code, items: [...m.values()].sort((a, b) => b.pos.length - a.pos.length) }));
  }
  // Obergruppen für den Überblick: feste Reihenfolge; jedes Wort nur einmal, in seiner genauesten Kategorie
  const GROUPS = [
    ['body', 'Körper', c => c === '001001002' || c.startsWith('001004002')],
    ['animals', 'Tiere und Wesen', c => c.startsWith('001001002001') || c.startsWith('001001002002')],
    ['plants', 'Pflanzen', c => c.startsWith('001003')],
    ['food', 'Nahrung', c => c.startsWith('001004003')],
    ['objects', 'Gegenstände', c => c.startsWith('001004001')],
    ['buildings', 'Bauten', c => c.startsWith('001005001')],
    ['land', 'Land und Natur', c => /^00100500[2-7]/.test(c)],
    ['stuff', 'Stoffe', c => c.startsWith('001006')],
    ['other', 'Sonstiges', c => c.startsWith('001') && !isPeople(c)],
  ];
  const NAME_PLACE = ['003001003', '003001008', '003001010', '003001011', '003001015'], NAME_PEOPLE = '003001006';
  // genaueste Kategorie eines Wortes: Codes, die Präfix eines anderen sind, entfallen; dann der längste (bei Gleichstand der erste)
  const finest = cs => cs.filter(c => !cs.some(d => d !== c && d.startsWith(c))).sort((a, b) => b.length - a.length)[0];
  const group = code => GROUPS.find(g => g[2](code));
  // Überblick: {groups:[{id, label, items:[{strong, key, code, pos}]}], peoples:[…], places:[…]}; Namen getrennt (Fach „Personen und Völker“ bzw. „Orte“)
  function overview(D, chap, verse) {
    const by = new Map(), peoples = new Map(), places = new Map();
    const put = (m, strong, code, v, i) => { if (!m.has(strong)) m.set(strong, { strong, key: lemmaKey(strong), code, pos: [] }); m.get(strong).pos.push([v, i]); };
    for (const [k, list] of Object.entries(D.ch[String(chap)] || {})) {
      const [v, i] = k.split(':').map(Number); if (verse != null && v !== verse) continue;
      const strong = list[list.length - 1], cs = list.slice(0, -1).map(ci => D.codes[ci]);
      if (cs.some(c => c.startsWith(NAME_PEOPLE))) { put(peoples, strong, NAME_PEOPLE, v, i); continue; }
      const pl = cs.find(c => NAME_PLACE.some(x => c.startsWith(x))); if (pl) { put(places, strong, pl, v, i); continue; }
      if (cs.some(c => c.startsWith('003'))) continue; // übrige Namen (Zeiten, Sprachen …) nicht unter „Dinge“
      const code = finest(cs.filter(c => !isPeople(c))); if (!code) continue;
      const g = group(code); if (!g) continue;
      if (!by.has(g[0])) by.set(g[0], new Map());
      put(by.get(g[0]), strong, code, v, i);
    }
    const sort = m => [...m.values()].sort((a, b) => b.pos.length - a.pos.length || a.pos[0][0] - b.pos[0][0] || a.pos[0][1] - b.pos[0][1]);
    return { groups: GROUPS.filter(g => by.has(g[0])).map(g => ({ id: g[0], label: g[1], items: sort(by.get(g[0])) })), peoples: sort(peoples), places: sort(places) };
  }
  // Suchschlüssel: SDBH-Code (mit Unterkategorien) oder „grp:<Obergruppe>“
  const matcher = code => { if (String(code).startsWith('grp:')) { const g = GROUPS.find(x => x[0] === code.slice(4)); return c => !!g && g[2](c); } if (code === KOERPER_CODE) return c => c === code; /* sonst kämen alle Tiere und Menschen mit */ return c => c.startsWith(code); };
  // alle Stellen einer Kategorie (mit Unterkategorien) im Tanach: [{book, chap, verse, index, strong, code}]
  async function search(code, onProgress) {
    const out = []; let done = 0;
    const all = await Promise.all(BOOKS.map(b => load(b).then(D => { if (onProgress) onProgress(++done, BOOKS.length); return D; }))); // parallel laden
    for (const [k, book] of BOOKS.entries()) {
      const D = all[k]; if (!D) continue;
      const m = matcher(code), hit = new Set(D.codes.map((c, i) => m(c) ? i : -1).filter(i => i >= 0)); if (!hit.size) continue;
      for (const [chap, words] of Object.entries(D.ch)) for (const [vi, list] of Object.entries(words)) {
        const cs = list.slice(0, -1).filter(i => hit.has(i)).map(i => D.codes[i]); if (!cs.length) continue;
        const [verse, index] = vi.split(':').map(Number), strong = list[list.length - 1];
        out.push({ book, chap: +chap, verse, index, strong, key: lemmaKey(strong), code: finest(cs), codes: cs });
      }
    }
    out.sort((a, b) => BOOKS.indexOf(a.book) - BOOKS.indexOf(b.book) || a.chap - b.chap || a.verse - b.verse || a.index - b.index);
    return out;
  }
  // Namen aufräumen: Reste aus BDB („Kadesch. Vergleiche“, „Najot (vom Rand)“) und offensichtliche Fehler der Glossen
  const NAME_FIX = { '1835': ['Dan', 'Dan'], '5804': ['Gaza', 'Gaza'], '8169': ['Schaalabbin', 'Shaalabbin'] };
  const PLACE_FIX = { '1223': ['Bozra', 'Bozrah'], '1389': ['Gibea', 'Gibeah'] }; // als Ortsname gezählt, sonst „Hürde“ bzw. „Hügel“
  const cleanName = g => String(g || '').replace(/\.\s+(Vergleiche|Siehe( auch)?|Compare|See also)\b.*$/, '').replace(/\s*\((vom|am) Rand\).*$/, '').replace(/\s*\(-([^)]+)\)/, '-$1').trim();
  function lemmaName(key, place = false, lang = 'de') { // [hebräisch, Name] einer OSHB-Grundform
    const l = (window.OSHB_LEMMAS || {})[key] || [], n = String(key || '').split(' ')[0], fix = (place && PLACE_FIX[n]) || NAME_FIX[n];
    return [l[0] || '', fix ? fix[lang === 'de' ? 0 : 1] : cleanName((lang === 'de' && l[2]) || l[1] || '')];
  }
  // Gleicher Name in gleicher Schreibung (hebräisches und aramäisches Lemma, Schreibvarianten): ein Eintrag
  const cons = h => String(h || '').replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
  const mergeKey = (key, place = false) => { if (!key) return ''; const [he, nm] = lemmaName(key, place); return cons(he) + '|' + nm.toLowerCase(); };
  // Wörter einer Kategorie in einem Kapitel (für die Markierung nach einem Sprung)
  async function positions(book, chap, code, strong) { // mit strong: nur dieses Wort
    const D = await load(book); if (!D) return [];
    const want = strong ? new Set(String(strong).split(',')) : null; // auch mehrere Lexikonnummern (zusammengeführte Namen)
    const m = matcher(code), out = []; for (const [vi, list] of Object.entries(D.ch[String(chap)] || {})) if (list.slice(0, -1).some(i => m(D.codes[i])) && (!want || want.has(list[list.length - 1]))) { const [v, i] = vi.split(':').map(Number); out.push([v, i, 'n']); }
    return out;
  }
  // Kategorien eines Wortes (OSHB-Schlüssel „5158 a“, „929“) nach domains/lexicon.js: häufigste zuerst, weitere ab einem Fünftel der Belege
  const loadLexicon = () => window.SDBH_LEXICON ? Promise.resolve(window.SDBH_LEXICON) : (loading.get('lexicon') || (loading.set('lexicon', window.loadScript('domains/lexicon.js', () => window.SDBH_LEXICON).then(() => window.SDBH_LEXICON || null, () => null)), loading.get('lexicon')));
  async function categoriesOf(lemma) {
    const m = /^(\d+)\s*([a-z]?)$/.exec(String(lemma || '').trim()); if (!m) return [];
    const [L] = await Promise.all([loadLexicon(), loadLabels()]); if (!L) return [];
    const n = m[1].padStart(4, '0'), list = L[n + m[2]] || (!m[2] && L[n + 'a']) || L[n] || [], id = m[1] + m[2];
    if (KEINE.has(id)) return [];
    const neu = new Map(); for (const [c, k] of list) { const r = KARTE[id] || richtig(id, c); if (r) neu.set(r, (neu.get(r) || 0) + k); }
    return describeList([...neu].sort((a, b) => b[1] - a[1]));
  }
  // SDBH-Kategorien einer Mischna-/Tosefta-Grundform aus word-card-categories.js: punktierte Grundform nach ihrer Punktierung (sp), sonst s
  const pointing = s => String(s || '').normalize('NFD').replace(/[\u0591-\u05af\u05bc\u05bd\u05bf\u05c0\u05c3-\u05c6]/g, '').replace(/[^\u05b0-\u05bb\u05c1\u05c2\u05c7\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
  let koerperForm = null; // punktierte Grundformen der Körperteile, für Mischna, Tosefta und Talmud
  const istKoerper = head => { if (!window.OSHB_LEMMAS) return false; koerperForm ||= new Set([...KOERPER].map(id => window.OSHB_LEMMAS[id] || window.OSHB_LEMMAS[id.replace(/([a-z])$/, ' $1')]).filter(Boolean).map(l => pointing(l[0]))); return /[\u05b0-\u05bb]/.test(String(head).normalize('NFD')) && koerperForm.has(pointing(head)); };
  const rabbinicSdbh = (w, head) => { const sd = rabbinicRoh(w, head); return sd && istKoerper(head) ? sd.map(([c, n]) => [vomKoerper(c) ? KOERPER_CODE : c, n]) : sd; };
  const rabbinicRoh = (w, head) => !w ? null : /[\u05b0-\u05bb]/.test(String(head).normalize('NFD')) && w.sp ? (w.sp[pointing(head)] || null) : (w.s || null);
  // Hauptkategorie einer Mischna-/Tosefta-Grundform: zuerst die deutschen Wiedergaben an diesen Stellen (codes), dann die der ganzen
  // Mischna (w.r, ab 70 % und drei Belegen), dann Levys Bedeutungsangabe (w.lv), sonst das gleich geschriebene Tanach-Wort; {code, src: 'de' | 'levy' | 'tanach'} oder null
  // eigene Kategorien aus Liebermans Bestimmungen (Tosefta Kifschuta), für die SDBH keine eigene Gruppe hat
  const LB = { 'lb:geraete': 'Geräte und Maschinen', 'lb:wasser': 'Wasserbauten', 'lb:masse': 'Maße und Gewichte', 'lb:muenzen': 'Münzen', 'lb:kosmetik': 'Salben und Duftstoffe', 'lb:heil': 'Heilmittel' };
  const describeCode = code => { if (LB[code]) { const t = window.I18N ? window.I18N.t(LB[code]) : LB[code]; return { code, top: t, fine: '', en: LB[code] }; } return describeList([[code, 1]])[0]; };
  function rabbinicMain(w, head, codes = []) { const m = rabbinicWahl(w, head, codes); return m && ['de', 'tanach'].includes(m.src) && vomKoerper(m.code) && istKoerper(head) ? { ...m, code: KOERPER_CODE } : m; }
  function rabbinicWahl(w, head, codes) {
    if (w?.lb) return { code: w.lb[0][2], src: 'lieberman' }; // Liebermans Bestimmung an der Stelle
    if (w?.ed) return { code: w.ed[0], src: 'editorial' }; // redaktionell eingeordnet (Erklärung bei Mishnat Eretz Yisrael bzw. Lieberman)
    if (w?.gn) return null; // die Kurzbedeutung enthält kein Substantiv: kein Ding
    if (w?.gc) return { code: w.gc, src: 'gloss' }; // Substantiv der Kurzbedeutung
    const maj = (pairs, share, min) => { const tot = pairs.reduce((t, x) => t + x[1], 0), top = [...pairs].sort((a, b) => b[1] - a[1])[0]; return top && top[1] >= min && top[1] >= share * tot ? top[0] : null; };
    // Wiedergaben nur, wenn keine Kurzbedeutung vorliegt: bei Wörtern für Teile und Maße („Rücken“, „Mitte“, „Hälfte“) führen sie in die Irre
    if (!w?.gu) {
    const cnt = new Map(); for (const c of codes) if (c) cnt.set(c, (cnt.get(c) || 0) + 1);
    const tc = cnt.size ? maj([...cnt], 0.6, 1) : null; if (tc) return { code: tc, src: 'de' };
    const rc = w?.r ? maj(w.r, 0.7, 3) : null; if (rc) return { code: rc, src: 'de' };
    }
    if (w?.gu) return null; // Kurzbedeutung ohne Sachwort („Rücken“, „Mitte“, „Saum“): keine Ersatzquellen
    if (w?.lv) return { code: w.lv, src: 'levy' }; // Bedeutungsangabe bei Levy
    if (w?.ja) return { code: w.ja, src: 'jastrow' }; // Bedeutungsangabe bei Jastrow
    if (w?.kc) return { code: w.kc, src: 'krauss' }; // Sachgebiet der Paragraphen, in denen Krauss das Wort bespricht
    const sd = rabbinicSdbh(w, head); return sd ? { code: describeList(sd)[0].code, src: 'tanach' } : null;
  }
  const plantCode = c => String(c).startsWith('001003') || String(c).startsWith('001004003');
  // Sache zu einem Tanach-Lemma (Wort-Popup, Tanach-Wortkarte): SDBH-Kategorien und, aus den Registern zur Mischna/Tosefta
  // (word-card-categories.js), Löws Steckbrief nur bei Pflanzen und Krauss' Fundstellen nur bei gleicher Punktierung
  let skeletons = null; const fold = h => String(h).normalize('NFD').replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
  async function sachInfo(lemma) {
    const lem = (window.OSHB_LEMMAS || {})[lemma]; if (!lem) return null;
    const cats = await categoriesOf(lemma).catch(() => []);
    let W = window.WORD_CARD_CATEGORIES; if (!W && window.loadScript) W = await window.loadScript('word-card-categories.js', () => window.WORD_CARD_CATEGORIES).catch(() => null);
    const k = String(lem[0]).normalize('NFD').replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
    const w = W && W[k], pointOk = !!w && (w.sp ? !!w.sp[pointing(lem[0])] : !!(w.s && cats[0] && String(w.s[0][0]).slice(0, 6) === String(cats[0].code).slice(0, 6))), plant = cats[0] && plantCode(cats[0].code);
    // Krauss' Register führt nur Konsonanten: bei gleich geschriebenen Tanach-Lemmata (דֶּרֶךְ „Weg“ / דָּרַךְ „treten“) ist nicht zu sagen, welches er meint
    //   (Eigennamen zählen nicht: גַּת „Kelter“ neben der Stadt Gat bleibt eindeutig)
    const P = window.OSHB_LEMMA_POS || (window.loadScript && await window.loadScript('oshb-lemma-pos.js', () => window.OSHB_LEMMA_POS).catch(() => null)) || {};
    const homograph = (skeletons ||= Object.entries(window.OSHB_LEMMAS || {}).reduce((m, [id, l]) => { if (P[id]?.[0] === 'Np') return m; const x = fold(l[0]); m.set(x, (m.get(x) || 0) + 1); return m; }, new Map())).get(k) > 1;
    return { he: lem[0], cats, loew: plant && pointOk && w.l && !w.gu && !w.gn ? w.l : null, krauss: pointOk && !homograph && w.k ? w.k : null };
  }
  // [[code, Anzahl], …] → [{code, n, total, top, fine, en}]: häufigste zuerst, weitere ab einem Fünftel der Belege
  function describeList(list) {
    const total = list.reduce((s, x) => s + x[1], 0), lang = window.I18N && window.I18N.lang, T = lang === 'he' ? HE : DE, de = lang === 'de' || lang === 'he', t = x => window.I18N ? window.I18N.t(x) : x;
    return list.filter(([, c], i) => i === 0 || c * 5 >= total).slice(0, 3).map(([code, count]) => {
      let k = code; while (de && k.length > 3 && !T[k]) k = k.slice(0, -3);
      const fine = code === KOERPER_CODE ? '' : de ? T[k] : name(code).en, g = group(code), top = g ? t(g[1]) : lang === 'he' ? (HE[code.slice(0, 6)] || '') : t(DE[code.slice(0, 6)] || '');
      return { code, n: count, total, top, fine: fine === top ? '' : fine, en: name(code).en };
    });
  }
  const codes = () => Object.keys(window.SDBH_LABELS || DE).filter(c => !isPeople(c) && !['001', '001001', '003', '003001'].includes(c));
  return { load, loadLabels, loadLexicon, categoriesOf, berichtigt, describeList, describeCode, LB, rabbinicSdbh, rabbinicMain, plantCode, name, inChapter, overview, finest, search, positions, sachInfo, lemmaKey, lemmaName, cleanName, mergeKey, codes, BOOKS, DE, HE, GROUPS, pointing };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryThings;
