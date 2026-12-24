'use strict';
// Wortverzeichnis für die Suche im Browser. Ohne es müsste jede Suche alle Texte laden (rund 250 MB).
// Beim Bauen (bauen): jeder Text wird normalisiert, wie searchcore.js ihn vergleicht, und in Stücke zerlegt; zu jedem Wort steht, in welchen Stücken es vorkommt
// (Zeilen und Vorkommen). Beim Suchen (quelle): nur das Wortverzeichnis der Schrift, die Fundstellen der passenden Wörter und die Stücke mit Treffern laden.
// Den Vergleich selbst macht weiterhin searchcore.js; hier wird nur ausgewählt, was er zu sehen bekommt – nie weniger, als er finden würde.
const TOK = /[\p{L}\p{N}]+/gu, SCHRIFT = [['he', /[\u05d0-\u05ea]/], ['gr', /[\u0370-\u03ff\u1f00-\u1fff]/], ['sy', /[\u0710-\u072f]/]], schrift = w => (SCHRIFT.find(x => x[1].test(w)) || ['la'])[0];
const EIN = /^[\u05d0-\u05ea]$/; // Abkürzungen wie רש״י zerfallen in zwei Wörter; das Paar steht als „רש~י“ eigens im Verzeichnis
const STUECK = 200000, SCHERBE = 260000;

function bauen({ entries, lesen, ablegen, R, S }) {
  const ids = new Map(), words = [], W = [], B = [], L = [], O = [], CH = 1 << 20; let n = 0, blocks = [], table = {};
  const push = (w, b, l, o) => { const c = n >> 20, i = n & (CH - 1); if (!W[c]) { W[c] = new Uint32Array(CH); B[c] = new Uint32Array(CH); L[c] = new Uint16Array(CH); O[c] = new Uint16Array(CH); } W[c][i] = w; B[c][i] = b; L[c][i] = Math.min(l, 65535); O[c][i] = Math.min(o, 65535); n++; };
  for (const e of entries) {
    const d = lesen(e); if (!d) continue; const mine = table[e.rel] = [], loc = R.makeLocator(d.text, d.sectionNames);
    let secs = [], secOf = new Map(), lines = [], text = [], size = 0, count = new Map();
    const flush = () => { if (!lines.length) return; const b = blocks.length; blocks.push(ablegen({ s: secs, l: lines, n: text.join('\n') })); mine.push(b); for (const [w, [l, o]] of count) push(w, b, l, o); secs = []; secOf = new Map(); lines = []; text = []; size = 0; count = new Map(); };
    R.walkStrings(d.text, [], (str, p) => {
      const t = R.normalize(str).replace(/\n/g, ' '); if (!t.trim()) return; const at = loc(p), k = at ? JSON.stringify(at.path) : ''; let s = -1; if (at) { s = secOf.get(k); if (s == null) { s = secs.length; secs.push([at.path, at.sectionLabel]); secOf.set(k, s); } }
      lines.push([s, at ? at.label : '', p.slice()]); text.push(t); const here = new Map(); let prev = ''; for (const m of t.matchAll(TOK)) { const w = S.fold(m[0]); here.set(w, (here.get(w) || 0) + 1); if (prev && EIN.test(w)) { const a = prev + '~' + w; here.set(a, (here.get(a) || 0) + 1); } prev = w; }
      for (const [w, o] of here) { let id = ids.get(w); if (id == null) { id = words.length; ids.set(w, id); words.push(w); } const c = count.get(id); if (c) { c[0]++; c[1] += o; } else count.set(id, [1, o]); }
      size += t.length * (schrift(t) === 'la' ? 1 : 2); if (size > STUECK) flush();
    });
    flush();
  }
  ids.clear(); const groups = {}; words.forEach((w, i) => (groups[schrift(w)] ||= []).push(i));
  const start = new Uint32Array(words.length + 1), order = new Uint32Array(n); for (let i = 0; i < n; i++) start[W[i >> 20][i & (CH - 1)] + 1]++; for (let i = 0; i < words.length; i++) start[i + 1] += start[i];
  { const at = start.slice(); for (let i = 0; i < n; i++) order[at[W[i >> 20][i & (CH - 1)]]++] = i; }
  const out = { stuecke: blocks, texte: table, schrift: {} };
  for (const g in groups) {
    const list = groups[g].sort((a, b) => words[a] < words[b] ? -1 : 1), shards = []; let buf = [], first = 0; const v = (x, to) => { while (x > 127) { to.push(x & 127 | 128); x >>>= 7; } to.push(x); };
    list.forEach((w, k) => { const one = []; let last = -1; for (let j = start[w]; j < start[w + 1]; j++) { const i = order[j], c = i >> 20, x = i & (CH - 1), b = B[c][x], l = L[c][x], o = O[c][x]; const dlt = b - last - 1; last = b; if (l === 1 && o === 1) v(dlt * 2, one); else { v(dlt * 2 + 1, one); v(l, one); v(o - l, one); } } v(one.length, buf); for (const x of one) buf.push(x); if (buf.length > SCHERBE || k === list.length - 1) { shards.push([first, ablegen(Buffer.from(buf))]); buf = []; first = k + 1; } });
    out.schrift[g] = { w: ablegen(Buffer.from(list.map(w => words[w]).join('\n'))), n: list.length, f: shards };
  }
  return { kopf: ablegen(out), stuecke: blocks.length, woerter: words.length, stellen: n };
}

// holen(id) → Promise<Uint8Array>; fremd(rel): der Nutzer hat diese Datei geändert, dann gilt seine Fassung
function quelle({ kopf, holen, fremd = () => false, S, gleichzeitig = 12 }) {
  const dec = new TextDecoder(), json = async id => JSON.parse(dec.decode(await holen(id))), memo = {}, once = (k, f) => memo[k] || (memo[k] = f().catch(e => { delete memo[k]; throw e; })), head = () => once('kopf', () => json(kopf));
  const wordsOf = (H, g) => once('w' + g, async () => { const t = dec.decode(await holen(H.schrift[g].w)), at = new Uint32Array(H.schrift[g].n + 1); let i = 0, p = 0; at[i++] = 0; while ((p = t.indexOf('\n', p)) >= 0) at[i++] = ++p; at[H.schrift[g].n] = t.length + 1; return { t, at }; });
  const pool = async (list, f) => { const todo = [...list]; await Promise.all(Array.from({ length: gleichzeitig }, async () => { while (todo.length) await f(todo.shift()); })); };
  // Wörter, auf die ein Suchwort passen kann. sicher: jedes gefundene Wort ist auch wirklich ein Treffer (dann darf gezählt werden, ohne den Text zu laden)
  async function match(H, a) {
    const f = S.fold(a.w).replace(/[^\p{L}\p{N}*?~]/gu, ' ').trim(), lit = a.fuzzy ? '' : f.split(/[*?\s]+/).sort((x, y) => y.length - x.length)[0] || '', g = schrift(f); if (!H.schrift[g]) return new Map();
    const { t, at } = await wordsOf(H, g), hit = [], ok = i => { const w = t.slice(at[i], at[i + 1] - 1); return w.includes('~') === !!a.paar && a.test(w); }; if (lit) for (const one of [lit, ...(a.auch || [])]) { let p = 0, lo = 0; while ((p = t.indexOf(one, p)) >= 0) { let hi = at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= p) lo = m; else hi = m; } if (ok(lo)) hit.push(lo); p = at[lo + 1]; } } else for (let i = 0; i < at.length - 1; i++) if (ok(i)) hit.push(i); if (lit && a.auch?.length) { const u = [...new Set(hit)].sort((x, y) => x - y); hit.length = 0; hit.push(...u); }
    const F = H.schrift[g].f, need = new Map(); let s = 0; for (const i of hit) { while (s + 1 < F.length && F[s + 1][0] <= i) s++; if (!need.has(s)) need.set(s, []); need.get(s).push(i); }
    const out = new Map(); await pool(need, async ([s, list]) => { const b = await once('f' + F[s][1], () => holen(F[s][1])); let p = 0, k = F[s][0]; const v = () => { let x = 0, sh = 0, c; do { c = b[p++]; x += (c & 127) * 2 ** sh; sh += 7; } while (c > 127); return x; }; for (const i of list) { for (; k < i; k++) { const len = v(); p += len; } const end = v() + p; k++; let id = -1; while (p < end) { const d = v(); id += Math.floor(d / 2) + 1; let l = 1, o = 1; if (d % 2) { l = v(); o = l + v(); } const c = out.get(id); if (c) { c[0] += l; c[1] += o; c[2] = Math.max(c[2], l); } else out.set(id, [l, o, l]); } } });
    return out;
  }
  // teile: [{ w, fuzzy, test }] – alle müssen in derselben Zeile vorkommen; allein: genau ein Suchwort (Zahlen aus dem Verzeichnis genügen)
  return async function ({ list, teile, allein, perFile, limit, countAll, ganz, nie, onProgress, isCancelled }) {
    const mine = []; for (const e of list) if (!ganz(e) && !fremd(e.rel)) mine.push(e); if (mine.length < 4) return null; // wenige Texte: gleich ganz lesen
    const H = await head(), sets = []; for (const a of teile) { sets.push(await match(H, a)); if (isCancelled()) return null; }
    const got = new Map(), load = []; let shown = 0, rund = false; // „mindestens“: Zeilen des häufigsten Wortes; stehen mehrere Formen in einer Zeile, liegt die Summe zu hoch
    for (const e of mine) {
      const ids = H.texte[e.rel]; if (!ids) continue; const x = { h: 0, o: 0, b: [] }; got.set(e.rel, x); if (nie(e)) continue;
      for (const b of ids) { if (!sets.every(s => s.has(b))) continue; const [l, o, least] = allein ? sets[0].get(b) : [0, 0, 0]; if (allein && (shown >= limit || x.l >= perFile)) { x.h += Math.round((l + least) / 2); x.o += o; if (l !== least) rund = true; continue; } x.b.push(b); x.l = (x.l || 0) + least; load.push(b); } shown += Math.min(perFile, x.l || 0);
    }
    const data = new Map(); let done = 0; await pool(load, async b => { if (isCancelled()) return; data.set(b, await json(H.stuecke[b])); done++; onProgress({ scanned: Math.floor(done / load.length * list.length * .95), total: list.length, found: 0 }); });
    const give = e => { const x = got.get(e.rel); if (!x) return undefined; if (!x.b.length) return { src: null, h: x.h, o: x.o }; const n = [], paths = [], locs = []; for (const b of x.b) { const d = data.get(b); if (!d) continue; n.push(d.n); for (const [s, label, p] of d.l) { paths.push(p); locs.push(s < 0 ? null : { path: d.s[s][0], sectionLabel: d.s[s][1], label }); } data.delete(b); } return { src: { n: n.join('\n'), wn: null, wl: null, d: {}, paths, locs }, h: x.h, o: x.o }; }; give.rund = rund; return give;
  };
}
module.exports = { bauen, quelle, schrift };
