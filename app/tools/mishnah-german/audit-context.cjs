'use strict';
// Verify the complete, existing German source scope, independently of display numbering.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),load=file=>{const x={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),x);return x.window;};
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
function audit({seder,name,requireApplied=false,edition}){
const catalog=load('mishnah-german-catalog.js').MISHNAH_GERMAN_CATALOG;
const tc=load('mishnah-textcrit-catalog.js').MISHNAH_TEXTCRIT_CATALOG;
const records=new Map();
for(const file of ['reviewed-prefixes.json',...fs.readdirSync(__dirname).filter(f=>/^context-review-.*\.json$/.test(f)).sort()])for(const r of JSON.parse(fs.readFileSync(path.join(__dirname,file),'utf8')))if(r.fullUnit)records.set([r.title,r.version,r.ref].join('|'),r);
const report={scope:(edition?edition+' main-text units':'All existing German main-text units')+' in Seder '+name,units:0,germanWords:0,contextReviewedUnits:0,wordReviewedUnits:0,reviewedGermanWords:0,mappedGermanWords:0,uncertainGermanWords:0,missing:[],schemaIssues:[],unaccountedHebrew:[],unreviewedHebrewUnits:[],sourceUnitsWithoutOwnHebrew:[],unplacedGermanGroups:[],tractates:[]};
for(const [title,item]of Object.entries(tc).filter(([,v])=>v.coordinate[0]===seder)){
 const b=load(catalog[title].file).MISHNAH_GERMAN_BOOKS[title];
 const raw=load(item.file),witness=(raw.MISHNAH_TEXTCRIT||raw.MISHNAH_TEXTCRIT_BOOKS[title]).witnesses.K,k=witness.units;
 const stats={title,units:0,reviewed:0,wordReviewed:0,words:0,uncertainWords:0};
 const versions=Object.entries(b.versions).filter(([key])=>!edition||key===edition);
 for(const [version,v]of versions)for(const [ref,u]of Object.entries(v.units)){
  const key=[title,version,ref].join('|'),r=records.get(key),n=u.text.split(/\s+/).length;
  report.units++;report.germanWords+=n;stats.units++;stats.words+=n;
  if(!k[ref])report.sourceUnitsWithoutOwnHebrew.push({title,version,ref,words:n});
  if(JSON.stringify(k[ref]?.words.map(w=>w.text)||[])!==JSON.stringify(u.he))throw Error('Kaufmann source word order changed: '+key);
  if(!r){report.missing.push(key);continue;}
  if(sha(JSON.stringify(u.he))!==r.sourceHashes.heWordsSha256||sha(u.text)!==r.sourceHashes.germanMainTextSha256)throw Error('Stale review: '+key);
  const alignment=r.wordReview||r;
  if(r.wordReview){
   if(!alignment.reviewer||!alignment.reviewedOn||alignment.editionTextHash!==v.textHash||alignment.witnessSha256!==witness.sha256||b.witnessSha256!==witness.sha256)throw Error('Stale or unsigned word review: '+key);
   report.wordReviewedUnits++;stats.wordReviewed++;
  }
  if(alignment.groups.map(g=>g.de).join(' ')!==u.text)throw Error('German source changed: '+key);
  if(requireApplied){
   if(u.status!==(r.wordReview?'word-reviewed':'context-reviewed')||!u.contextReview)throw Error('Review not applied: '+key);
   if(JSON.stringify(u.contextReview.unrenderedHebrew||[])!==JSON.stringify(r.unrenderedHebrew||[]))throw Error('Applied context findings differ from review: '+key);
   if(r.wordReview){
    const {groups,...record}=r.wordReview;
    if(JSON.stringify(u.wordReview)!==JSON.stringify({...record,sourceHashes:r.sourceHashes}))throw Error('Word review not applied: '+key);
   }
   const expected=alignment.groups.map(g=>({...g,status:g.status||'reviewed',confidence:g.status==='uncertain'?0:1}));
   if(JSON.stringify(expected)!==JSON.stringify(u.groups))throw Error('Applied groups differ from review: '+key);
  }
  for(const [target,source]of Object.entries(r.crossUnitSources||{})){
   const actual=k[target]?.words.map(w=>w.text);
   if(!actual||JSON.stringify(actual)!==JSON.stringify(source.he)||sha(JSON.stringify(actual))!==source.heWordsSha256)throw Error('Invalid cross source: '+key);
   if(requireApplied&&JSON.stringify(b.crossUnitSources?.[target])!==JSON.stringify(source))throw Error('Cross source not applied: '+key);
  }
  for(const g of alignment.unrenderedHebrew||[])if(typeof g?.reason!=='string'||!g.reason.trim())report.schemaIssues.push(key+' unrenderedHebrew needs an explicit reason');
  for(const g of [...alignment.groups,...alignment.unrenderedHebrew||[]]){
   if(!g||!Array.isArray(g.he)){report.schemaIssues.push(key+' unrenderedHebrew requires reason and indices');continue;}
   const target=g.heRef||ref,he=target===ref?u.he:r.crossUnitSources?.[target]?.he;
   if(!he||[...g.he,...g.candidateHe||[]].some(i=>!Number.isInteger(i)||i<0||i>=he.length))throw Error('Invalid anchor: '+key);
   if(g.de){
    if(!k[target])report.unplacedGermanGroups.push({title,version,ref,target,de:g.de});
    const words=g.de.split(/\s+/).length,status=g.status||'reviewed';
    if(!['reviewed','uncertain'].includes(status))throw Error('Unchecked group in full review: '+key);
    if(status==='uncertain'){if(g.he.length)throw Error('Uncertain group has confirmed anchors: '+key);report.uncertainGermanWords+=words;stats.uncertainWords+=words;if(!g.note)throw Error('Unexplained uncertainty: '+key);}
    else report.reviewedGermanWords+=words;
    if(g.he.length)report.mappedGermanWords+=words;
   }
  }
  report.contextReviewedUnits++;stats.reviewed++;
 }
 for(const [version,v]of versions){
  const targets=new Map(Object.entries(v.units).map(([ref,u])=>[ref,u.he])),seen=new Map();
  for(const [ref]of Object.entries(v.units)){
   const r=records.get([title,version,ref].join('|'));if(!r)continue;
   for(const [target,source]of Object.entries(r.crossUnitSources||{}))targets.set(target,source.he);
   const alignment=r.wordReview||r;
   for(const g of [...alignment.groups,...alignment.unrenderedHebrew||[]]){
    if(!Array.isArray(g?.he))continue;
    const target=g.heRef||ref;if(!seen.has(target))seen.set(target,new Set());
    for(const i of [...g.he,...g.candidateHe||[]])seen.get(target).add(i);
   }
  }
  for(const ref of Object.keys(k))if(!targets.has(ref))report.unreviewedHebrewUnits.push({title,version,ref});
  for(const [ref,he]of targets){const missing=he.map((_,i)=>i).filter(i=>!seen.get(ref)?.has(i));if(missing.length)report.unaccountedHebrew.push({title,version,ref,indices:missing});}
 }
 report.tractates.push(stats);
}
return report;
}
function run(seder,name,edition){
 const report=audit({seder,name,edition,requireApplied:process.argv.includes('--require-applied')});
 console.log(JSON.stringify(report,null,2));
 const requireWords=process.argv.includes('--require-word-reviewed');
 if(requireWords&&report.wordReviewedUnits!==report.units)process.exitCode=1;
 if((requireWords||process.argv.includes('--require-complete'))&&(report.missing.length||report.schemaIssues.length||report.unaccountedHebrew.length||report.unreviewedHebrewUnits.length||report.unplacedGermanGroups.length))process.exitCode=1;
 return report;
}
module.exports={audit,run};
