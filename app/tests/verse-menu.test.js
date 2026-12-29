'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const load=()=>{const c={window:{I18N:{lang:'de',t:(s,...a)=>a.reduce((x,v)=>x.replace('{}',v),s)}},navigator:{clipboard:{writeText:async()=>{}}},setTimeout,document:{documentElement:{classList:{contains:()=>false}}}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../library-verse-menu.js'),'utf8'),c);return c.window;};
function setup(over={}){const w=load(),shown=[];const view={idx:0,group:{title:'Genesis',key:'g'},sections:[{label:'Kapitel 34',path:[33]}],loaded:[],selected:new Set()};
 const host={portraitOf:()=>null,$:()=>null,esc:x=>x,getView:()=>view,versionsOf:()=>[{},{}],commentCount:()=>3,places:()=>0,ctxShow:(e,items)=>shown.push(items),IS_PANE2:false,openDict(){},search(){},searchForm(){},...over};
 return{menu:w.LibraryVerseMenu.create(host),shown,w};}
const row=(sel={})=>({dataset:{l:'20'},querySelector:s=>sel[s]||null}),ev={clientX:1,clientY:1};
test('Vers: Kopf mit Stelle, keine Knöpfe für Aufnahme oder Notiz, wo es keine gibt',()=>{
 const{menu,shown}=setup();menu.show(ev,{row:row(),word:''});const items=shown[0];
 assert.equal(items[0].title,'Genesis 34:20');assert.deepEqual([...items[1].quick.map(q=>q.label)],['Kopieren']);
 const labels=items.filter(i=>i.fn).map(i=>i.label);
 for(const l of['Kommentare','Übersetzungen vergleichen','Zum Quellenblatt','Im zweiten Fenster'])assert(labels.includes(l),l);
 assert(!labels.includes('Orte auf der Karte'));
});
test('Wort: Wortkarte und alle Stellen; im zweiten Fenster kein weiteres Fenster',()=>{
 let asked;const{menu,shown}=setup({IS_PANE2:true,commentCount:()=>0,searchForm:o=>{asked=o;}});
 menu.show(ev,{row:row({'.lab .aud':{click(){}}}),word:'שער',wordEl:{classList:{contains:()=>false}},sameForm:{lemma:'שַׁעַר',code:'HNcbsc'},gloss:'Tor'});
 const items=shown[0];assert.equal(items[0].note,'Tor');assert.equal(items[1].quick[0].label,'Wortkarte');
 items.find(i=>i.label==='Alle Stellen im Tanach').fn();assert.equal(asked.lemma,'שַׁעַר');assert.equal(asked.code,undefined);
 assert(items.some(i=>i.quick?.some(q=>q.label==='Anhören')));assert(!items.some(i=>i.label==='Im zweiten Fenster'||i.label==='Kommentare'));
});
