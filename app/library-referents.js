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

  // Markierung im Leser: alle Wörter einer Gruppe im offenen Kapitel; bleibt beim Neuaufbau des Textes erhalten.
  // Bis zu drei Einträge zugleich (⇧-Klick fügt hinzu), jeder in eigener Farbe; die Leiste unten nennt sie, springt mit ▲▼
  // von Vers zu Vers (bei mehreren wahlweise nur Verse mit allen) und bietet die Aktionen des zuletzt gewählten Eintrags.
  const MAX = 3;
  function create({ root, context, westminsterWords }) {
    let entries = [], book = null, chap = null, frame = 0, pos = -1, both = false, jumpNext = false;
    const bar = document.createElement('div'); bar.id = 'refMarkStatus'; bar.hidden = true;
    document.body.appendChild(bar);
    const T = s => (window.I18N ? window.I18N.t(s) : s);
    const rows = () => { // markierte Verse in Leserichtung; bei „gemeinsam“ nur Verse mit allen Einträgen
      const out = [];
      for (const row of root.querySelectorAll('.row[data-l]')) {
        const slots = new Set([...row.querySelectorAll('.w.ref-mark')].map(w => w.dataset.refSlot));
        if (slots.size && (!both || entries.length < 2 || slots.size === entries.length)) out.push(row);
      }
      return out;
    };
    function go(k) {
      const rs = rows(); if (!rs.length) { pos = -1; render(rs); return; }
      pos = ((k % rs.length) + rs.length) % rs.length; const row = rs[pos];
      row.scrollIntoView({ block: 'center', behavior: 'auto' }); row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 900);
      render(rs);
    }
    function render(rs) {
      bar.hidden = !entries.length; if (!entries.length) return;
      const n = rs.length, last = entries[entries.length - 1];
      bar.replaceChildren();
      const names = document.createElement('span'); names.className = 'rmNames'; names.setAttribute('role', 'status');
      entries.forEach((e, k) => {
        const chip = document.createElement('span'); chip.className = 'rmE'; chip.dataset.slot = e.slot;
        const t = document.createElement('bdi'); t.textContent = e.title; chip.append(t);
        if (entries.length > 1) { const x = document.createElement('button'); x.type = 'button'; x.className = 'rmDrop'; x.textContent = '×'; x.title = T('Diesen Eintrag nicht mehr markieren'); x.onclick = () => drop(k); chip.append(x); }
        names.append(chip);
      });
      bar.append(names);
      const cnt = document.createElement('span'); cnt.className = 'rmCnt';
      cnt.textContent = n ? (pos >= 0 ? (pos + 1) + '/' + n : String(n)) + ' ' + T(n === 1 ? 'Vers' : 'Verse') : T('keine Verse');
      const btn = (txt, title, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.title = title; b.onclick = fn; return b; };
      bar.append(btn('▲', T('Vorheriger Vers'), 'rmPrev', () => go(pos < 0 ? -1 : pos - 1)), cnt, btn('▼', T('Nächster Vers'), 'rmNext', () => go(pos + 1)));
      if (entries.length > 1) { const b = btn(T('nur gemeinsame'), T('Nur Verse, in denen alle markierten Einträge vorkommen'), 'rmBoth', () => { both = !both; pos = -1; schedule(); }); b.setAttribute('aria-pressed', String(both)); bar.append(b); }
      for (const a of last.actions || []) bar.append(btn(a.label, a.title || a.label, 'rmAct', a.run));
      bar.append(btn('✕', T('Bezüge nicht mehr markieren'), 'rmClear', () => clear()));
      bar.style.left = Math.max(8, root.getBoundingClientRect().left + 8) + 'px';
      const other = document.getElementById('passageMarkStatus'); // Markierung der Statistik: darüber stehen statt darauf
      bar.style.bottom = other && !other.hidden && other.offsetHeight ? (other.getBoundingClientRect().height + 20) + 'px' : '';
    }
    function sync() {
      frame = 0;
      root.querySelectorAll('.w.ref-mark').forEach(w => { w.classList.remove('ref-mark'); delete w.dataset.refKind; delete w.dataset.refSlot; });
      const c = context();
      if (entries.length && (!c || c.book !== book || String(c.chap) !== String(chap))) { entries = []; pos = -1; }
      if (entries.length) {
        for (const row of root.querySelectorAll('.row[data-l]')) {
          const v = +row.dataset.l;
          for (const e of entries) { const list = e.byVerse.get(v); if (!list) continue;
            for (const words of westminsterWords(row)) for (const [i, kind] of list) { const w = words[i]; if (w && !w.classList.contains('ref-mark')) { w.classList.add('ref-mark'); w.dataset.refKind = kind; w.dataset.refSlot = e.slot; } } }
        }
      }
      if (jumpNext && entries.length) { jumpNext = false; go(0); return; }
      render(entries.length ? rows() : []);
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    function clear() { entries = []; pos = -1; both = false; sync(); }
    function drop(k) { entries.splice(k, 1); pos = -1; if (entries.length < 2) both = false; sync(); }
    // add: zu den bestehenden Einträgen (⇧-Klick), sonst ersetzen; derselbe Titel wird nicht doppelt geführt
    function put(bk, ch, title, list, g, opts = {}) {
      if (!opts.add || bk !== book || String(ch) !== String(chap)) entries = [];
      entries = entries.filter(e => e.title !== title);
      if (entries.length >= MAX) entries.shift();
      const used = new Set(entries.map(e => e.slot)), slot = String([0, 1, 2].find(k => !used.has(String(k))));
      const byVerse = new Map(); for (const [v, i, kind] of list) { if (!byVerse.has(v)) byVerse.set(v, []); byVerse.get(v).push([i, kind]); }
      entries.push({ title, g, members: list, byVerse, slot, actions: opts.actions || [] });
      book = bk; chap = String(ch); pos = -1; if (entries.length < 2) both = false; jumpNext = opts.jump !== false;
      sync(); return list.length;
    }
    async function mark(bk, ch, g, opts) {
      const D = await load(bk); if (!D) return 0;
      const l = label(D, g);
      return put(bk, ch, l.he + (l.gloss ? ' ' + l.gloss : ''), members(D, ch, g), g, { jump: false, ...opts });
    }
    // beliebige Wörter markieren (Dinge einer Kategorie, ein Ort): list [[vers, index, art], …]
    function markList(bk, ch, title, list, opts) { return put(bk, ch, title, list, null, { jump: false, ...opts }); }
    new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    const first = () => entries[0];
    return { mark, markList, clear, sync, go, active: () => first() && { book, chap, g: first().g, n: entries.length } };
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
