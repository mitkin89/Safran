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
    for(const g of u.groups){assert(['reviewed','machine','uncertain'].includes(g.status));assert(g.he.every(i=>Number.isInteger(i)&&i>=0&&i<u.he.length));assert.equal(new Set(g.he).size,g.he.length);if(g.status==='reviewed'){reviewed++;assert(['Mishnah Berakhot','Mishnah Peah','Pirkei Avot'].includes(title));assert(title==='Mishnah Berakhot'?/^1:[1-5]$/.test(ref):ref==='1:1');}}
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

test('Berakhot chapter 1 context review is source-bound and does not erase legal/textual variants',()=>{
 const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog['Mishnah Berakhot'].file),'utf8'),s);const b=s.window.MISHNAH_GERMAN_BOOKS['Mishnah Berakhot'];
 const reviews=JSON.parse(fs.readFileSync(path.join(ROOT,'tools/mishnah-german/context-review-berakhot-1.json'),'utf8'));assert.equal(reviews.length,10);
 const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
 for(const r of reviews){const u=b.versions[r.version].units[r.ref];assert(u.contextReview);assert.equal(hash(JSON.stringify(u.he)),r.sourceHashes.heWordsSha256);assert.equal(hash(u.text),r.sourceHashes.germanMainTextSha256);assert.equal(u.groups.map(g=>g.de).join(' '),u.text);assert(u.groups.every(g=>g.status==='reviewed'||g.status==='uncertain'));}
 for(const version of ['hoffmann','goldschmidt']){
  const u=b.versions[version].units['1:1'];assert.equal(u.he[46],'מותרין');
  const conflict=u.groups.find(g=>g.de.toLowerCase().startsWith('verpflichtet'));assert(conflict);assert.equal(conflict.status,'uncertain');assert.equal(conflict.he.length,0);assert.deepEqual(Array.from(conflict.candidateHe),[46]);assert.match(conflict.note,/Erlaubnis/);
  const end=b.versions[version].units['1:5'];assert.deepEqual(Array.from(end.he.slice(55)),['העולם','הבא']);assert(end.contextReview.unrenderedHebrew.some(x=>x.he.join(',')==='55,56'&&x.kind==='marginal-addition'));
  assert(!end.groups.some(g=>g.he.includes(55)||g.he.includes(56)),'No invented German counterpart for Kaufmann addition');
 }
 const split=b.versions.hoffmann.units['1:2'];assert(split.groups.some(g=>g.de==='Elieser'&&g.he.join(',')==='10,11'));
 const kings=b.versions.goldschmidt.units['1:2'];assert.equal(kings.groups.find(g=>g.de==='KÖNIGE').he.join(','),'28');assert(kings.contextReview.unrenderedHebrew.some(x=>x.he.join(',')==='27'));
 const negative=b.versions.goldschmidt.units['1:4'].groups.find(g=>g.de==='DARF MAN SIE NICHT FORTLASSEN,');assert.equal(negative.he.join(','),'27,28,29,30');
 const raw={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'mishnah-textcrit-data.js'),'utf8'),raw);const original=raw.window.MISHNAH_TEXTCRIT.witnesses.K.units['1:5'];assert(original.annotations.some(a=>a.tag==='add'&&a.attrs.place==='margin-right'&&a.text==='העולם הבא'));
});
