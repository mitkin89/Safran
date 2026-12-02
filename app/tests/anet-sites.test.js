'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('node:path').resolve(__dirname,'..'),ctx={window:{}};
for(const p of ['anet-data.js','anet-sites.js','map/places.js'])vm.runInNewContext(fs.readFileSync(root+'/'+p,'utf8'),ctx);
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
