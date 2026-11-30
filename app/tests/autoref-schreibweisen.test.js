const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../autoref.js');
const refs = s => (A.link(s, { last: '' }).match(/data-sref="[^"]*"/g) || []).map(x => x.slice(11, -1));

test('ältere Bibel-Schreibweisen, Apokryphen und Josephus', () => {
  assert.deepEqual(refs('Komm. zu 1. B. M. 15, 1'), ['Genesis 15:1']);
  assert.deepEqual(refs('1 Reg. 5:1'), ['I Kings 5:1']);
  assert.deepEqual(refs('Vgl. Spr. Schel. 8, 22'), ['Proverbs 8:22']);
  assert.deepEqual(refs('Weish. 7, 21'), ['The Wisdom of Solomon 7:21']);
  assert.deepEqual(refs('II Henoch 5, 3'), []);
  assert.deepEqual(refs('jüd. Kr. V. 5, 2'), ['The War of the Jews 5:5:2']);
  assert.deepEqual(refs('contra Apionem I, 22'), ['Against Apion 1:22']);
});

test('Mischna ohne „M“, Jeruschalmi nach Kapitel und Halacha, keine Blattangaben', () => {
  assert.deepEqual(refs('vgl. Aboth 1, 13'), ['Pirkei Avot 1:13']);
  assert.deepEqual(refs('Ohol. III, 5'), ['Mishnah Oholot 3:5']);
  assert.deepEqual(refs('Joma VII. 1'), ['Mishnah Yoma 7:1']);
  assert.deepEqual(refs('Jerusch. Ber. I, 4'), ['Jerusalem Talmud Berakhot 1:4']);
  assert.deepEqual(refs('Sanhedr. 56. 2'), []);           // Blatt 56b (Philippson)
  assert.deepEqual(refs('Pesach. 96, 1'), []);            // kein Mischna-Kapitel 96
  assert.deepEqual(refs('Tanch. Ber. 1, 2'), []);         // Midrasch
  assert.deepEqual(refs('MS 70, 209'), []);
  assert.equal(A.linkMishna('<abbr>Jerus.</abbr> Taanith IV. 8', 'dsrc', { dot: true }), '<abbr>Jerus.</abbr> <a class="dsrc" data-sref="Jerusalem Talmud Taanit 4:8">Taanith IV. 8</a>');
});
