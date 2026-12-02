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
 assert(S.cos['1.120'].missing.length,'A corpus edition alone does not prove a specific manuscript findspot');
 assert(S.cos['1.111'].links.some(x=>x.kind==='findspot'&&x.url==='https://cdli.earth/artifacts/365278'),'A physical Enuma elish witness now proves the representative archive');
 assert(S.tuat.T0797.links.some(x=>x.kind==='findspot'&&x.provenience.includes('Dilbat')));
 const dilbat=S.cos['1.133'].links.find(x=>x.url==='https://cdli.earth/artifacts/365303');
 assert.deepEqual(JSON.parse(JSON.stringify(dilbat.sites)),[[44.5,32.15]],'A Dilbat record does not also prove Nineveh');
});

test('Exact museum witnesses and provenance corrections survive the source build',()=>{
 const C=ctx.window.ANET_SITES;
 for(const id of ['1.91','1.96']){
  assert.equal(C[id][0][1],'Ras Ibn Hani');
  assert(S.cos[id].links.some(x=>x.kind==='findspot'&&x.url.startsWith('https://ochre.lib.uchicago.edu/ochre?uuid=')));
 }
 for(const id of ['3.60','3.61','3.62','3.77']){assert.equal(C[id][0][1],'Aswan');assert.equal(C[id][0][4],0);}
 assert(S.cos['3.66'].links.some(x=>x.kind==='findspot'&&x.url.endsWith('o=308131')),'COS 3.66 is TAD B2.9');
 assert(!S.cos['3.66'].links.some(x=>x.kind==='findspot'&&x.url.endsWith('o=309597')),'TAD B2.8 is a different withdrawal');
 assert.equal(C['3.66'].length,1);assert.equal(C['3.66'][0][1],'Elephantine');
 assert.equal(C['3.74'][0][4],0,'A purchase is not a secure excavation');
 assert(S.cos['1.132'].links.some(x=>x.kind==='findspot'&&x.label.includes('K.3375')),'The Flood Tablet witness is specifically Gilgamesh XI');
 for(const id of ['T0176','T0181','T0183','T0323','T2109'])assert.equal(S.tuat[id].missing.length,0,id+' has an exact RS catalogue source');
});

test('Reviewed evidence never silently covers a different mapped location',()=>{
 const reviewed=require('../tools/anet/reviewed-site-sources.json');
 for(const [kind,entries]of Object.entries(reviewed))for(const [id,links]of Object.entries(entries)){
  const sites=(kind==='cos'?ctx.window.ANET_SITES:ctx.window.TUAT_SITES)[id];assert(sites,id);
  for(const link of links)for(const pos of link.sites||[])assert(sites.some(s=>JSON.stringify(s.slice(2,4))===JSON.stringify(pos)),id+' '+link.url);
 }
});

test('Every source opens through the shared main-process policy',()=>{
 const E=require('../anet-external');
 for(const table of Object.values(S))for(const entry of Object.values(table))for(const l of entry.links)assert(E.allowed(l.url),l.url);
 for(const u of ['http://cdli.earth/artifacts/1','https://collections.louvre.fr.evil.test/','javascript:alert(1)','https://user:pass@cdli.earth/artifacts/1'])assert.equal(E.allowed(u),false,u);
 assert.equal(E.current('https://www.hethport.uni-wuerzburg.de/hetkonk/hetkonk_abfrage.php?c=321'),'https://hethport.net/hetkonk/hetkonk_abfrage.php?c=321');
});


test('ORACC text shortcuts resolve to their actual subprojects',()=>{
 const E=require('../anet-external'),base='https://oracc.museum.upenn.edu';
 for(const [id,project]of [['Q004613','riao/ria5'],['Q004693','riao/ria5'],['Q003455','rinap/rinap1'],['Q006482','rinap/rinap2'],['Q003496','rinap/rinap3'],['Q003710','rinap/rinap5']]){
  const old=base+'/'+project.split('/')[0]+'/'+id+'/html?x=1#l2',expected=base+'/'+project+'/'+id+'/html?x=1#l2';
  assert.equal(E.current(old),expected);assert.equal(E.current(expected),expected);
 }
 for(const path of ['/riao/Q999999/','/rinap/','/nimrud/','/riao/ria5/Q004613/'])assert.equal(E.current(base+path),base+path);
 assert.equal(E.current('https://evil.test/riao/Q004613/'),'https://evil.test/riao/Q004613/');
});
