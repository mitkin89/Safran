'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const title = 'Jerusalem Talmud Berakhot';
// Berakhot 1:6:2, including the heading and words without a lexical entry.
const text = 'הלכה: אַף עַל פִּי שֶׁנִּכְנַס לִגְדוּלָּה הֶאֱרִיךְ יָמִים. הֲדָא אָמְרָה שֶׁהַגְּדוּלָּה מְקַצֶּרֶת יָמִים.';
function doc(line) {
  const chapters = [[]];
  chapters[0][5] = [null, line];
  return {entry:{title, kind:'he'}, text:chapters};
}

async function setup(read, code='13139') {
  const window = {};
  // This fixture is a single text node in an inert template.
  const document = {
    createElement() { return {set innerHTML(data) { this.content = {data}; }}; },
    createTreeWalker(node) { return {nextNode() { const n=node; node=null; return n; }}; }
  };
  function load(file, get) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'),
      {window, document, NodeFilter:{SHOW_TEXT:4}});
    return get?.();
  }
  load('library-midrash-rabbah.js');
  load('mishnah-word-card.js');
  const index = await window.MidrashRabbah.concordance({title,code},load,read);
  const hits = index.rows.flatMap(r=>r.hits).filter(h=>h.title===title && h.path[0]===0 && h.label==='6:2');
  return {hits, context:index.context, lines:window.MishnahWordCard.contextLines};
}

test('repeated Academy hits show separate pointed excerpts with unanalysed neighbours', async () => {
  let reads = 0;
  const {hits,context,lines} = await setup(() => { reads++; return doc(text); });
  assert.equal(hits.length, 2);
  const [first, last] = await Promise.all(hits.map(hit=>context(hit)));
  assert.equal(reads, 1);
  assert.equal(first.he.length, 9);
  assert.equal(first.he.findIndex(w=>w.on), 4);
  assert.equal(last.he.findIndex(w=>w.on), 4);
  assert.equal(last.he.length, 5);
  assert.equal(last.after, false);
  assert.match(lines([first], String), /<mark>יָמִים<\/mark> הֲדָא אָמְרָה/);
  assert.match(lines([last], String), /מְקַצֶּרֶת <mark>יָמִים<\/mark><\/span>/);
  assert.equal(await context({...hits[0],targetForms:['אחר']}), null);
});

test('Jeruschalmi heading stays outside the excerpt without shifting word indices', async () => {
  const {hits,context} = await setup(()=>doc(text), '14812');
  const part = await context(hits[0]);
  assert.equal(part.before, false);
  assert.equal(part.he[0].t, 'אַף');
  assert.equal(part.he.find(w=>w.on).t, 'שֶׁנִּכְנַס');
});

test('no context for a changed passage with the same word count or an unavailable edition', async () => {
  for (const read of [()=>doc(text.replace('אַף','לא')), ()=>{throw Error('offline');}]) {
    const {hits,context} = await setup(read);
    assert.equal(await context(hits[0]), null);
  }
});
