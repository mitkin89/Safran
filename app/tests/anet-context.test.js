'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('node:path').resolve(__dirname,'..'),ctx={window:{}};
for(const p of ['anet-data.js','tuat-data.js','anet-context.js'])vm.runInNewContext(fs.readFileSync(root+'/'+p,'utf8'),ctx);
const C=ctx.window.ANET_CTX,docs=ctx.window.ANET_DATA.docs,tu=ctx.window.TUAT_DATA.t;
test('Kontextdaten gehören zu bekannten COS- und TUAT-Texten',()=>{
  for(const id of Object.keys(C.c))assert.ok(docs[id],id);
  for(const id of Object.keys(C.t))assert.ok(tu[id],id);
  assert.ok(Object.keys(C.c).length>300&&Object.keys(C.t).length>500);
});
test('Datierung deutsch ohne „Chr.“ und immer mit Beleg',()=>{
  for(const r of [...Object.values(C.c),...Object.values(C.t)]){
    assert.ok(r.length===5||r.length===6);
    if(r.length===6){assert.ok(r[5].length);for(const n of r[5])assert.equal(typeof n,'string');}
    if(r[0]){assert.doesNotMatch(r[0],/Chr|BCE|\bCE\b/);assert.match(r[1],/(COS|TUAT)[^,]*, S\. \d+, Einleitung/);}
    for(const n of [...r[2],...r[3]])assert.equal(typeof n,'string');
    if(r[2].length||r[3].length)assert.ok(r[4]);
  }
});
test('Stichprobe: Mescha-Stele mit Datierung und Personen',()=>{
  const r=C.c['2.23'];assert.ok(r&&r[0]&&r[2].length,'COS 2.23');
});
test('Stichwörter aus dem COS-Register: Passa-Brief',()=>{
  const r=C.c['3.46'];assert.ok(r&&r[5]&&r[5].includes('Passover'),'COS 3.46');
});
