'use strict';
// Volltextsuche über die heruntergeladenen Dateien. Läuft im Hintergrund-Thread (searchWorker.js), damit die Oberfläche nicht hakt;
// dieselbe Funktion wird auch direkt aufgerufen (Tests, Notfall-Ersatz).
const fs = require('fs/promises');
const path = require('path');
const R = require('./reader');
const S = require('./search');
const { varianten } = require('./namen-varianten');
const SefOrder = require('./order');
const Morph = require('./morph');
const GMorph = require('./gmorph');
const Bavli = require('./bavli-core');
const TanakhSyntax = require('./tanakh-syntax');
const BHSA = require('./bhsa-index');
let bavliData = null;
function bavliLemma(id) {
  if (!Bavli.own(id)) return '';
  if (!bavliData) { try { bavliData = require('./bavli-morph'); } catch { bavliData = { lexicon: {} }; } }
  return Bavli.definiteLemma(bavliData.lexicon[id]);
}

// Strong-Nummer -> Lemma (nur bei der Lemma-Suche geladen; die Datei ist für die Oberfläche geschrieben: window.OSHB_LEMMAS=…)
let lemmaTable = null;
function lemmas() {
  if (!lemmaTable) {
    const w = {};
    try { new Function('window', require('fs').readFileSync(path.join(__dirname, 'oshb-lemmas.js'), 'utf8'))(w); } catch { /* ohne Tabelle: nur die Wortformen */ }
    lemmaTable = w.OSHB_LEMMAS || {};
  }
  return lemmaTable;
}
const letters = s => R.normalize(s).replace(/[^\p{L}]/gu, '');
const isWlc = e => e.kind === 'he' && /Westminster/.test(e.versionTitle || '');
const isMorph = e => isWlc(e) || (e.kind === 'he' && e.title === 'Berakhot' && /Safran-Morphologie/.test(e.versionTitle || ''));
const SPAN = /<span class="w" data-l="([^"]*)" data-m="([^"]*)">(.*?)<\/span>/g;
const syntaxWords = str => [...str.matchAll(SPAN)].map(m => ({ form: m[3], normalized: letters(m[3]), lemma: m[1], morph: m[2] }));
function westminsterLemma(word) {
  const decoded = Morph.decode(word.morph, word.lemma);
  return letters(lemmas()[decoded?.segs[decoded.main]?.lemma]?.[0]);
}

// Westminster-Zeile -> zwei gleich lange Wortlisten: Wortformen und Lemmata (Wörterbuchform des Hauptwortes)
function wlcTokens(str) {
  const L = lemmas(), forms = [], lems = [];
  for (const m of str.matchAll(SPAN)) {
    const f = letters(m[3]); if (!f) continue;
    let lem = letters(bavliLemma(m[1]));
    try { const d = Morph.decode(m[2], m[1]); const sg = d && d.segs[d.main]; if (sg && sg.lemma && L[sg.lemma]) lem = letters(L[sg.lemma][0]); } catch { /* egal */ }
    forms.push(f); lems.push(lem || f);
  }
  return forms.length ? { n: forms.join(' '), nl: lems.join(' ') } : null;
}

// ---------- Septuaginta: Lemma-Suche über die Morphologie (lxx-morph.js, nur bei der Lemma-Suche geladen) ----------
let lxxData; // undefined = noch nicht versucht, null = nicht vorhanden
function lxx() {
  if (lxxData === undefined) {
    const w = {};
    try { const f = path.join(__dirname, 'lxx-morph.js'); new Function('window', require('fs').readFileSync(f, 'utf8'))(w); lxxData = w.LXX_MORPH || null; if (lxxData) lxxData.stamp = require('fs').statSync(f).size.toString(36); } catch { lxxData = null; }
  }
  return lxxData;
}
// griechische Fassung, deren Wörter im Index bestimmt sind (CATSS-Fassungen, Rahlfs-Texte)
const isLxx = e => e.kind === 'other' && /^Septuaginta \(/.test(e.versionTitle || '') && !!lxx() && GMorph.hasBook(lxx(), e.title, e.versionTitle);
// ein Vers (Pfad [Kapitel, Vers]) -> zwei gleich lange Wortlisten: Wortformen und Lemmata
function lxxTokens(bi, str, p) {
  const ws = GMorph.words(str); if (!ws.length) return null;
  const one = w => w.normalize('NFC').replace(/[^\p{L}]/gu, '').toLowerCase();
  const toks = p.length === 2 && Number.isInteger(p[0]) && Number.isInteger(p[1]) ? GMorph.verse(lxx(), bi, p[0] + 1, p[1] + 1) : null;
  const forms = ws.map(one), ok = toks && toks.length === ws.length;
  const lems = forms.map((f, i) => (ok && toks[i] ? one(GMorph.info(lxx(), toks[i].id).lemma) || f : f));
  return { n: forms.map(f => f || '-').join(' '), nl: lems.map(f => f || '-').join(' ') };
}

// ---------- Such-Cache: normalisierte Zeilen pro Datei, damit nicht jede Suche alles neu parst und normalisiert ----------
// <cacheDir>/<hash>.n  = normalisierte Textzeilen (eine pro Segment, in Reihenfolge von walkStrings), mit \n getrennt
// <cacheDir>/<hash>.wn / .wl = nur Westminster: Wortformen bzw. Lemmata je Segment (leer, wenn das Segment keine Wörter hat);
//   für Septuaginta-Fassungen dasselbe als <hash>.g<Stand des Index>.wn / .wl (erst bei der ersten Lemma-Suche gebaut)
// Der Dateiname enthält Größe und Änderungszeit der Quelldatei; ändert sich die Datei, wird neu gebaut.
const CACHE_V = 1;
const crypto = require('crypto');
async function loadSource(dir, e, cacheDir, wantW) {
  const file = path.join(dir, e.rel);
  let st = null;
  try { st = await fs.stat(file); } catch { return null; }
  let base = null;
  const gx = wantW && !isWlc(e) && isLxx(e) ? GMorph.bookIndex(lxx(), e.title, e.versionTitle) : -1; // Septuaginta-Fassung: Wortlisten nur auf Wunsch
  const wx = gx >= 0 ? '.g' + lxx().stamp : '';
  if (cacheDir) {
    base = path.join(cacheDir, crypto.createHash('sha1').update(e.rel).digest('hex').slice(0, 20) + `-${CACHE_V}-${st.size}-${Math.floor(st.mtimeMs)}`);
    try {
      const n = await fs.readFile(base + '.n', 'utf8');
      if (!wantW) return { n, wn: null, wl: null, d: null, paths: null };
      const [wn, wl] = await Promise.all([fs.readFile(base + wx + '.wn', 'utf8'), fs.readFile(base + wx + '.wl', 'utf8')]);
      return { n, wn, wl, d: null, paths: null };
    } catch { /* kein (vollständiger) Cache: neu bauen */ }
  }
  const d = JSON.parse(await fs.readFile(file, 'utf8'));
  const N = [], WN = [], WL = [], paths = [];
  const w = gx >= 0 || (isMorph(e) && (wantW || cacheDir));
  R.walkStrings(d.text, [], (str, p) => {
    paths.push(p); N.push(R.normalize(str));
    if (w) { const wt = gx >= 0 ? lxxTokens(gx, str, p) : wlcTokens(str); WN.push(wt ? wt.n : ''); WL.push(wt ? wt.nl : ''); }
  });
  const out = { n: N.join('\n'), wn: w ? WN.join('\n') : null, wl: w ? WL.join('\n') : null, d, paths };
  if (cacheDir) {
    try {
      await fs.mkdir(cacheDir, { recursive: true });
      const pre = path.basename(base).split('-')[0] + '-';
      for (const f of await fs.readdir(cacheDir)) if (f.startsWith(pre) && !f.startsWith(path.basename(base) + '.')) fs.unlink(path.join(cacheDir, f)).catch(() => {}); // alte Stände derselben Datei
      const tmp = base + '.tmp' + process.pid + Math.random().toString(36).slice(2);
      if (w) { await fs.writeFile(base + wx + '.wn', out.wn); await fs.writeFile(base + wx + '.wl', out.wl); }
      await fs.writeFile(tmp, out.n); await fs.rename(tmp, base + '.n'); // .n zuletzt: es gilt als „Cache fertig“
    } catch { /* Cache ist nur Beschleunigung */ }
  }
  return out;
}

// Cache im Hintergrund vorbauen (damit auch die erste Suche schnell ist)
async function buildCache({ dir, entries, cacheDir, isCancelled = () => false }) {
  let built = 0;
  for (const e of entries) {
    if (isCancelled()) break;
    try { await loadSource(dir, e, cacheDir, isMorph(e)); built++; } catch { /* egal */ }
    await new Promise(r => setImmediate(r));
  }
  return built;
}

// ---------- Grammatik-Suche (nur Westminster-Tanach): Wortart, Stamm, Zeitform, Person, Genus, Numerus, Status, Suffix, Artikel ----------
const GRAM_KEYS = ['pos', 'stem', 'tense', 'person', 'gender', 'number', 'state', 'suffix', 'article'];
// Hauptsegment eines OSHB-Morphcodes ("HVqp3ms", "HR/Td/Ncfsa" …) in seine Merkmale zerlegen
function gramOf(m, l) {
  m = String(m || ''); if (!m) return null;
  const ms = m.slice(1).split('/'), ls = String(l || '').split('/');
  let li = 0, main = -1;
  ms.forEach((c, i) => { if (c[0] === 'S') return; const x = ls[li++] || ''; if (/^\d/.test(x) && main < 0) main = i; });
  if (main < 0) main = Math.max(0, ms.findIndex(c => c[0] !== 'S'));
  if (Bavli.own(l)) main = Bavli.mainIndex(m);
  const code = ms[main] || '', r = code.slice(1), g = { code, pos: code[0] };
  if (code[0] === 'V') {
    g.stem = r[0]; g.tense = r[1];
    if (g.tense === 'r' || g.tense === 's') { g.gender = r[2]; g.number = r[3]; g.state = r[4]; }
    else if (g.tense !== 'a' && g.tense !== 'c') { g.person = r[2]; g.gender = r[3]; g.number = r[4]; }
  } else if (code[0] === 'N' || code[0] === 'A') { g.gender = r[1]; g.number = r[2]; g.state = r[3]; }
  else if (code[0] === 'P') { g.person = r[1]; g.gender = r[2]; g.number = r[3]; }
  g.suffix = ms.some(c => c[0] === 'S'); g.article = ms.includes('Td');
  return g;
}
function gramTest(G, g) {
  if (!g) return false;
  if (G.pos && !g.code.startsWith(G.pos)) return false;
  for (const k of ['stem', 'tense', 'person', 'gender', 'number', 'state']) if (G[k] && g[k] !== G[k]) return false;
  if (G.suffix && g.suffix !== (G.suffix === '1')) return false;
  if (G.article && g.article !== (G.article === '1')) return false;
  return true;
}
// Westminster-Zeile -> { n: Wortformen, ok: [Wort passt?] }, optional nur Wörter, die zum Suchtext passen (Form enthält ihn oder Lemma ist gleich)
function wlcGram(str, G, qL) {
  const L = lemmas(), forms = [], ok = [];
  for (const m of str.matchAll(SPAN)) {
    const f = letters(m[3]); if (!f) continue;
    let hit = gramTest(G, gramOf(m[2], m[1]));
    if (hit && qL) {
      let lem = letters(bavliLemma(m[1]));
      try { const d = Morph.decode(m[2], m[1]); const sg = d && d.segs[d.main]; if (sg && sg.lemma && L[sg.lemma]) lem = letters(L[sg.lemma][0]); } catch { /* egal */ }
      hit = f.includes(qL) || lem === qL;
    }
    forms.push(f); ok.push(hit);
  }
  return forms.length ? { n: forms.join(' '), ok } : null;
}
const cleanGram = g => { const o = {}; if (g && typeof g === 'object') for (const k of GRAM_KEYS) { const v = String(g[k] == null ? '' : g[k]); if (/^[A-Za-z0-9]{1,3}$/.test(v)) o[k] = v; } return Object.keys(o).length ? o : null; };

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Safran im Browser setzt hier ein Wortverzeichnis ein (scripts/web-safran/suchindex.js): es liefert je Text nur die Zeilen, die passen können, und zählt den Rest
let source = null;
const useSource = f => { source = f; };

async function searchFiles({ dir, entries, params, cacheDir = null, onProgress = () => {}, isCancelled = () => false }) {
  if (params.concordance) return require('./concordance').search({ dir, entries, params, cacheDir, onProgress, isCancelled });
  const { extra = [], fuzzy = false, distance = -1, ordered = false, prefix = false, exact = false, limit = 1000, perFile = 25, wlc = false, lemma = false, countAll = false, partial = false } = params;
  let query = String(params.query == null ? '' : params.query);
  // parse: das Suchfeld wird zerlegt – mehrere Wörter = alle in der Nähe (beliebig viele), "…" = genau diese Wortfolge.
  // Ohne parse gilt das frühere Verhalten (ein Suchtext als Textstück, weitere Wörter in extra).
  const units = params.parse ? S.parseQuery(query) : [];
  const multi = units.length > 1 || (units.length === 1 && (units[0].words.length > 1 || units[0].quoted));
  if (units.length === 1 && !multi) query = units[0].words[0]; // ein einzelnes Wort: wie bisher (Satzzeichen drumherum zählen nicht)
  const q = R.normalize(query);
  const G = cleanGram(params.gram);
  const syntaxOn = params.syntax != null, syntax = syntaxOn && TanakhSyntax.cleanQuery(params.syntax);
  const gramOn = !!G || syntaxOn;
  if ((syntaxOn && !syntax) || (!q && !gramOn)) return { results: [], scanned: 0, total: 0, truncated: false, capped: false, cancelled: false, stats: [] };
  const usesBhsa = syntax && (syntax.pattern || syntax.bhsa.domain || syntax.bhsa.relation);
  const bhsaIndex = usesBhsa ? await (params.bhsaFile ? BHSA.readIndex(params.bhsaFile) : BHSA.readBundled()) : null;
  const terms = [query, ...extra].filter(t => String(t || '').trim());
  // Namen in anderer Schreibweise mitsuchen (Kain – Kajin); in Anführungszeichen, unscharf oder mit Platzhaltern nicht
  const auch = w => params.parse && !fuzzy && !/[*?]/.test(w) ? varianten(S.fold(R.normalize(w)).trim()) : [], names = [];
  for (const u of units) if (!u.quoted) for (const w of u.words) { const v = auch(w); if (v.length && !names.some(x => x.w === w)) names.push({ w, auch: v }); }
  const single = units.length === 1 && !multi && names.length;
  const advanced = multi || single || terms.length > 1 || fuzzy || exact || /[*?]/.test(query); // exact: genau dieses Wort (Wortvergleich, keine Vorsilben, keine anderen Formen)
  const words = multi
    ? units.map(u => ({ seq: u.words, partial: partial && !u.quoted && !exact, names: !u.quoted && names.length > 0 })) // Wortfolge in Anführungszeichen: immer ganze Wörter
      .concat(extra.flatMap(t => String(t).split(/[\s\u05BE]+/).filter(Boolean)))
    : single ? [{ seq: units[0].words, partial: partial && !exact, names: true }].concat(extra.flatMap(t => String(t).split(/[\s\u05BE]+/).filter(Boolean)))
    : terms.flatMap(t => String(t).split(/[\s\u05BE]+/).filter(Boolean)); // „עיר דוד“ = zwei Wörter (ein Suchwort mit Leerzeichen würde sonst nie als Wort gefunden)
  const matcher = advanced ? S.makeMatcher({ terms: words, fuzzy, prefix: exact ? false : prefix, distance, ordered }) : null;
  // „Ganze Wörter“: Suchwort muss ein ganzes Wort sein (Satzzeichen davor/danach sind erlaubt), hebräische Vorsilben (ו ה ב כ ל מ ש …) davor ebenfalls
  const preRe = !advanced && prefix ? new RegExp('(?:^|[\\s\\p{P}\\p{S}])([והבכלמשד]{0,3})' + escRe(q) + '(?=[\\s\\p{P}\\p{S}]|$)', 'u') : null;
  // Tanach hebräisch nur im Westminster-Text (sonst käme jeder Vers mehrfach, und die Morphologie fehlt)
  const wlcTitles = new Set(wlc ? entries.filter(isWlc).map(e => e.title) : []);
  const skip = e => wlc && e.kind === 'he' && wlcTitles.has(e.title) && !isWlc(e) && /^Tanakh/.test((e.categories || [])[0] || '');
  const lemMatcher = lemma && !exact ? S.makeMatcher({ terms: words, fuzzy, prefix, distance, ordered }) : null;
  const list = SefOrder.sortTitles(entries.filter(e => (syntaxOn ? TanakhSyntax.supports(e) : gramOn ? TanakhSyntax.supports(e) : !skip(e))), e => e.title); // Treffer in der Reihenfolge wie auf Sefaria

  const need = e => !!(lemMatcher && (isMorph(e) || isLxx(e))), pair = w => w.seq?.length === 2 && !fuzzy && !w.partial && /^[\u05d0-\u05ea]$/.test(S.fold(w.seq[1])) && !/[*?]/.test(w.seq[0]),
    atoms = matcher ? words.flatMap(w => typeof w === 'string' ? [{ w, partial: false }] : pair(w) ? [{ w: w.seq.join('~'), paar: w.seq }] : w.seq.map(x => ({ w: x, partial: !!w.partial, names: !!w.names }))) : [{ w: q }];
  const pre = !source || gramOn ? null : await source({
    list, perFile, limit, countAll, onProgress, isCancelled, allein: atoms.length === 1 && !/[^\p{L}\p{N}*?~]/u.test(atoms[0].w) && (!!matcher || S.fold(q) === q),
    // Lemma-Suche: Texte mit Wortbestimmung ganz lesen – außer das Suchwort hat eine andere Schrift, dann gibt es dort keinen Treffer
    ganz: e => need(e) && (isLxx(e) ? /[\u0370-\u03ff\u1f00-\u1fff*?]/.test(query) : /[\u05d0-\u05ea*?]/.test(query)), nie: need,
    teile: atoms.map(a => { if (a.paar) { const [m1, m2] = a.paar.map(x => S.makeMatcher({ terms: [x], prefix: exact ? false : prefix })); return { w: a.w, paar: true, test: v => { const [x, y] = v.split('~'); return !!m1(x) && !!m2(y); } }; } const m = matcher && S.makeMatcher({ terms: [{ seq: [a.w], partial: a.partial, names: a.names }], fuzzy, prefix: exact ? false : prefix }), lit = S.fold(a.w); return { w: a.w, auch: a.names ? auch(a.w) : [], fuzzy: !!matcher && fuzzy, test: m ? v => !!m(v) : preRe ? v => lit !== a.w || preRe.test(v) : () => true }; }),
  });
  const results = [];
  const syntaxCoverage=syntax?{books:[],unreadable:[],advanced:!!syntax.pattern,readings:{macula:'qere',bhsa:usesBhsa?'ketiv':null},alignmentIssues:(bhsaIndex?.alignment?.rejected||[]).filter(r=>list.some(e=>e.title===r.book))}:null;
  const dist = new Map(); // Titel \u0000 Version -> { h: Verse mit Treffer, o: Vorkommen } (für die Verteilung auf die Bücher)
  const stats = new Map(); // Titel -> Gesamtzahl der Treffer (auch über die Anzeigegrenze hinaus)
  let scanned = 0, truncated = false, capped = false, lastProg = 0;
  for (const e of list) {
    if (isCancelled()) break;
    let src = null;
    if (gramOn) { // Grammatik-Suche: annotierte Quelldatei direkt lesen
      let d = null;
      try { d = JSON.parse(await fs.readFile(path.join(dir, e.rel), 'utf8')); } catch { /* überspringen */ }
      if (d) {
        let locator = null, shown = 0, hits = 0, occ = 0; const qL = q ? letters(query) : '';
        const predicateMatches = word => !G || gramTest(G, gramOf(word.morph, word.lemma));
        const bhsa = bhsaIndex?.books[e.title];
        const syntaxMatcher = !syntax ? null : syntax.pattern
          ? require('./syntax-pattern-matcher').create(TanakhSyntax.load(e.title), bhsa, d.text, syntax.pattern, syntaxWords,
            (word,gram)=>{
              const suffix=word?.sourceSegment&&/^[HA]Sp[123][mfbc][spd]$/.test(word.morph);
              const g=word&&gramOf(suffix?word.morph.replace(/^([HA])S/,'$1P'):word.morph,word.lemma);if(!g)return null;if(suffix)g.suffix=true;
              if(Object.keys(gram).some(k=>k==='pos'?g.pos==='X':g[k]===undefined||g[k]==='x'))return null;
              return gramTest(gram,g);
            },westminsterLemma,bhsaIndex.clauseParents,require('./syntax-roots').matches,require('./syntax-roots').describe,{book:e.title})
          : usesBhsa && !syntax.subjects.size && !syntax.objects.size
          ? BHSA.clauseMatcher(bhsa, { ...syntax.bhsa, verb: syntax.verb }, syntaxWords, word => {
            if (!G && !syntax.verb) return true;
            const grammar = gramOf(word.morph, word.lemma);
            return grammar?.pos === 'V' && (!G || gramTest(G, grammar)) &&
              (!syntax.verb || westminsterLemma(word) === syntax.verb);
          })
          : TanakhSyntax.createMatcher(TanakhSyntax.load(e.title), syntax, d.text, syntaxWords, predicateMatches,
            usesBhsa ? BHSA.clauseFilter(bhsa, syntax.bhsa) : null);
        const basicCoverage={versesVisited:0,textMismatch:0,noAlignedClause:0};
        R.walkStrings(d.text, [], (str, p) => {
          if (truncated || (syntaxMatcher && isCancelled())) return;
          if(syntax&&!syntax.pattern){basicCoverage.versesVisited++;const ref=p.slice(0,2).map(i=>i+1).join(':'),source=TanakhSyntax.load(e.title),signature=syntaxWords(str).map(w=>w.normalized).join(' '),onlyBhsa=usesBhsa&&!syntax.subjects.size&&!syntax.objects.size;if((onlyBhsa?bhsa?.[ref]?.[0]:source.text[ref])!==signature||usesBhsa&&bhsa?.[ref]?.[0]!==signature)basicCoverage.textMismatch++;else if(onlyBhsa?!bhsa?.[ref]?.[1]?.length:!source.pairs[ref]?.length)basicCoverage.noAlignedClause++;}
          const match = syntaxMatcher && syntaxMatcher(p, str);
          if (syntaxMatcher && !match) return;
          const wg = match ? {
            n: match.words.map(w => w.normalized).join(' '),
            ok: match.words.map((_w, i) => match.positions.has(i)),
          } : wlcGram(str, G, qL);
          if (!wg || !wg.ok.some(Boolean)) return;
          hits++; occ += wg.ok.filter(Boolean).length;
          if (shown >= perFile) { capped = true; return; }
          locator = locator || R.makeLocator(d.text, d.sectionNames);
          const loc = locator(p), n = wg.n;
          const idx = wg.ok.map((x, i) => x ? i : -1).filter(i => i >= 0);
          const mm = { idx, toks: [...n.matchAll(/[\p{L}\p{N}]+/gu)].map(m => ({ w: m[0], s: m.index, e: m.index + m[0].length })) };
          const r = { rel: e.rel, title: e.title, heTitle: e.heTitle, versionTitle: e.versionTitle, kind: e.kind, path: p, loc: loc ? { path: loc.path, label: loc.label } : null, where: loc ? (loc.label ? `${loc.sectionLabel} · ${loc.label}` : loc.sectionLabel) : '' };
          r.snippet = { before: '', hit: '', after: '' }; r.parts = S.snippetParts(n, mm, 50, 70, str);
          if(match)r.alignment={macula:TanakhSyntax.load(e.title).alignment?.basis||null,bhsa:usesBhsa?bhsaIndex.alignment?.basis||null:null,variants:TanakhSyntax.load(e.title).alignment?.variants.filter(([ref])=>ref===p.slice(0,2).map(i=>i+1).join(':'))||[]};
          if(match)r.sentenceTree=require('./syntax-source-tree').get(e.title,p.slice(0,2).map(i=>i+1).join(':'),d.text,syntaxWords,match.positions);
          if (match) {r.syntax = match.evidence;if(match.explanation)r.explanation=match.explanation;
            else if(syntax){
              const conditions=[],forms=role=>match.evidence.flatMap(e=>(e[role]||[]).map(w=>({...w,part:'constituent'})));
              const ref=p.slice(0,2).map(i=>i+1).join(':');
              if(syntax.verb||G)conditions.push({rule:{role:'verb',lemmas:syntax.verb?[syntax.verb]:[],gram:G||{}},words:[...new Set(match.evidence.flatMap(e=>e.verbPositions??(e.verbPosition===undefined?[]:[e.verbPosition])))].map(i=>({text:match.words[i].form,ref,indices:[i],morph:match.words[i].morph,lemmaId:match.words[i].lemma})),ref});
              if(syntax.subjects.size)conditions.push({rule:{role:'subject',lemmas:[...syntax.subjects]},words:[...forms('subjects'),...forms('referents')],ref});
              if(syntax.objects.size)conditions.push({rule:{role:'object',lemmas:[...syntax.objects]},words:forms('objects'),ref});
              if(syntax.bhsa.domain)conditions.push({rule:{role:'domain',value:syntax.bhsa.domain},words:[],actual:syntax.bhsa.domain,ref});
              if(syntax.bhsa.relation)conditions.push({rule:{role:'relation',value:syntax.bhsa.relation},words:[],actual:syntax.bhsa.relation,ref});
              r.explanation={simple:true,conditions};
            }}
          if(r.explanation&&r.alignment?.variants.length)r.explanation.readings=r.alignment;
          r.words = [...new Set(idx.map(i => mm.toks[i] && n.slice(mm.toks[i].s, mm.toks[i].e)).filter(Boolean))]; r.sub = false;
          results.push(r); shown++;
          if (results.length >= limit) truncated = true;
        });
        if(syntaxCoverage)syntaxCoverage.books.push({book:e.title,...TanakhSyntax.load(e.title).coverage,...(syntaxMatcher.coverage||basicCoverage)});
        if (hits) { stats.set(e.title, (stats.get(e.title) || 0) + hits); dist.set(e.title + '\u0000' + (e.versionTitle || '') + '\u0000' + e.kind, { t: e.title, v: e.versionTitle || '', k: e.kind, h: hits, o: occ }); } // Verteilung auch für Wortmerkmale und Klauseln
      }
      if(!d&&syntaxCoverage)syntaxCoverage.unreadable.push(e.title);
      scanned++; const now0 = Date.now();
      if (now0 - lastProg > 150 || scanned === list.length) { lastProg = now0; onProgress({ scanned, total: list.length, found: results.length }); }
      if (truncated) break;
      await new Promise(r => setImmediate(r)); continue;
    }
    const part = pre && pre(e), needW = !part && need(e);
    if (part) src = part.src; else try { src = await loadSource(dir, e, cacheDir, needW); } catch { /* Datei überspringen */ }
    if (src && !(!matcher && !needW && !src.n.includes(q))) { // einfache Suche: Datei ohne den Suchtext sofort überspringen
      let locator = null, shown = 0, hits = 0, occ = 0;
      const N = src.n.split('\n'), WN = needW ? src.wn.split('\n') : null, WL = needW ? src.wl.split('\n') : null;
      if (src.locs && !src.d?.text && e.kind === 'he' && /Westminster|Aleppo/.test(e.versionTitle || '') && !truncated) try { src.d = JSON.parse(await fs.readFile(path.join(dir, e.rel), 'utf8')); } catch { /* dann ohne Vokale */ } // im Browser kommt der Text aus dem Wortverzeichnis, ohne Vokale; beim Tanach lohnt es, die Datei dazuzuladen
      const ensure = () => { // Pfade/Struktur erst bei einem Treffer nachladen (bei Cache-Treffer ohne Parsen vorher)
        if (!src.d) { src.d = JSON.parse(require('fs').readFileSync(path.join(dir, e.rel), 'utf8')); src.paths = []; R.walkStrings(src.d.text, [], (_s, p) => src.paths.push(p)); }
      };
      for (let i = 0; i < N.length; i++) {
        if (truncated && !countAll) break;
        let n = N[i];
        let mm = null, pos = -1;
        const wt = needW && WN[i] ? { n: WN[i], nl: WL[i] } : null;
        if (wt) { // Lemma-Suche (Westminster, Septuaginta): gefunden wird die Wortform oder jede Form desselben Lemmas; markiert wird die Wortform im Text
          n = wt.n;
          mm = lemMatcher(wt.n);
          if (!mm) { const ml = lemMatcher(wt.nl); if (ml) mm = { idx: ml.idx, toks: [...wt.n.matchAll(/[\p{L}\p{N}]+/gu)].map(m => ({ w: m[0], s: m.index, e: m.index + m[0].length })) }; }
          if (!mm) continue;
        }
        else if (matcher) { mm = matcher(n); if (!mm) continue; }
        else if (preRe) { const m = preRe.exec(n); if (!m) continue; pos = m.index + m[0].length - q.length; }
        else { pos = n.indexOf(q); if (pos < 0) continue; }
        hits++;
        occ += mm ? Math.max(1, mm.occ ?? mm.idx.length) : preRe ? Math.max(1, [...n.matchAll(new RegExp(preRe.source, 'gu'))].length) : Math.max(1, n.split(q).length - 1);
        if (truncated) continue; // nur noch zählen (Verteilung auf die Bücher)
        if (shown >= perFile) { capped = true; continue; }
        ensure();
        const p = src.paths[i];
        if (!src.locs) locator = locator || R.makeLocator(src.d.text, src.d.sectionNames);
        const loc = src.locs ? src.locs[i] : locator(p);
        const r = {
          rel: e.rel, title: e.title, heTitle: e.heTitle, versionTitle: e.versionTitle, kind: e.kind, path: p,
          loc: loc ? { path: loc.path, label: loc.label } : null,
          where: loc ? (loc.label ? `${loc.sectionLabel} · ${loc.label}` : loc.sectionLabel) : '',
        };
        const raw = e.kind === 'he' && src.d?.text ? p.reduce((x, k) => x == null ? x : x[k], src.d.text) : '', pt = !mm && raw ? S.pointed(raw, n, [{ s: pos, e: pos + q.length }]) : null;
        if (mm) { r.snippet = { before: '', hit: '', after: '' }; r.parts = S.snippetParts(n, mm, 50, 70, raw); }
        else if (pt) { const { s, e: z } = pt.hits[0]; r.snippet = { before: pt.n.slice(Math.max(0, s - 120), s), hit: pt.n.slice(s, z), after: pt.n.slice(z, z + 160) }; }
        else r.snippet = { before: n.slice(Math.max(0, pos - 60), pos), hit: n.slice(pos, pos + q.length), after: n.slice(pos + q.length, pos + q.length + 80) };
        r.words = mm ? [...new Set(mm.idx.map(i => mm.toks[i] && n.slice(mm.toks[i].s, mm.toks[i].e)).filter(Boolean))] : [q]; // gefundene Wörter (für die Markierung im Lesetext)
        r.sub = !mm; // ohne Wortvergleich: Teilstück eines Wortes
        results.push(r); shown++;
        if (results.length >= limit) truncated = true;
      }
      if (part?.h) { hits += part.h; occ += part.o; capped = true; }
      if (hits) { stats.set(e.title, (stats.get(e.title) || 0) + hits); dist.set(e.title + '\u0000' + (e.versionTitle || '') + '\u0000' + e.kind, { t: e.title, v: e.versionTitle || '', k: e.kind, h: hits, o: occ }); }
    } else if (part?.h) { capped = true; stats.set(e.title, (stats.get(e.title) || 0) + part.h); dist.set(e.title + '\u0000' + (e.versionTitle || '') + '\u0000' + e.kind, { t: e.title, v: e.versionTitle || '', k: e.kind, h: part.h, o: part.o }); }
    scanned++;
    const now = Date.now();
    if (now - lastProg > 150 || scanned === list.length) { lastProg = now; onProgress({ scanned, total: list.length, found: results.length }); }
    if (truncated && !countAll) break;
    await new Promise(r => setImmediate(r)); // andere Aufgaben (z. B. Abbrechen) dürfen dazwischen
  }
  return {
    ...(pre?.rund ? { approx: true } : {}), ...(names.length ? { names } : {}), results, scanned, total: list.length, truncated, capped, cancelled: isCancelled(),
    ...(syntaxCoverage?{syntaxCoverage:{...syntaxCoverage,incomplete:truncated||isCancelled()||syntaxCoverage.unreadable.length>0}}:{}),
    dist: [...dist.values()],
    stats: SefOrder.sortTitles([...stats.entries()].map(([title, n]) => ({ title, n })), x => x.title),
  };
}

module.exports = { searchFiles, buildCache, useSource };
