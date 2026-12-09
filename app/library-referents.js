// Bezüge im hebräischen Text (MACULA Hebrew, CC BY 4.0): worauf ein Pronomen, ein Suffix oder das Subjekt eines Verbs verweist.
// Daten: referents/<Buch>.js (tools/macula-referents/build.py), nur für Westminster-Wörter in genau ausgerichteten Versen.
// Jede Gruppe fasst zusammen, was dasselbe meint (Name, „er“, „sein“, „ich“ in seiner Rede, die Verbformen).
window.LibraryReferents = (() => {
  'use strict';
  const loading = new Map();
  const KIND = { p: 'Pronomen/Suffix', s: 'Subjekt des Verbs', n: 'genannt' };
  function load(book) {
    if (window.MACULA_REF && window.MACULA_REF[book]) return Promise.resolve(window.MACULA_REF[book]);
    if (!loading.has(book)) loading.set(book, window.loadScript('referents/' + book + '.js', () => window.MACULA_REF && window.MACULA_REF[book]).then(() => (window.MACULA_REF && window.MACULA_REF[book]) || null, () => null));
    return loading.get(book);
  }
  // Bezeichnung einer Gruppe: hebräische Form und Glosse aus den OSHB-Lemmata (deutsch, sonst englisch)
  function label(D, g) {
    const [strong, he] = D.labels[g] || ['', ''];
    const L = window.OSHB_LEMMAS, l = L && (L[String(parseInt(strong, 10))] || L[String(strong).replace(/^0+/, '')]);
    const gloss = l ? ((window.I18N && window.I18N.lang === 'de' && l[2]) || l[1] || '') : '';
    return { he, gloss };
  }
  // Wörter einer Gruppe im Kapitel: [[vers, index, art], …]
  function members(D, chap, g) {
    const out = [], ch = D.ch[String(chap)] || {};
    for (const [k, list] of Object.entries(ch)) for (const [gg, kind] of list) if (gg === g) { const [v, i] = k.split(':').map(Number); out.push([v, i, kind]); }
    return out;
  }
  const at = (D, chap, verse, index) => ((D.ch[String(chap)] || {})[verse + ':' + index] || []);

  // Markierung im Leser: alle Wörter einer Gruppe im offenen Kapitel; bleibt beim Neuaufbau des Textes erhalten
  function create({ root, context, westminsterWords }) {
    let state = null, frame = 0;
    const bar = document.createElement('div'); bar.id = 'refMarkStatus'; bar.hidden = true;
    const text = document.createElement('span'); text.setAttribute('role', 'status');
    const close = document.createElement('button'); close.type = 'button'; close.textContent = '✕'; close.setAttribute('aria-label', I18N.t('Bezüge nicht mehr markieren')); close.onclick = () => clear();
    bar.append(text, close); document.body.appendChild(bar);
    function sync() {
      frame = 0;
      root.querySelectorAll('.w.ref-mark').forEach(w => { w.classList.remove('ref-mark'); delete w.dataset.refKind; });
      const c = context();
      if (state && (!c || c.book !== state.book || String(c.chap) !== String(state.chap))) state = null;
      let n = 0;
      if (state) {
        const byVerse = new Map();
        for (const [v, i, kind] of state.members) { if (!byVerse.has(v)) byVerse.set(v, []); byVerse.get(v).push([i, kind]); }
        for (const row of root.querySelectorAll('.row[data-l]')) {
          const list = byVerse.get(+row.dataset.l); if (!list) continue;
          for (const words of westminsterWords(row)) for (const [i, kind] of list) { const w = words[i]; if (w) { w.classList.add('ref-mark'); w.dataset.refKind = kind; n++; } }
        }
      }
      bar.hidden = !state;
      if (state) {
        const title = document.createElement('bdi'); title.textContent = state.title; // hebräischer Name: eigene Schreibrichtung
        text.replaceChildren(...I18N.t(state.g == null ? '{} · {} Stellen im Kapitel' : '{} · {} Stellen im Kapitel, die dasselbe meinen', '\u0000', n).split('\u0000').flatMap((x, k) => k ? [title, x] : [x])); bar.style.left = Math.max(8, root.getBoundingClientRect().left + 8) + 'px';
        const other = document.getElementById('passageMarkStatus'); // Markierung der Statistik: darüber stehen statt darauf
        bar.style.bottom = other && !other.hidden && other.offsetHeight ? (other.getBoundingClientRect().height + 20) + 'px' : '';
      }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    function clear() { state = null; sync(); }
    async function mark(book, chap, g) {
      const D = await load(book); if (!D) return 0;
      const l = label(D, g);
      state = { book, chap: String(chap), g, members: members(D, chap, g), title: l.he + (l.gloss ? ' ' + l.gloss : '') };
      sync(); return state.members.length;
    }
    // beliebige Wörter markieren (Dinge einer Kategorie, ein Lemma): members [[vers, index, art], …]
    function markList(book, chap, title, list) { state = { book, chap: String(chap), g: null, members: list, title }; sync(); return list.length; }
    new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
    return { mark, markList, clear, sync, active: () => state && { book: state.book, chap: state.chap, g: state.g } };
  }
  // ein Markierer für die ganze App (Wort-Popup, Überblick „Alles zu dieser Stelle“)
  let sharedMarker = null;
  const shared = opts => sharedMarker || (sharedMarker = create(opts));
  // Gruppe einer Person im Kapitel: die größte Gruppe, deren Bezeichnung diese Strong-Nummer trägt
  function groupForStrong(D, chap, strong) {
    const n = parseInt(strong, 10), count = new Map();
    for (const list of Object.values(D.ch[String(chap)] || {})) for (const [g] of list) if (parseInt((D.labels[g] || [])[0], 10) === n) count.set(g, (count.get(g) || 0) + 1);
    let best = null, bestN = 0; for (const [g, k] of count) if (k > bestN) { best = g; bestN = k; }
    return best;
  }
  return { load, label, members, at, create, shared, groupForStrong, KIND };
})();
if (typeof module !== 'undefined') module.exports = window.LibraryReferents;
