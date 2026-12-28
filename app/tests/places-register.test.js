'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
test('place register: every findspot belongs to exactly one place; biblical places only by equal name',()=>{
 const P=JSON.parse(fs.readFileSync(path.join(root,'tools/entities/places.json'),'utf8')).places;
 const c={window:{}};vm.createContext(c);for(const f of ['anet-sites.js','tuat-sites.js','inscr-data.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c);
 const seen=new Map();for(const [id,p] of Object.entries(P)){assert.match(id,/^[a-z0-9-]+$/);assert.ok(p.name&&Number.isFinite(p.lon)&&Number.isFinite(p.lat));
  for(const f of ['cos','tuat','inscr'])for(const k of p[f]||[]){const key=f+':'+k;const s=seen.get(key)||new Set();s.add(id);seen.set(key,s);}
  assert.ok((p.bible||[]).length<=1,id+': biblische Orte werden nicht zusammengelegt');}
 for(const k of Object.keys(c.window.ANET_SITES))if(c.window.ANET_SITES[k].length)assert.ok(seen.has('cos:'+k),'COS '+k);
 for(const k of Object.keys(c.window.TUAT_SITES))if(c.window.TUAT_SITES[k].length)assert.ok(seen.has('tuat:'+k),'TUAT '+k);
 for(const [k,x] of Object.entries(c.window.INSCR_DATA.ins))if(x.g)assert.equal(seen.get('inscr:'+k)?.size,1,k);
 assert.ok(P.jerusalem.bible.includes('Jerusalem')&&P.jerusalem.inscr.includes('CIIP 1'));
 assert.ok(P.dibon.cos.includes('2.23'));
});
test('place-texts.js for the map: biblical place index -> finds, e.g. Lachish letters',()=>{
 const c={window:{}};vm.createContext(c);for(const f of ['map/places.js','place-texts.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c);
 const B=c.window.BMAP.places,P=c.window.PLACE_TEXTS;
 for(const i of Object.keys(P))assert.ok(B[+i],i);
 const li=B.findIndex(p=>p[0]==='Lachish');assert.ok(P[li]&&P[li][0].includes('3.42A'),'Lachish');assert.ok(P[li][1].includes('T0212'),'TUAT-Text mit dem Fundort seiner COS-Entsprechung');
});
test('place-mentions.js: up to date, every register keyword assigned, never repeats a find',()=>{
 const M=require('../tools/entities/build_mentions.cjs'),r=M.build();assert.deepEqual(r.fehlt,[]);
 assert.equal(fs.readFileSync(path.join(root,'place-mentions.js'),'utf8'),M.text(r.data),'node tools/entities/build_mentions.cjs');
 const at=n=>r.data[r.places.findIndex(p=>p[0]===n)]||[[],[]];
 assert.deepEqual(at('Shechem'),[['3.92B','3.92F','3.92G'],['T0190','T1537','T1538','T1539','T1540','T1542']]);assert.ok(at('Ashkelon')[0].includes('1.32')&&at('Jerusalem')[0].includes('1.32')&&!at('Lachish')[0].includes('3.42C'));
 assert.equal(Object.entries(r.data).filter(([i])=>r.places[i][0]==='Aphek').length,1);
});
