'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('node:path').resolve(__dirname,'..'),ctx={window:{}};
for(const p of ['onomasticon-data.js','library-onomasticon.js'])vm.runInNewContext(fs.readFileSync(root+'/'+p,'utf8'),ctx);
const O=ctx.window.ONOMASTICON,L=ctx.window.LibraryOnomasticon;
test('Daten: Fundstücke mit Objektart, Fundort und Literatur; Koordinaten nur für bekannte Orte',()=>{
  assert.ok(Object.keys(O.art).length>500&&Object.keys(O.names).length>500);
  for(const a of Object.values(O.art)){assert.equal(a.length,4);assert.ok(a[1]&&a[3]);}
  for(const [s,g] of Object.entries(O.sites)){assert.ok(Number.isFinite(g[0])&&Number.isFinite(g[1]),s);}
});
test('Biblische Namen finden ihre Belege, auch in der Schreibweise -יה/-יהו',()=>{
  assert.ok(L.lookup('גְּמַרְיָ֫הוּ').length>=1,'Gemarjahu');
  assert.ok(L.lookup('חִזְקִיָּהוּ').length>=1,'Hiskijahu');
  assert.ok(L.lookup('יְשַׁעְיָה').some(x=>x.variant),'Jeschaja → ישעיהו als Schreibvariante');
  assert.equal(L.lookup('אֱלִיעֶ֫זֶר').length,0,'Eliezer wird nicht mit Eleasar verwechselt');
});
