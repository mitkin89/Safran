// Dinge im Text: Bedeutungskategorien des Semantic Dictionary of Biblical Hebrew (SDBH) je Wort, aus MACULA Hebrew / MARBLE (CC BY-SA 4.0).
// Daten: domains/<Buch>.js und domains/labels.js (tools/macula-domains/build.py). Personen und Gottheiten stehen im Fach „Personen“,
// hier Tiere, Pflanzen, Erzeugnisse, Landschaft, Bauten und Stoffe sowie Namen von Orten, Landformen, Gewässern, Völkern u. a. Die deutschen Namen der Kategorien sind Bedienbezeichnungen
// für die englischen SDBH-Namen; der englische Name steht jeweils als Hinweis daneben.
window.LibraryThings = (() => {
  'use strict';
  const DE = {
    '001': 'Dinge', '001001': 'Wesen', '001001001': 'Gottheiten', '001001002': 'Lebewesen', '001001002001': 'Tiere', '001001002001001': 'Wildtiere',
    '001001002001002': 'Haustiere', '001001002001003': 'Kleintiere', '001001002001004': 'Wassertiere', '001001002001005': 'Vögel', '001001002001006': 'Gewimmel',
    '001001002002': 'Geister', '001001002003': 'Menschen', '001002': 'Körperteile', '001003': 'Pflanzenwelt', '001003001': 'Pflanzen', '001003002': 'Bäume',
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
    if (window.SDBH_DOM && window.SDBH_DOM[book]) return Promise.resolve(window.SDBH_DOM[book]);
    if (!loading.has(book)) loading.set(book, window.loadScript('domains/' + book + '.js', () => window.SDBH_DOM && window.SDBH_DOM[book]).then(() => (window.SDBH_DOM && window.SDBH_DOM[book]) || null, () => null));
    return loading.get(book);
  }
  const name = code => { const L = window.SDBH_LABELS || {}; return { de: (window.I18N && window.I18N.lang === 'de' && DE[code]) || L[code] || code, en: L[code] || code }; };
  const isPeople = code => PEOPLE.some(p => code.startsWith(p));
  // OSHB-Schlüssel aus MACULAs Strong-Nummer („0929“ -> „929“, „2416c“ -> „2416 c“)
  const lemmaKey = strong => { const m = /^0*(\d+)([a-z]?)$/.exec(String(strong || '')); if (!m) return null; const L = window.OSHB_LEMMAS || {}; const k = m[1] + (m[2] ? ' ' + m[2] : ''); return L[k] ? k : L[m[1]] ? m[1] : Object.keys(L).find(x => x.split(' ')[0] === m[1]) || null; };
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
  // alle Stellen einer Kategorie (mit Unterkategorien) im Tanach: [{book, chap, verse, index, strong, code}]
  async function search(code, onProgress) {
    const out = []; let done = 0;
    const all = await Promise.all(BOOKS.map(b => load(b).then(D => { if (onProgress) onProgress(++done, BOOKS.length); return D; }))); // parallel laden
    for (const [k, book] of BOOKS.entries()) {
      const D = all[k]; if (!D) continue;
      const hit = new Set(D.codes.map((c, i) => c.startsWith(code) ? i : -1).filter(i => i >= 0)); if (!hit.size) continue;
      for (const [chap, words] of Object.entries(D.ch)) for (const [vi, list] of Object.entries(words)) {
        const c = list.slice(0, -1).find(i => hit.has(i)); if (c == null) continue;
        const [verse, index] = vi.split(':').map(Number);
        out.push({ book, chap: +chap, verse, index, strong: list[list.length - 1], code: D.codes[c] });
      }
    }
    return out.sort((a, b) => BOOKS.indexOf(a.book) - BOOKS.indexOf(b.book) || a.chap - b.chap || a.verse - b.verse || a.index - b.index);
  }
  // Wörter einer Kategorie in einem Kapitel (für die Markierung nach einem Sprung)
  async function positions(book, chap, code) {
    const D = await load(book); if (!D) return [];
    const out = []; for (const [vi, list] of Object.entries(D.ch[String(chap)] || {})) if (list.slice(0, -1).some(i => D.codes[i].startsWith(code))) { const [v, i] = vi.split(':').map(Number); out.push([v, i, 'n']); }
    return out;
  }
  const codes = () => Object.keys(window.SDBH_LABELS || DE).filter(c => !isPeople(c) && !['001', '001001', '003', '003001'].includes(c));
  return { load, loadLabels, name, inChapter, search, positions, lemmaKey, codes, BOOKS, DE };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryThings;
