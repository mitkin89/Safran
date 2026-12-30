// Gleichnamige im Wörterbuch auseinanderhalten: aus Treffern der Lexika je Person, Ort oder Sache ein Eintrag mit kurzer Kennzeichnung.
// Die Kennzeichnung ist immer der Zusatz im Stichwort („Sohn des R. Ibi“) oder der Anfang des Artikels selbst („bab. Amoräer der 3. Generation“), nichts Eigenes.
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.DictHomonyme = make(); })(typeof self !== 'undefined' ? self : this, () => {
  'use strict';
  const LEX = new Set(['0a08d56b8c91', '4c0e72b934f4', '400f4b85d271', '81da38b78f57', 'f8c81259efeb']);
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').replace(/[ךםןףץ]/g, c => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c])).replace(/[^\p{L}\d]+/gu, ' ').trim().toLowerCase();
  const text = h => h.replace(/<sup class="dfn">.*?<\/sup>/g, '').replace(/<span class="dnote">.*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(x[\da-f]+|\d+);/gi, (m, c) => String.fromCodePoint(+(c[0] === 'x' ? '0' + c : c))).replace(/&amp;/g, '&').replace(/[\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
  // Klammer am Anfang samt inneren Klammern abtrennen
  function klammer(s) { if (s[0] !== '(' && s[0] !== '[') return ['', s]; let d = 0; for (let i = 0; i < s.length; i++) { if ('(['.includes(s[i])) d++; else if (')]'.includes(s[i]) && !--d) return [s.slice(1, i), s.slice(i + 1)]; } return ['', '']; }
  const ABK = /(?:^|[\s(-])(?:\p{L}{1,3}|\d+|\p{L}*(?:[mnlsr]it|isr|alterth|ns|hebr|arab|aram|griech|bibl|babyl|paläst|palästin|span|franz|ital|poln|russ|rabb|gest|deutsch|österr|jüd|Jhd?ts?|Jahrh|angebl|sogen|bekannt?l|wahrsch|maced|syr|röm|ägypt|türk|holländ|engl|ungar|amerik|niederl|portug|alexandrin))$/u;
  // Anfang eines Satzstücks: bis zum Komma, Semikolon oder Satzende; stufe 2 nimmt das nächste Stück dazu
  function stueck(s, stufe = 1) {
    let n = 0, i = 0; for (; i < s.length; i++) { const c = s[i]; if (c === '(' || c === '[') { const r = klammer(s.slice(i))[1]; if (!r) break; i = s.length - r.length - 1; continue; } if (/[,;:*—]/.test(c) || (c === '.' && /^\.(\s|$)/.test(s.slice(i, i + 2)) && !ABK.test(s.slice(0, i)))) if (++n >= stufe || c === '.') break; }
    let t = s.slice(0, i).replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').replace(/\s+([,;.])/g, '$1').trim(); const max = stufe > 1 ? 90 : 64;
    if (t.length > max) t = t.slice(0, t.lastIndexOf(' ', max)).replace(/[\s,;]+(?:der|die|das|des|dem|den|ein|eine|einer|eines|in|im|am|an|von|vom|und|zur|zum|mit|aus|auf|bei|nach|zu|als|um|für)$/i, '') + ' …';
    return t;
  }
  // Anfänge, die nichts kennzeichnen: andere Schreibungen und ganze Sätze über eine Sache
  const OHNE = /^(?:auch|oder|und|fam|name und|deutlicher|richtiger|vollständig|eigentlich|genannt|siehe|hebr|lat|griech|arab|aram|plur|wörtlich|von|die|das|der|im|in|unter|so|nach|bei|über|mit|wie|es|zu|für|s|vgl)(?:[\s.:,]|$)(?!(?:ältest|jüngst|jünger|älter|erst|zweit|dritt|viert|letzt|größ|berühmt|Sohn|Bruder|Vater|Name|Hasmon|bekannt))|:$/iu;
  // Beschreibung aus dem Artikel; '' = Text geschützt oder nichts Brauchbares
  function beschreibung(html, stufe) {
    const teile = String(html || '').split(/(?=<div class="dl[ "])/).filter(d => d && !/^<div class="dl (?:dl-src|ejg)/.test(d)); if (!teile.length) return '';
    let s = text(teile[0].replace(/^(<div[^>]*>)[\s\u200e]*(?:<b>.*?<\/b>[\s,]*)+/, '$1')).replace(/^[\s,.;:־–-]+/, '').replace(/^[^()]{0,60}\)/, ''), [k, r] = klammer(s); if (k) s = r; s = s.replace(/^[\s,.;:–-]+/, '').replace(/^(?:[\u0590-\u05ff״׳"'\s]+[,.;:]?\s*)+/, '');
    const v = /^s(?:iehe)?\.? (?:a\. |auch )?(?:u\. |unter )?(.+)/.exec(s); if (v && s.length < 160) return k && !/[א-ת]/.test(k) && k.length < 50 ? k.trim() : '→ ' + v[1].replace(/\.$/, '').slice(0, 60).trim();
    const mehr = /^(?:1|I|a)[.)]\s+/.exec(s) || /^[2-9]\.\s/.exec(s); if (mehr) s = s.slice(mehr[0].length);
    const t = stueck(s, stufe); return t.length < 4 || OHNE.test(t) || t === t.toUpperCase() || !/\p{L}{3}/u.test(t) ? '' : t + (mehr ? ' u. a.' : '');
  }
  // results: Treffer des Wörterbuchs; reg(x) = Kennung im Register oder ''. Rückgabe: [{ id, i, items, label, frei }] – label '' heißt: nur geschützte Artikel ohne Zusatz
  function gruppen(results, q, reg) {
    const m = new Map(), nq = norm(q);
    results.forEach((x, i) => { if (!LEX.has(x.dictId) || x.kind !== 'exact' || beschreibung(x.html, 1).startsWith('→')) return; const id = reg(x) || x.dictId + ':' + x.k; (m.get(id) || m.set(id, { id, i, items: [] }).get(id)).items.push(x); });
    const l = [...m.values()]; if (l.length < 2) return [];
    // Nur Gleichnamige: ein Lexikon muss selbst mehrere davon führen, sonst sind es wohl Artikel verschiedener Lexika zur selben Sache
    const je = new Map(); for (const g of l) for (const d of new Set(g.items.map(x => x.dictId))) je.set(d, (je.get(d) || 0) + 1); if (![...je.values()].some(n => n > 1)) return [];
    const kopf = x => String(x.head).split(' · ')[0].trim();
    const label = (g, stufe) => {
      const heads = g.items.map(kopf), zusatz = h => { const c = h.indexOf(','), b = c < 0 ? h : h.slice(0, c); return [norm(b.replace(/\([^)]*\)/g, '')) === nq || norm(b) === nq, c < 0 ? '' : h.slice(c + 1).trim()]; };
      const gleich = heads.map(zusatz), pur = gleich.some(z => z[0] && !z[1]); g.haupt = pur; g.frei = g.items.some(x => !/class="dl ejg/.test(x.html || ''));
      const d = stufe => { for (const x of g.items) { const t = beschreibung(x.html, stufe); if (t) return t; } return ''; };
      if (pur) return d(stufe);
      const z = gleich.find(z => z[0] && z[1]); if (z) return z[1].length > 4 && !g.id.startsWith('d:') ? z[1] : heads[0];
      return /[\s,]/.test(heads[0]) && stufe < 2 ? heads[0] : heads[0] + (d(1) ? ': ' + d(1) : '');
    };
    for (const g of l) g.label = label(g, 1);
    const doppelt = () => { const c = new Map(); for (const g of l) c.set(g.label, (c.get(g.label) || 0) + 1); return l.filter(g => g.label && c.get(g.label) > 1); };
    for (const g of doppelt()) g.neu = label(g, 2) || g.label; for (const g of l) if (g.neu) g.label = g.neu;
    for (const g of doppelt()) g.lex = true; // gleiche Kennzeichnung in mehreren Lexika: Name des Lexikons dazu
    return l.sort((a, b) => b.haupt - a.haupt || a.i - b.i);
  }
  return { gruppen, beschreibung };
});
