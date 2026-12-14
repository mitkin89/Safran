'use strict';
const test = require('node:test');
const assert = require('node:assert');
const zlib = require('zlib');
const MIR = require('../mirror');

// kleines ZIP-Archiv von Hand: zwei Einträge, einer gepackt, einer ungepackt
function makeZip(files) {
  const locals = [], cds = []; let off = 0;
  for (const [name, text, deflate] of files) {
    const raw = Buffer.from(text), data = deflate ? zlib.deflateRawSync(raw) : raw, n = Buffer.from(name);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(0x800, 6); lh.writeUInt16LE(deflate ? 8 : 0, 8);
    lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(n.length, 26);
    const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(deflate ? 8 : 0, 10);
    cd.writeUInt32LE(data.length, 20); cd.writeUInt32LE(raw.length, 24); cd.writeUInt16LE(n.length, 28); cd.writeUInt32LE(off, 42);
    locals.push(lh, n, data); cds.push(cd, n); off += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(cds), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, e]);
}

test('Ausweichquelle: Datei des Exports aus dem passenden ZIP-Archiv über Bereichsanfragen', async () => {
  const zip = makeZip([['json/Tanakh/Torah/Genesis/Hebrew/merged.json', '{"title":"Genesis"}', true],
    ['json/Tanakh/Torah/Exodus/English/Ünicode é.json', 'abc', false]]);
  const calls = [];
  const get = async (url, range) => {
    calls.push([url, range]);
    if (url.endsWith('archives.tsv')) return Buffer.from(`json-Tanakh.zip\t${zip.length}\taa\nlinks-links0.csv.zip\t10\tbb\nbooks.json\t5\tcc\n`);
    assert.ok(url.endsWith('archives/json-Tanakh.zip'), url);
    if (!range) throw new Error('ganze Datei angefordert');
    return zip.subarray(range[0], range[1] + 1);
  };
  const m = new MIR.Mirror(get, 'https://m/');
  const g = await m.fetch('https://storage.googleapis.com/sefaria-export/json/Tanakh/Torah/Genesis/Hebrew/merged.json');
  assert.strictEqual(g.toString(), '{"title":"Genesis"}');
  const x = await m.fetch('https://storage.googleapis.com/sefaria-export/' + encodeURIComponent('json/Tanakh/Torah/Exodus/English/Ünicode é.json').replace(/%2F/g, '/'));
  assert.strictEqual(x.toString(), 'abc');
  await assert.rejects(m.fetch('https://storage.googleapis.com/sefaria-export/json/Tanakh/Torah/Leviticus/Hebrew/merged.json'));
  assert.ok(calls.every(([u, r]) => u.endsWith('archives.tsv') || r), 'Archive nur in Bereichen gelesen');
  assert.strictEqual(MIR.handles('https://www.sefaria.org/api/texts/Genesis.1'), false);
  assert.deepStrictEqual(MIR.topicPath('https://www.sefaria.org/api/v2/topics/moses?with_refs=1&with_links=1&annotate_time_period=0'), { zip: 'topics-m.zip', path: 'topics/t/moses.json' });
  assert.deepStrictEqual(MIR.topicPath('https://www.sefaria.org/api/topics?limit=0'), { zip: 'topics-list.zip', path: 'topics/list.json' });
  assert.strictEqual(MIR.archiveFor('links/links0.csv', new Set(['links-links0.csv.zip'])), 'links-links0.csv.zip');
});
