// German translation groups use Kaufmann word indices only; never MT/Strong indices.
(function(global){
'use strict';
const automaticAdditionNote='Der Anzeigeort folgt automatisch der deutschen Wortfolge. Eine Einzelprüfung des Anzeigeorts ist hier nicht verzeichnet.';
const normalize=s=>String(s).normalize('NFD').replace(/[^א-ת]/g,'');
function compatible(expected,actual){return Array.isArray(expected)&&Array.isArray(actual)&&expected.length===actual.length&&expected.every((w,i)=>normalize(w)===normalize(actual[i]?.text??actual[i]));}
function plan(unit,indices){
 const set=new Set(indices),groups=unit.groups.map((g,i)=>({...g,index:i})).filter(g=>g.he.some(i=>set.has(i)));
 return {lead:groups.filter(g=>set.has(Math.min(...g.he))),continuation:groups.filter(g=>!set.has(Math.min(...g.he)))};
}
// Placement is independent of alignment: an inline addition never acquires a Hebrew link.
function displayPlan(unit){
 const groups=unit.groups.map((g,index)=>{
  let displayHe=[...g.he],placement='aligned';
  if(!displayHe.length){
   placement=g.candidateHe?.length?'candidate':g.status==='reviewed'?'addition':'unresolved';
   displayHe=[...(g.candidateHe||[])];
   if(placement==='addition'&&Number.isInteger(g.displayAt)&&g.displayAt>=0&&g.displayAt<unit.he?.length)displayHe=[g.displayAt];
   if(placement==='addition'&&g.displayAt===null)placement='section';
   else if(!displayHe.length){
    const before=unit.groups.slice(0,index).reverse().find(x=>x.he.length),after=unit.groups.slice(index+1).find(x=>x.he.length);
    displayHe=before?[Math.max(...before.he)]:after?[Math.min(...after.he)]:unit.he?.length?[0]:[];
   }
  }
  if(typeof g.de==='string'&&g.de.trim()&&!/[\p{L}\p{N}]/u.test(g.de))placement='punctuation';
  return {...g,index,displayHe,placement,automaticPlacement:placement==='addition'&&g.displayAt===undefined};
 });
 // Punctuation enclosed in a continuous source passage follows that passage.
 let previous=null;
 for(const g of groups){
  if(g.placement==='punctuation'&&!g.he.length&&!g.candidateHe?.length)continue;
  if(g.placement==='section'&&previous){
   const distance=g.index-previous.index;
   if(g.originRef===previous.originRef&&(g.originGroup??g.index)-(previous.originGroup??previous.index)===distance){
    for(let i=previous.index+1;i<g.index;i++){
     groups[i].sectionPunctuation=true;groups[i].displayHe=[];
    }
   }
  }
  previous=g.placement==='section'?g:null;
 }
 return groups;
}
function omissions(unit){
 return unit.wordReview?.unrenderedHebrew||unit.contextReview?.unrenderedHebrew||[];
}
// Project explicit numbering differences without moving or copying source text.
function project(version,ref,crossSources={}){
 const own=version?.units[ref],parts=[];
 for(const [originRef,u] of Object.entries(version?.units||{})){
  const groups=u.groups.map((g,originGroup)=>({...g,originRef,originGroup,wordReviewed:Boolean(u.wordReview||g.wordReviewed)})).filter(g=>(g.heRef||originRef)===ref);
  if(groups.length||originRef===ref||omissions(u).some(x=>x.heRef===ref))parts.push({originRef,u,groups});
 }
 if(!parts.length)return null;
 const he=own?.he||crossSources[ref]?.he;if(!he)return null;
 // Every foreign anchor must have an explicit source binding, even if an own unit exists.
 if(parts.some(p=>p.originRef!==ref)&&!compatible(crossSources[ref]?.he,he))return null;
 const reviewed=parts.every(p=>p.u.contextReview);
 return {he,wordReviewed:parts.every(p=>p.u.wordReview),
  wordReviewNote:parts.map(p=>p.u.wordReview?.note).filter(Boolean).join(' '),
  text:parts.flatMap(p=>p.groups).map(g=>g.de).join(' '),groups:parts.flatMap(p=>p.groups),
  reviewNote:parts.map(p=>(p.originRef!==ref?'Quellabschnitt '+p.originRef+' → Kaufmann '+ref+'. ':'')+(p.u.reviewNote||'')).filter(Boolean).join(' '),
  contextReview:reviewed?{unrenderedHebrew:parts.flatMap(p=>omissions(p.u).filter(x=>(x.heRef||p.originRef)===ref).map(x=>({...x,originRef:p.originRef})))}:null};
}
// Goldschmidt prints the Mishnah in capitals; the interlinear line shows normal German case (display only).
// Capitalised: sentence starts, words listed by tools/mishnah-german/build-goldschmidt-case.cjs, and names in Goldschmidt's transliteration (MEÍR, JIŠMA͑ÉL).
const ABBR=/(?:^|[\s(])(?:R|Rabbi|d|h|z|B|vgl|ca|u|s|St|Dr|Kap|Abs)\.$/i;
function recaseGroups(groups){
 const words=groups.map(g=>String(g.de||'')).join(' '),letters=words.match(/\p{L}/gu)||[];
 if(!letters.length||letters.filter(c=>c===c.toUpperCase()).length<letters.length*.8)return groups;
 const nouns=new Set(global.MISHNAH_GERMAN_CAPITALISED||[]);let prev='';
 return groups.map((g,gi)=>{
  if(typeof g.de!=='string')return g;
  const de=g.de.replace(/[\p{L}\p{M}]+/gu,(w,at,all)=>{
   if(w!==w.toUpperCase()||w.length<2)return w;
   const before=(prev+' '+all.slice(0,at)).trimEnd(),l=w.toLowerCase();
   const start=(gi===0&&!all.slice(0,at).trim())||(/[.!?:]["“”»]?$/.test(before)&&!ABBR.test(before));
   const bare=l.normalize('NFC').replace(/\p{M}/gu,''),up=start||nouns.has(bare)||/[^a-zäöüß]/.test(bare);
   return up?l[0].toUpperCase()+l.slice(1):l;
  });
  prev+=' '+g.de;return {...g,de};
 });
}
function create(host){
 const {$,esc,getView}=host,pending=new Map();let enabled=['hoffmann','goldschmidt'];
 try{const p=JSON.parse(localStorage.getItem('mishnahGermanInterlinear')||'null');if(Array.isArray(p))enabled=p.filter(k=>['hoffmann','goldschmidt'].includes(k));}catch{}
 const catalog=title=>global.MISHNAH_GERMAN_CATALOG?.[title];
 const selected=title=>enabled.filter(k=>catalog(title)?.versions[k]);
 async function load(title){
  if(!catalog(title))return null;
  if(!pending.has(title))pending.set(title,host.load(catalog(title).file,()=>global.MISHNAH_GERMAN_BOOKS?.[title]).catch(e=>{pending.delete(title);throw e;}));
  const data=await pending.get(title),versions={};
  for(const k of selected(title)){
   const v=data.versions[k];let doc=null;
   try{doc=await host.readTranslation?.(v.rel);}catch{}
   // A local correction must never silently retain the previous word alignment.
   if(doc?.textHash===v.textHash&&doc.versionTitle===v.versionTitle)versions[k]=v;
  }
  return {...data,versions};
 }
 // Porträt des Übersetzers (Mischnajot: David Hoffmann als Herausgeber); ohne Bild bleibt das „Aa“
 const PIC={hoffmann:'Hoffmann',goldschmidt:'Goldschmidt'},pic=k=>{const p=PIC[k]&&host.portraitOf?.(PIC[k]);return p?'<img class="vpic" src="portraits/'+encodeURIComponent(p.img)+'" alt="" title="'+esc(p.name||'')+'">':'<span class="ilpPh" lang="de">Aa</span>';};
 function menu(title){return !catalog(title)?'':'<div class="ilpH">'+esc('Deutsche Übersetzungen')+'</div>'+Object.entries(catalog(title).versions).map(([k,v],i)=>'<label class="ilpR" data-i="'+(i+1)+'"><input type="checkbox" value="de:'+k+'" '+(enabled.includes(k)?'checked':'')+'>'+pic(k)+'<span class="ilpT"><b>'+esc(v.label)+'</b><small>'+esc(v.versionTitle)+'</small></span><i class="ilpDot"></i></label>').join('')+'<p class="muted">'+esc('Prüfstatus und Kontextbefunde stehen beim jeweiligen Abschnitt. Das Pluszeichen kennzeichnet Übersetzerzusätze, das Fragezeichen offene Wortbezüge. Ergänzungen zum ganzen Abschnitt stehen unter den Wortzeilen.')+'</p>';}
 function choose(value,on,title){
  if(value==='all')enabled=Object.keys(catalog(title)?.versions||{});
  else if(value==='none')enabled=[];
  else if(value.startsWith('de:')){const k=value.slice(3);if(!catalog(title)?.versions[k])return false;enabled=on?[...new Set([...enabled,k])]:enabled.filter(x=>x!==k);}
  else return false;
  try{localStorage.setItem('mishnahGermanInterlinear',JSON.stringify(enabled));}catch{}return true;
 }
 function decorate(txt,title,ref,unit,data,witnessSha256){
  if(!data||data.witnessSha256!==witnessSha256)return;
  if(!unit){for(const k of selected(title)){const v=data.versions[k],u=project(v,ref,data.crossUnitSources);if(!u?.text)continue;const p=document.createElement('p');p.className='mgi-open';p.dir='ltr';p.lang='de';p.textContent=v.label+' · Kein Kaufmann-Wortbezug für diesen Abschnitt: '+u.text;txt.append(p);}return;}
  const grid=txt.querySelector('.mci-grid');if(!grid)return;
  const versions=[];
  const notice=text=>{const p=document.createElement('p');p.className='mgi-notice muted';p.textContent=text;txt.prepend(p);};
  for(const k of selected(title)){
   const v=data.versions[k],u=project(v,ref,data.crossUnitSources);
   if(!v){notice((catalog(title).versions[k]?.label||k)+': Übersetzung fehlt oder wurde geändert; Wortzuordnung wird nicht übernommen.');continue;}
   if(!u)continue;
   if(k==='goldschmidt')u.groups=recaseGroups(u.groups);
   if(!compatible(u.he,unit.words)){notice(v.label+': anderer hebräischer Wortstand; keine Wortzuordnung übernommen.');continue;}
   versions.push([k,v,u]);
  }
  if(versions.length)renderInline(grid,versions,ref);

  for(const [k,v,u]of versions)if(u.contextReview){
   const details=document.createElement('details');details.className='mgi-open mgi-context-review';const summary=document.createElement('summary');summary.textContent=v.label+(u.wordReviewed?' · Wortweise geprüft':' · Im Kontext geprüft');details.append(summary);
   if(u.wordReviewNote){const p=document.createElement('p');p.textContent=u.wordReviewNote;details.append(p);}
   if(u.reviewNote){const p=document.createElement('p');p.textContent=(u.wordReviewed?'Frühere Kontextprüfung: ':'Kontextbefund: ')+u.reviewNote;details.append(p);}
   for(const item of u.contextReview.unrenderedHebrew||[]){const p=document.createElement('p');p.textContent=item.he.map(i=>u.he[i]).join(' ')+' — '+item.reason;details.append(p);}
   txt.append(details);
  }
  if(versions.length){
   grid.classList.add('mgi-grid');grid.dataset.mgiRef=ref;grid.dataset.mgiTitle=title;
   if(versions.every(([,v,u])=>u.wordReviewed))notice('Deutsch: wortweise geprüft · offene Wortbezüge sind mit ? gekennzeichnet.');
   else if(versions.every(([,v,u])=>u.contextReview))notice('Deutsch: im Kontext geprüft · abweichende Lesarten und Übersetzerzusätze sind gesondert ausgewiesen.');
   else notice('Deutsch: vorläufige Wortzuordnung · Prüfstatus über den Wortgruppen.');
  }
 }
 function makePiece(g,k,v,u,ref){
  const section=g.placement==='section'||g.sectionPunctuation,button=document.createElement(section?'span':'button');
  if(!section)button.type='button';
  button.className='mgi-piece mgi-'+g.status+' mgi-'+g.placement;
  button.textContent=g.de;
  if(g.he.length)button.dataset.mgiHe=g.he.join(',');
  if(g.displayHe.length)button.dataset.mgiDisplayHe=g.displayHe.join(',');
  Object.assign(button.dataset,{mgiRef:ref,mgiVersion:k,mgiGroup:String(g.index),mgiOriginRef:g.originRef||ref,mgiOriginGroup:String(g.originGroup??g.index),mgiPlacement:g.placement});
  const title=[v.label];
  if(g.originRef&&g.originRef!==ref)title.push('Quellabschnitt '+g.originRef+' → Kaufmann '+ref);
  if(g.placement==='punctuation')title.push('Zeichensetzung');
  else{
   if(g.wordReviewed)title.push('Wortweise geprüft');
   else if(g.status==='reviewed'||u.contextReview)title.push('Im Kontext geprüft');
   else title.push('Maschineller Vorschlag, noch nicht im Kontext geprüft');
   if(section)title.push('Ergänzung zum Abschnitt ohne Einzelwortort');
   if(g.placement==='addition')title.push('Übersetzerzusatz ohne einzelne hebräische Entsprechung');
   if(g.automaticPlacement)title.push(automaticAdditionNote);
   if(g.placement==='candidate')title.push('Unsichere Entsprechung; keine bestätigte Wortzuordnung');
   if(g.placement==='unresolved')title.push('Wortzuordnung offen; Position nach deutscher Quellfolge');
   if(g.note)title.push(g.note);
  }
  button.title=title.join(' · ');
  return button;
 }
 // Keep all original manuscript cells and word nodes; only their layout containers change.
 function renderInline(grid,versions,ref){
  const container=grid.querySelector('.mci-columns'),columns=[...container.children],labels=grid.querySelector('.mci-labels');
  const wordSelector='[data-vocalized-word],[data-tc-mishnah-word]',indexOf=w=>Number((w.dataset.vocalizedWord||w.dataset.tcMishnahWord).split('|')[1]);
  const columnOf=new Map();columns.forEach((c,j)=>c.firstElementChild.querySelectorAll(wordSelector).forEach(w=>{if(!w.closest('.mci-note-pop'))columnOf.set(indexOf(w),j);}));
  const plans=versions.map(([k,v,u])=>[k,v,u,displayPlan(u)]),ends=columns.map((_,i)=>i);
  const baseWords=new Map();for(const column of columns)for(const word of column.firstElementChild.querySelectorAll(wordSelector))if(!word.closest('.mci-note-pop'))baseWords.set(indexOf(word),word);
  const issues=new Map();
  const addIssue=(indices,issue,warning)=>{for(const i of new Set(indices)){const word=baseWords.get(i);if(!word)continue;if(!issues.has(word))issues.set(word,[]);issues.get(word).push(issue);if(warning)word.classList.add('mgi-conflict');}};
  for(const [k,v,u,groups]of plans){
   for(const g of groups){
    if(g.placement==='punctuation')continue;
    if(g.he.length>1)addIssue(g.he,{kind:'grouped',label:v.label,version:k,de:g.de,note:g.note||'Gemeinsame Übersetzung dieser Quellwörter; die Verteilung auf einzelne Wörter ist noch nicht gesondert festgelegt.',originRef:g.originRef||ref,ref},false);
    if(g.status==='uncertain'||g.placement==='candidate'||g.placement==='unresolved')addIssue(g.candidateHe?.length?g.candidateHe:g.he.length?g.he:g.displayHe,{kind:'uncertain',label:v.label,version:k,de:g.de,note:(g.note||'Wortbezug offen.')+(!g.he.length&&!g.candidateHe?.length?' Die Inlineposition dient nur dem Leseanschluss und ist keine bestätigte Entsprechung.':''),originRef:g.originRef||ref,ref},Boolean(g.he.length||g.candidateHe?.length));
    else if(g.wordReviewed&&g.he.length===1&&g.note)addIssue(g.he,{kind:'wordNote',label:v.label,version:k,de:g.de,note:g.note,originRef:g.originRef||ref,ref},false);
    else if(g.placement==='addition')addIssue(g.displayHe,{kind:'addition',label:v.label,version:k,de:g.de,note:[g.note||'Übersetzerzusatz ohne einzelne hebräische Entsprechung.',g.automaticPlacement?automaticAdditionNote:''].filter(Boolean).join(' '),originRef:g.originRef||ref,ref},false);
   }
   for(const item of u.contextReview?.unrenderedHebrew||[])addIssue(item.he,{kind:'unrendered',label:v.label,version:k,de:'',note:item.reason||'Ohne deutsche Entsprechung in dieser Übersetzung.',originRef:item.originRef||ref,ref},true);
  }
  for(const [word,list]of issues)word.dataset.mgiIssues=JSON.stringify(list);

  for(const [,,,groups]of plans)for(const g of groups){const js=g.displayHe.map(i=>columnOf.get(i)).filter(Number.isInteger);if(js.length)ends[Math.min(...js)]=Math.max(ends[Math.min(...js)],...js);}
  for(let start=0;start<columns.length;){
   let end=ends[start];for(let j=start;j<=end;j++)end=Math.max(end,ends[j]);
   const cluster=document.createElement('div');cluster.className='mci-column mgi-cluster';
   const slots=new Map(),original=[];let slot=1;
   for(let j=start;j<=end;j++){
    const cells=[...columns[j].children],base=cells[0],words=[...base.querySelectorAll(wordSelector)].filter(w=>!w.closest('.mci-note-pop')),first=slot;
    if(words.length){
     let wrapper=null,prefix=[];
     for(const node of [...base.childNodes]){
      if(words.includes(node)){
       wrapper=document.createElement('span');wrapper.className='mci-cell mgi-hebrew';wrapper.style.gridColumn=String(slot);wrapper.style.gridRow='1';wrapper.dataset.mgiRow='0';
       slots.set(indexOf(node),slot++);wrapper.append(...prefix);prefix=[];cluster.append(wrapper);
      }
      if(wrapper)wrapper.append(node);else prefix.push(node);
     }
     if(prefix.length){const extra=document.createElement('span');extra.className='mci-cell';extra.style.gridColumn=String(slot++);extra.style.gridRow='1';extra.append(...prefix);cluster.append(extra);}
    }else{base.style.gridColumn=String(slot++);base.style.gridRow='1';base.dataset.mgiRow='0';cluster.append(base);}
    original.push({cells:cells.slice(1),first,last:slot-1});
   }
   cluster.style.gridTemplateColumns='repeat('+Math.max(1,slot-1)+', minmax(max-content, auto))';
   plans.forEach(([k,v,u,groups],vi)=>{
    const lines=[];
    for(const g of groups){
     if(g.placement==='section'||g.sectionPunctuation)continue;
     const positions=g.displayHe.map(i=>slots.get(i)).filter(Number.isInteger);
     // A source section without any Hebrew anchor remains inline in its first cluster.
     if(!positions.length&&start!==0)continue;
     if(!positions.length&&g.displayHe.some(i=>columnOf.has(i)))continue;
     let first=positions.length?Math.min(...positions):1,last=positions.length?Math.max(...positions):slot-1;
     const overlaps=lines.filter(x=>x.first<=last&&x.last>=first);
     let line=overlaps[0]?.node;
     if(!line){line=document.createElement('span');line.className='mgi-cell mgi-'+k;line.lang='de';line.dir='ltr';line.dataset.mgiRow=String(vi+1);line.style.gridRow=String(vi+2);cluster.append(line);lines.push({first,last,node:line});}
     else{
      first=Math.min(first,...overlaps.map(x=>x.first));last=Math.max(last,...overlaps.map(x=>x.last));
      for(const x of overlaps.slice(1)){line.append(' ',...x.node.childNodes);x.node.remove();lines.splice(lines.indexOf(x),1);}
      const record=lines.find(x=>x.node===line);record.first=first;record.last=last;
     }
     line.style.gridColumn=first+' / '+(last+1);
     const button=makePiece(g,k,v,u,ref);
     if(line.childNodes.length)line.append(' ');line.append(button);
    }
    if(!lines.length){const empty=document.createElement('span');empty.className='mgi-cell mgi-'+k;empty.dataset.mgiRow=String(vi+1);empty.style.gridRow=String(vi+2);empty.style.gridColumn='1 / -1';cluster.append(empty);}
    for(const {node}of lines){const buttons=[...node.querySelectorAll('.mgi-piece')].sort((a,b)=>Number(a.dataset.mgiGroup)-Number(b.dataset.mgiGroup));node.replaceChildren();buttons.forEach((b,i)=>{if(i)node.append(' ');node.append(b);});}
   });
   for(const {cells,first,last}of original)cells.forEach((cell,i)=>{cell.style.gridColumn=first+' / '+(last+1);cell.style.gridRow=String(versions.length+i+2);cell.dataset.mgiRow=String(versions.length+i+1);cluster.append(cell);});
   container.insertBefore(cluster,columns[start]);for(let j=start;j<=end;j++)columns[j].remove();start=end+1;
  }
  for(const [k,v,u,groups]of plans){
   const additions=groups.filter(g=>g.placement==='section'||g.sectionPunctuation);if(!additions.length)continue;
   grid.classList.add('mgi-has-section');
   const section=document.createElement('section');section.className='mgi-open mgi-section-notes mgi-'+k;section.dir='ltr';section.lang='de';
   const hasFolio=additions.some(g=>/^<folio>/i.test(g.de));
   const label=document.createElement('strong');label.textContent=v.label+(hasFolio?' · Druckvermerke und Ergänzungen zum Abschnitt':' · Ergänzungen zum Abschnitt');section.append(label);
   const runs=[];
   for(const g of additions){
    const previous=runs.at(-1)?.at(-1);
    if(previous&&g.originRef===previous.originRef&&g.originGroup===previous.originGroup+1)runs.at(-1).push(g);
    else runs.push([g]);
   }
   for(const run of runs){
    const details=document.createElement('details'),summary=document.createElement('summary'),reasons=new Set();
    for(const g of run){
     const piece=makePiece(g,k,v,u,ref);
     const folio=g.de.match(/^(<folio>)(.*?)(<\/folio>)$/i);
     if(folio){
      // Keep the source markup in textContent while displaying the printed locator.
      const open=document.createElement('span'),close=document.createElement('span');open.hidden=close.hidden=true;
      open.textContent=folio[1];close.textContent=folio[3];piece.replaceChildren(open,folio[2],close);
     }
     if(summary.childNodes.length)summary.append(' ');
     summary.append(piece);reasons.add(g.note);
    }
    details.append(summary);
    const origin=run[0].originRef;
    if(origin&&origin!==ref){const source=document.createElement('p');source.textContent='Quellabschnitt '+origin+' → Kaufmann '+ref;details.append(source);}
    for(const reason of reasons){if(reason){const p=document.createElement('p');p.textContent=reason;details.append(p);}}
    section.append(details);
   }
   grid.append(section);
  }
  const existing=[...labels.children];
  versions.forEach(([k,v,u],i)=>{const label=document.createElement('div');label.className='mci-cell mgi-label mgi-'+k;label.textContent=v.label;label.title=v.versionTitle;labels.insertBefore(label,existing[1]||null);});
 }
 function syncRows(grid){
  if(!grid.classList.contains('mgi-grid'))return;
  const clusters=[...grid.querySelector('.mci-columns').children],labels=grid.querySelector('.mci-label-set')||grid.querySelector('.mci-labels');
  for(let i=0;i<(labels?.children.length||0);i++){
   const cells=clusters.flatMap(c=>[...c.children].filter(x=>Number(x.dataset.mgiRow)===i));if(labels.children[i])cells.push(labels.children[i]);
   cells.forEach(c=>c.style.minHeight='');const max=Math.max(0,...cells.map(c=>c.getBoundingClientRect().height));cells.forEach(c=>c.style.minHeight=max+'px');
  }
 }
 const root=$('#rOut');
 root.addEventListener('click',e=>{
  const piece=e.target.closest('.mgi-piece'),base=e.target.closest('[data-vocalized-word],[data-tc-mishnah-word]');if(!piece&&!base)return;
  const grid=e.target.closest('.mgi-grid');if(!grid)return;
  if(piece?.closest('.mgi-section-notes'))return; // The native details element opens the section finding.
  if(piece&&!piece.dataset.mgiHe){const first=Number(piece.dataset.mgiDisplayHe?.split(',')[0]),word=[...grid.querySelectorAll('.mgi-hebrew [data-vocalized-word],.mgi-hebrew [data-tc-mishnah-word]')].find(w=>Number((w.dataset.vocalizedWord||w.dataset.tcMishnahWord).split('|')[1])===first);if(word)(word.matches('.mhw')?word:word.querySelector('.mhw')||word).click();return;}
  const own=piece?piece.dataset.mgiHe.split(',').map(Number):[Number((base.dataset.vocalizedWord||base.dataset.tcMishnahWord).split('|')[1])];
  const pieces=[...grid.querySelectorAll('.mgi-piece[data-mgi-he]')],hit=new Set(own);
  pieces.filter(p=>p.dataset.mgiHe.split(',').some(i=>hit.has(+i))).forEach(p=>p.dataset.mgiHe.split(',').forEach(i=>hit.add(+i)));
  grid.querySelectorAll('.mgi-hit').forEach(n=>n.classList.remove('mgi-hit'));
  for(const p of pieces)if(p.dataset.mgiHe.split(',').some(i=>hit.has(+i)))p.classList.add('mgi-hit');
  for(const w of grid.querySelectorAll('.mgi-hebrew [data-vocalized-word],.mgi-hebrew [data-tc-mishnah-word]'))if(hit.has(Number((w.dataset.vocalizedWord||w.dataset.tcMishnahWord).split('|')[1])))w.classList.add('mgi-hit');
 });
 return {load,menu,choose,decorate,syncRows,enabled:title=>selected(title).length>0};
}
const api={compatible,plan,displayPlan,project,recaseGroups,create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.MishnahGermanInterlinear=api;
})(typeof window!=='undefined'?window:globalThis);
