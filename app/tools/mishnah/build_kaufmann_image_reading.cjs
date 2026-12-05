'use strict';
// Reading-edition data for the image-pointing Kaufmann editions (Zeraim and Moed, 23 tractates):
// the exact Digital Mishnah Kaufmann units with the vowel signs read from the manuscript images, the
// Digital Mishnah witness alignment (Kaufmann, Parma, Cambridge) for the interlinear view, and word
// cards with Safran's own candidate analyses carried to each aligned word position.
// Output: mishnah-kaufmann-image/<slug>.js and mishnah-kaufmann-image-catalog.js. No Accordance data.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),vm=require('vm');
const ROOT=path.resolve(__dirname,'../..');
const M=require(path.join(ROOT,'mishnah-morph.js'));
const {VERSION,TRACTATES}=require('./build_kaufmann_image_pointing.cjs');
const MG=require('../mishnah-morph/maagarim.cjs'),EVIDENCE=MG.loadEvidence(),LEX=MG.corpusLexicon(ROOT);
const KR=require('../mishnah-morph/krauss-loanwords.cjs'),KRAUSS=KR.load(ROOT);
const MLEM=MG.lemmaIndex(EVIDENCE.doc);
// Spellings analysed in Safran's own candidate data (all orders that have them), for Ma'agarim-gated reuse.
let POOL=null;const pool=()=>{if(POOL)return POOL;POOL=new Map();const fin=s=>s.replace(/ך/g,'כ').replace(/ם/g,'מ').replace(/ן/g,'נ').replace(/ף/g,'פ').replace(/ץ/g,'צ');
 for(const f of['mishnah-morph-data.js','mishnah-zeraim-data.js','mishnah-moed-data.js','mishnah-nashim-data.js']){const D=require(path.join(ROOT,f));for(const fo of D.forms||[]){if(!fo.analyses?.length||fo.status==='unresolved')continue;const k=fin(String(fo.word).normalize('NFD').replace(/[^א-ת]/g,''));const m=POOL.get(k)||new Map();for(const a of fo.analyses){const kk=a.lemma.normalize('NFD').replace(/[^א-ת/]/g,'')+'|'+a.morph;if(!m.has(kk))m.set(kk,{lemma:a.lemma,morph:a.morph,rules:a.rules||[]});}POOL.set(k,m);}}
 return POOL;};
const ABBR={'ר':['רבי'],'או':['אומר','אומרים'],'אומ':['אומר','אומרים'],'אמ':['אמר'],'שנ':['שנאמר'],'לומ':['לומר'],'חכמ':['חכמים'],'ישר':['ישראל'],'ישראל':['ישראל'],'דינ':['דינר'],'דב':['דברי'],'דבר':['דברי'],'וגו':['וגומר'],'מעש':['מעשה'],'ירוש':['ירושלים']};
const LOAN_PRE=[['',[],[]],['ו',['C'],['ו']],['ה',['Td'],['ה']],['וה',['C','Td'],['ו','ה']],['ב',['R'],['ב']],['וב',['C','R'],['ו','ב']],['בה',['R','Td'],['ב','ה']],['ל',['R'],['ל']],['ול',['C','R'],['ו','ל']],['לה',['R','Td'],['ל','ה']],['מ',['R'],['מן']],['ומ',['C','R'],['ו','מן']],['מה',['R','Td'],['מן','ה']],['ש',['Tr'],['ש']],['וש',['C','Tr'],['ו','ש']],['שב',['Tr','R'],['ש','ב']],['שה',['Tr','Td'],['ש','ה']],['כ',['R'],['כ']],['כה',['R','Td'],['כ','ה']]];
function skel(x){return x.replace(/[ךםןףץ]/g,c=>({ך:'כ',ם:'מ',ן:'נ',ף:'פ',ץ:'צ'})[c]).replace(/[אויהע]/g,'').replace(/[בפ]/g,'פ').replace(/[טתד]/g,'ת').replace(/[מנ]$/,'נ').replace(/[סצשזש]/g,'ס').replace(/[קכג]/g,'ק');}
function lcsLen(a,b){const d=Array(b.length+1).fill(0);for(const x of a){let prev=0;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=x===b[j-1]?prev+1:Math.max(d[j],d[j-1]);prev=t;}}return d[b.length];}
function foreignCandidates(word,ev){const ms=(ev?.analyses||[]).filter(m=>m.lemmaConsonants&&/לשון/.test(m.tag||'')&&!/שם פרטי|שם מקום/.test(m.tag||''));if(!ms.length)return [];
 const c=word.normalize('NFD').replace(/[^א-ת]/g,'');const out=[];
 for(const m of ms){const L=skel(m.lemmaConsonants.normalize('NFD').replace(/[^א-ת]/g,''));let best=null;
  for(const[pre,codes,lems]of LOAN_PRE){if(!c.startsWith(pre))continue;let body=c.slice(pre.length);if(body.length<3)continue;
   let num='s',gen=null;if(/ות$/.test(body)&&body.length>4){num='p';gen='f';}else if(/(ים|ין)$/.test(body)&&body.length>4){num='p';gen='m';}
   const core=num==='p'?body.slice(0,-2):body,S=skel(core);if(!S.length)continue;const sim=2*lcsLen(S,L)/(S.length+L.length);
   if(sim>=0.6&&(!best||sim>best.sim+0.04||(sim>=best.sim-0.04&&pre.length>best.pre.length)))best={pre,codes,lems,num,gen,sim};}
  if(!best)continue;const known=LEX.get(m.lemmaConsonants.normalize('NFD').replace(/[^א-ת]/g,''));const kg=known&&[...known.keys()].find(k=>/^Nc[mf]/.test(k));
  const g=best.gen||(kg?kg[2]:(/[הת]$/.test(c)?'f':'m'));
  out.push({lemma:[...best.lems,m.lemma].join('/'),morph:'H'+[...best.codes,'Nc'+g+best.num+'a'].join('/'),rules:[MG.RULE],method:'loanword-maagarim-passage',loanword:{source:'Ma’agarim',headword:m.lemma,note:m.tag},evidence:{source:'Ma’agarim',wordId:ev.wordId,url:ev.url,scope:'passage'}});}
 return [...new Map(out.map(a=>[a.lemma+'|'+a.morph,a])).values()];}
function poolCandidates(word,ev){const ms=(ev?.analyses||[]).filter(m=>m.lemmaConsonants);if(!ms.length)return [];
 const fin=s=>s.replace(/ך/g,'כ').replace(/ם/g,'מ').replace(/ן/g,'נ').replace(/ף/g,'פ').replace(/ץ/g,'צ');
 const raw=word.normalize('NFD'),abbr=/[׳'’]\s*$/.test(raw),c=fin(raw.replace(/[^א-ת]/g,''));const P=pool();let keys=[c];
 if(abbr){keys=[];for(const pre of ['','ו','ש','ה','ב','ל','מ','כ','וש','שה','וה','ומ','מש'])if(c.startsWith(pre)){const x=ABBR[c.slice(pre.length)];if(x)for(const full of x)keys.push(fin(pre+full));}}
 const isAbbrLemma=ms.some(m=>/קיצור/.test(m.tag||''));const out=new Map();
 for(const k of keys){const m=P.get(k);if(!m)continue;for(const a of m.values()){if(/(^H|\/)Np/.test(a.morph))continue;if(isAbbrLemma?!abbr:!ms.some(mm=>MG.agrees(a,mm)))continue;
  out.set(a.lemma+'|'+a.morph,{...a,method:'safran-form-maagarim-passage',rules:[...new Set([...(a.rules||[]),MG.RULE])],evidence:{source:'Ma’agarim',wordId:ev.wordId,url:ev.url,scope:'passage'}});}}
 return out.size<=4?[...out.values()]:[];}let ENGINE=null;const engine=()=>ENGINE||(ENGINE=require('../mishnah-morph/complete-moed-nashim.cjs').buildEngine());
const LEMMA_RULE='maagarim-lemma',LEMMA_INFO={label:'Form aus der Bildpunktierung abgeleitet; Grundform durch Ma’agarim an anderer Mischnastelle belegt',refs:['Flexionsregeln Safrans (Präfixe, Pronominalsuffixe, Verbformen) an der am Bild gelesenen Punktierung','Ma’agarim – Historisches Wörterbuch der hebräischen Sprache: Grundform als Verb bzw. Nomen in der Mischna nach Hs. Kaufmann belegt (vom Nutzer abgefragt)']};
// Words still without analysis: Safran's inflection rules applied to the image-pointed form, kept only where
// Ma'agarim attests the head lemma (as the same kind of word) elsewhere in the Mishnah.
function lemmaCandidates(word,title){if(!/[\u05b0-\u05bb\u05c7]/.test(word)||/[׳'’]/.test(word))return [];const out=[];const cs=[...word.normalize('NFD').matchAll(/([א-ת])([\u0591-\u05c7]*)/g)],pre=cs.at(-2)?.[2]||'';
 for(const a of engine().analyze(word,title)){if(a._genderOnly)continue;
  // Proper names only from a reviewed source; a 3fs suffix on a noun needs qamats (or mappiq) at the end.
  if(/(^H|\/)Np/.test(a.morph))continue;if(/N[^/]*\/Sp3fs$/.test(a.morph)&&!/[\u05b8]/.test(pre)&&!/\u05bc/.test(cs.at(-1)?.[2]||''))continue;const x=MG.confirmLemma(a,MLEM);if(!x)continue;const{_sourceWord,_scopeTitles,_priority,_genderOnly,dictionaryEvidence,note,...c}=a;out.push({...c,method:'image-pointing-inflection-maagarim-lemma',rules:[...new Set([...(c.rules||[]).filter(r=>!/^rabbinic|^moed|^nashim/.test(r)),LEMMA_RULE])],evidence:{source:'Ma’agarim',lemma:x.lemma,links:x.links,scope:'lemma'}});}
 return [...new Map(out.map(a=>[a.lemma.normalize('NFD').replace(/[^א-ת/]/g,'')+'|'+a.morph,a])).values()];}
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),clone=x=>JSON.parse(JSON.stringify(x));
const FIN={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
const cons=s=>String(s).replace(/[^א-ת]/g,'').replace(/[ךםןףץ]/g,c=>FIN[c]);
const near=(x,y)=>{const a=cons(x),b=cons(y);if(a===b)return true;if(/['׳’]$/.test(x)&&a.length>=1&&b.startsWith(a))return true;const s=t=>t.replace(/[וי]/g,'');return s(a)===s(b)&&s(a).length>=2;};
function lcs(a,b){const n=a.length,m=b.length,T=Array.from({length:n+1},()=>new Int32Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)T[i][j]=near(a[i],b[j])?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);const map=new Map();let i=0,j=0;while(i<n&&j<m){if(near(a[i],b[j])){map.set(i,j);i++;j++;}else if(T[i+1][j]>=T[i][j+1])i++;else j++;}return map;}
const POINTS=/[֑-ׇ]/g;
const DONOR='manuscript-images';
const RULE={label:'Analysekandidat; nicht am Kontext geprüft',refs:['Safran: positionsgenaue Kandidatenanalyse (eigene Lexikon-, Präfix-, Paradigmen- und Kontextregeln)']};
function loadBook(root,title){
 const cat={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'mishnah-textcrit-catalog.js'),'utf8'),cat);
 const item=cat.window.MISHNAH_TEXTCRIT_CATALOG[title],c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,item.file),'utf8'),c);
 return {item,data:title==='Mishnah Berakhot'?c.window.MISHNAH_TEXTCRIT:c.window.MISHNAH_TEXTCRIT_BOOKS[title]};
}
function donorFor(root,title){for(const f of['mishnah-morph-data.js','mishnah-zeraim-data.js','mishnah-moed-data.js','mishnah-nashim-data.js']){const D=require(path.join(root,f));if(D.sources?.[title])return D;}
 // No candidate analyses yet (Nezikin): every word starts unresolved; Krauss and Ma'agarim stages may still fill it.
 return {sources:{[title]:{chapters:[]}},forms:[],rules:{}};}
function buildOne(root,slug){
 const T=TRACTATES[slug],title=T.title,rel=`own/${title}/he/${VERSION}.json`;
 const doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',rel),'utf8')),textHash=sha(JSON.stringify(doc.text));
 const {item,data:book}=loadBook(root,title),K=book.witnesses.K,B=donorFor(root,title),bsrc=B.sources[title];
 const units={},forms=[],chapters=[],index=new Map(),stats={words:0,tokens:0,carried:0,unaligned:0,noAnalysis:0,unitsWithoutPointing:0};
 const addForm=f=>{const k=f.key+'\u0000'+(f.donor??'');if(!index.has(k)){index.set(k,forms.length);const{donor,...g}=f;forms.push(g);}return index.get(k);};
 doc.text.forEach((chapter,ci)=>(chapter||[]).forEach((seg,mi)=>{
  if(seg==null)return; // a mishnah the manuscript does not have as a unit of its own (e.g. Sotah 9:4)
  const ref=(ci+1)+':'+(mi+1),u=K.units[ref];if(!u)throw new Error('No Digital Mishnah unit '+title+' '+ref);
  const pointed=[...String(seg).matchAll(/[א-ת□][א-ת\u0591-\u05c7□'’׳"]*/gu)].map(m=>m[0]);
  if(pointed.length!==u.words.length||pointed.some((w,i)=>w.replace(POINTS,'')!==u.words[i].text.replace(POINTS,'')))throw new Error('Image text differs from Digital Mishnah words '+title+' '+ref);
  // Pointed copy of the unit: same words, same gaps between them; offsets recomputed.
  let off='',at=0;const words=u.words.map((w,i)=>{off+=u.offsetText.slice(at,w.start);const start=off.length;off+=pointed[i];at=w.end;stats.words++;
   return {...clone(w),start,end:off.length,text:pointed[i],originalWord:w.text,originalStart:w.start,originalEnd:w.end,pointingStatus:pointed[i]!==w.text?'image':'unpointed'};});
  off+=u.offsetText.slice(at);
  const{raw,...rest}=u;units[ref]={...clone(rest),text:off.replace(/\s+/g,' ').trim(),offsetText:off,originalOffsetText:u.offsetText,words};
  const ours=M.tokens(off),docTokens=M.tokens(String(seg));
  if(ours.length!==docTokens.length||ours.some((t,i)=>t.key!==docTokens[i].key))throw new Error('Token drift '+title+' '+ref);
  const bIds=bsrc.chapters[ci]?.[mi]||[],map=lcs(ours.map(t=>t.word),bIds.map(id=>B.forms[id].word));
  // Context (Segal §§379–381; Pérez Fernández Unit 11.2–5): a masculine singular noun without article,
  // directly followed by a noun (not adjective, not ו-joined), stands in the construct state.
  const analysesAt=i=>{const id=map.has(i)?bIds[map.get(i)]:null;return id==null?[]:B.forms[id].analyses||[];};
  const headOnlyNoun=aa=>aa.length&&aa.every(a=>{const p=a.morph.slice(1).split('/'),last=p.filter(x=>/^[NAVP]/.test(x)).at(-1)||'';return /^N[cp]/.test(last)&&!p.includes('Td')&&!/^C/.test(p[0]);});
  const toConstruct=(a,next)=>{const p=a.morph.slice(1).split('/'),k=p.length-1;if(k<0||!/^Nc[mb]sa$/.test(p[k])||p.includes('Td')||/^S/.test(p[k]))return a;if(process.env.NO_CTX||!headOnlyNoun(next))return a;p[k]=p[k].slice(0,4)+'c';return {...a,morph:'H'+p.join('/'),rules:[...new Set([...(a.rules||[]),'context-construct'])]};};
  const formAt=(tk,i)=>{
   stats.tokens++;const key=M.normalize(tk.word),id=map.has(i)?bIds[map.get(i)]:null,b=id==null?null:B.forms[id];
   if(b?.analyses?.length){stats.carried++;const next=analysesAt(i+1),ctx=b.analyses.map(a=>toConstruct(a,next)),changed=ctx.some((a,k)=>a!==b.analyses[k]);if(changed)stats.contextConstruct=(stats.contextConstruct||0)+1;return {donor:changed?id+'c':id,word:tk.word,key,status:b.status,analyses:ctx.map(a=>{const{note,...rest}=a;if(note&&!/Be.?eri/i.test(note))rest.note=note;return {...rest,rules:[...new Set([...(a.rules||[]).filter(r=>r!=='kaufmann-pointing-transfer'),'position-candidate'])]};}),hints:b.hints||[],count:1};}
   if(b)stats.noAnalysis++;else stats.unaligned++;
   return {donor:null,word:tk.word,key,status:'unresolved',analyses:[],hints:['Noch keine Bestimmung für dieses Wort.'],count:1};
  };
  (chapters[ci]=chapters[ci]||[])[mi]=ours.map((tk,i)=>{
   const kk=KRAUSS.find(title.replace(/^Mishnah /,'')+' '+ref,tk.word);
   // Krauss origin note on Safran's own analyses whose head lemma is the cited headword.
   const add=g=>{if(kk&&kk.greek&&g.analyses.some(a=>!a.loanword&&KR.sameLemma(a,kk))){g={...g,donor:(g.donor??'')+'|kr'+kk.entry,analyses:g.analyses.map(a=>!a.loanword&&KR.sameLemma(a,kk)?{...a,loanword:{language:'Griechisch',form:kk.greek,source:'Krauss'}}:a)};stats['krauss-origin']=(stats['krauss-origin']||0)+1;}return addForm(g);};
   const f=formAt(tk,i),r=MG.apply(tk.word,f.analyses,EVIDENCE.get(title,ref,tk.word),LEX);
   // Loanwords: Ma'agarim's headword is a normalised spelling (אַפּוֹטְרוֹפּוּס) that the manuscript's spelling
   // (אַפִּיטְרוֹפִּים) need not match letter by letter; accepted as noun of that headword when the consonant
   // skeletons are close after the usual Greek/Latin letter equivalences.
   if((!r||r.change==='hint')&&!f.analyses.length){const fa=foreignCandidates(tk.word,EVIDENCE.get(title,ref,tk.word));
    if(fa.length){stats['maagarim-loanword-filled']=(stats['maagarim-loanword-filled']||0)+1;
     return add({...f,donor:'mloan:'+sha(JSON.stringify(fa)),status:fa.length===1?'candidate':'ambiguous',analyses:fa,hints:f.hints.filter(h=>!/^Noch keine Bestimmung/.test(h))});}}
   // Ma'agarim gives the analysis at this passage, but neither its tags nor the inflection rules yield the form
   // (irregular forms such as הָיָה, לִהְיוֹת; abbreviations such as אוֹמ׳, שנ׳, ר׳): take the analyses Safran's own
   // candidate data give for the same (or, for an abbreviation, the completed) spelling elsewhere, if they agree.
   if((!r||r.change==='hint')&&!f.analyses.length&&EVIDENCE.get(title,ref,tk.word)){const ev=EVIDENCE.get(title,ref,tk.word),pa=poolCandidates(tk.word,ev);
    if(pa.length){stats['maagarim-pool-filled']=(stats['maagarim-pool-filled']||0)+1;const next=analysesAt(i+1),an=pa.map(a=>toConstruct(a,next));
     return add({...f,donor:'mpool:'+sha(JSON.stringify(an)),status:an.length===1?'candidate':'ambiguous',analyses:an,hints:f.hints.filter(h=>!/^Noch keine Bestimmung/.test(h))});}}
   // Ma'agarim gives the analysis at this passage but no form could be built from its tags (e.g. with a prefix):
   // Safran's inflection rules on the image-pointed word, kept only where they agree with that analysis.
   if((!r||r.change==='hint')&&!f.analyses.length&&EVIDENCE.get(title,ref,tk.word)){const ev=EVIDENCE.get(title,ref,tk.word),ms=(ev?.analyses||[]).filter(m=>m.lemmaConsonants);
    const ra=ms.length&&/[\u05b0-\u05bb\u05c7]/.test(tk.word)?[...new Map(engine().analyze(tk.word,title).filter(a=>!a._genderOnly&&!/(^H|\/)Np/.test(a.morph)&&ms.some(m=>MG.agrees(a,m))).map(a=>{const{_sourceWord,_scopeTitles,_priority,_genderOnly,dictionaryEvidence,note,...c}=a;return {...c,method:'image-pointing-inflection-maagarim-passage',rules:[...new Set([...(c.rules||[]).filter(x=>!/^rabbinic|^moed|^nashim/.test(x)),MG.RULE])],evidence:{source:'Ma’agarim',wordId:ev.wordId,url:ev.url,scope:'passage'}};}).map(a=>[a.lemma.normalize('NFD').replace(/[^א-ת/]/g,'')+'|'+a.morph,a])).values()]:[];
    if(ra.length){stats['maagarim-rules-filled']=(stats['maagarim-rules-filled']||0)+1;const next=analysesAt(i+1),an=ra.map(a=>toConstruct(a,next));
     return add({...f,donor:'mrules:'+sha(JSON.stringify(an)),status:an.length===1?'candidate':'ambiguous',analyses:an,hints:f.hints.filter(h=>!/^Noch keine Bestimmung/.test(h))});}}
   if(!r){
    // Krauss loanword whose article cites this passage, for words still without analysis.
    const k=!f.analyses.length&&kk,ka=k?KR.analyses(tk.word,k,LEX):[];
    if(!ka.length){
     const la=!f.analyses.length?lemmaCandidates(tk.word,title):[];
     if(!la.length)return add(f);
     stats['maagarim-lemma-filled']=(stats['maagarim-lemma-filled']||0)+1;
     return add({...f,donor:'mlemma:'+sha(JSON.stringify(la)),status:la.length===1?'candidate':'ambiguous',analyses:la,hints:f.hints.filter(h=>!/^Noch keine Bestimmung/.test(h))});
    }
    stats['krauss-filled']=(stats['krauss-filled']||0)+1;
    return add({...f,donor:'krauss:'+sha(JSON.stringify(ka)),status:ka.length===1?'candidate':'ambiguous',analyses:ka,hints:f.hints.filter(h=>!/^Noch keine Bestimmung/.test(h))});
   }
   const sk='maagarim-'+r.change+(r.scope&&r.scope!=='passage'?'-'+r.scope:'');stats[sk]=(stats[sk]||0)+1;
   const next=analysesAt(i+1),analyses=r.change==='filled'||r.change==='replaced'?r.analyses.map(a=>toConstruct(a,next)):r.analyses;
   const hints=r.change==='hint'?[...f.hints.filter(h=>!/^Noch keine Bestimmung/.test(h)),r.hint]:f.hints.filter(h=>!/^Noch keine Bestimmung/.test(h));
   const status=!analyses.length?'unresolved':analyses.length===1?'candidate':'ambiguous';
   return add({...f,donor:'maagarim:'+sha(JSON.stringify([analyses,hints])),status,analyses,hints});
  });
 }));
 const witnessSha256={D:K.sha256,P:book.witnesses.P?.sha256||null,C:book.witnesses.C?.sha256||null};
 const source={rel,versionTitle:VERSION,textHash,diplomaticSha256:K.sha256,witnessSha256,vocalized:true,transferred:false,provisional:true,pointingDonor:DONOR,referenceSha256:null,project:clone(book.source)};
 const rules=Object.fromEntries(Object.entries({...B.rules,'position-candidate':RULE,[MG.RULE]:MG.RULE_INFO,[KR.RULE]:KR.RULE_INFO,[LEMMA_RULE]:LEMMA_INFO,'context-construct':{label:'Status constructus aus dem Zusammenhang (folgendes Nomen)',refs:['Segal §§379–381','Pérez Fernández, Unit 11.2–5']}}).filter(([,r])=>!/Be.?eri/i.test(JSON.stringify(r))));
 require('../mishnah-morph/lexical-fixes.cjs').apply(forms); // gezielte Berichtigungen (z. B. הַנָּשִׂיא als Nomen)
 const out={version:1,format:'kaufmann-image-reading-v1',title,edition:VERSION,coordinate:clone(book.coordinate||item.coordinate),source,sources:{[title]:{rel,textHash,chapters}},units,forms,rules,witnessSha256,coverage:stats,
  // The witness alignment is the Digital Mishnah one (mishnah-textcrit); the reader adds the identity row D.
  interlinearFrom:'mishnah-textcrit',
  provenance:{pointing:'Vowel signs decided at the Kaufmann A50 page images (tools/mishnah/build_kaufmann_image_pointing.cjs); letters without a decision unpointed.',analysis:'Safran’s own candidate analyses carried to aligned word positions (consonants, abbreviation, or letters apart from ו/י); not reviewed. Where the reviewer looked a word up in Ma’agarim (tools/mishnah-morph/maagarim-moed-evidence.json), its lemma and, for verbs, stem and tense select or replace the candidates; a word form looked up at two or more passages with one and the same result is also filled at its other passages where Safran has no candidate. Words still without analysis are taken from Krauss, Lehnwörter II, where the article for that headword cites this passage. No Accordance data.',manuscript:'Digital Mishnah Kaufmann transcription, CC BY 4.0'}};
 const file=`mishnah-kaufmann-image/${slug}.js`,global='MISHNAH_KAUFMANN_IMAGE_'+slug.toUpperCase().replace(/-/g,'_')+'_DATA';
 fs.writeFileSync(path.join(root,file),'// Generated by tools/mishnah/build_kaufmann_image_reading.cjs; image pointing, witness alignment and candidate analyses, not reviewed.\n(function(D){if(typeof module!=="undefined"&&module.exports)module.exports=D;else window.'+global+'=D;})('+JSON.stringify(out)+');\n');
 return {item:{file,global,versionTitle:VERSION,rel,textHash,chapters:doc.text.length},stats};
}
function build({root=ROOT}={}){
 fs.mkdirSync(path.join(root,'mishnah-kaufmann-image'),{recursive:true});
 const catalog={},summary={};
 for(const slug of Object.keys(TRACTATES)){const{item,stats}=buildOne(root,slug);catalog[TRACTATES[slug].title]=item;summary[TRACTATES[slug].title]=stats;}
 fs.writeFileSync(path.join(root,'mishnah-kaufmann-image-catalog.js'),'// Generated by tools/mishnah/build_kaufmann_image_reading.cjs.\nwindow.MISHNAH_KAUFMANN_IMAGE_CATALOG='+JSON.stringify(catalog)+';\n');
 return summary;
}
if(require.main===module){const s=build(),t={};for(const v of Object.values(s))for(const[k,n]of Object.entries(v))t[k]=(t[k]||0)+n;console.log(JSON.stringify({total:t}));}
module.exports={build,DONOR};
