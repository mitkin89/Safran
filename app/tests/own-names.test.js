const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const load=lang=>{const w={I18N:{lang}};new Function('window',fs.readFileSync(path.join(__dirname,'..','library-own-names.js'),'utf8'))(w);return w.OwnNames;};
test('Urim und Tummim: angezeigter Name und Schlüssel lassen sich ineinander umrechnen',()=>{
 for(const l of ['de','en','he']){const N=load(l);for(const t of ['Urim (KI-Entwurf) on Genesis 12:6','Tummim – Themenkarten (KI-Entwurf)','Rashi on Genesis']){assert.equal(N.real(N.show(t)),t);assert.ok(!N.show(t).includes('KI-Entwurf'));}}
 assert.equal(load('de').show('Urim (KI-Entwurf) on Genesis'),'Urim (KI aus Büchern) on Genesis');assert.equal(load('en').show('Tummim (KI-Entwurf)'),'Tummim (AI, from books)');
});
