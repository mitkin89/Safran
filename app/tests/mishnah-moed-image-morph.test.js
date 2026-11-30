'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const M=require('../mishnah-morph.js'),root=path.resolve(__dirname,'..');
const IMAGE='Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images',BEERI="Mishnah based on the Kaufmann manuscript, edited by Dan Be'eri";
const manifest=JSON.parse(fs.readFileSync(path.join(root,'bundled/manifest.json'),'utf8')).items;
const plain=s=>String(s).replace(/<(small|sup)\b[^>]*>[\s\S]*?<\/\1>/g,' ').replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)).replace(/&quot;/g,'"').replace(/&amp;/g,'&');
function load(file,global){const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),c);return global.split('.').reduce((o,k)=>o?.[k],c.window);}
function matchAll(D,title,doc){let segs=0,matched=0;doc.text.forEach((ch,c)=>ch.forEach((seg,m)=>{segs++;if(M.match(D,title,c+1,m+1,M.tokens(plain(seg)).map(t=>t.word)))matched++;}));return [segs,matched];}

test('every image-pointing Kaufmann tractate of Zeraim and Moed has word cards bound to its exact text',()=>{
 const cat=load('mishnah-kaufmann-image-morph-catalog.js','MISHNAH_KAUFMANN_IMAGE_MORPH_CATALOG');
 const titles=manifest.filter(e=>e.versionTitle===IMAGE&&e.title!=='Mishnah Berakhot').map(e=>e.title);
 assert.equal(titles.length,22);assert.deepEqual(Object.keys(cat).sort(),[...titles].sort());
 let carried=0,tokens=0;
 for(const title of titles){
  const D=require(path.join(root,cat[title])),e=manifest.find(x=>x.title===title&&x.versionTitle===IMAGE),doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',e.rel),'utf8'));
  assert.equal(D.sources[title].textHash,crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'),title);
  const [segs,matched]=matchAll(D,title,doc);assert.equal(matched,segs,title);
  carried+=D.coverage.carried;tokens+=D.coverage.tokens;
  for(const f of D.forms)for(const a of f.analyses)assert.ok(a.rules.includes('beeri-morphology-transfer'));
 }
 assert.ok(carried/tokens>0.55,String(carried/tokens));
});

test('the Be\'eri reading edition of Moed loads its own word cards',()=>{
 const D=require('../mishnah-moed-data.js');
 for(const title of Object.keys(D.sources)){
  const e=manifest.find(x=>x.title===title&&x.versionTitle===BEERI),doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',e.rel),'utf8'));
  const [segs,matched]=matchAll(D,title,doc);assert.ok(matched/segs>0.97,title+' '+matched+'/'+segs);
 }
 const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'library-mishnah-morph.js'),'utf8'),s);
 assert.equal(s.window.LibraryMishnahMorph.supports('Mishnah Shabbat',BEERI),true);
});
