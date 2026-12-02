// German translation groups use Kaufmann word indices only; never MT/Strong indices.
(function(global){
'use strict';
const normalize=s=>String(s).normalize('NFD').replace(/[^א-ת]/g,'');
function compatible(expected,actual){return Array.isArray(expected)&&Array.isArray(actual)&&expected.length===actual.length&&expected.every((w,i)=>normalize(w)===normalize(actual[i]?.text??actual[i]));}
function plan(unit,indices){
 const set=new Set(indices),groups=unit.groups.map((g,i)=>({...g,index:i})).filter(g=>g.he.some(i=>set.has(i)));
 return {lead:groups.filter(g=>set.has(Math.min(...g.he))),continuation:groups.filter(g=>!set.has(Math.min(...g.he)))};
}
// Project explicit numbering differences without moving or copying source text.
function project(version,ref,crossSources={}){
 const own=version?.units[ref],parts=[];
 for(const [originRef,u] of Object.entries(version?.units||{})){
  const groups=u.groups.map((g,originGroup)=>({...g,originRef,originGroup})).filter(g=>(g.heRef||originRef)===ref);
  if(groups.length||originRef===ref||(u.contextReview?.unrenderedHebrew||[]).some(x=>x.heRef===ref))parts.push({originRef,u,groups});
 }
 if(!parts.length)return null;
 const he=own?.he||crossSources[ref]?.he;if(!he)return null;
 // Every foreign anchor must have an explicit source binding, even if an own unit exists.
 if(parts.some(p=>p.originRef!==ref)&&!compatible(crossSources[ref]?.he,he))return null;
 const reviewed=parts.every(p=>p.u.contextReview);
 return {he,text:parts.flatMap(p=>p.groups).map(g=>g.de).join(' '),groups:parts.flatMap(p=>p.groups),
  reviewNote:parts.map(p=>(p.originRef!==ref?'Quellabschnitt '+p.originRef+' → Kaufmann '+ref+'. ':'')+(p.u.reviewNote||'')).filter(Boolean).join(' '),
  contextReview:reviewed?{unrenderedHebrew:parts.flatMap(p=>(p.u.contextReview.unrenderedHebrew||[]).filter(x=>(x.heRef||p.originRef)===ref))}:null};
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
 function menu(title){return !catalog(title)?'':'<div class="ilpH">'+esc('Deutsche Übersetzungen')+'</div>'+Object.entries(catalog(title).versions).map(([k,v])=>'<label class="ilpR"><input type="checkbox" value="de:'+k+'" '+(enabled.includes(k)?'checked':'')+'> '+esc(v.label)+'</label>').join('')+'<p class="muted">'+esc('Prüfstatus und Kontextbefunde stehen beim jeweiligen Abschnitt. Offene deutsche Wörter stehen unter dem Vergleich.')+'</p>';}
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
  const labels=grid.querySelector('.mci-labels'),columns=[...grid.querySelector('.mci-columns').children],versions=[];
  const notice=text=>{const p=document.createElement('p');p.className='mgi-notice muted';p.textContent=text;txt.prepend(p);};
  for(const k of selected(title)){
   const v=data.versions[k],u=project(v,ref,data.crossUnitSources);
   if(!v){notice((catalog(title).versions[k]?.label||k)+': Übersetzung fehlt oder wurde geändert; Wortzuordnung wird nicht übernommen.');continue;}
   if(!u)continue;
   if(!compatible(u.he,unit.words)){notice(v.label+': anderer hebräischer Wortstand; keine Wortzuordnung übernommen.');continue;}
   versions.push([k,v,u]);
   const label=document.createElement('div');label.className='mci-cell mgi-label';label.textContent=v.label;label.title=v.versionTitle+(u.contextReview?' · Im Kontext geprüft; abweichende Lesarten gesondert ausgewiesen':'');labels.append(label);
   for(const column of columns){
    const base=column.firstElementChild,indices=[...base.querySelectorAll('[data-vocalized-word],[data-tc-mishnah-word]')].map(w=>Number((w.dataset.vocalizedWord||w.dataset.tcMishnahWord).split('|')[1]));
    const row=document.createElement('div');row.className='mci-cell mgi-cell';row.lang='de';row.dir='ltr';
    const p=plan(u,indices);
    for(const g of p.lead){
     const button=document.createElement('button');button.type='button';button.className='mgi-piece mgi-'+g.status;button.textContent=g.de;button.dataset.mgiHe=g.he.join(',');button.dataset.mgiRef=ref;button.dataset.mgiVersion=k;button.dataset.mgiGroup=String(g.index);button.title=v.label+(g.originRef!==ref?' · Quellabschnitt '+g.originRef+' → Kaufmann '+ref:'')+' · '+(g.status==='reviewed'?'Im Kontext geprüft':'Maschineller Wortzuordnungsvorschlag, noch nicht im Kontext geprüft')+(g.note?' · '+g.note:'');row.append(button,' ');
    }
    if(p.continuation.length&&!p.lead.length){const marker=document.createElement('span');marker.className='mgi-cont';marker.textContent='↖';marker.title='Teil einer gemeinsamen deutschen Wortgruppe';row.append(marker);}
    column.append(row);
   }
   const open=u.groups.filter(g=>!g.he.length&&g.status!=='reviewed');const additions=u.groups.filter(g=>!g.he.length&&g.status==='reviewed');
   if(additions.length){const p=document.createElement('p');p.className='mgi-open';p.dir='ltr';p.lang='de';p.textContent=v.label+' · Ohne einzelne hebräische Entsprechung: '+additions.map(g=>g.de).join(' … ');txt.append(p);}
   if(open.length){const details=document.createElement('details');details.className='mgi-open';const summary=document.createElement('summary');summary.textContent=v.label+' · Noch nicht zugeordnete Wörter ('+open.reduce((n,g)=>n+g.de.split(/\s+/).length,0)+')';const text=document.createElement('p');text.lang='de';text.dir='ltr';text.textContent=open.map(g=>g.de+(g.note?' — '+g.note:'')).join(' … ');details.append(summary,text);txt.append(details);}
  }
  for(const [k,v,u]of versions)if(u.contextReview){
   const details=document.createElement('details');details.className='mgi-open mgi-context-review';const summary=document.createElement('summary');summary.textContent=v.label+' · Kontextbefund';details.append(summary);
   if(u.reviewNote){const p=document.createElement('p');p.textContent=u.reviewNote;details.append(p);}
   for(const item of u.contextReview.unrenderedHebrew||[]){const p=document.createElement('p');p.textContent=item.he.map(i=>u.he[i]).join(' ')+' — '+item.reason;details.append(p);}
   txt.append(details);
  }
  if(versions.length){grid.classList.add('mgi-grid');grid.dataset.mgiRef=ref;grid.dataset.mgiTitle=title;notice(versions.every(([,v,u])=>u.contextReview)?'Deutsch: im Kontext geprüft · abweichende Lesarten und Übersetzerzusätze sind gesondert ausgewiesen.':'Deutsch: vorläufige Wortzuordnung · punktierte Unterstreichung = maschineller Vorschlag.');}
 }
 function syncRows(grid){
  if(!grid.classList.contains('mgi-grid'))return;
  const columns=[...grid.querySelector('.mci-columns').children],labels=grid.querySelector('.mci-label-set')||grid.querySelector('.mci-labels');
  const rows=Math.max(0,...columns.map(c=>c.children.length));
  for(let i=0;i<rows;i++){
   const cells=columns.map(c=>c.children[i]).filter(Boolean);if(labels?.children[i])cells.push(labels.children[i]);
   cells.forEach(c=>c.style.minHeight='');const max=Math.max(0,...cells.map(c=>c.getBoundingClientRect().height));cells.forEach(c=>c.style.minHeight=max+'px');
  }
 }
 const root=$('#rOut');
 root.addEventListener('click',e=>{
  const piece=e.target.closest('.mgi-piece'),base=e.target.closest('[data-vocalized-word],[data-tc-mishnah-word]');if(!piece&&!base)return;
  const grid=e.target.closest('.mgi-grid');if(!grid)return;
  const own=piece?piece.dataset.mgiHe.split(',').map(Number):[Number((base.dataset.vocalizedWord||base.dataset.tcMishnahWord).split('|')[1])];
  const pieces=[...grid.querySelectorAll('.mgi-piece')],hit=new Set(own);
  pieces.filter(p=>p.dataset.mgiHe.split(',').some(i=>hit.has(+i))).forEach(p=>p.dataset.mgiHe.split(',').forEach(i=>hit.add(+i)));
  grid.querySelectorAll('.mgi-hit').forEach(n=>n.classList.remove('mgi-hit'));
  for(const p of pieces)if(p.dataset.mgiHe.split(',').some(i=>hit.has(+i)))p.classList.add('mgi-hit');
  for(const col of grid.querySelector('.mci-columns').children)for(const w of col.firstElementChild.querySelectorAll('[data-vocalized-word],[data-tc-mishnah-word]'))if(hit.has(Number((w.dataset.vocalizedWord||w.dataset.tcMishnahWord).split('|')[1])))w.classList.add('mgi-hit');
 });
 return {load,menu,choose,decorate,syncRows,enabled:title=>selected(title).length>0};
}
const api={compatible,plan,project,create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.MishnahGermanInterlinear=api;
})(typeof window!=='undefined'?window:globalThis);
