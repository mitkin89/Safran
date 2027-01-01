// Wörterbuchoberfläche: Artikel, Wortkarten-Knöpfe, Verlauf, Tabs, Vorschläge,
// Favoriten und Verwaltung. Andocken und Navigation bleiben beim Leser.
window.LibraryDictionary = (() => {
  'use strict';
  function create({ $, esc, heFix, lemIdsFor, portraitOf, loadGM, loadTForms, loadForms,
    openTForms, openGForms, openSForms, openForms, panelScrollTo, lsGet, lsSet,
    getSelection, setSelection, getSource, setDictSrc, cardSearch, beforeLookup, beforeCard, onNav }) {
    const O = window.offline;
    let dictSedraId=null;
    let dictOnly = null; // { id, name }: Suche nur in diesem Wörterbuch (wird nicht mehr über das Menü gesetzt)
    let dictHist = [], dictPos = -1, dictShown = [];
    function dictNavButtons() { $('#dictBack').disabled = dictPos <= 0; $('#dictFwd').disabled = dictPos >= dictHist.length - 1; onNav?.(); }
    // Zurück zeigt wieder genau die Trefferliste, von der man kam, an derselben Stelle (Bild der letzten Ansichten am Verlaufseintrag)
    let shownEntry = null, innen = 0; // innen: Zeitpunkt des letzten Klicks in der Trefferliste
    $('#dictOut').addEventListener('click', () => { innen = Date.now(); }, true);
    function dictMerke() {
      const e = dictHist[dictPos]; if (!e || shownEntry !== e) return;
      e.bild = { html: $('#dictOut').innerHTML, shown: dictShown, scroll: $('#dictOut').scrollTop };
      const l = dictHist.filter(x => x.bild && x !== e); for (const x of l.slice(0, Math.max(0, l.length - 8))) delete x.bild;
    }
    function dictCardButtons(head, greekIndex, targumIndex, dictId, html) {
      if(/[\u0710-\u072f]/.test(head)){
        const id=dictId==='7fab63c14df2'?String(html||'').match(/data-sedra-id="(\d+)"/)?.[1]:'';
        return ` <button type="button" class="dwk" data-sy-q="${esc(head)}"${id?` data-sy-id="${id}"`:''}>${esc(I18N.t('Wortkarte'))}</button>`;
      }
      if (dictId === '9ce7ea6c00f1') {
        const ids = targumIndex ? window.TargumForms.dictionaryLemmas(targumIndex, head) : [];
        return ids.map(id => { const lex = targumIndex.L[id][0]; return ` <button type="button" class="dwk" data-tl="${esc(id)}" title="${esc(lex[0] + ' – ' + lex[2])}">${esc(I18N.t('Aramäische Wortkarte'))}${ids.length > 1 ? ': ' + esc(lex[0] + ' – ' + lex[2]) : ''}</button>`; }).join('');
      }
      const ids = lemIdsFor(head);
      if (ids) return ` <button type="button" class="dwk" data-ids="${esc(ids.join(','))}" title="${esc(I18N.t('Wortkarte: Wörterbücher, Verteilung, häufigste Formen, Septuaginta'))}">${esc(I18N.t('Wortkarte'))}</button>`;
      const lemmas = greekIndex ? window.GMorph.dictionaryLemmas(greekIndex, head) : [];
      return lemmas.map(lemma => ` <button type="button" class="dwk" data-gl="${esc(lemma)}" title="${esc(I18N.t('Griechische Wortkarte öffnen'))}">${esc(I18N.t('Wortkarte'))}${lemmas.length > 1 ? ': ' + esc(lemma) : ''}</button>`).join('');
    }
    let dictLookupToken = 0;
    async function dictLookup(q, only = null, fromHist = false, sedraId = null) {
      q = String(q || '').trim();
      if (!q) return;
      beforeLookup?.();
      const token = ++dictLookupToken;
      dictSedraId=/^[1-9][0-9]*$/.test(String(sedraId))?String(sedraId):null;
      const preferredId=dictSedraId;
      const dictSel = getSelection(), vonInnen = Date.now() - innen < 2000; innen = 0;
      dictMerke(); shownEntry = null;
      dictOnly = only;
      dtabs[dcur].title = q;
      renderDtabs();
      if (!fromHist) {
        const da = dictHist[dictPos]; // dasselbe Stichwort in einem anderen Wörterbuch (Knopf „Encyclopaedia Judaica“) ist ein eigener Schritt
        if (!(da && da.q === q && (da.sedraId||null) === preferredId && (da.only?.id||null) === (only?.id||null))) { dictHist = dictHist.slice(0, dictPos + 1); dictHist.push({ q, only, sedraId:preferredId, innen: vonInnen && !!da }); dictPos = dictHist.length - 1; }
      }
      dictNavButtons();
      $('#dictQ').value = q;
      if (typeof renderSaved === 'function') renderSaved();
      $('#dictOut').innerHTML = '<p class="muted">Suche …</p>';
      const r=await O.dictLookup(q,only?only.id:(dictSel&&dictSel.length?dictSel:null),$('#dictFull')&&$('#dictFull').checked);
      if (token !== dictLookupToken) return;
      if (r.error) { $('#dictOut').innerHTML = `<p class="muted">⚠ ${esc(r.error)}</p>`; return; }
      // Keep homonyms as separate entries; carry the card's stable SEDRA identity.
      if(preferredId){
        const chosen=r.results.find(x=>x.dictId==='7fab63c14df2'&&new RegExp('data-sedra-id="'+preferredId+'"').test(x.html||''));
        if(chosen)r.results.sort((a,b)=>Number(b===chosen)-Number(a===chosen)||Number(b.dictId===chosen.dictId)-Number(a.dictId===chosen.dictId));
      }
      dictShown = r.results;
      shownEntry = dictHist[dictPos] || null;
      if (!r.results.length) {
        const n = (await O.dictList()).list.length;
        if (token !== dictLookupToken) return;
        $('#dictOut').innerHTML = n ? `<p class="muted">Kein Eintrag für „${esc(q)}“ gefunden.</p>` : '<p class="muted">Es ist noch kein Wörterbuch eingebunden. Öffne unten „Wörterbücher verwalten“ und füge eine DSL-Datei hinzu.</p>';
        if (n) meinten(q, only, dictSel, token);
        return;
      }
      let greekIndex = null;
      if (window.GMorph && r.results.some(x => window.GMorph.GREEK.test(x.head))) {
        try { greekIndex = await loadGM(); } catch { /* Artikel bleiben auch ohne Formenindex lesbar */ }
        if (token !== dictLookupToken) return;
      }
      let targumIndex = null;
      if (window.TargumForms && r.results.some(x => x.dictId === '9ce7ea6c00f1')) {
        try { targumIndex = await loadTForms(); } catch { /* Artikel bleiben auch ohne Formenindex lesbar */ }
        if (token !== dictLookupToken) return;
      }
      const dictSrc = getSource();
      const onlyBar = (dictSrc && dictSrc.q === q && document.documentElement.dataset.tab !== 'dict' ? `<div class="dsrc muted">aus <a href="#" title="Zur Stelle im Text">${esc(dictSrc.ref)}</a></div>` : '')
        + (dictOnly ? `<div class="donly muted">Nur in: <b>${esc(dictOnly.name || r.results.find(x => x.dictId === dictOnly.id)?.dict || '')}</b> · <a class="dall">alle Wörterbücher</a></div>` : '');
      // pro Wörterbuch ein eigener Abschnitt mit Titelleiste und Farbe; jeder Treffer als eigene Karte
      const hue = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
      const cnt = {}; r.results.forEach(x => { cnt[x.dictId] = (cnt[x.dictId] || 0) + 1; });
      let last = null;
      $('#dictOut').innerHTML = onlyBar + r.results.map((x, i) => {
        let sec = '';
        if (x.dictId !== last) { sec = `${last === null ? '' : '</div>'}<div class="dgrp"><div class="dsec" style="--dh:${hue(x.dictId)}"><span>${(p => p ? `<img class="vpic" src="portraits/${encodeURIComponent(p.img)}" alt="" data-title="${esc(p.name || '')}" loading="lazy">` : '')(portraitOf(x.dict))}${esc(x.dict)}</span><span class="dsr"><button type="button" class="dlist" data-id="${esc(x.dictId)}" data-name="${esc(x.dict)}" title="Alle Stichwörter dieses Wörterbuchs als Liste">☰ Stichwörter</button><small>${cnt[x.dictId]} Treffer</small></span></div>`; last = x.dictId; }
        return `${sec}<div class="dentry" id="dentry${i}" data-art="${esc(x.dictId+':'+x.k)}" style="--dh:${hue(x.dictId)}"><div class="dhead"><b dir="auto"${/[\u0710-\u072f]/.test(x.head)?' lang="syr"':''}>${esc(x.head)}</b>${dictCardButtons(x.head, greekIndex, targumIndex, x.dictId, x.html)}${x.note ? ` <span class="muted">${esc(x.note)}</span>` : ''}</div><div class="dbody" dir="ltr">${heFix(/Gesenius/.test(x.dict || '') && window.GAbk ? window.GAbk.mark(x.html) : window.GreekAbbreviations?window.GreekAbbreviations.mark(x.html,x.dict):x.html)}</div></div>`;
      }).join('') + '</div>';
      // Encyclopaedia Judaica: feste Hinweise zur Schutzfrist stehen im Artikel auf Deutsch und werden hier übersetzt
      for (const el of $('#dictOut').querySelectorAll('[data-ej]')) el.textContent = I18N.t(el.textContent);
      $('#dictOut').scrollTop = 0; kopf.zeigen();
      kartenZeichen(token);
      window.LibraryRegister?.decorate(r.results, $('#dictOut'), () => token === dictLookupToken);
      judaicaOnline(token);
    }
    // Ohne Treffer: „Meinten Sie …?“ – andere Schreibungen (Rashi, Herod) und kleine Tippfehler; nur Stichwörter, die wirklich einen Artikel haben
    async function meinten(q, only, sel, token) {
      if (/[*?"“„”]/.test(q)) return;
      try { await Promise.all([window.loadScript('dict-schreibung.js', () => window.DictSchreibung), window.loadScript('dict-namen.js', () => window.DICT_NAMEN)]); } catch { return; }
      if (token !== dictLookupToken) return;
      const heads = window.DictSchreibung.suggest(q, window.DICT_NAMEN), filter = only ? only.id : (sel && sel.length ? sel : null);
      const find = async f => { const seen = new Set(), l = await Promise.all(heads.map(async h => [h, (await O.dictLookup(h, f, false)).results || []])); return l.filter(([, r]) => { const k = r.map(x => x.dictId + ':' + x.k).join(' '); return k && !seen.has(k) && seen.add(k); }); };
      let l = heads.length ? await find(filter) : [], other = false;
      if (!l.length && filter && heads.length) { l = await find(null); other = true; }
      if (token !== dictLookupToken || !l.length) return;
      const d = document.createElement('div'); d.className = 'dMeint ut';
      d.innerHTML = `<div class="muted">${esc(I18N.t(other ? 'In anderen Wörterbüchern – meinten Sie:' : 'Meinten Sie:'))}</div>` + l.map(([h, r]) => { const ds = [...new Map(r.map(x => [x.dictId, x.dict]))], names = [...new Set(ds.map(x => x[1].replace(/\s*\([^)]*\)/g, '').trim() || x[1]))]; return `<button type="button" data-q="${esc(h)}"${other ? ` data-id="${esc(ds[0][0])}" data-name="${esc(ds[0][1])}"` : ''}><b dir="auto">${esc(h)}</b><span class="muted" dir="auto">${esc(names.slice(0, 3).join(' · ') + (names.length > 3 ? ' +' + (names.length - 3) : ''))}</span></button>`; }).join('');
      $('#dictOut').append(d);
    }
    $('#dictOut').addEventListener('click', e => { const b = e.target.closest('.dMeint button'); if (b) dictLookup(b.dataset.q, b.dataset.id ? { id: b.dataset.id, name: b.dataset.name } : dictOnly); });
    // Encyclopaedia Judaica (1928–34) und Jüdisches Lexikon: unter dem Artikel Links zur neuen Judaica auf encyclopedia.com (nur die Adressen)
    const ONLINE = { '0a08d56b8c91': ['judaica-online.js', 'JUDAICA_ONLINE'], '4c0e72b934f4': ['lexikon-online.js', 'LEXIKON_ONLINE'] };
    async function judaicaOnline(token) {
      for (const [id, [file, name]] of Object.entries(ONLINE)) {
        const cards = [...$('#dictOut').querySelectorAll(`.dentry[data-art^="${id}:"]`)]; if (!cards.length) continue;
        try { await window.loadScript(file, () => window[name]); } catch { continue; }
        if (token !== dictLookupToken) return;
        for (const c of cards) {
          const v = window[name][c.dataset.art.split(':')[1]]; if (!v || c.querySelector('.ejOnline')) continue;
          const link = (s, text) => `<a class="anExt" data-url="${esc('https://www.encyclopedia.com' + (s[0] === '/' ? s : '/religion/encyclopedias-almanacs-transcripts-and-maps/' + s))}" title="${esc(I18N.t('Öffnet encyclopedia.com im Browser. Zugeordnet über den Namen.'))}">${esc(text)}</a>`;
          const label = s => '↗ ' + I18N.t(s[0] === '/' ? 'Themenseite auf encyclopedia.com' : 'Neue Encyclopaedia Judaica (2007, englisch)'), p = document.createElement('div'); p.className = 'ejOnline muted ut';
          // Familienartikel: je Person ein Link
          p.innerHTML = typeof v === 'string' ? link(v, label(v)) : `${esc(label(''))}: ${v.map(([n, s]) => link(s, n || I18N.t('Familie'))).join(' · ')}`;
          c.append(p);
        }
      }
    }
    $('#dictOut').addEventListener('click', e => { const a = e.target.closest('.ejOnline a'); if (a) { e.preventDefault(); e.stopPropagation(); window.api.openExternal(a.dataset.url); } });
    $('#dictOut').addEventListener('click', async e => {
      const b = e.target.closest('.dwk'); if (!b) return;
      beforeCard?.(b.closest('.dentry')?.querySelector('.dhead > b')?.textContent||$('#dictQ').value);
      if(b.dataset.syQ){openSForms(b.dataset.syQ,{id:b.dataset.syId},'card');return;}
      if (b.dataset.tl) { openTForms(b.dataset.tl, null, 'card'); return; }
      if (b.dataset.gl) { openGForms(b.dataset.gl, null, 'card'); return; }
      let ids = b.dataset.ids.split(',');
      if (ids.length > 1) { // mehrere gleich geschriebene Lemmata: das häufigste nehmen
        try { const D = await loadForms(); let best = -1; for (const id of ids) { const m = window.Forms.model(D, id), n = m ? m.total : 0; if (n > best) { best = n; ids = [id]; } } } catch { ids = [ids[0]]; }
      }
      openForms(ids[0], null, 'card');
    });
    // Zeichen am Knopf „Wortkarte“ wie auf der Karte selbst: 👤 Person, 🎓 Gelehrter, 📍 Ort, 📦 Ding, א anderes Wort
    const ZEICHEN = { p: ['👤', 'Eigenname: Person'], s: ['🎓', 'Gelehrter'], o: ['📍', 'Eigenname: Ort'], d: ['📦', 'Ding'], w: ['א', 'Wort'] };
    async function kartenArt(id) {
      const lem = (window.OSHB_LEMMAS || {})[id]; if (!lem) return '';
      const im = (window.LibraryRegister?.byLemma?.(id) || []).map(n => n[0][0]);
      if (/^[A-ZÄÖÜ]/.test(lem[1] || '')) return im.includes('p') ? 'p' : im.includes('o') ? 'o' : window.__mapPlacesForHe?.(lem[0]).length ? 'o' : 'p';
      const TH = window.LibraryThings, c = (await TH?.categoriesOf?.(id).catch(() => []))?.[0]?.code;
      return c && TH.GROUPS.some(g => g[2](c)) ? 'd' : 'w';
    }
    async function kartenZeichen(token) {
      const B = [...$('#dictOut').querySelectorAll('.dwk')]; if (!B.length) return;
      if (B.some(b => b.dataset.ids)) await window.loadScript('oshb-lemmas.js', () => window.OSHB_LEMMAS).catch(() => null);
      const lexika = !!$('#dictOut').querySelector(['0a08d56b8c91', '4c0e72b934f4', '400f4b85d271', '81da38b78f57', 'f8c81259efeb'].map(i => `.dentry[data-art^="${i}:"] .dwk`).join(','));
      if (lexika) await window.LibraryRegister?.load?.().catch(() => null); // sonst reicht das Lemma; das Register ist über 1 MB groß
      for (const b of B) {
        const [w, nr] = String(b.closest('.dentry')?.dataset.art).split(':'), n = window.LibraryRegister?.byArticle?.(w, nr), art = n && (n[0][0] === 'p' && (n[3].r != null || n[3].b != null) ? 's' : n[0][0]), k = ZEICHEN[art] ? art : (b.dataset.ids ? await kartenArt(b.dataset.ids.split(',')[0]) : '');
        if (token !== dictLookupToken) return;
        if (!ZEICHEN[k] || b.querySelector('.dwkZ')) continue;
        b.insertAdjacentHTML('afterbegin', `<span class="dwkZ" aria-hidden="true">${ZEICHEN[k][0]}</span> `);
        b.title = I18N.t(ZEICHEN[k][1]) + (b.title ? ' · ' + b.title : '');
      }
    }
    // Kopf (Eingabe, Auswahl, Favoriten) in der Seitenleiste beim Lesen nach unten verbergen, beim Zurückscrollen wieder zeigen
    { // Höhe jeder Titelleiste (ein- bis dreizeilig): das Stichwort bleibt genau darunter stehen (library.css)
      const O = $('#dictOut');
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(l => { for (const { target: t } of l) if (t.offsetHeight) t.parentElement?.style.setProperty('--dsec-h', t.offsetHeight + 'px'); });
        new MutationObserver(() => { ro.disconnect(); O.querySelectorAll('.dgrp > .dsec').forEach(s => ro.observe(s)); }).observe(O, { childList: true });
      }
    }
    const kopf = (() => {
      const P = $('#dictPanel'), O = $('#dictOut'), H = $('#dictHead'); let y = 0, sum = 0, halt = 0;
      const show = v => { if (v) sum = 0; P.classList.toggle('kopfWeg', !v); };
      const frei = () => getComputedStyle(H).marginBottom.startsWith('-'); // nur wo der Kopf über der Liste liegt (library.css)
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => P.style.setProperty('--dict-head-h', H.offsetHeight + 'px')).observe(H);
      H.addEventListener('pointerdown', () => { halt = Date.now() + 1500; }); H.addEventListener('focusin', () => show(true)); H.addEventListener('input', () => show(true));
      O.addEventListener('scroll', () => {
        const n = Math.max(0, O.scrollTop), d = n - y; y = n; if (n < 40 || !frei()) return show(true);
        if (Date.now() < halt || n + O.clientHeight > O.scrollHeight - 4) { sum = 0; return; }
        if (Math.abs(d) > innerHeight * .8) { sum = 0; return; } // Sprung zu einem Artikel
        sum = Math.sign(d) === Math.sign(sum) ? sum + d : d; if (sum > 24) show(false); else if (sum < -24) show(true);
      }, { passive: true });
      return { zeigen: () => { halt = Date.now() + 400; show(true); } }; // kurz halten: das Setzen der Leseposition ist kein Lesen
    })();
    const dictGoHist = d => { const k = dictPos + d; if (k < 0 || k >= dictHist.length) return; dictMerke(); dictPos = k;
      const e = dictHist[k]; if (e.bild) return dictBild(e); dictLookup(dictHist[k].q, dictHist[k].only, true, dictHist[k].sedraId); };
    function dictBild(e) {
      beforeLookup?.(); ++dictLookupToken; dictOnly = e.only || null; dictSedraId = e.sedraId || null; dictShown = e.bild.shown;
      $('#dictQ').value = e.q; dtabs[dcur].title = e.q; $('#dictOut').innerHTML = e.bild.html; kopf.zeigen(); $('#dictOut').scrollTop = e.bild.scroll; shownEntry = e;
      renderDtabs(); dictNavButtons(); renderSaved();
    }
    // Mehrere Wörterbuch-Tabs – nur im Reiter „Wörterbuch“ sichtbar (die Seitenleiste beim Lesen hat immer nur eine Suche)
    const dtabs = [{ title: 'Neu' }];
    let dcur = 0;
    const dtabSave = () => {
      const t = dtabs[dcur];
      Object.assign(t, { q: $('#dictQ').value, sedraId:dictSedraId, only: dictOnly, hist: dictHist, pos: dictPos, shown: dictShown, html: $('#dictOut').innerHTML, scroll: $('#dictOut').scrollTop, entry: shownEntry });
    };
    const dtabLoad = () => {
      ++dictLookupToken;
      const t = dtabs[dcur];
      dictOnly = t.only || null;dictSedraId=t.sedraId||null; dictHist = t.hist || []; dictPos = t.pos == null ? -1 : t.pos; dictShown = t.shown || []; shownEntry = t.entry || null;
      $('#dictQ').value = t.q || '';
      $('#dictOut').innerHTML = t.html || '<p class="muted">Gib ein Wort ein.</p>';
      $('#dictOut').scrollTop = t.scroll || 0;
      dictNavButtons();
      renderDtabs();
    };
    function renderDtabs() {
      $('#dictTabs').innerHTML = dtabs.map((t, i) => `<span class="dtab${i === dcur ? ' active' : ''}" data-i="${i}" title="${esc(t.title)}"><span class="dtt">${esc(t.title)}</span>${dtabs.length > 1 ? '<button class="dtx" title="Tab schließen">✕</button>' : ''}</span>`).join('') + '<button id="dtabNew" title="Neuer Wörterbuch-Tab">+</button>';
    }
    const dtabGo = i => { if (i === dcur || !dtabs[i]) return; dtabSave(); dcur = i; dtabLoad(); };
    const dtabAdd = () => { dtabSave(); dcur = Math.min(dcur + 1, dtabs.length); dtabs.splice(dcur, 0, { title: 'Neu' }); dtabLoad(); $('#dictQ').focus(); };
    const dtabClose = i => { if (dtabs.length < 2) return; if (i === dcur) { dtabs.splice(i, 1); dcur = Math.min(i, dtabs.length - 1); dtabLoad(); } else { dtabSave(); dtabs.splice(i, 1); if (i < dcur) dcur--; renderDtabs(); } };
    $('#dictTabs').addEventListener('click', e => {
      if (e.target.closest('#dtabNew')) return dtabAdd();
      const t = e.target.closest('.dtab'); if (!t) return;
      if (e.target.closest('.dtx')) return dtabClose(+t.dataset.i);
      dtabGo(+t.dataset.i);
    });
    $('#dictTabs').addEventListener('auxclick', e => { const t = e.target.closest('.dtab'); if (t && e.button === 1) dtabClose(+t.dataset.i); });
    // Im Wörterbuch-Reiter öffnet Cmd/Strg/Umschalt + Klick auf einen Verweis (oder Cmd+Enter beim Suchen) einen neuen Tab
    $('#dictOut').addEventListener('click', e => {
      const a = e.target.closest('a.dref[data-q]');
      if (a && document.documentElement.dataset.tab === 'dict' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.stopImmediatePropagation(); const q = a.dataset.q; dtabAdd(); dictLookup(q); }
    }, true);
    renderDtabs();
    // Wortvorschläge beim Tippen
    { let sugTimer = 0, sugSeq = 0, sugItems = [], sugSel = -1;
      const box = $('#dictSug');
      const hideSug = () => { clearTimeout(sugTimer);++sugSeq;box.hidden = true; sugItems = []; sugSel = -1; };
      const paint = () => { box.innerHTML = sugItems.map((x, i) => `<div class="sg${i === sugSel ? ' on' : ''}" data-i="${i}"><b dir="auto">${esc(x.head)}</b><small>${esc(x.dict)}</small></div>`).join(''); box.hidden = !sugItems.length; };
      const pick = i => { const x = sugItems[i]; if (!x) return; hideSug(); $('#dictQ').value = x.head; manualSearch(x.head); };
      $('#dictQ').addEventListener('input', () => {
        if($('#dictPanel').classList.contains('word-card-mode')){hideSug();return;}
        clearTimeout(sugTimer);++sugSeq;
        const v = $('#dictQ').value.trim();
        if (!v) { hideSug(); return; }
        sugTimer = setTimeout(async () => {
          const my = ++sugSeq;
          const r=await O.dictSuggest(v);
          if(my!==sugSeq||$('#dictQ').value.trim()!==v||$('#dictPanel').classList.contains('word-card-mode'))return;
          sugItems = r.list || []; sugSel = -1; paint();
        }, 80);
      });
      $('#dictQ').addEventListener('keydown', e => {
        if (box.hidden) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugSel = (sugSel + (e.key === 'ArrowDown' ? 1 : -1) + sugItems.length + 1) % (sugItems.length + 1); if (sugSel === sugItems.length) sugSel = -1; paint(); }
        else if (e.key === 'Enter' && sugSel >= 0) { e.preventDefault(); e.stopImmediatePropagation(); pick(sugSel); }
        else if (e.key === 'Enter') { hideSug(); } // Enter ohne gewählten Vorschlag: nachschlagen (siehe unten), Vorschläge schließen
        else if (e.key === 'Escape') { e.preventDefault();e.stopImmediatePropagation();hideSug(); }
      }, true);
      box.addEventListener('mousedown', e => { const r = e.target.closest('.sg'); if (r) { e.preventDefault(); pick(+r.dataset.i); } });
      $('#dictQ').addEventListener('blur', () => setTimeout(hideSug, 120));
      $('#dictGo').addEventListener('click', hideSug);
    }
    // „Erster Buchstabe weg“: Präfix (בְּ, וְ, הַ …) abschneiden und neu nachschlagen, beliebig oft
    $('#dictCut').onclick = () => {
      const q = $('#dictQ').value.trim().replace(/^[^\p{L}]*\p{L}\p{M}*/u, '');
      if (q) manualSearch(q);
    };
    $('#dictBack').onclick = () => dictGoHist(-1);
    $('#dictFwd').onclick = () => dictGoHist(1);
    // Schriftgröße des Wörterbuchs (wird gemerkt)
    let dfs = 15;
    try { dfs = Math.min(26, Math.max(10, +localStorage.getItem('dictFs') || 15)); } catch { /* egal */ }
    const applyDfs = () => { $('#dictPanel').style.setProperty('--dict-fs', dfs + 'px'); try { localStorage.setItem('dictFs', String(dfs)); } catch { /* egal */ } };
    applyDfs();
    $('#dictFsMinus').onclick = () => { dfs = Math.max(10, dfs - 1); applyDfs(); };
    $('#dictFsPlus').onclick = () => { dfs = Math.min(26, dfs + 1); applyDfs(); };
    // zu einem Artikel der aktuellen Trefferliste springen
    function dictJump(i) {
      const el = $('#dentry' + i);
      if (!el) return;
      panelScrollTo(el, 'start');
      el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200);
    }
    async function renderDictList() {
      const r = await O.dictList(), list = r.list || [];
      let dictSel = getSelection();
      if (dictSel) { dictSel = dictSel.filter(id => list.some(d => d.id === id)); if (!dictSel.length) dictSel = null; }
      setSelection(dictSel);
      $('#dictList').innerHTML = list.length ? list.map((d, i) => `<div class="dli"><label class="dsl"><input type="checkbox" data-id="${esc(d.id)}"${!dictSel || dictSel.includes(d.id) ? ' checked' : ''}>${(p => p ? `<img class="vpic" src="portraits/${encodeURIComponent(p.img)}" alt="" data-title="${esc(p.name || '')}" loading="lazy">` : '')(portraitOf(d.name))}<span class="dsn">${esc(d.name)}</span><small>${d.count.toLocaleString(I18N.loc)}</small></label><span class="dbtns"><button data-mv="-1" data-id="${esc(d.id)}" title="Nach oben (wird zuerst angezeigt)"${i === 0 ? ' disabled' : ''}>▲</button><button data-mv="1" data-id="${esc(d.id)}" title="Nach unten"${i === list.length - 1 ? ' disabled' : ''}>▼</button><button data-rm="1" data-id="${esc(d.id)}" title="Wörterbuch entfernen">✕</button></span></div>`).join('') : '<p class="muted">Noch keine Wörterbücher.</p>';
      const B = $('#dictSelB'); if (B) B.innerHTML = `📚<span class="cl"> ${dictSel ? esc(dictSel.length + ' von ' + list.length) : esc(I18N.t('Alle Wörterbücher'))}</span> ▾`;
    }
    let dRecent = lsGet('dictRecent'), dFavs = lsGet('dictFavs');
    const chips = (a, fav) => a.length ? a.map((w, i) => `<span class="dchip"><a data-w="${esc(w)}" dir="auto">${esc(w)}</a><button data-rm="${i}" title="Entfernen">✕</button></span>`).join('') : `<span class="muted">${fav ? 'Noch keine Favoriten' : 'Noch keine Suchen'}</span>`;
    const syncSaved = () => { dRecent = lsGet('dictRecent'); dFavs = lsGet('dictFavs'); }; // beide Fenster teilen den Speicher: vor jeder Änderung frisch lesen
    function renderSaved() {
      syncSaved();
      $('#dictRecentL').innerHTML = chips(dRecent, false);
      $('#dictFavL').innerHTML = chips(dFavs, true);
      const q = $('#dictQ').value.trim(), on = !!q && dFavs.includes(q);
      $('#dictStar').textContent = on ? '★' : '☆'; $('#dictStar').classList.toggle('on', on);
    }
    const manualSearch = (q, only = null) => {
      q = String(q || '').trim();
      const dictSrc = getSource();
      if (!dictSrc || dictSrc.q !== q) setDictSrc(null);
      syncSaved();
      if (q) { dRecent = [q, ...dRecent.filter(x => x !== q)].slice(0, 30); lsSet('dictRecent', dRecent); }
      if(!cardSearch?.(q))dictLookup(q, only); renderSaved();
    };
    $('#dictStar').onclick = () => {
      const q = $('#dictQ').value.trim(); if (!q) return;
      syncSaved();
      dFavs = dFavs.includes(q) ? dFavs.filter(x => x !== q) : [q, ...dFavs];
      lsSet('dictFavs', dFavs); renderSaved();
    };
    $('#dictRecentClear').onclick = () => { syncSaved(); dRecent = []; lsSet('dictRecent', dRecent); renderSaved(); };
    $('#dictSaved').addEventListener('click', e => {
      const rm = e.target.closest('button[data-rm]');
      if (rm) { syncSaved(); const fav = !!rm.closest('#dictFavL'); const a = fav ? dFavs : dRecent; a.splice(+rm.dataset.rm, 1); lsSet(fav ? 'dictFavs' : 'dictRecent', a); renderSaved(); return; }
      const a = e.target.closest('a[data-w]'); if (a) { $('#dictQ').value=a.dataset.w;manualSearch(a.dataset.w); }
    });
    $('#dictQ').addEventListener('input', renderSaved);
    renderSaved();
    { const fb = $('#dictFull'); // Volltextsuche (Artikeltext) ein/aus, wird gemerkt
      try { fb.checked = localStorage.getItem('dictFull') === '1'; } catch { /* egal */ }
      fb.addEventListener('change', () => { try { localStorage.setItem('dictFull', fb.checked ? '1' : '0'); } catch { /* egal */ } const q = $('#dictQ').value.trim(); if (q) dictLookup(q, dictOnly, false, dictSedraId); }); }
    { // Auswahl der Wörterbücher: Häkchen je Wörterbuch, wird gemerkt
      const B = $('#dictSelB'), Pn = $('#dictSelP');
      const paint = renderDictList;
      const save = () => { try { localStorage.setItem('dictSel', JSON.stringify(getSelection() || null)); } catch { /* egal */ } };
      const place=()=>{if(Pn.hidden)return;const r=B.getBoundingClientRect(),width=Math.min(520,innerWidth-16);Object.assign(Pn.style,{position:'fixed',minWidth:'0',width:width+'px',maxWidth:'none',left:Math.max(8,Math.min(r.left,innerWidth-width-8))+'px',top:(r.bottom+2)+'px',maxHeight:Math.max(100,Math.min(340,innerHeight-r.bottom-14))+'px',boxSizing:'border-box'});};
      B.onclick = async e => { e.stopPropagation(); if (Pn.hidden) { await paint(); Pn.hidden = false;place(); } else Pn.hidden = true; };
      window.addEventListener('resize',place);

      document.addEventListener('click', e => { if (!Pn.hidden && !Pn.contains(e.target) && e.target !== B && document.body.contains(e.target)) Pn.hidden = true; });
      Pn.addEventListener('click', async e => {
        const a = e.target.closest('a[data-a]');
        if (a) { setSelection(null); if (a.dataset.a === 'none') { Pn.querySelectorAll('input').forEach(i => { i.checked = false; }); return; } save(); await paint(); const q = $('#dictQ').value.trim(); if (q) dictLookup(q, dictOnly, false, dictSedraId); }
      });
      Pn.addEventListener('change', async e => {
        const ids = [...Pn.querySelectorAll('input')].filter(i => i.checked).map(i => i.dataset.id), all = Pn.querySelectorAll('input').length;
        setSelection(ids.length && ids.length < all ? ids : null); save(); renderDictList();
        const q = $('#dictQ').value.trim(); if (q) dictLookup(q, dictOnly, false, dictSedraId);
      });
      paint();
    }

    { // Stichwortliste eines Wörterbuchs (Knopf in der farbigen Titelleiste): filtern, Klick = nur in diesem Wörterbuch nachschlagen
      let pop = null, cur = null, all = [], shown = [], pos = 0;
      const CH = 300;
      const close = () => { if (pop) pop.hidden = true; };
      const more = () => { const box = pop.querySelector('.dhl'); const end = Math.min(shown.length, pos + CH); let h = ''; for (let i = pos; i < end; i++) h += `<div class="dhi" dir="auto" data-w="${esc(shown[i])}">${esc(shown[i])}</div>`; box.insertAdjacentHTML('beforeend', h); pos = end; pop.querySelector('.dhc').textContent = `${shown.length.toLocaleString(I18N.loc)} von ${all.length.toLocaleString(I18N.loc)}`; };
      const refilter = () => {
        const q = pop.querySelector('input').value.trim().normalize('NFD').replace(/[\u0591-\u05c7\u0300-\u036f]/g, '').replace(/[ךםןףץ]/g, c => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c])).toLowerCase();
        shown = q ? all.filter(h => h.normalize('NFD').replace(/[\u0591-\u05c7\u0300-\u036f]/g, '').replace(/[ךםןףץ]/g, c => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c])).toLowerCase().includes(q)) : all;
        pos = 0; pop.querySelector('.dhl').innerHTML = ''; pop.querySelector('.dhl').scrollTop = 0; more();
      };
      $('#dictOut').addEventListener('click', async e => {
        const b = e.target.closest('.dlist'); if (!b) return;
        e.stopPropagation();
        if (!pop) {
          pop = document.createElement('div'); pop.id = 'dheadPop'; pop.hidden = true;
          pop.innerHTML = '<div class="dht"><b></b><button type="button" class="dhx" title="Schließen">✕</button></div><input type="search" placeholder="Stichwörter filtern …" autocomplete="off"><div class="dhc muted"></div><div class="dhl"></div>';
          document.body.appendChild(pop);
          pop.querySelector('.dhx').onclick = close;
          pop.querySelector('input').addEventListener('input', refilter);
          pop.querySelector('.dhl').addEventListener('scroll', ev => { const l = ev.target; if (pos < shown.length && l.scrollTop + l.clientHeight > l.scrollHeight - 200) more(); });
          pop.querySelector('.dhl').addEventListener('click', ev => { const it = ev.target.closest('.dhi'); if (!it || !cur) return; const w = it.dataset.w; close(); manualSearch(w); });
          document.addEventListener('click', ev => { if (pop && !pop.hidden && !pop.contains(ev.target) && !ev.target.closest('.dlist')) close(); });
          document.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
        }
        if (!pop.hidden && cur && cur.id === b.dataset.id) { close(); return; }
        cur = { id: b.dataset.id, name: b.dataset.name };
        pop.querySelector('.dht b').textContent = cur.name; pop.querySelector('input').value = '';
        pop.querySelector('.dhl').innerHTML = '<p class="muted">Lade …</p>'; pop.hidden = false;
        /* feste Größe und Lage (unabhängig vom Knopf) – siehe CSS */
        all = (await O.dictHeads(cur.id)).list || []; refilter(); pop.querySelector('input').focus();
      }, true);
    }
    $('#dictGo').onclick = () => manualSearch($('#dictQ').value);
    $('#dictQ').addEventListener('keydown', e => { if (e.key === 'Enter') manualSearch($('#dictQ').value); });
    $('#dictAdd').onclick = async () => {
      const r = await O.dictAdd();
      if (r.cancelled) return;
      await renderDictList();
      if (r.errors && r.errors.length) alert(r.errors.join('\n'));
      else if (r.added && r.added.length) $('#dictOut').innerHTML = `<p class="muted">Eingebunden: ${r.added.map(a => `${esc(a.name)} (${a.count.toLocaleString(I18N.loc)} Einträge)`).join(', ')}.</p>`;
    };
    $('#dictList').addEventListener('click', async e => {
      const mv = e.target.closest('button[data-mv]');
      if (mv) {   // Reihenfolge ändern
        const ids = (await O.dictList()).list.map(d => d.id), i = ids.indexOf(mv.dataset.id), k = i + +mv.dataset.mv;
        if (i < 0 || k < 0 || k >= ids.length) return;
        [ids[i], ids[k]] = [ids[k], ids[i]];
        await O.dictOrder(ids);
        await renderDictList();
        if (dictHist[dictPos]) dictLookup(dictHist[dictPos].q, dictHist[dictPos].only, true, dictHist[dictPos].sedraId);
        return;
      }
      const b = e.target.closest('button[data-rm]');
      if (!b || !confirm('Dieses Wörterbuch aus Safran entfernen? Deine DSL-Datei bleibt unberührt.')) return;
      const r = await O.dictRemove(b.dataset.id);
      if (r.error) alert(r.error);
      await renderDictList();
    });


    return {
      lookup: dictLookup,
      search: manualSearch,
      renderList: renderDictList,
      renderSaved,
      addTab: dtabAdd,
      jump: dictJump,
      getShown: () => dictShown,
      // Zurück-Knopf der Werkzeugleiste: erst die Schritte innerhalb des Wörterbuchs zurück
      inner: { can: () => dictPos > 0 && !!dictHist[dictPos]?.innen, go: () => dictGoHist(-1), label: () => { const e = dictHist[dictPos - 1]; return e ? e.q : ''; } },
    };
  }
  return { create };
})();
