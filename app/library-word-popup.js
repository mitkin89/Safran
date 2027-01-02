// Morphologie-Popups und Wortauswahl, je Lesefenster eine Instanz.
window.LibraryWordPopup = (() => {
  'use strict';
  // Gemeinsamer Aufbau aller Wortfenster: Wort, Bedeutung, Zeilen „Grundform – Form – …“, Knöpfe, zugeklappt „Mehr zur Grammatik“
  const row = (key, html, cls = '') => `<div class="wkv${cls ? ' ' + cls : ''}"><span class="wk">${key}</span><div class="wv">${html}</div></div>`;
  const more = (html, title = I18N.t('Mehr zur Grammatik')) => { let open = false; try { open = localStorage.getItem('wpopMehr') === '1'; } catch { /* egal */ } return `<details class="wmore"${open ? ' open' : ''}><summary>${title}</summary>${html}</details>`; };
  document.addEventListener?.('click', e => { const d = e.target.closest?.('.wmore > summary')?.parentElement; if (d) setTimeout(() => { try { localStorage.setItem('wpopMehr', d.open ? '1' : '0'); } catch { /* egal */ } }, 0); });
  // Knöpfe in einer Gruppe: die Wortkarte hervorgehoben, die übrigen klein daneben mit kurzer Beschriftung (die lange steht als Hinweis dabei)
  const SHORT = { 'Im Wörterbuch nachschlagen': 'Wörterbuch', 'Alle Formen (Tabelle)': 'Alle Formen', 'Gleiche Form suchen': 'Gleiche Form' };
  function dress(pop) {
    const bs = [...pop.children].filter(b => b.matches('button.wdict, button.wforms, button.wsame')); if (!bs.length) return;
    const box = document.createElement('div'); box.className = 'wacts'; bs[0].before(box);
    const card = b => b.matches('.wcard, .wtcard, .sy-card, .smr-card, .grcard') || b.textContent.trim() === I18N.t('Wortkarte') || b.textContent.trim() === 'Wortkarte';
    for (const b of bs.sort((x, y) => card(y) - card(x))) {
      if (card(b)) b.classList.add('wprim');
      for (const [long, short] of Object.entries(SHORT)) if ([long, I18N.t(long)].includes(b.textContent.trim())) { b.textContent = I18N.t(short); if (!b.title) b.title = I18N.t(long); }
      box.append(b);
    }
  }
  function create({ $, $$, esc, O, reader, lazyScript, apChap, verseOf, loadIL,
    openDict, lemIdsFor, matchSyriacAnalysis, canOpenCard, loadForms, openSForms, openForms, openGForms, openTForms, gSearchAll, jumpTo, getHover, jumpSyntax, openThings, showPlace, renderings = () => [] }) {
  // OSHB-Texte: Klick auf ein Wort zeigt Lemma, Stamm, Zeit und Form; „Im Wörterbuch“ schlägt das Lemma nach
  let wpop = null;
  const closeWpop = () => { gTok++; if (wpop) { getHover?.()?.hideWithin(wpop); wpop.remove(); wpop = null; } $$('.tc-ps-word.sel, #rOut .syw.sel, #rOut .w.sel, #rOut .rabbah-word.sel, #rOut .wt.sel, #rOut .wq.sel, #rOut .wa.sel, #rOut .wg.sel, #bavliInterlinear .bil-heword.sel').forEach(x => x.classList.remove('sel')); gSel = null; clearSyntaxMarks(); try { CSS.highlights.delete('gsel'); } catch { /* ältere Engine */ } };
  // Septuaginta (CATSS): Klick auf eine griechische Wortgruppe zeigt die hebräischen Wörter, denen sie zugeordnet ist
  const GFLAG = { z: 'Zusatz der Septuaginta (kein hebräisches Gegenstück)', m: 'Minus der Septuaginta (hebräisches Wort ohne griechisches Gegenstück)', d: 'Doublette: ein hebräisches Wort ist doppelt übersetzt', i: 'Infinitivus absolutus im Hebräischen', t: 'Transliteriertes hebräisches Wort', v: 'Griechisches Präverb für eine hebräische Präposition', s: 'Komparativ/Superlativ (hebr. מ)', u: 'Gegenstück steht an anderer Stelle im Vers (Umstellung oder Verteilung)' };
  // x (optional, mit Morphologie): { rows: HTML der Wort-Bestimmungen, buttons: HTML, word, at: Element/Range zum Ausrichten, on: Klick-Behandlung }
  function showGreekUnit(w, x) {
    const hs = w ? (w.dataset.h || '').split(' ').filter(Boolean) : [], rs = w ? (w.dataset.r || '').split(' ').filter(Boolean) : [], fl = w ? (w.dataset.f || '').split('').filter(c => GFLAG[c]) : [];
    if (w) w.classList.add('sel');
    wpop = document.createElement('div');
    wpop.id = 'wpop';
    const btns = a => `<div class="wgh">${a.map(h => `<button class="wdict" dir="rtl" lang="he" data-q="${esc(h)}" title="Im Wörterbuch nachschlagen">${esc(h)}</button>`).join(' ')}</div>`;
    let body = !w ? '' : hs.length ? `<div class="wseg${x ? '' : ' main'}">${fl.includes('m') ? 'Hebräisches Wort (CATSS)' : 'Hebräisches Gegenstück (CATSS)'}</div>${btns(hs)}`
      : (fl.includes('m') ? '' : `<div class="wseg${x ? '' : ' main'}">${w?.dataset.catssApparatus ? 'Kein direktes hebräisches Gegenstück in dieser CATSS-Quellzeile' : 'Kein hebräisches Gegenstück (Zusatz der Septuaginta)'}</div>`);
    if (rs.length) body += `<div class="wseg">Rückübersetzung (vermutliche hebräische Vorlage)</div>${btns(rs)}`;
    const notes = fl;
    if (notes.length) body += `<div class="wseg">Besonderheiten</div><ul class="gfl">${notes.map(c => `<li>${GFLAG[c]}</li>`).join('')}</ul>`;
    const word = x ? x.word : fl.includes('m') ? hs.join(' ') : w.textContent;
    wpop.innerHTML = `<div class="wtop"><span dir="${x?.dir||(!x && fl.includes('m') ? 'rtl' : 'ltr')}" lang="${x?.lang||(!x && fl.includes('m') ? 'he' : 'grc')}" class="wword${x || !fl.includes('m') ? ' wgr' : ''}">${esc(word)}</span><button class="wx" title="Schließen">✕</button></div>${x ? x.rows : ''}${body}${x ? x.buttons : ''}`;
    dress(wpop); document.body.appendChild(wpop);
    const place = () => {
      if (!wpop) return;
      const r = (x && x.at ? x.at : w).getBoundingClientRect(), pw = wpop.offsetWidth, ph = wpop.offsetHeight;
      const px = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2));
      let y = r.bottom + 6; if (y + ph > window.innerHeight - 8) y = Math.max(8, r.top - ph - 6);
      wpop.style.left = px + 'px'; wpop.style.top = y + 'px';
    };
    place();
    wpop.onclick = ev => {
      if (ev.target.closest('.wx')) { closeWpop(); return; }
      if (x && x.on && x.on(ev)) return;
      const b = ev.target.closest('.wdict'); if (b) openDict(b.dataset.q);
    };
    return place;
  }
  // ---------- Septuaginta: Bestimmung jedes griechischen Wortes (lxx-morph; Index lxx-morph.js, Auswertung gmorph.js) ----------
  let gmP = null, gSel = null, gTok = 0; // gSel: angeklicktes Wort { cell, i }
  // A popup belongs to its displayed passage, including when navigation does not scroll.
  if(typeof MutationObserver==='function'){const observer=new MutationObserver(()=>{if(gSel&&!gSel.cell.isConnected)closeWpop();});for(const node of [$('#rOut'),$('#tcBody')])if(node)observer.observe(node,{childList:true,subtree:true});}
  const loadGM = () => gmP || (gmP = lazyScript('lxx-morph.js', () => window.LXX_MORPH).catch(e => { gmP = null; throw e; }));
  // Kapitel und Vers einer griechischen Zelle (nur Texte mit Kapitel:Vers)
  function greekCtx(cell) {
    const row = cell.closest('.row'); if (!row || !cell.dataset.gt) return null;
    let path = null, label = cell.dataset.maccLabel || row.dataset.l;
    try {
      if (row.classList.contains('sh')) { path = JSON.parse(row.dataset.sp); label = row.dataset.sl; }
      else { const h = row.closest('.pgb') && row.closest('.pgb').querySelector('.pgh[data-sk]'); path = h ? JSON.parse(h.dataset.sk) : reader.view && reader.view.sections && reader.view.sections[reader.view.idx] ? reader.view.sections[reader.view.idx].path : null; }
    } catch { path = null; }
    if (!Array.isArray(path) || path.length !== 1 || !Number.isInteger(path[0]) || !/^\d+$/.test(String(label || ''))) return null;
    let ch = path[0] + 1, v = +label;
    // umgestellte Fassung (andere Zählung): die Wort-Bestimmung hängt an der eigenen Stelle des Verses
    const dv = reader.view && reader.view.loaded ? reader.view.loaded.find(x => x.vsrc && x.entry.title === cell.dataset.gt && (x.entry.versionTitle || x.versionTitle || '') === cell.dataset.gv) : null;
    if (dv) { const sv = dv.vsrc[ch + ':' + v]; if (sv && sv.length > 1) return null; if (sv) { ch = sv[0][0]; v = sv[0][1]; } }
    return { title: cell.dataset.gt, vt: cell.dataset.gv, ch, v };
  }
  // Die griechischen Wörter einer Zelle, gezählt wie in gmorph.js (ohne <small>, Fußnoten), und das Wort unter dem Klick
  function greekWordAt(cell, e, w, all = false) {
    const txt = cell.querySelector('.txt') || cell, GM = window.GMorph;
    const nodes = []; let s = '';
    const tw = document.createTreeWalker(txt, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { if (n.parentElement.closest('small, sup, .note, .gil-de')) { s += ' '; continue; } nodes.push([n, s.length]); s += n.nodeValue; }
    const words = []; for (const m of s.matchAll(GM.WORD)) if (GM.GREEK.test(m[0])) words.push({ t: m[0], s: m.index, e: m.index + m[0].length });
    let at = -1;
    try { const r = e && document.caretRangeFromPoint(e.clientX, e.clientY); if (r && r.startContainer.nodeType === 3) { const f = nodes.find(q => q[0] === r.startContainer); if (f) at = f[1] + r.startOffset; } } catch { /* ohne Klickstelle: erstes Wort der Gruppe */ }
    let i = at < 0 ? -1 : words.findIndex(q => q.s <= at && at <= q.e), grp = null;
    if (w) {
      const inW = nodes.filter(q => w.contains(q[0])); if (!inW.length) return null;
      const a = inW[0][1], b = inW[inW.length - 1][1] + inW[inW.length - 1][0].nodeValue.length;
      grp = words.map((q, k) => (q.s >= a && q.e <= b ? k : -1)).filter(k => k >= 0);
      if (!grp.length) return null;
      if (!grp.includes(i)) { const p = window.Lxx ? window.Lxx.pick(w.textContent) : null; i = grp[p && p.i.length ? p.i[0] : 0] != null ? grp[p && p.i.length ? p.i[0] : 0] : grp[0]; } // Klick neben die Wörter: das Hauptwort der Gruppe (ohne Artikel, καί)
    }
    if (i < 0 && !all) return null;
    const range = k => { // Wort k als Bereich im Dokument (zum Hervorheben und Ausrichten)
      const find = pos => { let f = nodes[0]; for (const q of nodes) { if (q[1] <= pos) f = q; else break; } return f; };
      const a = find(words[k].s), b = find(Math.max(words[k].s, words[k].e - 1)), rg = document.createRange();
      rg.setStart(a[0], words[k].s - a[1]); rg.setEnd(b[0], words[k].e - b[1]); return rg;
    };
    return { i, words, grp, range };
  }
  function apparatusGreekAt(w,source) {
    const GM=window.GMorph,words=GM.words(source.text).map(t=>({t})),group=GM.words(source.group);
    const start=source.start;
    // Counts and exact surface must both agree: never borrow a repeated word's
    // analysis from another position or a different witness edition.
    if(!group.length||group.some((t,i)=>words[start+i]?.t!==t))return null;
    const grp=group.map((_,i)=>start+i);
    return {i:start,words,grp,range:()=>w};
  }
  function showSyriacWord(w,apparatus=null){
    const was=w.classList.contains('sel');closeWpop();if(was)return;
    const cell=w.closest('.cell'),doc=reader.view?.loaded?.find(d=>d.entry.rel===(w.dataset.syRel||cell?.dataset.rel)),row=w.closest('.row');let path=reader.view?.sections?.[reader.view.idx]?.path;
    if(row?.classList.contains('sh'))try{path=JSON.parse(row.dataset.sp);}catch{}
    else{const h=row?.closest('.pgb')?.querySelector('.pgh[data-sk]');if(h)try{path=JSON.parse(h.dataset.sk);}catch{}}
    const sourceDoc=doc||(w.dataset.syRel&&reader.cache?.get(w.dataset.syRel));
    let label=row?.dataset.sl||row?.dataset.l;
    if(w.dataset.syRef&&/^[1-9]\d*:[1-9]\d*$/.test(w.dataset.syRef)){const [chapter,verse]=w.dataset.syRef.split(':').map(Number);path=[chapter-1];label=String(verse);}
    const r=apparatus?apparatus.record:window.SyriacMorph.at(sourceDoc,w.dataset.si,w.textContent,path,label),t=s=>I18N.t(s);
    const translit=`<div class="sy-translit"><small>${esc(t('Hebräische Umschrift (Konsonanten)'))}</small><bdi lang="he" dir="rtl">${esc(window.SyriacMorph.hebrew(w.textContent))}</bdi></div>`;
    const parts=r?.parts||[];
    const rows=parts.length?parts.map(p=>{const d=window.SyriacMorph.describe(p,t);return `<div class="wseg main"><bdi class="sy-part" lang="syr" dir="rtl">${esc(p.form)}</bdi><strong class="sy-gloss">${esc(p.gloss)}</strong><div class="sy-morph">${esc([d.pos,d.info].filter(Boolean).join(' · '))}</div></div>`;}).join(''):`<p class="muted">${esc(t('Für dieses Wort liegt keine sicher zugeordnete Morphologie vor.'))}</p>`;
    const source=`<p class="muted">${esc(t('Peschitta · eigene Verszählung'))}${r?` · ${r.chapter}:${r.verse} · Peshitta #${r.id}`:''}<br>${esc(t('Morphologie: ETCBC Syriac Corpus; Kurzglossen auf Englisch.'))}</p>`;
    const analyses=parts.map(p=>{const lem=window.SyriacMorph.lemma(p.lex);return `<div class="sy-analysis"><bdi lang="syr" dir="rtl">${esc(p.form)} → ${esc(lem)}</bdi><div class="sy-translit-parts" lang="he" dir="rtl">${esc(window.SyriacMorph.hebrew(p.form))} → ${esc(window.SyriacMorph.hebrew(lem))}</div><code class="sy-source">${esc(p.lex)} · ETCBC Syriac #${esc(p.sourceId)}</code></div>`;}).join('');
    // Search the attested lexical morpheme, never an inferred ETCBC-to-dictionary crosswalk.
    // Prefer the content word over an attached conjunction, preposition or pronoun.
    const main=parts.find(p=>['subs','verb','adjv','nmpr','advb'].includes(p.sp));
    const query=main?.form||w.textContent;
    const details=`<details class="sy-details"${apparatus?'':' open'}><summary>${esc(t('Quelle und Wortanalyse'))}</summary>${translit}${analyses}${source}</details>`;
    const buttons=`<button class="wdict" data-q="${esc(query)}">${esc(t('Im Wörterbuch nachschlagen'))}</button><button type="button" class="wforms sy-card">${esc(t('Wortkarte'))}</button><button type="button" class="wforms sy-table">${esc(t('Alle Formen (Tabelle)'))}</button>`;
    w.classList.add('sel');gSel={cell:apparatus?w:cell,i:r?.id||w.dataset.si};
    const place=showGreekUnit(null,{rows:rows+details,buttons,word:w.textContent,at:w,lang:'syr',dir:'rtl',on:ev=>{
      const dict=ev.target.closest('.wdict'),card=ev.target.closest('.sy-card,.sy-table');if(!dict&&!card)return false;
      const pop=wpop,token=gTok,btn=card||dict;btn.textContent=t('Lädt …');btn.disabled=true; // syrische Daten laden beim ersten Mal mehrere Sekunden
      Promise.resolve(matchSyriacAnalysis(query,main)).then(id=>{
        if(wpop!==pop||token!==gTok||!w.isConnected)return;
        if(dict){openDict(query,null,id);return;}
        closeWpop();openSForms(query,{...(id?{id}:{}),...(apparatus?{apparatusSource:apparatus.source}:{})},card.classList.contains('sy-table')?'forms':'card');
      });return true;
    }});
    wpop.classList.add('syriac-word');
    const pop=wpop;place();
    pop.addEventListener('toggle',()=>{if(wpop===pop)place();},true);
  }

  let greekManualP=null,greekAutoP=null;
  async function showCorpusWord(cell,at,doc){
    const token=++gTok;let manual=null,automatic=null;
    if(doc.greekMorphology.work==='tlg0526.tlg004')try{manual=await(greekManualP||(greekManualP=lazyScript('greek-corpus-manual.js',()=>window.GREEK_CORPUS_MANUAL).catch(e=>{greekManualP=null;throw e;})));}catch{}
    if(doc.greekMorphology.annotationRef)try{automatic=await(greekAutoP||(greekAutoP=lazyScript('greek-pseudepigrapha-auto.js',()=>window.GREEK_PSEUDEPIGRAPHA_AUTO).catch(e=>{greekAutoP=null;throw e;})));}catch{}
    if(token!==gTok||!cell.isConnected)return;
    const row=cell.closest('.row');let path=reader.view?.sections?.[reader.view.idx]?.path;
    if(row?.classList.contains('sh'))try{path=JSON.parse(row.dataset.sp);}catch{}
    else{const heading=row?.closest('.pgb')?.querySelector('.pgh[data-sk]');if(heading)try{path=JSON.parse(heading.dataset.sk);}catch{}}
    const data=window.GreekCorpus.at(doc,path,row?.dataset.sl||row?.dataset.l,at.words.map(w=>w.t),manual,automatic),r=data?.records[at.i],t=s=>I18N.t(s);
    let meaning='';
    if(r?.lemma)try{meaning=window.GreekCorpus.gloss(await loadGM(),r.lemma);}catch{}
    if(token!==gTok||!cell.isConnected)return;
    const described=r?.tag?window.GreekCorpus.describe(r.tag,t):null;
    const provenance=r?.source==='gorman'?'GLAUx / Gorman · manuell annotiert':r?.source==='glaux'?'GLAUx · automatisch annotiert':r?.source==='stanza'?'Stanza · automatisch erzeugt, nicht redaktionell geprüft':'OGA · automatisch annotiert';
    const alternatives=(data?.loci||[]).flatMap(locus=>(doc.greekMorphology.sourceAlternatives?.[locus]||[]).map(v=>({locus,...v})));
    const rows=(r?.lemma?`<div class="wseg main" data-source="${r.source}" data-analysis="${r.analysis}"><span class="wlem" lang="grc">${esc(r.lemma)}</span>${meaning?`<div class="corpus-meaning"><strong class="corpus-gloss" lang="en">${esc(meaning)}</strong><small class="corpus-gloss-source">${esc(t('Kurzbedeutung (Englisch) · STEPBible'))}</small></div>`:'<br>'}<span class="corpus-morph">${esc([described?.pos,described?.info].filter(Boolean).join(' · '))}</span></div><p class="muted">${esc(t(provenance))}<br>${esc(data.work)} · ${esc(r.locus||data.locus)} · <code>${esc(r.tag)}</code></p>`:`<p class="muted">${esc(t('Für dieses Wort liegt keine sicher zugeordnete Morphologie vor.'))}</p>`)+(doc.greekMorphology.provisional?`<p class="muted corpus-provisional">${esc(t('OCP / Wikisource: noch nicht am Charles-Druck kollationiert.'))}</p>`:'')+(alternatives.length?`<details class="corpus-variants"><summary>${esc(t('Weitere Lesarten der Quelle'))}</summary>${alternatives.map(v=>`<p>${esc(v.locus)} · ${esc(v.unit)}: <span lang="grc">${esc(v.text)}</span></p>`).join('')}</details>`:'');
    const query=r?.lemma?.replace(/[0-9]+$/,'');
    const ref=data&&doc.greekMorphology.references?.[r?.locus||data.locus];
    const buttons=(query?`<button type="button" class="wdict" data-q="${esc(query)}">${esc(t('Im Wörterbuch nachschlagen'))}</button>`:'')+(ref?`<button type="button" class="corpus-ref" data-ref="${esc(ref)}">${data.work==='tlg0526.tlg003'?esc(t('Übersetzung öffnen')):'Whiston:'} ${esc(ref)}</button>`:'');
    const range=at.range(at.i);try{CSS.highlights.set('gsel',new Highlight(range));}catch{}
    gSel={cell,i:at.i};showGreekUnit(null,{rows,buttons,word:at.words[at.i].t,at:range,on:ev=>{const b=ev.target.closest('.corpus-ref');if(!b)return false;closeWpop();jumpTo(b.dataset.ref,false);return true;}});
    wpop?.classList.add('greek-corpus-word');
  }
  async function showGreekWord(cell, w, e, source = null) {
    const at = source && window.GMorph ? apparatusGreekAt(w,source) : cell && window.GMorph ? greekWordAt(cell, e, w) : null, was = gSel, wasGroup = w && w.classList.contains('sel');
    closeWpop();
    if (!at) { if (w && !wasGroup) showGreekUnit(w); return; }
    if (was && was.cell === cell && was.i === at.i) return; // dasselbe Wort noch einmal: schließen
    const corpusDoc=!source&&reader.view?.loaded?.find(d=>d.entry.rel===cell.dataset.rel&&d.greekMorphology);if(corpusDoc&&window.GreekCorpus){await showCorpusWord(cell,at,corpusDoc);return;}
    const ctx = source ? source.ctx : greekCtx(cell), tok = ++gTok;
    let D = null;
    if (ctx) { try { D = await loadGM(); } catch { D = null; } }
    if (tok !== gTok || wpop || !cell.isConnected) return; // inzwischen wurde woanders geklickt
    const GM = window.GMorph, bi = D ? GM.bookIndex(D, ctx.title, ctx.vt) : -1;
    const toks = bi >= 0 ? GM.verse(D, bi, ctx.ch, ctx.v) : null;
    if (!toks || toks.length !== at.words.length) { if (w) showGreekUnit(w); return; } // Fassung ohne Bestimmung (oder Vers passt nicht zum Index): wie bisher nur das hebräische Gegenstück
    const t = s => I18N.t(s), idx = w ? at.grp : [at.i];
    const show = main => {
      if (wpop) { getHover?.()?.hideWithin(wpop); wpop.remove(); wpop = null; }
      gSel = { cell, i: main };
      const inf = k => (toks[k] ? GM.info(D, toks[k].id) : null);
      const hint = k => (toks[k].low ? `<span class="wlow" title="${esc(t('lxx-morph stuft diese Bestimmung als unsicher ein'))}">${esc(t('unsicher'))}</span>` : toks[k].guess ? `<span class="wlow" title="${esc(t('Das Wort ließ sich im Vers nicht zuordnen; die Bestimmung ist die häufigste dieser Wortform'))}">${esc(t('nach der Wortform'))}</span>` : '');
      const rows = idx.map(k => {
        const f = inf(k), d = f && GM.describe(f.key, t);
        return `<div class="wseg${k === main ? ' main' : ' wgalt'}" data-k="${k}"${k === main ? '' : ` title="${esc(t('Dieses Wort wählen'))}"`}>${idx.length > 1 ? `<span class="wgs" lang="grc">${esc(at.words[k].t)}</span> ` : ''}`
          + (f ? `<span class="wlem wgl" lang="grc">${esc(f.lemma)}</span> <span class="muted">${esc(f.gloss)}</span><br><b>${esc(d.pos)}</b>${d.info ? ' · ' + esc(d.info) : ''} ${hint(k)}` : `<span class="muted">${esc(t('ohne Bestimmung'))}</span>`) + '</div>';
      }).join('');
      const m = inf(main);
      const buttons = m ? `<button class="wdict wglex" data-q="${esc(m.lemma)}" hidden>Im Wörterbuch nachschlagen</button><button class="wforms wcard" data-gr-lemma="${esc(m.lemma)}" title="${esc(t('Wortkarte: Wörterbücher, Verteilung und Formen dieses Wortes'))}">Wortkarte</button><button class="wforms wtable" title="${esc(t('Alle in der Septuaginta belegten Formen dieses Wortes als Tabelle'))}">Alle Formen (Tabelle)</button><button class="wforms wall" title="${esc(t('Startet die Suche nach diesem Wort in der Septuaginta (Treffer „Alle Formen“)'))}">🔎 ${esc(t('Alle Stellen dieses Wortes'))}</button>` : '';
      const rg = at.range(main);
      try { CSS.highlights.set('gsel', new Highlight(rg)); } catch { /* ältere Engine */ }
      const place = showGreekUnit(w, { rows, buttons, word: at.words[main].t, at: rg, on: ev => {
        const alt = ev.target.closest('.wgalt[data-k]'); if (alt && !ev.target.closest('button')) { show(+alt.dataset.k); return true; }
        const wf = ev.target.closest('.wforms');
        if (wf && m) { const info = { lemma: m.lemma, form: m.form, key: m.key }; closeWpop(); if (wf.classList.contains('wall')) gSearchAll(m.lemma); else openGForms(m.lemma, info, wf.classList.contains('wtable') ? 'forms' : 'card'); return true; }
        return false;
      } });
      if (m) O.dictLookup(m.lemma, reader.dictSel && reader.dictSel.length ? reader.dictSel : null, false).then(r => { // Lexikon-Knopf nur, wenn ein eingebundenes Wörterbuch das Wort kennt
        const b = wpop && wpop.querySelector('.wglex'); if (b && b.dataset.q === m.lemma && r && r.results && r.results.length) { b.hidden = false; place(); }
      }).catch(() => {});
    };
    show(at.i);
  }
  // Targum-Wörter (ETCBC): Lexem, Wurzel, Bedeutung, Wortart, Stamm, Genus/Numerus/Status
  const T_SP = { subs: 'Substantiv', verb: 'Verb', prep: 'Präposition', conj: 'Konjunktion', pron: 'Pronomen', advb: 'Adverb', adjv: 'Adjektiv', intj: 'Interjektion', nmpr: 'Eigenname', art: 'Artikel', unknown: 'unbekannt' };
  const T_VS = { G: 'Peal (G)', D: 'Pael (D)', C: 'Aphel (C)', Gt: 'Ethpeel (Gt)', Dt: 'Ethpaal (Dt)', Ct: 'Ittaphal (Ct)', DD: 'Pael-Variante (DD)', PO: 'Pol (PO)', POT: 'Ethpol (POT)' };
  const T_ST = { e: 'Emphaticus', a: 'Absolutus', c: 'Constructus', x: 'Absolutus oder Constructus' };
  const T_NU = { s: 'Singular', pl: 'Plural' }, T_GN = { m: 'maskulin', f: 'feminin' };
  function showTargumWord(w) {
    const [sp, vs, st, nu, gn] = w.dataset.m.split('.');
    const lx = (window.TARGUM_LEX || {})[w.dataset.l] || ['', '', ''];
    w.classList.add('sel');
    const parts = [];
    if (sp !== '-' && !(sp === 'verb' && vs !== '-')) parts.push(esc(T_SP[sp] || sp));
    if (vs !== '-') parts.push(esc(T_VS[vs] || vs));
    if (gn !== '-') parts.push(esc(T_GN[gn] || gn));
    if (nu !== '-') parts.push(esc(T_NU[nu] || nu));
    if (st !== '-') parts.push(esc(T_ST[st] || st));
    let h = (lx[2] ? `<div class="whier">${esc(lx[2])}</div>` : '') + '<div class="wseg main">';
    if (lx[0]) h += row(esc(I18N.t('Grundform')), `<span class="wlem" dir="rtl" lang="he">${esc(lx[0])}</span>`);
    if (lx[1] && lx[1] !== lx[0]) h += row(esc(I18N.t('Wurzel')), `<span dir="rtl" lang="he" class="wlem">${esc(lx[1])}</span>`);
    h += (parts.length ? row(esc(I18N.t('Form')), parts.map(x => `<span>${x}</span>`).join(' · ')) : '') + '</div>';
    wpop = document.createElement('div');
    wpop.id = 'wpop';
    wpop.innerHTML = `<div class="wtop"><span dir="rtl" lang="he" class="wword">${esc(w.textContent)}</span><button class="wx" title="Schließen">✕</button></div>${h}${lx[0] ? `<button class="wdict" data-q="${esc(lx[0])}">Im Wörterbuch nachschlagen</button>` : ''}${lx[0] ? `<button class="wforms wtcard" data-tl="${esc(w.dataset.l)}">${esc(I18N.t('Wortkarte'))}</button><button class="wforms wttable" data-tl="${esc(w.dataset.l)}">${esc(I18N.t('Alle Formen (Tabelle)'))}</button>` : ''}`;
    dress(wpop); document.body.appendChild(wpop);
    const r = w.getBoundingClientRect(), pw = wpop.offsetWidth, ph = wpop.offsetHeight;
    const x = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2));
    let y = r.bottom + 6; if (y + ph > window.innerHeight - 8) y = Math.max(8, r.top - ph - 6);
    wpop.style.left = x + 'px'; wpop.style.top = y + 'px';
    wpop.onclick = ev => {
      if (ev.target.closest('.wx')) closeWpop();
      const b = ev.target.closest('.wdict'); if (b) openDict(b.dataset.q);
      const card = ev.target.closest('.wtcard, .wttable'); if (card) { closeWpop(); openTForms(card.dataset.tl, { form: w.textContent }, card.classList.contains('wttable') ? 'forms' : 'card'); }
    };
  }
  // Targum Jonathan: Wörter bestimmter Bücher nach targum-jonathan-morph/<Buch>.js anklickbar machen (Teile einzeln, Karte fürs ganze Wort)
  const TJ = window.TargumJonathanForms, TJ_BOOKS = new Set(TJ?.BOOKS), tjP = new Map();
  const loadTj = title => { if (!tjP.has(title)) tjP.set(title, lazyScript(TJ.file(title), () => window.TARGUM_JONATHAN_MORPH?.[title]).catch(() => { tjP.delete(title); return null; })); return tjP.get(title); };
  function tjBox(D, word, parts, where) {
    const box = document.createElement('span'); box.className = 'tjw'; box.dataset.at = where; let at = 0;
    parts.forEach(([len, lex, tag]) => { const s = document.createElement('span'); s.className = 'wt'; s.dataset.l = TJ.lexId(D.L[lex]); s.dataset.m = D.T[tag]; s.dataset.tj = lex; s.textContent = word.slice(at, at += len); box.append(s); });
    return box;
  }
  // Interlinear: die Targum-Wörter unter dem hebräischen Text ebenso anklickbar machen (data-tw = Nummer des Wortes im Targum-Vers ab 0)
  async function targumInterlinearWords(cell, name, title, chap, v, html) {
    const spans = [...cell.querySelectorAll(`.ilt[data-tr="${name}"] [data-tw]`)]; if (!spans.length || !html) return;
    if (name === 'Jonathan') {
      const D = await loadTj(title), words = D?.V[chap - 1]?.[v - 1]?.split(' '), all = String(html).replace(/<[^>]+>/g, '').trim().split(/\s+/); if (!words) return;
      const nr = new Map(); all.forEach((w, i) => { if (/[א-ת]/.test(w)) nr.set(i, nr.size); }); if (nr.size !== words.length) return; // andere Textfassung
      for (const s of spans) {
        const n = nr.get(+s.dataset.tw), m = n != null && /^(.*?)([:.,׃;]*)$/.exec(s.textContent), parts = m && words[n].split('+').map(p => p.split('/').map(Number));
        if (!parts || s.querySelector('.wt') || parts.reduce((a, p) => a + p[0], 0) !== m[1].length) continue;
        s.replaceChildren(tjBox(D, m[1], parts, `${chap}:${v}.${n + 1}`), m[2]);
      }
      return;
    }
    // Tora-Targumim: die Wortteile stehen schon bestimmt im Text
    const box = document.createElement('template'); box.innerHTML = html; const words = [[]], walk = document.createTreeWalker(box.content, NodeFilter.SHOW_TEXT);
    for (let nd; (nd = walk.nextNode()); ) nd.data.split(/(\s+)/).forEach(t => { if (/^\s+$/.test(t)) { if (words.at(-1).length) words.push([]); } else if (t) { const o = nd.parentElement?.closest('.wt'), s = document.createElement('span'); s.textContent = t; if (o) { s.className = 'wt'; s.dataset.l = o.dataset.l; s.dataset.m = o.dataset.m; } words.at(-1).push(s); } });
    for (const s of spans) { const w = words[+s.dataset.tw]; if (w && !s.querySelector('.wt') && w.map(x => x.textContent).join('') === s.textContent) s.replaceChildren(...w); }
  }
  async function decorateTargumJonathan() {
    const view = reader.view, title = view?.group?.title, path = view?.sections?.[view.idx]?.path; if (!TJ_BOOKS.has(title) || !Number.isInteger(path?.[0])) return;
    const cells = $$('#rOut .cell[data-rel]').filter(c => c.dataset.rel.includes('/Targum Jonathan (Mikraot Gedolot')); if (!cells.length) return;
    const D = await loadTj(title); if (!D) return;
    for (const cell of cells) {
      const verse = verseOf(cell.closest('.row')?.dataset.l || ''), words = D.V[path[0]]?.[verse - 1]?.split(' '), text = cell.querySelector('.txt');
      if (!words || !text || !cell.isConnected || text.querySelector('.wt')) continue;
      const nodes = [], walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      for (let nd; (nd = walker.nextNode()); ) { if (nd.parentElement.closest('.note, sup')) continue; for (const m of nd.data.matchAll(/\S+/g)) if (/[א-ת]/.test(m[0])) nodes.push({ nd, start: m.index, word: m[0].replace(/[:.,׃;]+$/, '') }); }
      const parts = words.map(w => w.split('+').map(p => p.split('/').map(Number)));
      if (nodes.length !== parts.length || nodes.some((n, i) => n.word.length !== parts[i].reduce((a, p) => a + p[0], 0))) continue; // andere Textfassung
      for (let i = nodes.length - 1; i >= 0; i--) {
        const { nd, start, word } = nodes[i], rest = start ? nd.splitText(start) : nd; if (word.length < rest.data.length) rest.splitText(word.length);
        rest.replaceWith(tjBox(D, word, parts[i], `${path[0] + 1}:${verse}.${i + 1}`));
      }
    }
  }
  function showTargumJonathanWord(w) {
    const box = w.closest('.tjw'), D = window.TARGUM_JONATHAN_MORPH[reader.view.group.title], note = I18N.lang !== 'de' && D.E?.[box.dataset.at] || D.N[box.dataset.at]; box.querySelectorAll('.wt').forEach(x => x.classList.add('sel'));
    const parts = [...box.querySelectorAll('.wt')].map(p => ({ text: p.textContent, l: D.L[+p.dataset.tj], d: TJ.describe(p.dataset.m, x => I18N.t(x)), m: p.dataset.m, on: p === w }));
    const best = parts.find(p => p.on && p.l[0].length > 1) || parts.reduce((a, p) => p.l[0].length > a.l[0].length ? p : a), gloss = l => I18N.lang !== 'de' && (l[4] || window.TARGUM_LEX?.[l[3]]?.[2]) || l[2];
    wpop = document.createElement('div'); wpop.id = 'wpop';
    wpop.innerHTML = `<div class="wtop"><span dir="rtl" lang="arc" class="wword">${esc(box.textContent)}</span><button class="wx" title="${esc(I18N.t('Schließen'))}">✕</button></div>${gloss(best.l) ? `<div class="whier">${esc(gloss(best.l))}</div>` : ''}<div class="wseg main">${row(esc(I18N.t('Grundform')), `<span class="wlem" dir="rtl" lang="arc">${esc(best.l[0])}</span>`)}${best.l[1] && best.l[1] !== best.l[0] ? row(esc(I18N.t('Wurzel')), `<span dir="rtl" lang="arc" class="wlem">${esc(best.l[1])}</span>`) : ''}${row(esc(I18N.t('Form')), best.d.main.map(esc).join(' · '))}${best.d.suffix ? row(esc(I18N.t('Suffix')), esc(best.d.suffix.join(' · '))) : ''}</div>${parts.length > 1 ? row(esc(I18N.t('Aufbau')), parts.map(p => `<span class="wpart"><bdi class="wlem" lang="arc">${esc(p.text)}</bdi>${p === best ? '' : ` ${esc(gloss(p.l))} <span class="muted">${esc([p.d.main[0], ...(p.d.suffix || [])].join(' · '))}</span>`}</span>`).join(' + '), 'waufbau') : ''}${note ? `<p class="muted tjN">${note[0] === '?' ? esc(I18N.t('Zweifelhaft')) + ': ' : ''}${esc(note.replace(/^[?!]\s*/, ''))}</p>` : ''}<button class="wdict" data-q="${esc(best.l[0])}">${esc(I18N.t('Im Wörterbuch nachschlagen'))}</button>${window.__safranSearchForm ? `<button class="wtsearch">${esc(I18N.t('Alle Stellen im Targum Jonathan'))}</button>` : ''}<button class="wforms wtcard" data-tl="${esc(TJ.lexId(best.l))}">${esc(I18N.t('Wortkarte'))}</button><button class="wforms wttable" data-tl="${esc(TJ.lexId(best.l))}">${esc(I18N.t('Alle Formen (Tabelle)'))}</button>`;
    dress(wpop); (w.closest('dialog[open]') || document.body).appendChild(wpop);
    const r = w.getBoundingClientRect(), pw = wpop.offsetWidth, ph = wpop.offsetHeight;
    wpop.style.left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)) + 'px';
    let y = r.bottom + 6; if (y + ph > window.innerHeight - 8) y = Math.max(8, r.top - ph - 6); wpop.style.top = y + 'px';
    wpop.onclick = ev => { if (ev.target.closest('.wx')) closeWpop(); const b = ev.target.closest('.wdict'); if (b) openDict(b.dataset.q);
      if (ev.target.closest('.wtsearch')) { const g = TJ.gram(best.m); closeWpop(); window.__safranSearchForm({ lemma: best.l[0], corpus: 'targum', fields: { gPos: g.code } }); return; }
      const card = ev.target.closest('.wtcard, .wttable'); if (card) { closeWpop(); openTForms(card.dataset.tl, { form: best.text }, card.classList.contains('wttable') ? 'forms' : 'card'); } };
  }
  // Qumran (ETCBC DSS): data-l = Lemma, data-m = Wortart.Stamm.Zeit.Person.Genus.Numerus.Status ('-' = ohne Angabe)
  const Q_SP = { subs: 'Substantiv', verb: 'Verb', ptcl: 'Partikel', adjv: 'Adjektiv', numr: 'Zahlwort', pron: 'Pronomen', prep: 'Präposition', conj: 'Konjunktion', art: 'Artikel', advb: 'Adverb', nmpr: 'Eigenname', prps: 'Personalpronomen', prde: 'Demonstrativpronomen', prin: 'Fragepronomen', nega: 'Verneinung', inrg: 'Fragepartikel', intj: 'Interjektion' };
  const Q_VS = { qal: 'Qal', hif: 'Hifil', nif: 'Nifal', hit: 'Hitpael', hof: 'Hofal', etpe: 'Etpeel (aram.)', hifil: 'Hifil', piel: 'Piel', nifal: 'Nifal', hitpael: 'Hitpael', hofal: 'Hofal', pual: 'Pual', polel: 'Polel', poel: 'Poel', poal: 'Poal', pilpel: 'Pilpel', hitpoel: 'Hitpoel', hitopel: 'Hitpolel', peal: 'Peal (aram.)', pael: 'Pael (aram.)', aphel: 'Afel (aram.)', haphel: 'Hafel (aram.)', shaphel: 'Schafel (aram.)', ithpeel: 'Itpeel (aram.)', ithpaal: 'Itpaal (aram.)', peil: 'Peil (aram.)', passive: 'Passiv' };
  const Q_VT = { perf: 'Perfekt', impf: 'Imperfekt', wayy: 'Narrativ (wajjiqtol)', impv: 'Imperativ', ptca: 'Partizip aktiv', ptcp: 'Partizip passiv', infc: 'Infinitiv constructus', infa: 'Infinitiv absolutus' };
  const Q_GN = { m: 'maskulin', f: 'feminin', b: 'beide Geschlechter', c: 'gemeinsam' }, Q_NU = { s: 'Singular', p: 'Plural', d: 'Dual' }, Q_ST = { a: 'Absolutus', c: 'Constructus', d: 'bestimmt' };
  let bavliP = null, bavliDialog = null;
  const loadBavli = () => bavliP || (bavliP = lazyScript('bavli-morph.js', () => window.BAVLI_MORPH).catch(e => { bavliP = null; throw e; }));
  async function decorateBavliReader() {
    const section = reader.view && reader.view.sections && reader.view.sections[reader.view.idx], page = section && apChap(section);
    const cells = $$('#rOut .cell[data-bavli]');
    if (!cells.length || !/^(?:[2-9]|10)[ab]$/.test(page || '')) return;
    let D; try { D = await loadBavli(); } catch { return; }
    const B = window.BavliMorph;
    for (const cell of cells) {
      if (!cell.isConnected || cell.querySelector('.w')) continue;
      const row = cell.closest('.row'), verse = row && verseOf(row.dataset.l), text = cell.querySelector('.txt');
      if (!verse || !text) continue;
      const nodes = [], tokens = [], walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      for (let nd; (nd = walker.nextNode()); ) {
        if (nd.parentElement.closest('.note, sup')) continue;
        for (const match of nd.data.matchAll(/\S+/g)) if (/[א-ת]/.test(match[0])) { nodes.push({ nd, start: match.index, end: match.index + match[0].length }); tokens.push(match[0]); }
      }
      const matched = B.matchWords(D, `Berakhot ${page}:${verse}`, tokens);
      if (!matched) continue; // Andere Textfassung: keine bloße Positionszuordnung erzwingen.
      // Maʾagarim has already made these words interactive. Keep the
      // independent Berakhot analysis available without nesting two buttons.
      if (text.dataset.rabbahReady) {
        nodes.forEach(({nd},i) => {
          const word = nd.parentElement.closest('.rabbah-word');
          if (word) word.dataset.bavliAnchor = page + ':' + verse + '/' + matched[i].token;
        });
        continue;
      }
      for (let i = nodes.length - 1; i >= 0; i--) {
        const { nd, start, end } = nodes[i], occurrence = matched[i];
        const word = start ? nd.splitText(start) : nd;
        if (end - start < word.data.length) word.splitText(end - start);
        const span = document.createElement('span'); span.className = 'w'; span.dataset.l = occurrence.id; span.dataset.m = B.definiteMorph(D.lexicon[occurrence.id]);
        word.replaceWith(span); span.appendChild(word);
      }
    }
  }
  async function openBavliAnchor(w, anchor) {
    const same = w.classList.contains('sel'); closeWpop(); if (same) return;
    const token = gTok;
    try {
      const D = await loadBavli();
      if (token !== gTok || !w.isConnected) return;
      const occurrence = window.BavliMorph.atAnchor(D, anchor); if (!occurrence) return;
      w.dataset.l = occurrence.id; w.dataset.m = window.BavliMorph.definiteMorph(D.lexicon[occurrence.id]);
      await showBavliWord(w);
    } catch { alert(I18N.t('Morphologie konnte nicht geladen werden.')); }
  }
  const bavliStatus = e => e.status === 'ambiguous' ? 'Mehrdeutig: mehrere Analysen' : e.status === 'partial' ? 'Teilweise bestimmt: Merkmale bleiben offen' : e.status === 'unresolved' ? 'Noch nicht sicher bestimmt' : '';
  async function showBavliWord(w) {
    const tok = gTok, D = await loadBavli().catch(() => { alert(I18N.t('Morphologie konnte nicht geladen werden.')); return null; });
    if (!D || tok !== gTok || !w.isConnected) return;
    const B = window.BavliMorph, e = D.lexicon[w.dataset.l];
    if (!e) return;
    const aa = B.analyses(e), status = bavliStatus(e), allNotes = [...new Set([e.note, ...aa.map(a => a.note)].filter(Boolean))];
    const refs = [...new Set([...(e.rules || []), ...aa.flatMap(a => a.rules || [])])];
    const choices = [];
    const body = aa.map(a => {
      const lemma = B.headLemma(a), language = a.lang === 'A' ? 'Jüdisch-babylonisches Aramäisch' : 'Hebräisch';
      if (!choices.some(x => x.lemma === lemma && x.lang === a.lang)) choices.push({ lemma, lang: a.lang });
      const subject = a.subject || e.subject;
      const role = subject ? `<p>${esc(I18N.t('Subjektssuffix'))}: ${esc([subject.person && subject.person + '. Person', Q_GN[subject.gender] || subject.gender, Q_NU[subject.number] || subject.number].filter(Boolean).join(' · '))}</p>` : '';
      return `<div class="wseg main"><span class="wlem" dir="rtl" lang="${a.lang === 'A' ? 'arc' : 'he'}">${esc(lemma)}</span>${a.gloss ? ` <span class="muted">${esc(a.gloss)}</span>` : ''}<br><small>${esc(I18N.t(language))}</small>${a.root ? `<p>${esc(I18N.t('Wurzel'))}: <bdi>${esc(a.root)}</bdi></p>` : ''}${B.describe(a, window.Morph, s => I18N.t(s)).map(s => `<div class="${s.main ? 'bavliMain' : ''}">${esc(s.label)}</div>`).join('')}${role}</div>`;
    }).join('');
    w.classList.add('sel');
    wpop = document.createElement('div'); wpop.id = 'wpop';
    wpop.innerHTML = `<div class="wtop"><span class="wword" dir="rtl">${esc(w.textContent)}</span><button class="wx" title="${esc(I18N.t('Schließen'))}">✕</button></div>${status ? `<p class="bavliStatus">${esc(I18N.t(status))}</p>` : ''}${body}${allNotes.map(n => `<p>${esc(n)}</p>`).join('')}${choices.map((a, i) => `<button class="wdict" data-q="${esc(a.lemma)}">${esc(I18N.t('Im Wörterbuch nachschlagen'))}${choices.length > 1 ? ': ' + esc(a.lemma) + ' (' + esc(I18N.t(a.lang === 'A' ? 'Aramäisch' : 'Hebräisch')) + ')' : ''}</button> <button class="wforms bvforms" data-i="${i}">${esc(I18N.t('Belegte Formen'))}${choices.length > 1 ? ': ' + esc(a.lemma) + ' (' + esc(I18N.t(a.lang === 'A' ? 'Aramäisch' : 'Hebräisch')) + ')' : ''}</button>`).join('')}${refs.length ? `<details><summary>${esc(I18N.t('Grammatische Belege'))}</summary><ul>${refs.map(r => `<li>${esc(r)}</li>`).join('')}</ul></details>` : ''}<p class="muted">${esc(I18N.t('Eigene Morphologie · Berakhot 2a–10b'))}</p>`;
    const host = w.closest('dialog[open]') || document.body;
    dress(wpop); host.appendChild(wpop);
    { const pop = wpop, c = choices[0], code = a => (String(a.morph || '').slice(1).split('/')[B.mainIndex(a.morph || '')] || ''), verb = aa.every(a => /^V/.test(code(a))); // Talmud: Name oder Sache im gemeinsamen Register
      if (c && !verb) window.LibraryRegister?.wordRow({ he: c.lemma, names: aa.some(a => /^Np/.test(code(a))) }, { before: () => { if (host !== document.body) host.close(); closeWpop(); }, max: 3 }).then(row => { if (row && wpop === pop) (pop.querySelector('.wseg:last-of-type') || pop.querySelector('.wtop')).after(row); }); }
    const r = w.getBoundingClientRect(), pw = wpop.offsetWidth, ph = wpop.offsetHeight;
    wpop.style.left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)) + 'px';
    wpop.style.top = (r.bottom + ph + 6 < window.innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - ph - 6)) + 'px';
    wpop.onclick = ev => {
      if (ev.target.closest('.wx')) closeWpop();
      const b = ev.target.closest('.wdict'); if (b) { if (host !== document.body) host.close(); openDict(b.dataset.q); }
      const f = ev.target.closest('.bvforms'); if (f) { const a = choices[+f.dataset.i]; closeWpop(); showBavliForms(D, a.lemma, a.lang); }
    };
  }
  function showBavliForms(D, lemma, lang) {
    const B = window.BavliMorph, rows = B.forms(D, lemma, lang);
    if (!bavliDialog) { bavliDialog = document.createElement('dialog'); bavliDialog.id = 'bavliForms'; document.body.appendChild(bavliDialog); }
    bavliDialog.innerHTML = `<form method="dialog"><button class="bavliClose" aria-label="${esc(I18N.t('Schließen'))}">✕</button></form><h2><bdi>${esc(lemma)}</bdi> · ${esc(I18N.t(lang === 'A' ? 'Aramäisch' : 'Hebräisch'))} · ${esc(I18N.t('Belegte Formen'))}</h2><p>${esc(I18N.t('Nur die in Berakhot 2a–10b belegten Formen; keine ergänzten Paradigmen.'))}</p><table class="fmT"><thead><tr><th>${esc(I18N.t('Form'))}</th><th>${esc(I18N.t('Bestimmung'))}</th><th>${esc(I18N.t('Stellen'))}</th></tr></thead><tbody>${rows.map(r => `<tr><td dir="rtl">${esc(r.word)}</td><td>${B.describe(r, window.Morph, s => I18N.t(s)).map(x => esc(x.label)).join('<br>')}${r.status !== 'reviewed' ? `<br><b>${esc(I18N.t(r.status === 'partial' ? 'Teilweise bestimmt' : 'Mögliche Analyse'))}</b>` : ''}</td><td>${r.refs.map(x => `<button type="button" data-ref="${esc(x.ref)}">${esc(x.ref)} <small>(${x.token})</small></button>`).join(' ')}</td></tr>`).join('')}</tbody></table>`;
    bavliDialog.onclick = ev => { const b = ev.target.closest('[data-ref]'); if (b) { bavliDialog.close(); const origin = document.getElementById('bavliInterlinear'); if (origin && origin.open) origin.close(); jumpTo(b.dataset.ref, false); } };
    if (!bavliDialog.open) bavliDialog.showModal();
  }
  // Abegg's lemmas carry no meaning; take it from the Westminster lemma with the same consonants
  // (OSHB / HebrewLexicon). Homographs keep up to three meanings side by side.
  // Abegg part of speech -> OSHB part-of-speech letters (oshb-lemma-pos.js, tools/oshb/build_lemma_pos.py)
  const Q_POS = { verb: ['V'], subs: ['N'], adjv: ['A'], numr: ['A'], nmpr: ['Np'], pron: ['P'], prps: ['P'], prde: ['P'], prin: ['P'], prep: ['R'], conj: ['C'], advb: ['D'], nega: ['T', 'D'], inrg: ['T', 'D'], intj: ['T', 'D'], art: ['T'], ptcl: ['R', 'C', 'D', 'T'] };
  function qGloss(lem, sp) {
    const LEM = window.OSHB_LEMMAS || {}, POS = window.OSHB_LEMMA_POS || {};
    let ids = ((lemIdsFor && lemIdsFor(lem)) || []).filter(id => LEM[id]);
    if (ids.length > 1) {
      // Homographs: same part of speech as in the scroll, then the most frequent in the MT first.
      const want = Q_POS[sp], same = want ? ids.filter(id => want.includes(POS[id]?.[0])) : [];
      if (same.length) ids = same;
      ids = ids.slice().sort((a, b) => (POS[b]?.[1] || 0) - (POS[a]?.[1] || 0));
    }
    const gl = [...new Set(ids.map(id => I18N.lang === 'de' && LEM[id][2] ? LEM[id][2] : LEM[id][1]))];
    if (!gl.length) return '';
    return ` <span class="muted" title="${esc(I18N.t('Bedeutung über das gleichlautende Westminster-Lemma (HebrewLexicon); bei gleich geschriebenen Wörtern mehrere'))}">${esc(gl.slice(0, 2).join(' / ') + (gl.length > 2 ? ' …' : ''))}</span>`;
  }
  function showQumranWord(w) {
    const [sp, vs, vt, ps, gn, nu, st, sx] = w.dataset.m.split('.');
    const lem = w.dataset.l;
    w.classList.add('sel');
    const parts = [];
    if (sp !== '-') parts.push(`<b>${esc(Q_SP[sp] || sp)}</b>`);
    if (vs !== '-') parts.push(esc(Q_VS[vs] || vs));
    if (vt !== '-') parts.push(esc(Q_VT[vt] || vt));
    if (ps !== '-') parts.push(`${esc(ps)}. Person`);
    if (gn !== '-') parts.push(esc(Q_GN[gn] || gn));
    if (nu !== '-') parts.push(esc(Q_NU[nu] || nu));
    if (st !== '-') parts.push(esc(Q_ST[st] || st));
    // Pronominalsuffix (פשרו, לו, ידו …): Person, Genus, Numerus, z. B. „3ms“
    if (sx && /^[123]?[mfcb]?[sdp]?$/.test(sx)) parts.push(`Suffix: ${esc([sx[0] && /\d/.test(sx[0]) ? sx[0] + '.' : '', Q_GN[sx.replace(/\d/, '')[0]] || '', Q_NU[sx.slice(-1)] || ''].filter(Boolean).join(' '))}`);
    wpop = document.createElement('div');
    wpop.id = 'wpop';
    wpop.innerHTML = `<div class="wtop"><span dir="rtl" lang="he" class="wword">${esc(w.textContent)}</span><button class="wx" title="Schließen">✕</button></div><div class="wseg main">${row(esc(I18N.t('Grundform')), `<span class="wlem" dir="rtl" lang="he">${esc(lem)}</span>${qGloss(lem, sp)}`)}${row(esc(I18N.t('Form')), parts.map(x => `<span>${x}</span>`).join(' · '))}</div><button class="wdict" data-q="${esc(lem)}">Im Wörterbuch nachschlagen</button>`;
    if(w.dataset.dssSource){
      const source=document.createElement('p');source.className='muted';source.textContent=[w.dataset.dssStatus,w.dataset.dssSource].filter(Boolean).join(' · ');wpop.appendChild(source);
    }
    dress(wpop); document.body.appendChild(wpop);
    const r = w.getBoundingClientRect(), pw = wpop.offsetWidth, ph = wpop.offsetHeight;
    const x = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2));
    let y = r.bottom + 6; if (y + ph > window.innerHeight - 8) y = Math.max(8, r.top - ph - 6);
    wpop.style.left = x + 'px'; wpop.style.top = y + 'px';
    wpop.onclick = ev => {
      if (ev.target.closest('.wx')) closeWpop();
      const b = ev.target.closest('.wdict'); if (b) openDict(b.dataset.q);
    };
  }
  // Samaritanischer Pentateuch: eigene Textgrundlage und eigene Annotationen.
  let samaritanP = null;
  const loadSamaritan = () => samaritanP || (samaritanP = lazyScript('samaritan-data.js', () => window.SAMARITAN_DATA).catch(e => { samaritanP = null; throw e; }));
  async function showSamaritanWord(w) {
    const token = gTok;
    let D;
    try { D = await loadSamaritan(); }
    catch { if (token === gTok && w.isConnected) alert(I18N.t('Morphologie konnte nicht geladen werden.')); return; }
    if (token !== gTok || !w.isConnected) return;
    const S = window.SamaritanMorph, info = S.word(D, w.dataset.l);
    if (!info) return;
    const t = s => I18N.t(s);
    const rows = info.parts.map(part => `<div class="wseg main"><span class="wlem" dir="rtl" lang="he">${esc(S.lemma(part))}</span>${part[1] ? ` <span class="muted">${esc(part[1])}</span>` : ''}<br>${S.describe(part,t).map(esc).join(' · ')}</div>`).join('');
    const phono = info.phono.filter(Boolean).join(' · ');
    const variants = info.variants.map(v => `<p><b>Tal–Florentin:</b> <bdi>${esc(v.base)}</bdi> → <bdi>${esc(v.reading === '-' ? t('ausgelassen') : v.reading)}</bdi></p>`).join('');
    const lemmas = [...new Set(info.parts.filter(p => !['conj','art','prep'].includes(p[2])).map(S.lemma).filter(Boolean))];
    if (!lemmas.length) lemmas.push(...new Set(info.parts.map(S.lemma).filter(Boolean)));
    if (!lemmas.length && !info.context) { const q=w.textContent.replace(/[^א-ת ]/g,'').trim();if(q)lemmas.push(q); }
    const apparatus=(info.talNotes||[]).map(n=>`<section class="tal-apparatus-entry"><div>${window.Reader.cleanHtml(n.html)}</div><small class="tal-cite" dir="ltr">${esc(n.citation)}</small></section>`).join('');
    const morphology=rows||(!info.context?`<p class="muted">${esc(t('Für diese Lesart wurde keine CACCHT-Morphologie übernommen.'))}</p>`:'');
    w.classList.add('sel');
    wpop = document.createElement('div'); wpop.id = 'wpop'; wpop.classList.add('samaritan-word');
    wpop.innerHTML = `<div class="wtop"><span class="wword" dir="${info.context||info.language==='English'?'ltr':'rtl'}" lang="he">${esc(info.context?info.ref:w.textContent)}</span><button class="wx" title="${esc(t('Schließen'))}">✕</button></div><p class="muted">${esc(t(info.context?'Anmerkungen zum Vers':'Samaritanisches Hebräisch'))}</p>${phono ? `<div class="wphon" lang="he-Latn" title="${esc(t('Umschrift der Datenquelle'))}">${esc(phono)}</div>${phono.includes('�') ? `<p class="muted">${esc(t('Umschrift teilweise unlesbar'))}</p>` : ''}` : ''}${morphology}${apparatus?`<div class="tal-apparatus">${apparatus}</div>`:''}${variants}${info.notes.map(n=>`<p class="muted">${esc(n)}</p>`).join('')}${lemmas.map(l=>`<button class="wdict" data-q="${esc(l)}">${esc(t('Im Wörterbuch nachschlagen'))}: <bdi>${esc(l)}</bdi></button>`).join('')}${info.parts.length?`<p class="muted">CACCHT / DT-UCPH · ${esc(D.version)} · CC BY-NC 4.0</p>`:''}`;
    dress(wpop); document.body.appendChild(wpop);
    const r = w.getBoundingClientRect(), pw = wpop.offsetWidth, ph = wpop.offsetHeight;
    wpop.style.left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)) + 'px';
    wpop.style.top = (r.bottom + ph + 6 < window.innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - ph - 6)) + 'px';
    wpop.onclick = e => {
      if (e.target.closest('.wx')) { closeWpop(); return; }
      const b = e.target.closest('.wdict'); if (b) { closeWpop(); openDict(b.dataset.q); }
    };
  }
  // Aussprache (ETCBC phono) im Wort-Popup: aus der Umschrift-Zuordnung in interlin.js (Westminster-Wort Nr. n im Vers)
  function wPhono(w, pop) {
    const cell = w.closest('.cell'), row = w.closest('.row[data-l]'), s = reader.view && reader.view.sections && reader.view.sections[reader.view.idx], chap = s && apChap(s);
    if (!cell || !row || !chap || !reader.view.group) return;
    const box = w.closest('[data-vt]') || cell; // Spalte je Sprache: nur die Wörter derselben Fassung zählen
    if (box.dataset.vt && !/^Westminster/.test(box.dataset.vt)) return;
    const v = verseOf(row.dataset.l), i = [...box.querySelectorAll('.w[data-m]')].indexOf(w) + 1, book = reader.view.group.title;
    if (v == null || i < 1) return;
    loadIL([book]).then(IL => {
      const segs = IL && IL.Umschrift && IL.Umschrift[book] && IL.Umschrift[book][chap + ':' + v]; if (!segs || !pop.isConnected) return;
      const t = segs.filter(x => x[0].includes(i)).map(x => x[1].replace(/^\*/, '').replace(/-$/, '')).join(' '); if (!t) return;
      const e = document.createElement('span'); e.className = 'wphon'; e.lang = 'he-Latn'; e.textContent = t;
      e.title = I18N.t('Aussprache (phonetische Umschrift, ETCBC phono) – ˈ Hauptton, ˌ Nebenton');
      pop.querySelector('.wword')?.after(e);
    }, () => {});
  }
  // Wiedergabe dieses Wortes an dieser Stelle: aus der Übersetzung, die gerade im Leser steht, sonst Zunz bzw. JPS (Wortzuordnung interlin)
  async function hereText(w) {
    const cell = w.closest('.cell'), line = w.closest('.row[data-l]'), view = reader.view, chap = apChap(view?.sections?.[view.idx]), book = view?.group?.title, v = line && verseOf(line.dataset.l);
    if (!cell || !book || !chap || v == null || w.classList.contains('wa')) return null;
    const box = w.closest('[data-vt]') || cell; if (box.dataset.vt && !/^Westminster/.test(box.dataset.vt)) return null;
    const i = [...box.querySelectorAll('.w[data-m]')].indexOf(w) + 1, IL = i > 0 && await loadIL([book]); if (!IL) return null;
    for (const name of new Set([...renderings(), I18N.lang === 'de' ? 'Zunz' : 'JPS1985', 'Zunz'])) {
      const segs = (name === 'JPS1985' ? await window.LibraryInterlinear.loadJps(book) : IL[name]?.[book])?.[chap + ':' + v]; if (!segs) continue;
      const text = segs.filter(x => x[0].includes(i)).map(x => x[1]).join(' ').replace(/^[\s,.;:!?–—„“”"»«()\[\]]+|[\s,.;:!?–—„“”"»«()\[\]]+$/g, '');
      if (text) return { name, text, lang: name === 'JPS1985' ? 'en' : 'de' };
    }
    return null;
  }
  const SYNTAX_ROLE = { s: 'Subjekt', v: 'Verb', o: 'Direktes Objekt', io: 'Indirektes Objekt', p: 'Prädikativ' };
  const mtWords = cell => [...cell.querySelectorAll('.w[data-m]')];
  const signature = words => words.map(word => word.textContent.replace(/[^א-ת]/gu, '')).join(' ');
  const clearSyntaxMarks = () => $$('#rOut .macula-mark').forEach(word => word.classList.remove('macula-mark'));
  function syntaxContext(w) {
    const cell = w.closest('.cell[data-mt][data-rel]'), row = w.closest('.row[data-l]');
    const view = reader.view, chapter = apChap(view?.sections?.[view.idx]), verse = row && verseOf(row.dataset.l);
    const book = view?.group?.title;
    if (!O.wordSyntax || !cell || !book || !/^\d+$/.test(chapter || '') || !verse) return null;
    const words = mtWords(cell), position = words.indexOf(w);
    if (position < 0) return null;
    const ref = chapter + ':' + verse;
    return O.wordSyntax(book, ref, position).then(data => data?.signature === signature(words)
      ? { book, ref, rel: cell.dataset.rel, roles: data.roles || [], bhsa: data.bhsa } : null, () => null);
  }

  function markSyntax(context, targets) {
    const view = reader.view;
    const chapter = apChap(view?.sections?.[view.idx]);
    if (context.book !== view?.group?.title) return;
    for (const target of targets) {
      const [c, v] = target.ref.split(':');
      if (chapter !== c) continue;
      const row = $$('#rOut .row[data-l]').find(node => node.dataset.l === v);
      const cell = row && [...row.querySelectorAll('.cell[data-mt][data-rel]')].find(node => node.dataset.rel === context.rel);
      if (!cell) continue;
      const words = mtWords(cell);
      if (signature(words) !== target.signature) continue;
      for (const i of target.indices) words[i]?.classList.add('macula-mark');
    }
  }

  function syntaxSection(context) {
    const section = document.createElement('section');
    section.className = 'wcSec macula-roles';
    if (context.roles.length) section.innerHTML = `<h4>${esc(I18N.t('Satzrolle'))} <small>MACULA Hebrew · <bdi>${esc(context.ref)}</bdi></small></h4>`;
    for (const { role, group, referents } of context.roles) {
      const line = document.createElement('div');
      line.textContent = I18N.t(SYNTAX_ROLE[role]);
      for (const target of group.filter(item => item.ref !== context.ref)) addSyntaxLink(line, context, target, false);
      for (const target of referents) addSyntaxLink(line, context, target, true);
      section.appendChild(line);
    }
    if (context.bhsa) {
      const { domain, depth, resumes, parent } = context.bhsa;
      const names = { N: 'Erzählung', D: 'Erläuterung des Erzählers', Q: 'Direkte Rede' };
      const labels = [names[domain], depth > 1 && 'Verschachtelte Rede', resumes && 'Wiederaufnahme'].filter(Boolean);
      if (labels.length) {
        const line = document.createElement('div');
        line.className = 'bhsa-context';
        line.innerHTML = `<small>ETCBC BHSA</small> · ${labels.map(label => esc(I18N.t(label))).join(' · ')}`;
        if (parent) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = parent.join(' ');
          button.addEventListener('click', () => jumpTo(parent.join(' ')));
          line.append(' ', button);
        }
        section.appendChild(line);
      }
    }
    return section;
  }

  // Bezüge (MACULA): worauf dieses Wort verweist bzw. was im Kapitel dasselbe meint; Klick markiert alle Stellen im Kapitel
  let refMarks = null;
  const refMarker = () => refMarks || (refMarks = window.LibraryReferents.shared({
    root: $('#rOut'),
    context: () => { const v = reader.view, c = apChap(v?.sections?.[v.idx]); return v?.group && /^\d+$/.test(c || '') ? { book: v.group.title, chap: c } : null; },
    westminsterWords: row => [...row.querySelectorAll('.cell[data-mt="1"]')].map(mtWords),
  }));
  async function referentsOf(w) {
    if (!window.LibraryReferents) return null;
    const cell = w.closest('.cell[data-mt="1"]'), row = w.closest('.row[data-l]');
    const view = reader.view, chap = apChap(view?.sections?.[view.idx]), verse = row && verseOf(row.dataset.l), book = view?.group?.title;
    if (!cell || !book || !/^\d+$/.test(chap || '') || !verse) return null;
    const index = mtWords(cell).indexOf(w); if (index < 0) return null;
    const R = window.LibraryReferents, D = await R.load(book); if (!D) return null;
    const list = R.at(D, chap, verse, index); if (!list.length) return null;
    if (!window.OSHB_LEMMAS) await window.loadScript('oshb-lemmas.js', () => window.OSHB_LEMMAS).catch(() => null);
    return list.map(([g, kind]) => ({ g, kind, ...R.label(D, g), n: R.members(D, chap, g).length, book, chap }));
  }
  // Wer oder was ist gemeint? Subjekt des Verbs, Bezug eines Pronomens (MACULA) – je Bezug eine Zeile, dazu die Stelle des genannten Namens
  function whoSection(w, refs, context, head) {
    const KEY = { s: 'Wer?', p: 'Gemeint', n: 'Gemeint' }, bare = x => String(x || '').replace(/[^א-ת]/g, '');
    const targets = (context?.roles || []).flatMap(x => x.referents.map(t => t)), section = document.createElement('div'); section.className = 'refSec';
    const line = (key, l) => { const d = document.createElement('div'); d.className = 'wkv refLine'; d.innerHTML = `<span class="wk">${esc(I18N.t(key))}</span><div class="wv">${l ? `${l.gloss ? esc(l.gloss) + ' ' : ''}<bdi lang="he" dir="rtl">${esc(l.he)}</bdi> ` : ''}</div>`; section.append(d); return d.lastChild; };
    let linked = false;
    for (const l of refs || []) {
      const v = line(KEY[l.kind], l.kind === 'n' && bare(l.he) === bare(head) ? null : l);
      if (!linked && l.kind === 's') { targets.forEach(t => addSyntaxLink(v, context, t, true, true)); linked = targets.length > 0; }
      if (l.n < 2 && l.kind === 'n') { v.parentElement.remove(); continue; }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'refMarkBtn'; b.dataset.refGroup = l.g;
      b.textContent = I18N.t(l.kind === 'n' ? '{}× mit Pronomen markieren' : '{}× markieren', l.n);
      b.title = I18N.t('Alle Wörter dieses Kapitels markieren, die dasselbe meinen: Name, Pronomen, Suffixe und Verbformen');
      b.onclick = () => { refMarker().mark(l.book, l.chap, l.g); closeWpop(); };
      v.append(' ', b);
    }
    if (!linked && targets.length) { const v = line('Wer?', { he: targets[0].label }); targets.forEach(t => addSyntaxLink(v, context, t, true, true)); }
    return section.childElementCount ? section : null;
  }
  // Satzrolle und Textart für „Mehr zur Grammatik“
  function syntaxRows(context, verb) {
    const out = [], make = (key, cls) => { const t = document.createElement('template'); t.innerHTML = row(esc(I18N.t(key)), '', cls); const n = t.content.firstChild; out.push(n); return n.lastChild; };
    for (const { role, group } of context.roles) {
      const others = group.filter(item => item.ref !== context.ref); if (role === 'v' && verb && !others.length) continue;
      const v = make('Satzrolle', 'macula-roles'); v.textContent = I18N.t(SYNTAX_ROLE[role]); for (const target of others) addSyntaxLink(v, context, target, false);
    }
    if (context.bhsa) {
      const { domain, depth, resumes, parent } = context.bhsa, labels = [{ N: 'Erzählung', D: 'Erläuterung des Erzählers', Q: 'Direkte Rede' }[domain], depth > 1 && 'Verschachtelte Rede', resumes && 'Wiederaufnahme'].filter(Boolean);
      if (labels.length) { const v = make('Textart', 'bhsa-context'); v.textContent = labels.map(x => I18N.t(x)).join(' · ');
        if (parent) { const b = document.createElement('button'); b.type = 'button'; b.textContent = parent.join(' '); b.addEventListener('click', () => jumpTo(parent.join(' '))); v.append(' ', b); } }
    }
    return out;
  }

  function addSyntaxLink(line, context, target, referent, short = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'macula-target';
    const label = referent ? I18N.t('Gemeintes Subjekt') + ' ' : '';
    button.innerHTML = short ? `<bdi>${esc(I18N.lang === 'de' ? target.ref.replace(':', ',') : target.ref)}</bdi>` : `${esc(label)}<bdi lang="he">${esc(target.label)}</bdi> <bdi>${esc(target.ref)}</bdi>`;
    if (short) button.title = label + target.label + ' ' + target.ref;
    if (referent) {
      const show = () => getHover?.()?.start(button, context.book + ' ' + target.ref, true, false,
        { exact: { ...target, rel: context.rel, document: reader.cache.get(context.rel) } });
      const hide = () => getHover?.()?.hideWithin(button);
      button.addEventListener('mouseenter', show);
      button.addEventListener('focus', show);
      button.addEventListener('mouseleave', hide);
      button.addEventListener('blur', hide);
    }
    button.addEventListener('click', async () => {
      getHover?.()?.hideWithin(button);
      if (wpop?.contains(button)) closeWpop();
      if (jumpSyntax) await jumpSyntax(context.book, target.ref, context.rel);
      else await jumpTo(context.book + ' ' + target.ref);
      clearSyntaxMarks();
      markSyntax(context, [target]);
    });
    line.append(' ', button);
  }

  function showReaderWord(e,force=false) {
    if(force)closeWpop();
    else if(e.target.closest('.rabbah-word'))return;
    // The interlinear controller opens Samaritan words with their own IDs.
    // Do not invalidate its pending lazy morphology load in this handler.
    const smr=e.target.closest('.smr-word');if(smr)return force?showSamaritanWord(smr):undefined;
    const sy=e.target.closest('.syw[data-si]');if(sy){showSyriacWord(sy);return;}
    const w = e.target.closest('.w[data-m], .wa[data-m], .wt[data-m], .wq[data-m], .wg');
    gTok++; // ein noch ladendes griechisches Wort-Popup gilt nicht mehr
    // griechischer Text ohne Wortgruppen (Rahlfs): jedes Wort ist anklickbar
    const gc = !w && !e.target.closest('#wpop, a, button, small, sup, .note, .lab, .head, .gil-de') ? e.target.closest('.cell[data-gt]') : null;
    if (!w && !gc) { if (!e.target.closest('#wpop')) closeWpop(); return; }
    if (!force && window.getSelection && String(window.getSelection())) return; // beim Markieren nicht stören
    if (gc || w.classList.contains('wg')) { return showGreekWord(gc || w.closest('.cell'), gc ? null : w, e); }
    const same = w.classList.contains('sel');
    closeWpop();
    if (same) return;
    if (w.dataset.tj) { showTargumJonathanWord(w); return; }
    if (w.classList.contains('wt')) { showTargumWord(w); return; }
    if (w.classList.contains('wq')) { return showQumranWord(w); }
    if (window.SamaritanMorph && window.SamaritanMorph.own(w.dataset.l)) { return showSamaritanWord(w); }
    if (window.BavliMorph && window.BavliMorph.own(w.dataset.l)) { return showBavliWord(w); }
    const d = window.Morph.decode(w.dataset.m, w.dataset.l);
    if (!d) return;
    const LEM = window.OSHB_LEMMAS || {};
    w.classList.add('sel');
    const mainSeg = d.segs[d.main], lem = mainSeg && mainSeg.lemma && LEM[mainSeg.lemma], span = x => `<span>${esc(x)}</span>`, gloss = lem ? (I18N.lang === 'de' && lem[2] ? lem[2] : lem[1]) : '';
    const verb = !!mainSeg.stem, form = [verb ? '' : mainSeg.pos, mainSeg.stem, mainSeg.tense, mainSeg.info].filter(Boolean).map(span).join(' · ');
    // Aufbau: Vorsilben und Suffixe; nur „und“ und Artikel stehen zugeklappt unter „Mehr zur Grammatik“
    const affixes = d.segs.length > 1 || !lem, plain = lem && d.segs.every((x, i) => i === d.main || (x.prefix && /^(Konjunktion|Artikel)$/.test(x.pos)));
    const build = affixes ? row(esc(I18N.t('Aufbau')), d.segs.map((x, i) => `<span class="wpart">${x.prefix ? `<span class="wpre2">${esc(x.prefix)}</span>${x.info ? ' ' + span(x.info) : ''}` : i === d.main && lem ? `<bdi class="wlem" lang="he">${esc(lem[0])}</bdi>` : [x.pos, x.info].filter(Boolean).map(span).join(' ')}</span>`).join(' + '), 'waufbau') : '';
    wpop = document.createElement('div');
    wpop.id = 'wpop';
    wpop.innerHTML = `<div class="wtop"><span class="wwh"><span dir="rtl" lang="he" class="wword">${esc(w.textContent)}</span></span><button class="wx" title="Schließen">✕</button></div><div class="whier">\u00a0</div><div class="wseg main">${lem ? row(esc(I18N.t('Grundform')), `<span class="wlem" dir="rtl" lang="he">${esc(lem[0])}</span> <span class="wgloss">${esc(gloss)}</span>`) : ''}${form && lem ? row(esc(I18N.t('Form')), form) : ''}${plain ? '' : build}</div>${lem ? `<button class="wdict" data-q="${esc(lem[0])}">Im Wörterbuch nachschlagen</button>` : ''}${mainSeg && mainSeg.lemma ? `<button class="wforms wcard" data-he-lemma="${esc(mainSeg.lemma)}" title="Wortkarte: Wörterbücher, Verteilung und Formen dieses Wortes">Wortkarte</button><button class="wforms wtable" title="Alle im Tanach belegten Formen dieses Wortes als Tabelle">Alle Formen (Tabelle)</button>` : ''}`;
    if (lem && window.__safranSearchForm) { // gleiche Form im Tanach suchen (Wortmerkmale)
      const b = document.createElement('button'); b.className = 'wsame'; b.textContent = I18N.t('Gleiche Form suchen'); b.title = I18N.t('Alle Stellen mit dieser Grundform und Bestimmung (Wortmerkmale)');
      b.onclick = () => { closeWpop(); window.__safranSearchForm({ lemma: lem[0], code: w.dataset.m }); };
      wpop.append(b);
    }
    dress(wpop);
    wpop.insertAdjacentHTML('beforeend', more(plain ? build : ''));
    const extra = wpop.querySelector('.wmore'), showMore = () => { extra.hidden = !extra.querySelector('.wkv'); }; showMore();
    if (mainSeg && mainSeg.lemma) loadForms().catch(() => {}); // Formen-Index schon laden, damit die Tabelle sofort da ist
    const wInfo = { lemma: mainSeg && mainSeg.lemma, word: w.textContent, m: w.dataset.m, l: w.dataset.l };
    { const row = w.closest('.row[data-l]'), view = reader.view, chap = apChap(view?.sections?.[view.idx]), verse = row && verseOf(row.dataset.l); // Stelle des Wortes, z. B. für die Person an dieser Stelle
      if (view?.group && /^\d+$/.test(chap || '') && verse) wInfo.place = { book: view.group.title, chap, verse }; }
    if (w.classList.contains('wa')) wpop.querySelector('.wtop').insertAdjacentHTML('afterend', `<div class="muted wa-note">${esc(I18N.t('Aleppo-Text; Analyse des entsprechenden Wortes im Leningradensis (OSHB)'))}</div>`);
    const pop = wpop;
    const place = () => {
      const r = w.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
      const x = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2));
      const y = r.bottom + ph + 6 > window.innerHeight - 8 ? Math.max(8, r.top - ph - 6) : r.bottom + 6;
      pop.style.left = x + 'px'; pop.style.top = y + 'px';
    };
    document.body.appendChild(pop);
    wPhono(w, pop);
    place();
    const alive = () => wpop === pop && w.isConnected;
    hereText(w).catch(() => null).then(x => {
      if (!alive()) return; const here = pop.querySelector('.whier'), text = x?.text || gloss;
      if (!text) { here.remove(); place(); return; }
      here.textContent = text; if (x) { here.lang = x.lang; here.dir = 'ltr'; const vt = I18N.t({ JPS1985: 'JPS (1985)', BuberRosenzweig: 'Buber/Rosenzweig', Hirsch: 'S. R. Hirsch', JuliusHirsch: 'Julius Hirsch' }[x.name] || x.name); here.title = I18N.t('Übersetzung an dieser Stelle: {}', vt); }
      place();
    });
    if (wInfo.lemma && wInfo.place) loadForms().then(D => { // wie oft das Wort hier im Kapitel, im Buch und im übrigen Tanach steht
      const m = window.Forms.model(D, wInfo.lemma), { book, chap } = wInfo.place, main = pop.querySelector('.wseg.main'); if (!alive() || !m || !main) return;
      const rs = window.Forms.refsIn(D, m, book), sum = l => l.reduce((n, r) => n + r.n, 0), B = sum(rs), K = sum(rs.filter(r => r.ch === +chap)); if (!B) return;
      const z = (name, n) => `<span>${esc(I18N.t(name))} <b>${n.toLocaleString(I18N.loc)}</b></span>`, r = document.createElement('template');
      r.innerHTML = row(esc(I18N.t('Vorkommen')), `<span class="wzahl">${z('Kapitel', K)} · ${z('Buch', B)} · ${z('übriger Tanach', m.total - B)}</span>`);
      main.insertBefore(r.content, main.querySelector(':scope > .refSec')); place();
    }).catch(() => {});
    wInfo.syntax = syntaxContext(w);
    Promise.all([Promise.resolve(wInfo.syntax).catch(() => null), referentsOf(w).catch(() => null)]).then(([context, refs]) => {
      if (!alive()) return;
      const who = whoSection(w, refs, context, lem?.[0]); if (who) pop.querySelector('.wseg.main').append(who);
      if (context) {
        extra.append(...syntaxRows(context, verb));
        markSyntax(context, context.roles.flatMap(role => role.group.filter(item => item.ref === context.ref)));
      }
      const src = [(context?.roles.length || refs?.length) && 'MACULA Hebrew', context?.bhsa && 'ETCBC BHSA'].filter(Boolean);
      showMore(); if (src.length && !extra.hidden) { const p = document.createElement('p'); p.className = 'wsrc muted'; p.textContent = I18N.t('Daten: {}', src.join(', ')); extra.append(p); }
      place();
    });
    // „Mehr dazu“: Artikel und Themen zu dieser Person, diesem Ort, dieser Sache (gemeinsames Register), Löw, Krauss und Karte; die Sachkategorie steht bei der Grammatik
    if (wInfo.lemma) Promise.all([
      Promise.resolve(window.LibraryRegister?.wordRow({ lemma: wInfo.lemma }, { before: closeWpop, max: 3 })).catch(() => null),
      Promise.resolve(window.LibraryThings?.sachInfo?.(wInfo.lemma)).catch(() => null),
    ]).then(([reg, info]) => {
      if (!alive()) return;
      const have = reg ? [...reg.querySelectorAll('.rgGo')].map(b => b.textContent) : [], out = [], put = (label, title, fn) => out.push([label, title, fn]);
      if (info?.loew && !have.some(x => x.startsWith('Löw'))) put('Löw', info.loew[0][0], () => jumpTo(info.loew[0][1]));
      if (info?.krauss && !have.some(x => x.startsWith('Krauss'))) put('Krauss', I18N.t('besprochen bei Krauss') + ': ' + info.krauss[0][0], () => jumpTo(info.krauss[0][1]));
      const places = info && /^[A-ZÄÖÜ]/.test(lem?.[1] || '') && window.__mapPlacesForHe ? window.__mapPlacesForHe(info.he).slice(0, 1) : [];
      if (places.length) put(I18N.t('Karte'), I18N.t('Auf Karte zeigen'), () => showPlace?.(places[0]));
      if (reg || out.length) {
        const t = document.createElement('template'); t.innerHTML = row(esc(I18N.t('Mehr dazu')), '', 'wmehr'); const v = t.content.firstChild.lastChild; if (reg) v.append(reg);
        if (out.length) { const d = document.createElement('div'); d.className = 'rgRow wsach'; for (const [label, title, fn] of out) { const b = document.createElement('button'); b.type = 'button'; b.className = 'wthref'; b.textContent = label; b.title = title; b.onclick = () => { closeWpop(); fn(); }; d.append(b); } v.append(d); }
        pop.querySelector('.wseg.main').append(t.content);
      }
      if (info?.cats.length) {
        const t = document.createElement('template'); t.innerHTML = row(esc(I18N.t('Sache')), info.cats.slice(0, 2).map(c => `<button type="button" class="wthing" data-code="${esc(c.code)}" title="${esc(I18N.t('Alle Wörter dieser Kategorie im Tanach'))}">${esc(c.top)}${c.fine ? ' › ' + esc(c.fine) : ''}</button>`).join(' '));
        t.content.firstChild.addEventListener('click', ev => { const c = ev.target.closest('.wthing'); if (c) { closeWpop(); openThings?.(c.dataset.code); } });
        extra.querySelector('summary').after(t.content); showMore();
      }
      place();
    });
    wpop.ondblclick = ev => { // Doppelklick auf ein Wort im Popup schlägt es im Wörterbuch nach (das Lemma als Ganzes mit seinen Zeichen)
      if (ev.target.closest('button')) return;
      const lw = ev.target.closest('.wlem');
      const sel = (window.getSelection() + '').trim().replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu, '');
      const q = lw ? lw.textContent.trim() : sel;
      if (q && q.length <= 40 && !/\s/.test(q)) openDict(q);
    };
    wpop.onclick = ev => {
      if (ev.target.closest('.wx')) closeWpop();
      const b = ev.target.closest('.wdict'); if (b) openDict(b.dataset.q);
      const wf = ev.target.closest('.wforms'); if (wf) { closeWpop(); openForms(wInfo.lemma, wInfo, wf.classList.contains('wtable') ? 'forms' : 'card'); }
    };
  }
  $('#rOut').addEventListener('click',e=>{if(e.detail>1)return;showReaderWord(e);});
  async function openPreferred(e,current=()=>true){
    const context=!!e.target.closest('.w[data-m],.wa[data-m],.wt[data-m],.wq[data-m],.wg,.syw[data-si],.smr-word,.cell[data-gt]');
    if(!context)return {context:false};
    const loading=showReaderWord(e,true),token=gTok;
    await loading;
    if(token!==gTok||!e.target.isConnected||!current())return {cancelled:true};
    const pop=wpop,button=pop?.querySelector('.wcard,.wtcard,.sy-card');
    const query=pop?.querySelector('.wdict')?.dataset.q;
    if(button){
      const kind=button.classList.contains('sy-card')?'syriac':button.dataset.tl?'targum':button.dataset.grLemma?'greek':'hebrew';
      const key=button.dataset.tl||button.dataset.grLemma||button.dataset.heLemma||query;
      const ready=key&&await canOpenCard(kind,key);
      if(token!==gTok||wpop!==pop||!e.target.isConnected||!current())return {cancelled:true};
      if(ready){button.click();return {opened:true};}
    }
    closeWpop();return {context,query};
  }

  // Die Wortinfo bleibt beim Scrollen offen und schließt erst mit einem Klick außerhalb der Karte (oder ✕ / Esc, siehe unten).
  // Ein Klick auf ein anderes Wort öffnet dessen Karte (das übernimmt der Klick-Handler des Lesers).
  const WORDS='.w[data-m],.wa[data-m],.wt[data-m],.wq[data-m],.wg,.syw[data-si],.smr-word,.cell[data-gt]';
  document.addEventListener('pointerdown',e=>{if(wpop&&e.target.isConnected&&!e.target.closest('#wpop')&&!(e.target.closest('#rOut')&&e.target.closest(WORDS)))closeWpop();},true);
  // Escape belongs to the topmost word popup; do not let the same key reach pane handlers.
  window.addEventListener('keydown', e => {
    if(e.key!=='Escape'||e.defaultPrevented||e.isComposing)return;
    const shown=!!wpop;closeWpop(); // also cancel a word analysis that is still loading
    if(shown){e.preventDefault();e.stopImmediatePropagation();}
  },true);

    return { decorateTargumJonathan, targumInterlinearWords, tjVerse: async (title, ch, v) => { const D = TJ_BOOKS.has(title) ? await loadTj(title) : null, x = D?.V[ch - 1]?.[v - 1]; return x ? x.split(' ').map(w => w.split('+').map(p => { const [len, lex] = p.split('/').map(Number); return [len, TJ.lexId(D.L[lex])]; })) : null; }, syntaxSection, openPreferred, openQumranWord(w) { gTok++; closeWpop(); return showQumranWord(w); }, openGreekApparatus(w,source) { return showGreekWord(w,w,null,source); }, openSyriacApparatus(w,source) { return showSyriacWord(w,source); }, openSamaritanWord(w) { gTok++; closeWpop(); return showSamaritanWord(w); }, close: closeWpop, loadGM, greekWordAt, decorateBavliReader, openBavliAnchor };
  }
  return { create, dress, row, more };
})();
