'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const {bavliGloss} = require('../bavli-glossen.js');
const {cls, table} = require('../tools/bavli-glossen/lib.cjs');
const N = 'Flexion aus der Wortform ergänzt. Glosse zur Grundform.';
test('Glosse zur Grundform folgt Wortart und Stamm', () => {
  assert.match(bavliGloss('עֵדִים', 'עוד', 'HVqrmpa', 'noch', N), /Zeuge/);
  assert.equal(bavliGloss('לְרַבּוֹת', 'רבי', 'HVpc', 'Rabbi', N), 'einzuschließen');
  assert.match(bavliGloss('הַמַּלְוֶה', 'ה/לוי', 'HTd/Vhrmsa', 'Levi', N), /leihen/);
  assert.match(bavliGloss('מָנֶה', 'מנה', 'HNcmsa', 'zählen', N), /Mane/);
  assert.match(bavliGloss('עוֹד', 'עוד', 'HD', 'noch', N), /noch/);
});
test('Bedeutungen aus dem Satz und unbekannte Wörter bleiben', () => {
  assert.equal(bavliGloss('אֲרוּסָה', 'ארס', 'HVqsfsa', 'Verlobte', ''), 'Verlobte');
  assert.equal(bavliGloss('פלוני', 'xyz', 'HNcmsa', 'etwas', N), 'etwas');
  assert.equal(bavliGloss('constructor', '__proto__', 'HNcmsa', 'a', N), 'a');
});
test('Tabelle lesbar, aramäische Stämme zugeordnet', () => {
  assert.ok(Object.keys(table()).length > 2000);
  assert.equal(cls('AVap3ms'), 'h'); assert.equal(cls('AC/Vip3fs'), 'N'); assert.equal(cls('HTd/Vqsmsa'), 's'); assert.equal(cls('HR/Ncmsc/Sp3ms'), 'Nc');
});
