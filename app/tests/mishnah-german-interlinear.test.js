'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const M=require('../mishnah-german-interlinear');
const ROOT=path.join(__dirname,'..'),w={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'mishnah-german-catalog.js'),'utf8'),w);const catalog=w.window.MISHNAH_GERMAN_CATALOG;
test('German word links reject another Kaufmann word order or tokenization, allowing pointing only',()=>{
 assert(M.compatible(['מאמתי','קורין'],[{text:'מֵאֵמָּתַי'},{text:'קוֹרִין'}]));
 assert(!M.compatible(['מאמתי','קורין'],['קורין','מאמתי']));assert(!M.compatible(['מאמתי','קורין'],['מאמתי קורין']));assert(!M.compatible(['מאמתי'],['מאימתי']));
});
test('Shared German phrases have one leading cell and continuation cells',()=>{
 const u={groups:[{de:'Von welcher Zeit ab',he:[0,1],status:'reviewed'},{de:'offen',he:[],status:'uncertain'}]};
 assert.equal(M.plan(u,[0]).lead.length,1);assert.equal(M.plan(u,[1]).lead.length,0);assert.equal(M.plan(u,[1]).continuation.length,1);assert.equal(M.plan(u,[2]).lead.length,0);
});
test('All 63 tractates retain German wording, source hashes and valid Kaufmann anchors',()=>{
 let units=0,reviewed=0,gold=0;
 assert.equal(Object.keys(catalog).length,63);
 for(const [title,item] of Object.entries(catalog)){
  const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,item.file),'utf8'),s);const b=s.window.MISHNAH_GERMAN_BOOKS[title];
  assert(b.witnessSha256);assert(b.versions.hoffmann);if(b.versions.goldschmidt)gold++;
  for(const [key,v] of Object.entries(b.versions)){
   const doc=JSON.parse(fs.readFileSync(path.join(ROOT,'bundled',v.rel),'utf8'));
   assert.equal(crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'),v.textHash);
   for(const [ref,u] of Object.entries(v.units)){
    assert.equal(u.groups.map(g=>g.de).join(' '),u.text,title+' '+key+' '+ref);
    for(const g of u.groups){assert(['reviewed','machine','uncertain'].includes(g.status));assert(g.he.every(i=>Number.isInteger(i)&&i>=0&&i<u.he.length));assert.equal(new Set(g.he).size,g.he.length);if(g.status==='reviewed'){reviewed++;assert(['Mishnah Berakhot','Mishnah Peah','Pirkei Avot'].includes(title));assert.equal(ref,'1:1');}}
    units++;
   }
  }
 }
 assert.equal(gold,37);assert.equal(units,6401);assert(reviewed>10);
});
test('Changed or unavailable local German text never inherits the saved word links',async()=>{
 const title='Mishnah Berakhot',version={rel:'own/test.json',versionTitle:'German source',textHash:'expected',units:{}};
 const old=global.MISHNAH_GERMAN_CATALOG;global.MISHNAH_GERMAN_CATALOG={[title]:{file:'test.js',versions:{hoffmann:version}}};
 let current={versionTitle:'German source',textHash:'changed'};
 try{
  const ui=M.create({$:()=>({addEventListener(){}}),esc:String,getView:()=>null,load:async()=>({versions:{hoffmann:version}}),readTranslation:async()=>current});
  assert.deepEqual((await ui.load(title)).versions,{});
  current={versionTitle:'German source',textHash:'expected'};assert.equal((await ui.load(title)).versions.hoffmann.rel,'own/test.json');
  current=null;assert.deepEqual((await ui.load(title)).versions,{});
 }finally{global.MISHNAH_GERMAN_CATALOG=old;}
});
