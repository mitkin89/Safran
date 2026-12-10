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
  assert.deepEqual(refs('Sanhedr. 56. 2'), ['Sanhedrin 56b']); // Blatt 56b (Philippson)
  assert.deepEqual(refs('Tanch. Ber. 1, 2'), []);         // Midrasch
  assert.deepEqual(refs('MS 70, 209'), []);
  assert.equal(A.linkMishna('<abbr>Jerus.</abbr> Taanith IV. 8', 'dsrc', { dot: true }), '<abbr>Jerus.</abbr> <a class="dsrc" data-sref="Jerusalem Talmud Taanit 4:8">Taanith IV. 8</a>');
});

test('Blattangaben (Philippson, Raschi), Tosefta im eigenen Traktat, Midrasch rabba, Jalkut', () => {
  assert.deepEqual(refs('Sanhedr. 56. 2'), ['Sanhedrin 56b']);
  assert.deepEqual(refs('Pesach. 96, 1'), ['Pesachim 96a']);
  assert.deepEqual(refs('Bab. batr. 15a'), ['Bava Batra 15a']);
  assert.deepEqual(refs('Peß. 96a'), ['Pesachim 96a']);
  assert.deepEqual((A.link('(Vgl. Tos. 5, 1)', { last: '', work: 'Ketubot' }).match(/data-sref="([^"]*)"/) || [])[1], 'Tosefta Ketubot 5:1');
  assert.deepEqual(refs('Tos. 5, 1'), []);
  assert.deepEqual(refs('Gen. rabb. 98, 8'), ['Bereshit Rabbah 98:8']);
  assert.deepEqual(refs('Beresch. r. Par. 49'), ['Bereshit Rabbah 49']);
  assert.deepEqual(refs('Jalk. II § 302'), ['Yalkut Shimoni on Nach 302']);
  assert.deepEqual(refs('Jalk. I, 195'), []);                 // Levy: Blatt, nicht Remes
});

test('Jalkut Schimoni nach Remes, mit Prüfung des Remes-Bereichs; Blattangaben bleiben unverlinkt', () => {
  assert.deepEqual(refs('Jalk Esth § 1049'), ['Yalkut Shimoni on Nach 1049']);
  assert.deepEqual(refs('Jalkut zu 1 M. §. 61'), ['Yalkut Shimoni on Torah 61']);
  assert.deepEqual(refs('Jalkut Abschn. Emor. Nr. 631'), ['Yalkut Shimoni on Torah 631']);
  assert.deepEqual(refs('Jalk. Jes. 264 f. 41ᵈ'), ['Yalkut Shimoni on Nach 396']); // ältere Zählung: Jesaja vor Jeremia
  assert.deepEqual(refs('Jalkut zu Ps. 90'), []);            // Kapitel, kein Remes
  assert.deepEqual(refs('Jalkut 5 B. Mos § 550'), []);       // außerhalb des Deuteronomium-Bereichs
  assert.deepEqual(refs('Jalk. I, 195ᵃ'), []);               // Blatt und Spalte (Venedig 1566)
  assert.equal(A.linkMishna('<abbr>Jalk</abbr> Esth § 1049'), '<abbr>Jalk</abbr> <a class="dsrc" data-sref="Yalkut Shimoni on Nach 1049">Esth § 1049</a>');
});

test('Bacher, Agada der Tannaiten: Jeruschalmi nach Blatt, Sifrê nach §, Aboth di R. Nathan, Tosefta Kelim, Amoräer-Kürzel', () => {
  assert.deepEqual(refs('j. Sota 19 a oben'), ['Jerusalem Talmud Sotah 3:4:6']);
  assert.deepEqual(refs('Jer. Sukka 54 c oben'), ['Jerusalem Talmud Sukkah 4:3:3']);
  assert.deepEqual(refs('j. Chag. 77 c'), ['Jerusalem Talmud Chagigah 2:1:10']);
  assert.deepEqual(refs('j. Nedarim 5, 7 (39 b)'), ['Jerusalem Talmud Nedarim 5:7']);
  assert.deepEqual(refs('b. Joma 66 b'), ['Yoma 66b']);
  assert.deepEqual(refs('Sifrê zu Num. 11, 4 (§ 86 Anf.)'), ['Numbers 11:4', 'Sifrei Bamidbar 86']);
  assert.deepEqual(refs('Sifrê zu Deut. § 203'), ['Sifrei Devarim 203']);
  assert.deepEqual(refs('Aboth di R. Nathan c. 4'), ['Avot DeRabbi Natan 4']);
  assert.deepEqual(refs('Aboth di R. Nathan, 2. Version, c. 4'), []);
  assert.deepEqual(refs('Tos. Kelim I, 1, 6'), ['Tosefta Kelim Bava Kamma 1:6']);
  assert.deepEqual(refs('s. Ag. d. pal. Am. II, 97, 5'), []);
  assert.deepEqual(refs('Echa 3, 66'), ['Lamentations 3:66']);
});
