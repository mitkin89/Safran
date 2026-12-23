'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),items=require('../bundled/manifest.json').items,VT=/^Targum Jonathan \(Mikraot Gedolot/;
const entries=items.filter(i=>VT.test(i.versionTitle)),doc=e=>fs.readFileSync(path.join(root,'bundled',e.rel));
test('Targum Jonathan covers all 21 books of the Prophets in the Westminster verse numbering, every word aligned or marked as an addition',()=>{
 assert.equal(entries.length,21);let words=0,mapped=0;
 for(const e of entries){
  const raw=doc(e),d=JSON.parse(raw);assert.equal(crypto.createHash('sha1').update(raw).digest('hex'),e.hash,e.title);assert.equal(d.language,'Aramaic');
  const he=JSON.parse(doc(items.find(i=>i.title===e.title&&/^Westminster/.test(i.versionTitle)))).text,window={};
  vm.runInNewContext(fs.readFileSync(path.join(root,'targum-jonathan',e.title.replace(/ /g,'_')+'.js'),'utf8'),{window});
  const il=window.TARGUM_JONATHAN_IL[e.title];assert.equal(il.length,he.length);
  d.text.forEach((ch,c)=>{assert.equal(ch.length,he[c].length);ch.forEach((v,i)=>{
   const ref=`${e.title} ${c+1}:${i+1}`,ks=il[c][i].split(' '),n=(he[c][i].match(/<span class="w" data-l=/g)||[]).length;
   assert.equal(ks.length,v.trim().split(/\s+/).length,ref);words+=ks.length;
   for(const k of ks){if(k==='-')continue;mapped++;const ix=k.split(',').map(Number);assert(ix.every((x,j)=>Number.isInteger(x)&&x>=1&&x<=n&&(!j||x>ix[j-1])),ref+' '+k);}
  });});
 }
 assert.equal(words,157682);assert(mapped/words>.85&&mapped/words<.97);
});
test('Reviewed examples: circumlocutions share a number, additions stay unaligned',()=>{
 const window={};vm.runInNewContext(fs.readFileSync(path.join(root,'targum-jonathan/Jonah.js'),'utf8'),{window});
 const v=window.TARGUM_JONATHAN_IL.Jonah[0][0].split(' ');
 assert.equal(v[1],'2');assert.equal(v[2],'-');assert.equal(v[7],'5');
});
test('The reader knows the edition as an interlinear source of the Prophets',()=>{
 const lib=fs.readFileSync(path.join(root,'library.js'),'utf8'),il=fs.readFileSync(path.join(root,'library-interlinear.js'),'utf8');
 assert.match(lib,/Jonathan: 'Targum Jonathan \(Mikraot Gedolot'/);assert.match(il,/'JPS1985', 'Jonathan'\]/);
 for(const e of entries)assert(e.versionTitle.startsWith('Targum Jonathan (Mikraot Gedolot'));
});
test('Additions of the Targum reach the interlinear row as marked additions',()=>{
 const lib=fs.readFileSync(path.join(root,'library.js'),'utf8'),src=lib.match(/function tgSegs\([\s\S]*?\n  }/)[0];
 const segs=vm.runInNewContext('('+src+')')({Jonathan:{Jonah:[['1 2 - 3,4']]}},'Jonathan','Jonah','1',1,'א ב ג ד');
 assert.equal(JSON.stringify(segs),JSON.stringify([[[1],'א'],[[2],'ב'],[[],'ג',null,{kind:'addition'}],[[3,4],'ד']]));
});
test('Word card index: every counted rendering is an aligned word of the edition at that place',()=>{
 const window={};vm.runInNewContext(fs.readFileSync(path.join(root,'targum-jonathan-ren.js'),'utf8'),{window});
 const R=window.TARGUM_JONATHAN_REN,books=JSON.parse(fs.readFileSync(path.join(root,'interlin-ren.js'),'utf8').match(/"books":(\[[^\]]+\])/)[1]),docs=new Map();let n=0;
 for(const e of entries){const w={};vm.runInNewContext(fs.readFileSync(path.join(root,'targum-jonathan',e.title.replace(/ /g,'_')+'.js'),'utf8'),{window:w});docs.set(e.title,[JSON.parse(doc(e)).text,w.TARGUM_JONATHAN_IL[e.title]]);}
 for(const [lemma,[labels,cells]]of Object.entries(R))for(const [g,,count,refs,targets]of cells){
  assert(labels[g],lemma);const list=refs.split('.');assert.equal(list.length,count);assert.equal(targets.length,count);let number=0;
  list.forEach((d,i)=>{number+=parseInt(d,36);const [t,il]=docs.get(books[Math.floor(number/1e6)]),c=Math.floor(number/1000)%1000-1,v=number%1000-1,[pos,form]=targets[i];
   assert.equal(t[c][v].split(' ')[pos-1].replace(/:$/,''),form);assert.notEqual(il[c][v].split(' ')[pos-1],'-');n++;});
 }
 assert(n>140000);const top=k=>{const s={};R[k][1].forEach(c=>s[c[0]]=(s[c[0]]||0)+c[2]);return R[k][0][Object.entries(s).sort((a,b)=>b[1]-a[1])[0][0]][0];};
 assert.equal(top('1285'),'קים');assert.equal(top('1697'),'פתגם');assert.equal(top('3519'),'יקר');
});
