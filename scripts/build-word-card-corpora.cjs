const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../app'),GC=require('../app/greek-corpus'),MM=require('../app/mishnah-morph'),crypto=require('node:crypto');
const load=file=>{const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),c);return Object.values(c.window)[0];};
const manual=load('greek-corpus-manual.js'),manifest=require('../app/bundled/manifest.json').items;
const out={works:[],places:[],greek:{},hebrew:{},coverage:{},gaps:{}};
function add(lang,lemma,form,morph,loc,token,status,root){
 const lex=out[lang][lemma]||(out[lang][lemma]=new Map()),key=JSON.stringify([form,morph,status,root]);
 if(!lex.has(key))lex.set(key,root?[form,morph,[],status,root]:[form,morph,[],status]);lex.get(key)[2].push(loc,token);
}
const sources=require('../app/bundled/greek-corpus-sources.json').works;
for(const source of sources){
 const entry=manifest.find(e=>e.rel.includes('GreekCorpus-'+source.id+'/'));
 if(!entry)throw Error('Missing edition '+source.title);
 const doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',entry.rel))),D=doc.greekMorphology;
 if(crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex')!==D.textHash)throw Error('Greek text hash mismatch '+entry.title);
 const wi=out.works.push([entry.title,entry.versionTitle,entry.rel,source.author==='Philo'?'Philo':'Josephus'])-1;
 for(const [address,loci0]of Object.entries(D.locator)){
  const adr=JSON.parse(address),loci=Array.isArray(loci0)?loci0:[loci0],loc=out.places.push([wi,adr.slice(0,-1),String(adr.at(-1))])-1;
  let token=0;
  for(const locus of loci){
   const base=GC.entries(D,locus);if(!base)continue;
   // Same source/token-boundary checks as the reader, including manual overrides.
   const records=GC.at({...doc,textHash:D.textHash},adr.slice(0,-1),String(adr.at(-1)),loci.flatMap(l=>GC.entries(D,l)||[]).map(r=>r.form),manual);
   if(records){for(const r of records.records){if(r.lemma&&r.tag)add('greek',r.lemma.normalize('NFC'),r.form,GC.key(r.tag),loc,token,r.analysis==='manual'?'manual':'automatic');token++;}break;}
   for(const r of base){if(r.lemma&&r.tag)add('greek',r.lemma.normalize('NFC'),r.form,GC.key(r.tag),loc,token,'automatic');token++;}
  }
 }
}
const catalog=load('mishnah-kaufmann-image-catalog.js');
const german=load('mishnah-german-catalog.js'),{renderings}=require('./mishnah-card-renderings.cjs');
const details=out.mishnah={books:{},roots:{},translations:{},text:['']};
const textIds=new Map([['',0]]);
function textId(s){if(!s)return 0;if(!textIds.has(s)){textIds.set(s,details.text.length);details.text.push(s);}return textIds.get(s);}
for(const [title,item] of Object.entries(catalog)){
  const D=load(item.file),source=D.sources[title];
  const entry=manifest.find(e=>e.rel===item.rel&&!e.hidden);
  const doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',item.rel)));
  const hash=crypto.createHash('sha256').update(JSON.stringify(doc.text)).digest('hex');
  if(!entry||source.rel!==item.rel||source.textHash!==hash||item.textHash!==hash||doc.versionTitle!==item.versionTitle)throw Error('Kaufmann source mismatch '+title);
  const wi=out.works.push([title,doc.versionTitle,item.rel,'Mishnah'])-1;
  const book=load(german[title].file)[title];
  const translations=renderings(book,D,rel=>JSON.parse(fs.readFileSync(path.join(root,'bundled',rel))));
  const info=details.books[title]={order:D.coordinate,words:0};
  source.chapters.forEach((chapter,c)=>(chapter||[]).forEach((ids,v)=>{
    const ref=(c+1)+':'+(v+1),unit=D.units[ref];
    if(ids==null&&!unit)return;
    const tokens=MM.tokens(unit.offsetText);
    if(!MM.match(D,title,c+1,v+1,tokens))throw Error('Kaufmann word mismatch '+title+' '+ref);
    const loc=out.places.push([wi,[c],String(v+1)])-1;
    info.words+=unit.words.length;
    const offsets=new Map(unit.words.map((word,i)=>[word.start+'|'+word.end,i]));
    const translated=[];
    ids.forEach((id,token)=>{
      const w=tokens[token],index=offsets.get(w.start+'|'+w.end);
      const de=translations.get(ref+'|'+index);
      translated.push(textId(de?.hoffmann),textId(de?.goldschmidt));
      const form=D.forms[id],seen=new Set();let indexed=false;
      for(const analysis of form.analyses){
        const lemma=MM.headLemma(analysis),parts=analysis.morph.slice(1).split('/');
        const head=parts.find(p=>/^[NVA]/.test(p))||parts.find(p=>/^[PD]/.test(p))||parts[0];
        if(!lemma||!head)continue;
        const root=analysis.root||'',morph=analysis.morph[0]+head,key=lemma+'|'+morph+'|'+root;
        if(seen.has(key))continue;
        seen.add(key);
        if(root){const heads=details.roots[root]||=new Set();heads.add(lemma);}
        add('hebrew',lemma,form.word,morph,loc,token,form.status==='reviewed'?'reviewed':'candidate',root);indexed=true;
      }
      // Words without a lemma still belong in the context line of a neighbouring occurrence.
      if(!indexed&&form?.word)(out.gaps[loc]||=[]).push(token,form.word);
    });
    if(translated.some(Boolean))details.translations[loc]=translated;
  }));
}
for(const [root,heads] of Object.entries(details.roots))details.roots[root]=[...heads];
require('./build-ancient-card-corpora.cjs')({out,add,load,manifest,root});
require('./build-tosefta-card-corpus.cjs')({out,add,root});
for(const lang of ['greek','hebrew'])for(const key of Object.keys(out[lang]))out[lang][key]=[...out[lang][key].values()];
out.coverage.mishnah=Object.keys(catalog);
fs.writeFileSync(path.join(root,'word-card-corpora-data.js'),'window.WORD_CARD_CORPORA='+JSON.stringify(out)+';\n');
console.log(out.works.length+' works; '+Object.keys(out.greek).length+' Greek, '+Object.keys(out.hebrew).length+' Mishnaic lemmas');
