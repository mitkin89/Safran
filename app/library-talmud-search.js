// Grammatiksuche im Targum Jonathan, in Mischna und Tosefta und im Talmud (Bavli, Jeruschalmi) über den Talmud-Index (tools/talmud-index): dieselben Wortmerkmale
// wie im Westminster-Tanach, dazu Korpus, Traktat und Herkunft der Bestimmung. Läuft im Leser, ohne Volltextdateien.
window.LibraryTalmudSearch = (() => {
  'use strict';
  // wie gramOf/gramTest in searchcore.js (Hauptsegment eines OSHB-Codes)
  function gramOf(m0, mainIndex) {
    const [m, subj] = String(m0 || '').split('~'); if (!m) return null;
    const ms = m.slice(1).split('/'), main = mainIndex ? mainIndex(m) : Math.max(0, ms.findIndex(c => c[0] !== 'S'));
    const code = ms[main] || '', r = code.slice(1), g = {code, pos:code[0]};
    if (code[0] === 'V') {
      g.stem = r[0]; g.tense = r[1];
      if (g.tense === 'r' || g.tense === 's') { g.gender = r[2]; g.number = r[3]; g.state = r[4]; }
      else if (g.tense !== 'a' && g.tense !== 'c') { g.person = r[2]; g.gender = r[3]; g.number = r[4]; }
    } else if (code[0] === 'N' || code[0] === 'A') { g.gender = r[1]; g.number = r[2]; g.state = r[3]; }
    else if (code[0] === 'P') { g.person = r[1]; g.gender = r[2]; g.number = r[3]; }
    g.suffix = ms.some(c => c[0] === 'S'); g.article = ms.includes('Td');
    if (subj) { g.person = subj[0]; g.gender = subj[1]; g.number = subj[2]; } // Subjektklitikon (Bavli)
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
  const IDS = {pos:'gPos', stem:'gStem', tense:'gTense', person:'gPerson', gender:'gGender', number:'gNumber', state:'gState', suffix:'gSuffix', article:'gArticle'};

  function create({$, esc, load, readSource, relOf, targumOf, readRel, ui}) {
    const t = (s, ...a) => window.I18N ? I18N.t(s, ...a) : s, MR = () => window.MidrashRabbah;
    const form = $('#gForm'), book = $('#gBook'), note = $('#gNote'), noteTanach = note?.textContent || '';
    const TIERS = ['Maʾagarim bestätigt', 'KI im Satz', 'maschinell übertragen', 'unsicher'], tiersOn = new Set([0, 1, 2, 3]);
    // Herkunft als Schalter unter dem Formular (statt Auswahlfeld): zählt nach jeder Suche, Klick blendet eine Stufe aus/ein
    const tierBar = document.createElement('div'); tierBar.className = 'gTiers'; tierBar.hidden = true; $('#gError').before(tierBar);
    let kit = null, mt = null, last = null;
    const getKit = async () => kit || (kit = await MR().talmudSearchKit(load, readSource));
    const corpus = () => $('#gCorpus').value;
    const fold = x => String(x || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, ch => 'כמנפצ'['ךםןףץ'.indexOf(ch)]);
    // Targum Jonathan: Stämme ohne Gegenstück in den übrigen Korpora und ein gemeinsamer Infinitiv, nur dort sichtbar
    const TJ = window.TargumJonathanForms;
    if (TJ) { const og = document.createElement('optgroup'); og.label = 'Targum Jonathan'; og.dataset.lang = 'T';
      for (const [v, l] of TJ.EXTRA_STEMS) og.append(new Option(t(l), v)); $('#gStem').append(og);
      const inf = new Option(t('Infinitiv'), 'I'); inf.dataset.lang = 'T'; $('#gTense').append(inf); }
    // Felder je Korpus: aramäische Stämme nur, wo es Aramäisch gibt; Wajjiqtol, wᵉqatal, Kohortativ nur im Tanach
    function applyCaps(c) {
      const aram = !c || c === 'bavli' || c === 'yerushalmi' || c === 'talmud', stem = $('#gStem'), tense = $('#gTense');
      for (const g of stem.querySelectorAll('optgroup')) { const on = c === 'targum' ? g.dataset.lang !== 'H' : g.dataset.lang === 'H' || g.dataset.lang === 'A' && aram; g.hidden = !on; for (const o of g.querySelectorAll('option')) o.disabled = !on || c === 'targum' && o.value === 'Q'; }
      if (stem.selectedOptions[0]?.disabled) stem.value = '';
      for (const o of tense.options) { const off = o.dataset.lang === 'T' ? c !== 'targum' : !!c && ['w', 'q', 'h', ...(c === 'targum' ? ['j', 'a', 'c'] : [])].includes(o.value); o.hidden = off; o.disabled = off; }
      if (tense.selectedOptions[0]?.disabled) tense.value = '';
      for (const o of $('#gPos').options) if (o.value === 'Ng') { o.hidden = o.disabled = c === 'targum'; if (o.selected && o.disabled) $('#gPos').value = ''; } // Völkernamen sind im Targum Nomina
      const art = $('#gArticle').closest('label'); art.hidden = c === 'targum'; if (art.hidden) $('#gArticle').value = '';
      const roleOn = c === 'bavli' || c === 'talmud'; $('#gRoleL').hidden = !roleOn; if (!roleOn) $('#gRole').value = ''; // Satzfunktion gibt es nur im Bavli
      for (const b of form.querySelectorAll('[data-gc]')) b.setAttribute('aria-pressed', String(b.dataset.gc === c));
    }
    // Mischna (Kaufmann, eigene Morphologie) und Tosefta (Wiener Handschrift, eigene Bestimmung) aus den Wortkarten-Daten
    async function getMT() {
      if (mt) return mt;
      const D = await load('word-card-corpora-data.js', () => window.WORD_CARD_CORPORA), byCorpus = {Mishnah:[], Tosefta:[]}, forms = new Map();
      for (const [head, rows] of Object.entries(D.hebrew)) for (const [form, morph, packed] of rows)
        for (let i = 0; i < packed.length; i += 2) { const loc = packed[i], tok = packed[i + 1], w = D.places[loc][0], corp = D.works[w][3]; if (!byCorpus[corp]) continue;
          if (corp === 'Mishnah' && typeof morph === 'string') byCorpus[corp].push({head, form, code:morph, loc, tok, w}); let a = forms.get(loc); if (!a) forms.set(loc, a = []); a[tok] = form; }
      const placeOf = new Map(); D.places.forEach(([w, path, label], loc) => { if (D.works[w][3] === 'Tosefta') placeOf.set(w + '|' + (path[0] + 1) + ':' + label, loc); });
      await Promise.all(D.works.map((w, wi) => [w, wi]).filter(([w]) => w[3] === 'Tosefta').map(async ([w, wi]) => {
        const base = w[0].replace(/ \(Lieberman\)$/, ''), slug = base.replace(/^Tosefta /, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const T = await load('tosefta-morph/' + slug + '.js', () => window.TOSEFTA_MORPH?.[w[0]] || window.TOSEFTA_MORPH?.[base]).catch(() => null); if (!T) return;
        for (const [ref, list] of Object.entries(T.units)) { const loc = placeOf.get(wi + '|' + ref); if (loc == null) continue;
          list.forEach((fi, tok) => { const f = fi == null ? null : T.forms[fi]; if (!f || !f[0]) return;
            const tier = f[4] === 'Kontextvorschlag' ? 1 : /Unsicher|Offen|Text prüfen/.test(f[4]) ? 3 : f[5] === 'Maʾagarim' ? 0 : 2;
            byCorpus.Tosefta.push({head:window.BavliMorph?.headLemma({lemma:f[0], morph:f[1] || ''}) || String(f[0]).split('/').at(-1), form:forms.get(loc)?.[tok] || f[0], code:f[1] || '', loc, tok, w:wi, tier}); }); }
      }));
      for (const a of Object.values(byCorpus)) a.sort((x, y) => x.loc - y.loc || x.tok - y.tok);
      return (mt = {D, byCorpus, forms});
    }
    // Targum Jonathan: Wortteile eines Buches mit Text, erst bei Bedarf geladen
    const tjBooks = new Map(), tjBook = i => { if (!tjBooks.has(i)) { const title = TJ.BOOKS[i], entry = targumOf?.(title);
      tjBooks.set(i, Promise.all([load(TJ.file(title), () => window.TARGUM_JONATHAN_MORPH?.[title]), entry && readRel(entry.rel)]).then(([D, src]) => ({title, D, rel:entry?.rel, version:entry?.versionTitle || '', verses:(src?.text || []).map(ch => ch.map(TJ.words)), rows:[...TJ.parts(D)]})).catch(e => { tjBooks.delete(i); throw e; })); } return tjBooks.get(i); };
    async function runTargum(my, G, q, qm, onlyBook) {
      if (I18N.lang !== 'de') await load('targum-lex.js', () => window.TARGUM_LEX).catch(() => null);
      const list = await Promise.all((onlyBook == null ? TJ.BOOKS.map((_, i) => i) : [onlyBook]).map(tjBook)); if (my !== token) return;
      const has = Object.keys(G).length, cache = new Map(), ok = tag => { if (!has) return true; if (!cache.has(tag)) cache.set(tag, gramTest(G, TJ.gram(tag))); return cache.get(tag); }, hits = [], lem = new Map(), isLem = l => { if (!lem.has(l)) lem.set(l, qm(l)); return lem.get(l); };
      list.forEach((b, k) => { const book = onlyBook ?? k; for (const p of b.rows) {
        if (!ok(p.tag)) continue; const ws = b.verses[p.c]?.[p.v] || [], word = ws[p.w] || '', form = word.slice(p.at, p.at + p.len);
        if (q && !isLem(p.lex[0]) && !qm(form) && !(p.lex[0].length > 1 && qm(word))) continue;
        const d = TJ.describe(p.tag, t), gloss = I18N.lang !== 'de' && (p.lex[4] || window.TARGUM_LEX?.[p.lex[3]]?.[2]) || p.lex[2];
        hits.push({book, head:p.lex[0], gloss, tl:p.lex[3], form, desc:[...d.main, ...(d.suffix ? [t('Suffix') + ' ' + d.suffix.join(' ')] : [])].join(' · '), version:b.version, rel:b.rel, path:[p.c, p.v], locPath:[p.c], label:String(p.v + 1), where:`${p.c + 1}:${p.v + 1} · ${t('Wort')} ${p.w + 1}`,
          ctx:() => { const from = Math.max(0, p.w - 5), to = Math.min(ws.length, p.w + 6); return {before:(from > 0 ? '… ' : '') + ws.slice(from, p.w).join(' ') + ' ', hit:word, after:' ' + ws.slice(p.w + 1, to).join(' ') + (to < ws.length ? ' …' : '')}; }});
      } });
      return show(my, hits, '', i => TJ.BOOKS[i], true);
    }
    const RAB = {mishnah:'Mishnah', tosefta:'Tosefta'};
    const NOTES = {targum:'Durchsucht den Targum Jonathan (Josua bis Maleachi) nach Safrans Wortbestimmung, 2026 mit Claude Wort für Wort gelesen. Gesucht wird nach Grundform oder Wortform.',
      mishnah:'Durchsucht die Mischna (Handschrift Kaufmann) nach Safrans Morphologie.',
      tosefta:'Durchsucht die Tosefta (Wiener Handschrift) nach Safrans Wortbestimmung. Die Bestimmungen sind Vorschläge (Regel, Kontext, Übertragung); der Prüfstand steht an jedem Treffer.',
      talmud:'Durchsucht Safrans Wortbestimmung des Talmud. Die Bestimmungen sind Vorschläge (KI und maschineller Vergleich); „Herkunft“ schränkt auf besser gestützte Lesungen ein.'};
    async function fillBooks() {
      const c = corpus(); applyCaps(c); tierBar.hidden = true;
      if (note) note.textContent = !c ? noteTanach : t(NOTES[RAB[c] || c === 'targum' ? c : 'talmud']);
      if (!c) { const sx = $('#sxBook'); book.replaceChildren(...[...sx.options].map(o => o.cloneNode(true))); return; }
      if (c === 'targum') { book.innerHTML = `<option value="">${esc(t('Alle Bücher'))}</option>` + TJ.BOOKS.map((b, i) => `<option value="${i}">${esc(b)}</option>`).join(''); return; }
      book.innerHTML = `<option value="">${esc(t('Alle Traktate'))}</option>`;
      if (RAB[c]) { const {D} = await getMT(); if (corpus() !== c) return;
        book.innerHTML += D.works.map((w, i) => [w, i]).filter(([w]) => w[3] === RAB[c]).map(([w, i]) => `<option value="${i}">${esc(w[0].replace(/^(Mishnah|Tosefta) /, '').replace(/ \(Lieberman\)$/, ''))}</option>`).join(''); return; }
      const {cat} = await getKit(); if (corpus() !== c) return;
      book.innerHTML += cat.books.map((b, i) => [b, i]).filter(([b]) => c === 'talmud' ? b.corpus !== 'tosefta' : b.corpus === c)
        .map(([b, i]) => `<option value="${i}">${esc((b.corpus === 'yerushalmi' ? t('Jeruschalmi') + ' ' : '') + b.title.replace(/^Jerusalem Talmud /, ''))}</option>`).join('');
    }
    form.addEventListener('click', e => { const b = e.target.closest('[data-gc]'); if (!b) return; $('#gCorpus').value = b.dataset.gc; token++; $('#sOut').replaceChildren(); $('#sInfo').textContent = ''; for (const id of ['sChart', 'sSumPanel', 'sExport', 'sReadBtn', 'sResearchBtn']) { const el = $('#' + id); if (el) el.hidden = true; } fillBooks().catch(() => {}); window.dispatchEvent(new CustomEvent('safran-word-corpus', {detail:b.dataset.gc})); });
    tierBar.addEventListener('click', e => { const b = e.target.closest('[data-tier]'); if (!b) return; const k = +b.dataset.tier; if (tiersOn.has(k)) tiersOn.delete(k); else tiersOn.add(k); if (!tiersOn.size) tiersOn.add(k); run(); });
    const params = () => { const g = {}; for (const [k, id] of Object.entries(IDS)) { const v = $('#' + id)?.value; if (v) g[k] = v; } return g; };
    const Morph = () => window.Morph, BMi = () => window.BavliMorph ? m => window.BavliMorph.mainIndex(m) : null;
    const desc = code0 => { const [code, subj] = String(code0 || '').split('~'); if (!code || !Morph()) return code || ''; try { const d = Morph().decode(code, '1'), mi = BMi(), s = d.segs[mi ? mi(code) : d.main] || {}; return [s.pos, s.stem, s.tense, s.info, subj && t('Subjekt') + ' ' + subj[0] + '. ' + ({m:'m.', f:'f.', c:'c.'}[subj[1]] || '') + ' ' + ({s:'Sg.', p:'Pl.'}[subj[2]] || '')].filter(Boolean).join(' · '); } catch { return code; } };
    const short = s => s.replace(/^Jerusalem Talmud /, t('Jeruschalmi') + ' ').replace(/ \(Lieberman\)$/, '');
    let token = 0;
    // Treffer → gewohnte Ergebnisanzeige (Verteilung, Bücherleiste, Export, „Als Lesetext“, „Treffer sammeln“)
    function show(my, hits, info, bookName, books) { // books: Bücher statt Traktate
      const byBook = new Map(), tierN = [0, 0, 0, 0];
      for (const h of hits) { byBook.set(h.book, (byBook.get(h.book) || 0) + 1); if (h.tier != null) tierN[h.tier]++; }
      const sel = hits.filter(h => h.tier == null || tiersOn.has(h.tier)), counts = new Map(); for (const h of sel) counts.set(h.book, (counts.get(h.book) || 0) + 1);
      const onlyBook = book.value !== '', per = onlyBook ? 1000 : 25, shown = [], seen = new Map();
      for (const h of sel) { const n = seen.get(h.book) || 0; if (n < per) { shown.push(h); seen.set(h.book, n + 1); } if (shown.length >= 1000) break; }
      tierBar.hidden = !hits.some(h => h.tier != null);
      tierBar.innerHTML = `<span class="muted">${esc(t('Herkunft'))}:</span> ` + TIERS.map((l, i) => tierN[i] ? `<button type="button" class="tsTier t${i}" data-tier="${i}" aria-pressed="${tiersOn.has(i)}">${esc(t(l))} <small>${tierN[i].toLocaleString(I18N.loc)}</small></button>` : '').join(' ');
      const results = shown.map(h => ({external:true, kind:'he', title:bookName(h.book), versionTitle:h.version || '', rel:h.rel, path:h.path, loc:{path:h.locPath, label:h.label}, where:h.where,
        tl:h.tl, note:h.desc != null ? `<bdi lang="arc">${esc(h.head)}</bdi> (${esc(h.gloss)}) · ${esc(h.desc)}` : `<bdi lang="he">${esc(h.head)}</bdi>${h.lang === 'A' ? ' (' + esc(t('aram.')) + ')' : ''}${h.code ? ' · ' + esc(desc(h.code)) : ''}`, head:h.desc != null && !h.tl ? '' : h.head, tier:h.tier, tierLabel:h.tier != null ? TIERS[h.tier] : '',
        snippet:{before:'', hit:h.form || '', after:''}, words:h.form ? [h.form] : [], ctx:h.ctx}));
      const stats = [...counts].map(([b, n]) => ({title:bookName(b), n}));
      const titleToBook = new Map([...counts.keys()].map(b => [bookName(b), b]));
      ui.showExternal({results, stats, onlyTitle:onlyBook && stats.length ? stats[0].title : null, dist:stats.map(x => ({t:x.title, v:'', k:'he', h:x.n, o:x.n})), query:$('#gQuery').value.trim(),
        info:t(books ? '{} Wortvorkommen · {} Bücher' : '{} Wortvorkommen · {} Traktate', sel.length.toLocaleString(I18N.loc), counts.size) + (sel.length > shown.length ? ' · ' + t(books ? 'Gezeigt: je Buch die ersten 25; Buch wählen, um alle zu sehen.' : 'Gezeigt: je Traktat die ersten 25; Traktat wählen, um alle zu sehen.') : '') + (info ? ' · ' + info : ''),
        onBook:title => { const b = title == null ? null : titleToBook.get(title); book.value = b == null ? '' : String(b); run(); }});
      // Satzausschnitt nachladen
      results.slice(0, 300).forEach((r, i) => { Promise.resolve(r.ctx?.()).then(sn => { if (my === token && sn) ui.setSnippet(i, sn); }).catch(() => {}); });
    }
    async function run() {
      const my = ++token, G = params(), q = $('#gQuery').value.trim(), c = corpus(), onlyBook = book.value === '' ? null : +book.value, role = $('#gRoleL').hidden ? '' : $('#gRole').value;
      if (!Object.keys(G).length && !q && !role) { $('#gError').hidden = false; $('#gError').textContent = t('Wähle Wortmerkmale oder gib ein Wort bzw. Lemma ein.'); return; }
      $('#gError').hidden = true; $('#sInfo').textContent = t('Suche läuft …'); $('#sOut').innerHTML = '';
      const mi = BMi(), has = Object.keys(G).length, cache = new Map(), ok = code => { if (!has) return true; if (!cache.has(code)) cache.set(code, gramTest(G, gramOf(code, mi))); return cache.get(code); }, qf = fold(q);
      // Platzhalter: * beliebig viele, ? genau ein Buchstabe (auf Konsonanten)
      const wild = /[*?]/.test(q) ? new RegExp('^' + q.split('').map(ch => ch === '*' ? '.*' : ch === '?' ? '.' : fold(ch)).join('') + '$') : null;
      const qm = x => wild ? wild.test(fold(x)) : fold(x) === qf;
      if (c === 'targum') return runTargum(my, G, q, qm, onlyBook);
      if (RAB[c]) {
        const {D, byCorpus, forms} = await getMT(); if (my !== token) return;
        const hits = byCorpus[RAB[c]].filter(h => (onlyBook == null || h.w === onlyBook) && (!q || qm(h.head) || qm(h.form)) && ok(h.code)).map(h => {
          const [w, path, label] = D.places[h.loc], [title, version, rel] = D.works[w], parts = path.filter(n => n !== '').map(n => typeof n === 'number' ? n + 1 : n);
          return {book:w, head:h.head, form:h.form, code:h.code, tier:h.tier, version, rel, path:[...path, +label - 1], locPath:path, label, where:[...parts, label].join(':') + ' · ' + t('Wort') + ' ' + (h.tok + 1),
            ctx:() => { const a = forms.get(h.loc) || [], from = Math.max(0, h.tok - 5), to = Math.min(a.length, h.tok + 6), pick = (x, y) => a.slice(x, y).filter(Boolean).join(' '); return {before:(from > 0 ? '… ' : '') + pick(from, h.tok) + ' ', hit:a[h.tok] || h.form, after:' ' + pick(h.tok + 1, to) + (to < a.length ? ' …' : '')}; }};
        });
        return show(my, hits, '', w => short(D.works[w][0]));
      }
      const K = await getKit(); if (my !== token) return;
      const {cat} = K, okCode = new Set(); cat.codes.forEach((code, i) => { if (i && ok(code)) okCode.add(i); });
      const okBook = b => (onlyBook == null || b === onlyBook) && (role ? cat.books[b].corpus === 'bavli' : c === 'talmud' ? cat.books[b].corpus !== 'tosefta' : cat.books[b].corpus === c);
      const raw = [];
      if (q) { const ids = wild ? [...K.byFold].filter(([k]) => wild.test(fold(k))).flatMap(([, v]) => v) : K.byFold.get(K.fold(q)) || [], chunks = new Map(await Promise.all([...new Set(ids.map(i => i % cat.lch))].map(n => K.chunk('l' + n).then(x => [n, x]))));
        for (const li of ids) for (const [form, ci, packed] of chunks.get(li % cat.lch)?.[li] || []) if (okCode.has(ci) || !has) for (const p of K.unpack(packed)) raw.push([p, li, ci, form]); }
      else { const chunks = new Map(await Promise.all([...new Set([...okCode].map(ci => ci % cat.cch))].map(n => K.chunk('c' + n).then(x => [n, x]))));
        for (const ci of okCode) for (const [li, packed] of chunks.get(ci % cat.cch)?.[ci] || []) for (const p of K.unpack(packed)) raw.push([p, li, ci, '']); }
      if (my !== token) return;
      const hits = raw.filter(([p]) => okBook(cat.segs[(p >> 2) >> 12][0])).sort((a, b) => a[0] - b[0]).map(([p, li, ci, form]) => {
        const seg = (p >> 2) >> 12, tok = (p >> 2) & 4095, s = cat.segs[seg], b = cat.books[s[0]], a = s[1], first = a.findIndex(Number.isInteger), split = Math.min(a.length - 1, first + 1), locPath = a.slice(0, split), label = a.slice(split).map(x => x + 1).join(':');
        const parts = locPath.map(x => x + 1); if (b.corpus === 'bavli' && window.Reader?.dafLabel) parts[0] = window.Reader.dafLabel(locPath[0]);
        const [lemma, lang] = cat.lemmas[li];
        return {book:s[0], tok, head:lemma, lang, form, code:cat.codes[ci], tier:p & 3, version:'merged', rel:relOf(b.title, 'merged'), path:a, locPath, label, where:[...parts, label].join(':') + ' · ' + t('Wort') + ' ' + (tok + 1),
          ctx:K.context ? () => K.context({unit:seg, token:tok, title:b.title, version:'merged', targetForms:{includes:() => true}}, 5).then(part => { if (!part) return null; const i = part.he.findIndex(w => w.on);
            return {before:(part.before ? '… ' : '') + part.he.slice(0, i).map(w => w.t).join(' ') + ' ', hit:part.he[i]?.t || form, after:' ' + part.he.slice(i + 1).map(w => w.t).join(' ') + (part.after ? ' …' : '')}; }) : null};
      });
      if (role) { // Satzfunktion aus der Bavli-Wortbestimmung (gemara/<traktat>.js), je Traktat nachgeladen
        $('#sInfo').textContent = t('Satzfunktionen werden geladen …');
        const need = [...new Set(hits.map(h => h.book))], data = new Map(await Promise.all(need.map(b => { const title = cat.books[b].title, slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          return load('gemara/' + slug + '.js', () => window.GEMARA_CARDS?.[title]).then(g => [b, g]).catch(() => [b, null]); })));
        if (my !== token) return;
        const roleOf = h => { const g = data.get(h.book), i = g?.units[JSON.stringify(h.path)]?.[h.tok], r = i == null ? null : g.readings[i]; return r?.[2]?.[0]?.[4] || ''; };
        return show(my, hits.filter(h => roleOf(h) === role), t('Satzfunktion') + ': ' + t(role), b => short(cat.books[b].title));
      }
      return show(my, hits, '', b => short(cat.books[b].title));
    }
    form.addEventListener('submit', e => { if (!corpus()) return; e.preventDefault(); e.stopImmediatePropagation(); run().catch(() => { $('#sInfo').textContent = t('Die Suche ist fehlgeschlagen.'); }); }, true);
    for (const g of $('#gStem').querySelectorAll('optgroup')) g.label = t(g.label); // Sprache der Oberfläche
    applyCaps('');
    window.LibraryTalmudSearch.setCorpus = c => { $('#gCorpus').value = c; return fillBooks().catch(() => {}); };
    return {run};
  }
  return {create, gramOf, gramTest};
})();
