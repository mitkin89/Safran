'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const window = {};
for (const file of [
  'library-midrash-rabbah.js',
  ...['berakhot', 'peah', 'demai', 'kilayim', 'sheviit', 'terumot', 'maasrot',
    'maaser-sheni', 'challah', 'orlah', 'bikkurim',
    'shabbat', 'eruvin', 'pesachim', 'shekalim', 'yoma', 'sukkah', 'beitzah',
    'rosh-hashanah', 'taanit', 'megillah', 'moed-katan', 'chagigah',
    'yevamot', 'ketubot', 'nedarim', 'nazir', 'sotah', 'gittin', 'kiddushin',
    'bava-kamma', 'bava-metzia', 'bava-batra', 'sanhedrin', 'makkot', 'shevuot',
    'avodah-zarah', 'horayot', 'niddah'].flatMap(slug => [
    `yerushalmi-maagarim/${slug}.js`, `yerushalmi-context/${slug}.js`
  ])
]) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {window, URL, URLSearchParams});
}
const book = window.YERUSHALMI_BOOKS['Jerusalem Talmud Berakhot'];
const peah = window.YERUSHALMI_BOOKS['Jerusalem Talmud Peah'];
const demai = window.YERUSHALMI_BOOKS['Jerusalem Talmud Demai'];
function at(section, pos, word, edition = book, chapter = 1, halakha = 1) {
  const address = JSON.stringify([chapter - 1, halakha - 1, section - 1]);
  const index = pos - 1;
  const row = edition.units[address]?.[2].find(r => r[0] === index);
  return window.MidrashRabbah.card(edition, row, null, 'local', word, [address, index]);
}

function checkCoverage(book, sections, count, expected) {
  const data = window.YERUSHALMI_CONTEXT[book.title];
  assert.equal(data.textHash, book.textHash);
  assert.deepEqual(Object.keys(data.units), Object.keys(book.units));
  assert.equal(Object.keys(data.units).length, sections);
  const chapters = Array(expected.length).fill(0);
  const halakhot = new Set();
  for (const [address, [size, , rows, start]] of Object.entries(book.units)) {
    const [ch, hal, section] = JSON.parse(address);
    assert.ok(section > 0);
    halakhot.add(ch + ':' + hal);
    const ids = data.units[address];
    assert.equal(ids.length, size);
    for (let i = 0; i < start; i++) assert.equal(ids[i], null);
    for (let i = start; i < size; i++) {
      const [word, lemma, grammar, gloss, status] = data.readings[ids[i]];
      assert.ok(word && lemma && grammar && gloss);
      const card = at(section + 1, i + 1, word, book, ch + 1, hal + 1);
      const proposal = card.analyses[0];
      assert.equal(proposal.lemma, lemma);
      assert.equal(proposal.description, grammar);
      assert.equal(proposal.gloss, gloss);
      assert.equal(proposal.method, 'grammar');
      if (proposal.cardEntry) {
        assert.equal(card.analyses.length, 1);
        assert.equal(card.maagarim.scope, 'place');
        assert.equal(card.maagarim.analyses.length, 1);
        assert.equal(proposal.head, proposal.cardEntry.lemma);
        assert.equal(proposal.root, proposal.cardEntry.root);
        assert.equal(proposal.academy.code, proposal.cardEntry.code);
      }
      if (status === 'Formvergleich') assert.match(card.badge, /Formvergleich/);
      if (status === 'Nachprüfen') assert.equal(card.status, 'partial');
      if (rows.some(r => r[0] === i)) assert.ok(card.maagarim.links.length);
      chapters[ch]++;
    }
  }
  assert.equal(halakhot.size, count);
  assert.deepEqual(chapters, expected);
}

test('Berakhot covers all nine chapters, excluding the Mishnah and headings', () => {
  checkCoverage(book, 597, 58, [5794, 5639, 3887, 5208, 3359, 3129, 2354, 2632, 6143]);
});

test('Peah covers all eight chapters, excluding the Mishnah and headings', () => {
  checkCoverage(peah, 347, 55, [5502, 1442, 1992, 1655, 1337, 1788, 2330, 2014]);
});

test('Demai covers all seven chapters, excluding the Mishnah and headings', () => {
  checkCoverage(demai, 256, 44, [2625, 2488, 1706, 1329, 1901, 2792, 1798]);
});

test('Demai uses the position and vowels to distinguish names, tithing and tenancy terms', () => {
  for (const [ch, hal, sec, pos, word, gloss] of [
    [1,1,3,36,'לָא','La'], [1,3,6,70,'לָא','nicht'],
    [2,2,7,6,'עַם','Am ha-Aretz'],
    [4,3,2,10,'טְבוּלִין','noch abgabepflichtig'], [7,4,5,50,'טְבוּל','eingetaucht'],
    [6,1,4,1,'הַחוֹכֵר','Pächter mit fester Naturalpacht'],
    [6,1,4,3,'הַשּׂוֹכֵר','Pächter mit Geldpacht'], [6,1,4,5,'הַמְקַבֵּל','Teilpächter']
  ]) {
    assert.equal(at(sec, pos, word, demai, ch, hal).analyses[0].gloss, gloss);
  }
  const noun = at(4, 5, 'מַעֲשֵׂר', demai, 1, 2).analyses[0];
  const verb = at(7, 41, 'מְעַשֵּׂר', demai, 2, 1).analyses[0];
  assert.equal(noun.lemma, 'מעשר');
  assert.match(noun.description, /Substantiv/);
  assert.equal(verb.lemma, 'עשר');
  assert.match(verb.description, /Piʿel, Partizip/);
  assert.ok(!at(4, 5, 'מְעַשֵּׂר', demai, 1, 2).analyses.some(a => a.method === 'grammar'));
  const time = at(10, 50, 'אִיתְמֹל', demai, 4, 1).analyses[0];
  assert.equal(time.gloss, 'gestern');
  assert.match(time.note, /Sokoloff S. 81.*Satzbeleg/);
});

test('Demai annotates split and joined words without shifting the reader positions', () => {
  for (const [i, word] of ['יְדֵ','י'].entries()) {
    const card = at(10, 34 + i, word, demai, 3, 1);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'יד');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 2'));
  }
  const joined = at(3, 12, 'אִםמְעַשְּׂרִין', demai, 5, 6);
  assert.equal(joined.status, 'partial');
  assert.match(joined.analyses[0].note, /אם מעשרין/);
});

test('Peah distinguishes names, agricultural terms and inflected forms at their positions', () => {
  for (const [ch, hal, sec, pos, word, gloss] of [
    [1,1,2,10,'אִימִּי','Immi'], [1,1,2,32,'בִּיכּוּרִים','Erstlingsfrüchte'],
    [1,5,4,32,'פְּרָט','ausgenommen'], [7,3,2,4,'פֶּרֶט','abgefallene Einzelbeere'],
    [5,2,3,28,'וּשְׁכָחוֹ','und er vergaß ihn'], [6,1,8,51,'וּשָׁכְחוּ','und sie vergaßen'],
    [6,1,5,1,'הֶבְקֵר','herrenloses Gut'], [6,2,4,70,'הַבָּקָר','das Vieh']
  ]) {
    assert.equal(at(sec, pos, word, peah, ch, hal).analyses[0].gloss, gloss);
  }
  const drivers = at(7, 23, 'וְחַמְרֵיהוּן', peah, 7, 3).analyses[0];
  assert.equal(drivers.gloss, 'und ihre Eseltreiber');
  assert.match(drivers.note, /Sokoloff S. 57.*Satzbeleg/);
  for (const [i, word] of ['חֲנוּ','יוֹ','ת'].entries()) {
    const card = at(4, 10 + i, word, peah, 1, 5);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'חנות');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 3'));
  }
  for (const other of [at(5, 1, 'הַבָּקָר', peah, 6, 1),
    at(5, 1, 'הֶבְקֵר', {...peah, textHash:'wrong'}, 6, 1)]) {
    assert.ok(!other.analyses.some(a => a.method === 'grammar'));
  }
});

test('sentence evidence and split tokens stay at their own positions', () => {
  for (const [ch, hal, sec, pos, word, gloss] of [
    [1,2,4,26,'חַכִּים','erkennt'], [2,3,13,32,'פְלִיגָא','steht im Widerspruch'],
    [3,4,15,10,'קָטַר','bindend'], [4,1,33,278,'מְחָטִין','Nadeln'],
    [5,2,5,65,'אִדְכָּר','erwähnte im Gebet'], [6,8,2,82,'חַמְרָא','Wein'],
    [7,5,5,48,'טָעַם','kostet'], [8,1,9,8,'עֲבִד','handelte'], [9,2,3,6,'זִיקָא','Komet']
  ]) {
    const a = at(sec, pos, word, book, ch, hal).analyses[0];
    assert.equal(a.gloss, gloss);
    assert.match(a.note, /Sokoloff.*Satzbeleg/);
  }
  for (const [i, word] of ['בְּהִמָּ','צְאוֹ'].entries()) {
    const card = at(12, 33 + i, word, book, 5, 1);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'מצא');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 2'));
  }
});

test('same root, distinct verbal forms, also without a positional Academy record', () => {
  const first = at(9, 6, 'מִתְחַמְיָא');
  const second = at(9, 11, 'מִתְחַמְיָא');
  assert.equal(first.maagarim, undefined);
  assert.ok(second.maagarim.links.length);
  assert.equal(first.analyses[0].lemma, 'חמי');
  assert.match(first.analyses[0].description, /Infinitiv/);
  assert.match(first.analyses[0].note, /Dalman.*349/);
  assert.notEqual(first.analyses[0].note, second.analyses[0].note);
  const finite = at(9, 22, 'דְּיִתְחַמּוּן').analyses[0];
  assert.equal(finite.lemma, 'חמי');
  assert.match(finite.description, /Imperfekt 3. m. Pl./);
  assert.equal(at(6, 17, 'שְׁנַיִם').analyses[0].gloss, 'zwei');
  assert.equal(at(23, 68, 'שָׁנִים').analyses[0].gloss, 'Jahre');
});

test('preserves differing Academy analyses and rejects other addresses, readings and editions', () => {
  const card = at(12, 8, 'לְשַׁקֵּעַ');
  assert.equal(card.status, 'partial');
  assert.match(card.analyses[0].description, /Piʿel oder Qal/);
  assert.equal(card.analyses[0].cardEntry, undefined);
  const same = at(2, 11, 'נִכְנָסִין');
  assert.equal(same.analyses.length, 1);
  assert.equal(same.analyses[0].cardEntry.academy.code, '14812');
  assert.equal(same.analyses[0].cardEntry.description, 'Nifal · Partizip');
  assert.equal(same.analyses[0].gloss, 'treten ein');
  assert.match(card.analyses[1].description, /Qal/);
  assert.equal(card.analyses[1].academy.corpus, 'yerushalmi');
  for (const other of [at(9, 6, 'מתחמיא'), at(9, 6, 'מִתְחַמְיָא', {...book, textHash:'wrong'}),
    at(9, 5, 'מִתְחַמְיָא'), at(1, 1, 'מִתְחַמְיָא')]) {
    assert.ok(!other.analyses.some(a => a.method === 'grammar'));
  }
});

test('Jerusalem keeps alternative Academy entries and conflicting readings separate', () => {
  for (const [name, ch, hal, section, pos, word, codes] of [
    ['Ketubot', 1, 2, 7, 35, 'הָעַיִן', ['23544', '23546']],
    ['Ketubot', 8, 1, 4, 17, 'מִכְרָהּ', ['17523', '17529']],
    ['Berakhot', 3, 5, 10, 16, 'נָתַן', ['21163', '21163']],
    ['Berakhot', 1, 1, 23, 133, 'יְחַזֵּק', ['10222']],
    ['Avodah Zarah', 1, 6, 6, 62, 'עוּבַּר', ['22960']],
    ['Avodah Zarah', 2, 3, 2, 20, 'חַד', ['9928']]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const card = at(section, pos, word, edition, ch, hal);
    const [proposal, ...others] = card.analyses;
    assert.equal(proposal.cardEntry, undefined, word);
    assert.equal(proposal.academy, undefined, word);
    assert.deepEqual(others.map(a => a.academy.code), codes, word);
    assert.match(card.hints.join(' '), /separat/, word);
  }
});

test('Only a matching positional head can supply the pointed form and root', () => {
  const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud Avodah Zarah'];
  const address = '[4,11,10]', index = 24;
  const record = edition.units[address][2].find(r => r[0] === index);
  const card = at(11, 25, 'שֵׂיעָר', edition, 5, 12);
  assert.equal(card.analyses.length, 1);
  assert.equal(card.analyses[0].head, 'שֵׂעָר');
  assert.equal(card.analyses[0].lemma, 'שׂער');
  assert.doesNotMatch(card.hints.join(' '), /separat/);

  const example = [...record.slice(1), 2];
  const comparison = window.MidrashRabbah.card(edition, null, example, 'local', 'שֵׂיעָר', [address, index]);
  assert.equal(comparison.maagarim.scope, 'form');
  assert.equal(comparison.analyses[0].cardEntry, undefined);
  assert.equal(comparison.analyses.length, 2);

  // שׁ statt שׂ ist ein anderes Wort; Voll- statt Mangelschreibung (שִׂיעָר / שׂער) dieselbe Grundform
  for (const [label, n] of [['שֵׁעָר', 2], ['שִׂיעָר', 1]]) {
    const readings = edition.readings.slice();
    readings[record[1]] = ['שיער', [[label, '33552', '']], null, null];
    const distinct = at(11, 25, 'שֵׂיעָר', {...edition, readings}, 5, 12);
    assert.equal(distinct.analyses.length, n, label);
  }
});

for (const [tractate, sections, halakhot, chapters] of [
  ['Kilayim', 266, 56, [2024, 2344, 1591, 1596, 1310, 1280, 1039, 1655, 3183]],
  ['Sheviit', 334, 56, [1321, 1966, 1316, 1908, 1431, 2614, 1415, 2025, 1894, 1984]],
  ['Terumot', 370, 48, [3225, 2135, 1423, 2102, 1506, 1108, 1811, 4400, 896, 1453, 2160]],
  ['Maasrot', 166, 20, [2454, 2199, 2173, 1103, 1696]],
  ['Maaser Sheni', 217, 24, [2305, 1745, 2003, 2978, 3469]],
  ['Challah', 160, 19, [3496, 1817, 2209, 2230]],
  ['Orlah', 155, 21, [3106, 2998, 2201]],
  ['Bikkurim', 122, 21, [2564, 2183, 1644]],
  ['Shabbat', 631, 122, [6783, 3148, 3525, 1201, 1065, 3666, 6592, 1804, 1939, 1030, 1397, 1405, 864, 2069, 686, 1650, 1156, 635, 2127, 667, 0, 0, 0, 0]],
  ['Eruvin', 321, 94, [4933, 1637, 3099, 1311, 2648, 2711, 1681, 1382, 1069, 2393]],
  ['Pesachim', 429, 86, [3961, 3998, 1972, 2875, 3588, 3110, 5151, 2458, 1898, 1979]],
  ['Shekalim', 194, 32, [1992, 1959, 1525, 2099, 2327, 2889, 1241, 930]],
  ['Yoma', 311, 51, [3852, 2371, 3149, 2109, 3301, 2191, 1331, 3037]],
  ['Sukkah', 156, 49, [3230, 1531, 2140, 1771, 2342]],
  ['Beitzah', 149, 46, [3746, 2099, 1243, 1193, 1848]],
  ['Rosh Hashanah', 124, 36, [4963, 2106, 1839, 1740]],
  ['Taanit', 205, 40, [4112, 3958, 2530, 7465]],
  ['Megillah', 194, 38, [10039, 1991, 2647, 3459]],
  ['Moed Katan', 137, 24, [2970, 1019, 7661]],
  ['Chagigah', 126, 23, [3530, 5329, 3777]],
  ['Yevamot', 495, 133, [3700, 2611, 2337, 3855, 1523, 1848, 1852, 4561, 1025, 2977, 2148, 2366, 2697, 512, 2274, 1809]],
  ['Ketubot', 396, 120, [3906, 2936, 3029, 3833, 3061, 1401, 2060, 1581, 2754, 1142, 1866, 2198, 2314]],
  ['Nedarim', 252, 94, [1894, 807, 1965, 1497, 1024, 2165, 840, 1218, 1264, 1702, 1765]],
  ['Nazir', 250, 55, [1808, 2028, 1663, 1747, 1939, 3872, 3301, 1412, 2043]],
  ['Sotah', 308, 73, [4245, 2323, 2676, 943, 2755, 915, 2364, 2640, 4045]],
  ['Gittin', 274, 75, [3006, 1592, 2126, 2745, 3794, 1821, 1990, 2000, 2243]],
  ['Kiddushin', 286, 43, [12454, 4041, 4932, 4346]],
  ['Bava Kamma', 190, 85, [1516, 1134, 1768, 1779, 1010, 1143, 866, 1089, 1298, 902]],
  ['Bava Metzia', 189, 84, [1146, 1677, 848, 1413, 2134, 847, 561, 512, 929, 623]],
  ['Bava Batra', 184, 76, [618, 1210, 1721, 819, 812, 613, 312, 2220, 1536, 1207]],
  ['Sanhedrin', 498, 89, [5812, 2935, 3267, 1251, 1343, 2414, 5645, 1618, 1812, 7437, 2145]],
  ['Makkot', 47, 16, [1254, 1649, 151]],
  ['Shevuot', 233, 58, [3105, 1281, 2669, 2218, 1693, 2170, 1954, 1956]],
  ['Avodah Zarah', 292, 60, [3873, 5887, 3694, 2652, 2553]],
  ['Horayot', 102, 20, [2459, 1496, 5273]],
  ['Niddah', 79, 19, [2696, 1850, 2106, 31]]
]) {
  test(tractate + ' covers all discussion words and preserves Maagarim links', () => {
    checkCoverage(window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + tractate], sections, halakhot, chapters);
  });
}

test('Zeraim distinguishes names, agricultural terms and the declaration of first fruits', () => {
  for (const [tractate, ch, hal, sec, pos, word, gloss] of [
    ['Kilayim', 1, 1, 2, 6, 'כִּלְאַיִם', 'Mischarten'],
    ['Sheviit', 1, 1, 2, 78, 'שְׁבִיעִית', 'Sabbatjahr'],
    ['Terumot', 1, 1, 5, 6, 'חִיָיה', 'Chijja'],
    ['Terumot', 4, 7, 5, 10, 'מְדוּמָּע', 'mit Hebegabe vermischtes Gut'],
    ['Maasrot', 1, 4, 8, 37, 'טוֹבֶלֶת', 'begründet die Zehntpflicht'],
    ['Maasrot', 1, 4, 8, 42, 'טוֹבֵל', 'begründet die Zehntpflicht'],
    ['Maaser Sheni', 1, 1, 18, 25, 'מְחַלֵּל', 'löst aus'],
    ['Challah', 1, 3, 7, 68, 'חַלָּה', 'Teighebe'],
    ['Orlah', 1, 3, 6, 13, 'בְּרִיכָה', 'Absenker'],
    ['Orlah', 1, 1, 16, 13, 'רְבָעִי', 'Ertrag des vierten Jahres'],
    ['Bikkurim', 1, 1, 6, 81, 'קוֹרֵא', 'rezitiert']
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + tractate];
    assert.equal(at(sec, pos, word, edition, ch, hal).analyses[0].gloss, gloss, tractate);
  }
});

test('Bikkurim marks split titles and separates verified citations from OCR hints', () => {
  const bikkurim = window.YERUSHALMI_BOOKS['Jerusalem Talmud Bikkurim'];
  for (const [i, word] of ['רִבִּ', 'י'].entries()) {
    const card = at(4, 60 + i, word, bikkurim, 1, 5);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'רבי');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 2'));
  }
  const son = at(13, 74, 'בְּרִי', bikkurim, 3, 3).analyses[0];
  assert.equal(son.gloss, 'mein Sohn');
  assert.match(son.note, /Sokoloff S. 53.*Satzbeleg/);
  assert.doesNotMatch(son.note, /Suchhinweis/);
  assert.ok(!at(13, 74, 'בָּרִי', bikkurim, 3, 3).analyses.some(a => a.method === 'grammar'));
});

test('Moed distinguishes context, vowel patterns and inflection in each tractate', () => {
  for (const [tractate, ch, hal, sec, pos, word, gloss] of [
    ['Shabbat', 1, 1, 3, 54, 'הוֹצָאה', 'Hinaustragen'],
    ['Eruvin', 2, 4, 2, 2, 'פיס׳', 'Abschnitt'],
    ['Pesachim', 5, 1, 4, 12, 'שְׁחָטוֹ', 'er schlachtete es'],
    ['Pesachim', 7, 5, 4, 6, 'שָׁחֲטוּ', 'sie schlachteten'],
    ['Shekalim', 1, 1, 2, 16, 'תְּרוּמַת', 'Entnahme aus'],
    ['Yoma', 3, 6, 2, 19, 'לְבִישָׁה', 'Anziehen der Kleider'],
    ['Sukkah', 5, 1, 2, 162, 'הֵי', 'hier hast du'],
    ['Beitzah', 1, 1, 2, 3, 'שֶׁנּוֹלְדָה', 'das gelegt wurde'],
    ['Rosh Hashanah', 1, 2, 3, 36, 'תְּרוּעָה', 'unterbrochener Schofarton'],
    ['Taanit', 1, 1, 2, 5, 'גְּשָׁמִים', 'Regenfälle'],
    ['Megillah', 1, 9, 10, 66, 'קוֹרֵא', 'liest vor'],
    ['Moed Katan', 1, 1, 3, 91, 'הָרֶגֶל', 'das Wallfahrtsfest'],
    ['Moed Katan', 1, 10, 3, 9, 'בָּרֶגֶל', 'mit dem Fuß'],
    ['Chagigah', 1, 1, 2, 4, 'בָּרְאִיָיה', 'Erscheinen im Tempel'],
    ['Chagigah', 2, 3, 3, 110, 'רְאָיָיה', 'Beweis']
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + tractate];
    assert.equal(at(sec, pos, word, edition, ch, hal).analyses[0].gloss, gloss, tractate);
  }
});

test('Rosh Hashanah keeps the two reader positions of a word divided by a zero-width joiner', () => {
  const rh = window.YERUSHALMI_BOOKS['Jerusalem Talmud Rosh Hashanah'];
  for (const [i, word] of ['נָ', 'תְנוּ'].entries()) {
    const card = at(2, 56 + i, word, rh, 2, 1);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'נתן');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 2'));
  }
  const month = at(3, 9, 'יַרְחָא', rh, 1, 4).analyses[0];
  assert.equal(month.gloss, 'der Neumond');
  assert.match(month.note, /Sokoloff S. 84.*Satzbeleg/);
  assert.doesNotMatch(month.note, /Suchhinweis/);
  assert.ok(!at(3, 9, 'יָרְחָא', rh, 1, 4).analyses.some(a => a.method === 'grammar'));
});

test('Nashim uses both the pointing and the sentence to distinguish readings', () => {
  for (const [tractate, ch, hal, sec, pos, word, gloss] of [
    ['Yevamot', 1, 1, 2, 29, 'יְבָמָהּ', 'ihr Schwager'],
    ['Yevamot', 1, 1, 10, 29, 'יְבָמָה', 'Schwägerin in Leviratsbindung'],
    ['Ketubot', 1, 1, 9, 87, 'מְנָה', 'Mine (100 Dinar)'],
    ['Ketubot', 5, 6, 5, 150, 'מָנָה', 'Mana'],
    ['Ketubot', 3, 1, 7, 79, 'הַמּוֹצִיא', 'verleumdet'],
    ['Ketubot', 8, 8, 2, 2, 'הַמּוֹצִיא', 'tätigt'],
    ['Ketubot', 8, 8, 2, 3, 'יְצִיאוֹת', 'Aufwendungen'],
    ['Ketubot', 13, 8, 2, 2, 'הַמּוֹצִיא', 'legt vor'],
    ['Nedarim', 1, 1, 2, 14, 'נֶדֶר', 'Gelübde'],
    ['Nedarim', 1, 1, 12, 3, 'נָדַר', 'er legte ein Gelübde ab'],
    ['Nazir', 3, 5, 2, 8, 'נָזַר', 'er gelobte das Nasiräat'],
    ['Nazir', 9, 1, 4, 31, 'נֵזֶר', 'Weihe'],
    ['Sotah', 1, 1, 6, 60, 'מַשְׁקֶה', 'lässt trinken'],
    ['Sotah', 3, 2, 2, 3, 'מַשְׁקָהּ', 'lässt sie trinken'],
    ['Sotah', 5, 2, 6, 12, 'מַשְׁקֶה', 'Flüssigkeit'],
    ['Gittin', 1, 1, 2, 17, 'בְּפָנַיי', 'in meiner Gegenwart'],
    ['Gittin', 1, 1, 3, 68, 'כָּתַב', 'er schrieb'],
    ['Gittin', 2, 3, 2, 109, 'כְּתָב', 'Schrift'],
    ['Kiddushin', 1, 1, 32, 33, 'עֶבֶד', 'Sklave'],
    ['Kiddushin', 1, 2, 3, 17, 'עֲבַד', 'er tat, handelte']
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + tractate];
    assert.equal(at(sec, pos, word, edition, ch, hal).analyses[0].gloss, gloss, tractate);
  }
});

test('Nashim preserves split numbers and distinguishes dictionary evidence from OCR hints', () => {
  const nazir = window.YERUSHALMI_BOOKS['Jerusalem Talmud Nazir'];
  for (const [i, word] of ['ש', 'ס', 'ה'].entries()) {
    const card = at(2, 16 + i, word, nazir, 1, 5);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].gloss, '365');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 3'));
  }
  const yevamot = window.YERUSHALMI_BOOKS['Jerusalem Talmud Yevamot'];
  const needles = at(2, 31, 'מַחֲטִין', yevamot, 12, 5).analyses[0];
  assert.equal(needles.gloss, 'Nadeln');
  assert.match(needles.note, /Sokoloff S. 107.*Satzbeleg/);
  assert.doesNotMatch(needles.note, /Suchhinweis/);
  assert.ok(!at(2, 29, 'יְבָמָה', yevamot).analyses.some(a => a.method === 'grammar'));
});

test('Nezikin distinguishes legal meanings, names and inflection in all eight tractates', () => {
  for (const [tractate, ch, hal, sec, pos, word, gloss] of [
    ['Bava Kamma', 2, 6, 2, 7, 'מוּעָד', 'als gefährlich eingestuft'],
    ['Bava Kamma', 2, 8, 2, 3, 'מוּעָד', 'voll haftbar'],
    ['Bava Metzia', 4, 2, 3, 43, 'שֶׁפָּרַע', 'der Vergeltung übte'],
    ['Bava Metzia', 9, 1, 2, 2, 'הַמְקַבֵּל', 'wer zur Bewirtschaftung übernimmt'],
    ['Bava Batra', 4, 3, 2, 8, 'מָכַר', 'er verkaufte'],
    ['Bava Batra', 8, 4, 4, 8, 'מֶכֶר', 'Verkauf'],
    ['Bava Batra', 10, 1, 2, 2, 'גֵּט', 'Urkunde'],
    ['Bava Batra', 10, 4, 2, 3, 'גֵּט', 'Scheidebrief'],
    ['Sanhedrin', 1, 2, 47, 7, 'זַכַּאי', 'Sakkai'],
    ['Sanhedrin', 3, 10, 2, 13, 'זַכַּאי', 'unschuldig, im Recht'],
    ['Makkot', 2, 4, 2, 18, 'גּוֹלֶה', 'geht ins Exil'],
    ['Shevuot', 3, 1, 2, 10, 'אוֹכַל', 'ich werde essen'],
    ['Shevuot', 3, 2, 2, 41, 'אוֹכֶל', 'Nahrung'],
    ['Avodah Zarah', 1, 7, 2, 44, 'בִיטּוּל', 'Vernachlässigung'],
    ['Avodah Zarah', 3, 7, 2, 48, 'בִיטּוּל', 'Aufhebung'],
    ['Horayot', 3, 2, 3, 20, 'מִשֶׁנִּתְמַנֶּה', 'seit er ernannt wurde'],
    ['Horayot', 3, 4, 2, 88, 'קוֹדֵם', 'hat Vorrang']
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + tractate];
    assert.equal(at(sec, pos, word, edition, ch, hal).analyses[0].gloss, gloss, tractate);
  }
});

test('Nezikin preserves split positions, checked dictionary citations and the text boundary in Makkot', () => {
  const makkot = window.YERUSHALMI_BOOKS['Jerusalem Talmud Makkot'];
  for (const [i, word] of ['הַ', 'מִּי', 'לָּה'].entries()) {
    const card = at(11, 71 + i, word, makkot, 2, 6);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'מילה');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 3'));
  }
  const reading = at(13, 28, 'מְיַיקְרִין', makkot, 2, 6).analyses[0];
  assert.equal(reading.gloss, 'ehren');
  assert.match(reading.note, /Sokoloff S. 244.*Satzbeleg/);
  assert.doesNotMatch(reading.note, /Suchhinweis/);
  const addresses = Object.keys(window.YERUSHALMI_CONTEXT[makkot.title].units).map(a => JSON.parse(a));
  assert.deepEqual([...new Set(addresses.filter(([ch]) => ch === 2).map(([, hal]) => hal))], [12]);
  const shevuot = window.YERUSHALMI_BOOKS['Jerusalem Talmud Shevuot'];
  assert.ok(!at(2, 10, 'אוֹכֶל', shevuot, 3, 1).analyses.some(a => a.method === 'grammar'));
});

test('Niddah distinguishes similar forms and preserves checked sentence evidence', () => {
  const nid = window.YERUSHALMI_BOOKS['Jerusalem Talmud Niddah'];
  for (const [ch, hal, sec, pos, word, gloss] of [
    [1, 1, 2, 6, 'דַּיָין', 'ihnen genügt'],
    [1, 1, 2, 68, 'עַד', 'bis'],
    [1, 1, 9, 12, 'בְּעִד', 'mit einem Prüftuch'],
    [1, 5, 5, 79, 'שְׁתֵּי', 'zwei'],
    [2, 7, 6, 107, 'שָׁתֵי', 'trinkt'],
    [3, 4, 2, 3, 'סַנְדָּל', 'abgeflachter Fötus'],
    [4, 1, 2, 16, 'אָדוֹם', 'rot']
  ]) {
    assert.equal(at(sec, pos, word, nid, ch, hal).analyses[0].gloss, gloss, word);
  }
  assert.ok(!at(6, 107, 'שְׁתֵּי', nid, 2, 7).analyses.some(a => a.method === 'grammar'));
  const glasses = at(6, 17, 'כַּסָּיָיא', nid, 2, 7).analyses[0];
  assert.equal(glasses.gloss, 'Trinkgläser');
  assert.match(glasses.note, /Sokoloff S. 250.*Satzbeleg/);
  const addresses = Object.keys(nid.units).map(a => JSON.parse(a));
  assert.deepEqual(addresses.filter(([ch]) => ch === 3), [[3, 0, 1]]);
});

test('Jerusalem Talmud distinguishes the functions of בעי and the place name Ai', () => {
  for (const [name, ch, hal, sec, pos, word, gloss] of [
    ['Avodah Zarah', 5, 10, 4, 39, 'בָּעֵי', 'fragt'],
    ['Berakhot', 1, 1, 8, 5, 'בָּעֵי', 'bringt vor'],
    ['Bava Metzia', 2, 4, 2, 39, 'בְּעֵי', 'sucht'],
    ['Moed Katan', 3, 7, 18, 140, 'בָּעֵי', 'möchte'],
    ['Sukkah', 5, 2, 4, 18, 'בָּעֵי', 'benötigt']
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const reading = at(sec, pos, word, edition, ch, hal).analyses[0];
    assert.match(reading.description, /Peʿal, aktives Partizip/);
    assert.equal(reading.gloss, gloss, name);
    if (name === 'Sukkah') assert.match(reading.note, /Sokoloff S. 108.*Satzbeleg/);
  }
  const sotah = window.YERUSHALMI_BOOKS['Jerusalem Talmud Sotah'];
  const ai = at(6, 41, 'בָּעַי', sotah, 7, 5).analyses[0];
  assert.equal(ai.lemma, 'עי');
  assert.equal(ai.description, 'Ortsname');
});

test('Jerusalem Talmud distinguishes תני in quotations, commands and nouns', () => {
  for (const [name, ch, hal, sec, pos, word, gloss, grammar] of [
    ['Bava Metzia', 4, 1, 2, 31, 'וְתַנִּי', 'und trage vor', /Imperativ/],
    ['Berakhot', 1, 1, 12, 27, 'וְתַנִּי', 'und er lehrte', /Perfekt/],
    ['Avodah Zarah', 5, 4, 4, 44, 'דְתַנֵּי', 'wie gelehrt wird', /passives Partizip/],
    ['Nazir', 8, 1, 3, 94, 'תְּנַי', 'Bedingung', /Hebr.*Substantiv/],
    ['Shabbat', 7, 2, 17, 31, 'תַּנָּיֵ', 'ein Tradent', /Aram.*Substantiv/],
    ['Shabbat', 7, 2, 17, 32, 'תַנֵּי', 'lehrt', /aktives Partizip/]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const reading = at(sec, pos, word, edition, ch, hal).analyses[0];
    assert.equal(reading.gloss, gloss, name);
    assert.match(reading.description, grammar);
  }
});

test('Textual variants retain both the original tokens and a qualified reading', () => {
  const eruvin = window.YERUSHALMI_BOOKS['Jerusalem Talmud Eruvin'];
  for (const [i, word] of ['בְּקַרְ', 'תָּנִי'].entries()) {
    const card = at(3, 42 + i, word, eruvin, 3, 2);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, 'קרתני');
    assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 2'));
  }
  const yevamot = window.YERUSHALMI_BOOKS['Jerusalem Talmud Yevamot'];
  const variant = at(3, 46, 'תני', yevamot, 10, 5);
  assert.equal(variant.status, 'partial');
  assert.match(variant.analyses[0].description, /Lesungsvorschlag/);
  assert.match(variant.analyses[0].note, /Guggenheimer.*Anm. 129.*15,4,4/);
});

test('Jerusalem Talmud resolves homographs at the individual word position', () => {
  for (const [name, ch, hal, sec, pos, word, gloss, grammar] of [
    ['Kilayim', 5, 2, 3, 19, 'דַמְיָיא', 'gleicht, ist vergleichbar', /Partizip/],
    ['Orlah', 2, 1, 5, 11, 'דְּמַייא', 'Demai', /Hebr.*Substantiv/],
    ['Bava Metzia', 2, 5, 5, 12, 'דְמַיָיא', 'des Wassers', /Substantiv Pl/],
    ['Kilayim', 9, 2, 4, 6, 'מָנוֹי', 'seine Kleider', /Suffix/],
    ['Bava Kamma', 9, 5, 3, 21, 'מָנוֹי', 'Minen', /Geldeinheit/],
    ['Nazir', 5, 3, 4, 177, 'יָבוּן', 'sie gaben', /Perfekt/],
    ['Gittin', 6, 5, 5, 6, 'יָבוּן', 'sie sollen geben', /Imperfekt/],
    ['Gittin', 4, 6, 3, 33, 'עַבְדֵּיהּ', 'seine Sklaven', /Substantiv.*Pl/],
    ['Kiddushin', 3, 12, 7, 200, 'עַבְדֵּיהּ', 'er erklärte ihn', /Peʿal.*Suffix/]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const reading = at(sec, pos, word, edition, ch, hal).analyses[0];
    assert.equal(reading.gloss, gloss, name);
    assert.match(reading.description, grammar);
  }
});

test('An attested Yerushalmi passage can still have unresolved morphology', () => {
  const batra = window.YERUSHALMI_BOOKS['Jerusalem Talmud Bava Batra'];
  const card = at(3, 42, 'מַפְקָה', batra, 9, 3);
  assert.equal(card.status, 'partial');
  assert.match(card.analyses[0].description, /Flexion offen/);
  assert.match(card.analyses[0].note, /Sokoloff S. 205.*Satzbeleg/);

  const sheni = window.YERUSHALMI_BOOKS['Jerusalem Talmud Maaser Sheni'];
  const fragment = at(8, 20, 'נו', sheni, 2, 2);
  assert.equal(fragment.status, 'partial');
  assert.equal(fragment.analyses[0].gloss, 'Bedeutung offen');
});

test('Yerushalmi word cards distinguish context, citations and tentative comparisons', () => {
  for (const [name, ch, hal, sec, pos, word, gloss, grammar, source, partial] of [
    ['Berakhot', 1, 1, 29, 22, 'קַרְיָיה', 'ihr lest', /Partizip/, /Levias S\. 178/, true],
    ['Kilayim', 1, 7, 6, 23, 'פּוֹרִיָּה', 'Frucht tragen', /Qal.*Partizip/, /OSHB.*Psalms 128,3/, true],
    ['Shabbat', 1, 2, 11, 46, 'הַלְוַאי', 'wenn doch', /Wunschpartikel/, /Maʾagarim/, false],
    ['Shabbat', 7, 2, 45, 55, 'צְפַר', 'flicht', /Partizip/, /Levy/, false],
    ['Sanhedrin', 6, 6, 5, 395, 'דִּצְפַר', 'als er pfiff', /Perfekt/, null, true],
    ['Ketubot', 5, 2, 3, 34, 'וּתְנָאֵי', 'und die Bedingungen', /Pl.*constructus/, null, false],
    ['Bava Kamma', 5, 1, 3, 27, 'מַפְקָה', 'ergibt sich als Unterschied', /Afʿel/, /Sokoloff S\. 358.*Parallelformel/, true]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const card = at(sec, pos, word, edition, ch, hal);
    const reading = card.analyses[0];
    assert.equal(reading.gloss, gloss, name);
    assert.match(reading.description, grammar);
    if (source) assert.match(reading.note, source);
    assert.equal(card.status === 'partial', partial, name);
  }
});

test('Yerushalmi distinguishes lexical alternatives from quotation markers', () => {
  for (const [name, ch, hal, sec, pos, word, lemma, gloss, note, partial] of [
    ['Shekalim', 5, 1, 10, 13, 'לְזִיבָתִי', 'זיבה', /Ausfluss.*Wölfin/, /זאבה/, true],
    ['Shekalim', 5, 1, 10, 38, 'לְזִיבָתִי', 'זיבה', /Ausfluss.*Wölfin/, /זאבה/, true],
    ['Bava Metzia', 5, 6, 2, 77, 'בְּמִלְוָה', 'מלוה', /Darlehen/, /Vertragsform/, false],
    ['Megillah', 4, 5, 3, 100, 'לִוְאִם', 'אם', /und wenn/, /אם und ואם/, false],
    ['Ketubot', 4, 10, 2, 6, 'תִּשְׁתַּבְּיָין', 'שבה', /Gefangenschaft/, /Zitatmarker.*Mischna derselben Halacha, Wort 6/, false],
    ['Nazir', 6, 9, 6, 53, 'מְחַמֵּעַ', 'חמע', /Teruma/, /מדמע/, true]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const card = at(sec, pos, word, edition, ch, hal);
    const reading = card.analyses[0];
    assert.equal(reading.lemma, lemma, name);
    assert.match(reading.gloss, gloss);
    assert.match(reading.note, note);
    assert.equal(card.status === 'partial', partial, name);
  }
});

test('Aramaic readings depend on the passage even when the spelling is identical', () => {
  for (const [name, ch, hal, sec, pos, word, gloss, grammar] of [
    ['Kilayim', 9, 1, 7, 32, 'זְבָנִית', 'ich kaufte', /Peʿal.*Perfekt 1/],
    ['Gittin', 5, 3, 5, 52, 'זְבָנִית', 'ich verkaufte', /Paʿel.*Perfekt 1/],
    ['Taanit', 4, 6, 3, 151, 'סַפָּרַיָיא', 'die Barbiere', /Substantiv.*Pl/],
    ['Chagigah', 1, 7, 3, 57, 'סַפְרַיָיא', 'die Bibellehrer', /Substantiv.*Pl/],
    ['Sheviit', 6, 1, 8, 10, 'כֵּיפְתָא', 'der Fels', /Substantiv/],
    ['Nazir', 7, 1, 9, 14, 'כִּיפְתָּא', 'der Torbogen', /Substantiv/],
    ['Avodah Zarah', 1, 7, 3, 20, 'כִיפְתָּא', 'die Kuppel', /Substantiv/]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const reading = at(sec, pos, word, edition, ch, hal).analyses[0];
    assert.equal(reading.gloss, gloss, name);
    assert.match(reading.description, grammar);
  }
});

test('Textual parallels preserve distinct analyses and remaining uncertainty', () => {
  const shevuot = window.YERUSHALMI_BOOKS['Jerusalem Talmud Shevuot'];
  const hide = at(3, 49, 'מְשַׁך', shevuot, 3, 8).analyses[0];
  assert.equal(hide.gloss, 'Haut');
  assert.match(hide.description, /Substantiv/);
  assert.match(hide.note, /Schlange.*Textvergleich.*Nedarim/);

  const pesachim = window.YERUSHALMI_BOOKS['Jerusalem Talmud Pesachim'];
  const card = at(2, 130, 'דַנָּה', pesachim, 5, 7);
  assert.equal(card.status, 'partial');
  assert.match(card.analyses[0].note, /Worttrennung unsicher/);
});

test('Maagarim language markers allow both Aramaic adjectives and Greek vocatives', () => {
  for (const [name, ch, hal, sec, pos, word, gloss, grammar] of [
    ['Kilayim', 8, 3, 4, 51, 'רָטִיב', 'frisch', /Aram\..*Adjektiv/],
    ['Shabbat', 5, 1, 4, 34, 'נְגִיב', 'trocken', /Aram\..*Adjektiv/],
    ['Nedarim', 3, 2, 8, 26, 'קורי', 'Herr!', /Griechisch.*Vokativ/],
    ['Shevuot', 3, 8, 9, 23, 'קוּרִי', 'Herr!', /Griechisch.*Vokativ/]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const card = at(sec, pos, word, edition, ch, hal);
    assert.equal(card.status, 'partial', name);
    assert.equal(card.analyses[0].gloss, gloss, name);
    assert.match(card.analyses[0].description, grammar);
  }
});

test('A Greek quotation overrides a Hebrew form comparison at the article alone', () => {
  const rh = window.YERUSHALMI_BOOKS['Jerusalem Talmud Rosh Hashanah'];
  for (const [pos, word, lemma, grammar] of [
    [4, 'פָּרָא', 'παρά', /Präposition/],
    [5, 'בַּסִילֵיוֹס', 'βασιλεύς', /Genitiv/],
    [6, 'אוֹ', 'ὁ', /Artikel/],
    [7, 'נוֹמוֹס', 'νόμος', /Substantiv/],
    [8, 'אַוגְרַיפֹיס', 'ἄγραφος', /Adjektiv/]
  ]) {
    const card = at(5, pos, word, rh, 1, 3);
    const reading = card.analyses[0];
    assert.equal(card.status, 'partial');
    assert.equal(reading.lemma, lemma);
    assert.match(reading.description, /Griechisch/);
    assert.match(reading.description, grammar);
  }
});

test('Single occurrences preserve divided names and distinguish a verse from a verb', () => {
  const beitzah = window.YERUSHALMI_BOOKS['Jerusalem Talmud Beitzah'];
  for (const [pos, word, part] of [[139, 'לְקַלִּה', 1], [140, 'דְרוֹמָה', 2]]) {
    const reading = at(3, pos, word, beitzah, 1, 9).analyses[0];
    assert.equal(reading.gloss, 'Kallidromos');
    assert.match(reading.description, new RegExp('Teil ' + part + ' von 2'));
  }
  const sanhedrin = window.YERUSHALMI_BOOKS['Jerusalem Talmud Sanhedrin'];
  const verse = at(20, 51, 'דְקִרְיָיה', sanhedrin, 10, 2).analyses[0];
  assert.equal(verse.gloss, 'des Schriftverses');
  assert.match(verse.description, /Substantiv/);
  assert.match(verse.note, /Levy.*Jastrow/);
});

test('A grammatical example supports the context while uncertain readings stay open', () => {
  const kilayim = window.YERUSHALMI_BOOKS['Jerusalem Talmud Kilayim'];
  const purpose = at(8, 300, 'דִּיהַלְּכוּן', kilayim, 9, 3);
  assert.equal(purpose.status, 'partial');
  assert.match(purpose.analyses[0].note, /Zwecksatz.*Levias S\. 259/);
  const shabbat = window.YERUSHALMI_BOOKS['Jerusalem Talmud Shabbat'];
  const ambiguous = at(7, 100, 'הַוֵוי', shabbat, 7, 1);
  assert.equal(ambiguous.status, 'partial');
  assert.match(ambiguous.analyses[0].description, /Funktion offen/);
});

test('Context distinguishes a drop in prices and an occupation from alternative readings', () => {
  for (const [name, ch, hal, sec, pos, word, lemma, gloss] of [
    ['Moed Katan', 2, 3, 2, 38, 'וּמֵיזְלָא', 'זלל', 'und sie drückt die Preise'],
    ['Yevamot', 1, 1, 18, 3, 'אִיסָטַיָיה', 'איסטי', 'der Waidbauer']
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const card = at(sec, pos, word, edition, ch, hal);
    assert.equal(card.status, 'partial');
    assert.equal(card.analyses[0].lemma, lemma);
    assert.equal(card.analyses[0].gloss, gloss);
    assert.match(card.analyses[0].note, /Guggenheimer/);
  }
});

test('Second readings keep the local review status and both parts of a plant name', () => {
  const kilayim = window.YERUSHALMI_BOOKS['Jerusalem Talmud Kilayim'];
  for (const [pos, word, part] of [[57, 'פֵיטְרָה', 'erster'], [58, 'סֵילִינוֹן', 'zweiter']]) {
    const card = at(6, pos, word, kilayim, 1, 4);
    assert.equal(card.status, 'partial');
    const reading = card.analyses[0];
    assert.equal(reading.lemma, 'פיטרה סילינון');
    assert.equal(reading.gloss, 'Petersilie');
    assert.ok(reading.description.includes(part + ' Wortteil'));
    assert.match(reading.note, /Zwei KI-Kontextprüfungen/);
  }
  const parallel = at(4, 21, 'נִבְהָת', kilayim, 9, 3).analyses[0];
  assert.equal(parallel.lemma, 'בהת');
  assert.match(parallel.note, /Ketubbot 12,3,4/);
});

test('Dictionary citations distinguish contextual readings from unresolved meanings', () => {
  for (const [name, ch, hal, sec, pos, word, gloss, grammar, page] of [
    ['Maaser Sheni', 4, 6, 9, 211, 'בַּסִּים', 'Essig', /Substantiv/, 106],
    ['Nedarim', 7, 2, 2, 8, 'דְּגָנָה', 'ihr Getreide', /Suffix 3\. f\. Sg\./, 139],
    ['Nedarim', 7, 2, 2, 13, 'דְּגָנָה', 'ihr Getreide', /Suffix 3\. f\. Sg\./, 139],
    ['Terumot', 8, 3, 16, 15, 'קָטָא', 'er gewann', /Lehnverb/, 485],
    ['Avodah Zarah', 2, 3, 14, 6, 'קָטָה', 'er gewann', /Lehnverb/, 485],
    ['Pesachim', 3, 1, 12, 77, 'צְרָף', 'Bedeutung offen', /Substantiv m\. Sg\./, 471],
    ['Yevamot', 4, 15, 3, 70, 'דְּעַיְימָךְ', 'Bedeutung offen', /Wortart offen/, 403],
    ['Kiddushin', 3, 12, 8, 72, 'דְּעַיְמָךְ', 'Bedeutung offen', /Wortart offen/, 403]
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    const card = at(sec, pos, word, edition, ch, hal);
    assert.equal(card.status, 'partial', name);
    const reading = card.analyses[0];
    assert.equal(reading.gloss, gloss, name);
    assert.match(reading.description, grammar);
    assert.ok(reading.note.includes('Sokoloff S. ' + page));
    assert.match(reading.note, /Satzbeleg/);
    assert.doesNotMatch(reading.note, /Suchhinweis/);
  }
});

test('Context separates homographs, names and conditional clauses at their own positions', () => {
  for (const [name, ch, hal, sec, pos, word, lemma, gloss, evidence] of [
    ['Berakhot', 1, 2, 5, 2, 'תְּנָיֵי', 'תניי', 'ein Tannait', /Sokoloff S. 55 und 586/],
    ['Demai', 7, 5, 3, 17, 'תְּנַיי', 'תנאי', 'Bedingung', /34953/],
    ['Berakhot', 3, 5, 6, 19, 'זְעִוֹרָה', 'זעורה', 'Zeʿura', /Rabbinentitel/],
    ['Berakhot', 3, 1, 3, 48, 'וְאִין', 'אין', 'und wenn', /Sokoloff S. 63/],
    ['Berakhot', 2, 5, 8, 12, 'גַבֵּי', 'גב', 'bei', /Sokoloff S. 118/],
    ['Maaser Sheni', 1, 1, 15, 11, 'שֶׁלְחֲבֵירוֹ', 'חבר', 'seines Mitmenschen', /Segal § 385, S. 189/],
    ['Kilayim', 8, 1, 4, 67, 'הִתְרוּ', 'תרי', 'sie verwarnten', /Segal § 153, S. 71/]
  ]) {
    const card = at(sec, pos, word, window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name], ch, hal);
    assert.equal(card.status, 'partial', name);
    const reading = card.analyses[0];
    assert.equal(reading.lemma, lemma, word);
    assert.equal(reading.gloss, gloss, word);
    assert.match(reading.note, evidence);
  }
});

test('Personal pronouns and disputed suffixes show the sources for the specific proposal', () => {
  const we = at(4, 45, 'נָן', peah, 1, 3).analyses[0];
  assert.equal(we.gloss, 'wir');
  assert.match(we.note, /Dalman § 16, S. 106.*Levias § 36, S. 32.*Sokoloff S. 66/);
  const shekalim = window.YERUSHALMI_BOOKS['Jerusalem Talmud Shekalim'];
  const theft = at(7, 6, 'גְּנַבְתָהּ', shekalim, 5, 1);
  assert.equal(theft.status, 'partial');
  assert.match(theft.analyses[0].description, /Numerus offen/);
  assert.match(theft.analyses[0].note, /Levias S. 148–149.*Sokoloff S. 132–133/);
});

test('Divided words retain both token positions with one analysis of the whole', () => {
  for (const [name, ch, hal, sec, pos, words, lemma, gloss] of [
    ['Megillah', 1, 5, 3, 51, ['לְקַ', 'ים'], 'קום', 'zu bestätigen'],
    ['Horayot', 1, 3, 3, 170, ['וְתֵי', 'מַר'], 'אמר', 'und du sagst'],
    ['Horayot', 3, 5, 12, 84, ['יֹאכְ', 'לֶנּוּ'], 'אכל', 'er wird es verzehren']
  ]) {
    const edition = window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name];
    for (const [i, word] of words.entries()) {
      const card = at(sec, pos + i, word, edition, ch, hal);
      assert.equal(card.status, 'partial');
      assert.equal(card.analyses[0].lemma, lemma);
      assert.equal(card.analyses[0].gloss, gloss);
      assert.ok(card.analyses[0].note.includes('Teil ' + (i + 1) + ' von 2'));
    }
  }
});

test('Direct lexical evidence disambiguates nouns and adjectives from biblical names', () => {
  for (const [name, ch, hal, sec, pos, word, gloss, grammar] of [
    ['Shabbat', 1, 1, 23, 18, 'עָמוֹק', 'tief', /Adjektiv/],
    ['Terumot', 10, 6, 11, 36, 'חֶלְבּוֹן', 'Eiweiß', /Substantiv/],
    ['Berakhot', 6, 8, 3, 52, 'הַמָּרָה', 'die Gallenblase', /Substantiv/],
    ['Peah', 1, 1, 31, 77, 'שִׁילּוּחַ', 'Wegschicken der Vogelmutter', /constructus/],
    ['Shabbat', 13, 1, 2, 29, 'שֶׁיְּשַׁלֵּשׁ', 'dass er drei Stiche macht', /Imperfekt 3\. m\. Sg\./]
  ]) {
    const card = at(sec, pos, word, window.YERUSHALMI_BOOKS['Jerusalem Talmud ' + name], ch, hal);
    assert.equal(card.status, 'partial', name);
    const reading = card.analyses[0];
    assert.equal(reading.gloss, gloss, word);
    assert.match(reading.description, grammar);
    assert.match(reading.note, /Maʾagarim/);
    assert.doesNotMatch(reading.note, /OSHB/);
  }
});
