const { test } = require('node:test');
const assert = require('node:assert');
global.window = global.window || {}; global.I18N = window.I18N = { lang: 'de', loc: 'de', t: s => s };
window.loadScript = (f, g) => { require('../' + f); return Promise.resolve(g()); };
require('../library-things.js'); require('../library-persons.js');
const N = require('../library-namen.js');
test('Liste der Eigennamen: Personen, Orte und übrige, ohne gewöhnliche Wörter', async () => {
  const fs = require('node:fs'), f = fs.readdirSync(require('node:path').join(__dirname, '..')).find(x => /^oshb-forms.*\.js$/.test(x)); if (f) require('../' + f);
  require('../oshb-lemmas.js'); const D = window.OSHB_FORMS || { lem: Object.fromEntries(Object.keys(window.OSHB_LEMMAS).map(k => [k, 'x=a:123'])) };
  const l = await N.liste(D), hat = id => l.find(x => x.ids.includes(id));
  assert.ok(l.length > 2000, String(l.length));
  assert.equal(hat('40')?.name, 'Awimelech'); assert.ok(hat('40').person); assert.ok(hat('7927').ort); assert.ok(hat('1095').person);
  assert.ok(l.every(x => x.name && x.kons && x.n > 0), JSON.stringify(l.find(x => !x.name || !x.kons)));
  for (const id of ['17', '595', '4428', '1323']) assert.ok(!hat(id), id);
const art = (id, ...a) => assert.deepEqual([...hat(id).arten].sort(), a.sort(), id);
  art('7927', 'person', 'stadt'); art('123', 'land', 'person', 'volk'); art('2768', 'berg'); art('3383', 'wasser'); art('5212', 'monat'); art('1712', 'goetze'); art('3050', 'gott'); art('5872', 'stadt'); art('7585', 'rest');
  assert.ok(l.every(x => x.arten.size)); assert.ok(l.filter(x => x.arten.has('rest')).length < 20);
});
