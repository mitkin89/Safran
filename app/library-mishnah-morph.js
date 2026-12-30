// Corpus-bound candidate analyses for vocalized Kaufmann reading and working editions.
window.LibraryMishnahMorph=(()=>{
 'use strict';
 const TITLES=['Mishnah Berakhot','Mishnah Peah','Mishnah Demai','Mishnah Kilayim','Mishnah Sheviit','Mishnah Terumot','Mishnah Maasrot','Mishnah Maaser Sheni','Mishnah Challah','Mishnah Orlah','Mishnah Bikkurim'],VERSION="Mishnah based on the Kaufmann manuscript, edited by Dan Be'eri";
 const DERIVED_VERSION="Kaufmann A50 (Digital Mishnah), vocalized after Be'eri";
 const ACCORDANCE_VERSION='Kaufmann A50 (Digital Mishnah), provisional Accordance pointing';
 const SCAFFOLD_VERSION='Kaufmann A50 (Digital Mishnah), diplomatic scaffold';
 const IMAGE_VERSION='Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images';
 const MOED=['Mishnah Shabbat','Mishnah Eruvin','Mishnah Pesachim','Mishnah Shekalim','Mishnah Yoma','Mishnah Sukkah','Mishnah Beitzah','Mishnah Rosh Hashanah',"Mishnah Ta'anit",'Mishnah Megillah','Mishnah Moed Katan','Mishnah Chagigah'];
 const beeriTitle=title=>TITLES.includes(title)||MOED.includes(title);
 const imageEdition=(title,version)=>version===IMAGE_VERSION&&title==='Mishnah Berakhot'&&!window.MISHNAH_KAUFMANN_IMAGE_CATALOG?.[title];
 const workingVersion=v=>v===ACCORDANCE_VERSION||v===SCAFFOLD_VERSION||v===IMAGE_VERSION;
 const donorOf=v=>v===SCAFFOLD_VERSION?null:v===IMAGE_VERSION?'manuscript-images':'Accordance';
 const derivedVersion=v=>v===DERIVED_VERSION||workingVersion(v);
 const accordanceItem=(title,version)=>{const all=[window.MISHNAH_ACCORDANCE_CATALOG?.[title],window.MISHNAH_KAUFMANN_KODASHIM_CATALOG?.[title],window.MISHNAH_KAUFMANN_IMAGE_CATALOG?.[title],title==='Mishnah Berakhot'?{file:'mishnah-kaufmann-accordance-data.js',global:'MISHNAH_KAUFMANN_ACCORDANCE_DATA'}:null].filter(Boolean);return version?all.find(i=>(i.versionTitle||ACCORDANCE_VERSION)===version)||null:all[0]||null;};
 const supportedDerived=(title,version)=>workingVersion(version)&&!!accordanceItem(title,version)||title==='Mishnah Berakhot'&&version===DERIVED_VERSION;
 const editionLabel=v=>v===IMAGE_VERSION?'Digital Mishnah · Punktierung nach den Handschriftenbildern':v===SCAFFOLD_VERSION?'Digital Mishnah · Kaufmann · ohne ergänzte Punktierung':v===ACCORDANCE_VERSION?'Digital Mishnah · vorläufige Punktierung · nicht am Manuskript geprüft':'Digital Mishnah · Punktierung nach Be’eri · teilweise/offen';
 const rabbinicScope=()=>({id:[...RABBINIC_DICTIONARIES],name:'Jastrow · Levy · Krauss'});
 const RABBINIC_DICTIONARIES=['d895bc1c727b','e8d290b744f6','d701423861c6']; // Jastrow, Levy, Krauss
 const IGNORE='small,sup,.note,.footnote,a.aref,.aref,.mci-labels,.mci-witness,.mci-open,.mci-insertion,.mci-note,.mci-coverage-notice,.mci-unbased-notice,.mgi-cell,.mgi-label,.mgi-notice,.mgi-open';
 function imageURL(url){
  try{const u=new URL(url),prefix='/download/Mishnah_Kaufman_ms/',file=decodeURIComponent(u.pathname.slice(prefix.length));return u.protocol==='https:'&&u.hostname==='archive.org'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.startsWith(prefix)&&/^[^/\\?#]+\.jpg$/i.test(file)&&!file.includes('..')?u.href:null;}catch{return null;}
 }
 function sourceWord(unit,token){const index=unit?.words?.findIndex(w=>w.start<=token.start&&w.end>=token.end);return index>=0?{id:unit.id+'/word/'+index,index,word:unit.words[index]}:null;}
 function boundImageEvidence(data,evidence,id){
  if(!derivedVersion(data?.source?.versionTitle)||!data?.title||evidence?.title!==data.title||evidence.targetTextHash!==data.source.textHash||evidence.diplomaticSha256!==data.source.diplomaticSha256)return null;
  const match=/^(.+)\/word\/(\d+)$/.exec(id||''),unit=match&&Object.values(data.units||data.base||{}).find(u=>u.id===match[1]),word=unit?.words[Number(match?.[2])],record=evidence.words?.[id];
  return word&&record&&record.originalWord===word.originalWord?record:null;
 }
 function observedFeatures(originalWord,features){
  const letters=Array.from(String(originalWord||'')).filter(c=>/[א-ת]/u.test(c));
  return (Array.isArray(features)?features:[]).map(f=>f&&({...f,marks:typeof f.marks==='string'?Array.from(f.marks):f.marks})).filter(f=>f&&Number.isInteger(f.letterIndex)&&f.letterIndex>=0&&f.letterIndex<letters.length&&['clear','uncertain'].includes(f.certainty)&&Array.isArray(f.marks)&&f.marks.length>0&&f.marks.every(m=>typeof m==='string'&&/^[\u05b0-\u05bd\u05bf\u05c1\u05c2\u05c7]$/u.test(m))).map(f=>({letterIndex:f.letterIndex,letter:letters[f.letterIndex],marks:[...new Set(f.marks)],certainty:f.certainty}));
 }
 // These are literal image observations, separate from inferred form candidates.
 function accordanceTagDescription(raw,t=s=>s){
  const labels={cm:'Substantiv',prop:'Eigenname',indp:'selbständiges Pronomen',adv:'Adverb',intr:'Fragewort',intrj:'Interjektion',gent:'Herkunftsbezeichnung',obj:'Objektmarker',art:'bestimmter Artikel',prp:'Präposition',prpArt:'Präposition mit Artikel',cnj:'Konjunktion',rel:'Relativpartikel',ng:'Verneinung',qal:'Qal',nif:'Nifal',pi:'Piel',pual:'Pual',pul:'Pual',hif:'Hifil',hof:'Hofal',htpl:'Hitpael',hitp:'Hitpael',nitp:'Nitpael',ntpal:'Nitpael',plpl:'Pilpel',prf:'Perfekt',imprf:'Imperfekt',impr:'Imperativ',prt:'Partizip',pasP:'passives Partizip',infC:'Infinitiv constructus',infA:'Infinitiv absolutus',ms:'maskulin',fm:'feminin',com:'gemeinsames Geschlecht',bth:'beide Geschlechter',sg:'Singular',pl:'Plural',du:'Dual',cnst:'Status constructus',abs:'absolut',crd:'Kardinalzahl',ord:'Ordinalzahl','1':'1. Person','2':'2. Person','3':'3. Person'};
  return String(raw||'').trim().split(/[\s;|]+/).filter(Boolean).map(x=>labels[x]?t(labels[x]):x).join(' · ');
 }
 function accordanceCard(form,data,sourceWordId,esc,t=s=>s){
  const e=form?.accordanceMorphology,empty={html:'',badge:null,hasEvidence:false,hasIndividual:false};
  if(e?.version!==1||!sourceWordId||e.sourceWordId!==sourceWordId||!data?.source?.textHash||e.sourceTextHash!==data.source.textHash||!['observed','conflicting','review'].includes(e.status))return empty;
  const rows=(Array.isArray(e.observations)?e.observations:[]).filter(o=>o&&typeof o.tags==='string'&&o.tags.trim()&&typeof o.lex==='string'&&['individual','group','review'].includes(o.eligibility));
  if(!rows.length)return empty;
  const hasIndividual=rows.some(o=>o.eligibility==='individual'),conflicting=e.status==='conflicting',badge=t(conflicting?'Widersprüchliche Bestimmungen':hasIndividual?'Wortbestimmung':'Zuordnung offen');
  const html=`<section class="mhm-accordance-morphology" data-accordance-status="${esc(e.status)}"><h4>${esc(t('Wortbestimmung'))}</h4>${conflicting?`<p class="mhm-analysis-note">${esc(t('Die Bilder enthalten unterschiedliche Angaben; beide bleiben erhalten.'))}</p>`:''}${rows.map(o=>`<div class="mhm-accordance-observation" data-accordance-eligibility="${esc(o.eligibility)}">${o.eligibility==='group'?`<p class="mhm-word-group">${esc(t('Beleg für die ganze Wortgruppe; keine Einzelbestimmung dieses Fragments.'))}</p>`:o.eligibility==='review'?`<p class="mhm-analysis-note">${esc(t('Lesung oder Zuordnung unsicher; keine gesicherte Einzelbestimmung.'))}</p>`:''}<p><span class="muted">Lex</span> <bdi lang="he" dir="rtl">${esc(o.lex)}</bdi>${o.surface?` · <bdi lang="he" dir="rtl">${esc(o.surface)}</bdi>`:''}</p><p class="mhm-accordance-description">${esc(accordanceTagDescription(o.tags,t))}</p><p><span class="muted">Tag</span> <bdi dir="ltr">${esc(o.tags)}</bdi></p>${o.image?`<details class="mhm-grammar"><summary>${esc(t('Quelle und Prüfstand'))}</summary><small>Accordance · Mishna-Tagged (Kaufmann)<br>${esc(o.observedRef||'')}<br>${esc(o.image.file||'')}<br>SHA-256: ${esc(o.image.sha256||'')}<br>Drive-ID: ${esc(o.image.driveId||'')}</small></details>`:''}</div>`).join('')}<p class="mhm-analysis-note muted">${esc(t('KI-Ablesung der sichtbaren Lex-/Tag-Zeilen; nicht menschlich oder am Manuskript bestätigt. Nicht ausgewiesene Merkmale bleiben offen.'))}</p></section>`;
  return {html,badge,hasEvidence:true,hasIndividual};
 }
 // Interlinear findings belong to the selected source word, not its morphology.
 // Only plain text fields from the renderer's JSON contract enter the card.
 function germanInterlinearSection(word,esc,t=s=>s){
  const owner=word?.dataset?.mgiIssues!==undefined?word:word?.closest?.('[data-mgi-issues]');
  const raw=owner?.dataset?.mgiIssues;if(typeof raw!=='string')return '';
  let issues;try{issues=JSON.parse(raw);}catch{return '';}
  if(!Array.isArray(issues))return '';
  const statuses={wordNote:'Hinweis zur Wortübersetzung',uncertain:'Zuordnung unsicher',unrendered:'Nicht ausdrücklich wiedergegeben',addition:'Deutscher Zusatz an dieser Position',grouped:'Gemeinsame Übersetzung mehrerer Quellwörter'};
  const rows=issues.filter(issue=>issue&&typeof issue==='object'&&!Array.isArray(issue)&&typeof issue.kind==='string'&&Object.hasOwn(statuses,issue.kind)&&!(issue.kind!=='unrendered'&&typeof issue.de==='string'&&issue.de.trim()&&!/[\p{L}\p{N}]/u.test(issue.de))).map(issue=>{
   const text=key=>typeof issue[key]==='string'?issue[key].trim():'';
   const context=[text('label')||text('version'),text('ref')].filter(Boolean).join(' · '),origin=text('originRef'),de=text('de'),note=text('note');
   return `<div class="mhm-interlinear-issue" data-mgi-kind="${esc(issue.kind)}"><p><b>${esc(t(statuses[issue.kind]))}</b>${context?`<br><small>${esc(context)}</small>`:''}</p>${de?`<p lang="de" dir="ltr">„${esc(de)}“</p>`:''}${note?`<p class="mhm-analysis-note">${esc(note)}</p>`:''}${origin?`<small>${esc(t('Deutscher Quellenabschnitt'))}: ${esc(origin)}</small>`:''}</div>`;
  });
  return rows.length?`<section class="mhm-interlinear"><h4>${esc(t('Deutsche Interlinearzuordnung'))}</h4>${rows.join('')}</section>`:'';
 }
 const plainLemma=s=>String(s).normalize('NFD').replace(/[^\u05d0-\u05ea]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);
 // Schlüssel für „dasselbe Wort“ (Markierung im Kapitel, library-interlinear.js): Grundform ohne Vorsilben und Punktierung plus Wortart (n Nomen, v Verb).
 // Ohne bekannte Wortart passt beides; Partikeln, Pronomina, Präpositionen und Adverbien ergeben nichts.
 const FUNCTION_WORDS=new Set('את של על אל עד כי מן עם לא אין אינ יש אמ או גמ אפ אבל אלא הוא היא הנ המ זה זו זאת אלו אלה מה מי כל כדי כמ כמה לפי בינ אצל אחר תחת מאימתי אימתי אשר לכ הרי הא דא האי הני מאי אי לה לו'.split(' ').map(plainLemma));
 function lemmaKeys(a){
  const lemma=plainLemma(String(a?.head||a?.lemma||'').split('/').at(-1));
  if(!lemma)return [];
  const text=String(a.description||''),parts=String(a.morph||'').replace(/^[HA]/,'').split('/').filter(x=>x&&!/^S/.test(x)),main=parts.at(-1)||'';
  let kind='';
  if(main)kind=/^V/.test(main)?'v':/^[NA]/.test(main)?'n':'-';
  else if(/\b(Verb|Qal|Partizip|Infinitiv|Imperativ|Perfekt|Imperfekt)\b|Pi[ʿʾ]el|Pu[ʿʾ]al|Nif[ʿʾ]al|Hif[ʿʾ]il|Hof[ʿʾ]al|Hitpa|Pe[ʿʾ]al|Pa[ʿʾ]el|Af[ʿʾ]el|Itp/.test(text))kind='v';
  else if(/Substantiv|Nomen|Name|name|Titel|Adjektiv|Zahlwort/.test(text))kind='n';
  else if(/Partikel|Präposition|Konjunktion|pronomen|Pronomen|Fragewort|Adverb|Artikel/.test(text))kind='-';
  if(kind==='-'||!kind&&FUNCTION_WORDS.has(lemma))return [];
  return (kind?[kind]:['n','v','x']).map(k=>'r:'+lemma+':'+k);
 }
 function create({$,esc,getView,load,openDict,closeOther,openExternal,openPassage,openWordCard,openBavliAnchor,openQumranWord}){
  let data=null,dictionaryData=null,selectedImages=null,generation=0,popup=null,anchor=null,formsDialog=null,formsAnchor=null;
  const pending=new Map(),records=new WeakMap(),t=(s,...args)=>window.I18N?.t(s,...args)??s;
  const api=()=>window.MishnahMorph;
  function closePopup(){popup?.remove();popup=null;if(anchor){anchor.classList.remove('mhw-selected');anchor.removeAttribute('aria-expanded');}anchor=null;}
  function closeForms(){if(formsDialog){if(formsDialog.open)formsDialog.close();formsDialog.remove();}formsDialog=null;formsAnchor=null;}
  function close(){closePopup();closeForms();}
  function ready(title,version){
   const berakhot=title==='Mishnah Berakhot',work=accordanceItem(title,version),derived=supportedDerived(title,version),accordance=derived&&workingVersion(version),img=imageEdition(title,version),moed=MOED.includes(title),key=img?'berakhot-image':accordance?title+'/'+version:derived?'berakhot-derived':berakhot?'berakhot':moed?'moed':'zeraim';
   if(pending.has(key))return pending.get(key);
   const image=derived&&(accordance&&work?.imageFile&&work?.imageGlobal?{file:work.imageFile,global:work.imageGlobal}:berakhot?{file:accordance?'mishnah-kaufmann-accordance-image-data.js':'mishnah-kaufmann-image-data.js',global:accordance?'MISHNAH_KAUFMANN_ACCORDANCE_IMAGE_DATA':'MISHNAH_KAUFMANN_IMAGE_DATA'}:null);
   const promise=Promise.all([
    load('mishnah-morph.js',()=>window.MishnahMorph),
    img?load('mishnah-kaufmann-image-morph-data.js',()=>window.MISHNAH_KAUFMANN_IMAGE_MORPH_DATA):derived?load(accordance?work.file:'mishnah-kaufmann-berakhot-data.js',()=>accordance?window[work.global]:window.MISHNAH_KAUFMANN_BERAKHOT_DATA):berakhot?load('mishnah-morph-data.js',()=>window.MISHNAH_MORPH_DATA):moed?load('mishnah-moed-data.js',()=>window.MISHNAH_MOED_DATA):load('mishnah-zeraim-data.js',()=>window.MISHNAH_ZERAIM_DATA),
    load('mishnah-meanings.js',()=>window.MishnahMeanings),
    load('mishnah-dictionary-data.js',()=>window.MISHNAH_DICTIONARY_DATA),
    image?load(image.file,()=>window[image.global]).catch(()=>null):null
   ]).then(([,d,,dictionary,images])=>({data:d,dictionary,images})).catch(err=>{pending.delete(key);throw err;});
   pending.set(key,promise);return promise;
  }
  // This is the same main-text projection as the corpus extractor: formatting
  // tags do not create word boundaries; editorial labels and notes do.
  function projection(txt){
   const walker=document.createTreeWalker(txt,NodeFilter.SHOW_TEXT),nodes=[];let text='';
   // Source commentary stays in its labelled note. Its bound Kaufmann words
   // still need cards; only note labels and comparison metadata are excluded.
   for(let n;(n=walker.nextNode());){const sourceNoteWord=n.parentElement.closest('.mci-note .mci-base-word[data-vocalized-word]');if(n.parentElement.closest(IGNORE)&&!sourceNoteWord){text+=' ';continue;}nodes.push({node:n,start:text.length,end:text.length+n.nodeValue.length});text+=n.nodeValue;}
   return {text,nodes};
  }
  function locate(nodes,pos){return nodes.find(n=>n.start<=pos&&pos<n.end);}
  function decorate(cell,doc,ch,m){
   if(cell.dataset.mishnahMorphReady)return;
   const txt=cell.querySelector('.txt');if(!txt)return;
   const projected=projection(txt),tokens=api().tokens(projected.text),ids=api().match(data,doc.entry.title,ch,m,tokens.map(x=>x.word));
   if(!ids||ids.length!==tokens.length){cell.dataset.mishnahMorphState='unmatched';return;}
   // Prepare all ranges before changing the DOM. Reverse order leaves earlier
   // text-node offsets intact and preserves inline styling across word cuts.
   const ranges=tokens.map(token=>{const first=locate(projected.nodes,token.start),last=locate(projected.nodes,token.end-1);if(!first||!last)return null;const r=document.createRange();r.setStart(first.node,token.start-first.start);r.setEnd(last.node,token.end-last.start);return r;});
   if(ranges.some((r,i)=>!r||r.toString()!==tokens[i].word)){cell.dataset.mishnahMorphState='unmatched';return;}
   const unit=derivedVersion(data.source?.versionTitle)?data.units?.[ch+':'+m]:null;
   // Lexical tokens can split one diplomatic abbreviation; retain source spans.
   const sourceTokens=unit?api().tokens(unit.offsetText):[],sourceWords=sourceTokens.map(t=>sourceWord(unit,t)),pointing=sourceWords.map(w=>w?.word.pointingStatus);
   for(let i=tokens.length-1;i>=0;i--){
    const span=document.createElement('span'),open=unit&&sourceTokens.length===tokens.length&&sourceTokens[i]?.word===tokens[i].word&&pointing[i]==='open';span.className='mhw'+(open&&!ranges[i].startContainer.parentElement?.closest('.kpt-open')?' muted kpt-open':'');if(open)span.title=t('Punktierung offen; Schreibweise oder Wortzuordnung nicht gesichert.');span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-label',t('Wortbestimmung für {} öffnen',tokens[i].word));
    if(unit&&sourceTokens.length===tokens.length&&sourceTokens[i]?.word===tokens[i].word&&sourceWords[i])span.dataset.kaufmannWord=sourceWords[i].id;
    span.append(ranges[i].extractContents());ranges[i].insertNode(span);
    records.set(span,{id:ids[i],word:tokens[i].word,key:tokens[i].key,rel:doc.entry.rel,chapter:ch,mishnah:m,data,dictionaryData,imageData:selectedImages,sourceWordId:span.dataset.kaufmannWord,pointingStatus:unit&&sourceTokens.length===tokens.length&&sourceTokens[i]?.word===tokens[i].word?pointing[i]:undefined});
   }
   cell.dataset.mishnahMorphReady='1';cell.dataset.mishnahMorphState='matched';
  }
  function mismatch(cell){
   for(const word of cell.querySelectorAll('.mhw')){records.delete(word);word.replaceWith(...word.childNodes);}
   delete cell.dataset.mishnahMorphReady;cell.dataset.mishnahMorphState='source-mismatch';
  }
  async function refresh(){
   const token=++generation;close();
   const view=getView(),path=view?.sections?.[view.idx]?.path;
   if((!beeriTitle(view?.group?.title)&&!accordanceItem(view?.group?.title))||!Array.isArray(path)||path.length!==1||!Number.isInteger(path[0]))return;
   const cells=[...$('#rOut').querySelectorAll('.cell[data-mishnah-morph]')];if(!cells.length)return;
   for(const cell of cells){
    if(!cell.isConnected)continue;
    const doc=view.loaded.find(d=>d.entry.rel===cell.dataset.rel),version=doc?.entry.versionTitle||doc?.versionTitle;
    if(doc?.entry.title!==view.group.title||version!==VERSION&&!supportedDerived(view.group.title,version)&&!imageEdition(view.group.title,version)){mismatch(cell);continue;}
    let selected;try{selected=await ready(view.group.title,version);}catch{mismatch(cell);continue;}
    if(token!==generation||getView()!==view||view.sections?.[view.idx]?.path?.[0]!==path[0])return;
    data=selected.data;dictionaryData=selected.dictionary;selectedImages=selected.images;const source=data?.sources?.[view.group.title];
    if(!source||version===SCAFFOLD_VERSION&&(data.source?.vocalized!==false||data.source?.referenceSha256!==null)||doc.textHash!==source.textHash||workingVersion(version)&&accordanceItem(view.group.title,version)?.rel&&(source.rel!==accordanceItem(view.group.title,version).rel||source.textHash!==accordanceItem(view.group.title,version).textHash)||derivedVersion(version)&&(doc.entry.rel!==source.rel||data.source?.versionTitle!==version||workingVersion(version)&&(!data.source.provisional||data.source.pointingDonor!==donorOf(version)))){mismatch(cell);continue;}
    const label=cell.closest('.row')?.dataset.l;if(!/^[1-9]\d*$/.test(label||''))continue;
    decorate(cell,doc,path[0]+1,Number(label));
   }
  }

  function description(a){
   if(a.academy||a.dictionaries)return a.description;
   if(a.partialFeatures){const p=a.partialFeatures,gender={m:'m.',f:'f.',c:'m./f.'}[p.gender],number={s:'Sg.',p:'Pl.',d:'Du.'}[p.number],prefix=p.prefixes?.length?window.Morph?.decode('H'+p.prefixes.join('/'),a.lemma)?.segs?.map(s=>[s.pos,s.info].filter(Boolean).map(t).join(' · ')).join(' + '):'';return [t('Teilbestimmung: nominale Form; Wortart im Kontext offen'),gender,number,p.state==='c'?t('Status constructus'):null,p.suffix?t('mit Pronominalsuffix')+' '+p.suffix:null,prefix].filter(Boolean).join(' · ');}
   const decoded=window.Morph?.decode(a.morph,a.lemma);
   return decoded?.segs?.map(s=>[s.pos,s.stem,s.tense,s.info].filter(Boolean).map(s=>t(s)).join(' · ')).join(' + ')||t('Keine vollständige Formenbestimmung.');
  }
  function levyGlossFor(W,head){ // Levys erste Bedeutung nur, wenn die Punktierung zum Stichwort passt (כֹּפֶר Lösegeld ≠ כָּפָר Dorf)
    const k=String(head).normalize('NFD').replace(/[^\u05d0-\u05ea]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]),x=W?.[k];if(!x?.dg)return '';
    const p=String(head).normalize('NFD').replace(/[\u0591-\u05af\u05bc\u05bd\u05bf\u05c0\u05c3-\u05c6]/g,'').replace(/[^\u05b0-\u05bb\u05c1\u05c2\u05c7\u05d0-\u05ea]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]),pointed=/[\u05b0-\u05bb]/.test(p);
    if(!pointed)return x.dgs?'':x.dg;
    if(x.dgs){const m=x.dgs.find(a=>a[0]===p);return m?m[1]:'';}
    return x.dp&&x.dp!==p?'':x.dg;}
  function headLemma(a){if(a.head)return a.head;return api().headLemma?api().headLemma(a):String(a.lemma||'').split('/').at(-1);}
  function meaning(a){
   if(a.gloss&&a.method==='grammar')return '<p class="mhm-meaning"><span class="muted">'+esc(t('Mögliche Bedeutung'))+'</span> '+esc(a.gloss)+'</p>';
   if(a.gemara||a.corpus)return '';
   if(a.dictionaries)return '<p class="mhm-meaning muted">'+esc(t('Die Bedeutung im Satz bleibt offen.'))+'</p>';
   const result=window.MishnahMeanings?.lookup(a,window.I18N?.lang||'de');
   if(a.academy&&!result&&(window.I18N?.lang||'de')==='de'){
    const key=headLemma(a).normalize('NFD').replace(/[^א-ת]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);
    const gloss=levyGlossFor(window.WORD_CARD_CATEGORIES,headLemma(a));
    if(gloss)return `<p class="mhm-meaning"><span class="muted">${esc(t('Bedeutung'))}</span> ${esc(gloss)} <small class="muted">${esc(t('Erste Bedeutungsangabe bei Levy'))}</small></p>`;
   }
   if(!result||!['editorial','dictionary'].includes(result.source))return `<p class="mhm-meaning muted">${esc(t('Noch keine Kurzbedeutung hinterlegt.'))}</p>`;
   const source=result.source==='dictionary'?'Kurzbedeutung nach Levy und Jastrow':'Redaktionelle Kurzbedeutung';
   return `<p class="mhm-meaning"><span class="muted">${esc(t('Bedeutung'))}</span> ${esc(result.text)} <small class="muted">${esc(t(source))}</small></p>`;
  }
  function loanword(a){
   const l=a.loanword;if(!l?.form||l.source!=='Krauss')return '';
   return `<p class="mhm-loanword"><small class="muted">${esc(t('Herkunftsangabe bei Krauss'))}</small><br>${esc(t(l.language))} · <bdi dir="ltr">${esc(l.form)}</bdi></p>`;
  }
  function maagarim(analyses,evidence){
   const m=evidence||(analyses||[]).find(a=>a.maagarim)?.maagarim;if(!m)return '';
   const links=(m.links||[]).filter(l=>/^https:\/\/maagarim\.hebrew-academy\.org\.il\//.test(l.url||''));
   // Links tragen die Stelle als Namen; dieselbe Stelle mehrfach (zwei Belege in einer Mischna) wird durchgezählt
   const name=l=>((l.title||'').replace(/^Mishnah /,'')+' '+(l.ref||'')).trim(),count={},seen={};links.forEach(l=>{count[name(l)]=(count[name(l)]||0)+1;});
   const label=l=>{const n=name(l)||t('Beleg');if(count[name(l)]<2)return n;seen[n]=(seen[n]||0)+1;return n+' ('+seen[n]+')';};
   const head=t(m.scope==='form'?'Ma’agarim: dieselbe Wortform an anderer Stelle':'Ma’agarim an dieser Stelle');
   return `<div class="mhm-maagarim"><div class="mhm-mg-head">${esc(head)}</div>${(m.analyses||[]).length?`<div class="mhm-mg-an"><bdi dir="rtl" lang="he">${esc(m.analyses.join(' | '))}</bdi></div>`:''}${links.length?`<div class="mhm-mg-links">${links.map(l=>`<a href="${esc(l.url)}" class="mhm-maagarim-link" rel="noopener">${esc(label(l))} ↗</a>`).join(' ')}</div>`:''}</div>`;
  }
  function comparison(a){
   const c=a.comparison;if(c?.status!=='visually-checked'||c.module!=='Mishna-Tagged (Kaufmann)')return '';
   return `<details class="mhm-grammar mhm-comparison"><summary>${esc(t('Quelle und Prüfstand'))}</summary><p>${esc(c.module)} · ${esc(c.ref)}</p><p><span class="muted">Lex</span> <bdi lang="he" dir="rtl">${esc(c.lex)}</bdi><br><span class="muted">Tag</span> ${esc(c.tags)}</p>${c.suffixFeatures?`<p>${esc(t('Suffixmerkmale redaktionell ergänzt; im Bild nicht gesondert ausgewiesen.'))}</p>`:''}<small>${esc(c.file)}<br>Drive-ID: ${esc(c.driveId)}</small></details>`;
  }
  function grammar(analyses,extra=[]){
   const ids=[...new Set(analyses.flatMap(a=>a.rules||[]))],rules=ids.map(id=>data.rules?.[id]).filter(r=>r?.label);
   if(Array.isArray(extra))rules.push(...extra);
   if(!rules.length)return '';
   return `<details class="mhm-grammar"><summary>${esc(t('Grammatik und Belege'))}</summary><ul>${rules.map(r=>`<li>${esc(r.label)}${r.refs?.length?`<small>${r.refs.map(ref=>esc(typeof ref==='string'?ref:ref.label||ref.citation||'')).filter(Boolean).join(' · ')}</small>`:''}</li>`).join('')}</ul></details>`;
  }
  function openRabbinicDictionary(query,only){
   if(only&&!RABBINIC_DICTIONARIES.includes(only.id))return;
   openDict(query,only||rabbinicScope());
  }
  function dictionaryHits(record){
   const hits=[...(dictionaryData?.forms?.[record.key]||[]),...(record.data.forms[record.id]?.dictionaryEvidence||[])];
   return hits.filter((h,i)=>RABBINIC_DICTIONARIES.includes(h.dictId)&&hits.findIndex(x=>x.dictId===h.dictId&&x.entry===h.entry)===i);
  }
  function dictionaryEvidence(record){
   const hits=dictionaryHits(record);if(!hits.length)return '';
   const labels={'reviewed-entry':'Redaktionell ausgewerteter Wörterbuchbeleg','lexical-base':'Lexikalische Grundlage des Formkandidaten','pointed-head':'Stichwort mit gleicher Vokalisierung','exact-head':'Stichworttreffer','consonantal-head':'Stichwort mit gleichen Konsonanten'};
   return `<details class="mhm-grammar mhm-dictionaries"><summary>${esc(t('Rabbinische Wörterbücher'))} (${hits.length})</summary><p class="muted">${esc(t('Suchtreffer bestätigen noch keine Wortart oder Bedeutung im Satz.'))}</p><ul>${hits.map((h,i)=>`<li><button type="button" data-mhm-evidence="${i}"><bdi lang="he" dir="rtl">${esc(h.head)}</bdi> · ${esc(h.dict)}</button><small>${esc(t(labels[h.match]||'Stichworttreffer'))}${h.queryKind==='possible-proclitic-remainder'?' · '+esc(t('Mögliche Restform nach Vorsilbe')):''}</small></li>`).join('')}</ul></details>`;
  }
  function provenance(form,record){
   if(record.data.source?.versionTitle!==ACCORDANCE_VERSION)return '';
   const p=form.provenance||{},pointing=p.pointing||{},analysis=p.analysis||{},translation=p.translation||{},accordance=accordanceCard(form,record.data,record.sourceWordId,esc,t);
   const named=source=>typeof source==='string'&&source?source:'keine Quelle zugeordnet';
   const open=record.pointingStatus==='open'||pointing.status==='open';
   return `<details class="mhm-grammar mhm-provenance"><summary>${esc(t('Herkunft und Prüfstand'))}</summary><p data-provenance="pointing"><b>${esc(t('Punktierung'))}</b>: ${esc(named(pointing.source))} · ${esc(t(open?'offen; keine Ersatzpunktierung':'vorläufig übertragen; nicht am Manuskript geprüft'))}${typeof pointing.divisionNote==='string'&&pointing.divisionNote.trim()?'<br><span class="mhm-reference-division-note">'+esc(pointing.divisionNote)+'</span>':''}${Array.isArray(pointing.cautions)?pointing.cautions.filter(c=>typeof c==='string'&&c.trim()).map(c=>'<br><span class="mhm-pointing-caution">'+esc(c.includes('Offener Bildkonflikt')?c:'Offener Bildkonflikt: '+c)+'</span>').join(''):''}</p><p data-provenance="analysis"><b>${esc(t('Wortbestimmung'))}</b>: ${esc(named(accordance.hasEvidence?'Accordance':analysis.source))} · ${accordance.hasEvidence?esc(t(accordance.hasIndividual?'sichtbare Lex-/Tag-Angaben aus dem Accordance-Bild; KI-Ablesung':'Accordance-Beleg vorhanden; Einzelzuordnung offen')):esc(t(analysis.kind==='contextual-rabbinic-lexicon'?'KI-Kontextprüfung mit rabbinischem Wörterbuch; Analysekandidat':analysis.kind==='rabbinic-grammar-candidate'?'Lexikon- und Grammatikkandidat; noch nicht mit Accordance abgeglichen':analysis.kind==='interlinear-word-group'?'Bestimmung der zusammengehörigen Quellteile; keine Änderung der Wortgrenzen':analysis.kind==='interlinear-position'?'automatisch aus eindeutiger Interlinearverknüpfung; Analysekandidat':form.analyses?.length?'bestehender Kandidat; nicht erneut geprüft':'keine Bestimmung zugeordnet'))}${analysis.pointingMatch===false?' · '+esc(t('abweichende Punktierung; Zuordnung offen')):''}${analysis.pointingMatch===false&&analysis.sourceWord?'<br>'+esc(t('Analyse bisher zu'))+': <bdi lang="he" dir="rtl">'+esc(analysis.sourceWord)+'</bdi>':''}</p><p data-provenance="translation"><b>${esc(t('Kurzbedeutung'))}</b>: ${esc(named(translation.source))} · ${esc(t(translation.kind==='contextual-rabbinic-lexicon'?'KI-Prüfung nach rabbinischem Wörterbuch':'nicht erneut geprüft'))}${translation.conditionalOnAnalysis?' · '+esc(t('abhängig von der vorgeschlagenen Bestimmung')):''}</p></details>`;
  }
  function imageLinks(record){
   const evidence=boundImageEvidence(record.data,record.imageData,record.sourceWordId);if(!evidence)return [];
   return [...new Set([...(evidence.locations||[]),...(evidence.reviews||[])].map(l=>l.folio))].map(folio=>({folio,url:imageURL(record.imageData.images?.[folio]?.url)})).filter(x=>x.url);
  }
  function imageEvidence(record){
   const e=boundImageEvidence(record.data,record.imageData,record.sourceWordId);if(!e)return '';
   const side=s=>s==='right'?'rechte Spalte':s==='left'?'linke Spalte':'Spalte offen',links=imageLinks(record),status=e.reviewStatus;
   const location=(e.locations||[]).map(l=>'Blatt '+l.folio+' · '+side(l.column)+(l.sourceLine?' · Quellzeile '+l.sourceLine:' · Zeile nicht nummeriert')+(l.placement==='margin-right'?' · rechter Rand':l.placement==='margin-left'?' · linker Rand':'')+(l.unnumberedLine?' · unnummerierte Zeile':'')).map(esc).join('<br>');
   const labels={clear:'KI-Bildlesung · als klar erfasst',uncertain:'KI-Bildlesung · unsicher / Teilpunktierung','not-visible':'KI-Bildlesung · nicht lesbar',conflicting:'Widersprüchliche KI-Bildlesungen'};
   const featureHTML=r=>{const features=observedFeatures(e.originalWord,r.observedFeatures);return features.length?`<div class="mhm-image-features"><p><b>${esc(t('Einzelzeichen (KI)'))}</b></p><ul>${features.map(f=>`<li class="mhm-image-feature"><bdi lang="he" dir="rtl">${esc(f.letter+f.marks.join(''))}</bdi> · ${esc('Buchstabe '+(f.letterIndex+1))} · ${esc(t(f.certainty==='clear'?'Einzelzeichen als klar erfasst':'Einzelzeichen unsicher'))}</li>`).join('')}</ul><p class="muted">${esc(t('Einzelzeichenbefunde bestätigen nicht die vollständige Wortpunktierung.'))}</p></div>`:'';};
   const readings=(e.reviews||[]).map(r=>`<div class="mhm-image-reading"><p>${esc(t(labels[r.status]||'KI-Bildlesung · unsicher'))} · ${esc('Blatt '+r.folio+' · '+side(r.column)+(r.line!=null?' · Bildzeile '+r.line:' · Bildausschnitt'))}</p>${r.reading?`<bdi lang="he" dir="rtl">${esc(r.reading)}</bdi>`:''}${featureHTML(r)}${r.notes?.length?`<details><summary>${esc(t('Hinweise zur Lesung'))}</summary><p>${r.notes.map(esc).join('<br>')}</p></details>`:''}</div>`).join('');
   return `<details class="mhm-grammar mhm-image-source" data-image-status="${esc(status)}"><summary>${esc(t('Kaufmann · Bildquelle'))}</summary><p>${location}</p>${status==='conflicting'?`<p>${esc(t(labels.conflicting))}</p>`:''}${readings||`<p class="mhm-image-location-only">${esc(t('Bisher nur Quellenort zugeordnet; keine Bildlesung erfasst.'))}</p>`}<p class="muted">${esc(t('Quellenort aus der Transkription; KI-Bildlesungen zur Nachprüfung. Keine abschließende Handschriftenprüfung.'))}</p>${links.map((l,i)=>`<button type="button" data-mhm-image="${i}">${esc(t('Manuskriptbild öffnen'))} · ${esc(l.folio)}</button>`).join('')}</details>`;
  }
  function position(){if(!popup||!anchor?.isConnected)return;const r=anchor.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;popup.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';popup.style.top=(r.bottom+h+8<=innerHeight?r.bottom+6:Math.max(8,r.top-h-6))+'px';}
  function showForms(lemma,record){
   const at=anchor,rows=api().forms(data,lemma);closePopup();closeForms();formsAnchor=at;
   formsDialog=document.createElement('dialog');formsDialog.id='mishnahMorphForms';formsDialog.setAttribute('aria-labelledby','mishnahMorphFormsTitle');
   const title=getView()?.group?.title;
   const passages=title==='Mishnah Berakhot'?api().formPassages(record.data,title,lemma):null;
   function references(row){
    if(!passages)return '';
    const hits=passages.get(api().normalize(row.word))||[];
    return `<td><details><summary>${esc(t('Fundstellen'))} (${hits.length})</summary>${hits.map(hit=>`<button type="button" data-mhm-chapter="${hit.chapter}" data-mhm-unit="${hit.mishnah}">${hit.chapter}:${hit.mishnah}${hit.count>1?' (×'+hit.count+')':''}</button>`).join(' ')}</details></td>`;
   }
   formsDialog.innerHTML=`<div class="mhm-dialog-head"><h3 id="mishnahMorphFormsTitle">${esc(t('Belegte Formen'))}: <bdi dir="rtl" lang="he">${esc(lemma)}</bdi></h3><button type="button" class="mhm-close" aria-label="${esc(t('Schließen'))}">✕</button></div><p class="mhm-badge">${esc(t('Mögliche Zuordnungen · maschinell'))}</p><p class="muted">${esc(t(derivedVersion(data.source?.versionTitle)?editionLabel(data.source.versionTitle):data.title==='Mishnah Berakhot'?'Vorkommen in der Kaufmann-Fassung von Mischna Berakhot.':'Vorkommen in der Kaufmann-Fassung von Seder Seraim.'))}</p>${rows.length?`<div class="mhm-table-scroll"><table><thead><tr><th>${esc(t('Form'))}</th><th>${esc(t('Vorkommen'))}</th><th>${esc(t('Mögliche Bestimmung'))}</th>${passages?`<th>${esc(t('Stellen'))}</th>`:''}</tr></thead><tbody>${rows.map(r=>`<tr><td><bdi dir="rtl" lang="he">${esc(r.word)}</bdi></td><td>${Number.isFinite(r.count)?r.count:'–'}</td><td>${[...new Set((r.analyses||[]).filter(a=>headLemma(a)===lemma).map(description))].map(esc).join('<br>')}</td>${references(r)}</tr>`).join('')}</tbody></table></div>`:`<p>${esc(t('Keine belegten Formen zugeordnet.'))}</p>`}`;
   formsDialog.addEventListener('click',e=>{
    const ref=e.target.closest('button[data-mhm-chapter]');
    if(!ref)return;
    closeForms();
    openPassage(record.rel,Number(ref.dataset.mhmChapter),Number(ref.dataset.mhmUnit));
   });
   formsDialog.querySelector('.mhm-close').onclick=closeForms;formsDialog.addEventListener('cancel',e=>{e.preventDefault();closeForms();});formsDialog.addEventListener('click',e=>{if(e.target===formsDialog)closeForms();});document.body.append(formsDialog);formsDialog.showModal();
  }
  // The reader verifies positions and text hashes. Resolve evidence on demand
  // so a long chapter does not allocate a complete card for every word.
  function bindAcademy(word,resolve){
   records.set(word,{word:word.textContent,key:api().normalize(word.textContent),resolve,
    data:{forms:[]},dictionaryData:window.MISHNAH_DICTIONARY_DATA});
   word.setAttribute('aria-label',t('Wortbestimmung für {} öffnen',word.textContent));
  }
  const kv=(key,html)=>`<div class="wkv"><span class="wk">${esc(key)}</span><div class="wv">${html}</div></div>`;
  // Gleicher Aufbau wie das Wortfenster im Tanach: Bedeutung groß unter dem Wort, Belege und Quellen zugeklappt
  function arrange(own,status){if(typeof own?.querySelector!=='function')return;
   const top=own.querySelector('.mhm-top'),list=[...own.querySelectorAll(':scope > .mhm-analysis')],badge=own.querySelector(':scope > .mhm-badge');
   if(list.length===1){const m=list[0].querySelector('.mhm-meaning:not(.muted)');if(m){const src=m.querySelector('small'),lab=m.querySelector('.muted'),sure=lab&&lab.textContent===t('Mögliche Bedeutung');lab?.remove();if(src){m.title=src.textContent;src.remove();}m.classList.add('whier');if(sure)m.title=t('Mögliche Bedeutung');top.after(m);}}
   const tpl=document.createElement('template');tpl.innerHTML=window.LibraryWordPopup?.more?.('',esc(t('Mehr zu Grammatik und Quellen')))||'<details class="wmore"><summary></summary></details>';const box=tpl.content.firstChild;
   if(badge&&!['ambiguous','partial','unresolved'].includes(status))box.append(badge);
   for(const n of [...own.children])if(n.matches('.mhm-interlinear,.mka-section,.mhm-maagarim,.mhm-hints,p.mhm-analysis-note,details'))box.append(n);
   if(list.length===1)box.append(...list[0].querySelectorAll('.mhm-analysis-note'));
   for(const b of own.querySelectorAll('.mhm-actions button'))for(const [long,short] of [['Gleiche Form suchen','Gleiche Form'],['Im Wörterbuch nachschlagen','Wörterbuch']])if(b.textContent.trim()===t(long)){b.title=t(long);b.textContent=t(short);}
   if(box.children.length>1)own.append(box);
  }
  function show(word){
   const record=records.get(word);if(!record||!word.isConnected||api().normalize(word.textContent)!==record.key)return;
   data=record.data;dictionaryData=record.dictionaryData;
   const same=word===anchor;closePopup();if(same)return;closeOther?.();
   const form=record.resolve?.()||api().form(data,record.id)||{status:'unresolved',analyses:[],hints:[]},analyses=form.analyses||[],labels={candidate:'Maschineller Vorschlag',ambiguous:'Mehrere mögliche Bestimmungen',partial:'Teilweise bestimmbar',unresolved:'Keine Bestimmung'};
   anchor=word;word.classList.add('mhw-selected');word.setAttribute('aria-expanded','true');popup=document.createElement('div');popup.id='mishnahMorphPopup';popup.setAttribute('role','dialog');popup.setAttribute('aria-label',t('Wortbestimmung'));
   const actions=analyses.filter((a,i)=>headLemma(a)&&!analyses.some(b=>b.cardEntry===a)&&analyses.findIndex(b=>a.academy?b.code===a.code:headLemma(b)===headLemma(a))===i);
   const unique=actions.map(headLemma),bare=x=>String(x||'').normalize('NFD').replace(/[^\u05d0-\u05ea]/g,''),shown=new Set(unique.map((l,i)=>unique.findIndex(m=>bare(m)===bare(l))===i?i:-1).filter(i=>i>=0)),accordance=accordanceCard(form,data,record.sourceWordId,esc,t);
   popup.innerHTML=`<div class="mhm-top"><bdi class="mhm-word" dir="rtl" lang="he">${esc(record.word)}</bdi><button type="button" class="mhm-close" aria-label="${esc(t('Schließen'))}">✕</button></div><div class="mhm-badge">${form.badge?esc(t(form.badge)):accordance.hasEvidence?esc(accordance.badge):`${form.status==='candidate'?'':esc(t('Maschinell'))+' · '}${esc(t(labels[form.status]||labels.unresolved))}`}</div>${derivedVersion(data.source?.versionTitle)?`<p class="mhm-analysis-note muted">${esc(t(editionLabel(data.source.versionTitle)))}${record.pointingStatus==='open'?' · '+esc(t('Punktierung offen')):''}</p>`:''}${form.morphologyWordGroup?`<p class="mhm-word-group">${esc(t('Zusammengehörige Quellteile'))}: <bdi lang="he" dir="rtl">${esc(form.morphologyWordGroup.parts.join(' + '))}</bdi> · ${esc(t('Die Bestimmung gehört zur ganzen Wortgruppe.'))}</p>`:''}${accordance.html}${accordance.hasEvidence&&analyses.length?`<h4>${esc(t('Weitere Formkandidaten'))}</h4><p class="mhm-analysis-note muted">${esc(t('Diese Kandidaten sind nicht durch die angezeigte Bildbestimmung bestätigt.'))}</p>`:''}${analyses.length?analyses.map(a=>`<div class="mhm-analysis">${kv(t('Grundform'),`<bdi dir="rtl" lang="he">${esc(headLemma(a))}</bdi>`)}${a.root?kv(t('Wurzel'),`<bdi dir="rtl" lang="he">${esc(a.root)}</bdi>`):''}${meaning(a)}${loanword(a)}${comparison(a)}${description(a)?kv(t('Form'),esc(description(a))):''}${a.note?`<p class="mhm-analysis-note muted">${esc(a.note.replace(/Accordance/g,'Vergleichsvorlage'))}</p>`:''}</div>`).join(''):accordance.hasEvidence?'':`<p class="mhm-unknown">${esc(t(form.unknown||'Für dieses Wort liegt keine zugeordnete Bestimmung vor.'))}</p>`}${maagarim(analyses,form.maagarim)}${(form.hints||[]).length?`<p class="mhm-hints">${form.hints.map(h=>esc((typeof h==='string'?h:h.label||h.text||'').replace(/Accordance/g,'Vergleichsvorlage'))).filter(Boolean).join(' · ')}</p>`:''}${provenance(form,record)}${imageEvidence(record)}${grammar(analyses,form.grammar)}${dictionaryEvidence(record)}<div class="mhm-actions">${unique.length?unique.map((lemma,i)=>shown.has(i)?`<div><button type="button" data-mhm-card="${i}">${esc(t('Wortkarte'))}${shown.size>1?' · <bdi lang="he" dir="rtl">'+esc(lemma)+'</bdi>':''}</button><button type="button" data-mhm-dict="${i}">${esc(t('Wörterbuch'))}${shown.size>1?` · <bdi lang="he" dir="rtl">${esc(lemma)}</bdi>`:''}</button></div>`:'').join(''):`<button type="button" data-mhm-word>${esc(t('Im Wörterbuch nachschlagen'))}</button>`}</div>`;
   for(const action of actions)for(const d of action.dictionaries||[]){
    const button=document.createElement('button');
    const lemma=action.gemara?headLemma(action):action.lemma;
    button.type='button';button.textContent=d.label+' · '+lemma;
    button.onclick=()=>{close();openRabbinicDictionary(lemma,{id:d.id,name:d.name});};
    popup.querySelector('.mhm-actions').append(button);
   }
   popup.onclick=e=>{if(e.target.closest('.mhm-close')){closePopup();return;}const mg=e.target.closest('a.mhm-maagarim-link');if(mg){e.preventDefault();if(/^https:\/\/maagarim\.hebrew-academy\.org\.il\//.test(mg.href))openExternal?.(mg.href);return;}const image=e.target.closest('[data-mhm-image]');if(image){const link=imageLinks(record)[Number(image.dataset.mhmImage)];if(link&&imageURL(link.url))openExternal?.(link.url);return;}const evidence=e.target.closest('[data-mhm-evidence]');if(evidence){const h=dictionaryHits(record)[Number(evidence.dataset.mhmEvidence)];if(h){close();openRabbinicDictionary(h.head.normalize('NFD').replace(/[^א-ת]/g,''),{id:h.dictId,name:h.dict});}return;}const card=e.target.closest('[data-mhm-card]');if(card){
    const action=actions[Number(card.dataset.mhmCard)],head=headLemma(action);
    // Talmudwort: Wortkarte im eigenen Korpus öffnen (nicht „Alle“, wo der Tanach vorne steht)
    const col=anchor?.closest?.('[data-rel]'),rel=record.rel||col?.dataset.rel||'',own=/^own\/([^/]+)\//.exec(rel)?.[1]||'',talmud=col?.dataset.bavli||/Talmud\/Bavli\//.test(rel)||(own&&window.GEMARA_CARDS?.[own])?'bavli':/Talmud\/Yerushalmi\/|^own\/Jerusalem Talmud /.test(rel)?'yerushalmi':'';
    if(action.cardEntry){
     const {academy,morph}=action.cardEntry;
     const reading=[form.badge,record.word,action.description,action.note].filter(Boolean).join(' · ');
     close();openWordCard(head,{academy,talmud,morph,reading,gloss:action.gloss,dictionaries:rabbinicScope()});return;
    }
    if(action.corpus){
     const reading=[form.badge,...(form.hints||[]).slice(0,2),record.word,description(action),action.note].filter(Boolean).join(' · ');
     close();openWordCard(head,{corpus:action.corpus,talmud,morph:action.morph,gloss:action.gloss,reading,dictionaries:rabbinicScope()});return;
    }
    if(action.dictionaries){
     const gloss=action.gemara ? t(action.gemara)+' · '+analyses.filter(a=>a.gemara&&headLemma(a)===head)
       .map(a=>[a.description,a.gloss,a.note].filter(Boolean).join(' · ')).join(' / ')
      : action.method==='grammar' ? [t(action.contextual?'Bavli · Kontextvorschlag':'Formvorschlag'),action.description,action.gloss,action.note].filter(Boolean).join(' · ')
      : t('Mögliche Grundform')+' · '+action.dictionaries.map(d=>d.label).join(' / ');
     close();openWordCard(head,{lexical:true,talmud,gloss,description:action.description||'',dictionaries:rabbinicScope()});return;
    }
    const meanings=analyses.filter(a=>action.academy?a.code===action.code:headLemma(a)===head).map(a=>window.MishnahMeanings?.lookup(a,window.I18N?.lang||'de')?.text).filter(Boolean);
    close();openWordCard(head,{gloss:[...new Set(meanings)].join(' / '),morph:action.morph||'',academy:action.academy,jerusalem:action.jerusalem,talmud,dictionaries:rabbinicScope()});return;
   }const dict=e.target.closest('[data-mhm-dict]'),forms=e.target.closest('[data-mhm-forms]');if(dict){const q=unique[Number(dict.dataset.mhmDict)];close();openRabbinicDictionary(q);return;}if(forms){showForms(unique[Number(forms.dataset.mhmForms)],record);return;}if(e.target.closest('[data-mhm-word]')){close();openRabbinicDictionary(record.word);}};
   // Gelehrtenname (nach „ר'“, „רבי“, „רב“, „רבן“, „בר“, „בן“ …): Knopf zur Wortkarte mit Bacher, Generation, Lehrern und Schülern
   {const all=[...(word.closest('.txt')||document).querySelectorAll('.mhw')],prev=all[all.indexOf(word)-1],plain=s=>String(s||'').normalize('NFD').replace(/[^\u05d0-\u05ea'׳]/g,'');
    const p=plain(prev?.textContent).replace(/׳/g,"'"),w=plain(record.word).replace(/['׳]/g,'');
    // Vorsilbe nur vor ר'/רבי/רבן/ברבי („דבר“ = ד+בר ist kein Titel); kein Gelehrter, wenn das Wort selbst als Verb bestimmt ist (שמדליקין)
    const verbal=actions.some(a=>/(^|\/)[HA]?V/.test(String(a.morph||a.code||''))||/\bVerb\b/.test(String(a.description||'')));
    if(prev&&/^(?:[ודלש]?(?:ר'|רבי|ברבי|רבן)|רב|מר|בר|בן)$/.test(p)&&w.length>1&&!verbal&&!/^(אמר|בר|בן|רבי|רב)$/.test(w)){
     popup.querySelector('.mhm-actions')?.insertAdjacentHTML('afterbegin',`<button type="button" data-mhm-sage>${esc(t('Gelehrter'))} · <bdi lang="he" dir="rtl">${esc(w)}</bdi></button>`);
     popup.querySelector('[data-mhm-sage]')?.addEventListener('click',ev=>{ev.stopPropagation();close();openWordCard(w,{gloss:'',morph:'HNp',dictionaries:rabbinicScope(),...(form.corpus?{corpus:form.corpus}:{})});});}}
   // „Gleiche Form suchen“ auch in Mischna, Tosefta, Bavli und Jeruschalmi (Wortmerkmale im eigenen Korpus)
   {const rel=record.rel||word.closest('[data-rel]')?.dataset.rel||'',own=/^own\/([^/]+)\//.exec(rel)?.[1]||'';
    const corpus=/Tosefta/.test(rel)?'tosefta':/Jerusalem Talmud|Talmud\/Yerushalmi/.test(rel)?'yerushalmi':word.closest('[data-bavli]')||/Talmud\/Bavli\//.test(rel)||(own&&window.GEMARA_CARDS?.[own])?'bavli':/Mishnah/.test(rel)?'mishnah':'';
    const a0=actions.find(a=>/^[HA]/.test(String(a.morph||a.code||'')))||actions.find(a=>a.description&&headLemma(a)); // Talmud: Code aus der Beschreibung (talmud-describe.js)
    if(corpus&&a0&&window.__safranSearchForm){popup.querySelector('.mhm-actions')?.insertAdjacentHTML('beforeend',`<button type="button" data-mhm-same title="${esc(t('Alle Stellen mit dieser Grundform und Bestimmung (Wortmerkmale)'))}">${esc(t('Gleiche Form suchen'))}</button>`);
     popup.querySelector('[data-mhm-same]')?.addEventListener('click',ev=>{ev.stopPropagation();close();(async()=>{let code=String(a0.morph||a0.code||'').split('~')[0];if(!/^[HA]/.test(code)&&a0.description){await window.loadScript?.('talmud-describe.js',()=>window.TalmudDescribe).catch(()=>{});code=window.TalmudDescribe?.toCode(a0.description)||'';}window.__safranSearchForm({lemma:headLemma(a0),code,corpus});})();});}}
   if(openQumranWord&&word.classList.contains('rabbah-word')){
    const parts=[...word.querySelectorAll('.wq[data-m]')];
    const parent=word.closest('.wq[data-m]');
    if(parent)parts.unshift(parent);
    for(const part of parts){
     const button=document.createElement('button');
     button.type='button';button.textContent='ETCBC · '+part.textContent;
     button.onclick=()=>{close();openQumranWord(part);};
     popup.querySelector('.mhm-actions').append(button);
    }
   }
   if(form.sourceAction){
    const button=document.createElement('button');
    button.type='button';button.textContent=t(form.sourceAction.label);
    button.onclick=()=>{close();form.sourceAction.open();};
    popup.querySelector('.mhm-actions').append(button);
   }
   if(word.dataset.bavliAnchor&&openBavliAnchor){
    const button=document.createElement('button');
    button.type='button';button.textContent=t('Eigene Morphologie · Berakhot 2a–10b');
    button.onclick=()=>{close();openBavliAnchor(word,word.dataset.bavliAnchor);};
    popup.querySelector('.mhm-actions').append(button);
   }
   const interlinear=germanInterlinearSection(word,esc,t);if(interlinear)(popup.querySelector('.mhm-badge')||popup.querySelector('.mhm-top'))?.insertAdjacentHTML('afterend',interlinear);
   const notes=window.LibraryMishnahAnnotations?.section(word,esc);if(notes)(popup.querySelector('.mhm-badge')||popup.querySelector('.mhm-top'))?.insertAdjacentHTML('afterend',notes);
   arrange(popup,form.status);
   document.body.append(popup);position();popup.addEventListener('toggle',()=>position(),true);
   // Gemeinsames Register: Artikel zu diesem Gelehrten (voller Name aus den Nachbarwörtern), Ort oder Ding
   if(window.LibraryRegister){
    const own=popup,sage=!!popup.querySelector('[data-mhm-sage]'),a0=actions.find(a=>headLemma(a)),code=String(a0?.morph||a0?.code||''),names=sage||/(^|\/)[HA]?Np/.test(code)||/Eigenname/.test(String(a0?.description||''));
    const verb=!names&&(/(^|\/)[HA]?V/.test(code)||/\bVerb\b/.test(String(a0?.description||'')));
    const all=names?[...(word.closest('.txt')||document).querySelectorAll('.mhw')]:[],i=all.indexOf(word),from=Math.max(0,i-4),near=names?all.slice(from,i+6).map(x=>x.textContent):[];
    const he=sage?String(record.word).normalize('NFD').replace(/[^\u05d0-\u05ea]/g,''):a0?headLemma(a0):'';
    if(he&&!verb)window.LibraryRegister.wordRow({he,names,full:names?window.LibraryRegister.nameAt(near,i-from):''},{before:close,max:3}).then(row=>{if(row&&popup===own){const c=document.createElement('template');c.innerHTML=kv(t('Mehr dazu'),'');c.content.firstChild.lastChild.append(row);(own.querySelector('.mhm-actions')||own.lastElementChild).before(c.content);position();}});
   }
  }
  $('#rOut').addEventListener('click',e=>{const word=e.target.closest('.mhw');if(!word||e.detail>1||String(window.getSelection()||'').trim())return;show(word);});
  $('#rOut').addEventListener('keydown',e=>{const word=e.target.closest('.mhw');if(word&&(e.key==='Enter'||e.key===' ')){e.preventDefault();show(word);popup?.querySelector('button')?.focus();}});
  document.addEventListener('pointerdown',e=>{if(popup&&!e.target.closest('#mishnahMorphPopup,.mhw'))closePopup();},true);
  window.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented||e.isComposing)return;if(popup||formsDialog){const target=anchor||formsAnchor;close();if(target?.isConnected)target.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation();}},true);
  addEventListener('resize',position);document.addEventListener('scroll',position,{capture:true,passive:true});
  new MutationObserver(()=>{if(anchor&&!anchor.isConnected)closePopup();if(formsAnchor&&!formsAnchor.isConnected)closeForms();}).observe($('#rOut'),{childList:true,subtree:true});
  new MutationObserver(()=>{if(document.documentElement.dataset.tab!=='read')close();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-tab']});
  function lemmaOf(word){const r=records.get(word);if(!r)return [];return lemmaKeys((r.resolve?.()||api().form(r.data,r.id))?.analyses?.find(a=>a.head||a.lemma));}
  return {refresh,close,bindAcademy,lemmaOf};
 }
 return {dictionaries:rabbinicScope,create,lemmaKeys,imageURL,sourceWord,boundImageEvidence,observedFeatures,accordanceTagDescription,accordanceCard,germanInterlinearSection,supports:(title,version)=>beeriTitle(title)&&version===VERSION||supportedDerived(title,version)||imageEdition(title,version)};
})();
