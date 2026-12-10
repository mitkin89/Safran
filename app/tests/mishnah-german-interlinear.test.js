'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const M=require('../mishnah-german-interlinear');
const ROOT=path.join(__dirname,'..'),w={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'mishnah-german-catalog.js'),'utf8'),w);const catalog=w.window.MISHNAH_GERMAN_CATALOG;
test('German word links reject another Kaufmann word order or tokenization, allowing pointing only',()=>{
 assert(M.compatible(['מאמתי','קורין'],[{text:'מֵאֵמָּתַי'},{text:'קוֹרִין'}]));
 assert(!M.compatible(['מאמתי','קורין'],['קורין','מאמתי']));assert(!M.compatible(['מאמתי','קורין'],['מאמתי קורין']));assert(!M.compatible(['מאמתי'],['מאימתי']));
});
test('Shared German phrases have one leading cell and continuation cells',()=>{
 const u={groups:[{de:'Von welcher Zeit ab',he:[0,1],status:'reviewed'},{de:'offen',he:[],status:'uncertain'}]};
 assert.equal(M.plan(u,[0]).lead.length,1);assert.equal(M.plan(u,[1]).lead.length,0);assert.equal(M.plan(u,[1]).continuation.length,1);assert.equal(M.plan(u,[2]).lead.length,0);
});

test('Bava Kamma 1:1 keeps the Mischnajot additions with their comparison clauses',()=>{
 const title='Mishnah Bava Kamma',ctx={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),ctx);
 const version=ctx.window.MISHNAH_GERMAN_BOOKS[title].versions.hoffmann;
 const unit=M.project(version,'1:1'),groups=M.displayPlan(unit);
 const subjects=groups.filter(g=>g.de.toLowerCase()==='die eigentümlichkeit');
 assert.deepEqual(Array.from(subjects,g=>g.displayHe[0]),[7,11,15,28]);
 assert(subjects.every(g=>g.he.length===0&&g.placement==='addition'));
 const first=subjects[0],negation=groups.find(g=>g.de==='nicht');
 assert.equal(unit.he[first.displayHe[0]],'לא');
 assert.equal(negation.he[0],first.displayHe[0]);
 assert.deepEqual(Array.from(groups.filter(g=>g.displayHe.includes(6)),g=>g.de),['und durch den Brand.']);
});

test('Inline placement preserves all German words without turning additions or candidates into confirmed links',()=>{
 const u={he:['א','ב','ג'],groups:[
  {de:'Voranstellung',he:[],status:'reviewed'},
  {de:'erste Entsprechung',he:[0],status:'reviewed',originRef:'1:2',originGroup:3},
  {de:'erklärender Zusatz',he:[],status:'reviewed',note:'Nur Positionsanschluss'},
  {de:'abweichendes Wort',he:[],candidateHe:[2],status:'uncertain',note:'Andere Lesart'},
  {de:'Schluss',he:[1],status:'reviewed'}]};
 const before=JSON.stringify(u),p=M.displayPlan(u);
 assert.equal(p.length,u.groups.length);assert.equal(p.map(g=>g.de).join(' '),u.groups.map(g=>g.de).join(' '));
 assert.deepEqual(p[0].displayHe,[0]);assert.equal(p[0].placement,'addition');assert.deepEqual(p[0].he,[]);
 assert.deepEqual(p[2].displayHe,[0]);assert.equal(p[2].placement,'addition');assert.deepEqual(p[2].he,[]);
 assert.deepEqual(p[3].displayHe,[2]);assert.equal(p[3].placement,'candidate');assert.deepEqual(p[3].he,[]);
 assert.equal(p[1].originRef,'1:2');assert.equal(p[1].originGroup,3);
 assert.equal(JSON.stringify(u),before,'Display positioning never changes source links or word boundaries');
});
test('All 63 tractates retain German wording, source hashes and valid Kaufmann anchors',()=>{
 let units=0,reviewed=0,gold=0;
 const reviewDir=path.join(ROOT,'tools/mishnah-german');
 const partial=require('../tools/mishnah-german/reviewed-spans-tahorot.json');
 const approved=new Set(['reviewed-prefixes.json',...fs.readdirSync(reviewDir).filter(f=>/^context-review-.*\.json$/.test(f))].flatMap(f=>JSON.parse(fs.readFileSync(path.join(reviewDir,f),'utf8'))).map(r=>[r.title,r.version,r.ref].join('|')));
 const partialUnits=new Map(partial.units.map(r=>[[r.title,r.version,r.ref].join('|'),r]));
 assert.equal(Object.keys(catalog).length,63);
 for(const [title,item] of Object.entries(catalog)){
  const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,item.file),'utf8'),s);const b=s.window.MISHNAH_GERMAN_BOOKS[title];
  assert(b.witnessSha256);assert(b.versions.hoffmann);if(b.versions.goldschmidt)gold++;
  for(const [key,v] of Object.entries(b.versions)){
   const doc=JSON.parse(fs.readFileSync(path.join(ROOT,'bundled',v.rel),'utf8'));
   assert.equal(crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'),v.textHash);
   for(const [ref,u] of Object.entries(v.units)){
    assert.equal(u.groups.map(g=>g.de).join(' '),u.text,title+' '+key+' '+ref);
    const id=[title,key,ref].join('|'),spans=partialUnits.get(id)?.spans||[];
    const reviewedWords=new Map();
    if(u.wordReview&&spans.length)assert.doesNotThrow(()=>require('../tools/mishnah-german/apply-reviewed-spans.cjs').applyReviewedSpans(u,spans));
    for(const span of u.wordReview?[]:spans){
     let at=span.startWord;
     for(const g of span.groups){
      reviewedWords.set(at,{...g,status:g.status||'reviewed',confidence:g.status==='uncertain'?0:1,wordReviewed:true});
      at+=g.de.split(' ').length;
     }
    }
    let at=0;
    for(const g of u.groups){
     assert(['reviewed','machine','uncertain'].includes(g.status));
     const he=g.heRef&&g.heRef!==ref?b.crossUnitSources?.[g.heRef]?.he:u.he;
     assert(g.he.every(i=>Number.isInteger(i)&&i>=0&&i<he.length));
     assert.equal(new Set(g.he).size,g.he.length);
     if(reviewedWords.has(at)){
      assert.deepEqual(JSON.parse(JSON.stringify(g)),reviewedWords.get(at),id+' at German word '+at);
      reviewedWords.delete(at);
     }else{
      assert(!g.wordReviewed,id+' has an undocumented partial review');
      if(g.status==='reviewed')assert(approved.has(id),'Reviewed group needs a source review record');
     }
     if(g.status==='reviewed')reviewed++;
     at+=g.de.split(' ').length;
    }
    assert.equal(reviewedWords.size,0,'Every partial review must be visible in '+id);
    units++;
   }
  }
 }
 assert.equal(gold,63);assert.equal(units,8195);assert(reviewed>10);
});
test('Keritot 4 preserves the German chapter across a gap in the image-pointed Kaufmann transcription',()=>{
 const title='Mishnah Keritot',env={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),env);
 const book=env.window.MISHNAH_GERMAN_BOOKS[title];
 for(const [edition,version]of Object.entries(book.versions)){
  const lost=Object.entries(version.units).filter(([ref])=>ref.startsWith('4:'));
  assert.equal(lost.length,edition==='hoffmann'?3:2);
  for(const [ref,source]of lost){
   assert.equal(source.he.length,0);
   assert.match(source.wordReview.note,/3:7/);
   assert.match(source.wordReview.note,/5:2/);
   for(const g of source.groups){
    assert(['3:7','5:2'].includes(g.heRef));
    assert.equal(g.he.length,0);
    assert.equal(g.candidateHe?.length||0,0);
    if(/[\p{L}\p{N}]/u.test(g.de))assert.equal(g.status,'uncertain');
   }
   const rendered=['3:7','5:2'].flatMap(target=>M.displayPlan(M.project(version,target,book.crossUnitSources)))
    .filter(g=>g.originRef===ref).sort((a,b)=>a.originGroup-b.originGroup);
   assert.equal(rendered.map(g=>g.de).join(' '),source.text);
   assert(rendered.every(g=>['unresolved','punctuation'].includes(g.placement)));
  }
 }
});

test('Changed or unavailable local German text never inherits the saved word links',async()=>{
 const title='Mishnah Berakhot',version={rel:'own/test.json',versionTitle:'German source',textHash:'expected',units:{}};
 const old=global.MISHNAH_GERMAN_CATALOG;global.MISHNAH_GERMAN_CATALOG={[title]:{file:'test.js',versions:{hoffmann:version}}};
 let current={versionTitle:'German source',textHash:'changed'};
 try{
  const ui=M.create({$:()=>({addEventListener(){}}),esc:String,getView:()=>null,load:async()=>({versions:{hoffmann:version}}),readTranslation:async()=>current});
  assert.deepEqual((await ui.load(title)).versions,{});
  current={versionTitle:'German source',textHash:'expected'};assert.equal((await ui.load(title)).versions.hoffmann.rel,'own/test.json');
  current=null;assert.deepEqual((await ui.load(title)).versions,{});
 }finally{global.MISHNAH_GERMAN_CATALOG=old;}
});

test('Berakhot chapter 1 context review is source-bound and does not erase legal/textual variants',()=>{
 const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog['Mishnah Berakhot'].file),'utf8'),s);const b=s.window.MISHNAH_GERMAN_BOOKS['Mishnah Berakhot'];
 const reviews=JSON.parse(fs.readFileSync(path.join(ROOT,'tools/mishnah-german/context-review-berakhot-1.json'),'utf8'));assert.equal(reviews.length,10);
 const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
 for(const r of reviews){const u=b.versions[r.version].units[r.ref];assert(u.contextReview);assert.equal(hash(JSON.stringify(u.he)),r.sourceHashes.heWordsSha256);assert.equal(hash(u.text),r.sourceHashes.germanMainTextSha256);assert.equal(u.groups.map(g=>g.de).join(' '),u.text);assert(u.groups.every(g=>g.status==='reviewed'||g.status==='uncertain'));}
 for(const version of ['hoffmann','goldschmidt']){
  const u=b.versions[version].units['1:1'];assert.equal(u.he[46],'מותרין');
  const conflict=u.groups.find(g=>g.de.toLowerCase().startsWith('verpflichtet'));assert(conflict);assert.equal(conflict.status,'uncertain');assert.equal(conflict.he.length,0);assert.deepEqual(Array.from(conflict.candidateHe),[46]);assert.match(conflict.note,/Erlaubnis/);
  const end=b.versions[version].units['1:5'];assert.deepEqual(Array.from(end.he.slice(55)),['העולם','הבא']);assert(end.contextReview.unrenderedHebrew.some(x=>x.he.join(',')==='55,56'&&x.kind==='marginal-addition'));
  assert(!end.groups.some(g=>g.he.includes(55)||g.he.includes(56)),'No invented German counterpart for Kaufmann addition');
 }
 const split=b.versions.hoffmann.units['1:2'];assert(split.groups.some(g=>g.de==='Elieser'&&g.he.join(',')==='10,11'));
 const kings=b.versions.goldschmidt.units['1:2'];assert.equal(kings.groups.find(g=>g.de==='KÖNIGE').he.join(','),'28');assert(kings.contextReview.unrenderedHebrew.some(x=>x.he.join(',')==='27'));
 const closing=b.versions.goldschmidt.units['1:4'];
 const clause=closing.groups.slice(closing.groups.findIndex(g=>g.de==='DARF'&&g.he.includes(28)));
 assert.equal(clause.slice(0,5).map(g=>g.de).join(' '),'DARF MAN SIE NICHT FORTLASSEN,');
 assert.equal(clause[0].he.join(','),'28');
 assert.equal(clause.find(g=>g.de==='NICHT').he.join(','),'27');
 const raw={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'mishnah-textcrit-data.js'),'utf8'),raw);const original=raw.window.MISHNAH_TEXTCRIT.witnesses.K.units['1:5'];assert(original.annotations.some(a=>a.tag==='add'&&a.attrs.place==='margin-right'&&a.text==='העולם הבא'));
});

test('Numbering differences project only explicitly bound groups and preserve the original source unit',()=>{
 const v={units:{'4:5':{he:['א'],text:'eigener Text nächste Passage',groups:[{de:'eigener Text',he:[0]},{de:'nächste Passage',heRef:'4:6',he:[1]}],contextReview:{unrenderedHebrew:[]}}}};
 const before=JSON.stringify(v);
 assert.equal(M.project(v,'4:6'),null,'No inferred foreign anchors');
 const sources={'4:6':{he:['ב','ג']}};
 assert.equal(M.project(v,'4:5',sources).groups.map(g=>g.de).join(' '),'eigener Text');
 const projected=M.project(v,'4:6',sources);assert.equal(projected.groups[0].de,'nächste Passage');assert.equal(projected.text,'nächste Passage');assert.equal(projected.groups[0].originRef,'4:5');assert.equal(projected.he[1],'ג');assert(projected.contextReview);
 assert.equal(JSON.stringify(v),before,'Projection never rewrites German or Kaufmann source');
});

for(const [seder,scope]of Object.entries(require('./fixtures/mishnah-german-sedarim.cjs')))test('The pinned reviewed '+scope.name+' German scope retains source-bound context reviews',()=>{
 const raw={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'mishnah-textcrit-catalog.js'),'utf8'),raw);
 const dir=path.join(ROOT,'tools/mishnah-german'),reviews=new Map();
 for(const f of ['reviewed-prefixes.json',...fs.readdirSync(dir).filter(f=>/^context-review-.*\.json$/.test(f)).sort()])for(const r of JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')))if(r.fullUnit)reviews.set([r.title,r.version,r.ref].join('|'),r);
 let units=0,words=0,tractates=0;
 const unitsByEdition={};
 for(const [title,tc]of Object.entries(raw.window.MISHNAH_TEXTCRIT_CATALOG).filter(([,v])=>v.coordinate[0]===Number(seder))){
  tractates++;assert(scope.titles.includes(title),'Unexpected tractate '+title);const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),s);const b=s.window.MISHNAH_GERMAN_BOOKS[title];
  const kw={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,tc.file),'utf8'),kw);const witness=(kw.window.MISHNAH_TEXTCRIT||kw.window.MISHNAH_TEXTCRIT_BOOKS[title]).witnesses.K,k=witness.units;
  assert.equal(b.witnessSha256,witness.sha256,title+' authoritative Kaufmann encoding');
  if(scope.wordReviewed)assert.deepEqual(Object.keys(b.versions).sort(),['goldschmidt','hoffmann']);
  for(const [version,v]of Object.entries(b.versions)){
   const seen=new Set(),targets=new Set([...Object.keys(k),...Object.keys(v.units),...Object.keys(b.crossUnitSources||{})]);
   for(const target of targets){
    const projected=M.project(v,target,b.crossUnitSources);assert(projected,title+' '+target+' Kaufmann unit needs a source review binding');
    if(scope.wordReviewed){
     assert.equal(projected.wordReviewed,true,title+' '+version+' '+target+' projected word review');
     assert.deepEqual(Array.from(projected.he),Array.from(k[target]?.words||[],word=>word.text),'exact Kaufmann target '+title+' '+target);
    }
    for(const g of projected.groups){
     const id=g.originRef+'|'+g.originGroup,source=v.units[g.originRef].groups[g.originGroup];
     assert(!seen.has(id),'Duplicate German source group');seen.add(id);
     assert.equal(g.de,source.de);assert.equal(source.heRef||g.originRef,target);
     if(scope.wordReviewed)assert.equal(g.wordReviewed,true,'Group status belongs to '+id);
    }
    const accounted=new Set([...projected.groups,...projected.contextReview?.unrenderedHebrew||[]].flatMap(g=>[...g.he,...g.candidateHe||[]]));
    projected.he.forEach((_,i)=>assert(accounted.has(i),title+' '+target+' Kaufmann word '+i+' needs a link, candidate or explicit context finding'));
   }
   assert.equal(seen.size,Object.values(v.units).reduce((n,u)=>n+u.groups.length,0),'Every German group displayed exactly once');
  }
  for(const [version,v]of Object.entries(b.versions))for(const [ref,u]of Object.entries(v.units)){
   const key=[title,version,ref].join('|'),r=reviews.get(key);assert(r,'Missing source review '+key);assert(u.contextReview,'Review not applied '+key);const alignment=r.wordReview||r;
   if(scope.wordReviewed){
    assert(r.wordReview&&u.wordReview,key+' missing source-bound word review');
    const hash=text=>crypto.createHash('sha256').update(text).digest('hex');
    assert.equal(r.wordReview.editionTextHash,v.textHash,key);
    assert.equal(r.wordReview.witnessSha256,witness.sha256,key);
    assert.equal(u.wordReview.editionTextHash,v.textHash,key);
    assert.equal(u.wordReview.witnessSha256,witness.sha256,key);
    assert.equal(r.sourceHashes.heWordsSha256,hash(JSON.stringify(u.he)),key);
    assert.equal(r.sourceHashes.germanMainTextSha256,hash(u.text),key);
    assert.equal(JSON.stringify(u.wordReview.sourceHashes),JSON.stringify(r.sourceHashes),key);
    assert.equal(JSON.stringify(u.wordReview.unrenderedHebrew),JSON.stringify(r.wordReview.unrenderedHebrew),key);
    for(const g of alignment.groups){
     if(g.he.length!==1&&/[\p{L}\p{N}]/u.test(g.de))assert(g.note?.trim(),key+' '+g.de);
     if(g.status==='uncertain'){assert.equal(g.he.length,0,key);assert(g.note?.trim(),key);}
    }
   }
   assert.equal(u.status,r.wordReview?'word-reviewed':'context-reviewed');
   assert.equal(u.groups.length,alignment.groups.length,key+' keeps reviewed group boundaries');
   u.groups.forEach((g,i)=>{const expected=alignment.groups[i];assert.equal(g.de,expected.de);assert.equal(g.status,expected.status||'reviewed');assert.equal(g.he.join(','),expected.he.join(','));assert.equal(g.heRef,expected.heRef);assert.equal(g.note,expected.note);assert.deepEqual(Array.from(g.candidateHe||[]),expected.candidateHe||[]);});
   const projected=M.project(v,ref,b.crossUnitSources);assert(projected?.contextReview,key+' remains reviewed after display projection');
   unitsByEdition[version]=(unitsByEdition[version]||0)+1;units++;words+=u.text.split(/\s+/).length;
  }
 }
 if(scope.unitsByEdition)assert.deepEqual(unitsByEdition,scope.unitsByEdition);
 assert.equal(tractates,scope.titles.length);assert.equal(units,scope.units);assert.equal(words,scope.words);
});

test('Cross-unit omissions remain visible even without a German word group',()=>{
 const v={units:{'1:1':{he:['א'],groups:[],contextReview:{unrenderedHebrew:[{heRef:'1:2',he:[0],reason:'Zusatz nur im Kaufmann-Text'}]}}}};
 const u=M.project(v,'1:2',{'1:2':{he:['ב']}});assert(u.contextReview);assert.equal(u.contextReview.unrenderedHebrew[0].reason,'Zusatz nur im Kaufmann-Text');assert.equal(u.text,'');
});

test('A differently numbered German source with no own K unit uses only explicit foreign targets',()=>{
 const v={units:{'14:5':{he:[],text:'anderer Quellabschnitt',groups:[{de:'anderer Quellabschnitt',heRef:'14:4',he:[1]}],contextReview:{unrenderedHebrew:[]}}}};
 const saved=JSON.stringify(v),sources={'14:4':{he:['א','ב']}};
 assert.equal(M.project(v,'14:4'),null,'No guessed primary Hebrew words');
 const target=M.project(v,'14:4',sources);assert.equal(target.text,'anderer Quellabschnitt');assert.equal(target.groups[0].originRef,'14:5');assert.equal(target.he[1],'ב');
 assert.equal(M.project(v,'14:5',sources).groups.length,0,'No duplicate text at the absent primary section');assert.equal(JSON.stringify(v),saved,'Empty original primary binding preserved');
});

test('Absent K sections show unresolved source text but no empty warning after explicit projection',()=>{
 const title='Mishnah Yevamot',previousCatalog=global.MISHNAH_GERMAN_CATALOG,previousDocument=global.document;
 global.MISHNAH_GERMAN_CATALOG={[title]:{versions:{hoffmann:{label:'Mischnajot'}}}};
 global.document={createElement:()=>({})};
 try{
  const ui=M.create({$:()=>({addEventListener(){}}),esc:String,getView:()=>null});
  const appended=[],txt={append:n=>appended.push(n)},v={label:'Mischnajot',units:{'14:5':{he:[],text:'verschobener Text',groups:[{de:'verschobener Text',heRef:'14:4',he:[0]}]}}};
  const data={witnessSha256:'source',versions:{hoffmann:v},crossUnitSources:{'14:4':{he:['א']}}};
  ui.decorate(txt,title,'14:5',null,data,'source');assert.equal(appended.length,0,'No empty missing-word notice for text displayed at the explicit target');
  v.units['14:5'].groups=[{de:'noch unaufgelöst',he:[],status:'uncertain'}];
  ui.decorate(txt,title,'14:5',null,data,'source');assert.equal(appended.length,1);assert.match(appended[0].textContent,/noch unaufgelöst/,'Unresolved text is retained, not hidden');
 }finally{global.MISHNAH_GERMAN_CATALOG=previousCatalog;global.document=previousDocument;}
});

test('standalone German punctuation stays inline without an addition or uncertainty marker',()=>{
 const unit={he:['בערבים'],groups:[{de:'am Abend',he:[0],status:'reviewed'},{de:'–',he:[],status:'reviewed'},{de:'…',he:[],status:'uncertain'},{de:'(davon)',he:[],status:'reviewed'}]};
 const saved=JSON.stringify(unit),groups=M.displayPlan(unit);
 assert.equal(groups[1].placement,'punctuation');assert.equal(groups[2].placement,'punctuation');assert.equal(groups[3].placement,'addition');
 assert.deepEqual(groups.map(g=>g.de),unit.groups.map(g=>g.de));assert.deepEqual(groups[1].he,[]);assert.deepEqual(groups[1].displayHe,[0]);assert.equal(JSON.stringify(unit),saved);
});

const importScopes=[
 {seder:'zeraim',titles:require('./fixtures/mishnah-german-sedarim.cjs')[1].titles.filter(title=>title!=='Mishnah Berakhot'),sections:598},
 {seder:'moed',titles:['Mishnah Shekalim'],sections:52},
 {seder:'nezikin',titles:['Mishnah Eduyot','Pirkei Avot'],sections:171},
 {seder:'kodashim',titles:['Mishnah Middot','Mishnah Kinnim'],sections:49}
];
for(const {seder,titles,sections}of importScopes)test('The '+sections+' '+seder+' Sefaria Goldschmidt imports retain their exact editions, source texts and projected groups',()=>{
 const records=JSON.parse(fs.readFileSync(path.join(ROOT,'tools/mishnah-german/goldschmidt-'+seder+'-import.json'),'utf8'));
 assert.deepEqual(records.map(x=>x.title),titles);
 let units=0;
 for(const source of records){
  const sandbox={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[source.title].file),'utf8'),sandbox);
  const book=sandbox.window.MISHNAH_GERMAN_BOOKS[source.title];
  const version=book.versions.goldschmidt,doc=JSON.parse(fs.readFileSync(path.join(ROOT,'bundled',version.rel),'utf8'));
  assert.equal(version.versionTitle,'Talmud Bavli. German. Lazarus Goldschmidt. 1929 [de]');
  assert.equal(doc.versionTitle,version.versionTitle);assert.equal(doc.license,'Public Domain');
  assert.equal(doc.sourceApi,source.sourceApi);assert.equal(doc.retrieved,source.retrieved);
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'),source.textSha256);
  assert.equal(version.textHash,source.textSha256);assert.equal(Object.keys(version.units).length,source.units);
  if(seder==='moed'){
   assert.equal(source.textSha256,'db773f4cbcb2b6c1c031a17d5d50c000ce0f30cc85022aa7600562026b6a7765');
   const original=doc.text.flat();
   assert.equal(original.length,52);
   assert.equal(original.join('').match(/class="footnote"/g).length,67);
   assert.match(original[0],/<sup class="footnote-marker">1<\/sup><i class="footnote">Wörtl\. Šeqalim,/);
   assert(!version.units['1:1'].text.includes('Wörtl. Šeqalim'),'footnotes stay in their German source HTML');
   assert.equal(Object.values(version.units).reduce((n,u)=>n+u.text.split(/\s+/).length,0),3945);
  }
  if(seder==='nezikin'){
   const pins={
    'Mishnah Eduyot':{hash:'670a01e61bb9b68bbcca542ebd1c63ddaef864da1ff39f6138f5fd18339f389f',units:74,notes:276,note:'Hinsichtlich der Unreinheit durch Menstruation'},
    'Pirkei Avot':{hash:'49e728302fcc3c6d37b70a8ad6ae980610465c02a38563b65fae3700bce1e85a',units:97,notes:123,note:'Durch Verschärfung der Bestimmungen derselben.'}
   };
   const pin=pins[source.title],html=doc.text.flat();
   assert.equal(source.textSha256,pin.hash);
   assert.equal(source.units,pin.units);
   assert.equal(html.filter(Boolean).length,pin.units);
   assert.equal(html.join('').match(/class="footnote"/g).length,pin.notes);
   assert(html.some(t=>t.includes('<i class="footnote">'+pin.note)));
   assert(Object.values(version.units).every(u=>!u.text.includes(pin.note)));
  }
  if(seder==='kodashim'){
   const pins={
    'Mishnah Middot':['b568b8ed0fdaf6b40683a8a7779f93800f93fb7cd395ee35519fce6e2a9a4be5',98],
    'Mishnah Kinnim':['e030389e309fd86119d5ec752486c26276e96eeb7bd768071f2bead928747017',73]
   };
   const [hash,notes]=pins[source.title];
   assert.equal(source.textSha256,hash);
   assert.equal(doc.text.flat().join('').match(/class="footnote"/g).length,notes);
  }
  const parts=new Map(),targets=new Set([...Object.keys(version.units),...Object.keys(book.crossUnitSources||{})]);
  for(const ref of targets){
   const projected=M.project(version,ref,book.crossUnitSources);
   if(!projected)continue;
   for(const g of M.displayPlan(projected)){
    assert.equal(g.wordReviewed,true);
    if(!parts.has(g.originRef))parts.set(g.originRef,[]);
    parts.get(g.originRef).push(g);
   }
  }
  for(const [ref,u]of Object.entries(version.units)){
   assert.equal(u.status,'word-reviewed');assert(u.wordReview);assert(u.contextReview);
   assert(u.groups.every(g=>g.status==='reviewed'||g.status==='uncertain'));
   const pieces=parts.get(ref).sort((a,b)=>a.originGroup-b.originGroup);
   assert.deepEqual(pieces.map(g=>g.originGroup),Array.from({length:u.groups.length},(_,i)=>i));
   assert.equal(pieces.map(g=>g.de).join(' '),u.text,source.title+' '+ref+' printed source order');
   units++;
  }
 }
 assert.equal(units,sections);
});

test('The age list in Pirkei Avot 5:21 remains a source-only continuation in both editions',()=>{
 const title='Pirkei Avot',env={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),env);
 const book=env.window.MISHNAH_GERMAN_BOOKS[title];
 for(const version of Object.values(book.versions)){
  const source=version.units['5:21'];
  assert.equal(source.he.length,0);
  assert(source.text.match(/fünf/i)&&source.text.match(/hundert/i));
  const continuation=M.displayPlan(M.project(version,'5:20',book.crossUnitSources))
   .filter(group=>group.originRef==='5:21');
  assert.equal(continuation.map(group=>group.de).join(' '),source.text);
  for(const group of continuation){
   assert.equal(group.he.length,0);
   assert.equal(group.candidateHe?.length||0,0);
   assert.equal(group.placement,'section');
   assert.equal(group.displayAt,null);
   assert.equal(group.displayHe.length,0);
   assert(group.note);
  }
 }
});

test('Berakhot word reviews bind both editions and every projected finding to their sources',()=>{
 function loadBook(title){
  const sandbox={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),sandbox);
  return sandbox.window.MISHNAH_GERMAN_BOOKS[title];
 }
 const title='Mishnah Berakhot',book=loadBook(title);
 const reviews=['1','rest'].flatMap(part=>JSON.parse(fs.readFileSync(path.join(ROOT,'tools/mishnah-german/context-review-berakhot-'+part+'.json'),'utf8')));
 assert.equal(reviews.length,113);
 for(const r of reviews){
  const v=book.versions[r.version],unit=v.units[r.ref],w=r.wordReview;
  assert.equal(unit.status,'word-reviewed');
  assert.equal(w.editionTextHash,v.textHash);
  assert.equal(w.witnessSha256,book.witnessSha256);
  assert.equal(unit.wordReview.sourceHashes.heWordsSha256,crypto.createHash('sha256').update(JSON.stringify(unit.he)).digest('hex'));
  assert.equal(unit.wordReview.sourceHashes.germanMainTextSha256,crypto.createHash('sha256').update(unit.text).digest('hex'));
  assert.equal(JSON.stringify(unit.wordReview.unrenderedHebrew),JSON.stringify(w.unrenderedHebrew));
  for(const g of w.groups){
   if(g.he.length!==1&&/[\p{L}\p{N}]/u.test(g.de))assert(g.note?.trim(),r.ref+' '+g.de);
   if(g.status==='uncertain'){assert.equal(g.he.length,0);assert(g.note?.trim());}
  }
  for(const ref of new Set([r.ref,...Object.keys(r.crossUnitSources||{})]))assert(M.project(v,ref,book.crossUnitSources).wordReviewed);
 }
 const context=reviews.find(r=>r.version==='hoffmann'&&r.ref==='1:1');
 const contextOnly={units:{'1:1':{
  he:book.versions.hoffmann.units['1:1'].he,
  groups:context.groups,
  contextReview:{unrenderedHebrew:context.unrenderedHebrew}
 }}};
 assert.equal(M.project(contextOnly,'1:1').wordReviewed,false);
});

test('A mixed projection retains the word review status of each contributing German source',()=>{
 const v={units:{
  '1:1':{he:['א'],groups:[{de:'hier',he:[0]}],contextReview:{},wordReview:{unrenderedHebrew:[]}},
  '1:2':{he:['ב'],groups:[{de:'dazu',he:[0],heRef:'1:1'}],contextReview:{}}
 }};
 const projected=M.project(v,'1:1',{'1:1':{he:['א']}});
 assert.equal(projected.wordReviewed,false);
 assert.deepEqual(projected.groups.map(g=>g.wordReviewed),[true,false]);
});

test('Nazir distinguishes the older context findings, the German reading and the Kaufmann word',()=>{
 const env={window:{}},title='Mishnah Nazir';
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),env);
 const book=env.window.MISHNAH_GERMAN_BOOKS[title];
 for(const [key,originRef,reading]of [['hoffmann','4:2','bestehen bleibt.'],['goldschmidt','4:1','BLEIBT BESTEHEN.']]){
  const projection=M.project(book.versions[key],'4:2',book.crossUnitSources);
  assert.equal(projection.he[9],'בטל');
  const group=M.displayPlan(projection).find(g=>g.de===reading);
  assert.equal(group.originRef,originRef);
  assert.equal(group.wordReviewed,true);
  assert.equal(group.he.length,0);
  assert.deepEqual(Array.from(group.candidateHe),[9]);
  assert.equal(group.placement,'candidate');
  assert.match(group.note,/Aufhebung/);
 }
 const relocated=M.project(book.versions.hoffmann,'9:3',book.crossUnitSources);
 assert(relocated.groups.some(g=>g.originRef==='9:4'&&g.de==='Nechemja'&&g.he.includes(68)));
 assert(!relocated.contextReview.unrenderedHebrew.some(x=>x.he.includes(68)),'A word translated in 9:4 is fully accounted for at 9:3');
 assert(relocated.contextReview.unrenderedHebrew.some(x=>x.originRef==='9:4'&&x.he.includes(55)),'The accusative marker in the same clause is implicit');
 const gold=book.versions.goldschmidt.units['8:1'];
 const offering=gold.groups.filter(g=>g.he.includes(15)||g.he.includes(16));
 assert.deepEqual(Array.from(offering,g=>[g.de,Array.from(g.he)]),[['EIN OPFER',[15]],['DER UNREINHEIT',[16]]]);
 const shave=gold.groups.find(g=>g.de.includes('SCHEREN'));
 assert.equal(shave.he.length,0);
 assert.match(shave.note,/Schur/);
 const missing=gold.wordReview.unrenderedHebrew.flatMap(x=>Array.from(x.he));
 assert(missing.includes(73)&&missing.includes(237),'Goldschmidt ends before the deceased partner and Ben Zoma');
});

test('The attribution in Berakhot 1:1 starts after the night watch',()=>{
 const env={window:{}},title='Mishnah Berakhot';
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),env);
 const version=env.window.MISHNAH_GERMAN_BOOKS[title].versions.hoffmann;
 const groups=M.displayPlan(M.project(version,'1:1'));
 const at=text=>groups.find(g=>g.de===text);
 assert.deepEqual(Array.from(at('Nachtwache.').he),[12]);
 const lead=at('(Dies sind die)');
 assert.equal(lead.placement,'addition');
 assert.equal(lead.he.length,0);
 assert.deepEqual(lead.displayHe,[14]);
 assert.deepEqual(Array.from(at('Worte des').he),[14,15]);
 assert.deepEqual(at('Rabbi').displayHe,[16]);
});

test('In Niddah 5:9 the German demonstrative translates אלו in both editions',()=>{
 const env={window:{}},title='Mishnah Niddah';
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[title].file),'utf8'),env);
 for(const version of Object.values(env.window.MISHNAH_GERMAN_BOOKS[title].versions)){
  const unit=M.project(version,'5:9'),groups=M.displayPlan(unit);
  const demonstrative=groups.find(g=>g.he.includes(37)&&g.wordReviewed);
  assert.match(demonstrative.de,/^(dies|dieses)$/i);
  assert.equal(unit.he[37],'אלו');
  assert.equal(unit.wordReviewed,true);
  const copula=groups[groups.indexOf(demonstrative)+1];
  assert.match(copula.de,/^sind$/i);
  assert.equal(copula.he.length,0);
  assert.deepEqual(copula.displayHe,[38]);
  assert.equal(copula.wordReviewed,true);
  assert(groups.every(g=>g.wordReviewed));
 }
});

test('Partial reviews preserve neighboring proposals and reject conflicting source evidence',()=>{
 const {applyReviewedSpans}=require('../tools/mishnah-german/apply-reviewed-spans.cjs');
 const machine={de:'eins zwei drei',he:[0],status:'machine',confidence:0.6};
 const unit={he:['א','ב'],text:machine.de,groups:[machine]};
 const span={startWord:1,groups:[{de:'zwei',he:[1]}]};
 const groups=applyReviewedSpans(unit,[span]);
 assert.deepEqual(groups,[{...machine,de:'eins'},{de:'zwei',he:[1],status:'reviewed',confidence:1,wordReviewed:true},{...machine,de:'drei'}]);
 assert.deepEqual(applyReviewedSpans({...unit,groups},[span]),groups);
 assert.throws(()=>applyReviewedSpans(unit,[{...span,startWord:2}]),/differs from source/);
 assert.throws(()=>applyReviewedSpans(unit,[span,span]),/differs from source/);
 assert.throws(()=>applyReviewedSpans({...unit,groups:[{...machine,status:'reviewed'}]},[span]),/earlier source review/);
 assert.throws(()=>applyReviewedSpans({...unit,groups},[]),/outside the supplied spans/);
});

test('Tahorot Goldschmidt imports retain source markup and distinct review states',()=>{
 const records=require('../tools/mishnah-german/goldschmidt-tahorot-import.json');
 assert.equal(records.length,9);
 assert.equal(records.reduce((n,r)=>n+r.units,0),675);
 for(const record of records){
  const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[record.title].file),'utf8'),sandbox);
  const b=sandbox.window.MISHNAH_GERMAN_BOOKS[record.title],v=b.versions.goldschmidt;
  const doc=JSON.parse(fs.readFileSync(path.join(ROOT,'bundled',v.rel),'utf8'));
  assert.equal(doc.versionTitle,'Talmud Bavli. German. Lazarus Goldschmidt. 1929 [de]');
  assert.equal(doc.versionTitle,record.versionTitle);assert.equal(doc.license,'Public Domain');
  assert.equal(doc.sourceApi,record.sourceApi);assert.equal(v.textHash,record.textSha256);
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex'),record.textSha256);
  assert.equal(Object.keys(v.units).length,record.units);
  assert.match(doc.text.flat().join(''),/class="footnote"/);
  for(const [ref,u] of Object.entries(v.units)){
   assert.equal(u.groups.map(g=>g.de).join(' '),u.text,record.title+' '+ref);
   assert.equal(u.status==='word-reviewed',Boolean(u.wordReview));
  }
 }
});

test('a later word review must preserve older findings or identify the corrected span',()=>{
 const {applyReviewedSpans}=require('../tools/mishnah-german/apply-reviewed-spans.cjs');
 const g={de:'rein',he:[0],note:'Älterer Befund'},spans=[{startWord:0,groups:[g]}];
 const unit={text:'rein',wordReview:{},groups:[{...g,status:'reviewed'}]};
 assert.equal(applyReviewedSpans(unit,spans),unit.groups);
 unit.groups[0].he=[1];assert.throws(()=>applyReviewedSpans(unit,spans),/conflicts/);
 unit.wordReview.supersededSpans=[{startWord:0,reason:'Die frühere Stelle gehört zum nächsten Satz.'}];
 assert.equal(applyReviewedSpans(unit,spans),unit.groups);
 assert.throws(()=>applyReviewedSpans({...unit,text:'unrein'},spans),/differs from source/);
});

test('Volume XII keeps its printed quantities, variant readings and chapter boundaries in the reader',()=>{
 const imports=require('../tools/mishnah-german/goldschmidt-band12-import.json');
 const examples={
  'Mishnah Oholot':{ref:'1:5',de:'EINEN MENSCHEN',he:'בגדים'},
  'Mishnah Negaim':{ref:'14:1',de:'EIN VIERTELLOG',he:'חצי לוג'}
 };
 for(const source of imports){
  const sandbox={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT,catalog[source.title].file),'utf8'),sandbox);
  const book=sandbox.window.MISHNAH_GERMAN_BOOKS[source.title];
  const version=book.versions.goldschmidt;
  assert.equal(version.textHash,source.textSha256);
  assert.equal(Object.keys(version.units).length,source.units);
  const {ref,de,he}=examples[source.title];
  const unit=M.project(version,ref,book.crossUnitSources);
  const group=unit.groups.find(g=>g.de.replace(/[.,]$/,'')===de);
  assert.equal(group.status,'uncertain');
  assert.equal(group.he.length,0);
  assert.equal(group.candidateHe.map(i=>unit.he[i]).join(' '),he);
  if(source.title==='Mishnah Negaim'){
   const previous=M.project(version,'13:6',book.crossUnitSources);
   const subject=previous.groups.find(g=>g.originRef==='13:7'&&g.de==='EIN UNREINER');
   assert.equal(previous.he[subject.he[0]],'הטמא');
  }
 }
});

test('Tahorot has Goldschmidt word reviews for every section of all twelve tractates',()=>{
 const {audit}=require('../tools/mishnah-german/audit-context.cjs');
 const report=audit({seder:6,name:'Tahorot',edition:'goldschmidt',requireApplied:true});
 const gaps=report.tractates.filter(t=>!t.units).map(t=>t.title);
 assert.deepEqual(gaps,[]);
 assert.equal(report.tractates.length,12);
 assert.equal(report.wordReviewedUnits,997);
 assert.equal(report.units,997);
 assert.equal(report.germanWords,76485);
 assert.equal(report.reviewedGermanWords+report.uncertainGermanWords,report.germanWords);
 assert(report.uncertainGermanWords>0);
 for(const field of ['missing','schemaIssues','unaccountedHebrew','unreviewedHebrewUnits','unplacedGermanGroups']){
  assert.deepEqual(report[field],[],field);
 }
});
