// Positional Academy evidence for Midrash Rabbah and the Jerusalem Talmud.
window.MidrashRabbah = (() => {
  const titles = new Set(['Bereshit', 'Shemot', 'Vayikra', 'Bamidbar', 'Devarim', 'Shir HaShirim',
    'Ruth', 'Esther', 'Kohelet', 'Eikhah'].map(name => name + ' Rabbah'));
  const pending = new Map(), editions = new WeakMap();
  const jerusalem = /^Jerusalem Talmud ([A-Za-z]+(?: [A-Za-z]+)*)$/;
  const notes = {
    language: 'Ma’agarim kennzeichnet dieses Wort als aramäisch, arabisch oder ähnlich. Eine Grundform ist hier nicht angegeben.',
    quote: 'Ma’agarim führt dieses Wort als Teil eines Zitats ohne eigene Lemmabestimmung.'
  };
  let popup;
  const gapNotes = {
    bounded: 'Zuordnungsvorschlag zwischen zwei benachbarten Parallelbelegen. Beide Textfassungen stützen die Wortfolge.',
    'unique-phrase': 'Zuordnungsvorschlag aus einer in beiden verglichenen Textabschnitten einmaligen Folge von fünf Wörtern.',
    abbreviation: 'Zuordnungsvorschlag aus dem Kontext. Die Wortbestimmung bei Ma’agarim stützt die Auflösung der Abkürzung.',
    passage: 'Zuordnungsvorschlag aus parallelen Wortfolgen im Sefaria-Abschnitt und im Absatz bei Ma’agarim.',
    plural: 'Zuordnungsvorschlag: Die Pluralendungen ־ים und ־ין wechseln an dieser Stelle.',
    'final-letter': 'Zuordnungsvorschlag: Die Schreibweisen enden auf א und ה. Der Wörterbucheintrag bei Ma’agarim nennt die Sefaria-Form.',
    'sefaria-conjunction': 'Zuordnungsvorschlag: Sefaria hat hier ein zusätzliches ו („und“).',
    'academy-conjunction': 'Zuordnungsvorschlag: Ma’agarim hat hier ein zusätzliches ו („und“).'
  };
  async function load(doc, lazy) {
    const title = doc.entry?.title;
    if (doc.entry?.kind !== 'he' || !doc.textHash || editions.has(doc)) return;
    const tractate = jerusalem.exec(title)?.[1];
    if (!tractate && !titles.has(title)) return;
    if (!pending.has(title)) {
      const slug = (tractate || title.slice(0, -6)).toLowerCase().replaceAll(' ', '-');
      const folder = tractate ? 'yerushalmi-maagarim' : 'midrash-rabbah-maagarim';
      const lookup = () => (tractate ? window.YERUSHALMI_BOOKS : window.MIDRASH_RABBAH_BOOKS)?.[title];
      pending.set(title, lazy(folder + '/' + slug + '.js', lookup)
        .catch(() => { pending.delete(title); return null; }));
    }
    const book = await pending.get(title);
    if (book?.title === title && book.textHash === doc.textHash) editions.set(doc, book);
  }
  function el(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }
  function show(button, book, record, example) {
    popup?.close();
    const dialog = el('dialog', '');
    popup = dialog;
    dialog.className = 'tosefta-word-dialog';
    const tractate = jerusalem.exec(book.title)?.[1];
    dialog.setAttribute('aria-label', tractate ? 'Wortbestimmung · Jeruschalmi' : 'Wortbestimmung · Midrasch Rabba');
    const heading = el('h2', button.textContent);
    heading.dir = 'rtl';
    dialog.append(heading);
    if (record || example) {
      const [reading, passage, position, id] = record ? record.slice(1) : example;
      const [work, mm] = book.passages[passage];
      const sourceTitle = example?.[5];
      const workTitle = tractate ? 'Jeruschalmi ' + tractate + ' · Handschrift Leiden' : sourceTitle || book.title;
      dialog.append(el('h3', 'Ma’agarim · ' + workTitle));
      const list = el('ul', '');
      const [targetForm, analyses, sourceForm, rule] = book.readings[reading];
      if (example) {
        const places = sourceTitle ? ' Stellen in ' + sourceTitle : ' anderen Stellen dieses Werks';
        dialog.append(el('h3', 'Mögliche Grundform'),
          el('p', 'Die Zuordnung an dieser Stelle ist offen. An ' + example[4] +
            places + ' hat dieselbe punktierte Sefaria-Wortform den folgenden Ma’agarim-Eintrag.'));
      }
      if (sourceForm && !example) {
        const form = el('bdi', sourceForm);
        form.dir = 'rtl';
        const line = el('p', 'Wortform bei Ma’agarim: ');
        line.append(form);
        dialog.append(line);
      }
      if (rule === 'pronoun') {
        dialog.append(el('h3', 'Abweichende Lesart'), el('p', targetForm === 'בו'
          ? 'Sefaria: „in ihm“ (בו). Ma’agarim: „in ihr“ (בה).'
          : 'Sefaria: „in ihr“ (בה). Ma’agarim: „in ihm“ (בו).'),
          el('p', 'Wörterbucheintrag zur Ma’agarim-Lesart'));
      }
      for (const [label, , root] of analyses) {
        const item = el('li', label);
        item.dir = 'rtl';
        if (root) item.append(el('small', 'Wurzeleintrag'), el('span', root));
        list.append(item);
      }
      const link = el('a', (example ? 'Vergleichsbeleg ' : 'Wortbeleg ') + id + ' in Ma’agarim öffnen');
      const url = new URL('https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx');
      url.search = new URLSearchParams({mishibbur: work, mm15: mm, mismilla: position});
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.onclick = event => {
        if (window.api?.openExternal) { event.preventDefault(); window.api.openExternal(link.href); }
      };
      const status = sourceForm ? 'Zuordnungsvorschlag aus dem Vergleich der Schreibweisen im Kontext.'
        : 'Maschinell anhand des Wortlauts und Kontexts zugeordnet.';
      if (notes[rule]) {
        dialog.append(el('p', notes[rule]));
      } else {
        dialog.append(list);
        if (!example) dialog.append(el('p', rule === 'pronoun' ? 'Parallelstelle maschinell anhand der Nachbarwörter vorgeschlagen.' : gapNotes[rule] || status));
      }
      dialog.append(link);
    } else {
      dialog.append(el('p', 'Für dieses Wort ist die Zuordnung zu einem Ma’agarim-Lemma offen.'));
    }
    const close = el('button', 'Schließen');
    close.type = 'button';
    close.onclick = () => dialog.close();
    dialog.append(close);
    dialog.addEventListener('close', () => { dialog.remove(); if (popup === dialog) popup = null; }, {once: true});
    document.body.append(dialog);
    dialog.showModal();
    close.focus();
  }
  function decorate(root, docs, path) {
    popup?.close();
    const ready = new Map(docs.filter(d => editions.has(d)).map(d => [d.entry.rel, editions.get(d)]));
    if (!ready.size) return;
    for (const cell of root.querySelectorAll('.cell[data-rel]')) {
      const book = ready.get(cell.dataset.rel), txt = cell.querySelector('.txt');
      if (!book || !txt || txt.dataset.rabbahReady) continue;
      const label = cell.closest('.row')?.dataset.l;
      const parts = label ? label.split(':') : [];
      if (parts.some(p => !/^[1-9]\d*$/.test(p))) continue;
      const unit = book.units[JSON.stringify(path.concat(parts.map(p => Number(p) - 1)))];
      if (!unit) continue;
      const walker = document.createTreeWalker(txt, NodeFilter.SHOW_TEXT), tokens = [];
      for (let node; (node = walker.nextNode());) {
        if (node.parentElement.closest('small,sup,.note,.footnote')) continue;
        for (const m of node.data.matchAll(/[א-ת][א-ת\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7'’׳״"]*/gu)) {
          const key = m[0].normalize('NFD').replace(/[\u0591-\u05c7]/gu, '').replace(/[׳’]/gu, "'").replace(/״/gu, '"');
          tokens.push({node, offset: m.index, word: m[0], key});
        }
      }
      if (tokens.length !== unit[0]) continue;
      let hash = 2166136261;
      for (const ch of tokens.map(t => t.key).join(' ')) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
      if ((hash >>> 0) !== unit[1] || unit[2].some(([i, r]) => tokens[i]?.key !== book.readings[r][0])) continue;
      txt.dataset.rabbahReady = '1';
      const evidence = new Map(unit[2].map(r => [r[0], r]));
      // Build one fragment per text node. Thousands of live ranges for a
      // Talmud chapter otherwise have to be adjusted on every insertion.
      let fragment, cursor;
      for (let i = unit[3] || 0; i < tokens.length; i++) {
        const {node, offset, word} = tokens[i];
        if (node.parentElement.closest('a,button')) continue;
        if (!fragment) {
          fragment = document.createDocumentFragment();
          cursor = 0;
        }
        const button = el('button', word);
        button.type = 'button';
        button.className = 'rabbah-word';
        button.setAttribute('aria-haspopup', 'dialog');
        const record = evidence.get(i);
        button.title = record ? 'Ma’agarim-Wortbeleg' : 'Lemmazuordnung offen';
        if (record && notes[book.readings[record[1]][3]]) button.title = notes[book.readings[record[1]][3]];
        const form = word.normalize('NFD');
        const example = !record && (book.formExamples?.[form] || book.crossWorkExamples?.[form]);
        if (example) button.title = example[5] ? 'Vergleichsbeleg aus ' + example[5] : 'Mögliche Grundform · Vergleichsbeleg';
        if (record && book.readings[record[1]][2]) {
          button.title = book.readings[record[1]][3] === 'pronoun' ? 'Ma’agarim-Lesart' : 'Ma’agarim-Zuordnungsvorschlag';
        }
        button.onclick = event => {
          if (String(window.getSelection()).trim()) return;
          event.stopPropagation();
          show(button, book, record, example);
        };
        fragment.append(node.data.slice(cursor, offset), button);
        cursor = offset + word.length;
        if (tokens[i + 1]?.node !== node) {
          fragment.append(node.data.slice(cursor));
          node.replaceWith(fragment);
          fragment = null;
        }
      }
    }
  }
  return {load, decorate};
})();
