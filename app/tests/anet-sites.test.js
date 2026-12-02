'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('node:path').resolve(__dirname,'..'),ctx={window:{}};
for(const p of ['anet-data.js','anet-sites.js','tuat-sites.js','map/places.js'])vm.runInNewContext(fs.readFileSync(root+'/'+p,'utf8'),ctx);
const sites=ctx.window.ANET_SITES,docs=ctx.window.ANET_DATA.docs,audit=require('../tools/anet/sites-provenance.json');
test('Every COS identity has explicit mapped or unresolved provenance',()=>{
 assert.deepEqual(Object.keys(sites).sort(),Object.keys(docs).sort());
 for(const [id,rows]of Object.entries(sites)){
  assert(audit.texts[id]);for(const [de,en,lon,lat,sure]of rows){assert(de&&en);assert(lon>=-180&&lon<=180&&lat>=-90&&lat<=90);assert([0,1].includes(sure));assert(audit.texts[id].coordinateSource);}
 }
});
test('Findspots do not follow the places mentioned in a document',()=>{
 assert.match(sites['3.92A'][0][1],/Amarna/); // Jerusalem sender, Amarna archive
 assert.match(sites['2.119C'][0][1],/Nineveh/); // Lachish relief in Nineveh
 assert.match(sites['2.131'][0][1],/Susa/); // Hammurabi stele found at Susa
 assert.match(sites['4.86'][0][1],/Hesi/); // EA 333 not Amarna
 assert.equal(sites['1.132'][0][4],0);
 assert.equal(sites['2.51B'].length,0); // museum number alone is no findspot
});
test('Existing map coordinates remain identical',()=>{
 for(const name of ['Nineveh','Babylon','Jerusalem','Arad','Lachish']){
  const p=ctx.window.BMAP.places.find(p=>p[0]===name);
  for(const rows of Object.values(sites))for(const r of rows)if(r[1]===name)assert.deepEqual([r[2],r[3]],[p[2],p[3]]);
 }
});

test('TUAT has its own findspots without a COS counterpart and records CDLI decisions',()=>{
 const p=require('../tools/anet/tuat-sites-provenance.json');
 assert.match(ctx.window.TUAT_SITES.T0570[0][1],/Assur/);
 assert.equal(p.cdli.matches.T0570.decision,'mapped');
 assert(p.cdli.matches.T1303.decision.includes('conflicting'));
 assert.equal(ctx.window.TUAT_SITES.T1303,undefined);
 for(const [id,rows]of Object.entries(ctx.window.TUAT_SITES)){assert(p.texts[id]);for(const r of rows){assert([0,1].includes(r[4]));assert(Number.isFinite(r[2])&&Number.isFinite(r[3]));}}
});
test('New monuments have real findspots rather than the cities mentioned in them',()=>{
 assert.match(sites['2.113A'][0][1],/Kurkh/);
 assert.match(sites['2.5A'][0][1],/Thebes/);assert.equal(sites['2.5A'][0][4],0);
 assert(sites['2.58'][0][2]<24,'Pyrgi uses an off-map coordinate for the edge arrow');
 assert(sites['2.2B'][0][3]<24,'Gebel Barkal is south of the map extent');
});
test('Completed CDLI coordinates keep known and explicitly doubtful proveniences distinct',()=>{
 const T=ctx.window.TUAT_SITES,p=require('../tools/anet/tuat-sites-provenance.json');
 assert.match(T.T0903[0][1],/Kanesh/);
 assert.match(T.T1149[0][1],/Urkesh/);
 assert.match(T.T2965[0][1],/Borsippa/);
 assert.equal(T.T0891[0][4],1,'Known Larsa provenance');
 assert.equal(T.T2909[0][4],0,'CDLI question mark retained for Larsa');
 assert.equal(p.cdli.matches.T2909.decision,'mapped (uncertain/partial witnesses)');
 assert.equal(T.T1303,undefined,'Conflicting museum-number identities remain unresolved');
});
test('New COS sources distinguish excavation provenance from manuscript representatives',()=>{
 assert.match(sites['1.53'][0][1],/Sehel/);assert.equal(sites['1.53'][0][4],1);
 assert.match(sites['2.123B'][0][1],/Ur/);assert.equal(sites['2.123B'][0][4],1);
 assert.match(sites['1.38'][0][1],/Thebes/);assert.equal(sites['1.38'][0][4],0);
 assert.match(sites['2.119D'][0][1],/Nineveh/);assert.equal(sites['2.119D'][0][4],0);
 assert.match(sites['1.137'][0][1],/Sippar/);assert.equal(sites['1.137'][0][4],0);
 assert.match(sites['3.127'][0][1],/Kalhu/);
});
test('Egyptian Antiquities inventory numbers are never treated as Amarna letter numbers',()=>{
 const T=ctx.window.TUAT_SITES,p=require('../tools/anet/tuat-sites-provenance.json');
 for(const id of ['T2670','T2682','T2713','T2714','T2715','T2718','T2723','T3108']){
  assert.equal(T[id],undefined,id+' has no justified findspot');assert(p.excluded[id].reason.includes('Egyptian Antiquities'));
 }
 assert.match(T.T0189[0][1],/Amarna/,'Actual EA 286 letter stays mapped to its archive');
 assert(sites['1.133'].some(r=>r[1]==='Nineveh')&&sites['1.133'].some(r=>r[1]==='Dilbat'),'COS keeps its multiple manuscript proveniences');
 assert.equal(T.T0797[0][1],'Dilbat','Specific TUAT witness BM 47449 stays in Dilbat');
});
