// Safran im Browser (Tora). Adressen: #Genesis.1.3 Vers, #Genesis.1.3.2 Wort; dahinter mit „/“: ej-403 Artikel, w-85 Wortkarte,
// v zum Vers, p-BR-1.2 Midrasch, x-L-5 Wort einer alten Fassung, q-3 Abarbanel, suche, karte, karte-12 Ort, gemerkt.
// Daten: d/, erzeugt von scripts/build-web.cjs; geladen wird nur, was gerade gebraucht wird.
(() => {
  'use strict';
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get(k) { try { return localStorage.getItem('web.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('web.' + k, v); } catch { /* egal */ } } };
  const TXT = { // deutsch, englisch, hebräisch
    chapter: ['Kapitel', 'Chapter', 'פרק'], prev: ['Voriges Kapitel', 'Previous chapter', 'הפרק הקודם'], next: ['Nächstes Kapitel', 'Next chapter', 'הפרק הבא'],
    view: ['Darstellung', 'Display', 'תצוגה'], tr: ['Übersetzung', 'Translation', 'תרגום'], none: ['ohne', 'none', 'ללא'], il: ['Wort für Wort', 'Word by word', 'מילה במילה'],
    on: ['ein', 'on', 'פעיל'], off: ['aus', 'off', 'כבוי'], size: ['Schriftgröße', 'Text size', 'גודל הגופן'], lang: ['Sprache', 'Language', 'שפה'], done: ['Fertig', 'Done', 'סיום'],
    close: ['Schließen', 'Close', 'סגירה'], back: ['Zurück zum Wort', 'Back to the word', 'חזרה למילה'], grow: ['Größer oder kleiner', 'Expand or shrink', 'הגדלה או הקטנה'],
    lex: ['Im Lexikon', 'In the encyclopedias', 'באנציקלופדיות'], stems: ['Bedeutung je Stamm', 'Meaning by stem', 'משמעות לפי בניין'], ren: ['So übersetzt {}', 'Renderings in {}', 'כך תורגם אצל {}'],
    lxx: ['In der Septuaginta', 'In the Septuagint', 'בתרגום השבעים'], forms: ['Häufige Formen', 'Frequent forms', 'צורות נפוצות'], where: ['Wo das Wort vorkommt', 'Where the word occurs', 'היכן המילה מופיעה'],
    count: ['{}-mal im Tanach', '{} times in the Tanakh', '{} פעמים בתנ״ך'], places: ['Verse in der Tora', 'Verses in the Torah', 'פסוקים בתורה'], more: ['alle {} zeigen', 'show all {}', 'הצגת כל {}'],
    dict: ['Gesenius (1915, deutsch)', 'Gesenius (1915, in German)', 'גזניוס (1915, בגרמנית)'], usual: ['meist übersetzt mit „{}“', 'in German usually “{}”', 'בגרמנית לרוב: {}'], person: ['Person', 'Person', 'אדם'], place: ['Ort', 'Place', 'מקום'], thing: ['Sache', 'Subject', 'עניין'],
    open: ['Für diesen Artikel ist die Schutzfrist noch ungeklärt. Der Text steht deshalb nicht im Netz.', 'The copyright term of this article has not been settled yet, so its text is not online.', 'זכויות היוצרים של ערך זה טרם הובררו, ולכן הטקסט אינו מוצג ברשת.'],
    nread: ['Lesen', 'Read', 'קריאה'], nfind: ['Suche', 'Search', 'חיפוש'], nmap: ['Karte', 'Map', 'מפה'], nmark: ['Gemerkt', 'Saved', 'שמורים'],
    week: ['Diese Woche: {}', 'This week: {}', 'השבוע: {}'], portions: ['Wochenabschnitte', 'Weekly portions', 'פרשות השבוע'], books: ['Buch', 'Book', 'ספר'],
    verse: ['Zum Vers', 'On this verse', 'על הפסוק'], mark: ['Merken', 'Save', 'שמירה'], marked: ['Gemerkt', 'Saved', 'נשמר'], sharev: ['Teilen', 'Share', 'שיתוף'], note: ['Notiz zu diesem Vers', 'Note on this verse', 'הערה לפסוק זה'],
    komm: ['Kommentare', 'Commentaries', 'פרשנים'], trans: ['Übersetzungen', 'Translations', 'תרגומים'], old: ['Alte Fassungen', 'Ancient versions', 'נוסחים קדומים'], mid: ['Midrasch und Legenden', 'Midrash and legends', 'מדרש ואגדה'],
    tal: ['Talmud und Mischna (bei Sefaria)', 'Talmud and Mishnah (on Sefaria)', 'תלמוד ומשנה (בספריא)'], par: ['Ähnliche Verse', 'Similar verses', 'פסוקים דומים'], abar: ['Fragen Abarbanels', 'Abarbanel’s questions', 'שאלות אברבנאל'], locs: ['Orte', 'Places', 'מקומות'],
    abn: ['Fragen und Antworten in Kurzform, mit Claude übersetzt und nur stichprobenweise geprüft.', 'Questions and answers in short form, translated into German with Claude and checked only by sampling.', 'שאלות ותשובות בקיצור, תורגמו לגרמנית בעזרת Claude ונבדקו מדגמית בלבד.'], answer: ['Antwort', 'Answer', 'תשובה'], whole: ['Ganze Auslegung laden', 'Load the full commentary', 'טעינת הפירוש המלא'], full: ['Ganze Frage', 'Full question', 'השאלה במלואה'], questions: ['{} Fragen', '{} questions', '{} שאלות'],
    fam: ['Familie', 'Family', 'משפחה'], parents: ['Eltern', 'Parents', 'הורים'], sibl: ['Geschwister', 'Siblings', 'אחים'], spouse: ['Partner', 'Spouses', 'בני זוג'], kids: ['Kinder', 'Children', 'ילדים'], onmap: ['Auf der Karte', 'On the map', 'על המפה'], bdb: ['Brown-Driver-Briggs (englisch)', 'Brown-Driver-Briggs', 'Brown-Driver-Briggs (באנגלית)'],
    sph: ['Deutsch, Hebräisch oder Stelle', 'German, English, Hebrew or a reference', 'גרמנית, אנגלית, עברית או מראה מקום'], hint: ['Gesucht wird in {} und im hebräischen Text. Mehrere Wörter müssen alle im Vers stehen, „in Anführungszeichen“ genau so.', 'Searches {} and the Hebrew text. Several words must all occur in the verse, “in quotation marks” exactly so.', 'החיפוש ב־{} ובנוסח העברי. כמה מילים: כולן בפסוק; "במירכאות": בדיוק כך.'], words: ['Wörter', 'Words', 'מילים'], hits: ['{} Verse', '{} verses', '{} פסוקים'], hit1: ['1 Vers', '1 verse', 'פסוק אחד'], nohit: ['Nichts gefunden.', 'Nothing found.', 'לא נמצא דבר.'], load: ['Lädt …', 'Loading …', 'טוען…'], more2: ['weitere zeigen', 'show more', 'הצגת עוד'],
    here: ['Dieses Kapitel', 'This chapter', 'פרק זה'], all: ['Ganze Tora', 'Whole Torah', 'כל התורה'], noplace: ['In diesem Kapitel ist kein Ort auf der Karte. Es erscheinen alle Orte der Tora.', 'No place in this chapter is on the map. All places of the Torah are shown.', 'אין בפרק זה מקום במפה. מוצגים כל המקומות בתורה.'],
    nomark: ['Noch nichts gemerkt. Tippe im Text auf eine Versnummer und dann auf „Merken“.', 'Nothing saved yet. Tap a verse number in the text, then “Save”.', 'עדיין לא נשמר דבר. הקש על מספר פסוק ואז על „שמירה”.'], local: ['Gemerktes und Notizen liegen nur auf diesem Gerät.', 'Saved verses and notes are kept on this device only.', 'הפסוקים וההערות נשמרים במכשיר זה בלבד.'], copy: ['Alles kopieren', 'Copy all', 'העתקת הכול'], ctext: ['Kopiert', 'Copied', 'הועתק'], del: ['Entfernen', 'Remove', 'הסרה'],
    cmp: ['In den alten Fassungen (hier)', 'In the ancient versions (here)', 'בנוסחים הקדומים (כאן)'], under: ['Unter den Wörtern:', 'Under the words:', 'מתחת למילים:'], uplines: ['Zeilen unter den Wörtern (bis zu drei)', 'Lines under the words (up to three)', 'שורות מתחת למילים (עד שלוש)'],
    k7: ['wie im hebräischen Text', 'as in the Hebrew text', 'כמו בנוסח העברי'], k1: ['andere Schreibung', 'different spelling', 'כתיב שונה'], k2: ['andere Lesart', 'different reading', 'גרסה שונה'], k3: ['nicht erhalten, von den Herausgebern ergänzt', 'not preserved, supplied by the editors', 'לא נשמר, הושלם בידי המהדירים'], k4: ['Zusatz ohne hebräisches Gegenstück', 'addition without a Hebrew counterpart', 'תוספת ללא מקבילה עברית'], k5: ['ohne Entsprechung', 'no counterpart', 'ללא מקבילה'], k6: ['keinem hebräischen Wort sicher zugeordnet', 'not securely aligned with a Hebrew word', 'ללא שיוך ודאי למילה עברית'],
    qleg: ['Qumran: = wie im hebräischen Text, · nicht erhalten', 'Qumran: = as in the Hebrew text, · not preserved', 'קומראן: = כמו בנוסח העברי, · לא נשמר'], times: ['{}-mal in der Tora', '{} times in the Torah', '{} פעמים בתורה'], times4: ['{}-mal in den Targumim zur Tora', '{} times in the Targums to the Torah', '{} פעמים בתרגומי התורה'], heq: ['Steht in der Tora meist für', 'Usually renders in the Torah', 'מתרגם בתורה בדרך כלל'], glen: ['Kurzbedeutung englisch', 'Short meaning', 'פירוש קצר באנגלית'], auto: ['Zuordnung und Bestimmung stammen zum Teil aus maschinellem Abgleich.', 'Alignment and parsing are partly machine-made.', 'השיוך והניתוח נעשו בחלקם באופן ממוחשב.'],
    ileng: ['Englisch (JPS)', 'English (JPS)', 'אנגלית (JPS)'], ilde: ['Deutsch', 'German', 'גרמנית'], ilu: ['Aussprache', 'Pronunciation', 'הגייה'], heb: ['Hebräisch', 'Hebrew', 'עברית'], hall: ['mit Akzenten', 'with accents', 'עם טעמים'], hvow: ['nur Vokale', 'vowels only', 'ניקוד בלבד'], hcon: ['ohne Vokale', 'no vowels', 'ללא ניקוד'], upto: ['Übersetzung (bis zu drei)', 'Translation (up to three)', 'תרגום (עד שלושה)'],
    off1: ['Ohne Internet lesen', 'Read offline', 'קריאה ללא אינטרנט'], off2: ['Tora speichern ({} MB)', 'Save the Torah ({} MB)', 'שמירת התורה ({} MB)'], off3: ['Gespeichert: Text, Wortkarten und Suche gehen jetzt ohne Netz. Kommentare und Artikel nur, wenn du sie schon geöffnet hast.', 'Saved: text, word cards and search now work offline. Commentaries and articles only once you have opened them.', 'נשמר: הטקסט, כרטיסי המילים והחיפוש פועלים ללא רשת. פירושים וערכים – רק אם כבר נפתחו.'],
    fail: ['Das ließ sich nicht laden. Prüfe die Verbindung.', 'This could not be loaded. Check your connection.', 'הטעינה נכשלה. בדוק את החיבור.'], retry: ['Nochmal versuchen', 'Try again', 'לנסות שוב'], copied: ['Link kopiert', 'Link copied', 'הקישור הועתק'], share: ['Link zu Vers {} teilen', 'Share a link to verse {}', 'שיתוף קישור לפסוק {}'], nocard: ['Zu diesem Wort gibt es keine Karte.', 'There is no card for this word.', 'אין כרטיס למילה זו.'],
    unsure: ['unsicher', 'uncertain', 'לא ודאי'],
    wholeapp: ['Ganz Safran im Browser: alle Bücher, Apparat, Masora, Wörterbücher ›', 'All of Safran in the browser: every book, apparatus, Masorah, dictionaries ›', 'Safran המלא בדפדפן: כל הספרים, אפראט, מסורה ומילונים ›'],
    src: ['Probefassung. Hebräisch: Westminster Leningrad Codex mit Morphologie der <a href="https://hb.openscriptures.org/">Open Scriptures Hebrew Bible</a> (CC BY 4.0). Septuaginta-Angaben nach CATSS (CC BY-NC-SA 3.0). Targumim, Peschitta, Qumran-Rollen: ETCBC, Samaritanischer Pentateuch: Tal/Florentin (alle CC BY-NC 4.0). Aleppo-Text: Miqra al pi ha-Masora (CC BY-SA 4.0). Griechische Bestimmungen: Seth Kushniryk (CC BY 4.0). Orte: OpenBible.info, Personen: STEPBible (beide CC BY 4.0) und DAHPN (CC BY-SA 4.0). Stellen in Midrasch und Talmud zum Teil nach Sefaria. Kommentar von J. H. Hertz (deutsche Ausgabe) nach dem frei zugänglichen Digitalisat der Deutschen Nationalbibliothek. Tanakh: The Holy Scriptures © 1985 The Jewish Publication Society, laut Sefaria CC BY-NC. Übrige Übersetzungen, Kommentare und Lexika gemeinfrei. Die Zuordnung der Wörter und die Kurzbedeutungen sind teils maschinell entstanden. <a href="../">Safran für den Computer</a> · <a href="https://github.com/mitkin89/Safran/blob/main/app/SOURCES.de.md">Quellen</a>',
      'Trial version. Hebrew: Westminster Leningrad Codex with the morphology of the <a href="https://hb.openscriptures.org/">Open Scriptures Hebrew Bible</a> (CC BY 4.0). Septuagint data after CATSS (CC BY-NC-SA 3.0). Targums, Peshitta, Qumran scrolls: ETCBC, Samaritan Pentateuch: Tal/Florentin (all CC BY-NC 4.0). Aleppo text: Miqra al pi ha-Masora (CC BY-SA 4.0). Greek parsing: Seth Kushniryk (CC BY 4.0). Places: OpenBible.info, persons: STEPBible (both CC BY 4.0) and DAHPN (CC BY-SA 4.0). References to Midrash and Talmud partly after Sefaria. Commentary by J. H. Hertz (German edition) after the freely accessible digital copy of the German National Library. Tanakh: The Holy Scriptures © 1985 The Jewish Publication Society, CC BY-NC according to Sefaria. All other translations, commentaries and encyclopedias are in the public domain. Word alignment and short glosses are partly machine-made. <a href="../en/">Safran for your computer</a> · <a href="https://github.com/mitkin89/Safran/blob/main/app/SOURCES.md">Sources</a>',
      'גרסת ניסיון לדפדפן. הנוסח העברי: כתב יד לנינגרד (Westminster) עם המורפולוגיה של <a href="https://hb.openscriptures.org/">Open Scriptures Hebrew Bible</a> (CC BY 4.0). נתוני תרגום השבעים לפי CATSS (CC BY-NC-SA 3.0). תרגומים ארמיים, פשיטתא ומגילות קומראן: ETCBC; נוסח שומרון: טל ופלורנטין (CC BY-NC 4.0). נוסח ארם צובה: מקרא על פי המסורה (CC BY-SA 4.0). ניתוח היוונית: Seth Kushniryk (CC BY 4.0). מקומות: OpenBible.info, אישים: STEPBible (CC BY 4.0) ו־DAHPN (CC BY-SA 4.0). מראי מקום למדרש ולתלמוד – חלקם לפי ספריא. פירוש י״צ הרץ (מהדורה גרמנית) לפי הסריקה הנגישה לכול של הספרייה הלאומית הגרמנית. Tanakh: The Holy Scriptures © 1985 The Jewish Publication Society, לפי ספריא CC BY-NC. שאר התרגומים, הפירושים והאנציקלופדיות נחלת הכלל. התאמת המילים והפירושים הקצרים נוצרו בחלקם באופן ממוחשב. <a href="../en/">Safran למחשב</a> · <a href="https://github.com/mitkin89/Safran/blob/main/app/SOURCES.md">מקורות</a>'],
  };
  const BOOKS = { de: 'Genesis Exodus Levitikus Numeri Deuteronomium Josua Richter 1.Samuel 2.Samuel 1.Könige 2.Könige Jesaja Jeremia Ezechiel Hosea Joel Amos Obadja Jona Micha Nahum Habakuk Zefanja Haggai Sacharja Maleachi Psalmen Sprüche Ijob Hoheslied Rut Klagelieder Kohelet Ester Daniel Esra Nehemia 1.Chronik 2.Chronik'.split(' ').map(s => s.replace(/^(\d\.)/, '$1 ')),
    he: 'בראשית|שמות|ויקרא|במדבר|דברים|יהושע|שופטים|שמואל א|שמואל ב|מלכים א|מלכים ב|ישעיהו|ירמיהו|יחזקאל|הושע|יואל|עמוס|עובדיה|יונה|מיכה|נחום|חבקוק|צפניה|חגי|זכריה|מלאכי|תהילים|משלי|איוב|שיר השירים|רות|איכה|קהלת|אסתר|דניאל|עזרא|נחמיה|דברי הימים א|דברי הימים ב'.split('|') };
  const LANGS = ['de', 'en', 'he'];
  let lang = store.get('lang'); if (!LANGS.includes(lang)) lang = /^de/i.test(navigator.language) ? 'de' : /^(he|iw)/i.test(navigator.language) ? 'he' : 'en';
  const li = () => LANGS.indexOf(lang), t = (k, x) => TXT[k][li()].replace('{}', x ?? ''), num = n => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
  const NAMES = { Raschi: ['Raschi', 'Rashi', 'רש״י'], Septuaginta: ['Septuaginta', 'Septuagint', 'תרגום השבעים'], 'Targum Onkelos': ['Targum Onkelos', 'Targum Onkelos', 'תרגום אונקלוס'], 'Targum Pseudo-Jonathan': ['Targum Pseudo-Jonathan', 'Targum Pseudo-Jonathan', 'תרגום המיוחס ליונתן'], 'Targum Neofiti': ['Targum Neofiti', 'Targum Neofiti', 'תרגום ניאופיטי'], 'Samaritanischer Pentateuch': ['Samaritanischer Pentateuch', 'Samaritan Pentateuch', 'נוסח שומרון'], Peschitta: ['Peschitta', 'Peshitta', 'פשיטתא'], 'Aleppo-Kodex': ['Aleppo-Kodex', 'Aleppo Codex', 'כתר ארם צובה'], Umschrift: ['Umschrift', 'Transliteration', 'תעתיק'], 'Mendelssohn, Biur': ['Mendelssohn, Biur', 'Mendelssohn, Biur', 'מנדלסון, הביאור'] };
  NAMES.Qumran = ['Qumran', 'Qumran', 'קומראן'];
  // alte Fassungen Wort für Wort (d/x/): Kürzel -> [Name, Sprache, Tabelle der Grundformen]
  const OLD = { L: ['Septuaginta', 'grc', 'L'], O: ['Targum Onkelos', 'arc', 'T'], J: ['Targum Pseudo-Jonathan', 'arc', 'T'], N: ['Targum Neofiti', 'arc', 'T'], P: ['Peschitta', 'syr', 'P'], S: ['Samaritanischer Pentateuch', 'he'], A: ['Aleppo-Kodex', 'he'], Q: ['Qumran', 'he'] };
  const nm = n => NAMES[n]?.[li()] || n;
  let tr = (store.get('tr') ?? (lang === 'de' ? 'Zunz' : 'JPS85')).split(',').filter(x => x && x !== '-'), il = (store.get('il') || '').split(',').filter(k => /^[1eu]$/.test(k) || OLD[k]).slice(0, 3), heb = store.get('heb') || 'a', fs = +store.get('fs') || 1;
  let M = null, ver = '', cur = null, view = null, token = 0, depth = 0; // cur: angezeigtes Kapitel, view: aufgelöste Adresse, depth: eigene Schritte im Verlauf
  const marks = { all() { try { return JSON.parse(store.get('marks')) || []; } catch { return []; } }, save(x) { store.set('marks', JSON.stringify(x)); }, of(r) { return this.all().find(m => m.r === r); } };

  // ---------- Laden ----------
  const cache = new Map(), full = p => `d/${p}?v=${ver}`;
  const get = p => { if (!cache.has(p)) cache.set(p, fetch(full(p)).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }).catch(e => { cache.delete(p); throw e; })); return cache.get(p); };
  const need = (x, k) => { if (!x[k]) throw new Error('fehlt: ' + k); return x[k]; };
  const getArt = async id => { const [d, k] = id.split('-'); return need(await get(`a/${d}-${Math.floor(k / 24)}.json`), id); }, getVerse = async (b, c, v) => need(await get(`v/${b}/${c}-${Math.floor((v - 1) / 5)}.json`), v);
  const ilTr = () => tr.find(k => !eng(k)) || 'Zunz', eng = k => /^JPS/.test(k), ilKey = () => il.map(k => k === '1' ? ilTr() : k).join('+'), old = () => il.some(k => OLD[k]);
  const chapter = async (b, c) => { const ks = tr.slice(), key = ks + '|' + ilKey(), [H, D, U, E, X, ...T] = await Promise.all([get(`c/${b}/${c}.json`), il.includes('1') ? get(`t/${ilTr()}/${b}/${c}.json`) : null, il.includes('u') ? get(`t/U/${b}/${c}.json`) : null, il.includes('e') ? get(`t/JPS85/${b}/${c}.json`) : null, old() ? get(`x/${b}/${c}.json`) : null, ...ks.map(k => get(`t/${k}/${b}/${c}.json`))]); return { b, c, H, D, U, E, X, T, key }; };

  // ---------- Adresse ----------
  const len = b => M.b.find(x => x[0] === b)[1], bi = b => M.b.findIndex(x => x[0] === b), bname = b => { const i = M.books.indexOf(b); return lang === 'en' ? b : BOOKS[lang][i]; };
  const refName = (b, c, v) => `${bname(b)} ${c}${v ? (lang === 'de' ? ',' : ':') + v : ''}`;
  function parse() {
    let h = ''; try { h = decodeURIComponent(location.hash); } catch { /* unlesbare Adresse */ }
    const m = /^#?([A-Za-z]+)(?:\.(\d+))?(?:\.(\d+))?(?:\.(\d+))?(?:\/([\w.+-]+))?$/.exec(h), n = m && M.b.find(x => x[0] === m[1])?.[1], c = m && +(m[2] || 1);
    if (!n || !n[c - 1]) { const [b, x] = (store.get('at') || '').split('.'), nn = M.b.find(y => y[0] === b)?.[1]; return nn?.[x - 1] ? { b, c: +x, v: 0, w: 0, a: '' } : { b: 'Genesis', c: 1, v: 0, w: 0, a: '' }; }
    const v = +m[3] || 0; return { b: m[1], c, v: v <= n[c - 1] ? v : 0, w: v ? +m[4] || 0 : 0, a: m[5] || '' };
  }
  const url = (c, v, w, a, b = view.b) => `#${b}.${c}${v ? '.' + v : ''}${w ? '.' + w : ''}${a ? '/' + a : ''}`, same = a => url(view.c, view.v, view.w, a);
  const go = (h, replace) => { if (replace) { history.replaceState(history.state, '', h); route(); } else { depth++; location.hash = h; } };
  const back = h => { if (depth > 0) { depth--; history.back(); } else go(h, true); };

  // ---------- Text ----------
  // Übersetzung in Stücke zerlegen, damit das Gegenstück eines hebräischen Worts markiert werden kann
  function pieces(text, segs) {
    let at = 0, out = '';
    for (const [ws, s] of segs) { const i = text.indexOf(s, at); if (i < 0 || !s) continue; out += esc(text.slice(at, i)) + `<span data-w="${ws.join(' ')}">${esc(s)}</span>`; at = i + s.length; }
    return out + esc(text.slice(at));
  }
  // vereinfachte Aussprache aus der wissenschaftlichen Umschrift (ETCBC phono): deutsch „bereschit“, sonst „bereshit“
  const say = s => { const de = lang === 'de', D = { 'š': de ? 'sch' : 'sh', 'ḵ': 'ch', 'ḥ': 'ch', 'ṣ': de ? 'z' : 'tz', y: de ? 'j' : 'y', w: de ? 'w' : 'v', v: de ? 'w' : 'v', z: de ? 's' : 'z', q: 'k', 'ᵊ': 'e', 'ᵉ': 'e', 'ᵃ': 'a', 'ᵒ': 'o', 'ₐ': 'a' };
    const N = de ? 'Adonaj' : 'Adonai'; let g = s.replace(/[ʔʕˈˌʸ*]/g, '').replace(/ \. .*$/, '').replace(/-$/, ''); if (/\[y/.test(g)) return g.replace(/a\[y.*?\]/, 'a' + N.slice(1)).replace(/\[y.*?\]/, N).replace('ē', 'e').replace('ū', 'u'); // der Gottesname, wie er gelesen wird
    g = g.replace(/[[\]]/g, '');
    return [...g].map(c => D[c] ?? c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).join('').replace(/(sch|ch|sh|tz)\1/g, '$1').replace(/uw(?=[aeiou])/g, 'uw').replace(/ij(?!\p{L})/gu, 'i'); };
  const hw = w => heb === 'a' ? w : heb === 'v' ? w.replace(/[\u0591-\u05af\u05bd\u05bf\u05c0]/g, '') : w.replace(/[\u0591-\u05bd\u05bf\u05c1-\u05c7]/g, '');
  // Zeilen unter den Wörtern eines Verses: je Fassung ein Text je Wort (Stücke einer alten Fassung sind antippbar: data-x)
  const XS = (k, i, text, cls = '') => `<span data-x="${k}-${i}"${cls && ` class="${cls}"`}>${esc(text)}</span>`;
  function lines(i, n) {
    return il.map(k => {
      const out = Array.from({ length: n }, () => []), add = (w, h) => (out[Math.min(n, Math.max(1, w)) - 1] || []).push(h);
      if (!OLD[k]) { for (const [w, x] of (k === 'u' ? cur.U : k === 'e' ? cur.E : cur.D).i[i]) add(w[w.length - 1], esc(k === 'u' ? say(x) : x)); return out.map(x => x.join(' … ')); }
      const V = cur.X[i][k] || [];
      if (k === 'Q') { // mehrere Rollen: „=“ wie der hebräische Text, sonst die abweichende Lesart mit Sigel
        const same = new Set(), alt = out.map(() => new Map()); for (const [sig, segs] of V) for (const [w, x, kind] of segs) for (const j of w) { if (kind === 7) same.add(j); else if ((kind === 1 || kind === 2) && j <= n) alt[j - 1].set(x, [...(alt[j - 1].get(x) || []), sig]); }
        return out.map((_, j) => [...(same.has(j + 1) ? ['='] : []), ...[...alt[j]].map(([x, g]) => `${esc(x)} <i dir="ltr">${esc(g.join(', '))}</i>`)].join(' '));
      }
      let last = 1, run = []; const flush = () => { if (!run.length) return; const f = run[0], e = run[run.length - 1]; add(last, run.length < 3 ? run.map(j => XS(k, j, V[j][1], 'plus')).join(' ') : `<span class="plus" dir="ltr" data-x="${k}-${f}-${e}">+${run.length}</span>`); run = []; };
      V.forEach(([w, x, kind], j) => { if (kind === 5) return add(w[0], '—'); if (!w.length) { if (kind === 4) run.push(j); return; } flush(); last = w[w.length - 1]; add(last, kind === 7 ? '=' : XS(k, j, x)); }); flush();
      return out.map(x => x.join(' '));
    });
  }
  function render() {
    const { b, c, H, T } = cur, I = il.length, L = li(), st = new Set(marks.all().map(m => m.r)); $('#text').className = I ? 'il' : '';
    const lname = k => k === '1' ? short(ilTr()) : k === 'u' ? t('ilu') : k === 'e' ? 'JPS 1985' : nm(OLD[k][0]);
    $('#text').innerHTML = (I ? `<p class="leg" dir="auto">${esc(t('under'))} ${il.map((k, q) => `<b class="l${q}">${esc(lname(k))}</b>`).join(' · ')}${il.includes('Q') ? `<br>${esc(t('qleg'))}` : ''}</p>` : '') + H.v.map((ws, i) => {
      const n = i + 1, Z = I ? lines(i, ws.length) : [];
      return (H.h[n] || []).map(h => h.p ? `<h2 class="par" dir="auto">${esc(h.p[L] || h.p[0])}</h2>` : `<h3 class="hd" dir="auto">${esc(h.t[L] || h.t[0])}</h3>`).join('')
        + `<section class="v" id="v${n}"><button type="button" class="vn${st.has(`${b}.${c}.${n}`) ? ' st' : ''}" data-verse="${n}" aria-label="${esc(t('verse') + ' ' + n)}">${n}</button><p class="vh he" lang="he">`
        + ws.map(([w, , , sep], j) => `<span class="w" role="button" tabindex="0" data-w="${j + 1}">${esc(hw(w))}${I ? esc(sep ? String(sep).trim() : '') + Z.map((z, q) => { const l = OLD[il[q]]?.[1] || (il[q] === 'u' ? 'he-Latn' : il[q] === 'e' ? 'en' : 'de'); return `<small class="l${q}" lang="${l}" dir="${/^(he|arc|syr)$/.test(l) ? 'rtl' : 'ltr'}">${z[j] || '·'}</small>`; }).join('') : ''}</span>${I ? '' : esc(sep || ' ')}`).join('')
        + `</p>${(tr.length < 2 && (il.includes('1') && !eng(tr[0] || '') || il.includes('e') && tr[0] === 'JPS85') ? [] : T).map((x, k) => `<p class="vt" lang="${eng(tr[k]) ? 'en' : 'de'}">${T.length > 1 ? `<small class="mu">${esc(short(tr[k]))} </small>` : ''}${pieces(x.v[i], x.i[i])}</p>`).join('')}</section>`;
    }).join('');
    $('#where').textContent = `${bname(b)} ${c}`; document.title = `${bname(b)} ${c} – Safran`;
    const p = step(-1), q = step(1); $('#prev').disabled = !p; $('#next').disabled = !q; store.set('at', `${b}.${c}`);
    const ln = (x, f) => x ? `<a class="chip" href="#${x.b}.${x.c}">${f(esc(`${bname(x.b)} ${x.c}`))}</a>` : '<span></span>';
    $('#foot').innerHTML = `<div class="nx">${ln(p, x => '‹ ' + x)}${ln(q, x => x + ' ›')}</div>${/github\.io$/.test(location.hostname) ? '' : `<p dir="auto"><a href="../safran/">${esc(t('wholeapp'))}</a></p>`}<p dir="auto">${t('src')}</p>`;
  }
  const short = k => M.tr.find(x => x[0] === k)[1].replace(/ \(.*/, '');
  function step(d) { let i = bi(cur.b), c = cur.c + d; if (c < 1) { i--; c = i >= 0 ? M.b[i][1].length : 0; } else if (c > M.b[i][1].length) { i++; c = 1; } return M.b[i] ? { b: M.b[i][0], c } : null; }
  function mark() {
    document.querySelectorAll('#text .on, .v.at').forEach(x => x.classList.remove('on', 'at'));
    const s = view.v && $('#v' + view.v); if (!s) return null;
    if (!view.w) { s.classList.add('at'); return s; }
    const w = s.querySelector(`.w[data-w="${view.w}"]`); if (w) w.classList.add('on');
    s.querySelectorAll('.vt [data-w]').forEach(x => x.dataset.w.split(' ').includes(String(view.w)) && x.classList.add('on'));
    return w || s;
  }
  const PAGES = /^(suche|karte|gemerkt)(?:-(\d+))?$/;
  async function route() {
    const my = ++token, before = view; view = parse();
    if (!cur || cur.b !== view.b || cur.c !== view.c || cur.key !== tr + '|' + ilKey()) {
      const kept = cur && cur.b === view.b && cur.c === view.c;
      try { const x = await chapter(view.b, view.c); if (my !== token) return; cur = x; } catch { if (my === token) failed($('#text'), route); return; }
      render(); if (!view.v && !kept) scrollTo(0, 0);
      const q = step(1); if (q) (window.requestIdleCallback || setTimeout)(() => chapter(q.b, q.c).catch(() => {})); // nächstes Kapitel vorab
    }
    const pg = PAGES.exec(view.a), el = mark(), stay = before && before.b === view.b && before.c === view.c && before.v === view.v && before.w === view.w;
    page(pg); nav(pg && pg[1]);
    if (!pg && (view.w || view.a)) await sheet(my); else close();
    if (el && my === token && !stay && !pg) reveal(el);
  }
  function reveal(el) { // die Stelle sichtbar halten, auch über der Wortkarte
    const r = el.getBoundingClientRect(), top = $('#bar').offsetHeight + 8, phone = innerWidth < 960, bottom = !$('#sheet').hidden && phone ? $('#sheet').getBoundingClientRect().top - 12 : innerHeight - 70;
    if (r.top < top || r.bottom > bottom) scrollBy({ top: r.top - (top + Math.max(0, (bottom - top - Math.min(r.height, bottom - top)) / 3)) });
  }
  function failed(box, again) { box.innerHTML = `<p dir="auto">${esc(t('fail'))}</p><button type="button" class="chip">${esc(t('retry'))}</button>`; box.querySelector('button').onclick = again; }

  // ---------- Wortkarte und Artikel ----------
  function close() { $('#sheet').hidden = true; $('#sheet').classList.remove('full'); document.body.classList.remove('open'); }
  function head(title, cls, back) {
    $('#shead').innerHTML = (back ? `<button type="button" class="ib" data-do="back" aria-label="${esc(t('back'))}">‹</button>` : '') + `<div class="t ${cls}" ${cls ? 'lang="he"' : ''}>${esc(title)}</div><button type="button" class="ib" id="grow" data-do="grow" aria-label="${esc(t('grow'))}">↕</button><button type="button" class="ib" data-do="close" aria-label="${esc(t('close'))}">×</button>`;
  }
  // ein Wort (oder ein Zusatz) der Septuaginta, eines Targums oder der Peschitta
  async function oldWord(k, from, to, show) {
    const [name, lg, tab] = OLD[k], [X, Lx, K] = await Promise.all([get(`x/${view.b}/${view.c}.json`), get(`xl-${tab}.json`), get(`xk-${lang}.json`)]), segs = (X[view.v - 1]?.[k] || []).slice(from, to + 1), rtl = lg !== 'grc', L = li();
    if (!segs.length) throw new Error('fehlt'); const big = x => `<span lang="${lg}" dir="${rtl ? 'rtl' : 'ltr'}" class="old">${esc(x)}</span>`, seen = new Set(), kind = segs[0][2], lem = await get('s/lem.json').catch(() => []), H = new Map(lem.map(x => [x[0], x]));
    show(nm(name), '', `<p class="gl">${big(segs.map(x => x[1]).join(' '))}</p>${kind ? `<p class="mo mu" dir="auto">${esc(t('k' + kind))}</p>` : ''}` + segs.flatMap(x => x[3] || []).map(([form, i, key]) => { const e = Lx[i]; if (!e) return `<div class="tok"><p>${big(form)}</p></div>`; const again = seen.has(i); seen.add(i);
      return `<div class="tok"><p>${big(form)}${e[0] !== form ? ` <span class="mu">← ${big(e[0])}</span>` : ''}${e[1] ? ` <span lang="en" dir="ltr" title="${esc(t('glen'))}">“${esc(e[1])}”</span>` : ''}</p><p class="mo mu" dir="auto">${esc(K[key] || '')}</p>${again ? '' : `${e[2].length ? `<div class="chips">${e[2].map((id, n) => `<button type="button" class="chip" data-art="${id}">${tab === 'L' ? 'Pape' : 'Levy'} ${big(e[0])}${e[2].length > 1 ? ' ' + (n + 1) : ''}</button>`).join('')}</div>` : ''}<p class="mo mu" dir="auto">${esc(t(tab === 'T' ? 'times4' : 'times', num(e[3])))}</p>${e[4].length ? `<p class="mo mu" dir="auto">${esc(t('heq'))}</p><div class="chips">${e[4].map(([l, n]) => { const w = H.get(l); return w ? `<button type="button" class="chip" data-a="w-${esc(l.replace(/\s+/g, '_'))}"><span class="he" lang="he" style="font-size:19px">${esc(w[1])}</span> ${esc(L ? w[4] : w[3])} <span class="mu">${num(n)}</span></button>` : ''; }).join('')}</div>` : ''}`}</div>`; }).join('') + `<p class="mu" style="font-size:14px" dir="auto">${esc(t('auto'))}</p>`, true);
  }
  // in der Wortkarte: was an dieser Stelle in den anderen Fassungen steht
  async function compare(my) {
    const box = $('#cmp'), { b, c, v, w } = view; if (!box) return; let X; try { X = (await get(`x/${b}/${c}.json`))[v - 1]; } catch { box.previousElementSibling.remove(); return box.remove(); } if (my !== token) return;
    const row = (n, h) => `<div class="cr"><span class="mu" dir="auto">${esc(n)}</span><span>${h}</span></div>`; let h = '';
    for (const [k, [name, lg]] of Object.entries(OLD)) {
      const V = X[k]; if (!V) continue; const dir = lg === 'grc' ? 'ltr' : 'rtl';
      if (k === 'Q') { for (const [sig, segs] of V) { const g = segs.filter(x => x[0].includes(w)); if (g.length && g.some(x => x[2] !== 3)) h += row(sig, `<span class="old" lang="he" dir="rtl">${esc(g.map(x => x[1]).join(' '))}</span> <small class="mu">${esc(t('k' + g[0][2]))}</small>`); } continue; }
      const g = V.map((x, i) => [x, i]).filter(([x]) => x[0].includes(w)); if (!g.length) continue;
      h += row(nm(name), g.map(([x, i]) => x[2] === 5 ? `<small class="mu">${esc(t('k5'))}</small>` : OLD[k][2] ? `<button type="button" class="old" lang="${lg}" dir="${dir}" data-a="x-${k}-${i}">${esc(x[1])}</button>` : `<span class="old" lang="${lg}" dir="${dir}">${esc(x[1])}</span> <small class="mu">${esc(t('k' + x[2]))}</small>`).join(' '));
    }
    box.innerHTML = h || `<p class="mu" dir="auto">${esc(t('k5'))}</p>`;
  }
  function steps() { // im Blatt „Zum Vers“ von Vers zu Vers blättern
    const n = len(view.b)[view.c - 1], b = (d, s) => `<button type="button" class="ib" data-to="${view.v + d}" ${view.v + d < 1 || view.v + d > n ? 'disabled' : ''} aria-label="${esc(t('verse') + ' ' + (view.v + d))}">${s}</button>`;
    $('#shead .t').insertAdjacentHTML('afterend', b(-1, '‹') + b(1, '›'));
  }
  const openSec = new Set((store.get('sec') ?? 'k,k0').split(','));
  function verse(V) {
    const L = li(), ref = `${view.b}.${view.c}.${view.v}`, m = marks.of(ref), rtl = l => /^(he|arc|syr)$/.test(l);
    const sec = (id, title, n, body) => body ? `<details class="sec" data-s="${id}" ${openSec.has(id) ? 'open' : ''}><summary dir="auto">${esc(title)}${n ? ` <span>${n}</span>` : ''}</summary>${body}</details>` : '';
    const chips = xs => `<div class="chips">${xs.join('')}</div>`, cut = (xs, n) => xs.length > n + 2 ? xs.slice(0, n).join('') + `<button type="button" class="lk" data-rest>${esc(t('more', xs.length))}</button><div hidden>${xs.slice(n).join('')}</div>` : xs.join('');
    return `<div class="acts"><button type="button" class="chip" data-mark aria-pressed="${!!m}">${m ? '★ ' + esc(t('marked')) : '☆ ' + esc(t('mark'))}</button><button type="button" class="chip" data-share>${esc(t('sharev'))}</button></div>`
      + `<textarea class="note" dir="auto" placeholder="${esc(t('note'))}" aria-label="${esc(t('note'))}" ${m ? '' : 'hidden'}>${esc(m?.n || '')}</textarea>`
      + sec('k', t('komm'), V.k?.length, V.k?.map(([n, l, h, more], i) => `<details class="sub" data-s="k${i}" ${openSec.has('k' + i) ? 'open' : ''}><summary dir="auto">${esc(nm(n))}${n === 'Raschi' ? (l === 'he' ? ' (עברית)' : L ? ` (${esc(t('ilde'))})` : '') : ''}</summary><div class="art${l === 'he' ? ' heb' : ''}" lang="${l}" dir="${l === 'he' ? 'rtl' : 'ltr'}">${h}</div>${more ? `<button type="button" class="lk" data-more="${more}">${esc(t('whole'))}</button>` : ''}</details>`).join(''))
      + sec('t', t('trans'), V.t.length, V.t.map(([k, x]) => `<div class="ver"><b>${esc(M.tr.find(y => y[0] === k)[1])}</b><p lang="${eng(k) ? 'en' : 'de'}">${esc(x)}</p></div>`).join(''))
      + sec('f', t('old'), Object.keys(V.x).filter(k => OLD[k][2]).length + (V.f?.length || 0) + (V.x.Q?.length || 0), Object.entries(OLD).filter(([k, o]) => o[2] && V.x[k]).map(([k, [n, l]]) => `<div class="ver"><b dir="auto">${esc(nm(n))}</b><p lang="${l}" dir="${rtl(l) ? 'rtl' : 'ltr'}">${V.x[k].map((x, i) => x[2] === 5 ? '' : `<span data-a="x-${k}-${i}">${esc(x[1])}</span>`).filter(Boolean).join(' ')}</p></div>`).join('') + (V.f || []).map(([n, l, x]) => `<div class="ver"><b dir="auto">${esc(nm(n))}</b><p lang="${l}" dir="${rtl(l) ? 'rtl' : 'ltr'}">${esc(x)}</p></div>`).join('') + (V.x.Q || []).map(([sig, g]) => `<div class="ver"><b dir="auto">${esc(nm('Qumran'))} ${esc(sig)}</b><p lang="he" dir="rtl">${esc(g.map(x => x[1]).join(' '))}</p></div>`).join(''))
      + sec('m', t('mid'), V.m?.length, V.m && cut(V.m.map(([id, n, s]) => `<button type="button" class="mid" data-p="${id}" lang="de" dir="ltr"><b>${esc(n)}</b><span>${esc(s)}</span></button>`), 8))
      + sec('q', t('abar'), V.q?.reduce((n, x) => n + x[2], 0), V.q && chips(V.q.map(([i, r, n]) => `<button type="button" class="chip" data-a="q-${i}">${esc(bname(view.b))} ${esc(r)} · ${esc(t('questions', n))}</button>`)))
      + sec('p', t('par'), V.p?.length, V.p && chips(V.p.map(([b, c, v, p]) => `<a class="chip" ${bi(b) >= 0 ? `href="#${b}.${c}.${v}"` : `target="_blank" rel="noopener" href="https://www.sefaria.org/${b.replace(/ /g, '_')}.${c}.${v}"`}>${esc(refName(b, c, v))} <span class="mu">${p} %</span></a>`)))
      + sec('a', t('tal'), V.a?.length, V.a && `<div class="chips">${cut(V.a.map(r => `<a class="chip" target="_blank" rel="noopener" href="https://www.sefaria.org/${encodeURI(r.replace(/ /g, '_').replace(/:/g, '.'))}">${esc(r)}</a>`), 14)}</div>`)
      + sec('o', t('locs'), V.o?.length, V.o && chips(V.o.map(i => `<button type="button" class="chip" data-a="karte-${i}" data-loc="${i}">${i}</button>`)));
  }
  async function sheet(my) {
    const { b, c, v, w, a } = view, W = w ? cur.H.v[v - 1]?.[w - 1] : null, box = $('#sbody'), was = $('#sheet').hidden; if (!W && !a) return close();
    $('#sheet').hidden = false; document.body.classList.add('open'); if (was) $('#sheet').focus({ preventScroll: true });
    const show = (title, cls, html, up) => { if (my !== token) return; head(title, cls, up); box.innerHTML = html; box.scrollTop = 0; };
    const word = async (lem, form, mo) => { const [C, m] = await Promise.all([lem ? get(`w/${lem.replace(/\s+/g, '_')}.json`) : null, mo == null ? null : get(`mo-${lang}.json`)]); show(form || C.he, 'he', card(C, m && m[mo]), mo == null); if (mo != null) compare(my); };
    try {
      let m;
      if (!a) await word(W[1], hw(W[0]), W[2]);
      else if ((m = /^x-([LOJNP])-(\d+)(?:-(\d+))?$/.exec(a)) && v) await oldWord(m[1], +m[2], +(m[3] || m[2]), show);
      else if (a === 'v' && v) { const [V, X] = await Promise.all([getVerse(b, c, v), get(`x/${b}/${c}.json`).catch(() => null)]); V.x = X?.[v - 1] || {}; show(refName(b, c, v), '', verse(V), false); if (my === token) { steps(); if (V.o) get('k.json').then(K => box.querySelectorAll('[data-loc]').forEach(e => { const p = K.p[e.dataset.loc]; e.textContent = lang === 'de' ? p[0] : lang === 'he' ? p[2] || p[1] : p[1]; })).catch(() => {}); } }
      else if ((m = /^w-(.+)$/.exec(a))) await word(m[1]);
      else if ((m = /^p-(.+)\.(\d+)$/.exec(a))) { const P = (await get(`p/${m[1]}.json`))[m[2]]; show(P[0], '', `<div class="art" lang="de" dir="ltr">${P[1]}</div>`, true); }
      else if ((m = /^q-(\d+)$/.exec(a))) { const Q = await get(`q/${m[1]}.json`); show(t('abar'), '', `<p class="mu" dir="auto" style="font-size:14px;margin-top:0">${esc(t('abn'))}</p><div class="art" lang="de" dir="ltr">${Q.map(([k, l, r], i) => `<p><b>${i + 1}. ${esc(k)}</b></p>${r ? `<p>${esc(r)}</p>` : ''}<details class="sub"><summary>${esc(t('full'))}</summary><p>${esc(l)}</p></details>`).join('')}</div>`, true); }
      else { const A = await getArt(a); show(A.t, /[א-ת]/.test(A.t) ? 'he' : '', article(A), true); }
    } catch { if (my === token) { head(refName(b, c, v), '', !!a && a !== 'v'); failed(box, () => route()); } }
  }
  const article = A => `<p class="mu" style="margin:0 0 10px;font-size:14px">${A.s}</p><div class="art" lang="de" dir="ltr">${A.u ? `<p dir="auto">${esc(t('open'))}</p>` : A.h}</div>`;
  let shownCard = null;
  function card(C, mo) {
    const L = li(), gl = L === 0 ? 0 : 1, morph = mo ? `<p class="mo mu" dir="auto">${mo.map(esc).join(' + ')}</p>` : '';
    if (!C) return morph + `<p dir="auto">${esc(t('nocard'))}</p>`;
    const sec = (h, b) => b ? `<h3 dir="auto">${h}</h3>${b}` : '', chips = xs => `<div class="chips">${xs.join('')}</div>`, art = (id, s) => `<button type="button" class="chip" data-art="${id}">${esc(s)}</button>`;
    const rk = tr.find(k => C.r[k]) || 'Zunz', name = M.tr.find(x => x[0] === rk)[1], bk = lang === 'en' ? M.books : BOOKS[lang];
    const stem = C.s && C.s.find(x => x[2] && mo && mo.some(s => s.includes(` · ${x[0][L]} · `))); // beim Verb gilt die Bedeutung im Stamm der angeklickten Form
    let h = `<p class="gl"><span class="he" lang="he">${esc(C.he)}</span> – <span dir="auto">${esc(stem ? stem[2][gl] : C.g[gl])}</span></p>${C.gu && !stem ? `<p class="mo mu" dir="auto">${esc(t('usual', C.gu))}</p>` : ''}${morph}`;
    h += sec(esc(t('lex')), (C.l || []).map(([k, n, as]) => `<div class="lx"><div><b>${esc(n)}</b> <span class="mu">${esc(t(k === 'p' ? 'person' : k === 'o' ? 'place' : 'thing'))}</span></div>${chips(as.map(([s, id]) => art(id, s)))}</div>`).join(''));
    if (C.k != null) h += `<div class="chips" style="margin-top:12px"><button type="button" class="chip" data-a="karte-${C.k}">${esc(t('onmap'))}</button></div>`;
    const who = ([n, en, k]) => k ? `<button type="button" class="chip" data-a="w-${esc(k.replace(/\s+/g, '_'))}">${esc(lang === 'de' ? n : en)}</button>` : `<span class="chip">${esc(lang === 'de' ? n : en)}</span>`;
    h += sec(esc(t('fam')), (C.ps || []).filter(p => p[2].length + p[3].length + p[4].length + p[5].length).map(p => `<div class="lx"><div><b>${esc(lang === 'de' ? p[0][0] : p[0][1])}</b>${p[1] && lang === 'de' ? ` <span class="mu">${esc(p[1])}</span>` : ''}</div>${['parents', 'sibl', 'spouse', 'kids'].map((k, i) => p[i + 2].length ? `<div class="chips" style="margin:4px 0;align-items:center"><span class="mu" style="font-size:14px" dir="auto">${esc(t(k))}</span>${p[i + 2].map(who).join('')}</div>` : '').join('')}</div>`).join(''));
    if (mo && view.w) h += `<h3 dir="auto">${esc(t('cmp'))}</h3><div id="cmp"><p class="mu">${esc(t('load'))}</p></div>`;
    h += sec(esc(t('stems')), C.s && `<ul class="st">${C.s.map(([n, c, g, u]) => `<li dir="auto"><b>${esc(n[L])}</b> ${g ? esc(g[gl]) : ''} <span class="mu">${c}×${u ? ' · ' + esc(t('unsure')) : ''}</span></li>`).join('')}</ul>`);
    const r = C.r[rk] || []; h += sec(esc(t('ren', name)), r.length && chips(r.map(([s, n]) => `<span class="chip" lang="de">${esc(s)} <span class="mu">${num(n)}</span></span>`)));
    h += sec(esc(t('lxx')), C.x && chips(C.x.map(([s, n]) => `<span class="chip" lang="grc">${esc(s)} <span class="mu">${num(n)}</span></span>`)));
    for (const [k, l] of [['O', 'arc'], ['P', 'syr']]) h += sec(esc(nm(OLD[k][0])), C.y?.[k] && chips(C.y[k].map(([x, n]) => `<span class="chip"><span class="old" lang="${l}" dir="rtl">${esc(x)}</span> <span class="mu">${num(n)}</span></span>`)));
    h += sec(esc(t('dict')), C.ge.length && chips(C.ge.map((id, i) => art(id, C.he + (C.ge.length > 1 ? ' ' + ['I', 'II', 'III', 'IV'][i] : '')))));
    h += sec(esc(t('bdb')), C.bd.length && chips(C.bd.map((id, i) => art(id, C.he + (C.bd.length > 1 ? ' ' + ['I', 'II', 'III', 'IV'][i] : '')))));
    if (C.b) { const top = C.b.map((n, i) => [i, n]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 6), max = top[0]?.[1]; h += sec(esc(t('where')), `<p class="mo" style="margin-bottom:8px" dir="auto">${esc(t('count', num(C.n)))}</p><div class="bars">${top.map(([i, n]) => `<span>${esc(bk[i])}</span><span><i style="width:${Math.max(1, n / max * 100)}%"></i></span><span>${num(n)}</span>`).join('')}</div>`); }
    h += sec(esc(t('forms')), C.f && chips(C.f.map(([f, n]) => `<span class="chip he" lang="he">${esc(f)} <span class="mu" style="font:14px var(--sans)">${num(n)}</span></span>`)));
    const list = Object.entries(C.p).map(([b, ps]) => { const pl = p => `<a class="chip" href="#${b}.${p}">${p.replace('.', lang === 'de' ? ',' : ':')}</a>`; return `<div class="lx"><div class="mu" style="font-size:14px" dir="auto">${esc(bname(b))} · ${num(ps.length)}</div><div class="chips">${ps.slice(0, 8).map(pl).join('')}${ps.length > 8 ? `<button type="button" class="chip" data-vs="${b}">${esc(t('more', num(ps.length)))}</button>` : ''}</div></div>`; });
    h += sec(esc(t('places')), list.join('')); shownCard = C;
    return h;
  }

  // ---------- Suche ----------
  const S = { q: '', n: 0, hits: [] }, FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const bare = s => s.normalize('NFD').replace(/־/g, ' ').replace(/[^א-ת ]/g, '').replace(/[ךםןףץ]/g, c => FINAL[c]).replace(/\s+/g, ' ').trim(), fold = s => s.toLowerCase().replace(/ß/g, 'ss');
  // Stelle wie „Gen 12,3“, „2. Mose 20“, „Exodus 3:14“
  function asRef(q) {
    const m = /^(.+?)\.?\s*(\d+)(?:\s*[,:.]\s*(\d+))?$/.exec(q.trim()); if (!m) return null; const k = fold(m[1]).replace(/[.\s]/g, '');
    const i = M.b.findIndex(([b], j) => k === `${j + 1}mose` || k === `${j + 1}bmose` || k === BOOKS.he[j] || (k.length > 1 && [b, BOOKS.de[j], ['Gn', 'Ex', 'Lv', 'Nu', 'Dt'][j], ['', '', 'Lev', 'Num', 'Dtn'][j]].some(x => x && fold(x).startsWith(k)))); if (i < 0) return null;
    const c = +m[2], n = M.b[i][1][c - 1]; return n ? `#${M.b[i][0]}.${c}${+m[3] && +m[3] <= n ? '.' + +m[3] : ''}` : null;
  }
  async function find(q) {
    S.q = q.trim(); S.hits = null; S.words = []; S.n = 30; S.err = false; draw(); if (!S.q) { S.hits = []; return draw(); }
    const r = asRef(S.q); if (r) return go(r);
    const mine = S.q, he = /[א-ת]/.test(mine), sk = he ? 'he' : tr[0] || 'Zunz';
    try {
      const [X, L] = await Promise.all([get(`s/${sk}.json`), get('s/lem.json')]); if (S.q !== mine) return; const hits = [];
      if (he) {
        const qs = bare(mine).split(' ').filter(Boolean), pre = '(?:^| )[והבכלמש]{0,3}', phrase = /["„“”״]/.test(mine) && qs.length > 1, re = (phrase ? [qs.join(' ')] : qs).map(x => new RegExp(pre + x));
        for (const [b, cs] of Object.entries(X)) cs.forEach((c, i) => c.forEach((v, j) => { if (qs.length && re.every(x => x.test(v))) hits.push([b, i + 1, j + 1]); }));
        S.words = L.filter(x => x[2] === qs[0] || (qs[0]?.length > 2 && x[2].startsWith(qs[0]))).sort((a, b) => (b[2] === qs[0]) - (a[2] === qs[0]) || b[5] - a[5]).slice(0, 12); S.re = qs;
      } else {
        const ts = [...mine.matchAll(/["„“”]([^"„“”]+)["„“”]|(\S+)/g)].map(m => fold(m[1] || m[2]).replace(/^[.,;:!?]+|[.,;:!?]+$/g, '')).filter(Boolean);
        for (const [b, cs] of Object.entries(X)) cs.forEach((c, i) => c.forEach((v, j) => { const f = fold(v); if (ts.length && ts.every(x => f.includes(x))) hits.push([b, i + 1, j + 1]); }));
        const w = ts[0] || ''; S.words = ts.length === 1 ? L.filter(x => [x[3], x[4]].some(g => fold(g).split(/[^\p{L}]+/u).includes(w))).slice(0, 12) : []; S.re = ts;
      }
      S.he = he; S.X = X; S.hits = hits; S.T = he ? await get(`s/${tr[0] || 'Zunz'}.json`) : X;
    } catch { S.hits = []; S.err = true; }
    if (S.q === mine) draw();
  }
  function lit(text) { // Treffer hervorheben (ß zählt wie ss, deshalb über die Buchstabenposition)
    if (S.he) return esc(text); const f = [], at = []; [...text].forEach((ch, i) => { for (const x of fold(ch)) { f.push(x); at.push(i); } }); const F = f.join(''), on = new Set(), cs = [...text];
    for (const q of S.re) for (let i = F.indexOf(q); i >= 0; i = F.indexOf(q, i + 1)) for (let k = i; k < i + q.length; k++) on.add(at[k]);
    return cs.map((c, i) => (on.has(i) && !on.has(i - 1) ? '<mark>' : '') + esc(c) + (on.has(i) && !on.has(i + 1) ? '</mark>' : '')).join('');
  }
  function draw() {
    const o = $('#sout'); if (!o) return; const L = li();
    if (S.err) return failed(o, () => find(S.q)); if (!S.hits) { o.innerHTML = `<p class="mu" dir="auto">${esc(t('load'))}</p>`; return; }
    if (!S.q) { o.innerHTML = `<p class="mu" dir="auto">${esc(t('hint', M.tr.find(x => x[0] === (tr[0] || 'Zunz'))[1]))}</p>`; return; }
    o.innerHTML = (S.words.length ? `<h3 class="hd" dir="auto">${esc(t('words'))}</h3><div class="chips">${S.words.map(w => `<button type="button" class="chip" data-a="w-${esc(w[0].replace(/\s+/g, '_'))}"><span class="he" lang="he" style="font-size:19px">${esc(w[1])}</span> ${esc(L ? w[4] : w[3])} <span class="mu">${num(w[5])}</span></button>`).join('')}</div>` : '')
      + `<h3 class="hd" dir="auto">${S.hits.length ? esc(S.hits.length === 1 ? t('hit1') : t('hits', num(S.hits.length))) : esc(t('nohit'))}</h3>`
      + S.hits.slice(0, S.n).map(([b, c, v]) => `<a class="hit" href="#${b}.${c}.${v}"><b>${esc(refName(b, c, v))}</b>${S.he ? `<p class="he" lang="he">${S.X[b][c - 1][v - 1].split(' ').map(w => S.re.some(q => new RegExp('^[והבכלמש]{0,3}' + q).test(w)) ? `<mark>${w}</mark>` : w).join(' ').replace(/[כמנפצ](?=<|\s|$)/g, x => ({ 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' }[x]))}</p>` : ''}<p>${lit(S.T[b][c - 1][v - 1])}</p></a>`).join('')
      + (S.hits.length > S.n ? `<button type="button" class="lk" data-mh>${esc(t('more2'))}</button>` : '');
  }

  // ---------- Seiten: Suche, Karte, Gemerkt ----------
  let pageKey = '';
  function page(pg) {
    const P = $('#page'), key = pg ? pg[1] + (pg[1] === 'karte' ? view.b + view.c + (pg[2] || '') : pg[1] === 'gemerkt' ? Math.random() : '') + lang + tr : ''; P.hidden = !pg; document.body.style.overflow = pg ? 'hidden' : ''; if (!pg || key === pageKey) return; pageKey = key;
    P.dir = lang === 'he' && pg[1] !== 'karte' ? 'rtl' : 'ltr';
    if (pg[1] === 'suche') { P.innerHTML = `<div class="in"><form class="sf"><input type="search" enterkeyhint="search" dir="auto" autocomplete="off" autocapitalize="off" placeholder="${esc(t('sph'))}" aria-label="${esc(t('nfind'))}"><button class="go">${esc(t('nfind'))}</button></form><div id="sout"></div></div>`; const i = P.querySelector('input'); i.value = S.q; P.querySelector('form').onsubmit = e => { e.preventDefault(); i.blur(); find(i.value); }; draw(); if (!S.q) i.focus(); }
    else if (pg[1] === 'gemerkt') saved(P); else map(P, pg[2] == null ? null : +pg[2]);
  }
  async function saved(P) {
    const all = marks.all().sort((a, b) => { const [x, y] = [a.r, b.r].map(r => r.split('.')); return bi(x[0]) - bi(y[0]) || x[1] - y[1] || x[2] - y[2]; });
    P.innerHTML = `<div class="in"><h2 dir="auto">${esc(t('nmark'))}</h2>${all.length ? '' : `<p dir="auto">${esc(t('nomark'))}</p>`}<div id="ml"></div>${all.length ? `<p><button type="button" class="chip" data-cp>${esc(t('copy'))}</button></p>` : ''}<p class="mu" style="font-size:14px" dir="auto">${esc(t('local'))}</p></div>`;
    if (!all.length) return; let T = null; try { T = await get(`s/${tr[0] || 'Zunz'}.json`); } catch { /* ohne Text */ }
    const line = m => { const [b, c, v] = m.r.split('.'); return [refName(b, c, v), T ? T[b][c - 1][v - 1] : '', m.n || '']; }; if (!$('#ml')) return;
    $('#ml').innerHTML = all.map(m => { const [r, x, n] = line(m); return `<a class="hit" href="#${m.r}/v"><b>${esc(r)}</b><p>${esc(x)}</p>${n ? `<p dir="auto" style="font:16px/1.5 var(--sans);white-space:pre-wrap">✎ ${esc(n)}</p>` : ''}</a>`; }).join('');
    P.querySelector('[data-cp]').onclick = async () => { try { await navigator.clipboard.writeText(all.map(m => line(m).filter(Boolean).join('\n')).join('\n\n')); toast(t('ctext')); } catch { /* Zwischenablage gesperrt */ } };
  }
  async function map(P, focus) {
    P.innerHTML = `<p class="in mu">${esc(t('load'))}</p>`; let K; const key = pageKey; try { K = await get('k.json'); } catch { return failed(P, () => { pageKey = ''; route(); }); } if (key !== pageKey) return;
    const me = bi(view.b) + '.' + view.c + '.', here = K.p.map((p, i) => p[6].some(r => r.startsWith(me)) ? i : -1).filter(i => i >= 0), all = K.p.map((_, i) => i), X = p => (p[4] - K.W0) * K.kx, Y = p => (K.N0 - p[5]) * K.ky, name = p => lang === 'de' ? p[0] : lang === 'he' ? p[2] || p[1] : p[1];
    const core = all.filter(i => K.p[i][4] > 33.5 && K.p[i][4] < 36.8 && K.p[i][5] > 29 && K.p[i][5] < 34); // Ausschnitt für „Ganze Tora“: das Land und der Sinai
    let mode = here.length && (focus == null || here.includes(focus)) ? 'here' : 'all', sel = focus, z = { x: 0, y: 0, s: 1 };
    P.innerHTML = `<div id="map"><div class="im"><img src="${full('relief.jpg')}" width="${K.w}" height="${K.h}" alt="" draggable="false"></div><div class="pins"></div><div class="scale"></div></div><div class="mtop"><button type="button" data-m="here" ${here.length ? '' : 'disabled hidden'}>${esc(bname(view.b))} ${view.c}</button><button type="button" data-m="all">${esc(t('all'))}</button></div><div class="mbox" hidden></div>`;
    const box = $('#map'), im = box.querySelector('.im'), pins = box.querySelector('.pins'), info = P.querySelector('.mbox'); let shown = [];
    const clamp = () => { const W = box.clientWidth, H = box.clientHeight; z.s = Math.min(7, Math.max(Math.max(W / K.w, H / K.h), z.s)); z.x = Math.min(0, Math.max(W - K.w * z.s, z.x)); z.y = Math.min(0, Math.max(H - K.h * z.s, z.y)); };
    const paint = () => { clamp(); im.style.transform = `translate(${z.x}px,${z.y}px) scale(${z.s})`; for (const [i, e] of shown) e.style.transform = `translate(${X(K.p[i]) * z.s + z.x}px,${Y(K.p[i]) * z.s + z.y}px)`; const km = 111.2 / K.ky / z.s, st = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(n => n / km > 50) || 500, sc = box.querySelector('.scale'); sc.style.width = st / km + 'px'; sc.textContent = st + ' km'; };
    const labels = () => { const used = []; for (const [i, e] of [...shown].sort((a, b) => (b[0] === sel) - (a[0] === sel) || K.p[b[0]][6].length - K.p[a[0]][6].length)) { e.classList.remove('nl'); const r = e.querySelector('span').getBoundingClientRect(), hit = used.some(u => r.left < u.right + 3 && r.right > u.left - 3 && r.top < u.bottom + 2 && r.bottom > u.top - 2); if (hit && i !== sel) e.classList.add('nl'); else used.push(r); } };
    const fit = is => { const xs = is.map(i => X(K.p[i])), ys = is.map(i => Y(K.p[i])), W = box.clientWidth, H = box.clientHeight, w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); z.s = Math.min(3, (W - 110) / Math.max(w, 1), (H - 190) / Math.max(h, 1)); z.x = W / 2 - (Math.max(...xs) + Math.min(...xs)) / 2 * z.s; z.y = H / 2 - (Math.max(...ys) + Math.min(...ys)) / 2 * z.s; paint(); labels(); };
    const pick = i => { sel = i; for (const [j, e] of shown) e.classList.toggle('cur', j === i); info.hidden = i == null; if (i != null) { const p = K.p[i]; info.innerHTML = `<h2>${esc(name(p))} ${p[2] && lang !== 'he' ? `<span class="he mu" lang="he" style="font-weight:400">${esc(p[2])}</span>` : ''}</h2><div class="chips">${p[6].slice(0, 40).map(r => { const [b, c, v] = r.split('.'), B = M.b[b][0]; return `<a class="chip" href="#${B}.${c}.${v}">${esc(refName(B, c, v))}</a>`; }).join('')}</div>`; info.scrollTop = 0; } labels(); };
    const build = () => { const is = mode === 'here' ? here : all; pins.innerHTML = is.map(i => `<button type="button" class="pin" data-i="${i}"><i></i><span>${esc(name(K.p[i]))}</span></button>`).join(''); shown = [...pins.children].map(e => [+e.dataset.i, e]); P.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); };
    build(); if (sel != null) { const p = K.p[sel]; z.s = 1.6; z.x = box.clientWidth / 2 - X(p) * z.s; z.y = box.clientHeight / 2.6 - Y(p) * z.s; paint(); pick(sel); } else fit(mode === 'here' ? here : core);
    if (!here.length && sel == null) toast(t('noplace'));
    const zoom = (f, cx, cy) => { const o = z.s; z.s *= f; clamp(); const r = z.s / o; z.x = cx - (cx - z.x) * r; z.y = cy - (cy - z.y) * r; paint(); }, pt = new Map(); let moved = 0, tm = 0;
    box.addEventListener('pointerdown', e => { pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) moved = 0; });
    box.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY], r = box.getBoundingClientRect(); moved += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]); if (moved > 6 && !box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId);
      if (pt.size === 1) { z.x += n[0] - o[0]; z.y += n[1] - o[1]; paint(); } else { const q = [...pt].find(([k]) => k !== e.pointerId)[1], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; zoom(d(n, q) / d(o, q), (n[0] + q[0]) / 2 - r.left, (n[1] + q[1]) / 2 - r.top); z.x += (n[0] - o[0]) / 2; z.y += (n[1] - o[1]) / 2; paint(); } pt.set(e.pointerId, n); });
    for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, e => { pt.delete(e.pointerId); if (!pt.size && moved > 6) labels(); });
    box.addEventListener('click', e => { if (moved > 6) return; const b = e.target.closest('.pin'); pick(b ? +b.dataset.i : null); });
    box.addEventListener('wheel', e => { e.preventDefault(); const r = box.getBoundingClientRect(); zoom(Math.exp(-e.deltaY / 400), e.clientX - r.left, e.clientY - r.top); clearTimeout(tm); tm = setTimeout(labels, 120); }, { passive: false });
    P.querySelector('.mtop').onclick = e => { const m = e.target.dataset.m; if (!m) return; mode = m; build(); pick(null); fit(m === 'here' ? here : core); };
  }

  // ---------- Bedienung ----------
  const toast = s => { const e = $('#toast'); e.textContent = s; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2400); };
  async function share(n) {
    const link = location.href.split('#')[0] + url(cur.c, n);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: refName(cur.b, cur.c, n), url: link }); } catch { /* abgebrochen */ } return; }
    try { await navigator.clipboard.writeText(link); toast(t('copied')); } catch { /* Zwischenablage gesperrt */ }
  }
  const shut = () => go(url(view.c), true), deeper = a => go(same(a));
  const pick = el => { const v = +el.closest('.v').id.slice(1), w = +el.dataset.w; if (view.v === v && view.w === w && !view.a) return shut(); go(url(cur.c, v, w), !!(view.w || view.a)); };
  $('#text').addEventListener('click', e => { const s = e.target.closest('[data-verse]'); if (s) { const v = +s.dataset.verse; return view.v === v && view.a === 'v' ? shut() : go(url(cur.c, v, 0, 'v'), !!(view.w || view.a)); } const w = e.target.closest('.w'), x = e.target.closest('[data-x]'); if (x) return go(url(cur.c, +w.closest('.v').id.slice(1), +w.dataset.w, 'x-' + x.dataset.x), !!(view.w || view.a)); if (w) pick(w); });
  $('#text').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('w')) { e.preventDefault(); pick(e.target); } });
  document.addEventListener('click', e => { // Verweise und Knöpfe in Blatt, Suche und Karte
    const f = e.target.closest('.footnote-marker, .dfn'); if (f) { const n = f.nextElementSibling; if (n?.matches('.footnote, .dnote')) n.classList.toggle('show'); return; }
    const ab = e.target.closest('[data-t]'); if (ab && !e.target.closest('a[href^="#"], a[target]')) return toast(ab.dataset.t);
    const b = e.target.closest('[data-p], [data-a], [data-art], [data-rest], [data-more], [data-mh], [data-vs]'); if (!b) return; const d = b.dataset;
    if (d.p) { e.preventDefault(); deeper('p-' + d.p); } else if (d.a) deeper(d.a); else if (d.art) deeper(d.art); else if ('rest' in d) { b.nextElementSibling.hidden = false; b.nextElementSibling.style.display = b.parentElement.className === 'chips' ? 'contents' : ''; b.remove(); }
    else if (d.more) { b.disabled = true; get(`z/${d.more}.json`).then(h => { b.previousElementSibling.innerHTML = h; b.remove(); }, () => { b.disabled = false; toast(t('fail')); }); }
    else if ('mh' in d) { S.n += 50; draw(); } else if (d.vs) { const ps = shownCard.p[d.vs]; b.parentElement.innerHTML = ps.map(p => `<a class="chip" href="#${d.vs}.${p}">${p.replace('.', lang === 'de' ? ',' : ':')}</a>`).join(''); }
  });
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]:not([data-p])')) depth++; });
  $('#sheet').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, ref = `${view.b}.${view.c}.${view.v}`;
    if (d.do === 'close') shut(); else if (d.do === 'back') back(url(view.c, view.v, view.w, view.v && !view.w ? 'v' : '')); else if (d.do === 'grow') $('#sheet').classList.toggle('full'); else if (d.to) go(url(view.c, +d.to, 0, 'v'), true);
    else if ('share' in d) share(view.v);
    else if ('mark' in d) { const had = marks.of(ref), n = b.parentElement.nextElementSibling; if (had?.n && !confirm(t('del') + '?')) return; marks.save(had ? marks.all().filter(m => m.r !== ref) : [...marks.all(), { r: ref, n: '', d: Date.now() }]); b.textContent = had ? '☆ ' + t('mark') : '★ ' + t('marked'); b.setAttribute('aria-pressed', !had); n.hidden = !!had; if (had) n.value = ''; $(`#v${view.v} .vn`).classList.toggle('st', !had); }
  });
  $('#sheet').addEventListener('input', e => { if (!e.target.matches('.note')) return; const r = `${view.b}.${view.c}.${view.v}`; marks.save(marks.all().map(m => m.r === r ? { ...m, n: e.target.value } : m)); });
  $('#sheet').addEventListener('toggle', e => { const s = e.target.dataset?.s; if (!s) return; openSec[e.target.open ? 'add' : 'delete'](s); store.set('sec', [...openSec].join(',')); }, true);
  addEventListener('keydown', e => { if ($('#dlg').open || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && (view?.w || view?.a)) shut(); });
  const turn = d => { const x = step(d); if (x) go(`#${x.b}.${x.c}`); }; $('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
  const ICON = { lesen: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14', suche: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 20 20', karte: 'M9 4 4 6v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14', gemerkt: 'm12 4 2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z', aa: 'M3 18 8 6l5 12M5 14h6M15 18l3-7 3 7M16 16h4' };
  function nav(now) { $('#nav').innerHTML = [['lesen', 'nread'], ['suche', 'nfind'], ['karte', 'nmap'], ['gemerkt', 'nmark'], ['aa', 'view']].map(([k, s]) => `<button type="button" data-n="${k}" ${k === (now || 'lesen') ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${esc(t(s))}</button>`).join(''); }
  $('#nav').onclick = e => { const n = e.target.closest('button')?.dataset.n; if (!n) return; if (n === 'aa') return settings(); const pg = PAGES.exec(view.a); if (n === 'lesen') return pg ? go(url(view.c, view.v, view.w), true) : scrollTo({ top: 0, behavior: 'smooth' }); go(url(view.c, view.v, view.w, n), !!pg); };
  const D = $('#dlg'); D.addEventListener('click', e => { if (e.target === D) D.close(); });
  function week() { const d = new Date(), iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`, k = Object.keys(M.week).find(x => x >= iso(d)); return k == null ? null : [].concat(M.week[k]); }
  $('#where').onclick = () => {
    let B = view.b; const pn = p => p[lang === 'de' ? 0 : lang === 'en' ? 1 : 2], W = week()?.filter(i => M.par[i]);
    const fill = () => { D.innerHTML = (W?.length ? `<button type="button" class="wk" data-g="#${M.b[M.par[W[0]][3]][0]}.${M.par[W[0]][4]}" dir="auto">${esc(t('week', W.map(i => pn(M.par[i])).join(' / ')))}</button>` : '') + `<div class="row"><div class="seg">${M.b.map(([b]) => `<button type="button" data-b="${b}" aria-pressed="${b === B}">${esc(bname(b))}</button>`).join('')}</div></div><div class="grid">${len(B).map((_, i) => `<button type="button" data-g="#${B}.${i + 1}" ${B === cur.b && i + 1 === cur.c ? 'class="cur" aria-current="true"' : ''}>${i + 1}</button>`).join('')}</div><h2 style="margin-top:18px" dir="auto">${esc(t('portions'))}</h2><div class="parl">${M.par.filter(p => M.b[p[3]][0] === B).map(p => `<button type="button" data-g="#${B}.${p[4]}"><span dir="auto">${esc(pn(p))}</span><span class="mu">${p[4].replace('.', lang === 'de' ? ',' : ':')}</span></button>`).join('')}</div><button type="button" class="done">${esc(t('close'))}</button>`; };
    fill(); D.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.b) { B = b.dataset.b; return fill(); } D.close(); if (b.dataset.g) go(b.dataset.g); }; if (!D.open) D.showModal(); D.scrollTop = 0;
  };
  const mb = () => ((M.size.c + M.size.w + M.size.U + M.size.x + (tr.length ? tr : ['Zunz']).reduce((n, k) => n + M.size[k], 0)) * 1.25 / 1e6).toFixed(1).replace('.', lang === 'de' ? ',' : '.');
  function options() {
    const seg = (k, xs, now) => `<div class="seg">${xs.map(([v, s]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${[].concat(now).map(String).includes(String(v))}">${esc(s)}</button>`).join('')}</div>`, row = (h, b) => `<div class="row" dir="auto"><b>${esc(t(h))}</b>${b}</div>`;
    D.innerHTML = row('upto', seg('tr', M.tr, tr)) + row('uplines', seg('il', [[1, t('ilde')], ['e', t('ileng')], ['u', t('ilu')], ...Object.entries(OLD).map(([k, [n]]) => [k, nm(n)])], il)) + row('heb', seg('heb', [['a', t('hall')], ['v', t('hvow')], ['c', t('hcon')]], heb)) + row('size', seg('fs', [[.85, 'A−'], [1, 'A'], [1.2, 'A+'], [1.45, 'A++']], fs)) + row('lang', seg('lang', [['de', 'Deutsch'], ['en', 'English'], ['he', 'עברית']], lang))
      + ('serviceWorker' in navigator && window.caches ? row('off1', store.get('off') === ver + tr ? `<p style="margin:0" dir="auto">${esc(t('off3'))}</p>` : `<button type="button" class="chip" data-off>${esc(t('off2', mb()))}</button>`) : '') + `<button type="button" class="done">${esc(t('done'))}</button>`;
  }
  async function saveAll(b) { // Pakete laden und einzeln in den Zwischenspeicher legen
    b.disabled = true; const ks = [...new Set(['c', 'w', 'U', ...M.b.map(x => 'x-' + x[0]), ilTr(), ...(il.includes('e') ? ['JPS85'] : []), ...(tr.length ? tr : ['Zunz'])])], was = ver + tr, put = (c, p, x) => c.put(new URL(full(p), location.href).href, new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } }));
    try {
      const c = await caches.open('safran-daten'); let i = 0; for (const k of ks) { b.textContent = `${t('load')} ${Math.round(i++ / (ks.length + 1) * 100)} %`; const r = await fetch(full(`o/${k}.json`)); if (!r.ok) throw new Error(k); const es = Object.entries(await r.json()); for (let j = 0; j < es.length; j += 200) await Promise.all(es.slice(j, j + 200).map(([p, x]) => put(c, p, x))); }
      for (const p of ['m.json', ...LANGS.flatMap(l => [`mo-${l}.json`, `xk-${l}.json`]), 'xl-L.json', 'xl-T.json', 'xl-P.json', 's/lem.json', 's/he.json', 'k.json', ...(tr.length ? tr : ['Zunz']).map(k => `s/${k}.json`)]) await put(c, p, await get(p)); await c.add(new URL(full('relief.jpg'), location.href).href);
      store.set('off', was);
    } catch { toast(t('fail')); } if (D.open) options();
  }
  function settings() {
    options(); D.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; if ('off' in b.dataset) return saveAll(b); const { k, v } = b.dataset; if (!k) return D.close();
      if (k === 'tr') { tr = tr.includes(v) ? tr.filter(x => x !== v) : [...tr, v].slice(-3); store.set('tr', tr.join(',') || '-'); } else if (k === 'il') { il = il.includes(v) ? il.filter(x => x !== v) : [...il, v].slice(-3); store.set('il', il.join(',')); } else { store.set(k, v); if (k === 'heb') heb = v; else if (k === 'fs') fs = +v; else lang = v; }
      apply(); options(); if (cur.key === tr + '|' + ilKey()) render(); route();
    }; if (!D.open) D.showModal();
  }
  function apply() { document.documentElement.lang = lang; $('#sheet').dir = $('#dlg').dir = lang === 'he' ? 'rtl' : 'ltr'; document.documentElement.style.setProperty('--fs', fs); for (const k of ['prev', 'next']) $('#' + k).setAttribute('aria-label', t(k)); nav(PAGES.exec(view?.a || '')?.[1]); }
  async function start() {
    try { try { ver = await fetch('d/version.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }); store.set('ver', ver); } catch { ver = store.get('ver') || ''; } M = await get('m.json'); } catch { return failed($('#text'), start); }
    tr = tr.filter(k => M.tr.some(x => x[0] === k)); addEventListener('hashchange', route); route();
    if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === '127.0.0.1') navigator.serviceWorker?.register('sw.js').catch(() => {});
    if (window.caches) caches.open('safran-daten').then(async c => { for (const r of await c.keys()) if (!r.url.endsWith('v=' + ver)) c.delete(r); }).catch(() => {}); // alte Fassung wegräumen
  }
  apply(); start();
})();
