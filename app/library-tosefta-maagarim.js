// Vienna Tosefta. Positions belong to this particular transcription and segmentation.
window.ToseftaMaagarim = (() => {
  'use strict';
  const version = 'Codex Vienna (ÖNB Cod. hebr. 20), Digital Mishnah transcription';
  const editions = new WeakMap();
  const loading = new Map();
  const morphology = new WeakMap();
  const statuses = {
    0: 'Für dieses Wort ist die Zuordnung zum Wiener Maʾagarim-Beleg offen.',
    '-1': 'Digital Mishnah ergänzt hier eine Lücke der Wiener Handschrift aus P120724.',
    '-2': 'Die Transkription markiert hier einen editorischen Eingriff, eine Beschädigung oder eine unsichere Lesung.'
  };
  let popup, lazy, openDictionary, dictionary, openCard;
  const kinds = {
    surface: 'Stichwort mit gleichen Konsonanten',
    'surface-plural': 'Mögliche Singularform',
    proclitic: 'Ohne mögliche Vorsilbe',
    'proclitic-plural': 'Ohne mögliche Vorsilbe, mögliche Singularform'
  };
  const consonants = s => String(s).normalize('NFD').replace(/[^א-ת]/g, '');

  async function dictionaryHits(word) {
    dictionary ??= lazy?.('tosefta-dictionary.js', () => window.TOSEFTA_DICTIONARY).catch(() => { dictionary = null; return null; });
    const data = await dictionary, key = consonants(word);
    return {
      hits: data ? (data.forms[key] || []).map(([d, entry, head, kind]) => ({dict: data.dictionaries[d], entry, head, kind})) : [],
      elsewhere: data?.elsewhere?.[key] || []
    };
  }

  function sourceURL(mm, position) {
    const url = new URL('https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx');
    url.search = '?mishibbur=28000&mm15=' + encodeURIComponent(mm) + '&mismilla=' + position;
    return url.href;
  }

  function maagarimLink(mm, position, label) {
    const link = element('a', label);
    link.href = sourceURL(mm, position);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.addEventListener('click', event => {
      if (window.api?.openExternal) {
        event.preventDefault();
        window.api.openExternal(link.href);
      }
    });
    return link;
  }

  function addElsewhere(dialog, before, elsewhere) {
    if (!elsewhere.length) return;
    const box = document.createElement('details');
    box.className = 'tosefta-elsewhere';
    box.open = true;
    box.append(element('summary', 'Dieselbe Form an anderen Stellen in Maʾagarim'),
      element('p', 'Bestimmungen der Akademie für die gleich geschriebene Form an anderen Tosefta-Stellen. Hier ist die Stelle nicht zugeordnet.'));
    const list = document.createElement('ul');
    for (const [lemma, count, ref, mm, position] of elsewhere) {
      const item = document.createElement('li');
      item.append(element('strong', lemma, 'auto'), element('small', count + '× · z. B. ' + ref), maagarimLink(mm, position, 'Beleg öffnen'));
      list.append(item);
    }
    box.append(list);
    dialog.insertBefore(box, before);
  }

  async function addDictionaries(dialog, before, word) {
    const {hits, elsewhere} = await dictionaryHits(word);
    if (!dialog.isConnected) return;
    addElsewhere(dialog, before, elsewhere);
    const box = document.createElement('details');
    box.className = 'tosefta-dictionaries';
    box.open = true;
    box.append(element('summary', 'Rabbinische Wörterbücher (' + hits.length + ')'));
    if (!hits.length) {
      box.append(element('p', 'Kein Stichwort in Jastrow, Levy oder Krauss gefunden.'));
    } else {
      box.append(element('p', 'Suchtreffer nach Stichwörtern. Sie bestimmen das Wort im Satz noch nicht.'));
      const list = document.createElement('ul');
      for (const h of hits) {
        const item = document.createElement('li'), open = document.createElement('button');
        open.type = 'button';
        open.append(element('bdi', h.head, 'rtl'), ' · ' + h.dict.name);
        open.addEventListener('click', () => {
          dialog.close();
          openDictionary?.(consonants(h.head), {id: h.dict.id, name: h.dict.name});
        });
        item.append(open, element('small', kinds[h.kind] || ''));
        list.append(item);
      }
      box.append(list);
    }
    dialog.insertBefore(box, before);
  }

  async function load(doc, lazyScript) {
    lazy = lazyScript;
    const title = doc.entry?.title;
    if (doc.versionTitle !== version || !doc.textHash || editions.has(doc)) return;
    const match = /^Tosefta ([A-Za-z]+(?: [A-Za-z]+)*)(?: \(Lieberman\))?$/.exec(title);
    if (!match) return;
    if (!loading.has(title)) {
      const file = 'tosefta-maagarim/' + match[1].toLowerCase().replaceAll(' ', '-') + '.js';
      loading.set(title, lazyScript(file, () => window.TOSEFTA_MAAGARIM_BOOKS?.[title]).catch(() => {
        loading.delete(title);
        return null;
      }));
    }
    const book = await loading.get(title);
    if (book?.title === title && book.versionTitle === version && book.textHash === doc.textHash) {
      await window.MidrashRabbah?.loadLexicon(lazyScript);
      const file = 'tosefta-morph/' + match[1].toLowerCase().replaceAll(' ', '-') + '.js';
      // A missing supplement must not hide the original Academy dialog.
      const pair = await Promise.all([
        lazyScript(file, () => window.TOSEFTA_MORPH?.[title]),
        lazyScript('mishnah-morph.js', () => window.MishnahMorph)
      ]).catch(() => null);
      const data = pair?.[0];
      if (pair?.[1] && data?.title === title && data.versionTitle === version && data.textHash === doc.textHash) {
        morphology.set(book, data);
      }
      editions.set(doc, book);
    }
  }

  function element(tag, text, dir) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (dir) node.dir = dir;
    return node;
  }

  function show(button, book, ref, index) {
    popup?.close();
    const word = book.units[ref][index];
    const dialog = document.createElement('dialog');
    dialog.className = 'tosefta-word-dialog';
    dialog.setAttribute('aria-label', 'Wortbestimmung · Wiener Tosefta');
    const close = element('button', 'Schließen');
    close.type = 'button';
    close.addEventListener('click', () => dialog.close());
    dialog.append(element('h2', button.textContent, 'rtl'),
      element('p', book.title.replace(' (Lieberman)', '') + ' ' + ref + ' · Wort ' + (index + 1)));
    if (Array.isArray(word)) {
      const [passage, position, surface, analyses] = word;
      const [mm, address] = book.passages[passage];
      dialog.append(element('h3', 'Maʾagarim · Wiener Textzeuge'), element('p', address, 'rtl'),
        element('p', surface, 'rtl'));
      const list = document.createElement('ol');
      for (const [entry, , form] of analyses) {
        const [lemma, root, , , , yhd, note] = book.entries[entry];
        const item = document.createElement('li');
        if (form && form !== surface) item.append(element('p', form, 'rtl'));
        item.append(element('strong', lemma || 'Ohne Lexikoneintrag', 'auto'));
        if (root) item.append(element('small', 'Wurzeleintrag'), element('span', root, 'rtl'));
        if (yhd) item.append(element('span', yhd, 'auto'));
        if (note) item.append(element('span', note, 'auto'));
        list.append(item);
      }
      dialog.append(list);
      dialog.append(maagarimLink(mm, position, 'Beleg in Maʾagarim öffnen'));
    } else {
      dialog.append(element('p', statuses[word]));
      addDictionaries(dialog, close, button.textContent);
    }
    // Never infer a lemma for a supplied, damaged or uncertain reading.
    const entries = Array.isArray(word) ? word[3].map(([i])=>book.entries[i]) : [];
    if (word === 0 || entries.length && entries.every(e=>Number(e[2]) === 0)) {
      const kind = word === 0 ? 'open' : entries[0][0].includes('ציטוט') ? 'quote' : 'language';
      const guess = window.MidrashRabbah?.suggestion(button.textContent,'tosefta',kind);
      if (guess) {
        dialog.append(element('h3','Mögliche Grundform · Lexikon'), element('strong',guess.lemma,'rtl'),
          element('p',guess.description), element('p','Die Bedeutung im Satz bleibt offen.'));
        if (openCard) {
          const card = element('button','Wortkarte');
          card.type = 'button';
          card.onclick = () => {
            dialog.close();
            openCard(guess.lemma, {lexical:true, gloss:'Mögliche Grundform · '+guess.dictionaries.map(d=>d.label).join(' / '),
              dictionaries:window.LibraryMishnahMorph.dictionaries()});
          };
          dialog.append(card);
        }
        for (const d of guess.dictionaries) {
          const link = element('button',d.label+' · '+guess.lemma);
          link.type = 'button';
          link.onclick = () => { dialog.close(); openDictionary?.(guess.lemma,{id:d.id,name:d.name}); };
          dialog.append(link);
        }
      }
    }
    dialog.append(close);
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (popup === dialog) popup = null;
    }, {once: true});
    document.body.append(dialog);
    popup = dialog;
    dialog.showModal();
    close.focus();
  }

  // The lexical head is separate from the segmented display. Bound particles
  // (e.g. בשאין) have no noun/verb for the shared headLemma helper to select.
  function card(book, ref, index, analysis, open) {
    const [lemma,morph,gloss,role,status,method,note,segal,perez,editorial] = analysis;
    const source = book.units[ref][index];
    const place = book.title.replace(' (Lieberman)', '') + ' ' + ref + ' · Wort ' + (index + 1);
    const hints = [place, source === -1 ? statuses[-1] : 'Wien · ÖNB Cod. hebr. 20',
      editorial, source === 0 ? statuses[0] : '', note].filter(Boolean);
    const refs = [segal && 'Segal ' + segal, perez && 'Pérez Fernández S. ' + perez].filter(Boolean);
    const badge = status === 'Offen' ? 'Grammatik offen'
      : status.endsWith('vorschlag') ? 'Grammatik · ' + status : 'Grammatikvorschlag · ' + status;
    const form = {
      badge, corpus: 'Tosefta', hints,
      analyses: [], unknown: 'Keine eigenständige Formenbestimmung.',
      grammar: [{label:'Grundlage · ' + method, refs}],
      sourceAction: {label:'Wiener Text und Quellen', open}
    };
    if (morph && lemma) {
      const parts = lemma.split('/');
      const head = /[NVA]/.test(morph.slice(1)) ? window.MishnahMorph.headLemma({lemma,morph}) : parts.at(-1);
      const detail = [parts.length > 1 ? 'Segmente · ' + parts.join(' / ') : '',role].filter(Boolean).join(' · ');
      form.analyses.push({lemma,head,morph,gloss,method:'grammar',corpus:'Tosefta',note:detail});
    }
    if (Array.isArray(source)) {
      const [passage,position,,entries] = source;
      const [mm,address] = book.passages[passage];
      form.maagarim = {
        analyses: entries.map(([j]) => book.entries[j][0]),
        links: [{url:sourceURL(mm,position),title:address,ref:'Wort ' + position}]
      };
    }
    return form;
  }

  function decorate(root, docs, path, openDict, openWordCard, cards) {
    openCard = openWordCard;
    if (openDict) openDictionary = openDict;
    popup?.close();
    if (path?.length !== 1 || !Number.isInteger(path[0])) return;
    const ready = new Map(docs.filter(d => editions.has(d)).map(d => [d.entry.rel, d]));
    if (!ready.size) return;
    for (const cell of root.querySelectorAll('.cell[data-rel]')) {
      const doc = ready.get(cell.dataset.rel);
      if (!doc) continue;
      const txt = cell.querySelector('.txt');
      const h = Number(cell.closest('.row')?.dataset.l);
      const ref = (path[0] + 1) + ':' + h;
      const raw = doc.text[path[0]]?.[h - 1];
      const book = editions.get(doc);
      if (!raw || txt?.textContent !== raw || !book.units[ref] || txt.querySelector('.tosefta-word')) continue;
      const walker = document.createTreeWalker(txt, NodeFilter.SHOW_TEXT);
      const tokens = [];
      for (let node; (node = walker.nextNode());) {
        for (const match of node.data.matchAll(/\S+/gu)) tokens.push({node, offset: match.index, word: match[0]});
      }
      const words = raw.split(' ');
      if (tokens.length !== book.units[ref].length || tokens.some((t, i) => t.word !== words[i])) continue;
      const data = morphology.get(book);
      const ids = data?.units[ref];
      const readyCards = cards && ids?.length === words.length && ids.every(id => data.forms[id]);
      // Build off the live DOM. A single Vienna text node can span thousands of words.
      for (let i = 0; i < tokens.length;) {
        const {node} = tokens[i];
        let end = i + 1;
        while (end < tokens.length && tokens[end].node === node) end++;
        if (node.parentElement.closest('a,button')) {
          i = end;
          continue;
        }
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        for (; i < end; i++) {
          const index = i;
          const {offset, word} = tokens[index];
          if (offset > cursor) fragment.append(node.data.slice(cursor, offset));
          const button = element('button', word);
          button.type = 'button';
          button.className = 'tosefta-word';
          button.setAttribute('aria-haspopup', 'dialog');
          const details = () => show(button, book, ref, index);
          if (readyCards) {
            button.classList.add('mhw');
            button.title = 'Wortbestimmung · ' + book.title.replace(' (Lieberman)', '');
            cards.bindAcademy(button, () => card(book, ref, index, data.forms[ids[index]], details));
          } else {
            button.title = 'Wortbestimmung in Maʾagarim';
            button.addEventListener('click', e => {
              if (String(window.getSelection()).trim()) return;
              e.stopPropagation();
              details();
            });
          }
          fragment.append(button);
          cursor = offset + word.length;
        }
        if (cursor < node.length) fragment.append(node.data.slice(cursor));
        node.replaceWith(fragment);
      }
    }
  }
  return {load, decorate};
})();
