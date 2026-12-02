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
