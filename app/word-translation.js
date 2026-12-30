// Welche Übersetzung zeigen Wortkarte und Formentabelle, solange dort nichts angeklickt ist? Die im Lesetext des Tanach, deutsch oder englisch, die zuletzt gewählte zuerst.
(root => {
  'use strict';
  const KEY = 'wcHaupttext', JPS = 'Tanakh: The Holy Scriptures, published by JPS';
  const read = store => { try { const a = JSON.parse(store.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch { return []; } };
  // shown: [{ title, kind }] nach einer Wahl im Lesetext; neu hinzugekommene Übersetzungen nach vorn. Eine andere Auswahl löst die in der Wortkarte angeklickte Fassung ab.
  // was: Titel, die unmittelbar vor der Wahl im Lesetext standen
  function remember(store, shown, was) {
    const now = [...new Set(shown.map(x => x.title))], before = read(store), prev = was || before;
    if (!now.length || (now.length === prev.length && now.every(t => prev.includes(t)))) return false;
    const next = [...new Set([...now.filter(t => !prev.includes(t)), ...before.filter(t => now.includes(t)), ...now])];
    try { store.setItem(KEY, JSON.stringify(next)); } catch { /* egal */ }
    forget(store);
    return true;
  }
  // In der Wortkarte angeklickte Fassung vergessen; „aus“ (keine Übersetzung unter den Formen) bleibt
  function forget(store) { try { store.removeItem('wcTrSrc'); if (store.getItem('fmTrSrc') !== 'off') store.removeItem('fmTrSrc'); } catch { /* egal */ } }
  // Versionstitel in der Reihenfolge, in der die Wortkarte sie versucht (nicht jede Fassung ist jedem Wort zugeordnet)
  function order(shown, chosen, lang, german) {
    const titles = shown.map(x => x.title), own = shown.filter(x => x.kind === lang).map(x => x.title);
    return [...new Set([...chosen.filter(t => titles.includes(t)), ...own, ...titles, ...chosen, ...(lang === 'de' ? [german, JPS] : [JPS, german])])].filter(Boolean);
  }
  // Bis Ende 2026 merkte sich die Wortkarte auch bloße Ersatzfassungen: einmal aufräumen
  function migrate(store) { try { if (!store.getItem('wcTrSrcNeu')) { store.setItem('wcTrSrcNeu', '1'); forget(store); } } catch { /* egal */ } }
  const api = { read, remember, forget, order, migrate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.WordTranslation = api; migrate(root.localStorage); }
})(typeof window === 'undefined' ? globalThis : window);
