'use strict';
// Deutsche Schreibweise der Quellenangaben; unbekannte Titel bleiben unverändert
const test = require('node:test'), assert = require('node:assert/strict'), { deRef, deWork } = require('../refs-de.js');
test('Quellenangaben auf Deutsch', () => {
  for (const [a, b] of [['Shabbat 31a:5', 'Schabbat 31a:5'], ['Genesis 22:1-3', '1 Mose 22,1-3'], ['Rashi on Genesis 22:1', 'Raschi zu 1 Mose 22,1'], ['Jerusalem Talmud Shabbat 1:1:3', 'Jeruschalmi Schabbat 1:1:3'], ['Mishnah Avot 1:1', 'Mischna Awot 1:1'],
    ['Mishneh Torah, Sabbath 2:1', 'Mischne Tora, Schabbat 2:1'], ['Mishneh Torah, Tefillin, Mezuzah and the Torah Scroll 1:2', 'Mischne Tora, Tefillin, Mesusa und Torarolle 1:2'], ['Zohar, Vayera 10:3', 'Sohar, Wajera 10:3'], ['Shulchan Arukh, Orach Chayim 246:3', 'Schulchan Aruch, Orach Chajim 246:3'],
    ['The Early Prophets, Joshua 1', 'The Early Prophets, Joshua 1'], ['Unknown on Genesis 1:1', 'Unknown on Genesis 1:1'], ['', '']]) assert.equal(deRef(a), b);
  for (const t of ['Shabbat', 'Eruvin', 'Bava Metzia', 'Mishneh Torah', 'Tosefta Shabbat', 'Rashi on Shabbat']) assert.doesNotMatch(deWork(t), /sh|tz|kh|\bon\b/, t);
  assert.equal(deWork('Covenant and Conversation'), '');
});
