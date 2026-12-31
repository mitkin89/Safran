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
 assert.equal(fs.readFileSync(path.join(root,'place-mentions.js'),'utf8'),M.text(r.data,r.briefe),'node tools/entities/build_mentions.cjs');
 const at=n=>r.data[r.places.findIndex(p=>p[0]===n)]||[[],[]];
 assert.deepEqual(at('Shechem'),[['3.2','3.92B','3.92F','3.92G'],['T0190','T1537','T1538','T1539','T1540','T1542']]);assert.ok(at('Ashkelon')[0].includes('1.32')&&at('Jerusalem')[0].includes('1.32')&&!at('Lachish')[0].includes('3.42C'));
 assert.equal(Object.entries(r.data).filter(([i])=>r.places[i][0]==='Aphek').length,1);
});
test('Briefe aus Amarna: Orte des Themenblatts nennen ihre Briefe in COS und TUAT',()=>{
 const w={};for(const f of ['map/places.js','map/lagen.js','place-mentions.js','anet-data.js','tuat-data.js'])new Function('window',fs.readFileSync(path.join(root,f),'utf8'))(w);
 const L=n=>(w.PLACE_LETTERS[w.BMAP.places.findIndex(p=>p[0]===n)]||[]).map(x=>x[0]);
 assert.deepEqual(L('Acco'),[8,88,245]);assert.deepEqual(L('Shunem'),[250]);assert.deepEqual(L('Arvad'),[101,104,105]);
 for(const k of Object.keys(w.KARTEN_AMARNA)){const i=w.BMAP.places.findIndex(p=>p[0]+'|'+p[2]===k);assert.ok(w.PLACE_LETTERS[i]||w.KARTEN_AMARNA_EA[k],'ohne Brief: '+k);}assert.deepEqual(L('Jerusalem'),[280,286,287,288,289]);assert.ok(L('Lachish').includes(333));
 for(const l of Object.values(w.PLACE_LETTERS))for(const [n,c,t] of l){assert.ok(c||t);if(c)assert.match(w.ANET_DATA.docs[c][0],new RegExp('EA '+n+'\\b'));if(t)assert.match(w.TUAT_DATA.t[t][2],new RegExp('EA '+n+'\\b'));}
 for(const k of Object.keys(w.KARTEN_AMARNA_EA)){const i=w.BMAP.places.findIndex(p=>p[0]+'|'+p[2]===k);assert.ok(i>=0&&w.KARTEN_AMARNA[k]&&!(w.PLACE_LETTERS[i]||[]).some(x=>w.KARTEN_AMARNA_EA[k].split(', ').includes(String(x[0]))),k);}
});
