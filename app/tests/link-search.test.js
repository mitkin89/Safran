const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const { LinkStore } = require('../links');

test('Link-Suche: Quelle → Ziel und Ziel allein (mitgelieferte Links eigener Bücher)', async () => {
  const store = new LinkStore(path.join(os.tmpdir(), 'safran-lk-test'), null, { xref: false });
  const a = await store.search({ source: 'Graetz, Geschichte der Juden', target: 'Berakhot' });
  assert.ok(a.total >= 1);
  assert.ok(a.rows.every(r => r.ref.startsWith('Graetz') && /^Berakhot\b/.test(r.other)));
  const b = await store.search({ target: 'Mishnah Peah 6' });
  assert.ok(b.rows.some(r => r.ref.startsWith('Flora der Juden')));
  assert.ok(b.rows.every(r => /^Mishnah Peah 6\b/.test(r.other)));
  const c = await store.search({ source: 'Flora der Juden' });
  assert.ok(c.total > 1000 && c.rows.length <= 500 && c.byBook.length > 1);
  assert.deepEqual(await store.search({}), { rows: [], total: 0, byBook: [] });
});

test('Josephus (Buch:Kapitel:Absatz): Verknüpfungen eines Buchs tragen Kapitel und Absatz', async () => {
  const store = new LinkStore(path.join(os.tmpdir(), 'safran-lk-test'), null, { xref: false });
  const rows = await store.forSection('The Antiquities of the Jews', '13');
  assert.ok(rows.length > 100);
  const r = rows.find(x => x.other === 'The War of the Jews 1:2:8' && x.sub && x.sub[1] === 5);
  assert.deepEqual(r.sub, [10, 5, 5]);
  assert.ok((await store.forSection('Berakhot', '2a')).every(x => !x.sub));
});
