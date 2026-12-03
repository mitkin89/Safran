'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),P=__dirname,sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const W={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'mishnah-textcrit-catalog.js'),'utf8'),W);const C=W.window.MISHNAH_TEXTCRIT_CATALOG;
const manifestPath=path.join(ROOT,'bundled/manifest.json'),manifest=JSON.parse(fs.readFileSync(manifestPath));const output=[];
for(const [title,cat] of Object.entries(C)){
 const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,cat.file),'utf8'),s);
 const d=title==='Mishnah Berakhot'?s.window.MISHNAH_TEXTCRIT:s.window.MISHNAH_TEXTCRIT_BOOKS[title],K=d.witnesses.K;
 const sourceFile=path.join(P,'sources',cat.slug+'-hoffmann.json'),doc=JSON.parse(fs.readFileSync(sourceFile));
 const rel=`own/${title}/de/${doc.versionTitle}.json`,dest=path.join(ROOT,'bundled',rel);
 const deDoc={title,heTitle:doc.heTitle,versionTitle:doc.versionTitle,versionSource:doc.versionSource,versionNotes:doc.versionNotes,sourceApi:doc.sourceUrl,retrieved:doc.retrieved,language:'de',license:doc.license,sectionNames:['Chapter','Mishnah'],text:doc.text};
 fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(deDoc));
 const heEntry=manifest.items.find(x=>x.title===title&&x.rel.includes('/he/'));
 manifest.items=manifest.items.filter(x=>x.rel!==rel);manifest.items.push({rel,title,heTitle:doc.heTitle,language:'English',kind:'de',versionTitle:doc.versionTitle,categories:heEntry?.categories||['Mishnah'],bytes:fs.statSync(dest).size,hash:crypto.createHash('sha1').update(fs.readFileSync(dest)).digest('hex')});
 const goldEntry=manifest.items.find(x=>x.title===title&&x.rel.includes('/de/')&&(x.versionTitle.startsWith('Mischna aus dem Babylonischen Talmud,')||x.versionTitle==='Talmud Bavli. German. Lazarus Goldschmidt. 1929 [de]'));
 const versions={hoffmann:{rel,versionTitle:doc.versionTitle,label:'Mischnajot',textHash:sha(JSON.stringify(doc.text)),text:doc.text}};
 if(goldEntry){const g=JSON.parse(fs.readFileSync(path.join(ROOT,'bundled',goldEntry.rel)));versions.goldschmidt={rel:goldEntry.rel,versionTitle:g.versionTitle,label:'Goldschmidt',textHash:sha(JSON.stringify(g.text)),text:g.text};}
 output.push({title,slug:cat.slug,witnessSha256:K.sha256,units:Object.fromEntries(Object.entries(K.units).map(([ref,u])=>[ref,{words:u.words.map(w=>w.text),offsetText:u.offsetText,notes:u.annotations.filter(x=>x.tag==='add'&&x.attrs?.type==='comm').map(x=>[x.start,x.end])}])),versions});
}
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,1));fs.writeFileSync(path.join(P,'sources/corpus.json'),JSON.stringify(output));console.log(output.length,'books',output.filter(x=>x.versions.goldschmidt).length,'Goldschmidt');
