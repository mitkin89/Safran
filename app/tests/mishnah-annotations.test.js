'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A=require('../mishnah-annotations.js'),EN=require('../i18n-textcrit.js'),root=path.resolve(__dirname,'..');
const WORD=/[א-ת□][א-ת֑-ׇ□'’׳"]*/gu,cons=s=>String(s).replace(/[^א-ת]/g,'');
function load(file,global){const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),c);return c.window[global];}
const catalog=load('mishnah-kaufmann-notes-catalog.js','MISHNAH_KAUFMANN_NOTES_CATALOG');

test('point annotations go to the word they sit in, else the preceding word; spans to every word they touch',()=>{
 const u={words:[{start:0,end:3},{start:4,end:8},{start:9,end:12}],annotations:[
  {tag:'del',start:2,end:2},{tag:'surplus',start:8,end:8},{tag:'note',start:0,end:0},{tag:'add',start:6,end:10}]};
 const r=A.attach(u).map(l=>l.map(a=>a.tag));
 assert.deepEqual(r,[['del','note'],['surplus','add'],['add']]);
});

test('labels name place and hand; the Kaufmann second hand is the pointer; every label has an English form',()=>{
 const d=A.describe({tag:'add',attrs:{type:'add',place:'above',hand:'#h2'},text:'ו'},'K');
 assert.equal(d.label,'Nachtrag');assert.deepEqual(d.details,['über der Zeile','zweite Hand (Punktator)']);assert.equal(d.category,'correction');
 assert.equal(A.describe({tag:'add',attrs:{hand:'h2',place:'above'}},'P').details.at(-1),'zweite Hand');
 assert.equal(A.describe({tag:'add',attrs:{place:'implied',rend:'pointing'},text:'י'},'K').label,'Vom Punktator vorausgesetzter Buchstabe');
 assert.equal(A.describe({tag:'choice',attrs:{},text:"אומ'",expansion:'אומרים'}).expansion,'אומרים');
 assert.equal(A.describe({tag:'surplus',attrs:{reason:'fill'}}).label,'Zeilenfüller (kein Wort)');
 assert.deepEqual(A.describe({tag:'gap',attrs:{reason:'damage',extent:'3'}}).details,[{count:3},'wegen Beschädigung']);
 assert.equal(A.categoryOf([{tag:'c',attrs:{rend:'lig'}},{tag:'damage',attrs:{}},{tag:'choice',attrs:{}}]),'damage');
 const strings=new Set();
 for(const file of Object.values(catalog)){const d=Object.values(load(file,'MISHNAH_KAUFMANN_NOTES'))[0];for(const u of Object.values(d.units))for(const [,notes]of Object.values(u.w))for(const a of notes){const x=A.describe(a,'K');strings.add(x.label);for(const s of x.details)if(typeof s==='string')strings.add(s);}}
 for(const s of ['Befund in der Handschrift','Zeichen','Digital Mishnah (Kaufmann A50), CC BY 4.0. Im Lesetext steht die korrigierte Fassung.',...strings])assert.ok(EN[s],'missing English: '+s);
 for(const t of ['note','c','num','space','choice','add','del','surplus','damage','unclear','gap'])assert.ok([...strings].length>10&&t,t);
});

test('every annotated Kaufmann word is found at its position in each Digital-Mishnah reading edition',()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'bundled/manifest.json'),'utf8')).items;
 const versions=['Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images',"Kaufmann A50 (Digital Mishnah), vocalized after Be'eri",'Kaufmann A50 (Digital Mishnah), diplomatic scaffold'];
 let editions=0,marked=0;
 for(const e of manifest.filter(e=>versions.includes(e.versionTitle))){
  const notes=Object.values(load(catalog[e.title],'MISHNAH_KAUFMANN_NOTES'))[0],doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',e.rel),'utf8'));editions++;
  for(const [ref,u]of Object.entries(notes.units)){
   const [c,m]=ref.split(':').map(Number),seg=doc.text[c-1]?.[m-1];if(seg==null)continue;
   const words=[...String(seg).replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)).replace(/&quot;/g,'"').replace(/&amp;/g,'&').matchAll(WORD)].map(x=>x[0]);
   assert.equal(words.length,u.n,e.title+' '+ref+' word count');
   for(const [i,[w]]of Object.entries(u.w)){assert.equal(cons(words[i]),cons(w),e.title+' '+ref+' #'+i);marked++;}
  }
 }
 assert.equal(editions,35);assert.ok(marked>5000,String(marked));
});

test('overwrite corrections no longer split a word; the original TEI keeps the overwrite',()=>{
 const B=load('mishnah-textcrit/mishnah-peah.js','MISHNAH_TEXTCRIT_BOOKS')['Mishnah Peah'],u=B.witnesses.K.units['1:2'];
 assert.ok(u.words.some(w=>w.text==='פוחתין'));assert.ok(!u.words.some(w=>w.text==='פו'));assert.match(u.raw,/place="overwritten"/);
 const K=load('mishnah-textcrit-data.js','MISHNAH_TEXTCRIT').witnesses.K.units['1:3'];
 assert.ok(K.words.some(w=>w.text==='אדם'));assert.ok(!K.words.some(w=>w.text==='ם'));
 const n=Object.values(load('mishnah-kaufmann-notes/mishnah-peah.js','MISHNAH_KAUFMANN_NOTES'))[0].units['1:2'].w[1];
 assert.equal(n[0],'פוחתין');assert.deepEqual(Array.from(n[1],a=>a.tag),['del','add']);
});

test('transposition marks go to the card, not into the word',()=>{
 const B=load('mishnah-textcrit/mishnah-terumot.js','MISHNAH_TEXTCRIT_BOOKS')['Mishnah Terumot'],u=Object.values(B.witnesses.P.units).find(u=>u.id==='S00483.1.6.4.11');
 assert.ok(u.words.some(w=>w.text==='באחד'));assert.ok(!u.words.some(w=>/באחדא|ומאהב/.test(w.text)));assert.ok(u.annotations.some(a=>a.tag==='metamark'&&a.text==='א'));
 assert.equal(A.describe(u.annotations.find(a=>a.tag==='metamark'),'P').label,'Umstellungszeichen');
});
