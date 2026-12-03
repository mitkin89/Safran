'use strict';
// Apply reviewed German groups without retraining or modifying source texts.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const load=f=>{const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,f),'utf8'),s);return s.window;};
const catalog=load('mishnah-german-catalog.js').MISHNAH_GERMAN_CATALOG,books=new Map();
const files=['reviewed-prefixes.json',...fs.readdirSync(__dirname).filter(n=>/^context-review-.*\.json$/.test(n)).sort()];
const tcCatalog=load('mishnah-textcrit-catalog.js').MISHNAH_TEXTCRIT_CATALOG,sourceBooks=new Map();
let count=0;
function kaufmann(title){
 if(!sourceBooks.has(title)){
  const data=load(tcCatalog[title].file);
  sourceBooks.set(title,data.MISHNAH_TEXTCRIT||data.MISHNAH_TEXTCRIT_BOOKS[title]);
 }
 return sourceBooks.get(title).witnesses.K;
}
for(const file of files)for(const review of JSON.parse(fs.readFileSync(path.join(__dirname,file),'utf8'))){
 if(!books.has(review.title))books.set(review.title,load(catalog[review.title].file).MISHNAH_GERMAN_BOOKS[review.title]);
 const book=books.get(review.title),unit=book.versions[review.version].units[review.ref];
 if(sha(JSON.stringify(unit.he))!==review.sourceHashes.heWordsSha256||sha(unit.text)!==review.sourceHashes.germanMainTextSha256)throw Error('Stale context review: '+file+' '+review.title+' '+review.ref);
 if(!review.fullUnit)continue;
 for(const [ref,source]of Object.entries(review.crossUnitSources||{})){
  const actual=kaufmann(review.title).units[ref]?.words.map(w=>w.text);
  if(!actual||JSON.stringify(actual)!==JSON.stringify(source.he)||sha(JSON.stringify(actual))!==source.heWordsSha256)throw Error('Stale cross-unit source: '+review.title+' '+ref);
  book.crossUnitSources??={};if(book.crossUnitSources[ref]&&book.crossUnitSources[ref].heWordsSha256!==source.heWordsSha256)throw Error('Conflicting cross-unit source');book.crossUnitSources[ref]=source;
 }
 const words=review.wordReview,alignment=words||review;
 if(words){
  if(!words.reviewer||!words.reviewedOn||words.editionTextHash!==book.versions[review.version].textHash||words.witnessSha256!==book.witnessSha256)
   throw Error('Stale or unsigned word review: '+review.title+' '+review.ref);
  for(const g of words.groups){
   const needsExplanation=(g.he.length!==1&&/[\p{L}\p{N}]/u.test(g.de))||g.status==='uncertain';
   if(needsExplanation&&!g.note?.trim())
    throw Error('Missing word-level explanation: '+review.ref+' '+g.de);
   if((g.status==='uncertain'&&g.he.length)||(g.candidateHe?.length&&g.status!=='uncertain'))
    throw Error('Conflicting word-level anchors: '+review.ref+' '+g.de);
  }
  if(words.unrenderedHebrew.some(item=>!item.he.length||!item.reason?.trim()))throw Error('Missing omission finding: '+review.ref);
 }
 if(alignment.groups.some(g=>g.status&&!['reviewed','uncertain'].includes(g.status)))throw Error('Unchecked group in complete review');
 const groups=alignment.groups.map(g=>({...g,status:g.status||'reviewed',confidence:g.status==='uncertain'?0:1}));
 if(groups.map(g=>g.de).join(' ')!==unit.text)throw Error('Review changes German text: '+review.ref);
 for(const g of [...groups,...alignment.unrenderedHebrew||[]]){
  const he=g.heRef&&g.heRef!==review.ref?review.crossUnitSources?.[g.heRef]?.he:unit.he;
  if(!he)throw Error('Unbound cross-unit anchor');
  if(g.displayAt!==undefined&&(
   (g.displayAt!==null&&(!Number.isInteger(g.displayAt)||g.displayAt<0||g.displayAt>=he.length))||
   g.he.length||g.candidateHe?.length||g.status!=='reviewed'||!g.de||
   (g.displayAt===null&&(!g.note?.trim()||!/[\p{L}\p{N}]/u.test(g.de)))
  ))
   throw Error('Invalid display position for German addition: '+review.title+' '+review.ref);
  for(const i of [...g.he,...g.candidateHe||[]])if(!Number.isInteger(i)||i<0||i>=he.length)throw Error('Invalid review word index: '+review.title+' '+review.ref);
 }
 unit.groups=groups;
 unit.status=words?'word-reviewed':'context-reviewed';
 unit.reviewNote=review.note||'';
 unit.contextReview={reviewer:review.reviewer,reviewedOn:review.reviewedOn,scope:review.scope,sourceHashes:review.sourceHashes,unrenderedHebrew:review.unrenderedHebrew||[],...(review.sourceEvidence?{sourceEvidence:review.sourceEvidence}:{})};
 if(words){
  const {groups:reviewedGroups,...record}=words;
  unit.wordReview={...record,sourceHashes:review.sourceHashes};
 }else delete unit.wordReview;
 count++;
}
const {applyReviewedSpans}=require('./apply-reviewed-spans.cjs');
const partial=require('./reviewed-spans-tahorot.json'),seenPartial=new Set();
for(const review of partial.units){
 if(!books.has(review.title))books.set(review.title,load(catalog[review.title].file).MISHNAH_GERMAN_BOOKS[review.title]);
 const book=books.get(review.title),version=book.versions[review.version],unit=version.units[review.ref];
 const key=[review.title,review.version,review.ref].join('|');
 if(seenPartial.has(key))throw Error('Duplicate partial review: '+key);
 seenPartial.add(key);
 const witness=kaufmann(review.title),actualWords=witness.units[review.ref]?.words.map(w=>w.text);
 if(!partial.reviewer||!partial.reviewedOn||!review.spans.length||book.witnessSha256!==review.witnessSha256||witness.sha256!==review.witnessSha256||
  JSON.stringify(actualWords)!==JSON.stringify(unit.he)||version.textHash!==review.editionTextHash||
  sha(JSON.stringify(unit.he))!==review.sourceHashes.heWordsSha256||sha(unit.text)!==review.sourceHashes.germanMainTextSha256)throw Error('Stale partial review: '+review.title+' '+review.ref);
 unit.groups=applyReviewedSpans(unit,review.spans);
}
for(const [title,book] of books){
 book.method='Position-aware lexical candidates with explicitly source-bound context reviews; group status is authoritative.';
 const serialized=JSON.stringify(book);
 if(serialized===JSON.stringify(load(catalog[title].file).MISHNAH_GERMAN_BOOKS[title]))continue;
 fs.writeFileSync(path.join(ROOT,catalog[title].file),'window.MISHNAH_GERMAN_BOOKS=window.MISHNAH_GERMAN_BOOKS||{};window.MISHNAH_GERMAN_BOOKS['+JSON.stringify(title)+']='+serialized+';\n');
}
const summary={};
for(const [title,item]of Object.entries(catalog)){
 const book=books.get(title)||load(item.file).MISHNAH_GERMAN_BOOKS[title];
 for(const [version,v]of Object.entries(book.versions)){
  const s=summary[version]??={books:0,units:0,contextReviewedUnits:0,wordReviewedUnits:0,germanWords:0,mappedGermanWords:0,reviewedGermanWords:0};s.books++;
  for(const u of Object.values(v.units)){s.units++;if(u.contextReview)s.contextReviewedUnits++;if(u.wordReview)s.wordReviewedUnits++;s.germanWords+=u.text.split(/\s+/).length;for(const g of u.groups){const n=g.de.split(/\s+/).length;if(g.he.length)s.mappedGermanWords+=n;if(g.status==='reviewed')s.reviewedGermanWords+=n;}}
 }
}
fs.writeFileSync(path.join(__dirname,'coverage.json'),JSON.stringify(summary,null,2)+'\n');console.log(count,'complete context review records applied;',JSON.stringify(summary));
