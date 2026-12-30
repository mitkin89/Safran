// Interlinear-Anzeige: Auswahl, Legende, Wortgruppen und Hervorhebungen.
// Ein Zustand je Lesefenster; gemeinsame Quellen bleiben auch für Wortkarten
// und Vorschauen zugänglich und werden über eine explizite Schnittstelle übergeben.
window.LibraryInterlinear = (() => {
  'use strict';
  // Schlüssel für „dasselbe Wort“: das Lemma (OSHB-Strong-Nummer, bei Targum und Qumran die Lexemkennung), nicht die Schreibung: כִּנָּם und כִּנִּים gehören
  // zusammen, כֵּן „Mücke“ und כֵּן „so“ nicht. Nur Nomen, Verben, Adjektive, Zahlen und Namen; Partikeln wie אֵת oder אֶל würden das ganze Kapitel einfärben.
  function lemmaKey(cls, l, m) {
    if (!l || !m) return null;
    if (cls === 'wt' || cls === 'wq') return /^(subs|verb|adjv|nmpr|numr)\b/.test(m) ? cls + ':' + l : null;
    const ls = l.split('/'), i = ls.findIndex(x => /^\d/.test(x)); if (i < 0) return null;
    return /^[NVA]/.test((m.replace(/^[HA]/, '').split('/')[i] || '')) ? 'w:' + ls[i] : null;
  }
  // JPS (1985): die Zuordnung nennt nur die Wörter, ohne Satzzeichen. Der Reihe nach im Verstext suchen; Ergebnis [[Anfang, Ende, Nummern]]
  // oder null, wenn weniger als neun von zehn Wörtern zu finden sind (dann steht dort eine andere Fassung). Nachbarn mit demselben Wort zusammen.
  function jpsHits(full, segs) {
    const text = full.replace(/[’‘]/g, "'").replace(/[“”]/g, '"'), out = []; let pos = 0, da = 0, alle = 0;
    for (const [idx, t] of segs) {
      const w = String(t).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').trim(); if (!w) continue; alle++;
      const re = new RegExp((/^\p{L}/u.test(w) ? '(?<!\\p{L})' : '') + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + (/\p{L}$/u.test(w) ? '(?!\\p{L})' : ''), 'giu'); re.lastIndex = pos;
      const m = re.exec(text); if (!m || m.index - pos > 40) continue;
      da++; pos = m.index + m[0].length; if (!idx.length) continue;
      const o = out[out.length - 1]; if (o && o[2].join() === idx.join() && /^\s*$/.test(text.slice(o[1], m.index))) o[1] = pos; else out.push([m.index, pos, idx]);
    }
    return alle && da >= alle * 0.9 ? out : null;
  }
  function create({ $, $$, esc, cache, getView, portraitOf, consOf, apChap, verseOf, openSamaritan, tgWords = () => {}, openGreek, sources, afterRefresh, mishnah, bavli, stripHe, rabbinicLemma = () => [], lemmaTotal = async () => null }) {
    const O = window.offline;
    const { loadIL, resetPrivateIL, IL_TG, IL_QK, ilName,
      loadTgIL, tgVer, tgSegs, tgDoc, tgPlain, loadQIL, qVer,
      ilLxxVer, ilLxxDoc, ilLxxSegs, loadSmrIL, loadPsIL, loadAlIL } = sources;
    const guest = () => mishnah?.active() ? mishnah : bavli?.active() ? bavli : null; // Mischna und Bavli: eigene Auswahl am selben Knopf
    let ilTr = 'Zunz'; try { ilTr = localStorage.getItem('interlinTr') || 'Zunz'; } catch { /* egal */ }
    let ilOn = false; try { ilOn = localStorage.getItem('interlin') === '1'; } catch { /* egal */ }
    $('#importInterlinear').onclick = async () => {
      const r = await O.interlinearImport();
      if (r.canceled) return;
      if (r.error) { alert(I18N.t('Interlinear-Import fehlgeschlagen: {}', r.error)); return; }
      if (!ilPick.includes('BuberRosenzweig')) { ilPick.push('BuberRosenzweig'); ilSave(); }
      await resetPrivateIL();
      alert(I18N.t('{} Verse lokal für Buber/Rosenzweig eingebunden.', r.verses));
    };
    // Jede deutsche Übersetzung steht als eigene Zeile unter dem Wort (bzw. unter der Wortgruppe); Segmente mit mehreren Wörtern („als die Richter richteten“) stehen einmal unter der zusammengehörigen Wortgruppe.
    // Mit mehreren Übersetzungen werden die Gruppen aller Übersetzungen zusammengefasst, jede Übersetzung hat ihre Zeile (Farbe + Kürzel).
    const ilHlClear = () => $$('#rOut .ilhl').forEach(x => x.classList.remove('ilhl')), lemClear = () => { lemSrc = null; lemHits = []; lemBar.hidden = true; $$('#rOut .illem').forEach(x => x.classList.remove('illem')); };
    // Leiste wie bei „Seltene Wörter“ im Überblick: wie oft das Wort im geöffneten Kapitel und im Tanach steht, mit ▲▼ von Stelle zu Stelle
    let lemHits = [], lemPos = 0; const lemBar = document.createElement('div'), lemWord = document.createElement('bdi'), lemText = document.createElement('span'), lemNav = document.createElement('span');
    lemBar.id = 'lemMarkStatus'; lemBar.hidden = true; lemWord.dir = 'rtl'; lemText.setAttribute('role', 'status'); lemNav.className = 'pmCnt';
    const lemBtn = (txt, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = I18N.t(title); b.setAttribute('aria-label', b.title); b.onclick = fn; return b; };
    const lemGo = k => { const n = lemHits.length; if (!n) return; lemPos = (k + n) % n; const x = lemHits[lemPos]; x.scrollIntoView({ block: 'center' }); x.classList.add('lemflash'); setTimeout(() => x.classList.remove('lemflash'), 900); lemNav.textContent = (lemPos + 1) + '/' + n; };
    lemBar.append(lemWord, lemText, lemBtn('▲', 'Vorherige Stelle', () => lemGo(lemPos - 1)), lemNav, lemBtn('▼', 'Nächste Stelle', () => lemGo(lemPos + 1)), lemBtn('✕', 'Wortmarkierungen entfernen', () => { lemClear(); ilHlClear(); }));
    document.body.append(lemBar); new MutationObserver(() => { if (lemSrc && !lemSrc.isConnected) lemClear(); }).observe($('#rOut'), { childList: true, subtree: true });
    function lemStatus(src, from) {
      const w = from[0], kind = ['mhw', 'wt', 'wq', 'wa'].find(c => w.classList.contains(c)) || 'w', rel = w.closest('.cell')?.dataset.rel; // nur in derselben Fassung zählen, nicht Leningrad und Aleppo doppelt
      lemHits = $$('#rOut .ilhl, #rOut .illem').filter(x => x.matches(LEM) && (['mhw', 'wt', 'wq', 'wa'].find(c => x.classList.contains(c)) || 'w') === kind && x.closest('.cell')?.dataset.rel === rel && keysOf(x).length);
      const n = lemHits.length; if (!n) return; lemPos = Math.max(0, lemHits.indexOf(w)); lemNav.textContent = (lemPos + 1) + '/' + n;
      const keys = [...new Set(from.flatMap(x => keysOf(x).slice(0, 1)))], ids = kind === 'w' || kind === 'wa' ? keys.map(k => k.slice(2)) : [];
      const fin = s => s.replace(/[כמנפצ]$/, c => 'ךםןףץ'['כמנפצ'.indexOf(c)]);
      lemWord.textContent = kind === 'mhw' ? keys.map(k => fin(k.split(':')[1])).join(' · ') : kind === 'wq' ? keys.map(k => k.slice(3)).join(' · ') : ids.map(i => window.OSHB_LEMMAS?.[i]?.[0]).filter(Boolean).join(' · ') || w.textContent;
      const here = kind === 'mhw' ? I18N.t('{}× auf dieser Seite', n) : I18N.t('{}× in diesem Kapitel', n); lemText.textContent = here;
      lemBar.style.left = Math.max(8, $('#rOut').getBoundingClientRect().left + 8) + 'px'; lemBar.hidden = false;
      const other = document.getElementById('passageMarkStatus'); lemBar.classList.toggle('up', !!other && !other.hidden);
      if (ids.length === 1) lemmaTotal(ids[0], getView()?.group?.title).then(t => { if (t?.total && lemSrc === src) lemText.textContent = [here, t.book && I18N.t('{}× im Buch', t.book.toLocaleString(I18N.loc)), I18N.t('{}× im Tanach', t.total.toLocaleString(I18N.loc))].filter(Boolean).join(' · '); }).catch(() => {});
    }
    let lemSrc = null; // angeklicktes Wort, dessen Lemma im Kapitel markiert ist
    function ilClear() {
      ilHlClear();
      $$('#rOut .taam-break').forEach(e=>e.remove());
      $$('#rOut .ilg').forEach(g => { const inner = g.firstChild; while (inner.firstChild) g.parentNode.insertBefore(inner.firstChild, g); g.remove(); });
    }
    // trs: [[Name, Segmente, Sigel?]] – ein Vers; Segmente [[Wortnummern], Text, Art?] (Art nur bei Qumran: 0 gleich, 1 Schreibweise, 2 Lesart, 3 rekonstruiert, 4 Plus)
    function ilVerse(cell, trs, order) {
      const ws = [...cell.querySelectorAll('.w')], n = ws.length; if (!n) return;
      const par = Array.from({ length: n + 2 }, (_, i) => i), find = x => par[x] === x ? x : (par[x] = find(par[x]));
      const union = (x, y) => { x = find(x); y = find(y); if (x < y) par[y] = x; else if (y < x) par[x] = y; };
      const info = trs.map(([name, segs, sig]) => {
        const lead = new Map(), memberOf = new Map(); // Anführer-Wort -> [[Nr, Text, Wörter]]; Mitglieds-Wort -> Anführer
        segs.forEach(([idx, t, kind, meta], k) => { if (!idx.length) return; const L = Math.min(...idx); (lead.get(L) || lead.set(L, []).get(L)).push([k, t, idx, kind, meta]); idx.forEach(i => { if (i !== L) memberOf.set(i, L); }); });
        lead.forEach((_, L) => memberOf.delete(L));
        const run = new Map(); // Anführer -> letztes Wort der zusammenhängenden Gruppe
        lead.forEach((_, L) => { let e = L; while (memberOf.get(e + 1) === L && e < n) e++; run.set(L, e); for (let i = L + 1; i <= e; i++) union(L, i); });
        const marks = new Map(); // Wort, das zu einer nicht zusammenhängenden Gruppe gehört -> Wörter der Gruppe
        memberOf.forEach((L, i) => { if (!(i > L && i <= run.get(L))) marks.set(i, [...new Set(lead.get(L).flatMap(x => x[2]))]); });
        // Qumran: Wörter der Rolle ohne Gegenstück (Plus) hängen am vorigen zugeordneten Wort (am Anfang: am ersten)
        segs.forEach(([idx, t, kind, meta], k) => { if (idx.length || !(sig || meta?.kind === 'addition')) return; let j = k - 1; while (j >= 0 && !segs[j][0].length) j--; let L = meta?.boundary!=null ? Math.max(1,meta.boundary) : j >= 0 ? Math.min(...segs[j][0]) : null; if (L == null) { const nx = segs.find(x => x[0].length); L = nx ? Math.min(...nx[0]) : null; } if (L != null) (lead.get(L) || lead.set(L, []).get(L)).push([k, t, [], kind, meta]); });
        return { name, lead, marks, sig, shown: false };
      });
      const units = new Map(); // Anfang -> Ende
      for (let i = 1; i <= n; i++) { const r = find(i); units.set(r, Math.max(units.get(r) || 0, i)); }
      const multi = trs.length > 1, mk = (cls, txt, ix) => { const e = document.createElement('span'); e.className = cls; if (txt != null) e.textContent = txt; if (ix) e.dataset.ix = ix.join(','); return e; };
      // Zusätze der Targumim: eigene Spalte, über der statt eines hebräischen Wortes ein Strich steht (CSS); immer ausgeschrieben
      const extraColumns = (parts, name) => {
        const runs = []; parts.sort((x, y) => x[0] - y[0]).forEach(x => { const r = runs[runs.length - 1]; if (r && r[r.length - 1][0] === x[0] - 1) r.push(x); else runs.push([x]); });
        return runs.map(run => {
          const g = mk('ilg il-extra'); g.appendChild(mk('ilw')); g.dataset.multi = multi ? '1' : ''; g.title = I18N.t('Zusatz des Targums: ohne Entsprechung im Hebräischen');
          trs.forEach(([nm]) => { const line = mk('ilt'); line.dataset.tr = nm; line.dataset.i = order.indexOf(nm) + 1; if (nm === name) { line.lang = 'arc'; line.dir = 'rtl'; const s = mk('ils il-plus'); run.forEach((x, i) => { const w = mk('', x[1]); w.dataset.tw = x[0]; if (i) s.append(' '); s.append(w); }); line.append(s); } g.appendChild(line); });
          return { first: run[0][0], g };
        });
      };
      [...units].forEach(([st, en]) => {
        const before = [], after = [];
        const lines = info.map(inf => {
          const { name, lead, marks, sig } = inf;
          const line = mk('ilt'); line.dataset.tr = name; line.dataset.i = order.indexOf(name) + 1; line.title = (IL_LABEL[name] || name) + (sig ? ' · ' + sig : ''); if (name === 'JPS1985') { line.lang = 'en'; line.dir = 'ltr'; } else if(name==='Peshitta'){line.lang='syr';line.dir='rtl';line.classList.add('il-ps');} else if(name==='Aleppo'){line.lang='he';line.dir='rtl';line.classList.add('il-ma');if(sig){if(!inf.shown){inf.shown=true;line.classList.add('il-ma-lost');}line.title=I18N.t(IL_LABEL.Aleppo)+' · '+I18N.t('Aleppo-Kodex hier verloren; MAM folgt anderen tiberischen Handschriften');}} else if(name==='Samaritan'){line.lang='he';line.dir='rtl';line.classList.add('il-smr');} else if (name === 'LXX') line.lang = 'grc'; else if (IL_TG[name]) { line.lang = 'arc'; line.dir = 'rtl'; } else if (sig) { line.lang = 'he'; line.dir = 'rtl'; line.classList.add('ilq'); }
          const parts = []; for (let L = st; L <= en; L++) (lead.get(L) || []).forEach(x => parts.push(x));
          if (IL_TG[name]) { const extra = parts.filter(x => x[4]?.kind === 'addition'); if (extra.length) { const own = parts.filter(x => x[4]?.kind !== 'addition'), min = Math.min(...own.map(x => x[0])); parts.length = 0; parts.push(...own); extraColumns(extra, name).forEach(c => (c.first < min ? before : after).push(c.g)); } }
          if (sig && name !== 'Samaritan' && name !== 'Aleppo' && parts.length && !inf.shown) { inf.shown = true; line.append(mk('ilsig', sig)); } // Sigel der Rolle beim ersten erhaltenen Wort des Verses
          const sorted = parts.sort((x, y) => x[0] - y[0]), runEnd = new Map(); // lange Zusätze (ab 4 Wörtern) eingeklappt
          for (let j = 0; j < sorted.length; ) { if (sorted[j][4]?.kind !== 'addition') { j++; continue; } let e = j; while (e + 1 < sorted.length && sorted[e + 1][4]?.kind === 'addition' && sorted[e + 1][0] === sorted[e][0] + 1) e++; if (e - j >= 3) runEnd.set(j, e); j = e + 1; }
          let tgt = line, openEnd = -1;
          sorted.forEach(([k, t, idx, kind, meta], j) => { if (runEnd.has(j)) { const d = document.createElement('details'), su = document.createElement('summary'); d.className = 'il-plusrun'; su.textContent = '+' + (runEnd.get(j) - j + 1); su.title = I18N.t(name === 'JPS1985' ? 'Ohne eigene Wortzuordnung' : 'Zusatz gegenüber dem MT'); d.append(su); if (j) line.append(' '); line.append(d); tgt = d; openEnd = runEnd.get(j); } if (j && !runEnd.has(j)) tgt.append(k === parts[j - 1][0] + 1 ? ' ' : ' … '); const e = mk('ils', ['Samaritan','Peshitta'].includes(name)?null:t, idx.length ? idx : null); if (IL_TG[name]) e.dataset.tw = k; if (name === 'JPS1985' && idx.length) e.classList.add('ilx'); if(name==='Samaritan'){e.innerHTML=window.SamaritanInterlinear.wordHtml(t,meta,esc);if(idx.length)e.classList.add('ilx');} if(name==='Peshitta'&&meta?.kind!=='missing'){e.innerHTML=window.PeshittaAlignment.wordHtml(t,meta,esc);if(idx.length)e.classList.add('ilx');e.dataset.mtRef=meta.mtRef;e.title=I18N.t(meta.reviewed?(meta.reviewedBy==='Claude'?'Am Text geprüft (Claude)':'Am Text geprüft (Codex)'):'Automatischer Zuordnungsvorschlag, nicht manuell geprüft')+' · '+I18N.t(meta.origin==='patracosy'?'Zuordnung aus PaTraCoSy':'Zuordnung mit Onkelos als Hilfe erschlossen (nicht Onkelos-Text)');} if(name==='LXX'&&meta?.lxx){e.classList.add('il-lxx-word');e.tabIndex=0;e.setAttribute('role','button');e.addEventListener('click',ev=>{ev.stopPropagation();openGreek(e,meta.lxx);});e.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();e.click();}});} if(name==='Aleppo'&&meta?.d){e.classList.add('il-ma-'+meta.d);e.title=I18N.t(AL_KIND[meta.d]);} if(name==='Aleppo'&&idx.length===1&&!['k','w'].includes(meta?.d)&&!meta?.kind){const mw=ws[idx[0]-1];if(mw?.dataset.m){e.classList.add('wa');e.dataset.m=mw.dataset.m;if(mw.dataset.l)e.dataset.l=mw.dataset.l;}} if (kind != null) { e.classList.add('ilq' + kind); e.title = I18N.t(IL_QK[kind]) + (kind !== 3 && /[\[\]]/.test(t) ? ' · enthält von den Herausgebern ergänzte Buchstaben' : ''); } if (meta?.kind === 'addition' && name !== 'Samaritan') { e.classList.add('il-plus'); e.title = I18N.t(name === 'JPS1985' ? 'Ohne eigene Wortzuordnung' : 'Zusatz gegenüber dem MT') + (e.title ? ' · ' + e.title : ''); } else if (meta?.kind === 'missing' && name !== 'Samaritan') { e.className = 'ils il-minus'; e.textContent = '—'; e.title = I18N.t('Im MT vorhanden, in dieser Fassung ohne Wiedergabe'); } tgt.append(e);  if (j === openEnd) { tgt = line; openEnd = -1; } });
          if (!parts.length) for (let i = st; i <= en; i++) if (marks.has(i)) { line.append(mk('ils ilm', '…', marks.get(i))); break; }
          return line;
        });
        if (!lines.some(l => l.firstChild) && st === en) return; // nichts darunter zu zeigen
        const g = mk('ilg'), inner = mk('ilw'); g.appendChild(inner); g.dataset.multi = multi ? '1' : '';
        ws[st - 1].parentNode.insertBefore(g, ws[st - 1]);
        for (let nd = ws[st - 1], last = ws[en - 1]; nd; ) { const nx = nd.nextSibling; inner.appendChild(nd); if (nd === last) break; nd = nx; }
        lines.forEach(l => g.appendChild(l));
        before.forEach(x => g.before(x));
        if (after.length) { const nx = g.nextSibling, at = nx && nx.nodeType === 3 && /^\s*[־׀׃]/.test(nx.data) ? nx : g; at.after(...after); } // Maqaf, Paseq und Sof Pasuq bleiben am Wort
      });
    }
    // ---------- Wörter über alle geöffneten Versionen verbinden ----------
    // In den deutschen Spalten (Zunz, Breuer …) sind die Wortgruppen nach der Zuordnung in interlin.js anklickbar (.ilx, data-ix = Nummern der Westminster-Wörter).
    // Ein Klick auf eine solche Gruppe, auf ein Westminster-Wort oder auf ein Septuaginta-Wort lässt in allen geöffneten Versionen die zugehörigen Wörter leuchten.
    function ilTagCell(cell, segs, jps = false) {
      const txt = cell.querySelector('.txt'); if (!txt || txt.dataset.ilx) return;
      const nodes = [], tw = document.createTreeWalker(txt, NodeFilter.SHOW_TEXT);
      for (let nd; (nd = tw.nextNode()); ) if (!nd.parentElement.closest('.note, sup')) nodes.push(nd);
      const br = nd => { let x = nd; while (x !== txt && !x.previousSibling) x = x.parentNode; return x !== txt && x.previousSibling?.nodeName === 'BR'; }; // JPS: „paths<br>as“ sind zwei Wörter
      let full = '', starts = nodes.map(nd => { if (jps && br(nd)) full += '\n'; const p = full.length; full += nd.data; return p; });
      const space = s => String(s).replace(/\s+/g, ' ').trim();
      const lose = jps ? jpsHits(full, segs) : null; if (jps ? !lose : space(full) !== space(segs.map(([, text]) => text).join(' '))) return;
      txt.dataset.ilx = '1';
      const hits = lose || []; let pos = 0;
      if (!lose) for (const [idx, t] of segs) {
        const w = t.trim(); if (!w) continue;
        const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'g'); re.lastIndex = pos;
        const m = re.exec(full); if (!m || m.index - pos > 80) continue;
        pos = m.index + m[0].length; if (idx.length) hits.push([m.index, pos, idx]);
      }
      for (let h = hits.length - 1; h >= 0; h--) { // von hinten, damit die Textknoten davor unverändert bleiben
        const [s0, e0, idx] = hits[h];
        for (let k = nodes.length - 1; k >= 0; k--) {
          const nd = nodes[k], ns = starts[k], ne = ns + nd.data.length, s = Math.max(s0, ns) - ns, e = Math.min(e0, ne) - ns;
          if (e <= s) continue;
          let mid = s > 0 ? nd.splitText(s) : nd; if (e - s < mid.data.length) mid.splitText(e - s);
          const sp = document.createElement('span'); sp.className = 'ilx'; sp.dataset.ix = idx.join(','); mid.replaceWith(sp); sp.appendChild(mid);
        }
      }
    }
    function ilLink(src) {
      let row = src.closest('.row'); if (!row) return;
      if(src.dataset.mtRef){const section=getView()?.sections?.[getView().idx],chap=section&&apChap(section),[c,v]=src.dataset.mtRef.split(':');if(String(chap)!==c)return;row=[...$$('#rOut .row[data-l]')].find(r=>String(verseOf(r.dataset.l))===v&&r.querySelector('.cell[data-mt]'));if(!row)return;}
      const hc = [...row.querySelectorAll('.cell[data-k="he"]')].find(c => c.querySelector('.w')); if (!hc) return;
      const ws = [...hc.querySelectorAll('.w')], cons = ws.map(w => consOf(w.textContent)), nth = (arr, i) => arr.slice(0, i).filter(x => x === arr[i]).length;
      let ix = [];
      if (src.classList.contains('ilx')) ix = src.dataset.ix.split(',').map(Number);
      else if (src.classList.contains('w') && hc.contains(src)) ix = [ws.indexOf(src) + 1];
      else if (src.classList.contains('wg')) {
        const c = consOf(src.dataset.h), same = [...src.closest('.cell').querySelectorAll('.wg')].filter(x => consOf(x.dataset.h) === c), k = same.indexOf(src);
        const at = cons.map((x, i) => x === c ? i : -1).filter(i => i >= 0)[k]; if (at != null) ix = [at + 1];
      }
      ix = ix.filter(i => i >= 1 && i <= ws.length); if (!ix.length) return;
      const was = src.classList.contains('ilhl'); ilHlClear(); if (was) return;
      const set = new Set(ix),section=getView()?.sections?.[getView().idx],mtRef=section?apChap(section)+':'+verseOf(row.dataset.l):null;
      ix.forEach(i => ws[i - 1].classList.add('ilhl'));
      row.querySelectorAll('.ilx').forEach(x => { if ((!x.dataset.mtRef||x.dataset.mtRef===mtRef)&&x.dataset.ix.split(',').some(i => set.has(+i))) x.classList.add('ilhl'); });
      row.querySelectorAll('.cell').forEach(c => {
        if (c === hc) return;
        const wg = [...c.querySelectorAll('.wg')]; if (!wg.length) return;
        ix.forEach(i => { const hit = wg.filter(x => consOf(x.dataset.h) === cons[i - 1])[nth(cons, i - 1)]; if (hit) hit.classList.add('ilhl'); });
      });
      if(mtRef)$$('#rOut .syw.ilx[data-mt-ref]').forEach(x=>{if(x.dataset.mtRef===mtRef&&x.dataset.ix.split(',').some(i=>set.has(+i)))x.classList.add('ilhl');});
      src.classList.add('ilhl');
    }
    // Alle weiteren Stellen desselben Lemmas im geöffneten Kapitel, schwächer markiert, dazu ihre Entsprechung in den Übersetzungsspalten
    const LEM = '.w[data-l], .wa[data-l], .wt[data-l], .wq[data-l], .mhw', keysOf = x => x.classList.contains('mhw') ? rabbinicLemma(x) : [lemmaKey(['wt', 'wq'].find(c => x.classList.contains(c)) || 'w', x.dataset.l, x.dataset.m)].filter(Boolean); // .mhw: Mischna, Tosefta, Talmud, Midrasch
    function lemMark(src) {
      const from = src.matches(LEM) ? [src] : [...$$('#rOut .w.ilhl[data-l]')], keys = new Set(from.flatMap(keysOf)); if (!keys.size) return;
      $$('#rOut .row').forEach(row => {
        const hc = [...row.querySelectorAll('.cell[data-k="he"]')].find(c => c.querySelector('.w')), ws = hc ? [...hc.querySelectorAll('.w')] : [], ix = new Set();
        row.querySelectorAll(LEM).forEach(x => { if (x === src || !keysOf(x).some(k => keys.has(k))) return; if (!x.classList.contains('ilhl')) x.classList.add('illem'); const i = ws.indexOf(x); if (i >= 0) ix.add(i + 1); });
        if (ix.size) row.querySelectorAll('.ilx:not([data-mt-ref])').forEach(x => { if (!x.classList.contains('ilhl') && x.dataset.ix.split(',').some(i => ix.has(+i))) x.classList.add('illem'); });
      });
      lemStatus(src, from);
    }
    let popWas = false; window.addEventListener('pointerdown', () => { popWas = !!$('#wpop, #mishnahMorphPopup'); }, true); // vor dem Schließen durch library-word-popup.js und library-mishnah-morph.js
    $('#rOut').addEventListener('click', e => {
      const src = e.target.closest('.ilx, .w, .wg');
      const open = popWas; popWas = false;
      if (!src && open && !e.target.closest('.wa, .wt, .wq, .mhw, a, button')) return; // dieser Klick hat nur das Wortfenster geschlossen: Markierungen bleiben, erst der nächste löscht sie
      const word = src || e.target.closest('.wa, .wt, .wq, .mhw');
      if (word && !open && word === lemSrc && !word.classList.contains('ilx')) return; // Fenster war schon zu: dasselbe Wort öffnet es wieder, markiert bleibt es
      const was = lemSrc; lemClear();
      const linked = src && (src.classList.contains('ilx') || src.closest('.row') && src.closest('.row').querySelector('.ilx'));
      if (linked) ilLink(src); else if ($('#rOut .ilhl')) ilHlClear();
      if (word && (linked ? word.classList.contains('ilhl') : word !== was)) { lemSrc = word; if (word.matches(LEM)) word.classList.add('ilhl'); if (word.classList.contains('mhw')) setTimeout(() => { if (lemSrc === word && word.isConnected) lemMark(word); }, 20); else lemMark(word); } // auch das angeklickte Wort bleibt nach dem Schließen markiert
    });
    // Feste Reihenfolge = feste Farbe je Werk (--il1 … --il16); „LXX“ = Septuaginta (CATSS), Wort für Wort unter dem Westminster-Text
    const IL_ORDER = ['Zunz', 'Breuer', 'Philippson', 'Herxheimer', 'LXX', 'Onkelos', 'Pseudo-Jonathan', 'Neofiti', 'Goldschmidt', 'Hirsch', 'JuliusHirsch', 'Qumran', 'BuberRosenzweig', 'Umschrift', 'Wolf', 'Mendelssohn', 'Samaritan', 'Peshitta', 'Aleppo', 'JPS1985', 'Jonathan'];
    const IL_LABEL = { JPS1985: 'JPS (1985)', Aleppo:'Aleppo-Text (MAM)', Peshitta:'Peschitta', Samaritan:'Samaritanus · Tal–Florentin', Mendelssohn: 'Mendelssohn (1815)', Wolf: 'Wolf', BuberRosenzweig: 'Buber/Rosenzweig', Zunz: 'Zunz (1838)', Breuer: 'Breuer', Philippson: 'Philippson', Herxheimer: 'Herxheimer', Goldschmidt: 'Goldschmidt (1921)', Hirsch: 'S. R. Hirsch', JuliusHirsch: 'Julius Hirsch', LXX: 'Septuaginta', Onkelos: 'Onkelos', 'Pseudo-Jonathan': 'Pseudo-Jonathan', Neofiti: 'Neofiti 1', Jonathan: 'Targum Jonathan', Qumran: 'Qumran-Rollen', Umschrift: 'Umschrift (Aussprache)' };
    const IL_SUB = { JPS1985: 'Jewish Publication Society · englische Wortzuordnung zum Tanach', Aleppo:'Miqra according to the Masorah (Aleppo-Kodex, wo erhalten), dem Westminster-MT Wort für Wort zugeordnet; hervorgehoben: Abweichungen', Peshitta:'PaTraCoSy und eigene Vorschläge mit Onkelos als Hilfe; teils am Text geprüft (siehe Tooltip). Hebräische Umschrift: nur Konsonanten.', Samaritan:'Tal–Florentin (2024), dem Westminster-MT wortweise maschinell zugeordnet; rote Markierungen der Ausgabe bleiben erhalten', Mendelssohn: 'Moses Mendelssohn, Die fünf Bücher Mose, Dessau 1815 · deutsche Übersetzung', Wolf: 'Benedikt Pinchas Wolf, Das Buch Samuel', BuberRosenzweig: 'Martin Buber und Franz Rosenzweig · lokale Wortzuordnung', Zunz: 'Leopold Zunz, Die vier und zwanzig Bücher der Heiligen Schrift, Berlin 1838', Breuer: 'Raphael Breuer, Arba Megillot, Josua, Richter, Esra und Nehemia', Philippson: 'Ludwig Philippson, Die Israelitische Bibel', Herxheimer: 'Salomon Herxheimer, Die vier und zwanzig Bücher der Bibel', Goldschmidt: 'Lazarus Goldschmidt, Pentateuch, Berlin 1921', Hirsch: 'Samson Raphael Hirsch, Pentateuch (1867–1878) und Psalmen (1882)', JuliusHirsch: 'Julius Hirsch, Jesaia und die zwölf kleinen Propheten', LXX: 'Griechisch, Wortgruppen nach der Zuordnung von CATSS', Onkelos: 'Targum Onkelos (Sperber), Wort für Wort maschinell zugeordnet', 'Pseudo-Jonathan': 'Targum Pseudo-Jonathan; Zusätze bleiben ohne Zuordnung', Neofiti: 'Targum Neofiti 1; Zusätze bleiben ohne Zuordnung', Jonathan: 'Targum Jonathan zu den Propheten (Mikraot Gedolot), Wort für Wort durchgesehen; Zusätze bleiben ohne Zuordnung', Qumran: 'Biblische Rollen vom Toten Meer (ETCBC), je Rolle eine Zeile; farbig: abweichende Lesart', Umschrift: 'Phonetische Umschrift jedes Wortes (ETCBC phono, Dirk Roorda); ˈ Hauptton' };
    const IL_PIC = { JPS1985: 'The Holy Scriptures, published by JPS', Aleppo:'Aleppo', BuberRosenzweig:'Martin Buber gemeinsam mit Franz Rosenzweig', Peshitta:'Peshitta', Samaritan:'Samaritanischer Pentateuch', Mendelssohn: 'Mendelssohn', Wolf: 'Wolf, Das Buch Samuel', Zunz: 'Zunz', Breuer: 'Raphael Breuer', Philippson: 'Philippson', Herxheimer: 'Herxheimer', Goldschmidt: 'Goldschmidt', Hirsch: 'Samson Raphael Hirsch', JuliusHirsch: 'Julius Hirsch', LXX: 'Septuaginta', Onkelos: 'Targum Onkelos', 'Pseudo-Jonathan': 'Targum Pseudo-Jonathan', Neofiti: 'Targum Neofiti', Jonathan: 'Targum Jonathan', Qumran: 'Qumran' };
    const ilBreuerJoseph = () => getView() && getView().group && ['Ezekiel', 'Jeremiah'].includes(getView().group.title);
    const ilPic = n => n === 'Breuer' && ilBreuerJoseph() ? 'Joseph Breuer' : IL_PIC[n];
    const ilSub = n => n === 'Breuer' && ilBreuerJoseph() ? (getView().group.title === 'Jeremiah' ? 'Joseph Breuer, Das Buch Jirmejah' : 'Joseph Breuer, Das Buch Jecheskel (1921)') : IL_SUB[n];
    // Auswahl (Häkchen) wird gemerkt; ältere Einstellung (ein Werk oder „Alle“) wird übernommen
    let ilPick = null; try { ilPick = JSON.parse(localStorage.getItem('interlinPick') || 'null'); } catch { /* egal */ }
    if (!Array.isArray(ilPick)) ilPick = ilOn ? (ilTr === '*' ? IL_ORDER.slice(0, 4) : [ilTr]) : [];
    const ilSave = () => { try { localStorage.setItem('interlinPick', JSON.stringify(ilPick)); } catch { /* egal */ } };
    let ilAvail = []; // für das aktuelle Kapitel vorhandene Werke
    // Legende: Farbpunkt + Name je gewähltem Werk; Überfahren hebt die Zeile hervor, Klick nimmt das Werk aus der Auswahl
    function ilLegend(use) {
      $$('#rOut .illeg').forEach(x => x.remove());
      if (use.length < 2) return;
      const leg = document.createElement('div'); leg.className = 'illeg';
      use.forEach(n => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'illc'; b.dataset.i = IL_ORDER.indexOf(n) + 1; b.dataset.tr = n;
        const pic = portraitOf(ilPic(n));
        b.title = (pic && pic.name ? pic.name + ' – ' : '') + I18N.t('Klick: dieses Werk ausblenden'); b.innerHTML = `${pic ? `<img class="vpic" src="portraits/${encodeURIComponent(pic.img)}" alt="" data-title="${esc(pic.name || '')}">` : '<i></i>'}${esc(I18N.t(IL_LABEL[n] || n))}`;
        b.onclick = () => { ilPick = ilPick.filter(x => x !== n); ilSave(); ilRefresh(); ilPopRender(); };
        b.onmouseenter = () => $$('#rOut .ilt').forEach(l => l.classList.toggle('ildim', l.dataset.tr !== n));
        b.onmouseleave = () => $$('#rOut .ildim').forEach(l => l.classList.remove('ildim'));
        leg.appendChild(b);
      });
      const head = $('#rOut .row.head'); // die Legende klebt unter den Spaltenköpfen (Versionsnamen), nicht darüber
      if (head) { head.after(leg); leg.style.setProperty('--headh', head.offsetHeight + 'px'); } else $('#rOut').prepend(leg);
    }
    // Auswahl der Wort-für-Wort-Zeilen: #ilPop liegt in der Versionenliste (library.js, renderVersions). Werke, die dort eine eigene Zeile haben, werden über deren Knopf „↔ Wort für Wort“ geschaltet;
    // hier sichtbar bleiben nur die übrigen (z. B. die Umschrift). Der frühere Knopf #ilBtn ist unsichtbar: sein „hidden“ sagt weiter, ob es Zeilen gibt, sein Klick öffnet die Liste.
    function ilPopRender() {
      const pop = $('#ilPop'); if (!pop) return;
      pop.hidden = $('#ilBtn').hidden; if (pop.hidden) { pop.innerHTML = ''; return; }
      const own=guest();if(own){pop.innerHTML=own.menu();return;}
      const row = n => { const pic = portraitOf(ilPic(n)), on = ilPick.includes(n);
        return `<label class="ilpR" data-i="${IL_ORDER.indexOf(n) + 1}"><input type="checkbox" value="${n}"${on ? ' checked' : ''}>${pic ? `<img class="vpic" src="portraits/${encodeURIComponent(pic.img)}" alt="" data-title="${esc(pic.name || '')}">` : (n === 'JPS1985' ? '<span class="ilpPh" lang="en">EN</span>' : n === 'LXX' ? `<span class="ilpPh" lang="grc">Α</span>` : `<span class="ilpPh" lang="he">א</span>`)}<span class="ilpT"><b>${esc(I18N.t(IL_LABEL[n]))}</b><small>${esc(I18N.t(ilSub(n)))}</small></span><i class="ilpDot"></i></label>`; };
      pop.innerHTML = `<div class="ilpH"><b>${esc(I18N.t('Interlinear'))}</b><span><button type="button" data-a="all">${esc(I18N.t('Alle'))}</button><button type="button" data-a="none">${esc(I18N.t('Keine'))}</button></span></div>${ilAvail.map(row).join('')}<p class="muted ilpN">${esc(I18N.t('Die gewählten Werke stehen Wort für Wort unter dem hebräischen Text (Westminster).'))}</p>`;
    }
    $('#ilPop').addEventListener('change', e => {
      const c = e.target.closest('input[type=checkbox]'); if (!c) return;
      const own=guest();if(own){own.choose(c.value,c.checked);return;}
      ilPick = c.checked ? [...new Set([...ilPick, c.value])] : ilPick.filter(x => x !== c.value); ilSave(); ilRefresh();
    });
    $('#ilPop').addEventListener('click', e => {
      const a = e.target.closest('button[data-a]'); if (!a) return;
      const own=guest();if(own){own.choose(a.dataset.a,true);return;}
      ilPick = a.dataset.a === 'all' ? [...new Set([...ilPick, ...ilAvail])] : ilPick.filter(x => !ilAvail.includes(x)); ilSave(); ilPopRender(); ilRefresh();
    });
    let ilTok = 0;
    async function ilSourceChecks(names, title, snapshot = getView()) {
      const checked = new Set(), warnings = [];
      const loaded = snapshot && snapshot.loaded || [], group = snapshot && snapshot.group;
      const hebrew = loaded.filter(d => d.entry.kind === 'he' && /^Westminster/.test(d.entry.versionTitle || ''));
      if (!hebrew.length) return { checked, warnings };
      const jpsHash = window.JPS_HEBREW_HASHES?.[title];
      if (jpsHash) {
        if (hebrew.every(doc => doc.textHash === jpsHash)) checked.add('JPS1985');
        else warnings.push(IL_LABEL.JPS1985 + ': ' + I18N.t('Hebräische Fassung weicht vom Quellstand der Wortzuordnung ab'));
      }
      for (const name of names) {
        if (name === 'BuberRosenzweig') { checked.add(name); continue; } // bereits durch matchLibrary geprüft
        const expected = window.INTERLIN_SOURCES && window.INTERLIN_SOURCES[name] && window.INTERLIN_SOURCES[name][title];
        let translations = loaded.filter(d => ilName(d.entry.versionTitle) === name);
        if (!translations.length && expected) {
          const entry = group && group.versions.find(v => v.versionTitle === expected.translation.versionTitle);
          if (entry) {
            try { const doc = cache.get(entry.rel) || await O.read(entry.rel); translations = [doc]; }
            catch { warnings.push((IL_LABEL[name] || name) + ': ' + I18N.t('Textfassung konnte nicht geprüft werden')); continue; }
          }
        }
        const result = hebrew.map(doc => window.AlignmentSources.check(expected, doc, translations));
        if (result.every(r => r.ok)) checked.add(name);
        else warnings.push((IL_LABEL[name] || name) + ': ' + I18N.t(result.find(r => !r.ok).reason));
      }
      return { checked, warnings };
    }
    async function selectedJps(picks, checks, title) {
      if (!picks.includes('JPS1985') || !checks.checked.has('JPS1985')) return null;
      try {
        const file = 'jps-il/' + title.replace(/ /g, '_') + '.js';
        await window.loadScript(file, () => window.JPS_INTERLINEAR?.[title]);
        return window.JPS_INTERLINEAR[title];
      } catch {
        checks.warnings.push(I18N.t('JPS (1985): Wortzuordnung konnte nicht geladen werden'));
        return null;
      }
    }
    async function smrPrepare(snapshot) {
      const book=snapshot?.group?.title;
      if(!['Genesis','Exodus','Leviticus','Numbers','Deuteronomy'].includes(book))return {data:null,warning:null};
      const he=snapshot.loaded.filter(d=>d.entry.kind==='he'&&/^Westminster/.test(d.entry.versionTitle||''));
      if(!he.length)return {data:null,warning:null};
      const data=await loadSmrIL(),expected=data.source.books[book],translations=snapshot.loaded.filter(d=>d.entry.versionTitle===expected.translation.versionTitle);
      if(!translations.length){const e=snapshot.group.versions.find(e=>e.versionTitle===expected.translation.versionTitle);if(e){try{translations.push(cache.get(e.rel)||await O.read(e.rel));}catch{return {data:null,warning:'Samaritanus: Textfassung konnte nicht geprüft werden'};}}}
      const results=he.map(d=>window.AlignmentSources.check(expected,d,translations));
      return results.every(r=>r.ok)?{data,warning:null}:{data:null,warning:'Samaritanus: '+results.find(r=>!r.ok).reason};
    }
    const AL_KIND={k:'Aleppo-Text: andere Konsonanten',p:'Aleppo-Text: plene/defektiv',v:'Aleppo-Text: andere Vokale',a:'Aleppo-Text: andere Akzente',w:'Aleppo-Text: anderer Wortbestand'};
    async function alPrepare(snapshot){
      const g=snapshot?.group;if(!g||!(g.versions||[]).some(e=>/^Aleppo/.test(e.versionTitle||'')))return {data:null};
      if(!snapshot.loaded.some(d=>d.entry.kind==='he'&&/^Westminster/.test(d.entry.versionTitle||'')))return {data:null};
      try{return {data:await loadAlIL(g.title),title:g.title};}catch{return {data:null,warning:I18N.t('Aleppo-Text: Wortzuordnung konnte nicht geladen werden')};}
    }
    // kompakte Form aus tools/aleppo/interlinear.py -> Segmente wie bei den anderen Zeugen
    function alRows(al,chap,v){
      const list=al.data?.verses?.[chap+':'+v];if(!list)return [];
      let prev=0;const segs=list.map(x=>{
        if(typeof x==='string'){prev++;return [[prev],stripHe?stripHe(x):x,null,null];}
        const [ix,t,f]=x,idx=Array.isArray(ix)?ix:ix?[ix]:[];if(idx.length)prev=Math.max(...idx);
        const meta=f==='+'?{kind:'addition'}:f==='-'?{kind:'missing'}:f?{d:f}:null;
        return [idx,stripHe?stripHe(t):t,null,meta];
      });
      const lost=window.LibraryAleppoTC?.lost?.(al.title,+chap,v);
      return segs.length?[['Aleppo',segs,lost?'*':undefined]]:[];
    }
    async function psPrepare(snapshot){
      if(!window.PeshittaAlignment.has(snapshot?.group?.title))return {data:null};
      const he=snapshot.loaded.filter(d=>d.entry.kind==='he'&&/^Westminster/.test(d.entry.versionTitle||''));
      const entry=snapshot.group.versions.find(e=>e.language==='Syriac'&&e.versionTitle==='ETCBC Peshitta (Syriac, TF 0.2)');
      if(!he.length||!entry)return {data:null};
      try{
        const data=window.PeshittaAlignment.book(await loadPsIL(snapshot.group.title),snapshot.group.title),doc=snapshot.loaded.find(d=>d.entry.rel===entry.rel)||cache.get(entry.rel)||await O.read(entry.rel);
        cache.set(entry.rel,doc);
        if(data&&he.every(d=>window.PeshittaAlignment.prepare(data,d,doc)))return {data,doc};
        return {data:null,warning:I18N.t('Peschitta: Textfassung weicht vom Quellstand der Zuordnung ab')};
      }catch{return {data:null,warning:I18N.t('Peschitta: Wortzuordnung konnte nicht geladen werden')};}
    }
    function psRows(ps,ref,cell){
      return ps.data?window.PeshittaAlignment.segments(ps.data,ref,cell,ps.doc):null;
    }
    // Interlinear: Peschitta-Wörter ohne Gegenstück erscheinen als Zusatz, MT-Wörter ohne Wiedergabe als „—“ (das Akkusativzeichen את ausgenommen).
    function psIlRows(ps,ref,cell){
      const rows=psRows(ps,ref,cell);if(!rows)return [];
      const used=new Set(rows.flatMap(r=>r[0])),out=rows.map(r=>r[0].length?r:[r[0],r[1],r[2],{...r[3],kind:'addition'}]);
      [...cell.querySelectorAll('.w')].forEach((w,i)=>{const c=consOf(w.textContent);if(!used.has(i+1)&&c!=='את'&&c!=='ואת')out.push([[i+1],'—',null,{kind:'missing'}]);});
      return out;
    }
    function psUnlinked(ps,ref,cell){
      if(!psRows(ps,ref,cell))cell.insertAdjacentHTML('beforeend',`<div class="ps-unlinked muted">${esc(I18N.t('Peschitta: Für diesen Vers liegt keine passende Wortzuordnung vor.'))}</div>`);
    }
    function smrRows(data,ref,cell){
      if(!data||!window.SamaritanInterlinear.matches(data,ref,[...cell.querySelectorAll('.w')].map(w=>w.textContent)))return [];
      return window.SamaritanInterlinear.rows(data,ref).map(r=>['Samaritan',r.segs,'SMR'+(r.ref?' '+r.ref.slice(r.ref.lastIndexOf(' ')+1):'')]);
    }
    function smrOpen(data,ref,cell){
      if(!data)return;
      const html=window.SamaritanInterlinear.openHtml(data,ref,esc);if(html)cell.insertAdjacentHTML('beforeend',html);
    }
    // Ein späterer Aufbau bricht einen laufenden ab (ilTok): das zurückgegebene Versprechen wartet bis zum letzten,
    // damit „Layout fertig“ (Sprung zum Vers) nicht zu früh meldet
    let ilLatest = null;
    async function ilRefresh() {
      const p = (async () => { try { await refreshContent(); } finally { afterRefresh?.(); } })();
      ilLatest = p;
      let q = p; await q.catch(() => {}); while (ilLatest !== q) { q = ilLatest; await q.catch(() => {}); }
      return p;
    }
    async function refreshContent() {
      const b = $('#ilBtn'); if (!b) return;
      const tok = ++ilTok;
      if(mishnah?.active()){await mishnah.refresh();ilPopRender();return;}
      mishnah?.invalidate();
      if(bavli?.active()){document.body.classList.remove('il');await bavli.refresh();ilPopRender();return;}
      bavli?.invalidate(); bavli?.pointer?.();
      const title = getView() && getView().group ? getView().group.title : '', ALL = await loadIL(title ? [title] : []);
      if (tok !== ilTok) return;
      const s0 = getView() && getView().sections && getView().sections[getView().idx], c0 = s0 && apChap(s0), names = ALL && title ? Object.keys(ALL).filter(n => ALL[n][title] && (!c0 || Object.keys(ALL[n][title]).some(k => k.startsWith(c0 + ':')))) : []; // nur Kapitel, für die eine Zuordnung vorliegt
      const lxx = !!(getView() && getView().group && ilLxxVer(getView().group)) && !!c0 && /^\d+$/.test(c0);
      const TG = getView() && getView().group && Object.keys(IL_TG).some(n => tgVer(getView().group, n)) ? await loadTgIL(title) : null;
      if (tok !== ilTok) return;
      const tgHas = n => !!(TG && TG[n] && TG[n][title] && c0 && /^\d+$/.test(c0) && TG[n][title][+c0 - 1] && tgVer(getView().group, n));
      const QIL = getView() && getView().group && qVer(getView().group) ? await loadQIL() : null;
      if (tok !== ilTok) return;
      const qHas = !!(QIL && QIL[title] && c0 && Object.keys(QIL[title]).some(k => k.startsWith(c0 + ':')));
      const sourceChecks = await ilSourceChecks(names, title);
      const jps = await selectedJps(ilPick, sourceChecks, title);
      const jpsText = sourceChecks.checked.has('JPS1985') && $('#rOut .cell[data-vt^="Tanakh"]') ? await window.LibraryInterlinear.loadJps(title) : null; // JPS als Spalte: Wörter anklickbar, auch ohne Interlinear
      const smr = await smrPrepare(getView());
      const ps = await psPrepare(getView());
      const al = await alPrepare(getView());
      if(al.warning)sourceChecks.warnings.push(al.warning);
      if(ps.warning)sourceChecks.warnings.push(ps.warning);
      if(smr.warning)sourceChecks.warnings.push(smr.warning);
      if (tok !== ilTok) return;
      ilAvail = IL_ORDER.filter(n => n === 'Aleppo' ? !!al.data : n === 'Peshitta' ? !!ps.data : n === 'Samaritan' ? !!smr.data : n === 'LXX' ? lxx : n === 'Qumran' ? qHas : IL_TG[n] ? tgHas(n) : sourceChecks.checked.has(n));
      const has = ilAvail.length > 0, use = ilAvail.filter(n => ilPick.includes(n)), on = use.length > 0;
      b.hidden = !has; b.classList.toggle('on', has && on);
      ilPopRender();
      document.body.classList.toggle('il', has && on);
      ilClear();
      $$('#rOut .smr-open, #rOut .ps-unlinked, #rOut .ps-notice').forEach(n=>n.remove());
      $$('#rOut .syw.ilx').forEach(n=>{n.classList.remove('ilx');delete n.dataset.ix;delete n.dataset.mtRef;});
      $$('#rOut .illeg').forEach(x => x.remove());
      $$('#rOut .il-source-warning').forEach(x => x.remove());
      if (sourceChecks.warnings.length) { const notice = document.createElement('p'); notice.className = 'il-source-warning muted'; notice.textContent = I18N.t('Wortzuordnung nicht angewendet: {}', sourceChecks.warnings.join('; ')); $('#rOut').prepend(notice); }
      if (!has) return;
      const s = getView().sections && getView().sections[getView().idx], chap = s && apChap(s); if (!chap) return;
      const psWords=new Map();
      if(ps.data)$$('#rOut .cell[data-syriac] .syw').forEach(w=>{const a=psWords.get(w.dataset.si)||[];a.push(w);psWords.set(w.dataset.si,a);});
      for (const row of $$('#rOut .row[data-l]')) { // deutsche und aramäische Spalten: Wortgruppen anklickbar machen (unabhängig vom Interlinear-Knopf)
        const v = verseOf(row.dataset.l); if (v == null) continue;
        if(ps.data){
          const mt=[...row.querySelectorAll('.cell[data-mt]')].find(c=>c.querySelector('.w'));
          if(mt){
            const segs=psRows(ps,chap+':'+v,mt);
            if(segs)for(const [ix,form,kind,meta]of segs){
              if(!ix.length)continue;
              (psWords.get(meta.id)||[]).forEach(w=>{if(w.textContent===form){w.classList.add('ilx');w.dataset.ix=ix.join(',');w.dataset.mtRef=meta.mtRef;w.title=I18N.t(meta.reviewed?(meta.reviewedBy==='Claude'?'Am Text geprüft (Claude)':'Am Text geprüft (Codex)'):'Automatischer Zuordnungsvorschlag, nicht manuell geprüft');}});
            }
          }
        }
        row.querySelectorAll('.cell[data-vt]').forEach(cell => {
          if (jpsText && window.LibraryInterlinear.JPS_VT.test(cell.dataset.vt)) { const segs = jpsText[chap + ':' + v]; if (segs) ilTagCell(cell, segs, true); return; }
          const nm = ilName(cell.dataset.vt); if (!nm || (!IL_TG[nm] && !sourceChecks.checked.has(nm))) return;
          const segs = IL_TG[nm] ? tgSegs(TG, nm, title, chap, v, (cell.querySelector('.txt') || cell).textContent) : ALL && ALL[nm] && ALL[nm][title] && ALL[nm][title][chap + ':' + v];
          if (segs) ilTagCell(cell, segs);
        });
      }
      if (!on) return;
      const lx = use.includes('LXX') ? await ilLxxDoc(getView().group) : null, tgd = {};
      for (const n of use) if (IL_TG[n]) tgd[n] = await tgDoc(getView().group, n);
      if (tok !== ilTok) return;
      ilLegend(use);
      for (const row of $$('#rOut .row[data-l]')) {
        const v = verseOf(row.dataset.l); if (v == null) continue;
        row.querySelectorAll('.cell[data-k="he"]').forEach(cell => {
          if (!cell.querySelector('.w')) return;
          const owner = getView().loaded.find(d => d.entry.rel === cell.dataset.rel);
          if (!owner || !/^Westminster/.test(owner.entry.versionTitle || '')) return;
          const tgv = nm => { const d = tgd[nm], ch = d && d.text[+chap - 1]; return ch ? tgSegs(TG, nm, title, chap, v, tgPlain(ch[v - 1])) : null; };
          const trs = use.flatMap(nm => nm === 'JPS1985' ? [[nm, jps?.[chap + ':' + v]]] : nm === 'Aleppo' ? alRows(al,chap,v) : nm === 'Peshitta' ? [['Peshitta',psIlRows(ps,chap+':'+v,cell)]] : nm === 'Samaritan' ? smrRows(smr.data,title+' '+chap+':'+v,cell) : nm === 'Qumran' ? ((QIL[title] || {})[chap + ':' + v] || []).map(([sig, segs]) => [nm, segs, sig]) : [[nm, nm === 'LXX' ? (lx && lx.text[+chap - 1] ? ilLxxSegs(cell, lx.text[+chap - 1][v - 1],{title,vt:lx.versionTitle||lx.entry?.versionTitle,ch:+chap,v}) : null) : IL_TG[nm] ? tgv(nm) : ALL[nm][title][chap + ':' + v]]]).filter(x => x[1] && x[1].length);
          if (trs.length) ilVerse(cell, trs, IL_ORDER);
          for (const nm of use) if (IL_TG[nm]) tgWords(cell, nm, title, +chap, v, tgd[nm]?.text[+chap - 1]?.[v - 1]);
          if(use.includes('Peshitta'))psUnlinked(ps,chap+':'+v,cell);
          if(use.includes('Samaritan'))smrOpen(smr.data,title+' '+chap+':'+v,cell);
        });
      }
    }
    $('#rOut').addEventListener('click',e=>{const word=e.target.closest('.smr-word');if(word&&!String(window.getSelection()))openSamaritan(word);});
    $('#rOut').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.smr-word')){e.preventDefault();e.target.click();}});
    $('#ilBtn').onclick = e => { e.stopPropagation(); $('#verBox').open = !$('#verBox').open; };


    async function exportRenderer(snapshot) {
      // Snapshot the chosen sources; render detached cells without changing the reader or chapter.
      const picks = ilPick.slice(), title = snapshot.group.title;
      if (!picks.length) return null;
      const ALL = await loadIL([title]), names = picks.filter(n => ALL?.[n]?.[title]);
      const checks = await ilSourceChecks(names, title, snapshot);
      const jps = await selectedJps(picks, checks, title);
      const smr = picks.includes('Samaritan') ? await smrPrepare(snapshot) : {data:null,warning:null};
      const ps = picks.includes('Peshitta') ? await psPrepare(snapshot) : {data:null};
      const al = picks.includes('Aleppo') ? await alPrepare(snapshot) : {data:null};
      if(ps.warning)checks.warnings.push(ps.warning);
      if(smr.warning)checks.warnings.push(smr.warning);
      const TG = picks.some(n => IL_TG[n]) ? await loadTgIL(title) : null;
      const QIL = picks.includes('Qumran') && qVer(snapshot.group) ? await loadQIL() : null;
      const lx = picks.includes('LXX') && ilLxxVer(snapshot.group) ? await ilLxxDoc(snapshot.group) : null;
      const tgd = {};
      for (const n of picks) if (IL_TG[n] && tgVer(snapshot.group, n)) tgd[n] = await tgDoc(snapshot.group, n);
      const renderer = (html, doc, section, label) => {
        if (doc.entry.kind !== 'he' || !/^Westminster/.test(doc.entry.versionTitle || '')) return html;
        const chap = apChap(section), v = verseOf(label);
        if (!/^\d+$/.test(chap) || v == null) return html;
        const cell = document.createElement('div'); cell.innerHTML = html;
        const trs = picks.flatMap(n => {
          if (n === 'JPS1985') return [[n, jps?.[chap + ':' + v]]];
          if (n === 'Aleppo') return alRows(al,chap,v);
          if (n === 'Peshitta') return [['Peshitta',psIlRows(ps,chap+':'+v,cell)]];
          if (n === 'Samaritan') return smrRows(smr.data,title+' '+chap+':'+v,cell);
          if (n === 'Qumran') return ((QIL?.[title] || {})[chap + ':' + v] || []).map(([sig, segs]) => [n, segs, sig]);
          let segs;
          if (n === 'LXX') segs = lx?.text[+chap - 1] ? ilLxxSegs(cell, lx.text[+chap - 1][v - 1],{title,vt:lx.versionTitle||lx.entry?.versionTitle,ch:+chap,v}) : null;
          else if (IL_TG[n]) { const ch = tgd[n]?.text[+chap - 1]; segs = ch ? tgSegs(TG, n, title, chap, v, tgPlain(ch[v - 1])) : null; }
          else if (checks.checked.has(n)) segs = ALL[n]?.[title]?.[chap + ':' + v];
          return segs?.length ? [[n, segs]] : [];
        }).filter(x => x[1]?.length);
        if (trs.length) ilVerse(cell, trs, IL_ORDER);
        if(picks.includes('Peshitta')&&ps.data)psUnlinked(ps,chap+':'+v,cell);
        if(picks.includes('Samaritan'))smrOpen(smr.data,title+' '+chap+':'+v,cell);
        return cell.innerHTML;
      };
      renderer.warnings = checks.warnings;
      renderer.labels = picks.filter(n => n === 'Aleppo' && al.data || n === 'Peshitta' && ps.data || checks.checked.has(n) || n === 'Samaritan' && smr.data || n === 'LXX' && lx || n === 'Qumran' && QIL || tgd[n]).map(n => IL_LABEL[n] || n);
      return renderer;
    }
    return { refresh: ilRefresh, tagCell: ilTagCell, exportRenderer, get selectedSources(){return ilPick.filter(n=>ilAvail.includes(n));}, get availableSources(){return ilAvail;} };
  }
  const JPS_VT = /^Tanakh:? The Holy Scriptures,? published by JPS/;
  const loadJps = book => window.loadScript('jps-il/' + book.replace(/ /g, '_') + '.js', () => window.JPS_INTERLINEAR?.[book]).then(() => window.JPS_INTERLINEAR?.[book] || null, () => null);
  return { create, lemmaKey, jpsHits, JPS_VT, loadJps };
})();
