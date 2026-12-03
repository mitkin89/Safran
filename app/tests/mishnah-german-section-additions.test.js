'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const interlinear=require('../mishnah-german-interlinear');
const {applyReviewedSpans}=require('../tools/mishnah-german/apply-reviewed-spans.cjs');

test('An explicit section placement preserves the edition, source section and open word boundary',()=>{
 const he=['אחד','שנים'];
 const version={units:{
  '1:1':{he,groups:[{de:'Ein',he:[0],status:'reviewed'}]},
  '1:2':{he:['שלושה'],groups:[
   {de:'Vogel',he:[],status:'reviewed',heRef:'1:1',displayAt:0},
   {de:'Zusatz zum ganzen Abschnitt.',he:[],status:'reviewed',heRef:'1:1',displayAt:null,note:'Der ganze Satz ist ergänzt.'},
   {de:'Zwei',he:[1],status:'reviewed',heRef:'1:1'}
  ]}
 }};
 const projection=interlinear.project(version,'1:1',{'1:1':{he}});
 const groups=interlinear.displayPlan(projection);
 assert.deepEqual(groups.map(g=>g.placement),['aligned','addition','section','aligned']);
 assert.deepEqual(groups.map(g=>g.displayHe),[[0],[0],[],[1]]);
 assert.deepEqual(groups[2].he,[]);
 assert.equal(groups[2].originRef,'1:2');
 assert.equal(groups[2].originGroup,1);
 assert.equal(groups[2].note,'Der ganze Satz ist ergänzt.');
 assert.equal(groups.map(g=>g.de).join(' '),'Ein Vogel Zusatz zum ganzen Abschnitt. Zwei');
});

test('Section placement is allowed only for explained, reviewed German additions',()=>{
 const unit={he:['א'],groups:[{de:'Zusatz',he:[],status:'machine'}],text:'Zusatz'};
 const group={de:'Zusatz',he:[],displayAt:null,note:'Eigens ergänzter Satz.'};
 const apply=g=>applyReviewedSpans(unit,[{startWord:0,groups:[g]}]);
 assert.equal(apply(group)[0].displayAt,null);
 for(const invalid of [{he:[0]},{candidateHe:[0],status:'uncertain'},{status:'uncertain'},{note:' '},{displayAt:false},{displayAt:-1}]){
  assert.throws(()=>apply({...group,...invalid}));
 }
});

test('Whole-section exceptions in Berakhot retain their source-bound explanations',()=>{
 const dir=path.join(__dirname,'../tools/mishnah-german');
 const rows=JSON.parse(fs.readFileSync(path.join(dir,'context-review-berakhot-rest.json'),'utf8'));
 for(const [version,ref,de,targetRef] of [
  ['hoffmann','3:1','vom Gebet','3:1'],
  ['goldschmidt','3:1','VOM GEBETE','3:1'],
  ['hoffmann','6:3','Über Milch, über Käse, über Eier','6:3'],
  ['goldschmidt','5:4','SAGT JEMAND','5:3']
 ]){
  const review=rows.find(r=>r.version===version&&r.ref===ref).wordReview;
  const g=review.groups.find(x=>x.de.startsWith(de));
  assert.equal(g.displayAt,null);
  assert.deepEqual(g.he,[]);
  assert.equal(g.heRef||ref,targetRef);
  assert.ok(g.note.trim());
 }
});

test('Punctuation inside a source-only quotation stays in that passage without a word-card finding',()=>{
 const groups=[
  {de:'Und dein Volk',he:[],status:'reviewed',displayAt:null,originRef:'10:1',originGroup:4},
  {de:'—',he:[],status:'reviewed',originRef:'10:1',originGroup:5},
  {de:'sie sind alle Gerechte',he:[],status:'reviewed',displayAt:null,originRef:'10:1',originGroup:6}
 ];
 const plan=interlinear.displayPlan({he:['א'],groups});
 assert.equal(plan[1].placement,'punctuation');
 assert.equal(plan[1].sectionPunctuation,true);
 assert.deepEqual(plan[1].displayHe,[]);
 for(const different of [{originRef:'10:2'},{originGroup:7}]){
  const disjoint=[groups[0],groups[1],{...groups[2],...different}];
  const punctuation=interlinear.displayPlan({he:['א'],groups:disjoint})[1];
  assert.equal(punctuation.sectionPunctuation,undefined);
  assert.deepEqual(punctuation.displayHe,[0]);
 }
});
