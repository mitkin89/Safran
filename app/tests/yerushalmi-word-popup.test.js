'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('Jeruschalmi Bava Kamma 1:1:3, Wort 13 verbindet רִיפּוּי mit genau einer Ma’agarim-Wortkarte', () => {
  const title = 'Jerusalem Talmud Bava Kamma';
  const address = '[0,0,2]', index = 12;
  const events = {}, opened = [], lookups = [], links = [];
  let popup;
  const word = {
    textContent:'רִיפּוּי', isConnected:true, dataset:{},
    closest(selector) { return selector === '.mhw' ? this : null; },
    classList:{add(){}, remove(){}}, setAttribute(){}, removeAttribute(){},
    getBoundingClientRect:()=>({left:0,top:0,width:50,bottom:20})
  };
  const window = {MishnahMorph:require('../mishnah-morph.js'), addEventListener(){}, getSelection:()=>''};
  const document = {
    addEventListener(){}, querySelectorAll:()=>[word],
    body:{append(node){ popup = node; }},
    createElement:()=>({
      style:{}, offsetWidth:300, offsetHeight:350, setAttribute(){}, addEventListener(){},
      remove(){ popup = null; }
    })
  };
  const context = {window, document, URL, URLSearchParams, innerWidth:900, innerHeight:800,
    addEventListener(){}, MutationObserver:class {observe(){}}};
  for (const file of ['library-midrash-rabbah.js', 'library-mishnah-morph.js',
    'yerushalmi-maagarim/bava-kamma.js', 'yerushalmi-context/bava-kamma.js']) {
    vm.runInNewContext(fs.readFileSync(require.resolve('../'+file), 'utf8'), context);
  }

  const book = window.YERUSHALMI_BOOKS[title];
  const row = book.units[address][2].find(r=>r[0]===index);
  assert.equal(row[4], 3830568);
  const renderer = window.LibraryMishnahMorph.create({
    $:()=>({addEventListener(type, fn){ events[type] = fn; }}),
    esc:s=>String(s).replaceAll('&', '&amp;'),
    openExternal:url=>links.push(url),
    openDict:head=>lookups.push(head),
    openWordCard:(head, options)=>opened.push({head, options})
  });
  renderer.bindAcademy(word, ()=>window.MidrashRabbah.card(book, row, null, 'local', word.textContent, [address, index]));
  events.click({target:word, detail:1});

  const html = popup.innerHTML;
  assert.equal((html.match(/class="mhm-analysis"/g)||[]).length, 1);
  assert.equal((html.match(/>Grundform</g)||[]).length, 1);
  const analysis = html.split('class="mhm-analysis"')[1].split('class="mhm-maagarim"')[0];
  const text = analysis.replace(/<[^>]+>/g, '');
  assert.match(text, /Grundform\s*רִפּוּי/);
  assert.match(text, /Wurzel\s*רפא/);
  assert.match(text, /Bedeutung\s*Behandlung/);
  assert.match(text, /Substantiv/);
  const source = html.match(/<a href="([^"]+)"[^>]*>Wortbeleg 3830568/);
  assert.ok(source);
  const href = source[1].replaceAll('&amp;', '&');
  popup.onclick({preventDefault(){}, target:{closest:selector=>selector==='a.mhm-maagarim-link' ? {href} : null}});
  assert.deepEqual(links, ['https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur=90031&mm15=001001001030+00&mismilla=12']);
  assert.equal((html.match(/data-mhm-card="/g)||[]).length, 1);
  assert.equal((html.match(/data-mhm-dict="/g)||[]).length, 1);
  assert.match(html, /data-mhm-dict="0">Wörterbuch</);
  assert.match(html, /data-mhm-card="0">Wortkarte</);
  popup.onclick({target:{closest:selector=>selector==='[data-mhm-card]' ? {dataset:{mhmCard:'0'}} : null}});
  assert.equal(popup, null);
  assert.equal(opened.length, 1);
  const [{head, options}] = opened;
  assert.equal(head, 'רִפּוּי');
  assert.equal(options.academy.code, '310058');
  assert.equal(options.academy.root, 'רפא 1 - רפואה');
  assert.equal(options.academy.corpus, 'yerushalmi');
  assert.equal(options.academy.title, title);
  assert.equal(options.gloss, 'Behandlung');
  assert.ok(options.reading.includes(word.textContent));
  assert.match(options.reading, /Substantiv/);

  events.click({target:word, detail:1});
  popup.onclick({target:{closest:selector=>selector==='[data-mhm-dict]' ? {dataset:{mhmDict:'0'}} : null}});
  assert.equal(popup, null);
  assert.deepEqual(lookups, ['רִפּוּי']);
});
