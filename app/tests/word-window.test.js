'use strict';
// Aufbau des Wortfensters: Zeilen und zugeklappter Teil kommen für alle Korpora aus library-word-popup.js
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Wortfenster: gemeinsame Zeilen, zugeklappte Grammatik, keine doppelten Regeln',()=>{
 const window={I18N:{t:s=>s}},store={};
 vm.runInNewContext(read('library-word-popup.js'),{window,document:{addEventListener(){}},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},addEventListener(){},console});
 const {row,more,dress,create}=window.LibraryWordPopup;
 for(const f of [row,more,dress,create])assert.equal(typeof f,'function');
 assert.match(row('Form','Qal'),/class="wkv[^"]*".*class="wk".*Form.*class="wv".*Qal/s);
 assert.match(more('<p>x</p>','Mehr zur Grammatik'),/<details class="wmore"(?! open)/);
 store.wpopMehr='1';assert.match(more('<p>x</p>','Mehr zur Grammatik'),/<details class="wmore" open/);
 assert.match(read('library-mishnah-morph.js'),/LibraryWordPopup\?\.more/);
});
