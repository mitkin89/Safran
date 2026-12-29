const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const B=require('../bavli-il-view.js');
test('Wortkarte Talmud: Übersetzungsausschnitt mit hervorgehobenem Wort und Auslassung',()=>{
 const row=['אחת שתים שלש ארבע חמש שש','1:Eins|6:sechs|-:und|2,3:zwei drei|4:vier|5:fünf'];
 const at={token:2,from:1,to:4,count:6},x=B.cut(row,at);
 assert.deepEqual(x.de,[{t:'zwei drei',on:true},{t:'vier',on:false}]);assert.ok(x.before&&x.after);
 assert.deepEqual(B.cut(row,{token:0,from:0,to:2,count:6}).de.map(d=>d.t),['Eins','…','zwei drei']);
 assert.equal(B.cut(row,{...at,count:7}),null);assert.equal(B.cut(['אחת',''],{token:0,from:0,to:1,count:1}),null);
});
test('Wortkarte Talmud: Keritot 6a und Jeruschalmi Berakhot 2:9 aus den Zuordnungsdateien',async()=>{
 const w={};globalThis.window=w;const load=(f,get)=>{const s=fs.readFileSync(path.join(__dirname,'..',f),'utf8');vm.runInNewContext(s,{window:globalThis});return Promise.resolve(get());};
 globalThis.Reader={dafLabel:n=>(n>>1)+1+(n%2?'b':'a')};
 const G=await load('yerushalmi-guggenheimer/Berakhot.js',()=>globalThis.GUGGENHEIMER_IL.Berakhot),n=[...G.pages['2:9'][2][0].matchAll(/[א-ת][א-ת\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7'’׳״"]*/gu)].length;
 const e=await B.excerpt(load,'Jerusalem Talmud Berakhot',{address:[1,8,2],token:13,from:9,to:18,count:n});
 assert.equal(e.lang,'en');assert.match(e.de.find(d=>d.on).t,/saffron/);
 assert.equal(await B.excerpt(load,'Jerusalem Talmud Niddah',{address:[1,6,3],token:1,from:0,to:5,count:9}),null);
});
test('Wortkarte Talmud: schließendes Anführungszeichen am Wort verhindert den Satz nicht',()=>{
 const src=fs.readFileSync(path.join(__dirname,'..','library-midrash-rabbah.js'),'utf8'),m=/const bare = (k => [^;]+);/.exec(src);assert.ok(m);
 const bare=new Function('return '+m[1])();assert.equal(bare('והטף"'),bare('והטף'));assert.equal(bare("ר'"),bare('ר'));assert.notEqual(bare('אמ"ר'),bare('אמר'));
 assert.match(src,/targetForms\.some\(f => bare\(f\) === bare\(tokens\[i\]\.key\)\)/);
});
