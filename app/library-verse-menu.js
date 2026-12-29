// Rechtsklick auf einen Vers oder ein Wort: Kopf mit Stelle bzw. Wort, vier Schnellknöpfe, darunter gegliederte Aktionen.
// Dazu „Vers kopieren“ (Auswahl der Fassung) und „Übersetzungen vergleichen“ (alle Fassungen eines Verses, je Sprache erst bei Bedarf geladen).
window.LibraryVerseMenu = (() => {
  'use strict';
  const PATHS = {
    copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    play: '<path d="M7 5l12 7-12 7z"/>', note: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
    share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    comments: '<path d="M4 5h16v11H11l-4 4v-4H4z"/>', compare: '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>',
    all: '<path d="M12 4l1.8 6.2L20 12l-6.2 1.8L12 20l-1.8-6.2L4 12l6.2-1.8z"/>',
    map: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    sheet: '<path d="M6 3h9l4 4v14H6zM12 11v6M9 14h6"/>', external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
    card: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M8 10h8M8 14h5"/>', dict: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>', form: '<path d="M5 9h14M5 15h14"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    pane: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12 5v14"/>', open: '<path d="M5 12h14M13 6l6 6-6 6"/>', tab: '<path d="M4 9h16v10H4zM4 9V5h7v4"/>', tabs: '<path d="M8 8h12v11H8zM4 15V4h12"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  };
  const icon = name => PATHS[name] ? `<svg class="cm-ic" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>` : '';
  const KINDS = ['de', 'en', 'he', 'other'], KIND = { de: 'Deutsch', en: 'Englisch', he: 'Hebräisch', other: 'Andere' };

  function create(host) {
    const { $, esc } = host, t = (s, ...a) => window.I18N.t(s, ...a);
    const RTL = ['Hebrew', 'Aramaic', 'Syriac'], rtl = d => RTL.includes(d.entry.language) || d.entry.kind === 'he';
    // Kurzer Name der Fassung: bei Übersetzungen der Übersetzer („Leopold Zunz“), sonst der volle Titel; nie abgeschnitten
    const nameOf = v => { const p = ['de', 'en'].includes(v.kind) && host.portraitOf(v.versionTitle); return (p && p.name ? p.name.replace(/\s*[(–].*$/, '').trim() : '') || String(v.versionTitle || '').trim(); };
    const write = text => navigator.clipboard.writeText(text).catch(() => {});

    // Reiner Text eines Verses, so wie er in der Spalte steht, aber ohne Fußnoten
    function verseText(d, path, label) {
      const row = host.R.alignRows([host.R.flattenNode(host.R.getByPath(d.text, path))]).find(r => String(r.label) === String(label)), html = row?.cells[0];
      if (html == null) return '';
      const box = document.createElement('template'); box.innerHTML = host.cellHtml(html, d, undefined, label);
      box.content.querySelectorAll('sup,.note').forEach(n => n.remove());
      box.content.querySelectorAll('br').forEach(n => n.replaceWith(' '));
      return (box.content.querySelector('.txt') || box.content).textContent.replace(/\s+/g, ' ').trim();
    }
    const refOf = (view, label) => { const sec = view.sections[view.idx]; return `${view.group.title} ${String(sec.label).replace(/^\D+/, '') || sec.label}:${label}`.replace(/\s+/g, ' '); };

    // „Kopieren“: zweites Menü an derselben Stelle – jede offene Fassung, alle zusammen, nur die Stellenangabe
    function copyMenu(at, view, label) {
      const path = view.sections[view.idx].path, ref = refOf(view, label);
      const parts = view.loaded.map(d => ({ name: nameOf(d.entry), kind: KIND[host.kindOf(d)], he: d.entry.kind === 'he', text: verseText(d, path, label) })).filter(p => p.text);
      const cite = p => `${p.text}\n(${ref}${p.he ? '' : ', ' + p.name})`;
      const items = [{ title: t('Vers kopieren'), note: ref }];
      for (const p of parts) items.push({ icon: 'copy', label: `${t(p.kind)}: ${p.name}`, fn: () => write(cite(p)) });
      if (parts.length > 1) items.push({ icon: 'list', label: t('Alles zusammen'), fn: () => write(parts.map(p => p.text).join('\n\n') + `\n(${ref}${parts.some(p => !p.he) ? ', ' + parts.filter(p => !p.he).map(p => p.name).join('; ') : ''})`) });
      items.push({ sep: true }, { icon: 'form', label: t('Nur die Stellenangabe'), fn: () => write(ref) });
      setTimeout(() => host.ctxShow(at, items), 0); // erst nach dem Klick, der das erste Menü schließt
    }

    // „Übersetzungen vergleichen“
    let dlg = null, run = 0; const kept = new Map(); let keptFor = '';
    async function read(entry) {
      const open = host.cache.get(entry.rel); if (open) return open;
      if (!kept.has(entry.rel)) kept.set(entry.rel, host.read(entry).catch(() => null));
      return kept.get(entry.rel);
    }
    function compare(view, label) {
      const group = view.group, path = view.sections[view.idx].path;
      if (keptFor !== group.key) { kept.clear(); keptFor = group.key; }
      const versions = host.versionsOf(group), byKind = k => versions.filter(v => host.kindKey(v) === k), kinds = KINDS.filter(k => byKind(k).length);
      const labels = [...document.querySelectorAll('#rOut .row[data-l]')].map(r => r.dataset.l), lang = window.I18N.lang;
      let kind = kinds.includes(lang) && lang !== 'he' ? lang : kinds.find(k => k !== 'he') || kinds[0], at = String(label);
      dlg?.remove(); dlg = document.createElement('dialog'); dlg.id = 'vcDlg'; dlg.setAttribute('aria-label', t('Übersetzungen vergleichen'));
      dlg.innerHTML = `<button type="button" class="dclose" data-close aria-label="${esc(t('Schließen'))}">✕</button><header><h3></h3><button type="button" data-step="-1" title="${esc(t('Voriger Vers'))}" aria-label="${esc(t('Voriger Vers'))}">◀</button><button type="button" data-step="1" title="${esc(t('Nächster Vers'))}" aria-label="${esc(t('Nächster Vers'))}">▶</button></header><div class="vcTabs" role="group">${kinds.map(k => `<button type="button" data-kind="${k}">${esc(t(KIND[k]))} <small>${byKind(k).length}</small></button>`).join('')}</div><div class="vcList" aria-live="polite"></div>`;
      document.body.append(dlg);
      const list = dlg.querySelector('.vcList');
      async function draw() {
        const my = ++run, vs = byKind(kind), i = labels.indexOf(at);
        dlg.querySelector('h3').textContent = refOf(view, at);
        dlg.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
        dlg.querySelector('[data-step="-1"]').disabled = i <= 0; dlg.querySelector('[data-step="1"]').disabled = i < 0 || i >= labels.length - 1;
        list.innerHTML = `<p class="muted">${esc(t('Lade …'))}</p>`; let shown = 0, failed = 0; const wait = list.firstChild, seen = new Set();
        for (const v of vs) {
          const d = await read(v); if (my !== run) return;
          if (!d) { failed++; continue; }
          const text = verseText(d, path, at); if (!text || seen.has(v.versionTitle + '\0' + text)) continue; seen.add(v.versionTitle + '\0' + text); shown++;
          const pic = host.portraitOf(v.versionTitle), open = view.selected.has(v.rel), el = document.createElement('article');
          el.innerHTML = `<h4>${pic ? `<img class="vpic" src="portraits/${encodeURIComponent(pic.img)}" alt="">` : ''}<span title="${esc(v.versionTitle)}">${esc(nameOf(v))}</span>${open ? `<small>${esc(t('schon offen'))}</small>` : `<button type="button" data-column="${esc(v.rel)}" title="${esc(t('Als Spalte zeigen'))}">+ ${esc(t('Spalte'))}</button>`}</h4><p dir="${rtl(d) ? 'rtl' : 'ltr'}"${rtl(d) ? ' class="he"' : ''}></p>`;
          el.querySelector('p').textContent = text; wait.before(el);
        }
        if (shown) wait.remove(); else wait.textContent = t('Zu diesem Vers gibt es hier keinen Text.');
        if (failed) list.insertAdjacentHTML('beforeend', `<p class="muted">${esc(t('{} Versionen konnten nicht geladen werden.', failed))}</p>`);
      }
      dlg.addEventListener('click', e => {
        if (e.target === dlg || e.target.closest('[data-close]')) { dlg.close(); return; }
        const k = e.target.closest('[data-kind]'), s = e.target.closest('[data-step]'), c = e.target.closest('[data-column]');
        if (k) { kind = k.dataset.kind; draw(); }
        if (s) { at = labels[labels.indexOf(at) + +s.dataset.step] ?? at; draw(); }
        if (c) { dlg.close(); host.addColumn(view, c.dataset.column, at); }
      });
      dlg.addEventListener('close', () => { run++; });
      dlg.showModal(); draw();
    }

    // Rechtsklick im Lesetext, ohne markierten Text
    function show(e, { row, word, wordEl, sameForm, gloss }) {
      const view = host.getView(), label = row.dataset.l, ref = refOf(view, label);
      const at = { clientX: e.clientX, clientY: e.clientY, preventDefault() {} };
      const note = row.querySelector('.lab .bm'), audio = row.querySelector('.lab .aud'), share = window.__teilen, items = [];
      const copy = { icon: 'copy', label: t('Kopieren'), title: t('Vers kopieren'), fn: () => copyMenu(at, view, label) };
      const hear = audio && { icon: 'play', label: t('Anhören'), title: t('Vers anhören'), fn: () => audio.click() };
      const notes = note && { icon: 'note', label: t('Notiz'), title: t('Notiz zu dieser Stelle'), fn: () => note.click() };
      const send = share && { icon: 'share', label: t('Teilen'), title: share.text(), fn: () => share(ref) };
      if (word) {
        const plain = wordEl?.classList.contains('mhw');
        items.push({ title: word, note: gloss || '', word: true }, { quick: [
          wordEl && { icon: 'card', label: t('Wortkarte'), title: t(plain ? 'Wortbestimmung' : 'Wortkarte öffnen'), fn: () => host.openWord(wordEl) },
          { icon: 'dict', label: t('Wörterbuch'), title: t('Im Wörterbuch nachschlagen'), fn: () => host.openDict(word) },
          { icon: 'search', label: t('Suchen'), title: t('In der Bibliothek suchen: „{}“', word), fn: () => host.search(word) },
          { icon: 'copy', label: t('Kopieren'), title: t('Wort kopieren'), fn: () => write(word) }].filter(Boolean) });
        if (sameForm) items.push({ icon: 'list', label: t('Alle Stellen im Tanach'), fn: () => host.searchForm({ lemma: sameForm.lemma }) }, { icon: 'form', label: t('Gleiche Form suchen'), fn: () => host.searchForm(sameForm) });
        items.push({ sep: true }, { title: ref }, { quick: [copy, hear, notes, send].filter(Boolean), slim: true });
      } else items.push({ title: ref }, { quick: [copy, hear, notes, send].filter(Boolean) });
      const n = host.commentCount(label), versions = host.versionsOf(view.group).length;
      if (n) items.push({ icon: 'comments', label: t('Kommentare'), count: n, fn: () => host.openComments(label) });
      if (versions > 1) items.push({ icon: 'compare', label: t('Übersetzungen vergleichen'), count: versions, fn: () => compare(view, label) });
      items.push({ icon: 'all', label: t('Alles zu dieser Stelle'), fn: () => host.showAll(label) });
      const places = host.places(label); if (places) items.push({ icon: 'map', label: t('Orte auf der Karte'), count: places, fn: () => host.showPlaces(label) });
      items.push({ sep: true });
      items.push({ icon: 'sheet', label: t('Zum Quellenblatt'), fn: () => host.toSheet(label) });
      if (!host.IS_PANE2 && !document.documentElement.classList.contains('handy')) items.push({ icon: 'pane', label: t('Im zweiten Fenster'), fn: () => host.openInPane2(null, { jump: ref }) });
      items.push({ icon: 'external', label: t('Auf sefaria.org öffnen'), fn: () => host.openExternal(ref) });
      host.ctxShow(e, items);
    }
    return { show, compare, verseText };
  }
  return { create, icon };
})();
