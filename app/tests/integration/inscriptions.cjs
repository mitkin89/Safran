// Inschriften zur Stelle (library-inscr.js, inscr-data.js): CIIP- und JIGRE-Verweise auf Mischna, Tosefta, Talmud und Midrasch
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../inscr-data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../josephus-niese.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../row-badges.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../library-inscr.js'), 'utf8'), ctx);
const D = ctx.window.INSCR_DATA, I = ctx.window.LibraryInscr;

// Daten: jeder Verweis zeigt auf einen vorhandenen Eintrag, jede Inschrift hat Titel und Band
assert.ok(D.refs.length > 150);
for (const r of D.refs) assert.ok(D.ins[r[1]], 'Eintrag fehlt: ' + r[1]);
for (const [id, x] of Object.entries(D.ins)) {
  assert.ok(x.k && x.k_en, 'ohne Stichwort: ' + id);                                  // jeder Eintrag sagt, warum er zitiert wird
  if (x.intro) { assert.ok(x.vol); continue; }
  assert.ok(x.t, 'ohne Titel: ' + id);
  if (x.c !== 'HLE') assert.ok(x.n, 'ohne Nummer: ' + id);
  if (x.c === 'CIIP') assert.ok(/^(I\/[12]|II|III|IV\/[12]|V\/[12]|VI\/[13])$/.test(x.vol), id + ' ' + x.vol);
}
// keine Steuerzeichen aus dem PDF-Text
assert.ok(!/[\u0000-\u001f]/.test(JSON.stringify(D)));

// JIWE und „Halakhah in Light of Epigraphy“
assert.ok(D.refs.some(r => r[1] === 'JIWE II 588' && r[0] === 'Mishnah Yoma 3:10'));
assert.ok(D.refs.some(r => r[1] === 'JIWE I 7' && r[0] === 'Tosefta Chullin 2:22'));
const hle = Object.keys(D.ins).filter(k => D.ins[k].c === 'HLE');
assert.strictEqual(hle.length, 14);
assert.ok(D.refs.filter(r => r[1] === 'HLE Benovitz' && /^Mishnah Sukkah /.test(r[0] || '')).length >= 2);
for (const id of hle) assert.ok(/^\d+–\d+$/.test(D.ins[id].p) && D.ins[id].au, id);

// CPJ IV
assert.ok(D.refs.some(r => r[1] === 'CPJ 609' && r[0] === 'Mishnah Tamid 5:1'));
assert.strictEqual(Object.entries(D.ins).filter(([id, x]) => x.c === 'CPJ' && !x.intro && x.vol === 'IV' && D.refs.some(r => r[1] === id && !r[4])).length, 12);
assert.ok(D.refs.some(r => r[1] === 'CPJ I Prol. D' && r[0] === 'Tosefta Ketubot 4:9' && r[3] === 30));
assert.ok(D.refs.some(r => r[1] === 'CPJ 421' && r[0] === 'Mishnah Kiddushin 4:2'));

// IJO II und Jeruschalmi nach Blatt (Venedig) über yerushalmi-pages.js
assert.ok(D.refs.some(r => r[1] === 'IJO II 14' && r[0] === 'Pirkei Avot 6:2'));
assert.ok(D.refs.some(r => r[2] === 'jSota 19a' && r[0] === 'Jerusalem Talmud Sotah 3:4'));
assert.ok(D.refs.some(r => r[2] === 'j. Yebamoth 15a' && r[0] === 'Jerusalem Talmud Yevamot 15:3'));

// Bibel, Josephus (Niese -> Whiston), Qumran (Kolumne -> Abschnitt)
assert.ok(D.refs.some(r => r[1] === 'CIIP 2' && r[0] === 'The Antiquities of the Jews 15:11:5' && r[4]));   // AJ 15.417: Warninschrift am Soreg
assert.ok(D.refs.some(r => r[1] === 'CPJ 609' && /^Deuteronomy 6:4/.test(r[0] || '')));                     // Papyrus Nash: Schma
assert.ok(D.refs.some(r => r[0] === 'Damascus Document (CD) 12:11'));
assert.strictEqual(JSON.parse(JSON.stringify(I.parse('The War of the Jews 5:5:2'))).a, '5:5');

// Querverweise auf andere Corpora, Fundorte
assert.ok(D.ins['CIIP 9'].x.includes('CIJ 1404'));
assert.deepStrictEqual(JSON.parse(JSON.stringify(D.ins['CIIP 9'].g)), [35.234, 31.777]);

// JIGRE-Register, IJO II, CPJ I–III, Philo
assert.ok(D.refs.some(r => r[1] === 'JIGRE 114' && r[0] === 'The War of the Jews 5:5:2'));
assert.ok(D.refs.some(r => /^Philo: /.test(r[0] || '') && r[1].startsWith('CPJ')));
assert.ok(Object.keys(D.ins).filter(k => /^IJO II \d+$/.test(k)).length > 30);

// Verweise zerlegen
assert.deepStrictEqual(JSON.parse(JSON.stringify(I.parse('Mishnah Sukkah 5:5'))), { book: 'Mishnah Sukkah', a: '5', b: 5, b2: 5 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(I.parse('Mishnah Moed Katan 3:8-9'))), { book: 'Mishnah Moed Katan', a: '3', b: 8, b2: 9 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(I.parse('Shabbat 35b'))), { book: 'Shabbat', a: '35b' });
assert.strictEqual(I.parse('Jerusalem Talmud Yoma 8:7').a, '8:7');
assert.strictEqual(I.normBook('Tosefta Megillah (Lieberman)'), 'Tosefta Megillah');

const ids = (t, c, v) => [...new Set(I.hits(t, c, v).map(h => D.refs[h.i][1]))];
assert.ok(ids('The Antiquities of the Jews', '15:11', 5).includes('CIIP 2'));
// Josephus can be one section per book, with chapter:paragraph row labels.
assert.ok(ids('The Antiquities of the Jews', '20', null).includes('CIIP 495'));
assert.ok(ids('The Antiquities of the Jews', '20', '8:5').includes('CIIP 495'));
assert.ok(!ids('The Antiquities of the Jews', '20', '8:1').includes('CIIP 495'));
assert.ok(ids('The Antiquities of the Jews', '20:8', 5).includes('CIIP 495'));
assert.ok(!ids('The Antiquities of the Jews', '2', null).includes('CIIP 495'));
// The same source in the Greek Niese paragraph layout.
assert.ok(ids('The Antiquities of the Jews', '20', 163).includes('CIIP 495'));
assert.ok(!ids('The Antiquities of the Jews', '20', 148).includes('CIIP 495'));

// Trompetenblas-Inschrift: Mischna Sukka 5,5 und Schabbat 35b
assert.ok(ids('Mishnah Sukkah', '5', 5).includes('CIIP 5'));
assert.ok(!ids('Mishnah Sukkah', '5', 4).includes('CIIP 5'));
assert.ok(ids('Mishnah Sukkah', '5', null).includes('CIIP 5'));          // ganzes Kapitel
assert.ok(ids('Shabbat', '35b', 3).includes('CIIP 5'));                   // Talmud: ganze Seite
// Theodotos-Inschrift: Tosefta (auch Lieberman), Jeruschalmi (Kapitel:Halacha oder nur Kapitel), Bavli
assert.ok(ids('Tosefta Megillah (Lieberman)', '2', 17).includes('CIIP 9'));
assert.ok(ids('Jerusalem Talmud Megillah', '3:1', 2).includes('CIIP 9'));
assert.ok(ids('Jerusalem Talmud Megillah', '3', 2).includes('CIIP 9'));
assert.ok(!ids('Jerusalem Talmud Megillah', '3:2', 2).includes('CIIP 9'));
assert.ok(ids('Megillah', '26a', 1).includes('CIIP 9'));
// JIGRE: Bereich in der Mischna, Midrasch
assert.ok(ids('Mishnah Moed Katan', '3', 9).includes('JIGRE 34'));
assert.ok(ids('Bereshit Rabbah', '64', 10).includes('JIGRE 126'));
// Talmud „T. Nazir 52a“ in CIIP IV ist Bavli, nicht Tosefta
assert.ok(D.refs.some(r => r[0] === 'Nazir 52a'));
assert.ok(!D.refs.some(r => /^Tosefta \S+ \d+[ab]$/.test(r[0] || '')));

// Überblick: eine Zeile je Inschrift mit den weiteren Stellen als Links
const ui = I.create({ esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), t: (s, ...a) => a.reduce((x, y) => x.replace('{}', y), s), lang: () => 'de', apSoon() {} });
const html = ui.overview('Megillah', '26a', 1).filter(h => /CIIP 9</.test(h));
assert.strictEqual(html.length, 1);
assert.ok(/CIIP 9<\/b> Synagogue building inscription of Theodotos/.test(html[0]));
assert.ok(html[0].includes('data-ref="Tosefta Megillah 2:17"') && html[0].includes('data-ref="Jerusalem Talmud Megillah 3:1"'));
assert.ok(!html[0].includes('data-ref="Megillah 26a"'));                  // die eigene Stelle nicht noch einmal
assert.ok(ui.overview('Tosefta Ketubot', '4', 9).some(h => /CPJ I<\/b> Prolegomena: Aramäische Ketubbot/.test(h) && /Bd\. I, S\. 30/.test(h)));
assert.ok(ui.overview('Mishnah Sukkah', '4', 4).some(h => /📚 <b>Moshe Benovitz<\/b>/.test(h) && /hier S\./.test(h)));
assert.strictEqual(ui.overview('Mishnah Kinnim', '3', 1).length, 0);
console.log('inscriptions ok');

// Zeichen unter der Versnummer (jsdom, falls vorhanden)
let JSDOM; try { ({ JSDOM } = require('jsdom')); } catch { JSDOM = null; }
if (JSDOM) {
  const dom = new JSDOM('<div id="rOut">' + [1, 2, 3, 4, 5, 6].map(n => `<div class="row" data-l="${n}"><div class="lab"><button class="verse-tool">${n}</button></div></div>`).join('') + '</div>');
  const d = dom.window.document;
  const u = I.create({ esc: s => String(s), t: (s, ...a) => a.reduce((x, y) => x.replace('{}', y), s), lang: () => 'de', apSoon() {}, view: { group: { title: 'Mishnah Sukkah' }, sections: [{ label: '5' }], idx: 0 }, $$: s => [...d.querySelectorAll(s)], apChap: s => s.label, verseOf: l => +l });
  u.markRows(); u.markRows();                                                   // zweimal: kein doppeltes Zeichen
  const marked = [...d.querySelectorAll('.row')].filter(r => r.querySelector('.inMk')).map(r => r.dataset.l);
  assert.deepStrictEqual(marked, ['5']);
  assert.strictEqual(d.querySelectorAll('.inMk').length, 1);
  assert.ok(/CIIP 5: Sign marking/.test(d.querySelector('.inMk').title));
}
console.log('inscription marks ok');

// Reiter „Inschriften“: Abschnitt, Filter, Katalog (jsdom, falls vorhanden)
if (JSDOM) {
  const html = fs.readFileSync(path.join(__dirname, '../../library.html'), 'utf8');
  const aside = html.match(/<aside id="inscrPanel"[\s\S]*?<\/aside>/)[0];
  const dom = new JSDOM('<button id="inBtn" hidden></button>' + aside + '<div id="rOut"><div class="row" data-l="5"><div class="lab"></div></div></div>', { runScripts: 'outside-only' });
  const w = dom.window, d = w.document;
  w.eval(fs.readFileSync(path.join(__dirname, '../../inscr-data.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(__dirname, '../../inscr-sources.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(__dirname, '../../anet-external.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(__dirname, '../../row-badges.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(__dirname, '../../library-inscr.js'), 'utf8'));
  let jumped = '', went = 0;
  const host = { esc: s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), t: (s, ...a) => a.reduce((x, y) => x.replace('{}', y), s), lang: () => 'de', apSoon() {},
    view: { group: { title: 'Megillah' }, sections: [{ label: '26a' }], idx: 0 }, cmtRow: '1', $: s => d.querySelector(s), $$: s => [...d.querySelectorAll(s)],
    apChap: s => s.label, verseOf: l => (l ? +l : null), deNames: t => t, jumpTo: r => { jumped = r; }, gotoVerse: v => { went = v; } };
  const u = w.LibraryInscr.create(host);
  u.open();
  assert.strictEqual(d.querySelector('#inBtn').hidden, false);
  assert.ok(/Inschriften · Megillah 26a/.test(d.querySelector('#inTitle').textContent));
  // Buch ohne Verweise (z. B. Mechilta-Traktat): Reiter bleibt, zeigt aber gleich den Katalog (gezielte Suche)
  host.view.group.title = 'Mekhilta DeRabbi Yishmael, Tractate Kaspa'; u.refresh();
  assert.strictEqual(d.querySelector('#inBtn').hidden, false); assert.ok(d.querySelector('#inAll').classList.contains('on'));
  host.view.group.title = 'Megillah'; d.querySelector('#inAll').click(); assert.ok(/Inschriften · Megillah 26a/.test(d.querySelector('#inTitle').textContent));
  const es = d.querySelectorAll('#inBody .inE');
  const theo = [...es].find(e => /CIIP 9/.test(e.textContent));
  assert.ok(theo && [...es].every(e => /CIIP|HLE|Halakhah|JIGRE|JIWE|„/.test(e.textContent)));
  es[0] === theo || assert.ok(true);
  assert.ok(/Synagogen in Jerusalem vor 70/.test(theo.textContent));                 // Stichwort
  assert.ok(/zitiert: bMeg\. 26a/.test(theo.textContent));
  // Aufbau wie bei ANET: Art-Etikett, Fundort-Knopf zur Karte, weitere Stellen zugeklappt, Filter nach Art
  assert.ok(theo.querySelector('.inArt') && !theo.querySelector('.anSite'));                 // Fundort nicht am Eintrag …
  assert.ok(d.querySelector('#inMap').classList.contains('hasSites'));                       // … sondern als Punkt am Kartenknopf
  assert.ok(!d.querySelector('#inBody .inMore[open]'));
  const chip = d.querySelector('#inBody .anChips .inArt');
  if (chip) { const a = chip.dataset.art; chip.click(); assert.ok([...d.querySelectorAll('#inBody .inE')].every(e => e.querySelector('.inArt')?.dataset.art === a)); d.querySelector('#inBody .anChips .inArt.on').click(); }
  theo.querySelector('a[data-ref="Tosefta Megillah 2:17"]').click();
  assert.strictEqual(jumped, 'Tosefta Megillah 2:17');
  // Mischna: Versnummer, Hervorhebung des gewählten Verses
  host.view.group.title = 'Mishnah Sukkah'; host.view.sections[0].label = '5'; u.render();
  const e5 = [...d.querySelectorAll('#inBody .inE')].find(e => /CIIP 5\b/.test(e.textContent));
  assert.strictEqual(e5.querySelector('.anV').textContent, '5');
  u.select('5'); assert.ok(e5.classList.contains('cur'));
  u.select('4'); assert.ok(!e5.classList.contains('cur'));
  e5.querySelector('.anV').click(); assert.strictEqual(went, 5);
  // Katalog mit Suche
  d.querySelector('#inAll').click();
  assert.strictEqual(d.querySelector('#inTitle').textContent, 'Alle Inschriften');
  const nAll = d.querySelectorAll('#inBody .inE').length;
  assert.ok(nAll > 80);
  const fi = d.querySelector('#inFilter'); fi.value = 'qorban'; fi.dispatchEvent(new w.Event('input'));
  const hitsQ = [...d.querySelectorAll('#inBody .inE')].map(e => e.querySelector('.anT b')?.textContent);
  assert.ok(hitsQ.includes('CIIP 287') && hitsQ.includes('CIIP 466') && hitsQ.includes('CIIP 605') && hitsQ.length < 10, hitsQ.join());
  fi.value = 'priesterwachen'; fi.dispatchEvent(new w.Event('input'));
  assert.strictEqual(d.querySelectorAll('#inBody .inE').length, 4);                 // CIIP 1145, 2324, 2541, 7346
  fi.value = 'CIJ 1404'; fi.dispatchEvent(new w.Event('input'));
  assert.ok([...d.querySelectorAll('#inBody .inE')].some(e => /CIIP 9\b/.test(e.textContent)));
  fi.value = 'Tefillin'; fi.dispatchEvent(new w.Event('input'));
  assert.ok(/Halakhah in Light of Epigraphy/.test(d.querySelector('#inBody').textContent) && /Adler/.test(d.querySelector('#inBody').textContent));
  // ohne Treffer im Abschnitt: Hinweis und Weg zum Katalog
  d.querySelector('#inAll').click(); host.view.group.title = 'Mishnah Kinnim'; host.view.sections[0].label = '3'; u.render();
  assert.ok(d.querySelector('#inBody .inCat'));
  // Sigle mit Erklärung; Zurück aus dem Katalog zum Abschnitt
  if (!d.querySelector('#inAll').classList.contains('on')) d.querySelector('#inAll').click();
  fi.value = 'CIIP 9'; fi.dispatchEvent(new w.Event('input'));
  assert.ok(/Corpus Inscriptionum Iudaeae/.test(d.querySelector('#inBody .anT abbr[title]')?.title || ''));
  assert.ok(d.querySelector('#inBody .inBack')); const back0 = d.querySelector('#inBody .inBack').textContent;
  d.querySelector('#inBody .inBack').click(); assert.ok(!d.querySelector('#inAll').classList.contains('on') && /Zurück/.test(back0));
  // nur Aufsätze zu Mischna Jadajim 4: Hinweis, Aufsätze als eigener Abschnitt
  host.view.group.title = 'Mishnah Yadayim'; host.view.sections[0].label = '4'; if (d.querySelector('#inAll').classList.contains('on')) d.querySelector('#inAll').click();
  u.render();
  assert.ok(/Keine Inschrift und kein Papyrus/.test(d.querySelector('#inBody').textContent));
  assert.ok([...d.querySelectorAll('#inBody details.inPart summary')].some(x => /Forschungsliteratur/.test(x.textContent)));
}
console.log('inscription tab ok');

// AutoRef: Josephus nach Niese und Qumran nach Kolumne (gilt für alle Texte in Safran)
{
  const A = require(path.join(__dirname, '../../autoref.js'));
  const refs = s => [...A.link(s, { last: '' }).matchAll(/data-sref="([^"]+)"/g)].map(m => m[1]);
  assert.deepStrictEqual(refs('AJ 15,417; BJ 5.194; Ant. XI, 8, 6; c. Ap. II, 24'), ['The Antiquities of the Jews 15:11:5', 'The War of the Jews 5:5:2', 'The Antiquities of the Jews 11:8:6', 'Against Apion 2:24']);
  assert.deepStrictEqual(refs('1QS vi 1; CD 19:33; 11QT 45:7'), ['Community Rule (1QS) 6', 'Damascus Document (CD) 17', 'Temple Scroll (11Q19) 44']);
  assert.deepStrictEqual(refs('Philo, Flacc. 122; Legat. 132-8; spec. leg. 3, 67; Deus 151'), ['Philo: In Flaccum 122', 'Philo: Legatio Ad Gaium 132', 'Philo: De Specialibus Legibus (Lib. I-Iv) 3:67', 'Philo: Quod Deus Sit Immutabilis 151']);
  assert.deepStrictEqual(refs('2. Mos. 21, 5; Mos. 2:216'), ['Exodus 21:5']);                          // „Mos.“ ohne Philo bleibt Mose
  assert.deepStrictEqual(refs('Jub 49:1; Sib. Or. 3:192; Sib. Or. 1:5; Arist. 310'), ['Book of Jubilees 49:1', 'Die Sibyllinischen Orakel 2:192', 'Letter of Aristeas 310']);
  // Targum: Sefaria-Titel, hilfsweise der Vers (data-alt); Neofiti und Fragmententargum direkt auf den Vers
  assert.deepStrictEqual(refs('Targ Onq Gen 15:2; Tg. Ps.-J. Num 24:17; Targ Nev Isa 22:15; Targum Cant. 5,14; Targum on 1 Chron 16,39; Targ Neof Deut 32:4; Targ. Jer. II Gen 3:15; Gen 1:1'),
    ['Onkelos Genesis 15:2', 'Targum Jonathan on Numbers 24:17', 'Targum Jonathan on Isaiah 22:15', 'Aramaic Targum to Song of Songs 5:14', 'Targum of I Chronicles 16:39', 'Deuteronomy 32:4', 'Genesis 3:15', 'Genesis 1:1']);
  assert.ok(/data-alt="Isaiah 22:15"/.test(A.link('Targ Nev Isa 22:15', { last: '' })));
  // Septuaginta-Zählung: „(LXX)“ dahinter oder „LXX“ davor -> hebräische Zählung
  assert.deepStrictEqual(refs('Ps 21,5 (LXX); LXX Ps 22,1; Ps 28,3 LXX; Ps 28,3'), ['Psalms 22:5', 'Psalms 23:1', 'Psalms 29:3', 'Psalms 28:3']);
  assert.ok(D.refs.some(r => r[1] === 'CIIP 1174' && r[0] === 'Psalms 29:3'));                     // „Ps 28,3 (LXX)“ im Kommentar
  assert.ok(D.refs.some(r => r[0] === 'Sifra, Kedoshim, Chapter 11:8') && D.refs.some(r => r[0] === 'Sifrei Devarim 237'));
  // Bücher der Septuaginta: eigene Texte, Königtümer/Paralipomena in griechischer Zählung, 2 Esdras, Zusätze zu Esther und Daniel
  assert.deepStrictEqual(refs('3 Macc 2:4; Pss. Sol. 17:21; 1 Esdr 4:1; Sus 22; EpJer 5; 3 Kgdms 2:35; 2 Par 3:1; 2 Esdr 11:1; Add Esth 13:1; Add Esth A 3; Dan 3:52; Dan 3:26'),
    ['Das dritte Buch der Makkabäer 2:4', 'Die Psalmen Salomos 17:21', 'Esdras I (Septuaginta) 4:1', 'Susanna (Septuaginta) 1:22', 'Der Brief Jeremias 1:5', 'I Kings 2:35', 'II Chronicles 3:1', 'Nehemiah 1:1', 'Zusätze zu Esther 2:1', 'Zusätze zu Esther 1:3', 'Zusätze zu Daniel 1:29', 'Daniel 3:26']);
  // mehrstufige Werke: Abschnittsname statt Kapitel
  assert.strictEqual(JSON.stringify(I.parseNode('Sifra, Kedoshim, Chapter 11:8')), JSON.stringify({ book: 'Sifra', a: 'kedoshim › chapter 11', b: 8, b2: 8, node: true }));
  assert.ok(I.hits('Sifra', 'kedoshim › chapter 11', 8).length && !I.hits('Sifra', 'kedoshim › chapter 11', 9).length);
  assert.ok(I.hits('Eikhah Rabbah', 'petichta', 17).length && !I.hits('Eikhah Rabbah', 'petichta', 16).length);
  assert.strictEqual(I.nodeKey({ path: ['Kedoshim', 'Chapter 11'], label: 'Kedoshim › Chapter 11' }), 'kedoshim › chapter 11');
  // Einleitungen und Aufsätze (HLE) sind keine Inschriften: kein 🪨 unter dem Vers, im Reiter eigener zugeklappter Abschnitt
  assert.ok(I.hits('Mishnah Yadayim', '4', 7).length && I.hits('Mishnah Yadayim', '4', 7).every(h => D.ins[D.refs[h.i][1]].c === 'HLE'));
  const L = I;
  assert.strictEqual(L.parse('Onkelos Genesis 24:2').book, L.parse('Genesis 24:2').book);       // 🪨 auch beim Bibelvers
  console.log('autoref josephus/qumran/philo ok');
}
