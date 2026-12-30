// Load positional Academy evidence for the matching Hebrew edition.
window.MidrashRabbah = (() => {
  const titles = new Set(['Bereshit', 'Shemot', 'Vayikra', 'Bamidbar', 'Devarim', 'Shir HaShirim',
    'Ruth', 'Esther', 'Kohelet', 'Eikhah'].map(name => name + ' Rabbah'));
  const pending = new Map(), editions = new WeakMap();
  const jerusalem = /^Jerusalem Talmud ([A-Za-z]+(?: [A-Za-z]+)*)$/;
  const jerusalemGrammar = new Set([
    'Jerusalem Talmud Berakhot', 'Jerusalem Talmud Peah', 'Jerusalem Talmud Demai',
    'Jerusalem Talmud Kilayim', 'Jerusalem Talmud Sheviit',
    'Jerusalem Talmud Terumot', 'Jerusalem Talmud Maasrot',
    'Jerusalem Talmud Maaser Sheni', 'Jerusalem Talmud Challah',
    'Jerusalem Talmud Orlah', 'Jerusalem Talmud Bikkurim',
    'Jerusalem Talmud Shabbat', 'Jerusalem Talmud Eruvin',
    'Jerusalem Talmud Pesachim', 'Jerusalem Talmud Shekalim',
    'Jerusalem Talmud Yoma', 'Jerusalem Talmud Sukkah',
    'Jerusalem Talmud Beitzah', 'Jerusalem Talmud Rosh Hashanah',
    'Jerusalem Talmud Taanit', 'Jerusalem Talmud Megillah',
    'Jerusalem Talmud Moed Katan', 'Jerusalem Talmud Chagigah',
    'Jerusalem Talmud Yevamot', 'Jerusalem Talmud Ketubot',
    'Jerusalem Talmud Nedarim', 'Jerusalem Talmud Nazir',
    'Jerusalem Talmud Sotah', 'Jerusalem Talmud Gittin',
    'Jerusalem Talmud Kiddushin',
    'Jerusalem Talmud Bava Kamma', 'Jerusalem Talmud Bava Metzia',
    'Jerusalem Talmud Bava Batra', 'Jerusalem Talmud Sanhedrin',
    'Jerusalem Talmud Makkot', 'Jerusalem Talmud Shevuot',
    'Jerusalem Talmud Avodah Zarah', 'Jerusalem Talmud Horayot', 'Jerusalem Talmud Niddah'
  ]);
  const rambam = /^Mishneh Torah, ([A-Za-z][A-Za-z ,']*)$/;
  const halakhic = new Set(['Mekhilta DeRabbi Yishmael', 'Sifra', 'Sifrei Bamidbar', 'Sifrei Devarim',
    'Mekhilta DeRabbi Shimon Ben Yochai', 'Sifrei Zuta']);
  const aggadic = new Set(['Pesikta DeRav Kahana', 'Midrash Shmuel', 'Midrash Mishlei', 'Midrash Tehillim',
    'Seder Olam Rabbah', 'Tanna DeBei Eliyahu Zuta', 'Tanna DeBei Eliyahu Rabbah', 'Pirkei DeRabbi Eliezer',
    'Pesikta Rabbati', 'Midrash Tanchuma Buber', 'Midrash Tanchuma']);
  const minor = new Set(['Avot DeRabbi Natan', 'Avot DeRabbi Natan, Recension B', 'Tractate Soferim',
    'Tractate Semachot', 'Tractate Kallah Rabbati', 'Tractate Kallah', 'Tractate Derekh Eretz Rabbah',
    'Tractate Derekh Eretz Zuta']);
  const bavli = new Set([
    'Berakhot', 'Shabbat', 'Eruvin', 'Pesachim', 'Yoma', 'Sukkah', 'Beitzah',
    'Rosh Hashanah', 'Taanit', 'Megillah', 'Moed Katan', 'Chagigah', 'Yevamot', 'Ketubot',
    'Nedarim', 'Nazir', 'Sotah', 'Gittin', 'Kiddushin', 'Bava Kamma', 'Bava Metzia',
    'Bava Batra', 'Sanhedrin', 'Makkot', 'Shevuot', 'Avodah Zarah', 'Horayot', 'Zevachim',
    'Menachot', 'Chullin', 'Bekhorot', 'Arakhin', 'Temurah', 'Keritot', 'Meilah',
    'Tamid', 'Niddah'
  ]);
  const supplements = new Set(['Halakhot Gedolot', 'Pesach Haggadah', "Megillat Ta'anit"]);
  const scrolls = new Set([
    'Community Rule (1QS)', 'Damascus Document (4Q266)',
    'Damascus Document (4Q270)', 'Damascus Document (CD)',
    'Hodayot (1QHa)', 'Jubilees (4Q216)',
    'Jubilees (4Q223–224)', 'Pesher Habakkuk (1QpHab)',
    'Qumran 4Q427', 'Qumran 4Q428',
    'Qumran, further non-biblical scrolls, Cave 1', 'Qumran, further non-biblical scrolls, Cave 11',
    'Qumran, further non-biblical scrolls, Cave 3', 'Qumran, further non-biblical scrolls, Cave 4',
    'Reworked Pentateuch (4Q365)', 'Songs of the Sabbath Sacrifice (4Q405)',
    'Temple Scroll (11Q19)', 'Temple Scroll (11Q20)',
    'War Scroll (1QM)', 'War Scroll (4Q491)',
    'Words of the Luminaries (4Q504)'
  ]);
  const scrollEdition = 'Qumran-Rollen, nichtbiblisch (ETCBC DSS)';
  function collection(title) {
    if (supplements.has(title)) return ['supplement', title];
    if (scrolls.has(title)) return ['qumran', title];
    if (bavli.has(title)) return ['bavli', title];
    if (aggadic.has(title)) return ['aggadic-midrash', title];
    if (minor.has(title)) return ['minor-tractates', title];
    if (title === 'Ben Sira' || title === 'Kuzari' || title === 'Sefer Yetzirah') return ['other-hebrew', title];
    if (halakhic.has(title)) return ['halakhic-midrash', title];
    if (titles.has(title)) return ['midrash-rabbah', title.slice(0, -6)];
    const section = rambam.exec(title)?.[1];
    if (section) return ['mishneh-torah', section];
    const tractate = jerusalem.exec(title)?.[1];
    if (tractate) return ['yerushalmi', tractate];
    return [];
  }
  const notes = {
    language: 'Ma’agarim kennzeichnet dieses Wort als aramäisch, arabisch oder ähnlich. Ma’agarim gibt keine Grundform an.',
    quote: 'Ma’agarim führt dieses Wort als Teil eines Zitats ohne eigene Lemmabestimmung.'
  };
  let resources, lemmaIndex;
  function loadLexicon(lazy) {
    return lemmaIndex ??= lazy('rabbinic-lemmas.js', () => window.RABBINIC_LEMMAS)
      .catch(() => { lemmaIndex = null; });
  }
  function pointed(word) {
    return word.normalize('NFD').replace(/[\u0591-\u05af\u05bd\u05bf\u05c4\u05c5]/gu, '');
  }
  function suggestion(word, corpus, kind, allowGrammar = true) {
    const data = window.RABBINIC_LEMMAS;
    if (!data || !corpus || !word) return;
    const key = pointed(word);
    const grammar = allowGrammar && corpus === 'bavli' && data.grammar[key];
    const bavli = grammar && (kind === 'language' || (kind === 'open' && !grammar[4])) && data.forms.bavli[key];
    const hit = bavli || data.forms[kind === 'language' ? 'language' : 'general'][key];
    if (!hit) return;
    const [lemma, method, count, ids] = hit;
    const description = {
      pointed:'Stichwort mit gleicher Vokalisierung',
      plain:'Gleiche Konsonanten in mehreren Lexika',
      parallel:'Gleiche Form mit derselben Grundform an ' + count + ' anderen Maʾagarim-Stellen',
      variant:'Zuordnung über eine Wort- oder Schreibvariante'
    }[method];
    const dictionaries = ids.map(i => {
      const [id, name] = data.dictionaries[i];
      return {id, name, label:name.split(',')[0]};
    });
    if (bavli) {
      const [morphology, gloss, sokoloff, siegal] = grammar;
      const note = 'Sokoloff (2002), S. ' + sokoloff + (siegal ? ' · Bar-Asher Siegal (2013), S. ' + siegal : '');
      return {lemma, description:morphology, gloss, note, dictionaries, method};
    }
    return {lemma, description, dictionaries, method};
  }
  function contextual(book, location, word, kind, fallback) {
    const data = window.BAVLI_CONTEXT?.[book.title];
    if (!data || data.title !== book.title || data.textHash !== book.textHash) return fallback;
    const [address, i] = location;
    if (data.suppress[address]?.includes(i)) return suggestion(word, 'bavli', kind, false);
    const entry = data.units[address]?.find(([index]) => index === i);
    if (!entry) return fallback;
    const [source, expected, lemma, description, gloss, djba, siegal, why] = data.readings[entry[1]];
    if (kind !== expected || pointed(word) !== source) return fallback;
    const note = [why, djba && 'Sokoloff (2002), S. ' + djba,
      siegal && 'Bar-Asher Siegal (2013), S. ' + siegal].filter(Boolean).join(' · ');
    const dictionaries = fallback?.lemma === lemma ? fallback.dictionaries : [];
    return {lemma, description, gloss, note, dictionaries, method:'grammar', contextual:true};
  }
  function withSuggestion(form, word, corpus, kind, book, location) {
    if (form.analyses.length) return form;
    const fallback = suggestion(word, corpus, kind);
    const candidate = corpus === 'bavli' && location && word && kind !== 'quote'
      ? contextual(book, location, word, kind, fallback) : fallback;
    if (!candidate) return form;
    return {...form, status:'candidate', badge:candidate.contextual ? 'Bavli · Kontextvorschlag' : candidate.method === 'grammar'
      ? 'Babylonisches Aramäisch · Formvorschlag' : 'Mögliche Grundform · Lexikon',
      analyses:[candidate], hints:[...(form.hints || []), form.unknown].filter(Boolean)};
  }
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
    const [corpus, name] = collection(title);
    if (!corpus) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!pending.has(title)) {
      const folder = corpus + '-maagarim';
      const registry = corpus.toUpperCase().replaceAll('-', '_') + '_BOOKS';
      const lookup = () => window[registry]?.[title];
      pending.set(title, lazy(folder + '/' + slug + '.js', lookup)
        .catch(() => { pending.delete(title); return null; }));
    }
    const book = await pending.get(title);
    // Kein Vergleich über den ganzen Text: Hat Sefaria irgendwo im Traktat etwas korrigiert, bleiben die übrigen
    // Abschnitte anklickbar. Jeder Abschnitt wird beim Anzeigen einzeln geprüft (Wortzahl und Prüfsumme, checkedTokens).
    if (book?.title !== title) return;
    resources ??= Promise.all([
      loadLexicon(lazy),
      lazy('mishnah-morph.js', () => window.MishnahMorph),
      lazy('mishnah-meanings.js', () => window.MishnahMeanings).catch(() => null),
      lazy('word-card-categories.js', () => window.WORD_CARD_CATEGORIES).catch(() => null),
      lazy('mishnah-dictionary-data.js', () => window.MISHNAH_DICTIONARY_DATA).catch(() => null)
    ]).catch(() => { resources = null; });
    const context = corpus === 'bavli'
      ? lazy('bavli-context/' + slug + '.js', () => window.BAVLI_CONTEXT?.[title]).catch(() => null)
      : null;
    const gemara = corpus === 'bavli'
      ? Promise.all([lazy('gemara/' + slug + '.js', () => window.GEMARA_CARDS?.[title]), lazy('talmud-index/harmonize.js', () => window.TALMUD_HARMONIZE).catch(() => null), lazy('bavli-glossen.js', () => window.bavliGloss).catch(() => null), lazy('bavli-formen.js', () => window.bavliForm).catch(() => null)]).then(([g]) => g).catch(() => null)
      : null;
    const jerusalemContext = jerusalemGrammar.has(title)
      ? lazy('yerushalmi-context/' + slug + '.js', () => window.YERUSHALMI_CONTEXT?.[title]).catch(() => null)
      : null;
    const rabbahContext = title === 'Bereshit Rabbah'
      ? lazy('midrash-rabbah-context/' + slug + '.js', () => window.MIDRASH_RABBAH_CONTEXT?.[title]).catch(() => null)
      : null;
    await Promise.all([resources, context, gemara, jerusalemContext, rabbahContext]);
    if (window.MishnahMorph) editions.set(doc, book);
  }
  function el(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }
  const stems = {'קל':['Qal','q'], 'נפעל':['Nifal','N'], 'פיעל':['Piel','p'], 'פועל':['Pual','P'],
    'הפעיל':['Hifil','h'], 'הופעל':['Hofal','H'], 'התפעל':['Hitpael','t']};
  const tenses = {'עבר':'Vergangenheit', 'עתיד':'Zukunft', 'בינוני':'Partizip', 'בינוני פעול':'Passivpartizip',
    'ציווי':'Imperativ', 'מקור':'Infinitiv'};
  const categories = {'שם פרטי':'Eigenname', 'שם מקום':'Ortsname', 'שם ייחוס':'Herkunftsbezeichnung',
    'שם חיבור':'Werktitel', 'מספר':'Zahlwort', 'קיצור או ר"ת':'Abkürzung'};
  function analysis(label, code, root) {
    // Keep homonym numbers and editorial explanations in the original label.
    const phrase = label.includes('[צירוף מילים]');
    const lemma = phrase ? label.split(/\s+(?:\d|\(|\[)/)[0] : label.match(/^[א-ת][א-ת\u0591-\u05c7׳״'’"]*/u)?.[0] || '';
    const [stemKey, tenseKey] = (label.match(/\[([^\]]+)\]/)?.[1] || '')
      .normalize('NFD').replace(/[\u0591-\u05c7]/g,'').split(/,\s*/);
    const stem = stems[stemKey], tense = tenses[tenseKey], category = phrase ? 'Wortgruppe' : categories[stemKey];
    const features = {lemma:[lemma]};
    if (category) features.pos = [category];
    if (stem) {
      features.pos = ['Verb'];
      features.stem = [stem[0]];
      if (tense) features.tense = [tense];
    }
    return {lemma, code, root:root?.split(/\s+-\s+/)[0], rootEntry:root, features,
      morph:stem ? 'HV' + stem[1] : '', description:[category || stem?.[0], tense || tenseKey].filter(Boolean).join(' · ')};
  }

  function gemaraEntry(book, address, index, word) {
    if (!bavli.has(book.title)) return;
    const data = window.GEMARA_CARDS?.[book.title];
    if (!data || data.title !== book.title || data.textHash !== book.textHash) return;
    const hit = data.readings[data.units[address]?.[index]];
    if (!hit || hit[0] !== pointed(word).replace(/[״"]+$/u, '')) return;
    const extra = data.sourceReviews;
    const review = data.verbReviews?.[address]?.[index] ??
      extra?.readings[extra.units[address]?.[index]];
    return review && review[0] === hit[0] ? review : hit;
  }

  // Geklärte Bestimmung an die Stelle der unsicheren setzen; Bedeutung über die neue, sonst über die alte Grundform
  function clarified(option, fx, form) {
    const [lemma, morph, source, gloss0, role, note, subject] = option, of = (l, m) => window.bavliGloss ? window.bavliGloss(form, l, m, gloss0, note) : gloss0;
    const next = of(fx.lemma, fx.morph), pos = m => m.slice(1).split('/').filter(x => x[0] !== 'S').pop()?.[0];
    return [fx.lemma, fx.morph, source, next === gloss0 ? of(lemma, morph) : next, pos(morph) === pos(fx.morph) ? role : '',
      [note, 'Bisher: ' + lemma + ' ' + morph].filter(Boolean).join(' · '), subject];
  }

  function rabbahEntry(book, address, index, word) {
    const data = window.MIDRASH_RABBAH_CONTEXT?.[book.title];
    if (!word || !data || data.title !== book.title || data.textHash !== book.textHash) return;
    const entry = data.units[address]?.[index];
    if (entry && entry[0].normalize('NFD') === word.normalize('NFD')) return entry;
  }

  function rabbahBadge(entry) {
    return 'Midrasch Rabba · KI-Einzelprüfung' + (entry[5] === 'unsicher' ? ' · unsicher' : ' im Satz');
  }

  function rabbahCard(form, entry) {
    const [, lemma, morph, role, gloss, , note, source, subject] = entry;
    const language = morph.startsWith('A') ? 'Aramäisch' : 'Hebräisch';
    // The TSV lists prefixes before the head. Pronominal suffixes have no lemma slot.
    const head = lemma.split('/').at(-1);
    const grammar = window.Morph?.decode(morph, lemma).segs.map(s => {
      if (s.pos === 'Bejahungspartikel' && (head === 'יש' || head === 'אית')) return 'Existenzpartikel';
      return [s.pos, s.stem, s.tense, s.info].filter(Boolean).join(' · ');
    }).join(' + ');
    const clitic = subject !== '-' && 'Subjektklitikon · ' + (window.Morph?.segment('Sp' + subject, 'A').info || subject);
    const description = [language, grammar || morph, clitic, role].filter(Boolean).join(' · ');
    const analysis = {lemma, morph, gloss, description, method:'grammar', corpus:'midrash-rabbah',
      head,
      note:source === '-' ? note : note + ' · ' + source, dictionaries:[]};
    // A contextual reading never inherits an Academy code or a comparison link.
    const label = form.maagarim?.scope === 'form' ? 'Maʾagarim · Formvergleich' : 'Maʾagarim · Stellenzuordnung';
    const alternatives = form.analyses.map(a => ({...a,
      description:[a.academy ? label : 'Formvorschlag', a.description].filter(Boolean).join(' · ')}));
    return {...form, status:entry[5] === 'unsicher' ? 'partial' : 'candidate',
      badge:rabbahBadge(entry), analyses:[analysis, ...alternatives]};
  }

  function jerusalemEntry(book, address, index, word) {
    const data = window.YERUSHALMI_CONTEXT?.[book.title];
    if (!data || data.title !== book.title || data.textHash !== book.textHash || !word) return;
    const hit = data.readings[data.units[address]?.[index]];
    if (hit && hit[0] === pointed(word)) return hit;
  }

  function jerusalemBadge(status) {
    return 'Jeruschalmi · ' + (status === 'Formbeleg' ? 'Vorschlag mit Formbeleg' :
      status === 'Formvergleich' ? 'Formvergleich' :
      status === 'Nachprüfen' ? 'Vorschlag zur Nachprüfung' : 'Kontextvorschlag');
  }

  // Compare heads only after the pointed token and its position have matched.
  // A local head may omit all pointing or retain just the shin/sin dot.
  function sameJerusalemHead(local, academy) {
    const head = pointed(local), other = pointed(academy);
    if (head === other) return true;
    const bare = other.replace(/[\u05b0-\u05bc\u05c7]/gu, '');
    if (head === bare || head === bare.replace(/[\u05c1\u05c2]/gu, '')) return true;
    // gleiche Grundform, nur anders zitiert: ה statt י am Ende (הנה / הני, Maʾagarim zitiert so) oder Voll-/Mangelschreibung (חייב / חיב) –
    // erst ab drei Buchstaben, damit kurze Wörter getrennt bleiben (עד ≠ עוד); die Grammatik muss ohnehin passen
    const c = x => String(x || '').normalize('NFD').replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, ch => 'כמנפצ'['ךםןףץ'.indexOf(ch)]);
    const sd = x => (String(x || '').normalize('NFD').match(/ש[\u0591-\u05c0\u05c3-\u05c7]*[\u05c1\u05c2]/g) || []).map(m => m.slice(-1)).join('');
    if (sd(local) && sd(academy) && sd(local) !== sd(academy)) return false; // שׂער ≠ שׁער
    const a = c(local), b = c(academy); if (!a || !b) return false;
    if (a.length >= 3 && a.slice(0, -1) === b.slice(0, -1) && /[הי]$/.test(a) && /[הי]$/.test(b)) return true;
    const df = x => x.replace(/[וי]/g, '');
    return Math.min(a.length, b.length) >= 3 && df(a) === df(b);
  }

  // The local descriptions use both traditional and modern German verb labels.
  const jerusalemTenses = {
    Vergangenheit:/\bPerfekt\b/, Zukunft:/\bImperfekt\b/, Imperativ:/\bImperativ\b/,
    Infinitiv:/\bInfinitiv(?:us)?\b/, Partizip:/\bPartizip\b/, Passivpartizip:/Passivpartizip|Partizip passiv|passives Partizip/i
  };
  function compatibleJerusalemGrammar(entry, description, label) {
    if (/\boder\b|\?/.test(description)) return false;
    if (description.includes('Aram.') && !label.includes('[ארמית]')) return false;
    const grammar = description.replace(/[‘ʿ]/gu, '').replace('Grundstamm', 'Qal');
    const stem = grammar.match(/\b(Qal|Nifal|Piel|Pual|Hifil|Hofal|Hitpael)\b/)?.[1];
    const {features} = entry;
    if (features.stem) {
      const tense = features.tense?.[0];
      return stem === features.stem[0] && (!tense || jerusalemTenses[tense]?.test(grammar));
    }
    if (stem || /\b(Verb|Infinitiv(?:us)?|Imperativ|Partizip|Perfekt|Imperfekt)\b/.test(grammar)) return false;
    if (features.pos) {
      const category = features.pos[0];
      if (category === 'Herkunftsbezeichnung') return /Gentilizium|Herkunftsbezeichnung/.test(grammar);
      if (category === 'Ortsname') return /Ortsname|Eigenname/.test(grammar);
      return grammar.includes(category);
    }
    return !entry.description;
  }

  // The reader has already fingerprinted the segment. Never transfer evidence
  // on the basis of an unpointed word or a parallel edition.
  function card(book, record, example, rel, word, location) {
    const form = baseCard(book, record, example, rel, word, location);
    if (location && titles.has(book.title)) {
      const entry = rabbahEntry(book, location[0], location[1], word);
      if (entry) return rabbahCard(form, entry);
    }
    if (location && jerusalem.test(book.title)) {
      const entry = jerusalemEntry(book, location[0], location[1], word);
      if (!entry) return form;
      const [, lemma, description, gloss, status, explanation, source] = entry;
      const dictionaries = form.analyses.find(a => a.lemma === lemma)?.dictionaries || [];
      const proposal = {lemma, description, gloss, method:'grammar', dictionaries, jerusalem:{lemma, title:book.title, rel},
        note:[explanation, source].filter(Boolean).join(' · ')};
      const hints = new Set([...(form.hints || []), form.unknown].filter(Boolean));
      const existing = form.analyses.filter(a => a.academy);
      const [academy] = existing;
      const reading = record && book.readings[record[1]];
      // Only a single direct reading qualifies. A comparison from another
      // passage or one component of a compound must not acquire this gloss.
      const merge = existing.length === 1 && !example && reading && record[0] === location[1] &&
        book.units[location[0]]?.[2].some(row => row[0] === record[0] && row[4] === record[4]) &&
        reading[1].length === 1 && !reading[2] && !reading[3] &&
        sameJerusalemHead(lemma, academy.lemma) &&
        compatibleJerusalemGrammar(academy, description, reading[1][0][0]);
      const analyses = merge
        ? [{...academy, ...proposal, head:academy.lemma, cardEntry:academy}]
        : [proposal, ...existing];
      if (!merge && existing.length) hints.add('Der Maʾagarim-Eintrag ist separat aufgeführt.');
      return {...form, status:status === 'Nachprüfen' ? 'partial' : 'candidate',
        badge:jerusalemBadge(status), hints:[...hints], analyses};
    }
    if (!location || !word || !bavli.has(book.title)) return form;
    const hit = gemaraEntry(book,location[0],location[1],word);
    if (!hit) return form;
    const [, status, options0, pages] = hit;
    // Safran-Formabgleich (tools/talmud-index/harmonize.cjs): eindeutige Abweichung bei gleicher punktierter Form vereinheitlicht
    const hz = window.TALMUD_HARMONIZE?.[book.title]?.[location[0] + '#' + location[1]];
    const options1 = hz && options0[0] ? [[hz[0], hz[1], ...options0[0].slice(2, 5), [options0[0][5], hz[2]].filter(Boolean).join(' · '), options0[0][6]], ...options0.slice(1)] : options0;
    const label = window.GEMARA_CARDS[book.title].labels[status];
    // Unsichere Bestimmungen, nach der punktierten Form geklärt (tools/bavli-formen/build.cjs)
    const fx = !hz && options1[0] && window.bavliForm?.(hit[0], options1[0][0], options1[0][1], label);
    const options = !fx?.changed ? options1 : [clarified(options1[0], fx, hit[0]),
      ...options1.slice(1).filter(o => o[0] !== fx.lemma || o[1] !== fx.morph)];
    const badge = fx ? fx.label : label;
    if (!options.length) return {...form, badge};

    const existing = form.analyses.filter(a => a.academy);
    const proposals = options.map(([lemma,morph,source,gloss0,role,note,subject]) => {
      const gloss = fx?.gloss && lemma === fx.lemma && morph === fx.morph ? fx.gloss : window.bavliGloss ? window.bavliGloss(hit[0], lemma, morph, gloss0, note) : gloss0; // berichtigte Bedeutungen: tools/bavli-glossen
      const language = {H:'Hebräisch',A:'Babylonisches Aramäisch'}[morph[0]];
      const decoded = morph && window.BavliMorph && window.Morph
        ? window.BavliMorph.describe({lemma,morph}, window.Morph).map(s => s.label).join(' + ') : '';
      const person = subject && window.Morph?.segment('Sp' + subject,'A').info;
      const details = [language, decoded || morph, subject && 'Subjektklitikon · ' + (person || subject), role].filter(Boolean);
      const extra = [note, source, pages && 'Formvergleich · Siegal S. ' + pages].filter(Boolean);
      const head = window.BavliMorph?.headLemma({lemma,morph}) || lemma.split('/').at(-1);
      const dictionaries = form.analyses.find(a => a.lemma === head)?.dictionaries || [];
      return {lemma, morph, gloss, description:details.join(' · ') || 'Mögliche Grundform',
        note:extra.join(' · '), dictionaries, method:'grammar', gemara:badge};
    });
    const hints = new Set([...(form.hints || []),form.unknown].filter(Boolean));
    if (existing.length && !example) hints.add('Der Stellenbeleg bei Maʾagarim bleibt separat erhalten.');
    return {...form, badge, status:status.endsWith('-partial') && !options[0][3] ? 'partial' :
        options.length > 1 ? 'ambiguous' : 'candidate',
      hints:[...hints], analyses:[...proposals,...existing]};
  }

  function baseCard(book, record, example, rel, word, location) {
    const [corpus] = collection(book.title);
    if (!record && !example) return withSuggestion({status:'unresolved', analyses:[]}, word, corpus, 'open', book, location);
    const [reading, passage, position, id] = record ? record.slice(1) : example;
    const [work, mm, witness] = book.passages[passage];
    const [target, items, source, rule] = book.readings[reading];
    const tractate = jerusalem.exec(book.title)?.[1];
    const title = tractate ? 'Jeruschalmi ' + tractate : example?.[5] || book.title;
    const url = new URL('https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx');
    url.search = new URLSearchParams({mishibbur:work, mm15:mm, mismilla:position});
    const hints = [title, witness || (tractate ? 'Handschrift Leiden' : '')].filter(Boolean);
    if (example) hints.push('Zuordnung offen. Dieselbe punktierte Form hat an ' + example[4] + ' anderen Stellen diesen Eintrag.');
    if (source && !example) hints.push('Wortform bei Ma’agarim · ' + source);
    if (rule === 'pronoun') hints.push(target === 'בו' ? 'Abweichende Lesart · בו (in ihm) gegenüber בה (in ihr)' : 'Abweichende Lesart · בה (in ihr) gegenüber בו (in ihm)');
    else if (!example && (gapNotes[rule] || source)) hints.push(gapNotes[rule] || 'Schreibvariante im Kontext');
    const analyses = items.filter(([,code]) => Number(code) > 0).map(item => analysis(...item)).filter(a => a.lemma);
    const maagarim = {scope:example ? 'form' : 'place', analyses:items.map(([label,,root]) => root ? label + ' · ' + root : label),
      links:[{url:url.href, title:(example ? 'Vergleichsbeleg ' : 'Wortbeleg ') + id}]};
    for (const a of analyses) a.academy = {code:a.code, root:a.rootEntry, corpus, rel, title:book.title};
    const form = {analyses, maagarim, hints, unknown:notes[rule], status:analyses.length ? 'candidate' : 'unresolved',
      badge:example ? 'Mögliche Grundform · Vergleichsbeleg' : notes[rule] ? 'Ma’agarim · ohne Lemmabestimmung'
        : rule === 'pronoun' ? 'Abweichende Lesart' : source ? 'Maschineller Vorschlag · abweichende Wortform' : 'Maschineller Vorschlag'};
    return notes[rule] ? withSuggestion(form, word, corpus, rule, book, location) : form;
  }

  // Reader and concordance share word boundaries, exclusions and the passage fingerprint.
  function checkedTokens(txt, unit, scroll = false) {
    const walker = document.createTreeWalker(txt, NodeFilter.SHOW_TEXT);
    const tokens = scroll ? scrollTokens(walker) : [];
    if (!scroll) for (let node; (node = walker.nextNode());) {
      if (node.parentElement?.closest('small,sup,.note,.footnote')) continue;
      for (const m of node.data.matchAll(/[א-ת][א-ת\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7'’׳״"]*/gu)) {
        const key = m[0].normalize('NFD').replace(/[\u0591-\u05c7]/gu, '').replace(/[׳’]/gu, "'").replace(/״/gu, '"');
        tokens.push({node, offset: m.index, word: m[0], key});
      }
    }
    if (tokens.length !== unit[0]) return null;
    if (unit[1] == null) return tokens; // Talmud-Index: Segment ohne Maʾagarim-Prüfwert, nur Wortzahl geprüft
    let hash = 2166136261;
    for (const ch of tokens.map(t => t.key).join(' ')) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    return (hash >>> 0) === unit[1] ? tokens : null;
  }

  function contextReader(catalog, readSource) {
    const bare = k => String(k).replace(/["'״׳]+$/, ''); // schließendes Anführungszeichen am Wort (וְהַטַּף״) gehört nicht zur Form
    // One library read per work in a batch. Keep only the recent passages on this card.
    const pending = new Map(), passages = new Map();
    async function words(hit) {
      const [book, ...address] = catalog.units[hit.unit];
      const check = catalog.checks[hit.unit];
      // Passt eine Fassung nicht (Prüfwert), die nächste versuchen
      for (let n = 0, last = null; n < 3; n++) {
        const id = book + '|' + n;
        if (!pending.has(id)) pending.set(id, Promise.resolve().then(() => readSource(hit, n)).finally(() => pending.delete(id)));
        const doc = await pending.get(id);
        if (!doc || doc === last) return null;
        last = doc;
        if (doc.entry?.kind !== 'he' || doc.entry.title !== catalog.books[book].title) continue;
        const html = address.reduce((node, part) => node?.[part], doc.text);
        if (typeof html !== 'string') continue;
        // Parse in an inert template. Only escaped words reach the card.
        const template = document.createElement('template');
        template.innerHTML = html;
        const tokens = checkedTokens(template.content, check, catalog.books[book].corpus === 'qumran');
        if (tokens) return tokens.map(({word, key}) => ({word, key}));
      }
      return null;
    }
    return async function context(hit, radius = 4) {
      if (!catalog.checks?.[hit.unit]) return null;
      if (!passages.has(hit.unit)) {
        if (passages.size >= 200) passages.delete(passages.keys().next().value);
        passages.set(hit.unit, words(hit).catch(() => null));
      }
      const tokens = await passages.get(hit.unit);
      const i = hit.token, start = catalog.checks[hit.unit][2] || 0;
      if (i < start || !tokens?.[i] || !hit.targetForms.some(f => bare(f) === bare(tokens[i].key))) return null;
      const a = Math.max(start, i - radius), b = Math.min(tokens.length, i + radius + 1);
      const he = tokens.slice(a, b).map(({word}, j) => ({t:word, on:a + j === i}));
      return {he, de:[], before:a > start, after:b < tokens.length, at:{address:catalog.units[hit.unit].slice(1), token:i, from:a, to:b, count:tokens.length}};
    };
  }

  // The ETCBC reader splits prefixes from stems. Preserve those spans
  // inside a single Academy word and keep the fragment's label out of it.
  function scrollTokens(walker) {
    const groups = [];
    let current;
    for (let node; (node = walker.nextNode());) {
      if (node.parentElement?.closest('b,small,sup,.note,.footnote')) continue;
      for (const m of node.data.matchAll(/[\s־]+|[^\s־]+/gu)) {
        if (/^[\s־]/u.test(m[0])) { current = null; continue; }
        if (!current) {
          current = {node, offset:m.index, key:'', word:''};
          groups.push(current);
        }
        current.word += m[0];
        current.key += m[0].normalize('NFD').replace(/[\u0591-\u05c7]/gu,'').replace(/[׳’]/gu,"'").replace(/״/gu,'"');
        current.endNode = node;
        current.end = m.index + m[0].length;
      }
    }
    return groups.filter(t=>/[א-ת]/u.test(t.key));
  }

  function bindScroll(book, records, tokens, cards, rel) {
    // Work backwards so splitting a text node keeps the earlier offsets valid.
    for (let j = records.length - 1; j >= 0; j--) {
      const row = records[j];
      const {node,offset,endNode,end} = tokens[row[0]];
      const first = node.parentElement.closest('.wq'), last = endNode.parentElement.closest('.wq');
      const range = document.createRange();
      if (first && !offset) range.setStartBefore(first);
      else range.setStart(node,offset);
      if (last && end === endNode.length) range.setEndAfter(last);
      else range.setEnd(endNode,end);
      const button = document.createElement('span');
      button.className = 'mhw rabbah-word';
      button.dataset.ti = row[0];
      button.tabIndex = 0;
      button.setAttribute('role','button');
      button.setAttribute('aria-haspopup','dialog');
      button.title = notes[book.readings[row[1]][3]] || 'Ma’agarim-Wortbeleg';
      button.append(range.extractContents());
      range.insertNode(button);
      cards.bindAcademy(button, () => card(book,row,null,rel,tokens[row[0]].word));
    }
  }

  function decorate(root, docs, path, cards) {
    const ready = new Map(docs.filter(d => editions.has(d)).map(d => [d.entry.rel, editions.get(d)]));
    if (!ready.size) return;
    for (const cell of root.querySelectorAll('.cell[data-rel]')) {
      const book = ready.get(cell.dataset.rel), txt = cell.querySelector('.txt');
      if (!book || !txt || txt.dataset.rabbahReady) continue;
      const label = cell.closest('.row')?.dataset.l;
      const parts = label ? label.split(':') : [];
      if (parts.some(p => !/^[1-9]\d*$/.test(p))) continue;
      const address = JSON.stringify(path.concat(parts.map(p => Number(p) - 1)));
      const unit = book.units[address];
      if (!unit) continue;
      const tokens = checkedTokens(txt, unit, book.scroll);
      if (!tokens || unit[2].some(([i, r]) => tokens[i]?.key !== book.readings[r][0])) continue;
      txt.dataset.rabbahReady = '1';
      if (book.scroll) {
        bindScroll(book,unit[2],tokens,cards,cell.dataset.rel);
        continue;
      }
      const evidence = new Map(unit[2].map(r => [r[0], r]));
      // The reader can hide vowels. Resolve the original token on demand, with
      // the same fingerprint check, before consulting a pointed dictionary.
      let original;
      function sourceWord(i, word) {
        if (/[\u05b0-\u05bc\u05c7]/u.test(word)) return word;
        if (!original) {
          const doc = docs.find(d => d.entry.rel === cell.dataset.rel);
          const html = path.concat(parts.map(p => Number(p) - 1)).reduce((x, k) => x?.[k], doc?.text);
          if (typeof html !== 'string') return;
          const template = document.createElement('template');
          template.innerHTML = html;
          original = checkedTokens(template.content, unit) || [];
        }
        return original[i]?.word;
      }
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
        const button = el('span', word);
        button.className = 'mhw rabbah-word';
        button.dataset.ti = i;
        button.tabIndex = 0;
        button.setAttribute('role','button');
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
        const supplement = window.GEMARA_CARDS?.[book.title]?.units[address]?.[i];
        const rabbah = window.MIDRASH_RABBAH_CONTEXT?.[book.title]?.units[address]?.[i];
        if (rabbah && rabbahEntry(book, address, i, sourceWord(i, word))) button.title = rabbahBadge(rabbah);
        const jerusalemId = window.YERUSHALMI_CONTEXT?.[book.title]?.units[address]?.[i];
        if (jerusalemId) {
          const entry = jerusalemEntry(book, address, i, sourceWord(i, word));
          if (entry) button.title = jerusalemBadge(entry[4]);
        }
        if (supplement) {
          const hit = gemaraEntry(book,address,i,sourceWord(i,word) || '');
          if (hit) button.title = window.GEMARA_CARDS[book.title].labels[hit[1]];
        }
        cards.bindAcademy(button, () => {
          if (!supplement && !jerusalemId && !rabbah && (example || record && !notes[book.readings[record[1]][3]])) {
            return card(book, record, example, cell.dataset.rel);
          }
          const source = sourceWord(i, word);
          const key = source?.normalize('NFD');
          const other = !record && (book.formExamples?.[key] || book.crossWorkExamples?.[key]);
          return card(book, record, other, cell.dataset.rel, source, [address, i]);
        });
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
  // Load just the slices for the selected Academy entry and its attested root.
  // The key is the Academy ID, so homographs do not merge on consonants.
  const names = {'mishneh-torah':'Mischne Tora', yerushalmi:'Jeruschalmi', bavli:'Bavli', 'midrash-rabbah':'Midrasch Rabba',
    'halakhic-midrash':'Halachische Midraschim', 'aggadic-midrash':'Aggadische Midraschim',
    'minor-tractates':'Kleine Traktate', 'other-hebrew':'Ben Sira, Kusari und Sefer Jezira',
    supplement:'Haggada, Halachot Gedolot und Megillat Taʾanit', qumran:'Schriftrollen und Damaskusschrift'};
  async function concordance(source, lazy, readSource) {
    const get = key => lazy('maagarim-index/' + key + '.js', () => window.MAAGARIM_INDEX?.[key]);
    const catalog = await get('catalog');
    const codes = new Set([source.code, ...(catalog.roots[source.root] || [])]);
    const keys = new Set([...codes].map(code => Number(code) % catalog.chunks));
    await Promise.all([...keys].map(get));
    const rows = [], rootRows = [];
    for (const code of codes) {
      for (const [label, forms] of window.MAAGARIM_INDEX[Number(code) % catalog.chunks][code] || []) {
        const {lemma, features} = analysis(label,code);
        for (const [form, packed] of Object.entries(forms)) {
          const grouped = new Map();
          for (let i=0; i<packed.length; i+=2) {
            const unit = packed[i], token = packed[i+1];
            const [book,...address] = catalog.units[unit];
            const {title,corpus} = catalog.books[book];
            const first = address.findIndex(Number.isInteger);
            const split = Math.min(address.length-1, first+1);
            const hit = {id:'academy-'+unit+'-'+token, unit, token, corpus, title, version:corpus==='qumran' ? scrollEdition : 'merged',
              rel:source.title===title ? source.rel : undefined, n:1, targetForms:[form],
              path:address.slice(0,split), label:address.slice(split).map(x=>x+1).join(':')};
            if (!grouped.has(corpus)) grouped.set(corpus,[]);
            grouped.get(corpus).push(hit);
          }
          for (const [corpus, hits] of grouped) {
            const row = {head:lemma, corpus, features, form, hits};
            if (code === source.code) rows.push(row);
            rootRows.push(row);
          }
        }
      }
    }
    return {rows,rootRows,root:source.root,books:booksOf(catalog),names,context:readSource && contextReader(catalog, readSource)};
  }
  function booksOf(catalog) {
    const books = {};
    for (const [corpus, name] of Object.entries(names)) {
      books[corpus] = catalog.books.filter(b => b.corpus===corpus).map(b => {
        const group = corpus==='bavli' ? (b.work < 80012 ? 'Seraim' : b.work < 80024 ? 'Moed' :
          b.work < 80031 ? 'Naschim' : b.work < 80041 ? 'Nesikin' : b.work < 80058 ? 'Kodaschim' : 'Toharot')
          : corpus==='mishneh-torah' ? (b.work===270000 ? 'Einleitung' : 'Buch ' + (b.work-270000)) : name;
        return {...b, group, name:b.title.replace(/^(Mishneh Torah, |Jerusalem Talmud )/,'')};
      }).sort((a,b) => a.work-b.work || a.section-b.section || a.title.localeCompare(b.title));
    }
    return books;
  }
  // Talmud-Index (tools/talmud-index): alle bestimmten Wortstellen in Bavli und Jeruschalmi zu einer Grundform,
  // mit Code, Form und Herkunftsstufe; ersetzt in der Wortkarte die Maʾagarim-Belege dieser beiden Korpora.
  const tokenKey = w => String(w || '').normalize('NFD').replace(/[\u0591-\u05c7]/gu, '').replace(/[׳’]/gu, "'").replace(/״/gu, '"'); // wie checkedTokens
  const foldKey = h => String(h || '').normalize('NFD').replace(/[^\u05d0-\u05ea]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
  const TIERS = ['Maʾagarim bestätigt', 'KI im Satz', 'maschinell übertragen', 'unsicher'];
  let talmudCat = null;
  const unpack = str => { let v = 0; return str ? str.split(',').map(d => (v += parseInt(d, 36))) : []; };
  async function talmudConcordance(heads, lazy, readSource) {
    const get = key => lazy('talmud-index/' + key + '.js', () => window.TALMUD_INDEX?.[key]);
    const [cat, acat] = await Promise.all([get('catalog'), lazy('maagarim-index/catalog.js', () => window.MAAGARIM_INDEX?.catalog)]);
    ensureTalmud(cat); const byFold = new Map(); cat.lemmas.forEach(([l], i) => { const k = foldKey(l); if (!byFold.has(k)) byFold.set(k, []); byFold.get(k).push(i); });
    const ids = [...new Set(heads.flatMap(h => talmudCat.byFold.get(foldKey(h)) || []))];
    const chunks = await Promise.all([...new Set(ids.map(i => i % cat.lch))].map(n => get('l' + n).then(c => [n, c])));
    const C = new Map(chunks), rows = [], Morph = window.Morph, BM = window.BavliMorph;
    for (const li of ids) {
      const [lemma, lang] = cat.lemmas[li]; let nth = 0; // laufende Nummer der Stelle in l<n>.js, für die Wiedergaben (talmud-wiedergaben/)
      for (const [form, ci, packed] of C.get(li % cat.lch)?.[li] || []) {
        const [code, subj] = String(cat.codes[ci]).split('~'), f = {lemma:[lemma + (lang === 'A' ? ' (aram.)' : '')]};
        if (code && Morph) { const d = Morph.decode(code, '1'), sg = d.segs[BM ? BM.mainIndex(code) : d.main] || d.segs[d.main] || {};
          if (sg.pos) f.pos = [sg.pos]; if (sg.stem) f.stem = [sg.stem]; if (sg.tense) f.tense = [sg.tense];
          const info = sg.info || ''; for (const [k, re] of [['person', /[123]\. Pers\./], ['gender', /m\.|f\.|c\./], ['number', /Sg\.|Pl\.|Du\./], ['state', /absolut|constructus|bestimmt/]]) { const m = info.match(re); if (m) f[k] = [m[0]]; } }
        if (subj) { f.person = [subj[0] + '. Pers.']; f.gender = [{m:'m.', f:'f.', c:'c.'}[subj[1]]]; f.number = [{s:'Sg.', p:'Pl.'}[subj[2]]]; } // Subjektklitikon bestimmt die Person
        const byTier = new Map();
        for (const p of unpack(packed)) { const tier = p & 3, pos = p >> 2, seg = pos >> 12, token = pos & 4095, s0 = cat.segs[seg], b = cat.books[s0[0]];
          const address = s0[1], first = address.findIndex(Number.isInteger), split = Math.min(address.length - 1, first + 1);
          if (!byTier.has(tier)) byTier.set(tier, []);
          byTier.get(tier).push(b.corpus === 'tosefta' // Tosefta wie in der Mischna-Karte: Ort der Wortkarten-Daten, Kontext und Reihenfolge von dort
            ? {id:'tal-' + p, loc:s0[4], token, corpus:'Tosefta', title:b.title, version:b.version, rel:b.rel, n:1, targetForms:[form], path:[address[0]], label:String(address[1] + 1)}
            : {id:'tal-' + p, li, nth, unit:seg, token, corpus:b.corpus, title:b.title, version:'merged', n:1, shown:form, targetForms:[tokenKey(form)], path:address.slice(0, split), label:address.slice(split).map(x => x + 1).join(':')}); nth++; }
        for (const [tier, hits] of byTier) {
          const byCorpus = new Map(); for (const h of hits) { if (!byCorpus.has(h.corpus)) byCorpus.set(h.corpus, []); byCorpus.get(h.corpus).push(h); }
          for (const [corpus, hs] of byCorpus) rows.push({head:lemma, corpus, features:{...f, source:[TIERS[tier]]}, form, hits:hs, morph:code, subj});
        }
      }
    }
    const all = booksOf(acat), books = {bavli:all.bavli, yerushalmi:all.yerushalmi};
    // Wiedergaben zu den Stellen laden (Bavli: Goldschmidt, Jeruschalmi: Guggenheimer): hit.tr = Wortlaut
    let wording = null;
    const renderings = () => wording ||= Promise.all([...new Set(ids.map(i => i % cat.lch))].map(n => lazy('talmud-wiedergaben/w' + n + '.js', () => window.TALMUD_WIEDERGABEN?.['w' + n]).then(w => [n, w]))).then(parts => {
      const W = new Map(parts), seqs = new Map(ids.map(li => { const e = W.get(li % cat.lch)?.[li]; return [li, e && {dict:e[0], seq:e[1].split(',')}]; }));
      for (const r of rows) for (const h of r.hits) { const e = seqs.get(h.li), k = e?.seq[h.nth]; if (k) h.tr = e.dict[parseInt(k, 36) - 1]; }
    }).catch(e => { wording = null; throw e; });
    return {rows, rootRows:rows, root:null, books, names:{bavli:names.bavli, yerushalmi:names.yerushalmi}, talmud:true, renderings,
      context:readSource && contextReader(talmudCat.ctx, readSource)};
  }
  function ensureTalmud(cat) {
    if (talmudCat) return talmudCat;
    const byFold = new Map(); cat.lemmas.forEach(([l], i) => { const k = foldKey(l); if (!byFold.has(k)) byFold.set(k, []); byFold.get(k).push(i); });
    return (talmudCat = {byFold, ctx:{units:cat.segs.map(s => [s[0], ...s[1]]), checks:cat.segs.map(s => [s[2], s[3]]), books:cat.books}});
  }
  // für die Grammatiksuche: Katalog, Grundformen nach Konsonanten, Kontextleser
  async function talmudSearchKit(lazy, readSource) {
    const cat = await lazy('talmud-index/catalog.js', () => window.TALMUD_INDEX?.catalog), T = ensureTalmud(cat);
    return {cat, byFold:T.byFold, fold:foldKey, tokenKey, unpack, tiers:TIERS, context:readSource ? contextReader(T.ctx, readSource) : null,
      chunk:key => lazy('talmud-index/' + key + '.js', () => window.TALMUD_INDEX?.[key])};
  }
  // Maʾagarim-Konkordanz und Talmud-Index zusammen: Bavli und Jeruschalmi aus dem Talmud-Index, alles andere aus Maʾagarim
  function mergeTalmud(a, t) {
    if (!t || !t.rows.length) return a; if (!a) return t;
    const keep = r => r.corpus !== 'bavli' && r.corpus !== 'yerushalmi';
    return {...a, talmud:true, renderings:t.renderings, rows:[...a.rows.filter(keep), ...t.rows], rootRows:a.rootRows.filter(keep), books:{...a.books, ...t.books}, names:{...a.names, ...t.names},
      context:hit => String(hit.id).startsWith('tal-') ? t.context?.(hit) : a.context?.(hit)};
  }
  return {load, decorate, card, analysis, concordance, talmudConcordance, mergeTalmud, talmudSearchKit, loadLexicon, suggestion, collection};
})();
