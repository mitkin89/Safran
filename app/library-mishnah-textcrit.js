// Source-preserving manuscript apparatus against Kaufmann; no manuscript morphology or MT anchors inferred.
window.LibraryMishnahTextCrit=(()=>{
'use strict';
const DERIVED_VERSION="Kaufmann A50 (Digital Mishnah), vocalized after Be'eri";
const ACCORDANCE_VERSION='Kaufmann A50 (Digital Mishnah), provisional Accordance pointing';
const SCAFFOLD_VERSION='Kaufmann A50 (Digital Mishnah), diplomatic scaffold';
const IMAGE_VERSION='Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images';
const workingVersion=v=>v===ACCORDANCE_VERSION||v===SCAFFOLD_VERSION||v===IMAGE_VERSION;
const donorOf=v=>v===SCAFFOLD_VERSION?null:v===IMAGE_VERSION?'manuscript-images':'Accordance';
const isDerivedVersion=v=>v===DERIVED_VERSION||workingVersion(v);
const accordanceItem=(title,version)=>{const all=[window.MISHNAH_ACCORDANCE_CATALOG?.[title],window.MISHNAH_KAUFMANN_KODASHIM_CATALOG?.[title],window.MISHNAH_KAUFMANN_IMAGE_CATALOG?.[title],title==='Mishnah Berakhot'?{file:'mishnah-kaufmann-accordance-data.js',global:'MISHNAH_KAUFMANN_ACCORDANCE_DATA'}:null].filter(Boolean);return version?all.find(i=>(i.versionTitle||ACCORDANCE_VERSION)===version)||null:all[0]||null;};
const editionLabel=v=>v===IMAGE_VERSION?'Digital Mishnah · Punktierung nach den Handschriftenbildern':v===SCAFFOLD_VERSION?'Digital Mishnah · Kaufmann · ohne ergänzte Punktierung':v===ACCORDANCE_VERSION?'Digital Mishnah · vorläufige Accordance-Punktierung · nicht am Manuskript geprüft':DERIVED_LABEL;
const DERIVED_LABEL='Digital Mishnah · Punktierung nach Be’eri · teilweise/offen';
const supports=title=>title==='Mishnah Berakhot'||!!window.MISHNAH_TEXTCRIT_CATALOG?.[title];
function create(host){
 const esc=s=>host.esc(window.I18N?.textCrit?.(String(s))??s);let data=null,vocalized=null,request=0;const pending=new Map(),vocalizedViews=new Map(),lieberman={};
 async function load(title='Mishnah Berakhot',mode){
  if(!supports(title))throw Error('No Digital Mishnah source for '+title);
  const ticket=++request;
  if(!pending.has(title)){
   const file=window.MISHNAH_TEXTCRIT_CATALOG?.[title]?.file||'mishnah-textcrit-data.js';
   pending.set(title,host.load(file,()=>title==='Mishnah Berakhot'?window.MISHNAH_TEXTCRIT:window.MISHNAH_TEXTCRIT_BOOKS?.[title]).catch(err=>{pending.delete(title);throw err;}));
  }
  const selected=await pending.get(title);
  if(mode==='apparatus'&&window.I18N?.lang!=='en'){
   const slug=window.MISHNAH_TEXTCRIT_CATALOG?.[title]?.slug||'berakhot';
   await host.load('mishnah-apparatus-notes/'+slug+'.js',()=>window.MISHNAH_APPARATUS_NOTES?.[title]).catch(()=>null);
  }
  if(mode==='tosefta'){
   // Mishnah–Tosefta parallels for the other tractates (Berakhot carries its reviewed pilot links).
   const tf=window.MISHNAH_TOSEFTA_CATALOG?.[title]?.file;
   if(tf&&!selected.tosefta&&!window.MISHNAH_TOSEFTA_BOOKS?.[title])await host.load(tf,()=>window.MISHNAH_TOSEFTA_BOOKS?.[title]).catch(()=>null);
   // Lieberman's Tosefta (Sefaria) is shown from the reader's own library where it is there; nothing is bundled.
   const tb=window.MISHNAH_TOSEFTA_BOOKS?.[title];
   if(tb&&host.readText)for(const lt of Object.keys(tb.source?.lieberman||{}))if(!(lt in lieberman))lieberman[lt]=await host.readText(lt,v=>/^The Tosefta according to/.test(v||'')).catch(()=>null);
   // Safran's own codex Vienna version: the words the project linked, so the highlight is exact everywhere.
   const vv=tb?.source?.vienna?.versionTitle;
   if(vv&&host.readText)for(const vt of new Set(tb.records.filter(r=>r.vn).map(r=>r.vn.title)))if(!(('vn|'+vt) in lieberman))lieberman['vn|'+vt]=await host.readText(vt,v=>v===vv).catch(()=>null);
  }
  if(ticket===request)data=selected;return selected;
 }
 async function loadVocalized(title,versionTitle){
  const work=accordanceItem(title,versionTitle),accordance=workingVersion(versionTitle)&&!!work&&(work.versionTitle||ACCORDANCE_VERSION)===versionTitle,derived=accordance||title==='Mishnah Berakhot'&&versionTitle===DERIVED_VERSION;
  if(workingVersion(versionTitle)&&!accordance||versionTitle===DERIVED_VERSION&&title!=='Mishnah Berakhot')return null;
  const item=window.MISHNAH_VOCALIZED_CATALOG?.[title];if(!derived&&!item)return null;
  const base=await load(title,'interlinear'),key='vocalized/'+title+'/'+(derived?versionTitle:'original');
  if(!pending.has(key))pending.set(key,host.load(derived?(accordance?work.file:'mishnah-kaufmann-berakhot-data.js'):item.file,()=>derived?(accordance?window[work.global]:window.MISHNAH_KAUFMANN_BERAKHOT_DATA):window.MISHNAH_VOCALIZED?.[title]).catch(err=>{pending.delete(key);throw err;}));
  const v=await pending.get(key);
  // Image-pointing editions share the Digital Mishnah alignment; their own words are identical (row D).
  if(v&&v.interlinearFrom==='mishnah-textcrit'&&!v.interlinear){const il=JSON.parse(JSON.stringify(base.interlinear));for(const[ch,val]of Object.entries(il.chapters)){val.D={links:[],open:[],notes:[]};for(const ref of Object.keys(v.units).filter(r=>r.startsWith(ch+':')))v.units[ref].words.forEach((_,i)=>val.D.links.push({ref,base:[[ref,i]],reading:[[ref,i]],after:i?[ref,i-1]:null,kind:'exact',uncertain:false,checked:false,method:'Identity to unchanged Digital Mishnah word index'}));}v.interlinear=il;}
  if(v&&v.interlinearFrom==='mishnah-textcrit'&&!v.base)v.base=v.units; // the reader takes the reading line's words from base
  const units=derived?v?.units:v?.base,sha=v?.witnessSha256||v?.source?.witnessSha256;
  if(!v?.source||versionTitle===SCAFFOLD_VERSION&&(v.source.vocalized!==false||v.source.referenceSha256!==null)||!units||!v.interlinear||derived&&v.title!==title||accordance&&work.rel&&(v.source.rel!==work.rel||v.source.textHash!==work.textHash)||derived&&(v.source.versionTitle!==versionTitle||(accordance?(!v.source.provisional||v.source.pointingDonor!==donorOf(versionTitle)):!v.source.transferred)||!v.source.rel||!v.source.textHash)||!derived&&(v.source.textHash!==item.textHash||v.source.rel!==item.rel)||['D','P','C'].some(s=>sha?.[s]!==base.witnesses[s==='D'?'K':s]?.sha256))throw Error('Vocalized Mishnah comparison source mismatch');
  const view={...base,source:{...v.source,vocalized:versionTitle===SCAFFOLD_VERSION?false:true,workingEdition:derived,versionTitle:derived?versionTitle:v.source.versionTitle},sourceSummary:v.sourceSummary,witnesses:{...base.witnesses,D:base.witnesses.K,K:{...base.witnesses.K,name:derived?editionLabel(versionTitle):'Kaufmann · vokalisierte Lesefassung',units}},verses:Object.fromEntries(Object.keys(units).map(r=>[r,{}])),interlinear:v.interlinear};
  vocalizedViews.set(derived?versionTitle:'original',view);if(data===base)vocalized=view;return v;
 }
 function withVocalized(fn,versionTitle){const old=data,selected=vocalizedViews.get(isDerivedVersion(versionTitle)?versionTitle:'original');if(!selected)return '';data=selected;try{return fn();}finally{data=old;}}
 function renderVocalized(ch,refs,enabled,versionTitle){if(!vocalized)return '';return withVocalized(()=>render(ch,refs,enabled),versionTitle);}
 const derived=()=>isDerivedVersion(data?.source?.versionTitle);
 const projected=()=>!!data.source?.vocalized||derived();
 const currentLabel=()=>editionLabel(data?.source?.versionTitle);
 const vocalizedAttributes=()=>projected()?'data-mci-vocalized="1" '+(derived()?'data-mci-edition="'+esc(data.source.versionTitle)+'" ':''):'';
 const title=()=>data?.title||'Mishnah Berakhot';
 const labels={add:'Nachtrag / Ergänzung',del:'Streichung',choice:'Abkürzung und Auflösung',surplus:'Füllzeichen',damage:'Beschädigung',unclear:'Unsichere Lesung',gap:'Lücke'};
 const annotationLabel=a=>window.MishnahAnnotations?window.MishnahAnnotations.describe(a).label:a.tag==='add'&&a.attrs.type==='comm'?'Randkommentar (Quelle)':a.tag==='add'&&a.attrs.place==='implied'?'Editorische Ergänzung':labels[a.tag]||a.tag;
 // Annotations per word (shared rule with the reading-text layer); cached per source unit.
 const attached=new WeakMap();
 const wordNotes=(sig,ref,i)=>{const u=data?.witnesses[sig]?.units[ref];if(!u||!window.MishnahAnnotations)return [];if(!attached.has(u))attached.set(u,window.MishnahAnnotations.attach(u));return attached.get(u)[i]||[];};
 const noteDetails=(a,sig)=>{const A=window.MishnahAnnotations;if(!A)return Object.entries(a.attrs).map(([k,v])=>k+'='+v).join(' · ');return A.describe(a,sig).details.map(x=>typeof x==='object'?x.count+' '+(window.I18N?.textCrit?.('Zeichen')??'Zeichen'):x).join(' · ');};
 const noteLine=(a,sig)=>{const d=window.MishnahAnnotations?.describe(a,sig),text=a.tag==='gap'||a.tag==='space'?'':a.text||'',details=noteDetails(a,sig);return '<p class="mka-row mka-c-'+esc(d?.category||'script')+'">'+esc(annotationLabel(a))+(a.expansion?': <bdi lang="he" dir="rtl">'+esc(a.text)+'</bdi> → <bdi lang="he" dir="rtl">'+esc(a.expansion)+'</bdi>':text?(a.tag==='note'?': <span lang="en">'+esc(text)+'</span>':': <bdi lang="he" dir="rtl">'+esc(text)+'</bdi>'):'')+(details?' <small>('+esc(details)+')</small>':'')+'</p>';};
 const words=(sig,pairs)=>pairs.map(([ref,i])=>data.witnesses[sig].units[ref].words[i].text).join(' ');
 const contextButton=(sig,refs)=>projected()&&sig==='K'?'<span class="tc-witness-label" title="'+esc(derived()?currentLabel():'Kaufmann · vokalisierte Lesefassung')+'">'+esc(derived()?(data.source.versionTitle===SCAFFOLD_VERSION?'Kaufmann · Digital Mishnah':data.source.versionTitle===IMAGE_VERSION?'Kaufmann · Bild-Punktierung':data.source.versionTitle===ACCORDANCE_VERSION?'Kaufmann · Accordance (vorl.)':'Kaufmann · nach Be’eri'):'Kaufmann · vokalisiert')+'</span>':'<button type="button" class="tc-source tc-witness-label" data-tc-mishnah="'+esc(sig+'|'+refs.join(','))+'" aria-label="'+esc('Quellenbeleg und Kontext anzeigen')+'" title="'+esc(sig==='K'?'Kaufmann':sig==='D'?'Kaufmann · Digital Mishnah':sig==='P'?'Parma':'Cambridge')+'">'+esc(sig==='K'?'Kaufmann':sig==='D'?'Kaufmann · Digital Mishnah':sig==='P'?'Parma':'Cambridge')+'</button>';
 // Only fold attested pairs. A general deletion of yod/waw can change the word.
 const spellings=new Map([
  ['ליקרות','לקרות'],['מצוותן','מצותן'],['הראשונה','הראשנה'],['ייטו','יטו'],
  ['שלוש','שלש'],['בשלוש','בשלש'],['שלושה','שלשה'],['שלושים','שלשים'],
  ['ניכנס','נכנס'],['הכיפורים','הכפורים'],['ואיברים','ואברים'],['כעינין','כעיניין'],['כענין','כעיניין']
 ]);
 const abbreviations=new Map([
  ["אמ'","אמר"],["אומ'","אומר"],["או'","אומר"],["חכמ'","חכמים"],
  ["ישרא'","ישראל"],["גמליא'","גמליאל"],["לומ'","לומר"]
 ]);
 const plurals=new Set(['נכנסים','מלכים','טהורים','טמאים','אברים','ואברים','שוכבים','הנאכלים']);
 function readingKind(record,before,after,uncertain){
  if(uncertain)return 'Beschädigt / unsicher';
  if(record.operation==='insert')return 'Zusatz';
  if(record.operation==='delete')return 'Mögliche Auslassung';
  if(before!==after&&record.base.length>1&&before.split(' ').sort().join(' ')===after.split(' ').sort().join(' '))return 'Wortfolge';
  if(spellings.get(before)===after||spellings.get(after)===before)return 'Schreibweise';
  const a=before.replace(/[׳’]/g,"'"),b=after.replace(/[׳’]/g,"'");
  if(before!==after&&(a===b||abbreviations.get(a)===b||abbreviations.get(b)===a))return 'Abkürzung';
  if(plurals.has(a)&&a.slice(0,-1)+'ן'===b||plurals.has(b)&&b.slice(0,-1)+'ן'===a)return 'Pluralendung';
  return 'Form / Wortlaut';
 }
 // A siglum beside K needs explicit and unambiguous word links. Missing
 // comparison records alone do not establish agreement with Kaufmann.
 function witnessIndex(ch,sig){
  const chapter=data.interlinear.chapters[ch]?.[sig];
  if(!chapter||chapter.unavailable)return null;
  const single=new Map(),doubtfulBase=new Set(),doubtfulReading=new Set();
  for(const link of chapter.links){
   for(const pair of link.base){
    const key=pair.join('|');
    if(link.uncertain)doubtfulBase.add(key);
    const direct=!link.uncertain&&link.base.length===1&&link.reading.length===1;
    single.set(key,direct&&!single.has(key)?link.reading[0]:null);
   }
   if(link.uncertain)for(const pair of link.reading)doubtfulReading.add(pair.join('|'));
  }
  for(const open of chapter.open)doubtfulReading.add(open.reading.join('|'));
  return {sig,single,doubtfulBase,doubtfulReading};
 }
 function agreeingPairs(index,base){
  const pairs=[];
  for(const pair of base){
   const source=index.single.get(pair.join('|'));
   if(!source||index.doubtfulReading.has(source.join('|')))return null;
   const last=pairs.at(-1);
   if(last&&(source[0]!==last[0]||source[1]!==last[1]+1))return null;
   if(words('K',[pair])!==words(index.sig,[source]))return null;
   pairs.push(source);
  }
  return pairs;
 }
 const minorKind=kind=>kind==='Schreibweise'||kind==='Abkürzung';
 // The chapter diff sometimes includes a spelling or abbreviation at
 // either edge of a substantive reading. Only separate linked word pairs.
 function splitEdges(record,index){
  if(record.operation!=='replace'||record.base.length<2||record.reading.length<2)return [record];
  const base=record.base.slice(),reading=record.reading.slice(),parts=[];
  const takeEdge=at=>{
   const left=base.at(at),right=reading.at(at);
   const target=index.single.get(left.join('|'));
   if(!target||target[0]!==right[0]||target[1]!==right[1])return false;
   const part={...record,base:[left],reading:[right],sourceRefs:[right[0]]};
   if(!minorKind(readingKind(part,words('K',part.base),words(record.witness,part.reading),false)))return false;
   parts.push(part);
   base.splice(at,1);
   reading.splice(at,1);
   return true;
  };
  for(const edge of [0,-1]){
   while(base.length>1&&reading.length>1){
    if(!takeEdge(edge))break;
   }
  }
  if(!parts.length)return [record];
  parts.push({...record,base,reading,sourceRefs:[...new Set(reading.map(([ref])=>ref))]});
  return parts;
 }
 function apparatusGroups(ch,enabled){
  const byRef=new Map();
  const indices=enabled.filter(sig=>sig!=='K').map(sig=>witnessIndex(ch,sig)).filter(Boolean);
  for(const index of indices){
   const {sig,doubtfulBase,doubtfulReading}=index;
   for(const original of data.records){
    if(original.witness!==sig||!original.ref.startsWith(ch+':'))continue;
    const uncertain=original.uncertain||original.base.some(p=>doubtfulBase.has(p.join('|')))||
      original.reading.some(p=>doubtfulReading.has(p.join('|')));
    for(const record of uncertain?[original]:splitEdges(original,index)){
     const before=words('K',record.base),after=words(sig,record.reading);
     const kind=readingKind(record,before,after,uncertain);
     const layer=uncertain?'uncertain':minorKind(kind)?'spelling':'text';
     if(!byRef.has(record.ref))byRef.set(record.ref,new Map());
     const groups=byRef.get(record.ref);
     const key=JSON.stringify([layer,record.base.length?record.base:record.after]);
     if(!groups.has(key))groups.set(key,{layer,record,before,readings:[]});
     groups.get(key).readings.push({record,kind,after});
    }
   }
  }
  return {byRef,indices};
 }
 function siglum(sig,pairs,refs){
  const label=data.witnesses[sig].name;
  const sources=refs||[...new Set(pairs.map(([ref])=>ref))];
  const span=pairs.length?' data-tc-mishnah-span="'+esc(JSON.stringify(pairs))+'"':'';
  return '<button type="button" class="tc-source tc-witness-label" title="'+esc(label)+'" aria-label="'+esc(label)+
   '" data-tc-mishnah="'+esc(sig+'|'+sources.join(','))+'"'+span+'>'+sig+'</button>';
 }
 // The Lesarten sheet uses one-based positions and records insertions after a base word.
 function comparisonKey(record,before,after){
  const positions=pairs=>pairs.map(([ref,i])=>ref+' #'+(i+1)).join(', ');
  const anchor=positions(record.base)||(record.after<0?'am Anfang':'nach '+record.ref+' #'+(record.after+1));
  const key=[record.ref,record.witness,anchor,record.sourceRefs.join(', '),positions(record.reading)||'—',before||'—',after||'—'];
  return key.join('|');
 }
 const pluralVerbs={hat:'haben',liest:'lesen',schreibt:'schreiben',ergänzt:'ergänzen',kürzt:'kürzen',
  bejaht:'bejahen',spricht:'sprechen',befreit:'befreien'};
 function comparisonLines(annotations,showSigla){
  // Merge only the two witnesses of this reading, retaining distinct comments.
  const groups=new Map();
  for(const {sig,note} of annotations){
   const [category,text]=note;
   const pattern=text.replace(/\b[PC]\b/g,'{sig}');
   if(!groups.has(pattern))groups.set(pattern,{category,sigla:[]});
   groups.get(pattern).sigla.push(sig);
  }
  return [...groups].map(([pattern,{category,sigla}])=>{
   const label=sigla.join(' und ');
   const text=pattern.replace(/\{sig\}( [a-zäöü]+)?/g,(_,suffix='')=>{
    const plural=sigla.length>1&&pluralVerbs[suffix.trim()];
    return label+(plural?' '+plural:suffix);
   });
   const prefix=(showSigla||groups.size>1)&&!pattern.includes('{sig}')?label+' · ':'';
   return '<small class="tc-mishnah-finding muted" lang="de" dir="ltr" data-witnesses="'+sigla.join(' ')+
    '" title="'+host.esc(category)+'">'+host.esc(prefix+text)+'</small>';
  }).join('');
 }
 function apparatusLocus({layer,record,before,readings},base,indices,focusKey){
  const word=before||base.words[record.after]?.text;
  const prefix=before?'':esc(word?'Nach':'Am Anfang')+' ';
  const pairs=before?record.base:word?[[record.ref,record.after]]:[];
  const refs=pairs.length?[...new Set(pairs.map(([ref])=>ref))]:[record.ref];
  const heading=prefix+(word?'<button type="button" class="tc-source tc-mishnah-lemma" title="'+esc('Quellenbeleg und Kontext anzeigen')+
   '" data-tc-mishnah="K|'+esc(refs.join(','))+'" data-tc-mishnah-span="'+esc(JSON.stringify(pairs))+
   '"><bdi dir="rtl" lang="he">'+esc(word)+'</bdi></button>':'');
  const supporting=[siglum('K',pairs,refs)];
  if(before&&layer!=='uncertain'){
   for(const index of indices){
    if(readings.some(r=>r.record.witness===index.sig))continue;
    const match=agreeingPairs(index,pairs);
    if(match)supporting.push(siglum(index.sig,match));
   }
  }
  const variants=new Map();
  let hasNotes=false;
  for(const {record:r,kind,after} of readings){
   const key=layer==='uncertain'?r.witness:after;
   if(!variants.has(key))variants.set(key,{after,kind,sources:[],annotations:[]});
   const variant=variants.get(key);
   variant.sources.push(siglum(r.witness,r.reading,r.sourceRefs));
   const id=comparisonKey(r,before,after);
   if(id===focusKey)variant.match=true;
   const note=window.I18N?.lang!=='en'&&window.MISHNAH_APPARATUS_NOTES?.[title()]?.[id];
   if(note){
    hasNotes=true;
    variant.annotations.push({sig:r.witness,note});
   }
  }
  const entries=[...variants.values()].map(({after,kind,sources,annotations,match})=>{
   const reading='<bdi dir="rtl" lang="he" class="'+(layer==='uncertain'?'muted':'mt-diff')+'">'+esc(after||'—')+'</bdi>';
   const category=annotations[0]?.note[0]||kind;
   const label=category==='Form / Wortlaut'?'':' <small class="muted">'+esc(category)+'</small>';
   const explanation=comparisonLines(annotations,variants.size>1||annotations.length<sources.length);
   return '<span class="tc-mishnah-entry" '+(match?'data-tc-match ':'')+'title="'+esc(kind)+'">'+reading+' '+sources.join(' ')+label+'</span>'+explanation;
  }).join(hasNotes?' ':' · ');
  // The repeated responses in Berakhot 7:3 have different witness support.
  const blessing=title()==='Mishnah Berakhot'&&record.ref==='7:3'&&record.base[0]?.[1]===54&&
   before==='ברכו'&&layer==='text'&&readings.some(r=>r.record.witness==='C'&&r.after==='ברוך הוא'&&r.record.reading[0][1]===46);
  const note=blessing&&!hasNotes?'<small class="muted">'+esc('„Preist!“ gegenüber „Gepriesen sei er!“')+'</small>':'';
  return '<section class="tc-locus" data-kind="'+layer+'"><div class="tc-mishnah-line" dir="ltr">'+
   '<span class="tc-mishnah-base-reading">'+heading+' '+supporting.join(' ')+'</span> <span class="tc-divider">]</span> '+entries+(note?'<br>'+note:'')+'</div></section>';
 }
 function apparatusNotes(ref,enabled){
  const corrections=[],other=[];
  for(const sig of enabled){
   const refs=sig==='K'?[ref]:data.verses[ref].witnessRefs[sig]||[];
   for(const sourceRef of refs){
    const unit=data.witnesses[sig].units[sourceRef];
    if(!unit)continue;
    for(const note of unit.annotations){
     const change=note.tag==='del'||(note.tag==='add'&&note.attrs.type!=='comm'&&note.attrs.place!=='implied'&&/[א-ת]/.test(note.text));
     if(!change&&(sig!=='K'||note.tag==='choice'))continue;
     const location=sig==='K'?'':' <small>'+esc(sourceRef)+'</small>';
     const line=noteLine(note,sig).replace(/^<p[^>]*>|<\/p>$/g,'');
     (change?corrections:other).push('<div class="tc-mishnah-annotation">'+contextButton(sig,[sourceRef])+location+' '+line+'</div>');
    }
   }
  }
  return {corrections,other};
 }
 function apparatus(ch,refs,enabled,focusKey){
  const head='<p class="tc-credit">'+esc('Bezugstext: Kaufmann A50 · maschineller Vergleich')+' <abbr class="ab" tabindex="0" title="'+esc('Lesestand mit Nachträgen und Ergänzungen; Abkürzungen bleiben erhalten. Referenzzählung der Transkriptionen, noch kein geprüfter Abgleich mit der Lesefassung. Keine vollständig geprüfte kritische Edition.')+'">ⓘ</abbr></p>';
  const {byRef,indices}=apparatusGroups(ch,enabled);
  const section=(label,items,open=false)=>items.length?'<details class="tc-locus-detail"'+(open?' open':'')+'><summary>'+
   esc(label)+' ('+items.length+')</summary>'+items.join('')+'</details>':'';
  return head+refs.map(ref=>{
   const base=data.witnesses.K.units[ref];if(!base)return unbased(ch,ref,enabled);
   const sources=enabled.map(sig=>{
    const refs=sig==='K'?[ref]:data.verses[ref].witnessRefs[sig]||[];
    return refs.length?'<span>'+siglum(sig,[],refs)+' '+esc(name(sig))+'</span>':'';
   }).join(' ');
   const groups=Array.from(byRef.get(ref)?.values()||[]);
   const position=g=>g.record.base.length?g.record.base[0][1]:g.record.after+0.5;
   groups.sort((a,b)=>position(a)-position(b));
   const layers={text:[],spelling:[],uncertain:[]};
   for(const group of groups)layers[group.layer].push(apparatusLocus(group,base,indices,focusKey));
   const notes=apparatusNotes(ref,enabled);
   return '<section class="tc-reader-verse" data-rows="'+ref.split(':')[1]+'"><div class="tc-verse-summary">'+esc(title()+' '+ref+' · Kaufmann')+
    '</div><div class="tc-mishnah-sources">'+sources+'</div>'+layers.text.join('')+
    section('Streichungen und Nachträge',notes.corrections,true)+section('Schreibweisen und Abkürzungen',layers.spelling)+
    section('Unsichere Zuordnungen und Textschäden',layers.uncertain)+section('Weitere Quellenzeichen in Kaufmann',notes.other)+'</section>';
  }).join('')+'<p class="tc-credit">Digital Mishnah · Hayim Lapin / Meyerhoff Center · CC BY 4.0. '+esc('Eigene Handschriftenzählungen und Original-TEI bleiben erhalten. Quellenkontext über den Zeugensiglen.')+'</p>';
 }
 const name=s=>s==='K'?'Kaufmann':s==='D'?'Kaufmann · Digital Mishnah':s==='P'?'Parma':'Cambridge';
 const damagedReading=(sig,l)=>{
  if(!l.uncertain)return false;
  if(l.reading.some(([r,i])=>{const w=data.witnesses[sig].units[r].words[i];return w.text.includes('□')||w.flags.some(f=>['damage','gap','unclear'].includes(f));}))return true;
  if(l.reading.length!==1||!l.base.length)return false;
  const source=words(sig,l.reading).replace(/[^א-ת]/g,''),base=words('K',l.base).replace(/[^א-ת]/g,''),forms=[base,...(base.startsWith('ה')?[base.slice(1)]:[])];
  if(forms.includes(source))return false;
  return forms.some(b=>b.length>source.length&&(b.startsWith(source)||b.endsWith(source)));
 };
 const token=(sig,pair,diff=false,sourceUncertain=false)=>{
  const [ref,i]=pair,w=data.witnesses[sig].units[ref].words[i];
  if(projected()&&sig==='K'){
   const u=data.witnesses.K.units[ref],text=derived()?u.offsetText:u.text,prefix=i===0?text.slice(0,w.start):'',suffix=text.slice(w.end,u.words[i+1]?.start??text.length);
   const open=derived()&&w.pointingStatus==='open',status=open?'Punktierung offen; Schreibweise oder Wortzuordnung nicht gesichert.':'';
   return esc(prefix)+'<span class="mci-base-word'+(open?' muted kpt-open':'')+'" lang="he" '+(open?'data-pointing-status="open" title="'+esc(status)+'" ':'')+'data-vocalized-word="'+esc(ref+'|'+i)+'">'+esc(w.text)+'</span>'+esc(suffix||' ');
  }
  const uncertain=sourceUncertain||w.text.includes('□')||w.flags.some(f=>['damage','unclear','gap'].includes(f)),marked=wordNotes(sig,ref,i),cat=marked.length?window.MishnahAnnotations.categoryOf(marked):null;
  return '<button type="button" class="mci-word '+(uncertain?'muted':diff?'mt-diff':'')+(cat?' mka-marked mka-c-'+cat:'')+'" lang="he" data-tc-mishnah="'+esc(sig+'|'+ref)+'" data-tc-mishnah-word="'+esc(ref+'|'+i)+'" title="'+esc('Quellenbeleg und Kontext anzeigen')+'">'+esc(w.text)+'</button>';
 };
 function interlinear(ch,refs,enabled){
  return '<p class="tc-credit">'+esc(projected()?(derived()?currentLabel()+' · maschinelle Wort- und Gruppenzuordnung':'Bezugstext: vokalisierte Kaufmann-Lesefassung (Be’eri) · maschinelle Wort- und Gruppenzuordnung'):data.interlinear.version===2?'Bezugstext: Kaufmann A50 · automatische Wortzuordnung nach Digital Mishnah':'Bezugstext: Kaufmann A50 · maschinelle Wort- und Gruppenzuordnung')+' <abbr class="ab" title="'+esc('Rot: abweichende Lesart oder Zusatz. …: Zuordnung offen. —: kein Gegenstück im maschinellen Vergleich. Quellenzeichen bleiben im Kontext erhalten.')+'">ⓘ</abbr></p>'+refs.map(ref=>{
   const u=data.witnesses.K.units[ref];if(!u)return unbased(ch,ref,enabled);
   const witnesses=enabled.filter(s=>s!=='K'),links=Object.fromEntries(witnesses.map(sig=>[sig,(data.interlinear.chapters[ch]?.[sig]?.links||[]).filter(l=>l.ref===ref)]));
   const baseNotes=(data.interlinear.baseNotes?.[ch]||[]).filter(n=>n.ref===ref),noteIndices=new Set(baseNotes.flatMap(n=>n.reading.map(p=>p[1])));
   const parent=u.words.map((_,i)=>i),find=i=>parent[i]===i?i:parent[i]=find(parent[i]);
   for(const sig of witnesses)for(const l of links[sig])for(let j=1;j<l.base.length;j++)parent[find(l.base[j][1])]=find(l.base[0][1]);
   // Render a shared group when any witness joins multiple base tokens.
   const groups=[];for(let i=0;i<u.words.length;i++){if(noteIndices.has(i))continue;const root=find(i),g=groups.find(g=>g.root===root);if(g)g.indices.push(i);else groups.push({root,indices:[i]});}
   // Marginal comments (add type="comm") anchored to the base word next to them, so they open as a card there.
   const noteRows=[['K',baseNotes],...witnesses.map(sig=>[sig,(data.interlinear.chapters[ch]?.[sig]?.notes||[]).filter(n=>n.ref===ref)])];
   const anchorOf=(sig,n)=>{const[r,i0]=n.reading[0],i1=n.reading.at(-1)[1];if(sig==='K'){for(let j=i0-1;j>=0;j--)if(!noteIndices.has(j))return j;for(let j=i1+1;j<u.words.length;j++)if(!noteIndices.has(j))return j;return null;}
    const at=j=>links[sig].find(l=>l.base.length&&l.reading.some(p=>p[0]===r&&p[1]===j));const b=at(i0-1)||at(i1+1);return b?b.base.at(-1)[1]:null;};
   const anchored=noteRows.flatMap(([sig,rows])=>rows.map(n=>({sig,n,at:anchorOf(sig,n)})));
   const noteCard=(sig,n)=>'<details class="mci-note-pop"><summary title="'+esc(name(sig)+' · '+'Randkommentar (Quelle)')+'">✎</summary><div class="mci-note-card"><small class="muted">'+esc(name(sig))+' · '+esc('Randkommentar (Quelle)')+'</small><div dir="rtl" lang="he">'+n.reading.map(pair=>token(sig,pair)).join(' ')+'</div></div></details>';
   const notesAt=(sig,indices)=>anchored.filter(a=>a.sig===sig&&a.at!=null&&indices.includes(a.at)).map(a=>noteCard(sig,a.n)).join('');
   const columns=[];
   const insertion=boundary=>{
    const ls=Object.fromEntries(witnesses.map(sig=>[sig,links[sig].filter(l=>!l.base.length&&(l.after?.[0]===ref?l.after[1]:-1)===boundary)]));
    if(!witnesses.some(sig=>ls[sig].length))return;
    const gapOnly=witnesses.every(sig=>ls[sig].every(l=>l.kind==='source-gap'));
    const comparePairs=(a,b)=>{const x=a.pair[0].split(':').map(Number),y=b.pair[0].split(':').map(Number);return x[0]-y[0]||x[1]-y[1]||a.pair[1]-b.pair[1];};
    columns.push('<div class="mci-column mci-insertion'+(gapOnly?' mci-source-gap':'')+'"><div class="mci-cell muted"'+(gapOnly?' title="'+esc('Lücke zwischen belegten Nachbarwörtern')+'"':'')+'>'+(gapOnly?'⋯':'+')+'</div>'+witnesses.map(sig=>'<div class="mci-cell mci-witness">'+ls[sig].flatMap(l=>l.reading.map(pair=>({pair,link:l}))).sort(comparePairs).map(({pair,link:l})=>token(sig,pair,l.kind!=='source-gap',damagedReading(sig,l))).join(' ')+'</div>').join('')+'</div>');
   };
   insertion(-1);
   for(const g of groups){
    columns.push('<div class="mci-column"><div class="mci-cell">'+g.indices.map(i=>token('K',[ref,i])).join(' ')+notesAt('K',g.indices)+'</div>'+witnesses.map(sig=>{
     const ls=links[sig].filter(l=>l.base.some(([r,i])=>g.indices.includes(i))),covered=new Set(ls.flatMap(l=>l.base.map(x=>x[1]))),pairs=ls.flatMap(l=>l.reading),diff=ls.some(l=>l.kind!=='exact'&&l.kind!=='joined');
     return '<div class="mci-cell mci-witness">'+ls.flatMap(l=>l.reading.map(pair=>token(sig,pair,l.kind==='form'||l.kind==='reviewed'||words(sig,l.reading).replace(/[^א-ת]/g,'')!==words('K',l.base).replace(/[^א-ת]/g,''),damagedReading(sig,l)))).join(' ')+(covered.size<g.indices.length||ls.some(l=>!l.reading.length&&l.uncertain)?' <span class="muted" title="'+esc('Zuordnung offen')+'">…</span>':!pairs.length?'<span class="mt-diff" title="'+esc('Kein Gegenstück im maschinellen Vergleich')+'">—</span>':'')+notesAt(sig,g.indices)+'</div>';
    }).join('')+'</div>');for(const i of g.indices)insertion(i);
   }
   const open=witnesses.map(sig=>{
    const rows=(data.interlinear.chapters[ch]?.[sig]?.open||[]).filter(o=>o.nearRef===ref);if(!rows.length)return '';
    return '<div class="mci-open"><span class="tc-witness-label">'+esc(name(sig))+'</span> '+esc('Nicht sicher zugeordnet')+' <span dir="rtl">'+rows.map(o=>token(sig,o.reading)).join(' ')+'</span></div>';
   }).join('');
   const notes=anchored.filter(a=>a.at==null).map(({sig,n})=>[sig,[n]]).flatMap(([sig,rows])=>rows.map(n=>'<details class="mci-note"><summary>'+esc(name(sig))+' · '+esc('Randkommentar (Quelle)')+'</summary><div dir="rtl" lang="he">'+n.reading.map(pair=>token(sig,pair)).join(' ')+'</div></details>')).join('');
   return '<section class="tc-reader-verse" '+vocalizedAttributes()+'data-rows="'+ref.split(':')[1]+'"><div class="tc-verse-summary">'+esc(title()+' '+ref)+'</div><div class="mci-grid"><div class="mci-labels">'+['K',...witnesses].map(sig=>'<div class="mci-cell">'+contextButton(sig,sig==='K'?[ref]:[...new Set(links[sig].flatMap(l=>l.reading.map(x=>x[0])))] )+'</div>').join('')+'</div><div class="mci-columns" dir="rtl">'+columns.join('')+'</div></div>'+notes+open+'</section>';
  }).join('')+'<p class="tc-credit">Digital Mishnah · CC BY 4.0 · '+esc(data.interlinear.version===2?'Wortgruppen nach Digital Mishnah; Lücken und Quellenzeichen bleiben erhalten. Automatisch zugeordnet, nicht vollständig philologisch geprüft.':'Gruppen statt erzwungener Einzelwortpaare; offene Wörter stehen getrennt. Nicht vollständig philologisch geprüft.')+'</p>';
 }
 function toseftaAuto(t,refs){
  const rs=t.records.filter(r=>r.refs.some(x=>refs.includes(x)));
  if(!rs.length)return '<p class="muted">'+esc('Für diese Mischna verzeichnet das Projekt keine Tosefta-Parallele.')+'</p>';
  return '<p class="tc-credit">'+esc('Mischna–Tosefta: Parallelstellen nach Digital Mishnah; die Tosefta-Stelle ist automatisch in der gemeinfreien Ausgabe gesucht.')+'</p>'+rs.map(r=>{
   const head='Mishnah '+r.refs.join(', ')+' ↔ '+(r.pd?r.pd.title+' '+r.pd.refs.join('–'):(r.toseftaTitle||'Tosefta')+' '+r.projectRefs.join(', '));
   let body='<p class="muted">'+esc('Die Stelle wurde in der gemeinfreien Tosefta-Ausgabe nicht sicher gefunden.')+'</p>';
   const vnDoc=r.vn&&lieberman['vn|'+r.vn.title],vnText=vnDoc&&(Array.isArray(vnDoc.text)?vnDoc.text:vnDoc.text?.['']);
   if(vnText){const words=r.vn.refs.flatMap(ref=>{const[c,h]=ref.split(':').map(Number);return String(vnText[c-1]?.[h-1]||'').split(/\s+/).filter(Boolean);}),[a,b]=r.vn.span,also=r.lb?' · '+esc('Lieberman')+' '+esc(r.lb.refs.join('–')):r.pd?' · '+esc(r.pd.title)+' '+esc(r.pd.refs.join('–')):'';
    return '<section class="tc-reader-verse"><div class="tc-verse-summary">'+esc('Mishnah '+r.refs.join(', ')+' ↔ '+r.vn.title+' '+r.vn.refs.join('–'))+'</div><div class="tc-mishnah-context" dir="rtl" lang="he">'+words.map((w,i)=>i>=a&&i<=b?'<mark class="tc-tosefta-hit">'+esc(w)+'</mark>':esc(w)).join(' ')+'</div><small>'+esc('Hs. Wien (Digital Mishnah)')+' · '+esc('vom Projekt verknüpfte Wörter')+' · '+esc('Projektzählung')+' '+esc(r.projectRefs.join(', '))+also+'</small><details><summary>'+esc('Quellenverweise')+'</summary><p>'+esc(r.file)+' · '+esc(r.id)+'</p></details></section>';}
   const lbDoc=r.lb&&lieberman[r.lb.title],lbText=lbDoc&&(Array.isArray(lbDoc.text)?lbDoc.text:lbDoc.text?.['']);
   if(lbText){const at=ref=>{const[c,h]=ref.split(':').map(Number);return String(lbText[c-1]?.[h-1]||'').replace(/<[^>]+>/g,' ');},words=r.lb.refs.flatMap(ref=>at(ref).split(/\s+/).filter(Boolean)),[a,b]=r.lb.span;
    return '<section class="tc-reader-verse"><div class="tc-verse-summary">'+esc('Mishnah '+r.refs.join(', ')+' ↔ '+r.lb.title+' '+r.lb.refs.join('–'))+'</div><div class="tc-mishnah-context" dir="rtl" lang="he">'+words.map((w,i)=>i>=a&&i<=b?'<mark class="tc-tosefta-hit">'+esc(w)+'</mark>':esc(w)).join(' ')+'</div><small>'+esc('Automatisch zugeordnet')+' · '+esc('Übereinstimmung')+' '+Math.round(r.lb.score*100)+' % · '+esc('Projektzählung')+' '+esc(r.projectRefs.join(', '))+' · '+esc(lbDoc.versionTitle||r.lb.title)+' · '+esc('aus deiner Bibliothek (Sefaria)')+'</small><details><summary>'+esc('Quellenverweise')+'</summary><p>'+esc(r.file)+' · '+esc(r.id)+'</p></details></section>';}
   if(r.pd){const words=r.pd.refs.flatMap(ref=>String(t.reading?.[r.pd.title]?.[ref]||'').split(/\s+/).filter(Boolean)),[a,b]=r.pd.span;
    body='<div class="tc-mishnah-context" dir="rtl" lang="he">'+words.map((w,i)=>i>=a&&i<=b?'<mark class="tc-tosefta-hit">'+esc(w)+'</mark>':esc(w)).join(' ')+'</div><small>'+esc('Automatisch zugeordnet')+' · '+esc('Übereinstimmung')+' '+Math.round(r.pd.score*100)+' % · '+esc('Projektzählung')+' '+esc(r.projectRefs.join(', '))+' · '+esc(t.source?.tosefta?.[r.pd.title]?.versionTitle||r.pd.title)+' · Public Domain</small>';}
   return '<section class="tc-reader-verse"><div class="tc-verse-summary">'+esc(head)+'</div>'+body+'<details><summary>'+esc('Quellenverweise')+'</summary><p>'+esc(r.file)+' · '+esc(r.id)+'</p></details></section>';
  }).join('')+'<p class="tc-credit">Digital Mishnah · CC BY 4.0 · '+esc('Hervorgehoben: die vom Projekt verknüpften Wörter, soweit sie in der gemeinfreien Ausgabe wiedergefunden wurden.')+'</p>';
 }
 function tosefta(ch,refs){
  const auto=!data.tosefta&&window.MISHNAH_TOSEFTA_BOOKS?.[title()];if(auto)return toseftaAuto(auto,refs);
  const t=data.tosefta;if(!t)return '<p class="muted">'+esc('Für diesen Traktat sind keine geprüften Mischna–Tosefta-Verknüpfungen eingebunden.')+'</p>';
  const rs=t.records.filter(r=>r.baseWordIds.some(id=>refs.includes(id.split('.').slice(3,5).join(':'))));
  return '<p class="tc-credit">'+esc('Mischna–Tosefta: vorhandene Passagenverknüpfungen des Projekts, keine Einzelwortvarianten.')+'</p>'+rs.map(r=>{
   const mr=[...new Set(r.baseWordIds.map(id=>id.split('.').slice(3,5).join(':')))];
   const detail='Mishnah '+mr.join(', ')+' ↔ Tosefta '+r.projectRefs.join(', ');
   const status=r.unresolvedIds.length?'Wortverweise im Referenztext nicht auflösbar':'Projektverweise vorhanden; Wortzuordnung nicht geprüft';
   return '<section class="tc-reader-verse"><div class="tc-verse-summary">'+esc(detail)+' · '+esc('Projektzählung')+'</div><p class="muted">'+esc(status)+'</p>'+r.pdRefs.map(ref=>{
    const [a,b]=ref.split(':').map(Number),txt=t.reading.text[a-1]?.[b-1];
    return '<div class="tc-mishnah-context" dir="rtl" lang="he">'+esc(txt||'')+'</div><small>'+esc('Geprüfte Parallelpassage; eigene Zählung der Leseausgabe')+' · Tosefta '+esc(ref)+" · Tosefta B’rachot · Public Domain</small>";
   }).join('')+'<details><summary>'+esc('Quellenverweise')+'</summary><p>'+esc(r.file)+' · '+esc(r.id)+'</p><p class="tc-mishnah-xml">'+esc(r.baseWordIds.join(' '))+'</p><p class="tc-mishnah-xml">'+esc(r.toseftaWordIds.join(' '))+'</p></details></section>';
  }).join('')+'<p class="tc-credit">Digital Mishnah · '+esc('Projektverknüpfungen und Leseausgabe haben unterschiedliche Textstände und Zählungen. Nur geprüfte Parallelpassagen erhalten eine Textvorschau.')+'</p>';
 }
 function unbased(ch,ref,enabled){
  return '<section class="tc-reader-verse" '+vocalizedAttributes()+'data-rows="'+ref.split(':')[1]+'"><div class="tc-verse-summary">'+esc(title()+' '+ref)+'</div><p class="muted mci-unbased-notice">'+esc('Kein Kaufmann-Referenztext für dieses Kapitel; die anderen Zeugen werden ohne Wortzuordnung gezeigt.')+'</p>'+enabled.filter(sig=>sig!=='K').map(sig=>Object.entries(data.witnesses[sig].units).filter(([r])=>r.startsWith(ch+':')).map(([r,u])=>'<div class="mci-open">'+contextButton(sig,[r])+' <span dir="rtl">'+u.words.map((_,i)=>token(sig,[r,i])).join(' ')+'</span></div>').join('')).join('')+'</section>';
 }
 function render(ch,refs,enabled,mode='interlinear',focusKey){
  if(!Object.values(data.witnesses).some(w=>Object.keys(w.units).some(r=>r.startsWith(ch+':'))))return '<p class="muted mci-coverage-notice">'+esc('Für dieses Kapitel ist in keinem der eingebundenen Zeugen Text vorhanden.')+'</p>';
  const missing=enabled.filter(sig=>sig!=='K'&&(data.interlinear.chapters[ch]?.[sig]?.unavailable||!Object.keys(data.witnesses[sig]?.units||{}).some(r=>r.startsWith(ch+':'))));
  enabled=enabled.filter(sig=>!missing.includes(sig));
  const notice=missing.map(sig=>'<p class="muted mci-coverage-notice">'+esc(name(sig))+': '+esc('Für dieses Kapitel ist kein Text im eingebundenen Zeugen vorhanden; keine belegte Auslassung.')+'</p>').join('');
  return notice+(mode==='apparatus'?apparatus(ch,refs,enabled,focusKey):mode==='tosefta'?tosefta(ch,refs):interlinear(ch,refs,enabled));
 }
 function contextText(u,ref,anchor){
  if(anchor.dataset.tcMishnahSpan){
   const indices=new Set(JSON.parse(anchor.dataset.tcMishnahSpan).filter(([r])=>r===ref).map(([,i])=>i));
   let html='',offset=0;
   for(const i of indices){
    const w=u.words[i];
    html+=esc(u.offsetText.slice(offset,w.start))+'<mark>'+esc(u.offsetText.slice(w.start,w.end))+'</mark>';
    offset=w.end;
   }
   return html+esc(u.offsetText.slice(offset));
  }
  const [r,i]=String(anchor.dataset.tcMishnahWord||'').split('|'),w=r===ref?u.words[+i]:null;
  if(!w||!Number.isInteger(w.start))return esc(u.text);
  return esc(u.offsetText.slice(0,w.start))+'<mark>'+esc(u.offsetText.slice(w.start,w.end))+'</mark>'+esc(u.offsetText.slice(w.end));
 }
 function metadataPreview(anchor){
  const [sig,refs]=String(anchor.dataset.tcMishnah||'').split('|'),source=data?.witnesses[sig];if(!source)return '';
  const [wordRef,index]=String(anchor.dataset.tcMishnahWord||'').split('|'),i=Number(index);
  const status=l=>!l?'Zuordnung offen':l.checked?'Geprüfte Zuordnung':l.kind==='source-gap'?'Lücke zwischen belegten Nachbarwörtern':l.uncertain?'Zuordnung (maschinell) · beschädigt / unsicher':l.kind==='joined'?'Wortgruppe (maschinell)':l.kind==='form'?'Form / Wortlaut':l.kind==='absent'?'Kein Gegenstück im maschinellen Vergleich':!l.base.length?'Zusatz (maschineller Vergleich)':'Wortzuordnung (maschinell)';
  return '<b>'+esc(source.name)+'</b>'+String(refs||'').split(',').map(ref=>{
   const u=source.units[ref];if(!u)return '';const w=wordRef===ref&&index!==undefined?u.words[i]:null;
   let h='<p>'+esc(title()+' '+ref)+'</p><small>'+esc(u.id)+'</small>';
   if(u.referenceCorrection)h+='<p>'+esc('Abschnittsnummer nach Handschriftenmarkierung; ursprüngliche XML-ID erhalten.')+'</p>';
   if(w){
    h+='<p>'+esc('Transkriptionswort')+' '+(i+1)+'</p>';
    if(sig!=='K'){
     const chapter=data.interlinear.chapters[ref.split(':')[0]]?.[sig],link=chapter?.links.find(l=>l.reading.some(([r,n])=>r===ref&&n===i));
     const note=chapter?.notes?.find(n=>n.reading.some(([r,j])=>r===ref&&j===i));
     h+='<p>'+esc(note?'Randkommentar (Quelle)':status(link))+'</p>';
    }else for(const other of (projected()?['D','P','C']:['P','C'])){
     const link=data.interlinear.chapters[ref.split(':')[0]]?.[other]?.links.find(l=>l.base.some(([r,n])=>r===ref&&n===i));
     h+='<p>'+esc(name(other))+': '+esc(status(link))+'</p>';
    }
    const notes=window.MishnahAnnotations?wordNotes(sig,ref,i):u.annotations.filter(a=>a.start<w.end&&a.end>w.start||a.start===a.end&&a.start>=w.start&&a.start<w.end);
    if(notes.length)h+='<p><b>'+esc('Befund in der Handschrift')+'</b></p>'+notes.map(a=>noteLine(a,sig)).join('');
   }else{
    const counts=new Map();for(const a of u.annotations)counts.set(annotationLabel(a),(counts.get(annotationLabel(a))||0)+1);
    h+=[...counts].map(([label,n])=>'<p>'+esc(label)+' · '+n+'</p>').join('');
   }
   return h;
  }).join('')+(window.LibraryMishnahMorph?.germanInterlinearSection(anchor,esc)||'')+'<small>Digital Mishnah · '+esc(source.license)+'</small>';
 }
 function preview(anchor){
  const [sig,refs]=anchor.dataset.tcMishnah.split('|'),w=data?.witnesses[sig];if(!w)return '';
  return '<b>'+esc(w.name)+'</b>'+refs.split(',').map(ref=>{const u=w.units[ref];if(!u)return '';return '<p>'+esc(title()+' '+ref)+' · '+esc(u.id)+'</p><div class="tc-mishnah-context" lang="he" dir="rtl">'+contextText(u,ref,anchor)+'</div>'+u.annotations.map(a=>noteLine(a,sig)).join('')+'<details><summary>'+esc('Original-TEI')+'</summary><pre class="tc-mishnah-xml">'+esc(u.raw)+'</pre></details>';}).join('')+'<small>Digital Mishnah · '+esc(w.license)+' · '+esc(w.url)+'</small>';
 }
 return {load,loadVocalized,renderVocalized,render,preview:anchor=>anchor.closest?.('[data-mci-vocalized]')?withVocalized(()=>preview(anchor),anchor.closest('[data-mci-vocalized]').dataset.mciEdition):preview(anchor),metadataPreview:anchor=>anchor.closest?.('[data-mci-vocalized]')?withVocalized(()=>metadataPreview(anchor),anchor.closest('[data-mci-vocalized]').dataset.mciEdition):metadataPreview(anchor),sourceUnit:(sig,ref)=>'<small class="mci-source-ref">'+esc(title()+' '+ref)+' · '+esc('Eigene Handschriftenzählung')+'</small><div dir="rtl">'+data.witnesses[sig].units[ref].words.map((_,i)=>token(sig,[ref,i])).join(' ')+'</div>',refs:ch=>Object.keys(data?.verses||{}).filter(r=>r.startsWith(ch+':'))};
}
return {create,supports};
})();
