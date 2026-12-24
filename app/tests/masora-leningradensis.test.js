'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('../library-masora-data'),bima=require('../masora-index'),own=require('../masora-own'),ownPages=Object.values(own.parts).flatMap(f=>require('../'+f).pages),T=require('../library-masora-translations');
const index=D.withOwn(bima,own),data={[own.manuscript.id]:{pages:ownPages}};
test('masora-own.js ist aus den Lesungen gebaut',()=>{
 const {files}=require('../tools/masora/leningradensis/bauen');
 const f=files();assert.deepEqual(fs.readdirSync(path.join(__dirname,'../masora-own')).map(x=>'masora-own/'+x).sort(),Object.values(own.parts).sort());
 for(const [name,s]of Object.entries(f))assert(fs.readFileSync(path.join(__dirname,'..',name),'utf8')===s,name);
});
test('je Buch eine Datei; ein Kapitel lädt nur sein Buch',()=>{
 assert.deepEqual(own.pages.map(p=>p.id).sort(),ownPages.map(p=>p.id).sort());
 assert.deepEqual(D.ownParts(index,own,D.pageIds(index,{book:'Isaiah',chapter:40})),['Isaiah']);assert.equal(D.ownParts(index,own,null).length,Object.keys(own.parts).length);
 for(const [k,rows]of Object.entries(index.citations))for(const [ms,page]of rows)if(ms===own.manuscript.id)assert.equal(index.pages[page]?.manuscript,ms,k);
});
test('der BIMA-Bestand bleibt unverändert, die eigene Lesung kommt dazu',()=>{
 assert(!bima.manuscripts.some(m=>m.own));assert.equal(index.manuscripts.length,bima.manuscripts.length+1);
 assert.equal(index.counts.pages,bima.counts.pages+own.pages.length);
 for(const [k,rows]of Object.entries(bima.chapters))for(const r of rows)assert(index.chapters[k].includes(r));
});
test('Jesaja 40 hat jetzt Noten, jede mit Vers, Wort und deutscher Fassung',()=>{
 const hits=D.query(index,data,{book:'Isaiah',chapter:40},{manuscript:own.manuscript.id});assert(hits.length>30);
 const all=ownPages.flatMap(p=>p.contexts.map(e=>[p,e]));assert.equal(new Set(all.map(x=>x[1].uuid)).size,own.counts.transcribedMasoraContexts);assert(all.length>18500);
 for(const [book,n]of [['Joshua',24],['Judges',21],['I Samuel',31],['II Samuel',24],['I Kings',22],['II Kings',25],['Isaiah',66],['Jeremiah',52],['Ezekiel',48],['Hosea',14],['Joel',4],['Amos',9],['Obadiah',1],['Jonah',4],['Micah',7],['Nahum',3],['Habakkuk',3],['Zephaniah',3],['Haggai',2],['Zechariah',14],['Malachi',3]])for(let c=1;c<=n;c++)assert(D.query(index,data,{book,chapter:c},{manuscript:own.manuscript.id}).length>5,book+' '+c);
 for(const [p,e]of all){assert.equal(D.locations(p,e).length,1);assert(e.readings[0].de,e.uuid);assert(T.html({readings:e.readings.filter(r=>r.de)},x=>x));for(const r of e.readings)for(const x of r.references||[])assert(D.bibleRef(x.label));}
 const v=D.forVerse(D.query(index,data,{book:'Isaiah',chapter:40,verse:18},{scope:'verse'}),{book:'Isaiah',chapter:40,verse:18}).primary;
 const mm=v.find(h=>h.entry.type==='mm');assert.equal(mm.entry.label,'ואל מי');assert.deepEqual(mm.entry.readings.flatMap(r=>(r.references||[]).map(x=>x.label)),['1Sam 6:20','Isa 40:18','Isa 40:25','Job 5:1']);
});
