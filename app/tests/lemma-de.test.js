'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
test('lemma-de: translators’ usual rendering where the machine gloss is not used by them',()=>{
 const c={window:{}};vm.createContext(c);for(const f of ['oshb-lemmas.js','lemma-de.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),c);
 const D=c.window.LEMMA_DE,L=c.window.OSHB_LEMMAS;
 assert.equal(D['530'][0],'Treue');assert.match(D['571'][0],/^Wahrheit/);
 for(const [k,x] of Object.entries(D)){assert.ok(L[k],k);assert.ok(x[1]<=x[2]&&x[2]>=8,k);assert.ok(!/^[A-Z]/.test(L[k][1]),k+' kein Eigenname');}
 assert.equal(L['530'][2],'Festigkeit'); // oshb-lemmas.js bleibt unverändert
});
