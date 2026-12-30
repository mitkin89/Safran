'use strict';
// Deutsche Schreibweise der Quellenangaben; unbekannte Titel bleiben unverändert
const test = require('node:test'), assert = require('node:assert/strict'), { deRef, deWork, fromDe, deTitleHit, TRAKTAT } = require('../refs-de.js'), R = require('../refs.js'), A = require('../autoref.js');
test('Quellenangaben auf Deutsch', () => {
  for (const [a, b] of [['Shabbat 31a:5', 'Schabbat 31a:5'], ['Genesis 22:1-3', '1 Mose 22,1-3'], ['Rashi on Genesis 22:1', 'Raschi zu 1 Mose 22,1'], ['Jerusalem Talmud Shabbat 1:1:3', 'Jeruschalmi Schabbat 1:1:3'], ['Mishnah Avot 1:1', 'Mischna Awot 1:1'],
    ['Mishneh Torah, Sabbath 2:1', 'Mischne Tora, Schabbat 2:1'], ['Mishneh Torah, Tefillin, Mezuzah and the Torah Scroll 1:2', 'Mischne Tora, Tefillin, Mesusa und Torarolle 1:2'], ['Zohar, Vayera 10:3', 'Sohar, Wajera 10:3'], ['Shulchan Arukh, Orach Chayim 246:3', 'Schulchan Aruch, Orach Chajim 246:3'],
    ['The Early Prophets, Joshua 1', 'The Early Prophets, Joshua 1'], ['Unknown on Genesis 1:1', 'Unknown on Genesis 1:1'], ['', '']]) assert.equal(deRef(a), b);
  for (const t of ['Shabbat', 'Eruvin', 'Bava Metzia', 'Mishneh Torah', 'Tosefta Shabbat', 'Rashi on Shabbat']) assert.doesNotMatch(deWork(t), /sh|tz|kh|\bon\b/, t);
  assert.equal(deWork('Covenant and Conversation'), '');
});
test('Eingabe in deutscher und englischer Schreibweise führt zur selben Stelle', () => {
  const n = q => R.normalizeInputRef(fromDe(q), { titleOf: A.titleOf, tractate: A.tractate });
  for (const [q, r] of [['Schabbat 31a', 'Shabbat 31a'], ['shabbat 31a', 'Shabbat 31a'], ['Mischna Schabbat 7,2', 'Mishnah Shabbat 7:2'], ['Mishnah Shabbat 7:2', 'Mishnah Shabbat 7:2'], ['Jeruschalmi Schabbat 1,1', 'Jerusalem Talmud Shabbat 1:1'], ['Tosefta Schabbat 1,1', 'Tosefta Shabbat 1:1'],
    ['Eruwin 2a', 'Eruvin 2a'], ['Awoda Sara 3b', 'Avodah Zarah 3b'], ['Baba Mezia 59b', 'Bava Metzia 59b'], ['Qidduschin 2a', 'Kiddushin 2a'], ['Bereschit Rabba 1,1', 'Bereshit Rabbah 1:1'], ['Raschi zu 1 Mose 22,1', 'Rashi on Genesis 22:1'], ['Mischne Tora, Umkehr 2:1', 'Mishneh Torah, Repentance 2:1'],
    ['Schulchan Aruch, Orach Chajim 246:3', 'Shulchan Arukh, Orach Chayim 246:3'], ['Awot 1,1', 'Pirkei Avot 1:1'], ['1 Mose 22,1', 'Genesis 22:1'], ['Bereschit', 'Bereschit'], ['Gen 1,1-2,4', 'Genesis 1:1-2:4'], ['https://www.sefaria.org/Genesis.30.2?lang=bi', 'Genesis 30:2']]) assert.equal(n(q), r, q);
  // jede angezeigte Traktatangabe lässt sich wieder eingeben
  for (const [t, d] of Object.entries(TRAKTAT)) for (const x of [t, 'Jerusalem Talmud ' + t, 'Tosefta ' + t]) assert.equal(fromDe(deRef(x + ' 2')), x === 'Avot' ? 'Avot 2' : x + ' 2', x + ' ' + d);
  assert.ok(deTitleHit('Shabbat', 'schabb')); assert.ok(deTitleHit('Mishnah Shabbat', 'schabbat')); assert.ok(deTitleHit('Eruvin', 'eruwin')); assert.ok(!deTitleHit('Shabbat', 'sota')); assert.ok(!deTitleHit('Unbekannt', 'unb'));
});
