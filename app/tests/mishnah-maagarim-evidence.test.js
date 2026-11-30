'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),G=require(path.join(ROOT,'tools/mishnah-morph/maagarim.cjs'));
const lex=G.corpusLexicon(ROOT);
const ev=(analyses)=>({analyses,links:[{wordId:1,url:'https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?x'}]});

test('Ma’agarim evidence file holds only Ma’agarim analyses and passage links',()=>{
 const raw=fs.readFileSync(path.join(ROOT,'tools/mishnah-morph/maagarim-moed-evidence.json'),'utf8'),d=JSON.parse(raw);
 assert.ok(d.entries.length>4000);
 assert.doesNotMatch(raw,/accordance/i);
 for(const e of d.entries){assert.match(e.title,/^Mishnah /);assert.match(e.ref,/^\d+:\d+$/);assert.match(e.url,/^https:\/\/maagarim\.hebrew-academy\.org\.il\//);assert.deepEqual(Object.keys(e).sort(),['analyses','ref','title','url','word','wordId']);}
});

test('verb forms take stem and tense from Ma’agarim and person/number from the word',()=>{
 const r=G.apply('נוֹתְנים',[],ev([{lemma:'נתן',lemmaConsonants:'נתן',stem:'q',tense:'r'}]),lex);
 assert.equal(r.change,'filled');assert.deepEqual(r.analyses.map(a=>a.morph),['HVqrmpa']);
 const p=G.apply('שֶהֶחְשִיך',[],ev([{lemma:'חשׁך',lemmaConsonants:'חשך',stem:'h',tense:'p'}]),lex);
 assert.deepEqual(p.analyses.map(a=>[a.lemma,a.morph]),[['ש/חשך','HTr/Vhp3ms']]);
 const t=G.apply('מִסְתַפג',[],ev([{lemma:'ספג',lemmaConsonants:'ספג',stem:'t',tense:'r'}]),lex);
 assert.deepEqual(t.analyses.map(a=>a.morph),['HVtrmsa']);
 const l=G.apply('שֶירְצוּ',[],ev([{lemma:'רצי',lemmaConsonants:'רצי',stem:'q',tense:'i'}]),lex);
 assert.deepEqual(l.analyses.map(a=>[a.lemma,a.morph]),[['ש/רצה','HTr/Vqi3mp']]);
});

test('agreeing Safran candidates are kept, disagreeing ones give way',()=>{
 const ours=[{lemma:'נכנס',morph:'HVNrmsa'},{lemma:'כנס',morph:'HVNp3ms'}].map(a=>({...a,lemma:'כנס'}));
 const r=G.apply('נִכנס',ours,ev([{lemma:'כנס',lemmaConsonants:'כנס',stem:'N',tense:'p'}]),lex);
 assert.equal(r.change,'narrowed');assert.deepEqual(r.analyses.map(a=>a.morph),['HVNp3ms']);assert.ok(r.analyses[0].rules.includes('maagarim'));
 const k=G.apply('כֶלִי',[{lemma:'כ/ל',morph:'HR/R/Sp1cs'}],ev([{lemma:'כְּלִי',lemmaConsonants:'כלי'}]),lex);
 assert.equal(k.change,'replaced');assert.deepEqual(k.analyses.map(a=>[a.lemma,a.morph]),[['כלי','HNcmsa']]);
 const c=G.apply('וְהֵן',[],ev([{lemma:'הֵן',lemmaConsonants:'הן',gloss:'כינוי לנסתרות'}]),lex);
 assert.ok(c.analyses.every(a=>a.lemma.startsWith('ו/')));
});

test('abbreviations are not matched to Ma’agarim lemmas',()=>{
 assert.equal(G.apply("אָמַ'",[],ev([{lemma:'אִם',lemmaConsonants:'אם'}]),lex),null);
});

test('image reading data carries the Ma’agarim analyses with links',()=>{
 const d=require(path.join(ROOT,'mishnah-kaufmann-image/shabbat.js'));
 assert.ok(d.rules.maagarim?.label);
 const f=d.forms.filter(f=>f.analyses.some(a=>a.maagarim));assert.ok(f.length>500);
 for(const x of f)for(const a of x.analyses)if(a.maagarim)for(const l of a.maagarim.links)assert.match(l.url,/^https:\/\/maagarim\.hebrew-academy\.org\.il\//);
});

test('Ma’agarim evidence for a word form reaches its other passages only when consistent and never overrides',()=>{
 const E=G.loadEvidence();
 // a form looked up at two passages with the same result
 const counts=new Map();for(const e of E.doc.entries){const k=e.word;counts.set(k,(counts.get(k)||0)+1);}
 const e=E.doc.entries.find(x=>counts.get(x.word)>=2&&E.get('Mishnah Nowhere','99:99',x.word));
 assert.ok(e);const ev2=E.get('Mishnah Nowhere','99:99',e.word);assert.equal(ev2.scope,'form');
 assert.equal(G.apply(e.word,[{lemma:'xxx',morph:'HNcmsa'}],ev2,lex),null);
 const d=require(path.join(ROOT,'mishnah-kaufmann-image/sheviit.js'));
 assert.ok(d.forms.some(f=>f.analyses.some(a=>a.maagarim?.scope==='form')));
});

test('Krauss loanwords fill words only where the article cites the passage',()=>{
 const K=require(path.join(ROOT,'tools/mishnah-morph/krauss-loanwords.cjs')),k=K.load(ROOT);
 const x=k.find('Kilayim 1:3','הַתּוּרְמוֹס');assert.equal(x.head,'תורמוס');assert.equal(x.gender,'m');
 assert.deepEqual(K.analyses('הַתּוּרְמוֹס',x,lex).map(a=>[a.lemma,a.morph]),[['ה/תורמוס','HTd/Ncmsa']]);
 assert.equal(k.find('Peah 1:1','הַתּוּרְמוֹס'),null);
 const d=require(path.join(ROOT,'mishnah-kaufmann-image/kilayim.js'));
 const f=d.forms.find(f=>f.analyses.some(a=>a.method==='krauss-passage'&&a.lemma.endsWith('תורמוס')));
 assert.ok(f);assert.equal(f.analyses[0].loanword.source,'Krauss');assert.ok(d.rules['krauss-passage']);
});
