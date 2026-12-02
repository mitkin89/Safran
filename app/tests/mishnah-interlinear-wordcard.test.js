'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{}};
for(const file of ['library-mishnah-morph.js','library-mishnah-textcrit.js'])vm.runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8'),context);
const section=context.window.LibraryMishnahMorph.germanInterlinearSection;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const word=issues=>({dataset:{mgiIssues:JSON.stringify(issues)}});
test('word card quotes and escapes every interlinear text field, keeping findings separate from morphology',()=>{
 const attack='<img src=x onerror="alert(1)"> &';
 const html=section(word(['uncertain','unrendered','addition','grouped'].map(kind=>({kind,label:attack,version:attack,de:attack,note:attack,originRef:attack,ref:attack}))),esc);
 assert(html.includes('Deutsche Interlinearzuordnung'));
 for(const label of ['Zuordnung unsicher','Nicht ausdrücklich wiedergegeben','Deutscher Zusatz an dieser Position','Gemeinsame Übersetzung mehrerer Quellwörter'])assert(html.includes(label));
 assert(html.includes('„'+esc(attack)+'“'));
 assert.equal((html.match(/&lt;img/g)||[]).length,20);
 assert(!html.includes('<img'));
 const fallback=section(word([{kind:'uncertain',version:attack}]),esc);assert(fallback.includes(esc(attack)));assert(!fallback.includes('<img'));
 assert(!html.includes('data-mhm-dict'));
});
test('word card ignores malformed containers, kinds and non-string text instead of rendering objects',()=>{
 for(const raw of ['{','null','{}','"text"','1'])assert.equal(section({dataset:{mgiIssues:raw}},esc),'');
 assert.equal(section(word([null,[],1,'text',{}, {kind:'constructor'},{kind:['uncertain']},{kind:'other'}]),esc),'');
 const html=section(word([{kind:'uncertain',label:[],version:{html:'<script>'},de:17,note:false,originRef:null,ref:{}}]),esc);
 assert(html.includes('Zuordnung unsicher'));
 for(const value of ['[object Object]','<script>','„17“','false'])assert(!html.includes(value));
 assert.equal(section(null,esc),'');
});
test('morphology descendants read findings from their marked source word and metadata fallback includes the same section',async()=>{
 const source=word([{kind:'addition',label:'Bleichrode',version:'Berlin 1880',ref:'1:1',originRef:'1:2',de:'Zusatz',note:'Hinweis zur Position, keine Wortübersetzung.'}]);
 const child={dataset:{},closest:selector=>selector==='[data-mgi-issues]'?source:null};
 assert(section(child,esc).includes('Hinweis zur Position, keine Wortübersetzung.'));
 const data={title:'Mishnah Berakhot',witnesses:{K:{name:'Kaufmann',license:'CC BY 4.0',units:{'1:1':{id:'K.1',annotations:[],words:[]}}}}};
 const ui=context.window.LibraryMishnahTextCrit.create({esc,load:async()=>data});await ui.load();
 const preview=ui.metadataPreview({dataset:{...source.dataset,tcMishnah:'K|1:1'}});
 assert(preview.includes(section(source,esc)));
 assert(preview.includes('Deutscher Quellenabschnitt: 1:2'));
});

test('punctuation alone is not a translation finding in word cards',()=>{
 for(const de of ['–','—','„–“','…','; ( )'])for(const kind of ['addition','uncertain','grouped'])assert.equal(section(word([{kind,de,note:'Übersetzerzusatz'}]),esc),'');
 const html=section(word([{kind:'addition',de:'–'},{kind:'addition',de:'(davon)',note:'Echter Zusatz'}]),esc);
 assert(html.includes('Echter Zusatz'));assert(!html.includes('„–“'));
 assert(section(word([{kind:'unrendered',de:'',note:'Nicht ausdrücklich übersetzt'}]),esc).includes('Nicht ausdrücklich übersetzt'));
});
