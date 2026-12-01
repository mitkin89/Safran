// Suche nach Verlinkungen: „Quelle verlinkt auf Ziel“. Quelle = Buch oder Wörterbuch (z. B. Graetz, Flora, Krauss), Ziel = Buch, Kapitel/Blatt oder Vers.
// Nutzt die Verknüpfungen der Bibliothek (Sefaria-Links und mitgelieferte Links eigener Bücher) und die Stellenangaben der Wörterbuchartikel.
window.LibraryLinkSearch = (() => {
  'use strict';
  function init({ $, esc, jumpTo, openDict, getGroups, attachSuggest, selectedTitles, selectedDicts }) {
    const O = window.offline, LK = window.links, t = s => (window.I18N ? I18N.t(s) : s);
    let busy = 0, rowsAll = [], shown = 0, io = null;
    const PAGE = 25;
    const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const clip = (t, n = 700) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t;
    // Eine Karte je Quellstelle; mehrere Ziele derselben Stelle stehen zusammen
    const tail = (ref, base) => { const a = String(ref), b = String(base || ''); const m = b && a.match(/^(.*?)\s(\S+)$/), n = b.match(/^(.*?)\s(\S+)$/); return m && n && m[1] === n[1] ? m[2] : a; };
    const label = (x, g, k) => { const fb = $('#sOut').dataset.lkShort || ''; if (k) return tail(x.other, g.to[0].other); return fb && x.other.startsWith(fb + ' ') ? x.other.slice(fb.length + 1) : x.other; };
    const head = g => { if (!g.head || g.head === lastHead) return ''; lastHead = g.head; return `<h4 class="lkH lkSec">${esc(g.head)}</h4>`; };
    const row = (g, i) => head(g) + `<div class="lkCard" data-i="${i}"><div class="lkHead"><a class="lkRef lkSrcRef" data-ref="${esc(g.ref)}" data-to="${esc(g.to.map(y => y.other).join('|'))}" title="${esc(t('Stelle im Buch öffnen, Verweis hervorheben (⌘-Klick: neuer Tab)'))}">${esc(g.ref)}</a> <span class="lkArrow">→</span> ${g.to.map((x, k) => `<a class="lkRef" data-ref="${esc(x.other)}" title="${esc(t('Ziel öffnen') + ': ' + x.other)}">${esc(label(x, g, k))}</a>`).join(' · ')}${g.to[0].cat && !$('#sOut').dataset.lkShort ? ` <span class="muted">${esc(g.to[0].cat)}</span>` : ''}<button type="button" class="lkOpen" data-ref="${esc(g.ref)}" data-to="${esc(g.to.map(y => y.other).join('|'))}" title="${esc(t('Stelle in einem neuen Tab im Buch öffnen'))}">↗ ${esc(t('im Buch'))}</button></div><div class="lkTopic muted"></div><div class="lkTxt lkSrcTxt" dir="auto"></div><div class="lkTxt lkTgtTxt muted" dir="auto"></div></div>`;
    // Ausschnitt um die Verweisstelle(n): Verweise auf das Ziel markieren, rundherum etwa 160 Zeichen
    const norm = r => String(r || '').replace(/-.*$/, '').trim();
    const hitsTarget = (sref, targets) => { const a = norm(sref); return targets.some(t0 => { const b = norm(t0); return a === b || b.startsWith(a + ':') || a.startsWith(b + ':'); }); };
    const S1 = '\u0001', S2 = '\u0002';
    function snippet(html, targets, work) {
      const tpl = document.createElement('template');
      let h = html;
      if (!/data-sref=/.test(h) && window.AutoRef) { try { h = window.AutoRef.link(h, { last: '', work }); } catch { /* ohne Verlinkung */ } }
      tpl.innerHTML = h;
      let n = 0;
      for (const a of tpl.content.querySelectorAll('a[data-sref]')) if (hitsTarget(a.dataset.sref, targets)) { a.before(S1); a.after(S2); n++; }
      const txt = tpl.content.textContent.replace(/\s+/g, ' ').trim();
      if (!n) return esc(clip(txt));
      const W = 160, spans = [];
      for (let i = txt.indexOf(S1); i >= 0; i = txt.indexOf(S1, i + 1)) { const e = txt.indexOf(S2, i); const s0 = Math.max(0, i - W), e0 = Math.min(txt.length, (e < 0 ? i : e) + W); if (spans.length && s0 <= spans[spans.length - 1][1]) spans[spans.length - 1][1] = e0; else spans.push([s0, e0]); }
      const cut = (a, b) => { let x = txt.slice(a, b); if (a > 0) x = x.replace(/^\S*\s/, ''); if (b < txt.length) x = x.replace(/\s\S*$/, ''); return x; };
      const out = spans.map(([a, b]) => (a > 0 ? '… ' : '') + esc(cut(a, b)).replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>') + (b < txt.length ? ' …' : ''));
      return out.join(' <span class="muted">[…]</span> ').replace(/<mark>([^<]*)$/, '<mark>$1</mark>');
    }
    const drow = r => `<div class="lkRow"><a class="lkDict" data-q="${esc(r.head)}" data-did="${esc(r.dictId)}">${esc(r.head)}</a> <span class="muted">${esc(r.dict)}</span> <span class="lkArrow">→</span> <a class="lkRef" data-ref="${esc(r.ref)}">${esc(r.ref)}</a></div>`;
    // Wörterbuchnamen für die Vorschau beim Tippen (Bücher und Autoren liefert die gemeinsame Vorschau des Lesers)
    let dictNames = [];
    const loadDicts = async () => { try { const d = await O.dictList(); dictNames = ((d && d.list) || (Array.isArray(d) ? d : [])).map(x => x.name).filter(Boolean); } catch { dictNames = []; } };
    loadDicts();
    const dictExtra = q => dictNames.filter(n => n.toLowerCase().split(/[\s,.()–-]+/).some(w => w.startsWith(q))).map(n => ({ x: n, sub: t('Wörterbuch') }));
    if (attachSuggest) { attachSuggest($('#lkSrc'), { extra: dictExtra }); attachSuggest($('#lkTgt')); }
    async function run() {
      const source = $('#lkSrc').value.trim(), target = $('#lkTgt').value.trim(), sources = selectedTitles ? selectedTitles() : [], dicts = selectedDicts ? selectedDicts() : [], id = ++busy;
      if (!source && !target && !sources.length && !dicts.length) { $('#lkSInfo').textContent = t('Bitte eine Quelle oder ein Ziel angeben.'); return; }
      $('#lkSInfo').textContent = t('Suche …'); $('#sOut').replaceChildren();
      const r = await LK.search({ source, target, sources, dicts });
      if (id !== busy) return;
      if (r.error) { $('#lkSInfo').textContent = r.error; return; }
      const n = r.links.total + r.dict.total;
      $('#lkSInfo').textContent = n ? (r.dict.total ? `${r.links.total} ${t('Verlinkungen in Büchern')} · ${r.dict.total} ${t('in Wörterbuchartikeln')}` : `${n} ${t('Verlinkungen')}`) + (r.links.total > 500 || r.dict.total > 500 ? ' · ' + t('die ersten 500 pro Quelle werden angezeigt') : '') : t('Keine Verlinkungen gefunden.');
      rawRows = r.links.rows; dictRows = r.dict.rows; fixedBook = target ? bookOf(target) : ''; order = order || 'src'; facet = ''; lastHead = '';
      build(id);
    }
    // Ansicht aus den Treffern bauen: Reihenfolge (nach Quelle / nach Ziel), Filter-Chips (Zielbuch bzw. Kapitel), Karten
    const bookOf = ref => { const m = String(ref).match(/^(.*?)\s+\d[\w:.-]*$/); return m ? m[1] : String(ref); };
    const chapOf = ref => String(ref).replace(/-.*$/, '').replace(/:[^:\s]*$/, '');
    let tgtLang = 'he', rawRows = [], dictRows = [], fixedBook = '', order = 'src', facet = '', lastHead = '';
    const tKey = ref => { const m = String(ref).replace(/-.*$/, '').match(/^(.*?)\s+(\d+)([ab]?)(?::(\d+))?(?::(\d+))?/); return m ? [m[1], +m[2], m[3] || '', +(m[4] || 0), +(m[5] || 0)] : [String(ref), 0, '', 0, 0]; };
    const cmp = (x, y) => { for (let i = 0; i < x.length; i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; } return 0; };
    function facets() {
      const books = new Map(); for (const r of rawRows) { const b = bookOf(r.other); books.set(b, (books.get(b) || 0) + 1); }
      if (books.size > 1) return { kind: 'book', list: [...books].sort((a, b) => b[1] - a[1]).slice(0, 40) };
      const ch = new Map(); for (const r of rawRows) { const c = chapOf(r.other); ch.set(c, (ch.get(c) || 0) + 1); }
      return { kind: 'chap', list: [...ch].sort((a, b) => cmp(tKey(a[0]), tKey(b[0]))) };
    }
    function build(id) {
      const fc = facets(), pass = r => !facet || (fc.kind === 'book' ? bookOf(r.other) === facet : chapOf(r.other) === facet);
      const rows = rawRows.filter(pass);
      rowsAll = [];
      if (order === 'tgt') {
        for (const x of [...rows].sort((a, b) => cmp(tKey(a.other), tKey(b.other)) || cmp(tKey(a.ref), tKey(b.ref)))) rowsAll.push({ ref: x.ref, to: [x], head: chapOf(x.other) });
      } else { const multiSrc = new Set(rows.map(x => bookOf(x.ref))).size > 1, at = new Map(); for (const x of rows) { let g = at.get(x.ref); if (!g) { g = { ref: x.ref, to: [], head: multiSrc ? bookOf(x.ref) : '' }; at.set(x.ref, g); rowsAll.push(g); } if (!g.to.some(y => y.other === x.other)) g.to.push(x); } }
      shown = 0; lastHead = '';
      const short = c => fixedBook && c.startsWith(fixedBook + ' ') ? c.slice(fixedBook.length + 1) : c;
      const chips = fc.list.length > 1 ? `<div class="lkChips">${fc.list.map(([k, c]) => `<button type="button" class="lkChip${facet === k ? ' on' : ''}" data-facet="${esc(k)}" title="${esc(fc.kind === 'chap' ? t('Nur Verweise auf') + ' ' + k + ' (' + c + ')' : t('Nur Verweise auf') + ' ' + k + ' (' + c + ')')}">${esc(fc.kind === 'chap' ? short(k) : k)} <small>${c}</small></button>`).join('')}${facet ? `<button type="button" class="lkChip" data-facet="" title="${esc(t('Filter aufheben'))}">✕ ${esc(t('alle'))}</button>` : ''}</div>` : '';
      const tools = rawRows.length > 1 ? `<div class="lkTools"><span class="muted">${esc(t('Ordnen'))}:</span> <button type="button" class="lkOrd${order === 'src' ? ' on' : ''}" data-ord="src" title="${esc(t('Eine Karte je Stelle der Quelle, in der Reihenfolge der Quelle'))}">${esc(t('nach Quelle'))}</button><button type="button" class="lkOrd${order === 'tgt' ? ' on' : ''}" data-ord="tgt" title="${esc(t('Nach der Zielstelle ordnen, mit Kapitelüberschriften'))}">${esc(t('nach Ziel'))}</button>${order === 'src' && rowsAll.length < rows.length ? ` <span class="muted">· ${rowsAll.length} ${esc(t('Stellen'))}</span>` : ''}<span class="lkGap"></span><span class="muted">${esc(t('Zieltext'))}:</span> ${[['he', 'hebr.'], ['de', 'dt.'], ['off', 'aus']].map(([k, l]) => `<button type="button" class="lkOrd${tgtLang === k ? ' on' : ''}" data-lang="${k}" title="${esc(t({ he: 'Zieltext hebräisch zeigen', de: 'Zieltext deutsch zeigen (wenn vorhanden)', off: 'Zieltext ausblenden' }[k]))}">${esc(t(l))}</button>`).join('')} <button type="button" class="lkOrd" data-copy="1" title="${esc(t('Quelle, Ziel und Kategorie als Tabelle (TSV) in die Zwischenablage'))}">${esc(t('Liste kopieren'))}</button> <button type="button" class="lkOrd" data-fs="-1" title="${esc(t('Schrift kleiner'))}">A−</button><button type="button" class="lkOrd" data-fs="1" title="${esc(t('Schrift größer'))}">A+</button></div>` : '';
      $('#sOut').innerHTML = chips + tools + '<div id="lkList"></div><div id="lkMore" class="muted" hidden></div>' + (dictRows.length && !facet ? `<h4 class="lkH">${esc(t('Wörterbuchartikel'))}</h4>` + dictRows.map(drow).join('') : '');
      $('#sOut').dataset.lkShort = fixedBook;
      more(id);
    }
    // Textstellen in Päckchen nachladen: Quelle (bevorzugt deutsch) und Ziel (bevorzugt hebräisch)
    async function more(id) {
      const list = $('#lkList'); if (!list || shown >= rowsAll.length) return;
      const from = shown, part = rowsAll.slice(from, from + PAGE); shown += part.length;
      list.insertAdjacentHTML('beforeend', part.map((r, k) => row(r, from + k)).join(''));
      const card = k => list.querySelector(`.lkCard[data-i="${from + k}"]`);
      const book = ref => String(ref).replace(/\s+\S+$/, '');
      const src = async () => {
        let tx = {}; try { tx = await LK.texts([...new Set(part.map(g => g.ref))], 'de', false) || {}; } catch { /* ohne Text */ }
        if (id !== busy) return;
        part.forEach((g, k) => { const el = card(k)?.querySelector('.lkSrcTxt'); const x = tx[g.ref]; if (el && x && x.items) el.innerHTML = snippet(x.items.join(' '), g.to.map(y => y.other), book(g.ref)); });
      };
      const tgt = async () => {
        let tx = {}; try { tx = await (tgtLang === 'off' ? {} : LK.texts([...new Set(part.flatMap(g => g.to.map(y => y.other)))], tgtLang, false)) || {}; } catch { /* ohne Text */ }
        if (id !== busy) return;
        part.forEach((g, k) => { const el = card(k)?.querySelector('.lkTgtTxt'); if (!el) return;
          el.innerHTML = g.to.map(y => { const x = tx[y.other], txt = x && x.items ? plain(x.items.join(' ')) : ''; return txt ? `<div class="lkTgtLine" dir="auto">${g.to.length > 1 ? `<b>${esc(String(y.other).split(' ').pop())}</b> ` : ''}${esc(clip(txt, 400))}</div>` : ''; }).join(''); });
      };
      const top = async () => { for (const [k, g] of part.entries()) { const x = await topicOf(g.ref); if (id !== busy) return; const el = card(k)?.querySelector('.lkTopic'); if (el) el.textContent = x; } };
      await Promise.all([src(), tgt(), top()]);
      const mo = $('#lkMore');
      if (mo) { mo.hidden = shown >= rowsAll.length; mo.textContent = shown < rowsAll.length ? `${shown} / ${rowsAll.length} …` : ''; }
      if (io) io.disconnect();
      if (shown < rowsAll.length && mo && 'IntersectionObserver' in window) { io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); more(id); } }, { rootMargin: '600px' }); io.observe(mo); }
    }
    // Schriftgröße der Trefferliste (bleibt gespeichert)
    let fs = 1; try { fs = +localStorage.getItem('lkFontSize') || 1; } catch { /* ohne Speicher */ }
    const setFs = v => { fs = Math.min(1.8, Math.max(0.7, Math.round(v * 10) / 10)); try { localStorage.setItem('lkFontSize', String(fs)); } catch { /* ohne Speicher */ } $('#sOut').style.setProperty('--lkfs', fs); };
    setFs(fs);
    // Thema der Quellstelle aus der Gliederung des Buchs (z. B. „II. Nahrung … · 54. Mörser … (S. 93)“)
    const outlines = new Map();
    const pos = r => String(r).split(':').map(x => parseInt(x, 10) || 0);
    const before = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] || 0, y = b[i] || 0; if (x !== y) return x < y; } return true; };
    async function topicOf(ref) {
      const m = String(ref).match(/^(.*?)\s+(\d[\d:]*)$/); if (!m || !window.outline) return '';
      if (!outlines.has(m[1])) outlines.set(m[1], window.outline.get(m[1]).catch(() => null));
      const o = await outlines.get(m[1]); if (!o || !o.sections) return '';
      const here = pos(m[2]); let best = null;
      for (const sec of o.sections) for (const it of sec.items || []) if (it.ref && before(pos(it.ref), here)) best = [sec.head, it.text];
      return best ? best.filter(Boolean).join(' · ') : '';
    }
    // Nach dem Sprung im Lesefenster den Verweis auf das Ziel kurz hervorheben
    function flash(ref, targets) {
      const out = document.querySelector('#rOut'); if (!out) return;
      const lab = (String(ref).match(/:(\d+)$/) || [])[1];
      const rowEl = lab ? [...out.querySelectorAll('.row[data-l]')].find(r => r.dataset.l === lab) : null;
      const a = [...(rowEl || out).querySelectorAll('a[data-sref]')].find(x => hitsTarget(x.dataset.sref, targets)); if (!a) return;
      a.scrollIntoView({ block: 'center', behavior: 'smooth' }); a.classList.add('lkFlash'); setTimeout(() => a.classList.remove('lkFlash'), 2400);
    }
    $('#lkForm').addEventListener('submit', e => { e.preventDefault(); run(); });
    $('#sOut').addEventListener('click', e => {
      if (!$('#sLinks') || $('#sLinks').hidden) return;
      const c = e.target.closest('.lkChip, .lkOrd'); if (!c) return;
      e.preventDefault();
      if (c.dataset.copy) { const tsv = [t('Quelle') + '\t' + t('Ziel') + '\t' + t('Kategorie'), ...rawRows.map(r => [r.ref, r.other, r.cat || ''].join('\t')), ...dictRows.map(r => [r.dict + ': ' + r.head, r.ref, t('Wörterbuch')].join('\t'))].join('\n'); navigator.clipboard.writeText(tsv).then(() => { c.textContent = '✓ ' + t('kopiert'); setTimeout(() => { c.textContent = t('Liste kopieren'); }, 1500); }, () => {}); return; }
      if (c.dataset.fs) { setFs(fs + (+c.dataset.fs) * 0.1); return; }
      if (c.dataset.lang) tgtLang = c.dataset.lang; else if (c.dataset.ord) order = c.dataset.ord; else facet = c.dataset.facet || '';
      build(busy);
    });
    // Angekreuzte Bücher der rechten Spalte beim Feld „Quelle“ anzeigen
    const showTicked = () => { const el = $('#lkTicked'); if (!el) return; const s = [...(selectedTitles ? selectedTitles() : []), ...(selectedDicts ? selectedDicts() : [])]; el.hidden = !s.length; el.innerHTML = s.length ? `${esc(t('Dazu angekreuzt'))}: ${s.slice(0, 8).map(x => `<b>${esc(x)}</b>`).join(' · ')}${s.length > 8 ? ' …' : ''}` : ''; };
    document.addEventListener('change', e => { if (e.target.closest && e.target.closest('#sCatTree')) setTimeout(showTicked, 0); });
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#sCatAll, #sLinksTab, #sCatTree')) setTimeout(showTicked, 0); });
    showTicked();
        $('#sOut').addEventListener('click', e => {
      if (!$('#sLinks') || $('#sLinks').hidden) return;
      const ob = e.target.closest('.lkOpen');
      if (ob) { e.preventDefault(); const to = ob.dataset.to.split('|'); Promise.resolve(jumpTo(ob.dataset.ref.replace(/-.*$/, ''), true)).then(() => setTimeout(() => flash(ob.dataset.ref, to), 300)); return; }
      const a = e.target.closest('a.lkRef, a.lkDict'); if (!a) return;
      e.preventDefault();
      if (a.classList.contains('lkDict')) { openDict(a.dataset.q, a.dataset.did); return; }
      const nt = e.metaKey || e.ctrlKey, to = a.dataset.to ? a.dataset.to.split('|') : null;
      Promise.resolve(jumpTo(a.dataset.ref.replace(/-.*$/, ''), nt)).then(() => { if (to) setTimeout(() => flash(a.dataset.ref, to), 250); });
    });
  }
  return { init };
})();
