'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{}},root=require('node:path').resolve(__dirname,'..');
for(const f of ['anet-sites.js','tuat-sites.js','anet-site-sources.js'])vm.runInNewContext(fs.readFileSync(root+'/'+f,'utf8'),ctx);
const S=ctx.window.ANET_SITE_SOURCES;
test('Every displayed geographic claim has a source record and explicit missing evidence',()=>{
 for(const [kind,places]of [['cos',ctx.window.ANET_SITES],['tuat',ctx.window.TUAT_SITES]])for(const [id,rows]of Object.entries(places)){
  const entry=S[kind][id];assert(entry,id);for(const r of rows){const pos=JSON.stringify(r.slice(2,4));
   assert(entry.links.some(l=>l.kind==='coordinates'&&l.sites.some(s=>JSON.stringify(s)===pos)),id+' coordinate reference');
   const proven=entry.links.some(l=>l.kind==='findspot'&&l.sites.some(s=>JSON.stringify(s)===pos));
   assert.equal(entry.missing.some(s=>JSON.stringify(s)===pos),!proven,id+' incomplete evidence is transparent');
  }
  for(const l of entry.links){assert(l.label);assert.match(l.url,/^https:\/\//);if(l.kind==='findspot'){assert(l.sites.length);assert(!/^https:\/\/[^/]+\/$/.test(l.url),'No website home page counts as an object source');assert(!/wikidata|openbible/.test(l.url),'Coordinates are not object provenance');}}
 }
});
test('Specific museum records and source categories remain separate',()=>{
 assert(S.cos['2.155'].links.some(x=>x.kind==='findspot'&&x.url.includes('cl010124631')));
 assert(S.cos['2.23'].links.some(x=>x.url.includes('cl010120339')));
 assert(S.cos['1.111'].missing.length,'A corpus edition alone does not prove a specific manuscript findspot');
 assert(S.tuat.T0797.links.some(x=>x.kind==='findspot'&&x.provenience.includes('Dilbat')));
 const dilbat=S.cos['1.133'].links.find(x=>x.url==='https://cdli.earth/artifacts/365303');
 assert.deepEqual(JSON.parse(JSON.stringify(dilbat.sites)),[[44.5,32.15]],'A Dilbat record does not also prove Nineveh');
});

test('Every source opens through the shared main-process policy',()=>{
 const E=require('../anet-external');
 for(const table of Object.values(S))for(const entry of Object.values(table))for(const l of entry.links)assert(E.allowed(l.url),l.url);
 for(const u of ['http://cdli.earth/artifacts/1','https://collections.louvre.fr.evil.test/','javascript:alert(1)','https://user:pass@cdli.earth/artifacts/1'])assert.equal(E.allowed(u),false,u);
 assert.equal(E.current('https://www.hethport.uni-wuerzburg.de/hetkonk/hetkonk_abfrage.php?c=321'),'https://hethport.net/hetkonk/hetkonk_abfrage.php?c=321');
});
