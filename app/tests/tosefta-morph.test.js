'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const Morph = require('../morph.js');
const MishnahMorph = require('../mishnah-morph.js');
const app = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(app, file), 'utf8');
const run = (file, window) => vm.runInNewContext(read(file), {window, URL});

const orders = [
  ['Seraim', 'berakhot bikkurim challah demai kilayim maaser-sheni maasrot orlah peah sheviit terumot', [43109,3334,9]],
  ['Moed', 'beitzah chagigah eruvin megillah moed-katan pesachim rosh-hashanah shabbat shekalim sukkah taanit yoma', [52303,0,23]],
  ['Nashim', 'gittin ketubot kiddushin nazir nedarim sotah yevamot', [41906,1641,12]],
  ['Nezikin', 'bava-kamma bava-metzia bava-batra sanhedrin makkot shevuot eduyot avodah-zarah horayot', [54727,1252,12]],
  ['Kodashim', 'zevachim chullin menachot bekhorot arakhin temurah meilah keritot', [43118,0,6]],
  ['Tahorot', 'kelim-kamma kelim-metzia kelim-batra oholot negaim parah niddah mikvaot tahorot makhshirin zavim yadayim tevul-yom oktsin', [57917,2642,15]]
];

test('every bundled Vienna tractate has exactly one grammar file', () => {
  const files = orders.flatMap(([, names]) => names.split(' ').map(name => name + '.js')).sort();
  for (const dir of ['tosefta-maagarim','tosefta-morph']) {
    assert.deepEqual(fs.readdirSync(path.join(app,dir)).filter(f => f.endsWith('.js')).sort(), files);
  }
});

// Open positions outside deletions are recorded explicitly, including non-word markers.
const openReadings = new Map([
  ['Yoma 4:11 #26','צום'],
  ['Nazir 3:18 #137','ד'],
  ['Makkot 2:3 #108','⸢האה⸣'],
  ['Shevuot 3:6 #87','לשורין'],
  ['Eduyot 2:3 #210','מ⸢ש⸣'],
  ['Kelim Batra 2:4 #207','00,'],
  ['Kelim Batra 2:4 #208','0⟩'],
  ['Oholot 5:2 #93','VAC'],
  ['Oholot 5:2 #94','VAC'],
  ['Niddah 7:3 #29','פטר'],
  ['Mikvaot 3:6 #189','VAC'],
  ['Mikvaot 5:2 #27','מאר'],
  ['Mikvaot 5:10 #51','VAC']
]);

for (const [order, names, expected] of orders) test(order + ' covers each Vienna position and keeps the source witnesses separate', () => {
  const window = {};
  const files = names.split(' ').map(s=>s+'.js');
  let count = 0, gaps = 0, supplied = 0;
  for (const file of files) {
    run('tosefta-maagarim/' + file, window);
    run('tosefta-morph/' + file, window);
  }
  assert.equal(Object.keys(window.TOSEFTA_MORPH).length, files.length);
  for (const book of Object.values(window.TOSEFTA_MORPH)) {
    const source = window.TOSEFTA_MAAGARIM_BOOKS[book.title];
    assert.equal(source.versionTitle, book.versionTitle);
    const doc = JSON.parse(read(path.join('bundled', 'own', book.title, 'he', book.versionTitle + '.json')));
    assert.equal(book.textHash, createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'));
    assert.equal(source.textHash, book.textHash);
    assert.deepEqual(Object.keys(book.units).sort(), Object.keys(source.units).sort());
    for (const [ref, ids] of Object.entries(book.units)) {
      const [c,h] = ref.split(':');
      const words = doc.text[c-1][h-1].split(' ');
      assert.equal(words.length, ids.length);
      ids.forEach((id,i) => {
        count++;
        if (source.units[ref][i] === -1) supplied++;
        const [lemma,code,gloss,,status,method,note] = book.forms[id];
        assert.ok(status && method);
        if (!code) {
          gaps++;
          assert.equal(status,'Offen');
          assert.ok(!lemma && !gloss && note);
          if (!words[i].includes('⟦')) {
            const name = book.title.replace('Tosefta ', '').replace(' (Lieberman)', '');
            assert.equal(openReadings.get(name + ' ' + ref + ' #' + (i+1)), words[i]);
          }
          return;
        }
        assert.ok(lemma && gloss);
        assert.equal(lemma.split('/').length,code.slice(1).split('/').filter(p=>!p.startsWith('S')).length);
        assert.ok(Morph.decode(code,lemma).segs.every(seg=>seg.pos));
      });
    }
  }
  assert.deepEqual([count,supplied,gaps],expected);
});

test('Vienna review distinguishes split words, verb forms and uncertain readings', () => {
  const window = {};
  function tractate(slug) {
    run('tosefta-morph/' + slug + '.js', window);
    const book = Object.values(window.TOSEFTA_MORPH).at(-1);
    return (ref, position) => Array.from(book.forms[book.units[ref][position-1]]);
  }
  const sheviit = tractate('sheviit');
  assert.deepEqual(sheviit('5:19',28).slice(0,2), ['ל/אמר','HR/Vqc']);
  for (const n of [6,7]) assert.deepEqual(sheviit('6:1',n).slice(0,2), ['ל/אכל','HR/Vqc']);
  const pesachim = tractate('pesachim');
  for (const n of [69,70]) {
    const row = pesachim('3:7',n);
    assert.deepEqual(row.slice(0,2), ['יהושע','HNp']);
    assert.equal(row[4], 'Text prüfen');
  }
  assert.match(pesachim('3:7',70)[6], /73r/);
  assert.deepEqual(tractate('gittin')('5:2',5).slice(0,2), ['מות','HVqp1cs']);
  assert.deepEqual(tractate('kelim-metzia')('2:3',22).slice(0,2), ['חבר','HVprmsa/Sp3ms']);
  const uncertain = tractate('makhshirin')('1:5',24);
  assert.equal(uncertain[4], 'Unsicher');
  assert.match(uncertain[6], /319v/);
  assert.deepEqual(tractate('ketubot')('12:3',219).slice(0,3), ['שנה','HNcfpa','Jahre']);
  assert.deepEqual(tractate('nazir')('6:1',338).slice(0,2), ['עשה','HVNi3fs']);
  const corrected = tractate('shabbat')('2:9',13);
  assert.equal(corrected[9], '');
  assert.equal(corrected[4], 'Regelvorschlag');
  const yoma = tractate('yoma')('4:11',26);
  assert.equal(yoma[4], 'Offen');
  assert.match(yoma[6], /87r/);
});

function setup(slug = 'berakhot', tractate = 'Berakhot') {
  const window = {MishnahMorph};
  for (const path of ['tosefta-maagarim/'+slug+'.js','tosefta-morph/'+slug+'.js']) run(path, window);
  const [title] = Object.keys(window.TOSEFTA_MAAGARIM_BOOKS);
  assert.equal(title.replace(' (Lieberman)', ''), 'Tosefta ' + tractate);
  const {versionTitle,textHash} = window.TOSEFTA_MAAGARIM_BOOKS[title];
  const {text} = JSON.parse(read(path.join('bundled','own',title,'he',versionTitle+'.json')));
  const doc = {entry:{title,rel:'doc'},text,versionTitle,textHash};
  const lazy = async (file,get) => get();
  return {window,doc,lazy};
}

// Drive the real decorator with a single text node and expose its lazy resolvers.
function createView(window, doc) {
  const raw = doc.text[0][0];
  const txt = {textContent:raw,querySelector:()=>null};
  const cell = {dataset:{rel:'doc'},querySelector:()=>txt,closest:()=>({dataset:{l:1}})};
  const root = {querySelectorAll:()=>[cell]};
  const buttons = [];
  const document = {
    createTreeWalker:() => {
      let node = {data:raw,length:raw.length,parentElement:{closest:()=>null},
        replaceWith({parts}) {
          assert.equal(parts.map(p => typeof p === 'string' ? p : p.textContent).join(''), raw);
          buttons.push(...parts.filter(p => typeof p !== 'string'));
        }};
      return {nextNode(){const n=node;node=null;return n;}};
    },
    createElement:()=>({classList:{add(){}},setAttribute(){},addEventListener(){}}),
    createDocumentFragment:()=>({parts:[],append(part){this.parts.push(part);}})
  };
  const ctx = {window,document,NodeFilter:{SHOW_TEXT:4},URL};
  return {buttons,root,ctx,cards:{bindAcademy(button,resolve){button.resolve=resolve;}}};
}

async function bind({window,doc,lazy}) {
  const {buttons,root,ctx,cards} = createView(window,doc);
  vm.runInNewContext(read('library-tosefta-maagarim.js'),ctx);
  await window.ToseftaMaagarim.load(doc,lazy);
  window.ToseftaMaagarim.decorate(root,[doc],[0],null,null,cards);
  return buttons;
}

test('Vienna popup keeps Academy evidence distinct from grammatical proposals', async () => {
  const buttons = await bind(setup());
  const reading = buttons[1].resolve();
  assert.equal(reading.analyses[0].head,'קרא');
  assert.equal(reading.analyses[0].morph,'HVqrmpa');
  assert.equal(reading.analyses[0].corpus,'Tosefta');
  assert.match(reading.maagarim.links[0].url,/mishibbur=28000&mm15=000001001010%2000&mismilla=2$/);
  assert.equal(buttons[9].resolve().analyses[0].head,'אכל');
  assert.match(buttons[9].resolve().grammar[0].refs.join(' '),/145/);
  const incomplete = buttons[20].resolve();
  assert.equal(incomplete.maagarim,undefined);
  assert.match(incomplete.hints.join(' '),/זכאין/);
  assert.match(incomplete.badge,/Text prüfen/);
});

test('mismatched or unavailable supplements preserve the old dialog, foreign editions get no annotation', async () => {
  for (const fault of ['hash','missing','length','version','text']) {
    const x = setup();
    const data = x.window.TOSEFTA_MORPH[x.doc.entry.title];
    if (fault==='hash') data.textHash='stale';
    if (fault==='missing') x.lazy=async(file,get)=>{if(file.startsWith('tosefta-morph/'))throw Error('offline');return get();};
    if (fault==='length') data.units['1:1'].pop();
    if (fault==='version') x.doc.versionTitle='other';
    if (fault==='text') x.doc.textHash='stale';
    const buttons = await bind(x);
    assert.equal(buttons.length===0,['version','text'].includes(fault));
    assert.ok(buttons.every(b=>!b.resolve));
  }
});

test('Moed opens contextual cards and distinguishes the public domain from the title Rav', async () => {
  const buttons = await bind(setup('shabbat', 'Shabbat'));
  const word = buttons.find(button => button.textContent === 'הרבים');
  const reading = word.resolve();
  assert.equal(reading.corpus, 'Tosefta');
  assert.match(reading.analyses[0].gloss, /Allgemeinheit|Öffentlichkeit|Viele/);
  assert.match(reading.hints[0], /Shabbat 1:1/);
  assert.ok(reading.maagarim.links.length);
});

test('Nashim displays the possessive form and Academy evidence for co-wives', async () => {
  const buttons = await bind(setup('yevamot', 'Yevamot'));
  const reading = buttons.find(button => button.textContent === 'צרותיהן').resolve();
  assert.equal(reading.analyses[0].head, 'צרה');
  assert.match(reading.analyses[0].morph, /^HNcfpc\/Sp3[xf]p$/);
  assert.match(reading.analyses[0].gloss, /ihre Mitfrauen/);
  assert.match(reading.hints[0], /Yevamot 1:1/);
  assert.ok(reading.maagarim.links.length);
});

test('later Vienna tractates open grammar cards with and without the Lieberman title suffix', async () => {
  for (const [slug, tractate, word, gloss] of [
    ['bava-kamma','Bava Kamma','בשמירתו',/Bewachung/],
    ['sanhedrin','Sanhedrin','דיני',/Rechtssachen/],
    ['zevachim','Zevachim','הזבחים',/Opfer/],
    ['oktsin','Oktsin','עוקץ',/Stiel/]
  ]) {
    const buttons = await bind(setup(slug, tractate));
    const reading = buttons.find(button => button.textContent === word).resolve();
    assert.match(reading.analyses[0].gloss, gloss);
    assert.ok(reading.hints[0].includes(tractate + ' 1:1'));
    assert.equal(reading.sourceAction.label, 'Wiener Text und Quellen');
  }
});
