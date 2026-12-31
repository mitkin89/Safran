'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
test('lemma-de: translators’ usual rendering where the machine gloss is not used by them',()=>{
 const c={window:{}};vm.createContext(c);for(const f of ['oshb-lemmas.js','lemma-de.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),c);
 const D=c.window.LEMMA_DE,L=c.window.OSHB_LEMMAS;
 assert.equal(D['530'][0],'Treue');assert.match(D['571'][0],/^Wahrheit/);
 for(const [k,x] of Object.entries(D)){assert.ok(L[k],k);assert.ok(x[1]<=x[2]&&x[2]>=8,k);assert.ok(!/^[A-Z]/.test(L[k][1]),k+' kein Eigenname');}
 assert.equal(L['530'][2],'Festigkeit'); // oshb-lemmas.js bleibt unverändert
});

test('Wiedergaben: „gehört“ bei שמע ist „hören“, bei היה „gehören“; starke Verben mit Vorsilbe zusammengefasst', () => {
  const w = {}; new Function('window', require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'interlin-ren.js'), 'utf8'))(w);
  const T = (tr, l) => w.INTERLIN_REN.tr[tr][l][0].map(g => g[0]);
  for (const tr of ['Zunz', 'Philippson', 'Goldschmidt']) { assert.ok(T(tr, '8085').includes('hören')); assert.ok(!T(tr, '8085').includes('gehören')); assert.ok(!T(tr, '8085').some(x => /^vern(ahmen|ommen)$/.test(x))); }
  assert.ok(T('Zunz', '1961').includes('gehören'));
});
