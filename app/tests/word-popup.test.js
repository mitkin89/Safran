'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '../library-word-popup.js'), 'utf8');
function setup() {
  const events = new Map();
  let release, anchors = 0;
  const data = new Promise(resolve => {release = resolve;});
  const context = {window: {addEventListener: (type, fn) => events.set(type, fn), BavliMorph: {atAnchor() {anchors++; return null;}}},
    CSS: {highlights: {delete() {}}},
    document: {addEventListener: (type, fn) => events.set(type, fn),
      createElement() {throw Error('Ein geschlossenes Popup darf nicht wieder erscheinen');}},
    alert() {throw Error('Unerwarteter Ladefehler');}};
  vm.runInNewContext(code, context);
  const api = context.window.LibraryWordPopup.create({$: () => ({addEventListener() {}}),
    $$: () => [], reader: {}, lazyScript: () => data});
  const word = {isConnected: true, classList: {contains: () => false}};
  return {api, word, events, release: () => release({}), anchors: () => anchors};
}
test('Closing or Escape cancels a pending morphology popup', async () => {
  for (const escape of [false, true]) {
    const h = setup();
    const loading = h.api.openBavliAnchor(h.word, '2a:1/1');
    if (escape) h.events.get('keydown')({key: 'Escape'}); else h.api.close();
    h.release(); await loading;
    assert.equal(h.anchors(), 0);
  }
});
test('A pending popup from one reading frame does not cancel another frame', async () => {
  const a = setup(), b = setup();
  const first = a.api.openBavliAnchor(a.word, '2a:1/1');
  const second = b.api.openBavliAnchor(b.word, '2a:1/2');
  a.api.close(); a.release(); b.release();
  await Promise.all([first, second]);
  assert.equal(a.anchors(), 0);
  assert.equal(b.anchors(), 1);
});
test('Berakhot keeps the previous analysis on verified Academy buttons without a nested popup target', async () => {
  const B = require('../bavli-core.js'), data = require('../bavli-morph.js');
  const words = B.wordsAt(data,'Berakhot 2a:1').map(o=>({
    data:o.word, dataset:{}, closest(selector){return selector==='.rabbah-word'?this:null;}
  }));
  const cell = {
    isConnected:true,
    querySelector(selector){return selector==='.txt'?{dataset:{rabbahReady:'1'}}:null;},
    closest(){return {dataset:{l:'1'}};}
  };
  const context = {
    window:{BavliMorph:B,addEventListener(){}}, NodeFilter:{SHOW_TEXT:4},
    document:{
      addEventListener(){},
      createTreeWalker(){
        let i=0;
        return {nextNode(){const w=words[i++];return w?{data:w.data,parentElement:w}:null;}};
      }
    }
  };
  vm.runInNewContext(code,context);
  const api=context.window.LibraryWordPopup.create({
    $:()=>({addEventListener(){}}),$$:()=>[cell],reader:{view:{sections:[{}],idx:0}},
    lazyScript:async()=>data,apChap:()=>'2a',verseOf:Number
  });
  await api.decorateBavliReader();
  assert.equal(words[0].dataset.bavliAnchor,'2a:1/1');
  assert.equal(words.at(-1).dataset.bavliAnchor,'2a:1/'+words.length);
  for (const w of words) delete w.dataset.bavliAnchor;
  words[0].data='אחר';
  await api.decorateBavliReader();
  assert.ok(words.every(w=>!w.dataset.bavliAnchor));
});
