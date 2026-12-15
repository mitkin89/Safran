// Grammatiksuche im Talmud (Bavli, Jeruschalmi) über den Talmud-Index (tools/talmud-index): dieselben Wortmerkmale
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

  function create({$, esc, load, readSource, openRef, showResults}) {
    const t = (s, ...a) => window.I18N ? I18N.t(s, ...a) : s, MR = () => window.MidrashRabbah;
    const form = $('#gForm'), book = $('#gBook'), tanachOptions = book.innerHTML;
    // Korpus- und Herkunftsauswahl vor dem Buch
    const corpusSel = document.createElement('label'); corpusSel.innerHTML = `${esc(t('Korpus'))} <select id="gCorpus"><option value="">${esc(t('Tanach (Westminster)'))}</option><option value="bavli">${esc(t('Bavli'))}</option><option value="yerushalmi">${esc(t('Jeruschalmi'))}</option><option value="talmud">${esc(t('Bavli und Jeruschalmi'))}</option></select>`;
    const tierSel = document.createElement('label'); tierSel.hidden = true;
    tierSel.innerHTML = `${esc(t('Herkunft'))} <select id="gTier"><option value="3">${esc(t('alle Bestimmungen'))}</option><option value="2">${esc(t('ohne unsichere'))}</option><option value="1">${esc(t('KI im Satz oder Maʾagarim'))}</option><option value="0">${esc(t('nur von Maʾagarim bestätigt'))}</option></select>`;
    book.closest('label').before(corpusSel); book.closest('label').after(tierSel);
    // aramäische Stämme in der Stammauswahl (für den Talmud; die Tanach-Suche nutzt dieselben Buchstaben)
    const stem = $('#gStem'), have = new Set([...stem.options].map(o => o.value));
    for (const [v, l] of [['a', 'Af‘el'], ['i', 'Itpe‘el'], ['Q', 'Pe‘il']]) if (!have.has(v)) stem.insertAdjacentHTML('beforeend', `<option value="${v}">${esc(l)} (${esc(t('aram.'))})</option>`);
    const note = form.querySelector('p.muted:last-of-type'), noteTanach = note?.textContent || '';
    let kit = null;
    const getKit = async () => kit || (kit = await MR().talmudSearchKit(load, readSource));
    const corpus = () => $('#gCorpus').value;
    async function fillBooks() {
      const c = corpus(); tierSel.hidden = !c;
      if (!c) { book.innerHTML = tanachOptions; if (note) note.textContent = noteTanach; return; }
      if (note) note.textContent = t('Durchsucht Safrans Wortbestimmung des Talmud. Die Bestimmungen sind Vorschläge (KI und maschineller Vergleich); „Herkunft“ schränkt auf besser gestützte Lesungen ein.');
      book.innerHTML = `<option value="">${esc(t('Alle Traktate'))}</option>`;
      const {cat} = await getKit();
      book.innerHTML += cat.books.map((b, i) => [b, i]).filter(([b]) => c === 'talmud' || b.corpus === c)
        .map(([b, i]) => `<option value="${i}">${esc((b.corpus === 'yerushalmi' ? t('Jeruschalmi') + ' ' : '') + b.title.replace(/^Jerusalem Talmud /, ''))}</option>`).join('');
    }
    $('#gCorpus').addEventListener('change', () => { fillBooks().catch(() => {}); });
    const params = () => { const g = {}; for (const [k, id] of Object.entries(IDS)) { const v = $('#' + id)?.value; if (v) g[k] = v; } return g; };

    let token = 0;
    async function run() {
      const my = ++token, G = params(), q = $('#gQuery').value.trim(), c = corpus(), maxTier = +$('#gTier').value, onlyBook = book.value === '' ? null : +book.value;
      if (!Object.keys(G).length && !q) { $('#gError').hidden = false; $('#gError').textContent = t('Wähle Wortmerkmale oder gib ein Wort bzw. Lemma ein.'); return; }
      $('#gError').hidden = true;
      const out = $('#sOut'), info = $('#sInfo');
      showResults?.(); info.textContent = t('Suche läuft …'); out.innerHTML = '';
      const K = await getKit(); if (my !== token) return;
      const {cat} = K, BM = window.BavliMorph, mainIndex = BM ? m => BM.mainIndex(m) : null;
      const okCode = new Set(); cat.codes.forEach((code, i) => { if (i && (!Object.keys(G).length || gramTest(G, gramOf(code, mainIndex)))) okCode.add(i); });
      const okBook = b => (onlyBook == null || b === onlyBook) && (c === 'talmud' || cat.books[b].corpus === c);
      const hits = []; // [pos, lemmaIdx, codeIdx]
      if (q) { // Grundform (Konsonanten wie in der Wortkarte)
        const ids = K.byFold.get(K.fold(q)) || [], chunks = new Map(await Promise.all([...new Set(ids.map(i => i % cat.lch))].map(n => K.chunk('l' + n).then(x => [n, x]))));
        for (const li of ids) for (const [, ci, packed] of chunks.get(li % cat.lch)?.[li] || []) if (okCode.has(ci) || !Object.keys(G).length) for (const p of K.unpack(packed)) hits.push([p, li, ci]);
      } else {
        const need = [...new Set([...okCode].map(ci => ci % cat.cch))], chunks = new Map(await Promise.all(need.map(n => K.chunk('c' + n).then(x => [n, x]))));
        for (const ci of okCode) for (const [li, packed] of chunks.get(ci % cat.cch)?.[ci] || []) for (const p of K.unpack(packed)) hits.push([p, li, ci]);
      }
      if (my !== token) return;
      const sel = hits.filter(([p]) => (p & 3) <= maxTier && okBook(cat.segs[(p >> 2) >> 10][0])).sort((a, b) => a[0] - b[0]);
      const byBook = new Map(), byTier = [0, 0, 0, 0];
      for (const [p] of sel) { const b = cat.segs[(p >> 2) >> 10][0]; byBook.set(b, (byBook.get(b) || 0) + 1); byTier[p & 3]++; }
      info.textContent = t('{} Wortvorkommen · {} Traktate', sel.length.toLocaleString(I18N.loc), byBook.size) + ' · ' + K.tiers.map((x, i) => byTier[i] ? t(x) + ' ' + byTier[i].toLocaleString(I18N.loc) : '').filter(Boolean).join(' · ');
      const per = onlyBook != null ? 500 : 25, shown = [], seen = new Map();
      for (const h of sel) { const b = cat.segs[(h[0] >> 2) >> 10][0], n = seen.get(b) || 0; if (n < per) { shown.push(h); seen.set(b, n + 1); } if (shown.length >= 1000) break; }
      const Morph = window.Morph, desc = code => { if (!code || !Morph) return code; try { const d = Morph.decode(code, '1'), m = mainIndex ? mainIndex(code) : d.main, s = d.segs[m] || {}; return [s.pos, s.stem, s.tense, s.info].filter(Boolean).join(' · '); } catch { return code; } };
      const ref = h => { const s = cat.segs[(h[0] >> 2) >> 10], b = cat.books[s[0]], a = s[1], first = a.findIndex(Number.isInteger), split = Math.min(a.length - 1, first + 1), path = a.slice(0, split), label = a.slice(split).map(x => x + 1).join(':');
        const parts = path.map(x => x + 1); if (b.corpus === 'bavli' && window.Reader?.dafLabel) parts[0] = window.Reader.dafLabel(path[0]);
        return {b, path, label, text:b.title.replace(/^Jerusalem Talmud /, t('Jeruschalmi') + ' ') + ' ' + [...parts, label].join(':')}; };
      const books = [...byBook].map(([b, n]) => `<button type="button" class="apChip" data-tbook="${b}">${esc(cat.books[b].title.replace(/^Jerusalem Talmud /, t('Jeruschalmi') + ' '))} <small>${n}</small></button>`).join(' ');
      out.innerHTML = (byBook.size > 1 ? `<div class="tsBooks">${books}</div>` : '') + shown.map((h, i) => { const r = ref(h), [lemma, lang] = cat.lemmas[h[1]];
        return `<div class="tsRes" tabindex="0" data-ti="${i}"><span class="t">${esc(r.text)}</span> <span class="muted">· ${esc(t('Wort'))} ${((h[0] >> 2) & 1023) + 1} · <bdi lang="he">${esc(lemma)}</bdi>${lang === 'A' ? ' (' + esc(t('aram.')) + ')' : ''} · ${esc(desc(cat.codes[h[2]]))} · <i>${esc(t(K.tiers[h[0] & 3]))}</i></span><div class="tsCtx" dir="rtl" lang="he"></div></div>`; }).join('')
        + (sel.length > shown.length ? `<p class="muted">${esc(t('Gezeigt: je Traktat die ersten 25; Traktat wählen, um alle zu sehen.'))}</p>` : '');
      out._ts = {shown, ref};
      out.onclick = e => { const tb = e.target.closest('[data-tbook]'); if (tb) { book.value = tb.dataset.tbook; run(); return; }
        const row = e.target.closest('.tsRes'); if (!row || !out._ts) return; const h = out._ts.shown[+row.dataset.ti], r = out._ts.ref(h);
        openRef({title:r.b.title, path:r.path, label:r.label, version:'merged', corpus:r.b.corpus}, e); };
      // Kontext der gezeigten Treffer nachladen (Wörter um das Treffwort, aus dem Lesetext)
      if (K.context) for (const [i, h] of shown.slice(0, 200).entries()) {
        const s = cat.segs[(h[0] >> 2) >> 10], hit = {unit:(h[0] >> 2) >> 10, token:(h[0] >> 2) & 1023, title:cat.books[s[0]].title, version:'merged', targetForms:null};
        K.context({...hit, targetForms:{includes:() => true}}).then(part => { if (my !== token || !part) return; const el = out.querySelector(`.tsRes[data-ti="${i}"] .tsCtx`); if (el) el.innerHTML = (part.before ? '… ' : '') + part.he.map(w => w.on ? `<mark class="tsHit">${esc(w.t)}</mark>` : esc(w.t)).join(' ') + (part.after ? ' …' : ''); }).catch(() => {});
      }
    }
    form.addEventListener('submit', e => { if (!corpus()) return; e.preventDefault(); e.stopImmediatePropagation(); run().catch(() => { $('#sInfo').textContent = t('Die Suche ist fehlgeschlagen.'); }); }, true);
    return {run};
  }
  return {create, gramOf, gramTest};
})();
