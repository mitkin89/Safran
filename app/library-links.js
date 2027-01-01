// LibraryLinks: eigener Zustand und explizite Anbindung an den Leser.
window.LibraryLinks = (() => {
  'use strict';
  function create(host) {
  // ---------- Verknüpfungen ----------
  const LK = window.links;
  let linksReady = false;
  let secLinks = [];   // Verknüpfungen des angezeigten Abschnitts
  let lkVerse = null;  // null = ganzer Abschnitt
  async function refreshLinkStatus() {
    const st = await LK.status();
    linksReady = st.complete;
    host.$('#lkInfo').textContent = st.complete ? '✓ vollständig vorhanden' : st.done.length ? `${st.done.length} von ${st.total} Dateien verarbeitet` : 'noch nicht heruntergeladen';
    host.$('#lkGet').textContent = st.complete ? 'Erneut prüfen' : st.done.length ? 'Fortsetzen' : 'Verknüpfungen herunterladen';
    host.$('#lkGet').disabled = st.complete;
    return st;
  }
  host.$('#lkGet').onclick = async () => {
    host.$('#lkGet').disabled = true; host.$('#lkStop').disabled = false; host.$('#lkProg').hidden = false;
    const r = await LK.build();
    host.$('#lkStop').disabled = true; host.$('#lkProg').hidden = true;
    await refreshLinkStatus();
    if (r.error) host.$('#lkInfo').textContent = '⚠ ' + r.error;
    else if (r.failed && r.failed.length) host.$('#lkInfo').textContent += ` · ${r.failed.length} Fehler (erneut starten zum Fortsetzen)`;
    if (host.view) host.renderSection();
  };
  host.$('#lkStop').onclick = () => LK.cancel();
  LK.onProgress(p => { host.$('#lkProg').value = p.file - (/fertig/.test(p.phase) ? 0 : 1); host.$('#lkInfo').textContent = `${p.phase} (${p.file}/${p.total})`; });

  // Parallelstellen (ETCBC Parallels, ab 75 % Ähnlichkeit) als zusätzliche Verknüpfungen
  const parRows = (title, ch) => {
    const P = (window.PARALLELS || {})[title + ' ' + ch], rows = [];
    if (P) for (const v of Object.keys(P)) for (const s of P[v]) { const [ref, sim] = s.split('~'); rows.push({ v1: +v, v2: +v, other: ref, type: sim + ' %', cat: 'Parallelstellen' }); }
    return rows;
  };
  const verseOf = lab => (/^\d+$/.test(lab) ? +lab : null);
  // Auswahl im Verknüpfungs-Fenster: Vers (5) oder bei dreistufiger Zählung die Zeile „Kapitel:Absatz“ („10:5“, z. B. Josephus)
  const rowOf = lab => { const v = verseOf(lab); return v != null ? v : /^\d+:\d+$/.test(lab || '') ? String(lab) : null; };
  const hitsRow = (x, r) => {
    if (r == null || x.v1 === 0) return true;
    if (typeof r === 'number') return r >= x.v1 && r <= x.v2;
    const [c, p] = r.split(':').map(Number);
    return x.sub ? c === x.sub[0] && p >= x.sub[1] && p <= x.sub[2] : c >= x.v1 && c <= x.v2;
  };
  // Pfad ohne den namenlosen Hauptteil von Werken mit eigenem Vorwort (['', 12] = Buch 13 der „Altertümer“)
  const numPath = s => (s && s.path || []).filter(x => x !== '');
  // ---------- Mischna ↔ Talmud: kleiner Sprung „→ Talmud“ an jeder Mischna, „→ Mischna 1:1“ im Daf, wo eine Mischna beginnt ----------
  // Quelle: mitgelieferte Tabelle (bundled/mishnah_talmud.json) und, wenn heruntergeladen, Sefarias Verknüpfungen vom Typ „mishnah in talmud“.
  // Der Sprung geht über jumpTo – dort gilt die übliche Fassungswahl (deutsche Fassung, wenn vorhanden und eingestellt).
  let MT = null;
  const mtLoad = (async () => { let t = {}; try { if (LK.mishnahTalmud) t = await LK.mishnahTalmud(); } catch { /* ohne Tabelle */ } MT = window.MishTal ? window.MishTal.index(t || {}) : null; })();
  function markMishTal(chap, rows) {
    if (!host.view || !host.view.group || host.view.sres) return;
    const title = host.view.group.title, isM = /^Mishnah /.test(title);
    const per = new Map(); // Zeile -> Ziele (ohne Doppelte)
    const add = (v, ref) => { let a = per.get(v); if (!a) per.set(v, (a = [])); const k = ref.replace(/(\d[ab]?)-.*$/, '$1'); if (!a.some(x => x.replace(/-.*$/, '') === k)) a.push(ref); };
    const labs = host.$$('#rOut .row[data-l]').map(r => verseOf(r.dataset.l)).filter(v => v != null);
    if (MT && MT.has(title)) {
      if (isM) { if (/^\d+$/.test(chap)) for (const v of labs) MT.toTalmud(title, chap, v).forEach(r => add(v, r)); }
      else for (const [seg, ref] of MT.startsOn(title, chap)) add(seg, ref);
    }
    for (const x of rows || []) {
      if (x.type !== 'mishnah in talmud' || !(x.v1 > 0)) continue;
      if (isM) { if (!/^Mishnah /.test(x.other)) for (const v of labs) if (v >= x.v1 && v <= x.v2) add(v, x.other); }
      else if (/^Mishnah /.test(x.other)) add(x.v1, x.other);
    }
    const have = localTitles();
    host.$$('#rOut .row[data-l]').forEach(r => {
      const lab = r.querySelector('.lab'); if (!lab) return;
      lab.querySelectorAll('.mtj:not(.mtt)').forEach(x => x.remove()); // nur die eigenen Talmud-Marken (Tosefta-Marken pflegt markTosefta)
      const v = verseOf(r.dataset.l), refs = v == null ? null : per.get(v);
      if (!refs) return;
      const ok = refs.filter(ref => have.has(splitOther(ref)));
      if (!ok.length) return;
      const tail = ref => ref.slice(splitOther(ref).length).trim().replace(/-/g, '–');
      const text = isM ? I18N.t('→ Talmud') : I18N.t('→ Mischna {}', ok.map(tail).join(', '));
      const tip = (isM ? I18N.t('Diese Mischna im Talmud öffnen: {}', ok.join(' · ')) : I18N.t('Diese Mischna im Mischna-Traktat öffnen: {}', ok.join(' · ')));
      window.RowBadge.add(r, { cls: 'mtj', dir: 'auto', text, tip, attrs: { 'data-ref': ok[0] } });
    });
  }
  // ---------- Mischna ↔ Tosefta: „→ Tosefta 4:4“ an jeder Mischna, „→ Mischna 5:1“ an jeder Halacha ----------
  // Quelle: Digital-Mishnah-Verknüpfungen (mishnah-tosefta-index.js, erst bei Bedarf geladen). Ziel ist Safrans eigene Fassung
  // der Wiener Handschrift; hervorgehoben werden die vom Projekt verknüpften Wörter (in anderen Fassungen per Wortabgleich).
  let TF = null; const tfLoad = () => TF || (TF = window.loadScript('mishnah-tosefta-index.js', () => window.MISHNAH_TOSEFTA_INDEX)
    .then(() => window.MISHNAH_TOSEFTA_INDEX || { links: [] }, () => ({ links: [] })));
  const tfSkel = w => { const c = String(w).replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, x => 'כמנפצ'['ךםןףץ'.indexOf(x)]); return c ? c[0] + c.slice(1).replace(/[וי]/g, '') : ''; };
  const tfViennaCache = new Map();
  async function tfVienna(title, refs) { // Wörter der Wiener Fassung für diese Halachot
    const vt = TF && (await TF).version, rel = `own/${title}/he/${vt}.json`;
    let d = tfViennaCache.get(rel); if (!d) { try { d = await host.O.read(rel); } catch { d = null; } tfViennaCache.set(rel, d); }
    const text = d && (Array.isArray(d.text) ? d.text : d.text?.['']);
    return refs.flatMap(ref => { const [c, h] = ref.split(':').map(Number); return String(text?.[c - 1]?.[h - 1] || '').split(/\s+/).filter(Boolean); });
  }
  // Längste gemeinsame Teilfolge (Konsonanten ohne ו/י): welche Tokens eines Textes den verknüpften Wörtern entsprechen
  function tfMatch(tokens, needle) {
    const a = tokens.map(tfSkel), b = needle.map(tfSkel), n = a.length, m = b.length; if (!n || !m || n * m > 4e6) return new Set();
    const T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] && a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const hit = []; let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] && a[i] === b[j]) { hit.push(i); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
    if (hit.length < Math.min(2, m)) return new Set();
    // nur der dichte Bereich: Ausreißer weit vor oder hinter den übrigen Treffern weglassen
    const lo = hit[Math.floor(hit.length * .1)], hi = hit[Math.ceil(hit.length * .9) - 1], pad = m;
    return new Set(hit.filter(k => k >= lo - pad && k <= hi + pad));
  }
  function tfMarkNode(root, pick) { // pick(tokens) -> Set der zu markierenden Token-Nummern
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), toks = []; let node;
    while ((node = walker.nextNode())) { if (node.parentElement.closest('.lab, .note, sup, .tfmk')) continue; for (const m of node.textContent.matchAll(/\S+/g)) if (/[א-ת]/.test(m[0])) toks.push({ node, start: m.index, end: m.index + m[0].length, text: m[0] }); }
    const sel = pick(toks.map(t => t.text)); if (!sel.size) return 0;
    const by = new Map(); [...sel].forEach(k => { const t = toks[k]; if (!by.has(t.node)) by.set(t.node, []); by.get(t.node).push(t); });
    for (const [tn, ts] of by) { const f = document.createDocumentFragment(), x = tn.textContent; let at = 0; for (const t of ts.sort((p, q) => p.start - q.start)) { f.append(x.slice(at, t.start)); const sp = document.createElement('span'); sp.className = 'pvhl tfmk'; sp.textContent = x.slice(t.start, t.end); f.append(sp); at = t.end; } f.append(x.slice(at)); tn.replaceWith(f); }
    return sel.size;
  }
  const tfHtml = (words, sel) => words.map((w, i) => sel.has(i) ? `<span class="pvhl">${host.esc(w)}</span>` : host.esc(w)).join(' ');
  // Anbieter im gemeinsamen Verweismodell (xref-registry.js): Mischna ↔ Talmud (mitgelieferte Tabelle) und Mischna ↔ Tosefta (Digital Mishnah)
  let TFD = null; // erst gesetzt, wenn die Tosefta-Tabelle ohnehin geladen wird (markTosefta, Vorschau, Sprung)
  if (window.Xref) {
    window.Xref.register('mishtal', {
      has: title => !!MT && MT.has(title),
      query(title, chap, v) {
        if (!MT) return [];
        if (/^Mishnah /.test(title)) return v == null ? [] : MT.toTalmud(title, chap, v).map(ref => ({ from: { title, chap: String(chap), v1: +v, v2: +v }, target: ref, kind: 'mishnah in talmud', source: 'Mischna–Talmud-Tabelle', proof: 'bundled/mishnah_talmud.json', checked: true }));
        const segs = v == null ? MT.startsOn(title, chap) : MT.toMishnah(title, chap, v).map(ref => [+v, ref]);
        return segs.map(([seg, ref]) => ({ from: { title, chap: String(chap), v1: +seg, v2: +seg }, target: ref, kind: 'mishnah in talmud', source: 'Mischna–Talmud-Tabelle', proof: 'bundled/mishnah_talmud.json', checked: true }));
      },
    });
    window.Xref.register('tosefta', {
      has: title => /^Mishnah |^Tosefta /.test(title),
      query(title, chap, v) {
        if (!TFD) return [];
        const ref = v == null ? null : chap + ':' + v, isM = /^Mishnah /.test(title), out = [];
        TFD.links.forEach((e, k) => {
          let refs, target;
          if (isM) { if (e[0] !== title) return; refs = e[1]; target = e[2] + ' ' + e[3][0]; }
          else { const own = e[2] === title ? e[3] : (e[6].find(([t]) => t === title) || [])[1]; if (!own) return; refs = own; target = e[0] + ' ' + e[1][0]; }
          const hit = refs.filter(r => ref ? r === ref : r.split(':')[0] === String(chap)); if (!hit.length) return;
          const n = hit.map(r => +r.split(':')[1]);
          out.push({ from: { title, chap: String(chap), v1: Math.min(...n), v2: Math.max(...n) }, target, kind: 'tosefta', source: 'Digital Mishnah', proof: 'Digital Mishnah mtalignment · ' + (TFD.version || ''), checked: false, data: { index: k } });
        });
        return out;
      },
    });
  }
  async function markTosefta(chap) {
    if (!host.view || !host.view.group || host.view.sres || !/^\d+$/.test(String(chap))) return;
    const title = host.view.group.title, isM = /^Mishnah |^Pirkei Avot$/.test(title), isT = /^Tosefta /.test(title);
    if (!isM && !isT) return;
    const ix = TFD = await tfLoad(), token = host.view && host.view.idx + ':' + host.view.group.key; if (!ix.links.length) return;
    const have = localTitles();
    host.$$('#rOut .row[data-l]').forEach(r => {
      const lab = r.querySelector('.lab'); if (!lab) return;
      lab.querySelectorAll('.mtt').forEach(x => x.remove());
      const v = verseOf(r.dataset.l); if (v == null) return;
      const ref = chap + ':' + v, seen = new Set();
      ix.links.forEach((e, k) => {
        let target;
        if (isM) { if (e[0] !== title || !e[1].includes(ref) || !have.has(e[2])) return; target = e[2] + ' ' + e[3][0]; }
        else { const own = e[2] === title && e[3].includes(ref), alt = e[6].some(([t, rs]) => t === title && rs.includes(ref)); if (!own && !alt) return; target = e[0] + ' ' + e[1][0]; }
        if (seen.has(target)) return; seen.add(target);
        const tail = target.replace(/^.* (\d+:\d+)$/, '$1');
        const text = isM ? I18N.t('→ Tosefta {}', tail) : I18N.t('→ Mischna {}', tail);
        window.RowBadge.add(r, { cls: 'mtj mtt', dir: 'auto', text, tip: I18N.t('Parallelstelle öffnen: {}', target), attrs: { 'data-ref': target, 'data-tf': k, 'data-tfdir': isM ? 't' : 'm' } });
      });
    });
    if (!host.view || token !== host.view.idx + ':' + host.view.group.key) return;
  }
  // Vorschau beim Überfahren: Wiener Halacha bzw. Mischna mit den verknüpften Wörtern hervorgehoben
  async function tfPreview(j) {
    const e = (await tfLoad()).links[+j.dataset.tf]; if (!e) return '';
    const vw = await tfVienna(e[2], e[3]), span = vw.slice(e[4], e[5] + 1);
    if (j.dataset.tfdir === 't') return host.pvVer((await TF).version) + `<div class="pvp" dir="rtl" lang="he" data-he="1"><div class="phe">${tfHtml(vw, new Set(vw.map((_, i) => i).filter(i => i >= e[4] && i <= e[5])))}</div></div>`;
    let r; try { r = await LK.preview(e[0] + ' ' + e[1][0], ['he']); } catch { r = {}; }
    const part = (r.parts || []).find(p => p.he); if (!part) return '';
    const words = host.stripHe(part.items.join(' ')).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean);
    return host.pvVer(part.versionTitle) + `<div class="pvp" dir="rtl" lang="he" data-he="1"><div class="phe">${tfHtml(words, tfMatch(words, e[7] ? e[7].split(' ') : span))}</div></div>`;
  }
  async function tfJump(j, bg) {
    const e = (await tfLoad()).links[+j.dataset.tf]; if (!e) return;
    const toT = j.dataset.tfdir === 't', vw = await tfVienna(e[2], e[3]), span = vw.slice(e[4], e[5] + 1);
    await host.jumpTo(j.dataset.ref, bg); if (bg) return;
    const refs = toT ? e[3] : e[1].filter(r => r.split(':')[0] === e[1][0].split(':')[0]);
    // auf den fertig gezeichneten Abschnitt warten (Ereignis aus dem Leser), höchstens 2 s
    if (!host.$$('#rOut .row[data-l]').length) await new Promise(r => { const done = () => { window.removeEventListener('safran:rendered', done); clearTimeout(to); r(); }, to = setTimeout(done, 2000); window.addEventListener('safran:rendered', done); });
    // Die Ansicht kann nach dem Sprung noch nachrendern (Handschriften-Ansicht, Wortkarten): Markierung so lange erneuern, bis sie steht.
    const counts = {}; for (const ref of refs) counts[ref] = toT ? (await tfVienna(e[2], [ref])).length : 0;
    const want = j.dataset.ref.split(' ').slice(0, -1).join(' ');
    for (let round = 0, done = 0; round < 25 && done < 3; round++) {
      if (!host.view || host.view.group.title !== want) return;
      if (!host.$$('#rOut .tfmk').length) tfMarkRows(e, refs, counts, toT, span, round === 0); else done++;
      await new Promise(r => setTimeout(r, 200));
    }
  }
  function tfMarkRows(e, refs, counts, toT, span, scroll) {
    let first = null, offset = 0;
    for (const ref of refs) {
      const row = host.$$('#rOut .row[data-l]').find(r => r.dataset.l === ref.split(':')[1]); if (!row) continue;
      first = first || row;
      const needle = toT ? span : (e[7] ? e[7].split(' ') : span);
      const base = [...row.querySelectorAll('.mci-base-word')]; // Mischna in der Handschriften-Ansicht: einzelne Wortknoten
      if (base.length) { const sel = tfMatch(base.map(b => b.textContent), needle); base.forEach((b, i) => { if (sel.has(i)) b.classList.add('pvhl', 'tfmk'); }); }
      else for (const cell of row.querySelectorAll('.cell[dir="rtl"]')) {
        const vienna = toT && /\/he\/Codex Vienna/.test(cell.dataset.rel || '');
        tfMarkNode(cell, toks => vienna ? new Set(toks.map((_, i) => i + offset).filter(i => i >= e[4] && i <= e[5]).map(i => i - offset)) : tfMatch(toks, needle));
      }
      if (toT) offset += counts[ref];
    }
    if (first && scroll) first.scrollIntoView({ block: 'center' });
  }
  async function loadLinks(s) {
    host.loadTopics(s).catch(() => {}); try { host.mapRefresh(); } catch { /* Karte noch nicht bereit */ }
    try { host.anetRefresh(); } catch { /* ANET noch nicht bereit */ }
    secLinks = [];
    host.$('#lkBtn').hidden = true;
    if (!host.view) return;
    const first = s.label.split(' › ')[0];
    const np = numPath(s);
    let m = np.length === 1 && !s.label.includes('›') && first.match(/(\d+[ab]?)$/i);
    if (!m && np.length === 2 && np.every(x => typeof x === 'number')) m = [null, (np[0] + 1) + ':' + (np[1] + 1)]; // Band:Kapitel (z. B. Ginzbergs Legenden)
    if (!m && secNode(s)) m = [null, String(s.path[1] + 1)]; // Knoten:Kapitel (z. B. Mechiltha)
    if (!m) return;
    const token = host.view.idx + ':' + host.view.group.key;
    let rows;
    if (!MT) { try { await mtLoad; } catch { /* ohne Tabelle */ } if (!host.view || token !== host.view.idx + ':' + host.view.group.key) return; }
    markMishTal(m[1], []); // sofort aus der mitgelieferten Tabelle; Sefarias Verknüpfungen kommen unten dazu
    markTosefta(m[1]).catch(() => {});
    try { rows = await LK.section(secBook(host.view.group, s), m[1]); } catch { rows = []; } // auch ohne heruntergeladene Sefaria-Links: mitgelieferte Verknüpfungen
    rows = (Array.isArray(rows) ? rows : []).concat(parRows(secBook(host.view.group, s), m[1]));
    if (!host.view || token !== host.view.idx + ':' + host.view.group.key) return; // inzwischen woanders
    secLinks = rows;
    if (!rows.length) return;
    host.$('#lkBtn').hidden = false;
    host.btnLbl('#lkBtn', '🔗', 'Verknüpfungen', rows.length);
    markMishTal(m[1], rows); // Quellenhinweise „mishnah in talmud“ am Versrand ergänzen
    markTosefta(m[1]).catch(() => {});
    if (!host.$('#linkPanel').hidden) renderLinkPanel();
    if (host.cmtOpen) host.renderCmt();
  }
  host.$('#rOut').addEventListener('click', e => {
    const j = e.target.closest('.mtj');
    if (j && j.classList.contains('mtt')) { tfJump(j, host.BG(e)); return; }
    if (j) host.jumpTo(j.dataset.ref.replace(/(\d[ab]?)-.*$/, '$1'), host.BG(e));
  });
  host.$('#lkBtn').onclick = () => { lkVerse = null; renderLinkPanel(); };
  host.$('#lkWhole').onclick = () => {
    const rows=host.$$('#rOut .row[data-l]').filter(r=>rowOf(r.dataset.l)!=null),row=rows.find(r=>r.classList.contains('cmtrow'))||rows[0];
    lkVerse=lkVerse==null?rowOf(row?.dataset.l):null;renderLinkPanel();
  };
  host.$('#lkClose').onclick = () => { host.$('#linkPanel').hidden = true; };
  // Klick außerhalb des Verknüpfungen-Fensters schließt es (Klick auf die Verknüpfungs-Knöpfe, Menüs und Vorschau zählt nicht)
  document.addEventListener('mousedown', e => {
    if (host.$('#linkPanel').hidden || host.$('#linkPanel').classList.contains('docked') || !e.target.closest) return;
    if (e.target.closest('#dockTabs, #studyBtn, #linkPanel, #lkBtn, .lk, .slk, #ctxMenu, #lkHover, #suggest, #tip, #undoBar, dialog')) return;
    host.$('#linkPanel').hidden = true;
  }, true);
  host.$('#lkFilter').addEventListener('input', () => renderLinkPanel());
  const localTitles = () => new Set(host.groups.map(g => g.title));
  const splitOther = ref => window.Refs.bookOf(ref); // gemeinsamer Stellen-Zerleger (refs.js)
  // Reihenfolge wie in der Bibliotheksliste links: Kategorien und Buchtitel in derselben Sortierung
  const catCmp = (x, y, parent) => x === y ? 0 : (SefOrder.sortCats([x, y], parent)[0] === x ? -1 : 1);
  const titleCmp = (x, y) => x === y ? 0 : (SefOrder.sortTitles([x, y], t => t)[0] === x ? -1 : 1);
  function libCmpGroups(ga, gb) { // ga, gb: Bibliotheksbücher (oder null, wenn nicht in der Bibliothek)
    if (ga && !gb) return -1; if (!ga && gb) return 1; if (!ga) return 0;
    const pa = ga.categories || [], pb = gb.categories || [];
    for (let i = 0; i < Math.min(pa.length, pb.length); i++) { const c = catCmp(pa[i], pb[i], i ? pa[i - 1] : ''); if (c) return c; }
    if (pa.length !== pb.length) return pa.length < pb.length ? -1 : 1; // Bücher vor Unterkategorien
    return titleCmp(ga.title, gb.title);
  }
  // nur die 39 Bücher des Tanach selbst klappen im Verknüpfungen-Fenster auf; Kommentare, Targumim und alles andere bleiben zu
  const TANAKH_BOOKS = new Set('Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,I Samuel,II Samuel,I Kings,II Kings,Isaiah,Jeremiah,Ezekiel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Psalms,Proverbs,Job,Song of Songs,Ruth,Lamentations,Ecclesiastes,Esther,Daniel,Ezra,Nehemiah,I Chronicles,II Chronicles'.split(','));
  // Ginzbergs Legenden im Verknüpfungen-Fenster: „Legends of the Jews 1:2:5“ = Band 1, Kapitel II (Adam), Abschnitt der Gliederung, Absatz 5
  const LEG = 'Legends of the Jews';
  let legOl, legIdx = null; // Gliederung (outlines/Legends of the Jews.json), beim ersten Bedarf geladen
  function legLabel(ref) {
    const m = String(ref).slice(LEG.length + 1).match(/^(\d+):(\d+):(\d+)(?:-(?:\d+:\d+:)?(\d+))?/) || [0, 0, 0, 0];
    const vol = +m[1], chap = +m[2], par = +m[3];
    if (!legIdx && legOl) { // „Band:Kapitel“ -> { Titel, Abschnitte [[Absatz, Titel]] }
      legIdx = new Map();
      const T = (o, k) => (I18N.lang === 'en' && o[k + '_en']) || o[k + '_de'] || o[k] || '';
      for (const s of legOl.sections || []) for (const it of s.items || []) {
        const r = String(it.ref).match(/^(\d+):(\d+)/); if (!r) continue;
        legIdx.set(r[1] + ':' + r[2], { t: T(it, 'text'), subs: (it.sub || []).map(x => [+(String(x.ref).split(':')[2] || 1), T(x, 'text')]).sort((a, b) => a[0] - b[0]) });
      }
    }
    const c = legIdx && legIdx.get(vol + ':' + chap);
    let sub = ''; if (c) for (const [p, t] of c.subs) { if (p <= par) sub = t; else break; }
    const parText = m[4] && +m[4] !== par ? par + '–' + m[4] : String(par);
    const chapTitle = c ? c.t : '';
    return { vol, chap, par, parText, chapTitle, sub, short: `${vol}:${chap}:${par}`, full: `Band ${vol} Volume ${vol} ${chapTitle} ${sub}` };
  }
  // ----- Wörterbücher im Verknüpfungs-Fenster (Gruppe „Reference“) -----
  // Sefarias Wörterbuch-Verknüpfungen („Jastrow, אָב I 1“, „BDB Dictionary, …“, „Klein Dictionary, …“) gehen ins eingebundene Wörterbuch,
  // wenn es dasselbe gibt, sonst nach sefaria.org; dazu kommen die Zitate aus Safrans eigenen Wörterbüchern (Hamburger, Krauss, BDB, Gesenius, Jastrow …).
  const DICT_REF = /^([^,]+),\s*(.*[֐-׿].*?)(?:\s+\d+)?$/;
  function dictRefOf(x) {
    if (String(x.cat || '').toLowerCase() !== 'reference') return null;
    const m = String(x.other).replace(/-.*$/, '').match(DICT_REF); if (!m) return null;
    const head = m[2].replace(/\s+[IVX]+$/, '').replace(/\s+\d+$/, '').trim();
    return head ? { src: m[1].trim(), head } : null;
  }
  let lkDicts = null; // eingebundene Wörterbücher [{ id, name }]
  let lkDictsP = null; // erfüllt, sobald die Liste da ist
  const lkDictsLoad = () => { if (lkDicts === null) { lkDicts = []; lkDictsP = host.O.dictList().then(r => { lkDicts = (r && r.list) || []; if (!host.$('#linkPanel').hidden) renderLinkPanel(); host.apSoon(); }).catch(() => {}); } return lkDicts; };
  const localDictFor = src => { const k = String(src).toLowerCase().split(/[\s,–-]+/)[0]; return k ? (lkDicts || []).find(d => String(d.name).toLowerCase().split(/[\s,–-]+/)[0] === k) || null : null; };
  const lkCites = new Map(); // „Buch|Kapitel|Vers“ -> Liste aus dictCites (null = wird geladen)
  const secNode = s => (s && s.path && s.path.length === 2 && typeof s.path[0] === 'string' && s.path[0] && typeof s.path[1] === 'number') ? s.path[0] : ''; // Knoten komplexer Texte (z. B. „Tractate Pischa“ der Mechiltha)
  const secBook = (g, s) => g.title + (secNode(s) ? ', ' + secNode(s) : '');
  const secChapOf = s => { // wie apChap: „3“, „2a“ oder „1:2“
    if (!s || !s.label || !s.path) return null; const first = s.label.split(' › ')[0];
    const np = numPath(s);
    let m = np.length === 1 && !s.label.includes('›') && first.match(/(\d+[ab]?)$/i);
    if (!m && np.length === 2 && np.every(x => typeof x === 'number')) m = [null, (np[0] + 1) + ':' + (np[1] + 1)];
    if (!m && secNode(s)) m = [null, String(s.path[1] + 1)];
    return m ? m[1] : null;
  };
  async function openDictIn(q, only) { // Stichwort in einem bestimmten Wörterbuch öffnen
    if (q) host.setDictSrc(host.captureDictSrc(q));
    if (!host.dictOpen) host.toggleDict(true); else host.renderDictList();
    host.setStackActive('dict');
    if (q) host.dictLookup(q, only || null);
  }
  function lkDictBlock(dictRows, f, open) { // -> { html, n } für die Gruppe „Reference“
    lkDictsLoad();
    const by = new Map(); // Wörterbuch -> { name, id, local, items: Map(Stichwort -> { exact, sef, url }) }
    const put = (key, o, head, info) => { if (!by.has(key)) by.set(key, Object.assign({ items: new Map() }, o)); const it = by.get(key).items; const h = it.get(head); if (h) { h.exact = h.exact || info.exact; h.sef = h.sef || info.sef; } else it.set(head, info); };
    // eigene Wörterbücher
    const s = host.view && host.view.sections && host.view.sections[host.view.idx], chap = secChapOf(s), title = host.view && host.view.group && host.view.group.title;
    if (title && chap && !host.view.sres) {
      const dv = typeof lkVerse === 'number' ? lkVerse : 0, key = title + '|' + chap + '|' + dv;
      if (!lkCites.has(key)) {
        lkCites.set(key, null);
        host.O.dictCites(title, chap, dv).then(r => { lkCites.set(key, (r && r.list) || []); if (lkCites.size > 60) lkCites.delete(lkCites.keys().next().value); if (!host.$('#linkPanel').hidden) renderLinkPanel(); }).catch(() => lkCites.set(key, []));
      }
      for (const x of lkCites.get(key) || []) put('d:' + x.dictId, { name: x.dict, id: x.dictId, local: true }, x.head, { exact: x.exact, sef: false });
    }
    // Sefarias Wörterbuch-Verknüpfungen
    for (const { x, d } of dictRows) {
      const loc = localDictFor(d.src);
      if (loc) put('d:' + loc.id, { name: loc.name, id: loc.id, local: true }, d.head, { exact: x.v1 > 0, sef: true });
      else put('s:' + d.src, { name: d.src, local: false }, d.head, { exact: x.v1 > 0, sef: true, url: host.sefariaUrl(String(x.other).replace(/-.*$/, '')) });
    }
    let n = 0;
    const html = [...by.values()].sort((a, b) => (b.local - a.local) || a.name.localeCompare(b.name)).map(d => {
      let items = [...d.items.entries()].sort((a, b) => (b[1].exact - a[1].exact));
      if (f) items = items.filter(([h]) => (d.name + ' ' + h + ' reference wörterbuch dictionary').toLowerCase().includes(f));
      if (!items.length) return '';
      n += items.length;
      const ents = items.slice(0, 300).map(([h, i]) => {
        const tag = [i.exact ? '' : I18N.t(/[ab]$/i.test(chap || '') ? 'ganze Seite' : 'ganzes Kapitel'), i.sef && d.local ? 'Sefaria' : ''].filter(Boolean).join(' · ');
        return d.local
          ? `<div class="ent"><a class="lkDict" data-did="${host.esc(d.id)}" data-dn="${host.esc(d.name)}" data-q="${host.esc(h)}" dir="auto" title="${host.esc(I18N.t('Im Wörterbuch öffnen'))}">${host.esc(h)}</a>${tag ? ` <small class="muted">${host.esc(tag)}</small>` : ''}</div>`
          : `<div class="ent"><a class="lkSef" data-url="${host.esc(i.url)}" dir="auto" title="${host.esc(I18N.t('Auf sefaria.org öffnen'))}">${host.esc(h)} ↗</a></div>`;
      }).join('');
      return `<details ${f ? 'open' : ''}><summary>📖 ${host.esc(d.name)} (${items.length})${d.local ? '' : ` <span class="muted">· ${host.esc(I18N.t('nur auf sefaria.org'))}</span>`}</summary>${ents}</details>`;
    }).join('');
    return { html, n };
  }
  function renderLinkPanel() {
    if (!host.view) return;
    const virt = host.view.sres ? host.cmtVirt : null;
    if (host.view.sres && !virt) return;
    const s = virt ? { label: virt.label } : host.view.sections[host.view.idx];
    const f = host.$('#lkFilter').value.trim().toLowerCase();
    let list = secLinks.filter(x => hitsRow(x, lkVerse));
    if (f) list = list.filter(x => (x.other + ' ' + x.cat + ' ' + x.type + (x.other.startsWith(LEG + ' ') ? ' legenden ginzberg ' + legLabel(x.other).full : '')).toLowerCase().includes(f));
    host.$('#lkTitle').textContent = `${virt ? virt.title : host.view.group.title} · ${s ? s.label : ''}${lkVerse != null ? ':' + lkVerse : ''} – ${list.length} Verknüpfungen`;
    { const wb = host.$('#lkWhole'); wb.hidden = !s; wb.textContent = I18N.t(lkVerse==null?'Ausgewählter Vers':/[ab]$/i.test(secChapOf(s) || '') ? 'Ganze Seite' : 'Ganzes Kapitel'); wb.title = wb.textContent;wb.setAttribute('aria-pressed',String(lkVerse==null)); }
    const byT = new Map(host.groups.map(g => [g.title, g]));
    const titleToGroup = t => byT.get(t) || byT.get(String(t).split(', ')[0]) || null;
    const localSet = localTitles();
    // Teile großer Werke ("Allegorical Interpretation of Genesis, Book III") gehören zum Buch vor dem Komma
    const local = { has: t => localSet.has(t) || !!titleToGroup(t) };
    const LK_FIRST = ['tanakh', 'mishnah', 'tosefta', 'talmud', 'responsa']; // feste Reihenfolge oben, danach der Rest nach Anzahl
    const lkRank = c => { const i = LK_FIRST.indexOf(String(c).toLowerCase()); return i < 0 ? 99 : i; };
    const cats = new Map();
    // Ginzbergs Legenden: eigene Gruppe ganz oben (nach dem Tanach kommt sie als Erstes), farbig abgesetzt, zugeklappt wie die übrigen Gruppen, nach Band und Kapitel, mit den Überschriften der Gliederung
    const legs = list.filter(x => x.other.startsWith(LEG + ' ') && /^\d+:\d+:\d+/.test(x.other.slice(LEG.length + 1)));
    let legHtml = '';
    if (legs.length) {
      if (legOl === undefined) { legOl = null; host.olOwn(LEG).then(o => { legOl = o || null; legIdx = null; if (o && !host.$('#linkPanel').hidden) renderLinkPanel(); }).catch(() => {}); }
      const isLocal = local.has(LEG), chaps = new Map(), seen = new Set();
      for (const x of legs) {
        const k0 = x.other.replace(/-.*$/, ''); if (seen.has(k0)) continue; seen.add(k0); // dieselbe Stelle (von mehreren Versen aus) nur einmal
        const L = legLabel(x.other), k = L.vol + ':' + L.chap;
        if (!chaps.has(k)) chaps.set(k, { L, xs: [] });
        chaps.get(k).xs.push({ x, L });
      }
      legHtml = `<details class="lkLeg"${f || lkVerse != null ? ' open' : ''}><summary>${host.esc(I18N.t('Legenden (Ginzberg)'))} (${seen.size})${isLocal ? '' : ' <span class="muted">· nicht lokal</span>'}</summary>${[...chaps.values()].sort((a, b) => a.L.vol - b.L.vol || a.L.chap - b.L.chap).map(({ L, xs }) =>
        `<details${f || chaps.size === 1 ? ' open' : ''}><summary>${host.esc(I18N.t('Band {}', L.vol))} · ${host.esc(L.chapTitle || I18N.t('Kapitel {}', L.chap))} (${xs.length})</summary>${xs.sort((a, b) => a.L.par - b.L.par).slice(0, 300).map(({ x, L: e }) =>
          `<div class="ent${isLocal ? '' : ' off'}"><a data-ref="${host.esc(x.other)}">${e.sub ? host.esc(e.sub) + ' · ' : ''}${host.esc(I18N.t('Abs. {}', e.parText))}</a>${isLocal ? ` <button data-pv="${host.esc(x.other)}" title="Vorschau">▸</button>` : ''} <small class="muted">${host.esc(e.short)}</small></div>`).join('')}</details>`).join('')}</details>`;
    }
    const dictRows = [];
    for (const x of list) {
      if (legs.length && x.other.startsWith(LEG + ' ') && legs.includes(x)) continue;
      { const d = dictRefOf(x); if (d) { dictRows.push({ x, d }); continue; } } // Wörterbücher: eigener Block in „Reference“
      const c = x.cat || 'Andere';
      if (!cats.has(c)) cats.set(c, new Map());
      const bk = splitOther(x.other);
      const m = cats.get(c);
      if (!m.has(bk)) m.set(bk, []);
      m.get(bk).push(x);
    }
    const open = f || lkVerse != null ? 'open' : '';
    const catHtml = (() => { const order = SefOrder.sortCats([...cats.keys()], ''); return [...cats.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])); })().map(([c, books]) => {
      const total = [...books.values()].reduce((a, v) => a + v.length, 0);
      return [c, `<details ${open} data-c="${host.esc(String(c).toLowerCase())}"><summary>${host.esc(c)} (${total})</summary>${[...books.entries()].sort((a, b) => { const ga = titleToGroup(a[0]), gb = titleToGroup(b[0]); return libCmpGroups(ga, gb) || titleCmp(a[0], b[0]); }).map(([bk, xs]) =>
        `<details ${f || (String(c).toLowerCase() === 'tanakh' && TANAKH_BOOKS.has(bk)) ? 'open' : ''}><summary>${host.esc(bk)} (${xs.length})${local.has(bk) ? '' : ' <span class="muted">· nicht lokal</span>'}</summary>${xs.slice(0, 300).map(x =>
          `<div class="ent${local.has(bk) ? '' : ' off'}"><a data-ref="${host.esc(x.other)}">${host.esc(x.other)}</a>${local.has(bk) ? ` <button data-pv="${host.esc(x.other)}" title="Vorschau">▸</button>` : ''}${x.type ? ` <small class="muted">${host.esc(x.type)}</small>` : ''}</div>`).join('')}${xs.length > 300 ? `<div class="muted ent">… ${xs.length - 300} weitere (Filter benutzen)</div>` : ''}</details>`).join('')}</details>`];
    });
    if (legHtml) { const ti = catHtml.findIndex(e => String(e[0]).toLowerCase() === 'tanakh'); catHtml.splice(ti + 1, 0, ['', legHtml]); } // direkt nach dem Tanach, sonst ganz oben
    { // Wörterbücher (eigene und Sefarias) oben in die Gruppe „Reference“, die es sonst neu gibt
      const db = lkDictBlock(dictRows, f, open);
      if (db.n) {
        const ri = catHtml.findIndex(e => String(e[0]).toLowerCase() === 'reference');
        if (ri >= 0) catHtml[ri][1] = catHtml[ri][1].replace(/^(<details [^>]*><summary>)Reference \((\d+)\)(<\/summary>)/, (m, a, k, b) => `${a}Reference (${+k + db.n})${b}${db.html}`);
        else {
          const item = ['Reference', `<details ${open} data-c="reference"><summary>Reference (${db.n})</summary>${db.html}</details>`];
          const order = SefOrder.sortCats(catHtml.map(e => e[0]).filter(Boolean).concat('Reference'), '');
          const at = catHtml.findIndex(e => e[0] && order.indexOf(e[0]) > order.indexOf('Reference'));
          if (at < 0) catHtml.push(item); else catHtml.splice(at, 0, item);
        }
      }
    }
    host.$('#lkBody').innerHTML = catHtml.map(e => e[1]).join('') || '<p class="muted">Keine Verknüpfungen.</p>';
    host.$('#linkPanel').hidden = false;
  }
  host.$('#lkBody').addEventListener('click', async e => {
    const dl = e.target.closest('a.lkDict'); if (dl) { e.preventDefault(); openDictIn(dl.dataset.q, { id: dl.dataset.did, name: dl.dataset.dn }); return; }
    const sf = e.target.closest('a.lkSef'); if (sf) { e.preventDefault(); window.api.openExternal(sf.dataset.url); return; }
    const a = e.target.closest('a[data-ref]');
    if (a) {
      if (a.parentElement.classList.contains('off')) return;
      await host.jumpTo(a.dataset.ref.replace(/(\d[ab]?)-.*$/, '$1'), host.BG(e));
      return;
    }
    const b = e.target.closest('button[data-pv]');
    if (b) {
      const nxt = b.parentElement.nextElementSibling;
      if (nxt && nxt.classList.contains('pv')) { nxt.remove(); b.textContent = '▸'; return; }
      b.textContent = '▾';
      const r = await LK.preview(b.dataset.pv);
      const html = r.items ? host.pvVer(r.versionTitle) + r.items.map(t => `<div dir="${r.he ? 'rtl' : 'ltr'}">${host.R.cleanHtml(host.R.splitFootnotes(t).main.replace(/<sup[^>]*>.*?<\/sup>/g, ''))}</div>`).join('') : '<i>Keine Vorschau möglich.</i>';
      b.parentElement.insertAdjacentHTML('afterend', `<div class="pv">${html}</div>`);
    }
  });
  // Vorschau beim Überfahren eines Querverweises (nur bei lokal vorhandenen Büchern)
  let hovApi = null; // Vorschau-Blase auch für das Themenfenster
  // Hinweis zu einer umgerechneten Stellenangabe (data-oref = Angabe im Text, data-vt = ihre Zählung, data-sref = hebräische Zählung)
  const versNote = a => host.versNoteText(a.dataset.oref, a.dataset.sref, a.dataset.vt);
  { let hov = null, hovT = null, hovRef = null, hovAnchor = null, hovRequest = 0; const pvCache = new Map();
    let hovHideT = null;
    const hideNow = () => { clearTimeout(hovHideT); hovRequest++; clearTimeout(hovT); hovRef = null; hovAnchor = null; if (hov) { hov.hidden = true; hov.classList.remove('scroll'); } };
    // Eine lange Vorschau (mit Scrollbalken) bleibt kurz stehen, wenn die Maus den Link verlässt: so kann man in sie hineinfahren und scrollen.
    // Klick und Scrollen der Seite (Aufruf mit dem Ereignis) schließen sofort; kurze Vorschauen schließen wie bisher sofort.
    const hideLater = () => { clearTimeout(hovHideT); hovHideT = setTimeout(() => { if (hov && !hov.hidden && (hov.matches(':hover') || (hovAnchor && hovAnchor.isConnected && hovAnchor.matches(':hover')))) return; hideNow(); }, 300); };
    const hideHov = e => { if ((e && e.type) || !hov || hov.hidden || !hov.classList.contains('scroll')) return hideNow(); hideLater(); };
    // pick (Wortkarte): { vt, rtl } – die dort gewählte Fassung statt der üblichen zweiten Sprache (wcHovPick)
    // Wortkarte: in der Vorschau das Wort markieren – im Hebräischen (Westminster, über das Lemma) und, wo die Fassung wortgenau
    // zugeordnet ist (interlin.js), die zugehörigen deutschen Wörter
    const pvLemOk = (dl, lem) => String(dl || '').split('/').some(x => { x = x.trim(); return x === lem || (/^\d+$/.test(lem) && x.replace(/\D.*$/, '') === lem); });
    // JPS (1985) hat eine eigene Zuordnung (jps-il/<Buch>.js), die Nummern sind dieselben
    const pvJps = async (box, ref, m, set) => {
      const X = window.LibraryInterlinear, l = [...box.querySelectorAll('.pvp[data-vt]')].filter(p => X.JPS_VT.test(p.dataset.vt)); if (!l.length) return;
      const segs = (await X.loadJps(m[1]))?.[m[2] + ':' + m[3]]; if (!segs || !box.isConnected || hovRef !== ref) return;
      for (const p of l) { const d = p.firstElementChild; if (!d || p.children.length !== 1) continue; d.classList.add('txt'); host.ilTagCell(p, segs, true); p.querySelectorAll('.ilx').forEach(x => { if (x.dataset.ix.split(',').some(i => set.has(+i))) x.classList.add('pvhl'); }); }
    };
    const pvMark = (box, ref, lem, pick) => {
      const m = /^(.*) (\d+):(\d+)$/.exec(ref), parts = [...box.querySelectorAll('.pvp')];
      const he = parts.find(p => p.dataset.he && p.querySelector('.w')) || parts.find(p => p.dataset.he); if (!he) return;
      const ix = [], hc = new Set(); he.querySelectorAll('.w').forEach((w, i) => { if (pvLemOk(w.dataset.l, lem)) { w.classList.add('pvhl'); ix.push(i + 1); hc.add(host.consOf(w.textContent)); } });
      // Qumran-Rollen (und andere Fassungen mit Lemma je Wort): gleiches Lemma wie die Wortkarte
      const lc = host.consOf(((window.OSHB_LEMMAS || {})[String(lem).replace(/\D.*$/, '')] || [])[0] || '');
      if (lc) parts.forEach(p => { if (p !== he) p.querySelectorAll('.wq[data-l]').forEach(x => { if (host.consOf(x.dataset.l) === lc) x.classList.add('pvhl'); }); });
      if (!ix.length || !m) return;
      const set = new Set(ix);
      // Septuaginta (CATSS): griechische Wortgruppe, deren hebräisches Gegenstück (data-h) das markierte Wort ist
      parts.forEach(p => p.querySelectorAll('.wg[data-h]').forEach(g => { if (hc.has(host.consOf(g.dataset.h))) g.classList.add('pvhl'); }));
      // Targumim: aramäische Wörter mit Zuordnung (targum-il.js, targum-jonathan/)
      const tgParts = parts.filter(p => Object.keys(host.IL_TG).some(n => String(p.dataset.vt || '').startsWith(host.IL_TG[n])));
      if (tgParts.length) host.loadTgIL(m[1]).then(TG => {
        if (!TG || !box.isConnected || hovRef !== ref) return;
        tgParts.forEach(p => {
          if(pick?.targetForm&&new RegExp(pick.vt).test(p.dataset.vt||''))return;
          const nm = Object.keys(host.IL_TG).find(n => String(p.dataset.vt || '').startsWith(host.IL_TG[n])), d = p.firstElementChild; if (!d || p.children.length !== 1) return;
          const segs = host.tgSegs(TG, nm, m[1], m[2], +m[3], d.textContent); if (!segs) return;
          d.textContent = ''; segs.forEach(([idx, w], k) => { if (k) d.append(' '); const sp = document.createElement('span'); sp.textContent = w; if (idx.some(i => set.has(i))) sp.className = 'pvhl'; d.append(sp); });
        });
      }, () => {});
      pvJps(box, ref, m, set);
      host.loadIL(host.ilBooksOf([ref])).then(IL => {
        if (!IL || !box.isConnected || hovRef !== ref) return;
        parts.filter(p => !p.dataset.he).forEach(p => {
          const nm = host.ilName(p.dataset.vt), segs = nm && IL[nm] && IL[nm][m[1]] && IL[nm][m[1]][m[2] + ':' + m[3]]; if (!segs) return;
          const d = p.firstElementChild; if (!d || p.children.length !== 1) return;
          d.classList.add('txt'); host.ilTagCell(p, segs);
          p.querySelectorAll('.ilx').forEach(x => { if (x.dataset.ix.split(',').some(i => set.has(+i))) x.classList.add('pvhl'); });
        });
      }, () => {});
    };
    const pvMarkGreek = async (box, ref, lemma) => {
      const m = /^(.*) (\d+):(\d+)$/.exec(ref); if (!m) return;
      let D; try { D = await host.loadGM(); } catch { return; }
      if (!D || !box.isConnected || hovRef !== ref) return;
      const GM = window.GMorph, targets = new Set();
      for (const p of box.querySelectorAll('.pvp[data-vt]')) {
        const bi = GM.bookIndex(D, m[1], p.dataset.vt); if (bi < 0) continue;
        const toks = GM.verse(D, bi, +m[2], +m[3]), at = host.greekWordAt(p, null, null, true);
        if (!toks || !at || toks.length !== at.words.length) continue;
        // Die konkrete Zielform prüfen: andere orthographische Abweichungen im Vers
        // dürfen sie nicht unterdrücken (Iota subscriptum/adscriptum ist gleichwertig).
        for (let i = toks.length - 1; i >= 0; i--) if (toks[i] && GM.info(D, toks[i].id).lemma === lemma && GM.sameForm(GM.info(D, toks[i].id).form, at.words[i].t)) {
          const rg = at.range(i), mark = document.createElement('span'); mark.className = 'pvhl';
          // Vor dem Einfügen die konkrete CATSS-Gruppe merken: gleiche Wörter können mehrfach vorkommen.
          const group = rg.startContainer && rg.startContainer.parentElement.closest('.wg[data-h]');
          if (group && p.contains(group)) targets.add(group);
          mark.append(rg.extractContents()); rg.insertNode(mark);
        }
      }
      if (!targets.size) return; // andere griechische Fassungen haben keine CATSS-Verknüpfung
      let IL;
      try { [IL] = await Promise.all([host.loadIL(host.ilBooksOf([ref])), host.wcTrCtxLoad([ref])]); } catch { return; }
      if (!IL || !box.isConnected || hovRef !== ref) return;
      const words = host.wcVerseWords.get(ref) || [], set = new Set();
      for (const p of box.querySelectorAll('.pvp[data-vt]')) {
        const groups = p.querySelectorAll('.wg[data-h]');
        for (const [g, idx] of host.ilLxxIndices(words.map(w => w.he), groups)) if (targets.has(g)) {
          // CATSS ordnet Wortgruppen zu; die ganze zugehörige deutsche Gruppe markieren.
          idx.forEach(i => set.add(i));
        }
      }
      if (!set.size) return;
      pvJps(box, ref, m, set);
      for (const p of box.querySelectorAll('.pvp[data-vt]')) {
        const nm = host.ilName(p.dataset.vt), segs = nm && IL[nm] && IL[nm][m[1]] && IL[nm][m[1]][m[2] + ':' + m[3]];
        if (!segs) continue;
        const d = p.firstElementChild; if (!d || p.children.length !== 1) continue;
        d.classList.add('txt'); host.ilTagCell(p, segs);
        p.querySelectorAll('.ilx').forEach(x => { if (x.dataset.ix.split(',').some(i => set.has(+i))) x.classList.add('pvhl'); });
      }
    };
    async function exactVerse(target) {
      const [chapter, verse] = target.ref.split(':').map(Number);
      const doc = target.document || await host.O.read(target.rel);
      const text = doc?.text?.[chapter - 1]?.[verse - 1];
      return typeof text === 'string' ? { parts: [{ items: [text], he: true, versionTitle: doc.versionTitle }] } : {};
    }
    async function sourcePreview(source) {
      if(source.field)return {parts:[{items:[host.esc(source.field.reading)],versionTitle:source.version,he:false}],sourceNote:source.corpus+' · Field '+(source.field.volume===2?'II':'I')+', '+source.field.page};
      let rel=source.rel;
      if(!rel){const library=await host.O.library();const entries=Array.isArray(library)?library:library.entries||[];rel=entries.find(e=>e.title===source.title&&(e.versionTitle===source.version||source.version==='Westminster'&&/^Westminster/.test(e.versionTitle)))?.rel;}
      if(!rel)return {};
      const doc=await host.O.read(rel);
      const node=host.R.getByPath(doc.text,source.path);
      const row=host.R.flattenNode(node).find(r=>r.label===String(source.label));
      return row?{parts:[{items:[row.html],versionTitle:doc.versionTitle,he:['Tanach','Mishnah','Samaritan','Peshitta','Onkelos','Neofiti 1','Pseudo-Jonathan'].includes(source.corpus)}]}:{};
    }
    function markExact(box, target) {
      const words = [...box.querySelectorAll('.pvp[data-he] .w[data-m]')];
      const signature = words.map(word => word.textContent.replace(/[^א-ת]/gu, '')).join(' ');
      if (target.signature !== signature || !target.indices.every(i => words[i])) return false;
      for (const i of target.indices) words[i].classList.add('pvhl');
      return true;
    }
    function markMasoraPhrase(box,phrase){
      const D=window.MasoraData,needle=D?.matchTokens(phrase);if(!needle?.length)return;
      for(const part of box.querySelectorAll('.pvp[data-he]')){
        const walker=document.createTreeWalker(part,NodeFilter.SHOW_TEXT),tokens=[];let node;
        while((node=walker.nextNode()))for(const m of node.textContent.matchAll(/[\u05d0-\u05ea][\u0591-\u05bd\u05bf-\u05c7\u05d0-\u05ea]*/gu))tokens.push({node,start:m.index,end:m.index+m[0].length,text:D.matchTokens(m[0])[0]});
        const matches=new Map();for(let i=0;i<=tokens.length-needle.length;i++)if(needle.every((word,j)=>tokens[i+j].text===word))for(const token of tokens.slice(i,i+needle.length)){const ranges=matches.get(token.node)||new Map();ranges.set(token.start,token.end);matches.set(token.node,ranges);}
        for(const [textNode,ranges]of matches){const fragment=document.createDocumentFragment(),text=textNode.textContent;let at=0;for(const [start,end]of [...ranges].sort((a,b)=>a[0]-b[0])){fragment.append(text.slice(at,start));const mark=document.createElement('span');mark.className='pvhl';mark.textContent=text.slice(start,end);fragment.append(mark);at=end;}fragment.append(text.slice(at));textNode.replaceWith(fragment);}
      }
    }
    const startHov = (a, ref, quiet, below, pick) => {
      // steht eine lange Vorschau, bleibt sie, bis die neue fertig ist: auf dem Weg in die Blase darf ein überfahrener Link sie nicht schließen
      if (hov && !hov.hidden && hov.classList.contains('scroll')) { clearTimeout(hovHideT); hovRequest++; clearTimeout(hovT); } else hideNow();
      hovRef = ref; hovAnchor = a;
      const request = hovRequest;
      hovT = setTimeout(async () => {
        const pref = { he: pick?.mt ? 'Westminster Leningrad Codex (OSHB, mit Morphologie)' : host.disp.pvHe || '', de: host.disp.pvDe || '', x: host.disp.pvX || '' };
        const ck = (pick && pick.vt ? ref + '\u0001' + pick.vt : ref) + '\u0002' + JSON.stringify(pref) + (pick && (pick.greek || pick.targum) ? (pick.mt ? '\u0003mt-original' : '\u0003original') : '');
        let r;
        if(pick?.html){try{const h=await pick.html();r=h?{previewHtml:h}:{};}catch{r={};}}
        else if(pick?.concordance){const html=window.ConcordancePreview.render(pick.concordance,host.esc);if(!html)return;r={previewHtml:host.pvVer(pick.concordance.versionTitle)+html};}
        else if(pick?.source&&(pick.source.path||pick.source.field)){try{r=await sourcePreview(pick.source);}catch{r={};}}
        else if (pick?.exact) {
          try { r = await exactVerse(pick.exact); } catch { r = {}; }
        } else r = pvCache.get(ck);
        if (!r) { try { r = await LK.preview(ref, pick && (pick.greek || pick.targum) ? (pick.mt ? ['he', 'other'] : ['other']) : ['he', I18N.lang === 'de' ? 'de' : 'en'], pick && pick.vt ? { vt: pick.vt, rtl: pick.rtl } : undefined, pref); } catch { r = {}; } pvCache.set(ck, r); if (pvCache.size > 200) pvCache.delete(pvCache.keys().next().value); }
        if (request !== hovRequest || !a.isConnected) return; // Maus ist inzwischen woanders
        const none = !r.previewHtml && !(r.parts && r.parts.length) && !(r.items && r.items.length);
        if (none && quiet) return; // Wörterbuch: ohne Text keine leere Blase
        if (!hov) { hov = document.createElement('div'); hov.id = 'lkHover'; document.body.appendChild(hov); hov.addEventListener('mouseenter', () => { clearTimeout(hovHideT); hovRequest++; clearTimeout(hovT); }); hov.addEventListener('mouseleave', hideLater); }
        const partLang=p=>/^ETCBC Peshitta/.test(p.versionTitle||'')?'syr':p.he?'he':'';
        const partHtml = p => p.items.map(t => `<div dir="${p.he ? 'rtl' : 'ltr'}"${partLang(p) ? ` lang="${partLang(p)}"${partLang(p)==='he'?' class="phe"':''}` : ''}>${host.R.cleanHtml(host.R.splitFootnotes(p.he ? host.stripHe(t) : t).main.replace(/<sup[^>]*>.*?<\/sup>/g, ''))}</div>`).join('');
        const html = r.previewHtml || (r.parts && r.parts.length ? r.parts.map((p, i) => (i ? '<hr>' : '') + host.pvVer(p.versionTitle) + `<div class="pvp" data-vt="${host.esc(p.versionTitle || '')}"${partLang(p)?` lang="${partLang(p)}"`:''}${p.he ? ' data-he="1"' : ''}>${partHtml(p)}</div>`).join('') : r.items && r.items.length ? host.pvVer(r.versionTitle) + partHtml({ items: r.items, he: r.he }) : `<i>${host.esc(I18N.t('Keine Vorschau möglich.'))}</i>`);
        // andere Zählung im Text: Hinweis, welche Stelle gemeint ist („englische Zählung Joel 3:11 = hebr. 4:11“)
        const vn = (a && a.dataset && a.dataset.oref ? `<div class="vnote">${host.esc(versNote(a))}</div>` : '')
          // gewählte Fassung (Wortkarte) gibt es für dieses Buch nicht: sagen, statt stillschweigend eine andere zu zeigen
          + (pick && r.pickMiss ? `<div class="vnote">${host.esc(I18N.t('{} enthält dieses Buch nicht – stattdessen:', pick.label || ''))}</div>` : '');
        hov.innerHTML = `<b>${host.esc(ref.split('\u0001')[0])}</b>${r.sourceNote?`<div class="muted">${host.esc(r.sourceNote)}</div>`:''}${vn}${html}`;
        if (pick?.exact && !markExact(hov, pick.exact)) return;
        if(pick?.masoraPhrase)markMasoraPhrase(hov,pick.masoraPhrase);
        hov.hidden = false;
        if(pick?.targetForm&&pick.vt)for(const part of hov.querySelectorAll('.pvp[data-vt]')){
          if(!new RegExp(pick.vt).test(part.dataset.vt||''))continue;
          const child=part.firstElementChild;if(!child||part.children.length!==1)continue;
          const text=child.textContent,range=window.ConcordancePreview.targetRange(text,pick.targetForm,pick.targetPosition);
          if(!range)continue;
          const mark=document.createElement('span');mark.className='pvhl';mark.textContent=text.slice(...range);
          child.replaceChildren(document.createTextNode(text.slice(0,range[0])),mark,document.createTextNode(text.slice(range[1])));
        }
        if(pick?.targetForms?.length&&pick.vt)for(const part of hov.querySelectorAll('.pvp[data-vt]')){
          if(!new RegExp(pick.vt).test(part.dataset.vt||''))continue;
          const child=part.firstElementChild;if(!child||part.children.length!==1)continue;
          const annotated=[...child.querySelectorAll('.wt[data-l],.w[data-m]')];
          if(annotated.length){for(const word of annotated){const ranges=window.ConcordancePreview.targetRanges(word.textContent,pick.targetForms,pick.source?.corpus);if(ranges.some(([start,end])=>start===0&&end===word.textContent.length))word.classList.add('pvhl');}continue;}
          const text=child.textContent,ranges=window.ConcordancePreview.targetRanges(text,pick.targetForms,pick.source?.corpus);
          if(!ranges.length)continue;
          const fragment=document.createDocumentFragment();let end=0;
          for(const [start,stop] of ranges){fragment.append(document.createTextNode(text.slice(end,start)));const mark=document.createElement('span');mark.className='pvhl';mark.textContent=text.slice(start,stop);fragment.append(mark);end=stop;}
          fragment.append(document.createTextNode(text.slice(end)));child.replaceChildren(fragment);
        }
        if(pick?.qumKey)for(const part of hov.querySelectorAll('.pvp[data-vt]')){ // Qumran (reiner Konsonantentext): Wörter, die das Lemma tragen (ggf. mit Präfix/Suffix)
          if(!/^Qumran/.test(part.dataset.vt||''))continue;
          const key=pick.qumKey,walker=document.createTreeWalker(part,NodeFilter.SHOW_TEXT),nodes=[];
          while(walker.nextNode())nodes.push(walker.currentNode);
          for(const node of nodes){
            const text=node.nodeValue,fr=document.createDocumentFragment();let end=0,any=false;
            for(const m of text.matchAll(/[\u05D0-\u05EA]+/g)){
              const sk=m[0].replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);
              if(!sk.includes(key)||sk.length>key.length+4)continue;
              fr.append(document.createTextNode(text.slice(end,m.index)));const mk=document.createElement('span');mk.className='pvhl';mk.textContent=m[0];fr.append(mk);end=m.index+m[0].length;any=true;
            }
            if(any){fr.append(document.createTextNode(text.slice(end)));node.replaceWith(fr);}
          }
        }
        if (pick && pick.lem) pvMark(hov, ref, pick.lem, pick);
        if (pick && pick.greek) pvMarkGreek(hov, ref, pick.greek);
        if (pick && pick.targum) hov.querySelectorAll('.wt[data-l]').forEach(w => { if (w.dataset.l === pick.targum) w.classList.add('pvhl'); });
        if (pick && pick.targum) for (const part of hov.querySelectorAll('.pvp[data-vt^="Targum Jonathan"]')) { // Targum Jonathan: Wortteile aus der Wortbestimmung
          const m = /^(.*) (\d+):(\d+)$/.exec(ref), child = part.firstElementChild, verse = m && child && part.children.length === 1 && !child.children.length ? await host.tjVerse(m[1], +m[2], +m[3]) : null; if (!verse) continue;
          const text = child.textContent, words = [...text.matchAll(/\S+/g)].filter(x => /[א-ת]/.test(x[0])), fr = document.createDocumentFragment(); if (words.length !== verse.length) continue; let end = 0;
          words.forEach((w, i) => { let at = w.index; for (const [len, id] of verse[i]) { if (id === pick.targum) { const s = document.createElement('span'); s.className = 'pvhl'; s.textContent = text.slice(at, at + len); fr.append(text.slice(end, at), s); end = at + len; } at += len; } });
          fr.append(text.slice(end)); child.replaceChildren(fr);
        }
        hov.scrollTop = 0; hov.classList.toggle('scroll', hov.scrollHeight > hov.clientHeight + 2); // länger als die Blase: mit der Maus erreichbar und scrollbar
        const rc = a.getBoundingClientRect(), w = hov.offsetWidth, h = hov.offsetHeight;
        if (below) { // Wörterbuch-Leiste: unter dem Link, sonst darüber
          hov.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, rc.left)) + 'px';
          hov.style.top = Math.max(8, rc.bottom + 6 + h > window.innerHeight - 8 ? rc.top - h - 6 : rc.bottom + 6) + 'px';
        } else {
          hov.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, rc.left - w - 10 > 8 ? rc.left - w - 10 : rc.right + 10)) + 'px'; // bevorzugt links vom Panel
          hov.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, rc.top - 8)) + 'px';
        }
      }, 350);
    };
    // Wortlaut einer Quelle für Listen (Themen): in der Sprache der Oberfläche, sonst was es gibt
    const quote = async ref => {
      const L = I18N.lang, one = async l => { const r = await LK.preview(ref, [l], undefined, { he: host.disp.pvHe || '', de: host.disp.pvDe || '', x: host.disp.pvX || '' }).catch(() => null), p = r?.parts?.[0]; return p?.items?.length ? p : r?.items?.length ? { items: r.items, he: r.he, versionTitle: r.versionTitle } : null; };
      let p = null; for (const l of L === 'he' ? ['he'] : L === 'de' ? ['de', 'en', 'he'] : ['en', 'he']) if ((p = await one(l))) break;
      return p && { he: !!p.he, vt: p.versionTitle || '', html: p.items.slice(0, 12).map(x => host.R.cleanHtml(host.R.splitFootnotes(p.he ? host.stripHe(x) : x).main.replace(/<sup[^>]*>.*?<\/sup>/g, ''))).join(' ') };
    };
    hovApi = { start: startHov, quote, hide: hideHov, current: () => hovRef,
      hideWithin(node) { if (hovAnchor && node.contains(hovAnchor)) hideNow(); } };
    window.pvClear = () => pvCache.clear(); // nach Wechsel der bevorzugten Vorschau-Fassung
    host.$('#lkBody').addEventListener('mouseover', e => {
      const a = e.target.closest('a[data-ref]');
      if (!a || a.parentElement.classList.contains('off') || a.dataset.ref === hovRef) return;
      startHov(a, a.dataset.ref, false, false);
    });
    // Kommentar-Bereich: Vorschau beim Überfahren einer Stellenangabe im Kommentartext (nur wenn der Text lokal vorliegt)
    host.$('#cmtBody').addEventListener('mouseover', e => {
      const a = e.target.closest('a.aref[data-sref]');
      if (!a) return;
      const ref = a.dataset.sref.replace(/(\d[ab]?)-.*$/, '$1');
      if (ref === hovRef) return;
      startHov(a, ref, true, false);
    });
    host.$('#cmtBody').addEventListener('mouseout', e => { const a = e.target.closest('a.aref[data-sref]'); if (a && !a.contains(e.relatedTarget)) hideHov(); });
    host.$('#cmtBody').addEventListener('click', hideHov);
    host.$('#cmtBody').addEventListener('scroll', hideHov, true); host.$('#cmtPanel').addEventListener('scroll', hideHov);
    // Lesetext: Vorschau beim Überfahren einer Stellenangabe (Klasse „aref“, z. B. in Krauss, Pinner, Ginzberg) – nur wenn der Text lokal vorliegt
    host.$('#rOut').addEventListener('mouseover', e => {
      const a = e.target.closest && e.target.closest('a.aref[data-sref]');
      if (!a) return;
      const ref = a.dataset.sref.replace(/(\d[ab]?)-.*$/, '$1');
      if (ref === hovRef) return;
      startHov(a, ref, true, true);
    });
    host.$('#rOut').addEventListener('mouseout', e => { const a = e.target.closest && e.target.closest('a.aref[data-sref]'); if (a && !a.contains(e.relatedTarget)) hideHov(); });
    host.$('#rOut').addEventListener('mouseover', e => {
      const j = e.target.closest && e.target.closest('.mtt'); if (!j) return;
      const ref = j.dataset.ref + '\u0001tf' + j.dataset.tf; if (ref === hovRef) return;
      startHov(j, ref, true, false, { html: () => tfPreview(j) });
    });
    host.$('#rOut').addEventListener('mouseout', e => { const j = e.target.closest && e.target.closest('.mtt'); if (j && !j.contains(e.relatedTarget)) hideHov(); });
    host.$('#rOut').addEventListener('click', hideHov);
    host.$('#rOut').addEventListener('scroll', hideHov, true);
    // Wörterbuch: Vorschau beim Überfahren einer Bibelstelle oder Quellenangabe (nur wenn der Text lokal vorliegt)
    host.$('#dictOut').addEventListener('mouseover', e => {
      const a = e.target.closest('.dsrc[data-sref]');
      if (!a) return;
      const ref = a.dataset.sref.replace(/(\d[ab]?)-.*$/, '$1');
      if (ref === hovRef) return;
      startHov(a, ref, true, true);
    });
    { // Abkürzungen (Gesenius u. a.) und Kurzzitate (Krauss, Talmudische Archäologie): sofortige Erklärung beim Überfahren –
      // im Wörterbuch, in Wortkarten, im Lesetext, in geöffneten Fußnoten und im Kommentarbereich
      let tip = null;
      const hideTip = () => { if (tip) tip.hidden = true; };
      document.addEventListener('mouseover', e => {
        const a = e.target.closest && e.target.closest('.gab[data-t]'); if (!a || !a.closest('#dictOut, #wcBody, #wcDict, #rOut, #cmtBody, #lkHover')) return;
        if (!tip) { tip = document.createElement('div'); tip.id = 'gabTip'; tip.hidden = true; document.body.appendChild(tip); }
        tip.textContent = a.dataset.t; tip.hidden = false;
        const r = a.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
        tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
        tip.style.top = (r.top - h - 6 < 4 ? r.bottom + 6 : r.top - h - 6) + 'px';
      });
      document.addEventListener('mouseout', e => { const a = e.target.closest && e.target.closest('.gab[data-t]'); if (a && !a.contains(e.relatedTarget)) hideTip(); });
      document.addEventListener('scroll', hideTip, true);
      document.addEventListener('click', hideTip, true);
    }
    host.$('#dictOut').addEventListener('mouseout', e => { const a = e.target.closest('.dsrc[data-sref]'); if (a && !a.contains(e.relatedTarget)) hideHov(); });
    host.$('#dictOut').addEventListener('click', hideHov);
    host.$('#dictPanel').addEventListener('scroll', hideHov, { passive: true }); host.$('#dictOut').addEventListener('scroll', hideHov, { passive: true });
    host.$('#lkBody').addEventListener('mouseout', e => { const a = e.target.closest('a[data-ref]'); if (a && !a.contains(e.relatedTarget)) hideHov(); });
    host.$('#linkPanel').addEventListener('scroll', hideHov, { passive: true });
    host.$('#lkBody').addEventListener('click', hideHov);
  }
  refreshLinkStatus().then(() => { if (host.view) host.renderSection(); });

  // ---------- Themen (Sefaria Topics) ----------

    return {
      get dictRefOf() { return dictRefOf; },
      get hovApi() { return hovApi; }, set hovApi(value) { hovApi = value; },
      get LEG() { return LEG; },
      get legIdx() { return legIdx; }, set legIdx(value) { legIdx = value; },
      get legLabel() { return legLabel; },
      get legOl() { return legOl; }, set legOl(value) { legOl = value; },
      get libCmpGroups() { return libCmpGroups; },
      get linksReady() { return linksReady; }, set linksReady(value) { linksReady = value; },
      get LK() { return LK; },
      get lkDictsLoad() { return lkDictsLoad; },
      get dictsDa() { return !!lkDicts?.length; }, dictsBereit: () => { lkDictsLoad(); return lkDictsP; },
      get lkVerse() { return lkVerse; }, set lkVerse(value) { lkVerse = value; },
      get loadLinks() { return loadLinks; },
      get localDictFor() { return localDictFor; },
      get localTitles() { return localTitles; },
      get MT() { return MT; }, set MT(value) { MT = value; },
      get openDictIn() { return openDictIn; },
      get parRows() { return parRows; },
      get renderLinkPanel() { return renderLinkPanel; },
      get secBook() { return secBook; },
      get secChapOf() { return secChapOf; },
      get secLinks() { return secLinks; }, set secLinks(value) { secLinks = value; },
      get secNode() { return secNode; },
      get splitOther() { return splitOther; },
      get TANAKH_BOOKS() { return TANAKH_BOOKS; },
      get titleCmp() { return titleCmp; },
      get verseOf() { return verseOf; },
      get rowOf() { return rowOf; },
      get versNote() { return versNote; },
    };
  }
  return { create };
})();
