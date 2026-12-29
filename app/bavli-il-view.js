// Deutsche Übersetzung Wort für Wort unter dem Grundtext: Bavli (Goldschmidt, Pinner), Mechilta (Winter/Wünsche),
// Midrasch Rabba (Wünsche) und Apokryphen (Kautzsch unter dem griechischen Text nach Rahlfs); englisch: Jeruschalmi (Guggenheimer).
// Eigene Wortanker: nie mit Westminster-Wortnummern oder Strong-IDs mischen.
(function (g) {
  'use strict';
  const versions = ['goldschmidt', 'pinner', 'wuensche', 'kautzsch', 'guggenheimer'];
  // Traktate mit Goldschmidts Übersetzung und Wortzuordnung (Dateien bavli-goldschmidt/<Traktat>.js)
  const tractates = { Berakhot: 'Berachot', Shabbat: 'Schabbat', Eruvin: 'Eruwin', Pesachim: 'Pesachim', Yoma: 'Joma', Sukkah: 'Sukka', Beitzah: 'Beza', 'Rosh Hashanah': 'Rosch ha-Schana', Taanit: 'Taanit', Megillah: 'Megilla', 'Moed Katan': 'Moed Katan', Chagigah: 'Chagiga',
    Yevamot: 'Jebamot', Ketubot: 'Ketubbot', Nedarim: 'Nedarim', Nazir: 'Nasir', Sotah: 'Sota', Gittin: 'Gittin', Kiddushin: 'Qidduschin',
    'Bava Kamma': 'Baba Kamma', 'Bava Metzia': 'Baba Mezia', 'Bava Batra': 'Baba Batra', Sanhedrin: 'Sanhedrin', Makkot: 'Makkot', Shevuot: 'Schewuot', 'Avodah Zarah': 'Awoda Sara', Horayot: 'Horajot',
    Zevachim: 'Sebachim', Menachot: 'Menachot', Chullin: 'Chullin', Bekhorot: 'Bechorot', Arakhin: 'Arachin', Temurah: 'Temura', Keritot: 'Keritot', Meilah: 'Meila', Tamid: 'Tamid', Niddah: 'Nidda' };
  // Mechilta: ein Werk mit Traktaten (Dateien mekhilta-wuensche/<Traktat>.js), „Seite“ = Kapitel
  const MEKHILTA = 'Mekhilta DeRabbi Yishmael', mekhilta = ['Pischa', 'Vayehi Beshalach', 'Shirah', 'Vayassa', 'Amalek', 'Bachodesh', 'Nezikin', 'Kaspa', 'Shabbata'];
  // Apokryphen, deren griechischer Text (Rahlfs) mit Kautzschs Übersetzung verbunden ist (Dateien kautzsch-il/<Titel>.js), „Seite“ = Kapitel
  const apocrypha = ['Das Buch Baruch', 'Der Brief Jeremias', 'Das dritte Buch der Makkabäer', 'Die Psalmen Salomos', 'Prayer of Manasseh', 'Makkabäer I', 'Makkabäer II', 'Makkabäer IV', 'Weisheit Salomos (Septuaginta)', 'Esdras I (Septuaginta)', 'Judit (Septuaginta)', 'Susanna (Septuaginta)', 'Bel und der Drache (Septuaginta)', 'Tobit (Septuaginta)', 'Ben Sira'];
  // Eigene Titel wegen abweichender Verszählung: Kautzschs Ausgabe verweist auf den griechischen Text, dort steht die Zuordnung
  const greekTitle = { 'The Wisdom of Solomon': 'Weisheit Salomos (Septuaginta)', 'Das dritte Buch Esra': 'Esdras I (Septuaginta)', 'Book of Judith': 'Judit (Septuaginta)', 'The Book of Susanna': 'Susanna (Septuaginta)', 'Book of Tobit': 'Tobit (Septuaginta)', 'Ben Sira (Kautzsch, Zusatz)': 'Ben Sira' };
  // Kautzschs Stücke ohne hebräisches Gegenstück: Kapitel des Zusatzes → griechisches Kapitel (52 = Vorwort)
  const SIRACH = [1, 4, 6, 7, 10, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 33, 34, 36, 33, 37, 38, 40, 42, 43, 44, 47, 48, 50, 52];
  // Griechische Fassungen, zu denen Safran Kautzschs Übersetzung hat; „Seite“ der zweiten Fassung mit Zusatz
  const RAHLFS = 'Septuaginta (Rahlfs)', THEODOTION = 'Septuaginta (Rahlfs, Theodotion)';
  const greekVersions = title => title === 'Susanna (Septuaginta)' || title === 'Bel und der Drache (Septuaginta)' ? { [THEODOTION]: '', [RAHLFS]: ' LXX' } : { [RAHLFS]: '' };
  // „Zusätze zu Daniel“ 2 = Bel nach der alten Septuaginta, 3 = nach Theodotion
  const greekTarget = (title, chapter) => title === 'Zusätze zu Daniel' ? (chapter === 2 || chapter === 3 ? ['Bel und der Drache (Septuaginta)', 1, chapter === 2 ? RAHLFS : THEODOTION] : null) : greekTitle[title] ? [greekTitle[title], title === 'Ben Sira (Kautzsch, Zusatz)' ? SIRACH[chapter - 1] : chapter, Object.keys(greekVersions(greekTitle[title]))[0]] : null;
  const ALIAS = { 'Makkabäer III': 'Das dritte Buch der Makkabäer' }; // Sammeltitel aus library-works.js
  // Midraschwerke ohne Traktate: Dateien midrasch-wuensche/<Werk>_<n>.js zu je 25 Kapiteln
  const midrash = { 'Bereshit Rabbah': 'Wünsche (1881)', 'Shemot Rabbah': 'Wünsche (1882)', 'Vayikra Rabbah': 'Wünsche (1884)' };
  // Jeruschalmi, Seder Seraim, mit Guggenheimers englischer Übersetzung (Dateien yerushalmi-guggenheimer/<Traktat>.js), „Seite“ = Kapitel:Halacha
  const JT = 'Jerusalem Talmud ', yerushalmi = ['Berakhot', 'Peah', 'Demai', 'Kilayim', 'Sheviit', 'Terumot', 'Maasrot', 'Maaser Sheni', 'Challah', 'Orlah', 'Bikkurim'];
  const jerusalem = title => typeof title === 'string' && title.startsWith(JT) && yerushalmi.includes(title.slice(JT.length)) ? title.slice(JT.length) : null;
  const file = title => title.replace(/[^A-Za-z]/g, '_');
  // [hebräisches Segment, „n[,n]:Text|…“] → Seiten im Format von bavli-il-data.js; bereits vorhandene Seiten (mit Pinner) gehen vor
  function expand(raw, title, base, version = 'goldschmidt') {
    const read = new Set(raw.read), pages = {};
    Object.entries(raw.pages).forEach(([page, rows]) => {
      const ready = base && base.pages[page]; if (ready && !read.has(page)) { pages[page] = ready; return; }
      let built;
      Object.defineProperty(pages, page, { enumerable: true, get() {
        if (built) return built;
        const he = [], groups = [];
        rows.forEach(([hebrew, german], ri) => {
          he.push(hebrew.split(' ').filter(Boolean).map((w, wi) => [`${page}:${ri + 1}/${wi + 1}`, w]));
          if (german) german.split('|').forEach(g => {
            const at = g.indexOf(':'), key = g.slice(0, at);
            groups.push({ he: key === '-' || key === '?' ? [] : key.split(',').map(n => n.split('/').length === 3 ? n.replace('/', ':').replace('.', ':') : n.includes('/') ? `${page}:${n}` : `${page}:${ri + 1}/${n}`), de: g.slice(at + 1), status: read.has(page) ? 'reviewed' : key === '?' ? 'uncertain' : 'machine', ...(version === 'kautzsch' ? { row: ri } : {}) }); // row: Zusätze bleiben in ihrem Vers
          });
        });
        return built = { he, [version]: groups, ...(ready ? { pinner: ready.pinner } : {}) };
      } });
    });
    return { title, pages, versions: base ? base.versions : { [version]: { label: { wuensche: 'Winter/Wünsche', kautzsch: 'Kautzsch', guggenheimer: 'Guggenheimer' }[version] || 'Goldschmidt' } } };
  }
  // Jeruschalmi: alle Halachot eines Kapitels als eine Seite, wie im Lesefenster (Zeilen „Halacha:Abschnitt“)
  function chapterPage(pages, chapter) {
    const he = [], labels = [], groups = [];
    const names = Object.keys(pages).filter(p => p.split(':')[0] === String(chapter)).sort((a, b) => a.split(':')[1] - b.split(':')[1]), start = {};
    names.reduce((n, p) => (start[p] = n) + pages[p].he.length, 0); // eine Übersetzung kann in der Nachbarhalacha stehen
    const move = a => { const m = /^(.*):(\d+)\/(\d+)$/.exec(a); return `${chapter}:${start[m[1]] + Number(m[2])}/${m[3]}`; };
    names.forEach(p => {
      pages[p].he.forEach((row, i) => { labels.push(p.split(':')[1] + ':' + (i + 1)); he.push(row.map(([a, w]) => [move(a), w])); });
      pages[p].guggenheimer.forEach(x => groups.push({ ...x, he: x.he.map(move) }));
    });
    return he.length ? { he, labels, guggenheimer: groups } : null;
  }
  function indexPage(page) {
    const order = new Map(page.he.flat().map(([a], i) => [a, i]));
    const byWord = new Map(), groups = [];
    versions.forEach(version => (page[version] || []).forEach((entry, i) => {
      const anchors = [...entry.he].sort((a, b) => order.get(a) - order.get(b));
      const group = { ...entry, version, key: version + ':' + i, anchors, first: anchors[0] };
      groups.push(group);
      anchors.forEach(a => { if (!byWord.has(a)) byWord.set(a, []); byWord.get(a).push(group); });
    }));
    return { groups, byWord };
  }
  const visible = (group, proposals) => group.status === 'reviewed' || proposals;
  const statusLabel = group => group.status === 'reviewed' ? (group.he.length ? 'Im Kontext geprüft' : 'Geprüfter Übersetzerzusatz') : group.status === 'machine' ? 'Maschineller Vorschlag · noch nicht im Kontext geprüft' : 'Zuordnung offen';
  const consonants = s => String(s).normalize('NFD').replace(/[^א-ת]/g, '');
  const greek = s => String(s).normalize('NFC').replace(/[^\p{Script=Greek}]/gu, '');
  // Eine Blattseite nach Zeilen: jede deutsche Wortgruppe steht bei der Zeile, in der ihr erstes hebräisches Wort steht
  // (Goldschmidt zieht manche Abschnitte in das Nachbarsegment); Gruppen ohne Gegenstück bleiben bei der vorigen.
  // Gruppen, die auf die Nachbarseite verweisen, stehen dort und nicht hier.
  function rowsOf(page, picks, name, near = []) {
    const here = a => !name || a.startsWith(name + ':');
    const rows = page.he.map(() => []), at = a => { const m = /:(\d+)\/(\d+)$/.exec(a); return [m[1] - 1, m[2] - 1]; };
    versions.filter(v => page[v] && picks.includes(v)).forEach(version => {
      const groups = [...near.flatMap((other, k) => (other?.[version] || []).map((g, i) => ({ g, i })).filter(({ g }) => g.he.length && g.he.every(here)).map(({ g, i }) => ({ ...g, order: [-2e6, -1e6, 1e6, 2e6][k] + i }))),
        ...page[version].map((g, order) => ({ ...g, order })).filter(g => g.he.every(here))].sort((x, y) => x.order - y.order); let last = null;
      const place = groups.map(g => g.he.length ? (last = [...g.he].map(at).sort((x, y) => x[0] - y[0] || x[1] - y[1])) : g.row != null && last?.[last.length - 1][0] !== g.row ? null : last);
      let next = null; for (let i = groups.length - 1; i >= 0; i--) { if (groups[i].he.length) next = place[i]; else if (!place[i] && (groups[i].row == null || next?.[0][0] === groups[i].row)) place[i] = next; }
      // Zusatz zwischen Wörtern, die auf Nachbarverse verweisen: beim nächsten Wort des eigenen Verses
      groups.forEach((g, i) => { for (let d = 1; !place[i] && g.row != null && d < 60; d++) place[i] = [groups[i - d], groups[i + d]].map((x, k) => x?.he.length && place[k ? i + d : i - d]).find(p => p && p[0][0] === g.row && p[p.length - 1][0] === g.row); });
      groups.forEach((g, i) => {
        const p = place[i]; if (!p) return;
        const row = g.he.length ? p[0][0] : p[p.length - 1][0], words = g.he.length ? p.filter(x => x[0] === row).map(x => x[1]) : [];
        rows[row].push({ version, order: g.order, de: g.de, status: g.status, note: g.note, words, after: g.he.length ? null : p[p.length - 1][1] });
      });
    });
    return rows;
  }
  // Zusammengehörige Wörter einer Zeile: [[erstes, letztes Wort, {Fassung: [Gruppen]}]]
  function blocks(count, groups) {
    const end = Array.from({ length: count }, (_, i) => i);
    const runs = groups.map(g => { if (!g.words.length) return null; let e = g.words[0]; while (g.words.includes(e + 1)) e++; end[g.words[0]] = Math.max(end[g.words[0]], e); return e; });
    const out = [];
    for (let a = 0; a < count;) { let b = end[a]; for (let i = a; i <= b; i++) b = Math.max(b, end[i]); out.push([a, b, {}]); a = b + 1; }
    const blockAt = i => out.find(([a, b]) => i >= a && i <= b);
    groups.forEach((g, k) => {
      const b = blockAt(g.words.length ? g.words[0] : g.after); if (!b) return;
      (b[2][g.version] ||= []).push(g);
      if (runs[k] != null) g.words.filter(i => i > runs[k]).forEach(i => { const c = blockAt(i); if (c && c !== b) ((c[2][g.version + ':weiter'] ||= []).push(g)); });
    });
    return out;
  }
  // Den angezeigten Text in Wörter (Leerraum-Grenzen) zerlegen; klickbare Wörter (.mhw, .w) und Fußnoten wandern unverändert mit.
  function split(txt) {
    const tokens = []; let current = null;
    const put = (node, chain) => {
      if (!current) { current = document.createElement('span'); current.className = 'gil-word'; tokens.push(current); }
      let parent = current;
      chain.forEach(el => { const last = parent.lastChild; if (last && last.gilFrom === el) parent = last; else { const copy = el.cloneNode(false); copy.gilFrom = el; parent.append(copy); parent = copy; } });
      parent.append(node);
    };
    const walk = (node, chain) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          for (const part of child.data.split(/(\s+)/)) { if (!part) continue; if (/^\s/.test(part)) current = null; else put(document.createTextNode(part), chain); }
        } else if (child.nodeType !== 1) continue;
        else if (child.matches('br')) { const last = current || tokens[tokens.length - 1]; if (last) last.append(child); current = null; } // Umbruch trennt Wörter
        else if (child.matches('.note, sup')) { if (!current) current = tokens[tokens.length - 1] || null; put(child, []); }
        else if (child.matches('.mhw, .w')) put(child, chain);
        else walk(child, [...chain, child]);
      }
    };
    walk(txt, []);
    return tokens;
  }
  function create(host) {
    const { $, esc, getView, chapterOf } = host, tr = s => (g.I18N ? g.I18N.t(s) : s);
    const stored = (key, first) => { try { const p = JSON.parse(localStorage.getItem(key) || 'null'); if (Array.isArray(p)) return versions.filter(v => p.includes(v)); } catch { /* egal */ } return [first]; };
    let generation = 0; const chosen = { bavliInterlinear: stored('bavliInterlinear', 'goldschmidt'), mekhiltaInterlinear: stored('mekhiltaInterlinear', 'wuensche'), midrashInterlinear: stored('midrashInterlinear', 'wuensche'), apocryphaInterlinear: stored('apocryphaInterlinear', 'kautzsch'), yerushalmiInterlinear: stored('yerushalmiInterlinear', 'guggenheimer') };
    const LABEL = { goldschmidt: 'Goldschmidt (1929)', pinner: 'Pinner (1842)', wuensche: 'Winter/Wünsche (1909)', kautzsch: 'Kautzsch (1900)', guggenheimer: 'Guggenheimer (1999–2015)' }, PIC = { goldschmidt: 'Goldschmidt', pinner: 'Pinner', wuensche: 'Wünsche', kautzsch: 'Kautzsch', guggenheimer: 'Guggenheimer' };
    const COLOR = { goldschmidt: 2, pinner: 7, wuensche: 2, kautzsch: 2, guggenheimer: 2 };
    const titleOf = view => { const t = view?.group?.title; return ALIAS[t] || t; }, title = () => titleOf(getView());
    const mek = () => title() === MEKHILTA, apo = () => apocrypha.includes(title()), mid = () => !!midrash[title()], jer = () => !!jerusalem(title()), KEY = () => jer() ? 'yerushalmiInterlinear' : mek() ? 'mekhiltaInterlinear' : mid() ? 'midrashInterlinear' : apo() ? 'apocryphaInterlinear' : 'bavliInterlinear', picksNow = () => chosen[KEY()];
    // Mechilta: Pfad [„Tractate Pischa“, Kapitel ab 0]
    const mekSection = view => { const p = view?.sections?.[view.idx]?.path || [], t = p.map(x => typeof x === 'string' && x.replace(/^Tractate /, '')).find(x => mekhilta.includes(x)), c = p.find(x => typeof x === 'number'); return t && c != null ? [t, String(c + 1)] : null; };
    const pageOf = view => { if (view?.group?.title === MEKHILTA) return mekSection(view)?.[1] || null;
      if (apocrypha.includes(titleOf(view)) || midrash[titleOf(view)]) { const p = view.sections?.[view.idx]?.path; return p?.length === 1 && Number.isInteger(p[0]) ? String(p[0] + 1) : null; }
      const s = view?.sections?.[view.idx], p = s && chapterOf(s); if (jerusalem(titleOf(view))) return /^\d+$/.test(p || '') ? p : null;
      return /^\d+[ab]$/.test(p || '') ? p : null; };
    const label = v => v === 'wuensche' && midrash[title()] || LABEL[v];
    const active = () => (mek() || mid() || apo() || jer() || !!tractates[title()]) && !!pageOf(getView());
    const withPinner = (t, page) => t === 'Berakhot' && /^(?:[2-9]|10)[ab]$/.test(page);
    const available = () => jer() ? ['guggenheimer'] : mek() || mid() ? ['wuensche'] : apo() ? ['kautzsch'] : versions.filter(v => v === 'goldschmidt' || v === 'pinner' && withPinner(title(), pageOf(getView())));
    async function load(t, page) {
      if (t === MEKHILTA) {
        const part = mekSection(getView())?.[0]; if (!part) return null; const name = file(part);
        const pages = expand(await host.load('mekhilta-wuensche/' + name + '.js', () => g.WUENSCHE_IL && g.WUENSCHE_IL[name]), t, null, 'wuensche').pages;
        return pages[page] && { page: pages[page], near: [-2, -1, 1, 2].map(d => pages[page * 1 + d]) };
      }
      if (midrash[t]) {
        const name = file(t) + '_' + Math.ceil(page / 25), pages = expand(await host.load('midrasch-wuensche/' + name + '.js', () => g.WUENSCHE_IL && g.WUENSCHE_IL[name]), t, null, 'wuensche').pages;
        return pages[page] && { page: pages[page], near: [] };
      }
      if (jerusalem(t)) {
        const name = jerusalem(t).replace(/ /g, '_'), pages = expand(await host.load('yerushalmi-guggenheimer/' + name + '.js', () => g.GUGGENHEIMER_IL && g.GUGGENHEIMER_IL[name]), t, null, 'guggenheimer').pages;
        const whole = chapterPage(pages, page); return whole && { page: whole, near: [] };
      }
      const name = file(t);
      if (apocrypha.includes(t)) {
        const pages = expand(await host.load('kautzsch-il/' + name + '.js', () => g.KAUTZSCH_IL && g.KAUTZSCH_IL[name]), t, null, 'kautzsch').pages;
        return pages[page] && { page: pages[page], near: [], versions: Object.fromEntries(Object.entries(greekVersions(t)).map(([v, suffix]) => [v, pages[page + suffix]])), suffix: greekVersions(t) };
      }
      const [raw, base] = await Promise.all([host.load('bavli-goldschmidt/' + name + '.js', () => g.GOLDSCHMIDT_IL && g.GOLDSCHMIDT_IL[name]),
        withPinner(t, page) ? host.load('bavli-il-data.js', () => g.BAVLI_IL) : null,
        host.load('mishnah-german-case.js', () => g.MISHNAH_GERMAN_CAPITALISED).catch(() => null)]);
      const pages = expand(raw, t, base).pages, names = Object.keys(pages), at = names.indexOf(page);
      return pages[page] && { page: pages[page], near: [-2, -1, 1, 2].map(d => pages[names[at + d]]) };
    }
    function render(txt, words, groups, row) {
      const frag = document.createDocumentFragment(), shown = versions.filter(v => groups.some(x => x.version === v));
      blocks(words.length, groups).forEach(([a, b, by]) => {
        const block = document.createElement('span'), he = document.createElement('span'); block.className = 'gil-block'; he.className = 'gil-he';
        for (let i = a; i <= b; i++) { words[i].dataset.gil = row + '/' + i; if (i > a) he.append(' '); he.append(words[i]); }
        block.append(he);
        shown.forEach(version => {
          const line = document.createElement('span'); line.className = 'gil-de gil-' + version; line.lang = version === 'guggenheimer' ? 'en' : 'de'; line.dir = 'ltr';
          let prev = null;
          // Aufeinanderfolgende Wörter ohne Gegenstück stehen als eine Gruppe
          const pieces = (by[version] || []).sort((x, y) => x.order - y.order).reduce((all, x) => {
            const last = all[all.length - 1];
            if (last && !last.words.length && !x.words.length && last.status === x.status && x.order === last.end + 1) { last.de += ' ' + x.de; last.end = x.order; } else all.push({ ...x, end: x.order });
            return all;
          }, []);
          pieces.forEach(x => {
            if (prev != null) line.append(x.order === prev + 1 ? ' ' : ' … '); prev = x.end;
            const piece = document.createElement('span'); piece.className = 'gil-piece gil-' + x.status + (x.words.length || !/\p{L}/u.test(x.de) ? '' : ' gil-free'); piece.textContent = x.de;
            piece.dataset.words = x.words.join(','); piece.dataset.row = row; piece.title = label(version) + ' · ' + tr(statusLabel({ status: x.status, he: x.words })); line.append(piece);
          });
          if (prev == null && by[version + ':weiter']) { const more = document.createElement('span'); more.className = 'gil-piece gil-more'; more.textContent = '…'; more.dataset.words = by[version + ':weiter'][0].words.join(','); more.dataset.row = row; line.append(more); }
          block.append(line);
        });
        frag.append(block, ' ');
      });
      txt.replaceChildren(frag); txt.classList.add('gil');
    }
    // Auf der Seite von Kautzschs Ausgabe: Knopf zum selben Kapitel des griechischen Textes
    function pointer(root) {
      root.querySelectorAll('.gil-notice').forEach(n => n.remove());
      const view = getView(), p = view?.sections?.[view.idx]?.path; if (!host.open || p?.length !== 1 || !Number.isInteger(p[0])) return;
      const target = greekTarget(view.group?.title, p[0] + 1); if (!target || !host.has?.(target[0], target[2])) return;
      note(root, () => host.open(...target));
    }
    function note(root, run) {
      const box = document.createElement('p'), add = document.createElement('button'); box.className = 'gil-notice muted'; add.type = 'button'; add.className = 'gil-add';
      add.textContent = tr('Griechischen Text mit Kautzsch Wort für Wort zeigen'); add.onclick = run; box.append(add);
      const top = root.querySelector('.row.head'); if (top) top.after(box); else root.prepend(box);
    }
    async function refresh() {
      const token = ++generation; if (!active()) return;
      const view = getView(), t = title(), page = pageOf(view), use = available().filter(v => picksNow().includes(v)), root = $('#rOut');
      $('#ilBtn').hidden = false; $('#ilBtn').classList.toggle('on', use.length > 0);
      root.querySelectorAll('.gil-notice, .illeg').forEach(n => n.remove());
      if (!use.length) return;
      // Apokryphen öffnen meist nur mit der Übersetzung: ohne griechische Spalte gibt es nichts zu unterlegen, also anbieten
      const wanted = apo() ? greekVersions(t) : null, fits = cell => !wanted || cell.dataset.gv in wanted;
      if (apo() && ![...root.querySelectorAll('.cell[data-gt]')].some(fits)) {
        $('#ilBtn').classList.remove('on');
        const greekOnes = (view.group.versions || []).filter(v => v.language === 'Greek' && (v.versionTitle || '') in wanted), version = greekOnes.find(v => v.versionTitle === RAHLFS) || greekOnes[0]; if (!version) return;
        note(root, async () => { view.selected.add(version.rel); host.remember?.(); await host.reload(view); }); return;
      }
      const loaded = await load(t, page), data = loaded?.page;
      if (token !== generation || getView() !== view || pageOf(view) !== page || !data) return;
      const rows = rowsOf(data, use, page, loaded.near), linesOf = wanted ? Object.fromEntries(Object.entries(loaded.versions).filter(([, d]) => d).map(([v, d]) => [v, rowsOf(d, use, page + loaded.suffix[v])])) : null;
      // Goldschmidt druckt die Mischna in Großbuchstaben; angezeigt wird wie in der Mischna die übliche Schreibung
      const recase = g.MishnahGermanInterlinear?.recaseGroups;
      if (recase) rows.forEach((groups, r) => { const own = groups.filter(x => x.version === 'goldschmidt').sort((x, y) => x.order - y.order); if (own.length) rows[r] = [...recase(own), ...groups.filter(x => x.version !== 'goldschmidt')]; }); let done = 0, failed = 0;
      const letters = apo() ? greek : consonants;
      for (const cell of root.querySelectorAll(apo() ? '.cell[data-gt]' : '.cell[data-k="he"][data-rel]')) {
        if (!fits(cell)) continue;
        const text = wanted ? loaded.versions[cell.dataset.gv] : data, lines = wanted ? linesOf[cell.dataset.gv] : rows; if (!text) continue;
        const label = cell.dataset.maccLabel || cell.closest('.row')?.dataset.l, txt = cell.querySelector('.txt'), r = data.labels ? data.labels.indexOf(label) : Number(label) - 1;
        if (!txt || !text.he[r]) continue;
        if (txt.classList.contains('gil')) { done++; continue; }
        const expected = text.he[r].map(([, w]) => letters(w));
        const shown = (() => { const c = txt.cloneNode(true); c.querySelectorAll('.note, sup').forEach(n => n.remove()); c.querySelectorAll('br').forEach(n => n.replaceWith(' ')); return c.textContent.trim().split(/\s+/).map(letters); })();
        if (!expected.some(Boolean) || shown.length !== expected.length || shown.some((w, i) => w !== expected[i])) { failed++; continue; } // andere Textfassung: nichts zuordnen
        const words = split(txt); if (words.length !== expected.length) { failed++; continue; }
        render(txt, words, lines[r], r); done++;
      }
      if (!done && !failed) return;
      const states = new Set(use.flatMap(v => (data[v] || []).map(x => x.status))), notice = document.createElement('p'); notice.className = 'gil-notice muted';
      notice.textContent = tr(jer() ? (!done ? 'Diese Textfassung weicht von der Guggenheimer-Ausgabe ab; keine Wortzuordnung.' : !states.has('machine') && !states.has('uncertain') ? 'Englisch: Kapitel Wort für Wort gelesen.' : states.has('reviewed') ? 'Englisch: teils geprüft; gepunktet = maschineller Vorschlag, ? = offen.' : 'Englisch: maschinelle Wortzuordnung, noch nicht gelesen; etwa jedes achte Wort ist falsch oder gar nicht zugeordnet.') : !done ? (mid() ? 'Diese Textfassung weicht vom zugeordneten Text ab; keine Wortzuordnung.' : mek() ? 'Diese Textfassung weicht von der Beeri-Ausgabe ab; keine Wortzuordnung.' : apo() ? 'Diese Textfassung weicht von Rahlfs ab; keine Wortzuordnung.' : 'Diese Textfassung weicht von der William-Davidson-Ausgabe ab; keine Wortzuordnung.') : !states.has('machine') && !states.has('uncertain') ? (mek() || mid() || apo() ? 'Deutsch: Kapitel Wort für Wort gelesen.' : 'Deutsch: Seite Wort für Wort gelesen.') : states.has('reviewed') ? 'Deutsch: teils geprüft; gepunktet = maschineller Vorschlag, ? = offen.' : 'Deutsch: maschinelle Wortzuordnung, noch nicht gelesen; etwa jede achte Zuordnung ist falsch.');
      const head = root.querySelector('.row.head'); if (head) head.after(notice); else root.prepend(notice);
      if (done && use.length > 1) legend(use, notice);
    }
    function legend(use, notice) {
      const leg = document.createElement('div'); leg.className = 'illeg';
      use.forEach(v => {
        const b = document.createElement('button'), pic = host.portraitOf?.(PIC[v]); b.type = 'button'; b.className = 'illc'; b.dataset.i = COLOR[v]; b.title = tr('Klick: dieses Werk ausblenden');
        b.innerHTML = (pic ? '<img class="vpic" src="portraits/' + encodeURIComponent(pic.img) + '" alt="">' : '<i></i>') + esc(label(v)); b.onclick = () => choose(v, false); leg.append(b);
      });
      notice.before(leg);
    }
    function menu() {
      return '<div class="ilpH"><b>' + esc(tr('Interlinear')) + '</b></div>' + available().map(v => { const pic = host.portraitOf?.(PIC[v]);
        return '<label class="ilpR" data-i="' + COLOR[v] + '"><input type="checkbox" value="' + v + '"' + (picksNow().includes(v) ? ' checked' : '') + '>' + (pic ? '<img class="vpic" src="portraits/' + encodeURIComponent(pic.img) + '" alt="">' : '<span class="ilpPh" lang="de">Aa</span>') + '<span class="ilpT"><b>' + esc(label(v)) + '</b></span><i class="ilpDot"></i></label>'; }).join('') +
        '<p class="muted ilpN">' + esc(tr(mid() ? 'Die Übersetzung steht Wort für Wort unter dem hebräischen Text (Sefaria, Wilnaer Fassung).' : mek() ? 'Die Übersetzung steht Wort für Wort unter dem Text der Beeri-Ausgabe.' : apo() ? 'Die Übersetzung steht Wort für Wort unter dem griechischen Text (Rahlfs).' : jer() ? 'Die Übersetzung steht Wort für Wort unter dem Text der Guggenheimer-Ausgabe.' : 'Die Übersetzung steht Wort für Wort unter dem Text der William-Davidson-Ausgabe.')) + '</p>';
    }
    async function choose(value, on) {
      const view = getView();
      const key = KEY(), old = chosen[key], picks = chosen[key] = value === 'all' ? [...versions] : value === 'none' ? [] : versions.filter(v => v === value ? on : old.includes(v));
      try { localStorage.setItem(key, JSON.stringify(picks)); } catch { /* egal */ }
      await host.reload(view);
      if (getView() === view && !$('#ilPop').hidden) $('#ilPop').innerHTML = menu();
    }
    $('#rOut').addEventListener('click', e => {
      const root = $('#rOut'), piece = e.target.closest('.gil-piece'), word = e.target.closest('.gil-word');
      const was = (piece || word)?.classList.contains('gil-hit');
      root.querySelectorAll('.gil-hit').forEach(n => n.classList.remove('gil-hit'));
      if (!piece && !word || was) return;
      const txt = e.target.closest('.gil'), hit = new Set(piece ? piece.dataset.words.split(',').filter(Boolean) : [word.dataset.gil.split('/')[1]]);
      txt.querySelectorAll('.gil-piece').forEach(p => { const ws = p.dataset.words.split(','); if (p === piece || ws.some(w => w && hit.has(w))) { p.classList.add('gil-hit'); if (!piece) ws.forEach(w => hit.add(w)); } });
      txt.querySelectorAll('.gil-word').forEach(w => { if (hit.has(w.dataset.gil.split('/')[1])) w.classList.add('gil-hit'); });
    });
    return { active, refresh, pointer: () => pointer($('#rOut')), menu, choose, invalidate: () => { generation++; } };
  }
  // Ausschnitt der Übersetzung zu einer Talmudstelle (Wortkarte): Stücke in Lesereihenfolge, die zu den Wörtern from … to gehören.
  // at: { address, token, from, to, count } vom Kontextleser; nur wenn die Wortzahl des Abschnitts übereinstimmt.
  const WORD = /[א-ת][א-ת\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7'’׳״"]*/gu;
  function cut(row, at, recase) {
    if (!row || !row[1]) return null;
    const wordOf = []; row[0].split(' ').filter(Boolean).forEach((w, i) => { for (const m of w.matchAll(WORD)) wordOf.push(i + 1); });
    if (wordOf.length !== at.count) return null;
    const near = new Set(wordOf.slice(at.from, at.to)), here = wordOf[at.token];
    let groups = row[1].split('|').map((g, i) => { const k = g.indexOf(':'), key = g.slice(0, k); return { de: g.slice(k + 1), free: key === '-', nums: key.split(',').filter(n => /^\d+$/.test(n)).map(Number), order: i }; });
    if (recase) groups = recase(groups);
    const use = groups.map(g => g.nums.some(n => near.has(n))), first = use.indexOf(true), last = use.lastIndexOf(true);
    if (first < 0 || !groups.some(g => g.nums.includes(here))) return null;
    const de = []; let gap = false;
    for (let i = first; i <= last; i++) { const g = groups[i];
      if (!use[i] && !(g.free && !gap)) { gap = true; continue; }
      if (gap) { de.push({ t: '…', on: false }); gap = false; }
      if (g.de.trim()) de.push({ t: g.de.trim(), on: g.nums.includes(here) }); }
    return { he: [], de, before: first > 0, after: last < groups.length - 1 };
  }
  async function excerpt(load, title, at) {
    const jt = jerusalem(title), a = at.address;
    if (jt) { const name = jt.replace(/ /g, '_'), raw = await load('yerushalmi-guggenheimer/' + name + '.js', () => g.GUGGENHEIMER_IL && g.GUGGENHEIMER_IL[name]);
      const part = cut(raw.pages[(a[0] + 1) + ':' + (a[1] + 1)]?.[a[2]], at); return part && { ...part, lang: 'en' }; }
    if (!tractates[title]) return null;
    const name = file(title), [raw] = await Promise.all([load('bavli-goldschmidt/' + name + '.js', () => g.GOLDSCHMIDT_IL && g.GOLDSCHMIDT_IL[name]), load('mishnah-german-case.js', () => g.MISHNAH_GERMAN_CAPITALISED).catch(() => null)]);
    const part = cut(raw.pages[g.Reader.dafLabel(a[0])]?.[a[1]], at, g.MishnahGermanInterlinear?.recaseGroups); return part && { ...part, lang: 'de' };
  }
  const api = { cut, excerpt, yerushalmi, jerusalem, chapterPage, greekTitle, greekVersions, tractates, mekhilta, midrash, apocrypha, file, expand, indexPage, visible, statusLabel, rowsOf, blocks, split, create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.BavliInterlinear = api;
})(typeof window !== 'undefined' ? window : globalThis);
