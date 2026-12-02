'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),M=require('../mishnah-morph.js');
function sandbox(){const s={window:{}};for(const f of ['mishnah-textcrit-catalog.js','mishnah-kaufmann-image-catalog.js','library-mishnah-textcrit.js','library-mishnah-morph.js'])vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),s);return s;}
const plain=s=>String(s).replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)).replace(/&quot;/g,'"').replace(/&amp;/g,'&');
test('all 40 image-pointing Kaufmann tractates (Zeraim, Moed, Nashim, Nezikin) open as interlinear reading editions with witness rows and word cards',async()=>{
 const s=sandbox(),cat=s.window.MISHNAH_KAUFMANN_IMAGE_CATALOG,titles=Object.keys(cat);assert.equal(titles.length,40);
 const ui=s.window.LibraryMishnahTextCrit.create({esc:String,load:async(f,get)=>{vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),s);return get();}});
 let carried=0,tokens=0;
 for(const title of titles){
  const item=cat[title],doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',item.rel),'utf8'));
  assert.equal(item.textHash,crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'),title);
  assert(s.window.LibraryMishnahMorph.supports(title,item.versionTitle),title);
  const d=await ui.loadVocalized(title,item.versionTitle);assert.equal(d.source.pointingDonor,'manuscript-images');assert.equal(d.source.rel,item.rel);
  assert.equal(d.base,d.units,title);const ref=Object.keys(d.units)[0],ch=Number(ref.split(':')[0]),html=ui.renderVocalized(ch,[ref],['D','P','C'],item.versionTitle);
  assert.match(html,/Punktierung nach den Handschriftenbildern|Bild-Punktierung/,title);assert(html.includes(d.units[ref].words[0].text),title);assert.doesNotMatch(html,/Be’eri|Be'eri/,title);
  const D=require(path.join(root,item.file));
  doc.text.forEach((chapter,c)=>chapter.forEach((seg,m)=>seg==null||assert(M.match(D,title,c+1,m+1,M.tokens(plain(seg)).map(t=>t.word)),title+' '+(c+1)+':'+(m+1))));
  assert.doesNotMatch(JSON.stringify(D.forms)+JSON.stringify(D.rules),/Be.?eri/,title);
  if(D.coverage.carried){carried+=D.coverage.carried;tokens+=D.coverage.tokens;} // Nezikin has no candidate analyses yet
 }
 // Nashim has not been looked up in Ma'agarim yet, so the share is lower than for Zeraim and Moed alone.
 assert.ok(carried/tokens>0.65,String(carried/tokens));
});
