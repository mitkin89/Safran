'use strict';
// Erweiterte Suche: mehrere Wörter in der Nähe, Platzhalter (* und ?), Fuzzy
const R = require('./reader');
const { varianten } = require('./namen-varianten');

const TOK = /[\p{L}\p{N}]+/gu;
const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss');
const HE_PRE = 'והבכלמשד';

function lev(a, b, max) { // Levenshtein-Abstand mit frühem Abbruch
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v); if (v < best) best = v;
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
const maxDist = len => (len <= 3 ? 0 : len <= 6 ? 1 : 2);

function wildcardMatcher(pattern) {
  const chars = [...pattern];
  return word => {
    const letters = [...word];
    let wordIndex = 0, patternIndex = 0, lastStar = -1, starEnd = 0;
    while (wordIndex < letters.length) {
      const char = chars[patternIndex];
      if (char === '*') {
        lastStar = patternIndex++;
        starEnd = wordIndex;
      } else if (char === '?' || char === letters[wordIndex]) {
        wordIndex++;
        patternIndex++;
      } else if (lastStar >= 0) {
        patternIndex = lastStar + 1;
        wordIndex = ++starEnd;
      } else return false;
    }
    while (chars[patternIndex] === '*') patternIndex++;
    return patternIndex === chars.length;
  };
}

function compileTerm(raw, { fuzzy = false, prefix = false, partial = false, names = false } = {}) {
  const t = fold(R.normalize(raw)).trim();
  if (!t) return null;
  const wild = /[*?]/.test(t);
  let test, literal = ''; const auch = names && !wild && !fuzzy ? varianten(t) : []; // andere Schreibweisen des Namens gelten als dasselbe Wort
  if (wild) {
    test = wildcardMatcher(t);
    literal = t.split(/[*?]+/).sort((a, b) => b.length - a.length)[0];
  } else if (fuzzy) {
    const m = maxDist([...t].length);
    test = w => w === t || (m > 0 && lev(w, t, m) <= m);
  } else if (partial) { // „Auch Wortteile“: das Suchwort darf mitten in einem Wort stehen
    test = auch.length ? w => w.includes(t) || auch.includes(w) : w => w.includes(t);
    literal = t;
  } else {
    test = auch.length ? w => w === t || auch.includes(w) : w => w === t;
    literal = t;
  }
  const cands = w => {
    const out = [w];
    if (prefix) for (let i = 1; i <= 3 && i < w.length - 1 && HE_PRE.includes(w[i - 1]); i++) out.push(w.slice(i));
    return out;
  };
  return { raw, test: w => cands(w).some(test), literal: fuzzy && !wild ? '' : literal, auch };
}

// Suchfeld zerlegen: mehrere Wörter = alle müssen (in der Nähe) vorkommen; "…" = genau diese Wortfolge.
// Ergebnis: [{ words: [...], quoted }] – eine Einheit mit mehreren Wörtern ist eine Wortfolge (direkt hintereinander).
// Ein Anführungszeichen mitten im Wort (רש"י) ist kein Begrenzer; solche Wörter werden an der Stelle geteilt und als Wortfolge gesucht,
// weil auch der Text dort in zwei Wörter zerfällt.
const QO = '"“„«»', QC = '"“”»«';
const PHRASE = new RegExp('(^|\\s)[' + QO + '](.+?)[' + QC + '](?=\\s|$)', 'gu');
const QTOK = /[\p{L}\p{N}\p{M}*?]+/gu;
function parseQuery(str) {
  const units = [];
  const toks = s => (R.normalize(s).match(QTOK) || []).filter(w => /[\p{L}\p{N}]/u.test(w));
  const plain = s => { for (const w of s.split(/\s+/)) { const t = toks(w); if (t.length) units.push({ words: t, quoted: false }); } };
  const s = String(str == null ? '' : str);
  let last = 0;
  for (const m of s.matchAll(PHRASE)) {
    plain(s.slice(last, m.index));
    const t = toks(m[2]); if (t.length) units.push({ words: t, quoted: true });
    last = m.index + m[0].length;
  }
  plain(s.slice(last));
  return units;
}

// Gibt eine Funktion zurück: normalisierter Text -> null | { idx: [Token-Nummern], tokens }
// terms: Wörter; ein Eintrag kann auch eine Wortfolge sein: [wort, wort …] oder { seq: [...], partial, prefix } (Wörter direkt hintereinander)
function makeMatcher({ terms, fuzzy = false, prefix = false, distance = -1, ordered = false }) {
  const us = terms.map(t => {
    const o = typeof t === 'string' ? { seq: [t] } : Array.isArray(t) ? { seq: t } : t;
    const cs = (o.seq || []).map(x => compileTerm(x, { fuzzy, prefix: o.prefix == null ? prefix : !!o.prefix, partial: !!o.partial, names: !!o.names })).filter(Boolean);
    return cs.length ? cs : null;
  }).filter(Boolean);
  if (!us.length) return null;
  const all = us.flat();
  const N = distance < 0 ? Infinity : distance;
  const k = us.length;
  const span = (p, len) => Array.from({ length: len }, (_, j) => p + j);
  return function match(n) {
    if (all.some(c => c.literal)) { const f = fold(n); if (!all.every(c => !c.literal || f.includes(c.literal) || c.auch.some(x => f.includes(x)))) return null; }
    const toks = [];
    for (const m of n.matchAll(TOK)) toks.push({ w: fold(m[0]), s: m.index, e: m.index + m[0].length });
    // Startpositionen je Einheit (bei einer Wortfolge: alle Wörter stehen ab dort direkt hintereinander)
    const pos = us.map(cs => { const o = []; for (let i = 0; i + cs.length <= toks.length; i++) { let ok = true; for (let j = 0; j < cs.length && ok; j++) ok = cs[j].test(toks[i + j].w); if (ok) o.push(i); } return o; });
    if (pos.some(p => !p.length)) return null;
    const occ = pos.reduce((a, p) => a + p.length, 0); // Vorkommen: jede Fundstelle jeder Einheit (Wortfolge zählt einmal)
    if (k === 1) return { idx: span(pos[0][0], us[0].length), toks, occ };
    const end = (i, p) => p + us[i].length - 1;
    let found = null, budget = 5000;
    const rec = (i, chosen) => {
      if (found || budget-- < 0) return;
      if (i === k) {
        if (!ordered) { // Abstand je benachbartem Paar prüfen (nach Position sortiert), nicht nur die Gesamtspanne
          const sorted = chosen.map((p, j) => [p, end(j, p)]).sort((a, b) => a[0] - b[0]);
          for (let j = 1; j < sorted.length; j++) if (sorted[j][0] - sorted[j - 1][1] - 1 > N) return;
        }
        found = chosen.slice(); return;
      }
      for (const p of pos[i]) {
        if (chosen.some((c, j) => p <= end(j, c) && c <= end(i, p))) continue; // kein Wort doppelt belegen
        if (ordered && i > 0 && (p <= end(i - 1, chosen[i - 1]) || p - end(i - 1, chosen[i - 1]) - 1 > N)) continue;
        chosen.push(p); rec(i + 1, chosen); chosen.pop();
        if (found) return;
      }
    };
    rec(0, []);
    return found ? { idx: found.flatMap((p, i) => span(p, us[i].length)), toks, occ } : null;
  };
}

// Hebräisch mit Vokalen: Verglichen wird ohne Vokalzeichen, gezeigt wird der Text, wie er dasteht (mit Nikkud und Maqaf, ohne Betonungszeichen).
// n: verglichener Text, hits: Treffer darin [{ s, e }]. Gibt { n, hits } im vokalisierten Text zurück oder null, wenn beide nicht Wort für Wort übereinstimmen.
const NIKUD = /[\u05b0-\u05bc\u05c1\u05c2\u05c7]/;
function pointed(raw, n, hits) {
  if (!NIKUD.test(raw = String(raw || ''))) return null;
  const clean = s => s.replace(/<sup[^>]*class="footnote-marker"[^>]*>.*?<\/sup>/g, ' ').replace(/<br\s*\/?>/gi, ' ').replace(/<i[^>]*class="footnote"[^>]*>/g, ' ').replace(/<[^>]+>/g, '')
    .normalize('NFD').replace(/[\u0591-\u05af\u05bd\u05bf\u05c0\u05c3-\u05c6\u034f\u200b-\u200f]/g, '').replace(/\s+/g, ' ').trim();
  const words = s => [...s.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)].map(m => ({ w: fold(m[0]).toLowerCase(), s: m.index, e: m.index + m[0].length, t: m[0] }));
  const a = [...n.matchAll(TOK)].map(m => ({ w: fold(m[0]), s: m.index, e: m.index + m[0].length })), same = b => b.length === a.length && b.every((x, i) => x.w === a[i].w);
  let out = clean(raw), b = words(out);
  if (!same(b)) { // nur die bestimmten Wörter (Westminster): was dazwischensteht, zählt beim Vergleich nicht
    out = [...raw.matchAll(/<span class="w"[^>]*>(.*?)<\/span>/g)].map(m => clean(m[1]).replace(/[^\p{L}\p{N}\p{M}]/gu, '')).filter(Boolean).join(' '); b = words(out); if (!same(b)) return null;
  }
  const at = (pos, end) => { // Stelle im verglichenen Text -> Stelle im vokalisierten
    const i = a.findIndex(x => end ? pos > x.s && pos <= x.e : pos >= x.s && pos < x.e); if (i < 0) return -1;
    let k = pos - a[i].s, j = b[i].s; while (j < b[i].e && (k > 0 || (end && /\p{M}/u.test(out[j])))) { if (!/\p{M}/u.test(out[j])) k--; j++; } return !end ? (() => { while (j < b[i].e && /\p{M}/u.test(out[j])) j++; return j; })() : j;
  };
  const h = hits.map(x => ({ s: at(x.s, false), e: at(x.e, true) })); return h.some(x => x.s < 0 || x.e < 0) ? null : { n: out, hits: h };
}

// Textausschnitt mit markierten Treffern: [{ t, m }]; raw: der ursprüngliche Text, damit vokalisierter Text vokalisiert erscheint
function snippetParts(n, m, ctxBefore = 50, ctxAfter = 70, raw = '') {
  let sel = m.idx.map(i => m.toks[i]).sort((a, b) => a.s - b.s);
  const P = raw && pointed(raw, n, sel); if (P) { n = P.n; sel = P.hits; ctxBefore *= 2; ctxAfter *= 2; } // Vokale zählen als eigene Zeichen
  const first = sel[0].s, last = sel[sel.length - 1].e;
  const parts = [];
  parts.push({ t: (first - ctxBefore > 0 ? '…' : '') + n.slice(Math.max(0, first - ctxBefore), first), m: false });
  let cur = first;
  for (const t of sel) {
    if (t.s > cur) {
      const gap = n.slice(cur, t.s);
      const w = P ? 110 : 55; parts.push({ t: gap.length > w * 2 + 10 ? gap.slice(0, w) + ' … ' + gap.slice(-w) : gap, m: false });
    }
    parts.push({ t: n.slice(t.s, t.e), m: true });
    cur = t.e;
  }
  parts.push({ t: n.slice(last, last + ctxAfter) + (last + ctxAfter < n.length ? '…' : ''), m: false });
  return parts;
}

module.exports = { makeMatcher, snippetParts, pointed, lev, fold, compileTerm, parseQuery };
