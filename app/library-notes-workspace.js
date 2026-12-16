// Shared notebook over the existing library and research stores; no migration or duplicate records.
window.LibraryNotesWorkspace=(()=>{
 'use strict';
 const Rich=window.NotesRichText,F=window.NotesFormatting,D=window.NotesWorkspaceData,A=window.research,clone=x=>structuredClone(x),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const split=s=>[...new Set(String(s||'').split(/[,;]/).map(s=>s.trim()).filter(Boolean))];
 function create(host){
  const $=s=>document.querySelector(s),root=$('#nOut'),draftKey='notesWorkspaceDrafts:'+(window.frameElement?'pane':'main');
  let state={projects:[],sheets:[],notes:[]},draft=null,base=null,dirty=false,saving=false,revision=0,message='',filterTimer,refreshId=0;
  let cache={entries:{},selected:''},manual=[];try{cache=JSON.parse(localStorage.getItem(draftKey)||'null')||cache;if(!cache.entries)cache.entries={};manual=JSON.parse(localStorage.getItem('notesWorkspaceOrder')||'[]');}catch{}
  root.dataset.mobileView='list';
  root.innerHTML='<p id="nwStatus" role="status" aria-live="polite"></p><div class="nw-layout"><aside id="nwNotebooks" aria-label="Notizbücher"><div class="nw-column-head"><h2>Notizbücher</h2><button id="nwNewNotebook" title="Neues Notizbuch" aria-label="Neues Notizbuch">＋</button></div><p class="nw-notebook-hint">Deine Projekte als Notizbücher</p><input id="nwNotebookSearch" type="search" placeholder="Notizbuch suchen …" aria-label="Notizbücher durchsuchen"><div id="nwNotebookList"></div></aside><div class="nw-divider" data-nw-resize="books" role="separator" tabindex="0" aria-label="Breite der Notizbücher" aria-orientation="vertical"></div><aside class="nw-sidebar" aria-label="Notizenliste"><div class="nw-column-head"><span id="nCount" class="muted"></span><span id="nwSortSlot"></span></div><div id="nwNotebookContext"></div><div id="nwList" role="list"></div></aside><div class="nw-divider" data-nw-resize="list" role="separator" tabindex="0" aria-label="Breite der Notizenliste" aria-orientation="vertical"></div><section id="nwEditor" aria-label="Notiz bearbeiten"><p class="muted">Wähle eine Notiz oder lege eine neue an.</p></section></div><div id="nwUndo" hidden></div>';
  $('#nwSortSlot').append($('#nSort'));
  const noteTab=$('#tab-notes');
  function updateTop(){noteTab.style.setProperty('--nw-top',Math.max(0,document.querySelector('header')?.getBoundingClientRect().bottom||0)+$('#notesViews').offsetHeight+'px');document.documentElement.style.setProperty('--notes-head-top',(document.querySelector('header')?.getBoundingClientRect().bottom||0)+'px');}
  try{new ResizeObserver(updateTop).observe(document.querySelector('header'));}catch{}window.addEventListener('resize',updateTop);new MutationObserver(updateTop).observe(document.documentElement,{attributes:true,attributeFilter:['data-tab']});updateTop();
  let paneSizes={books:200,list:360};try{paneSizes={...paneSizes,...JSON.parse(localStorage.getItem('notesPaneSizes')||'{}')};}catch{}
  function sizePanes(){for(const name of ['books','list']){paneSizes[name]=Math.max(name==='books'?150:240,Math.min(name==='books'?340:640,Number(paneSizes[name])||200));root.style.setProperty('--nw-'+name+'-width',paneSizes[name]+'px');const handle=root.querySelector('[data-nw-resize="'+name+'"]');handle.setAttribute('aria-valuenow',paneSizes[name]);handle.setAttribute('aria-valuemin',name==='books'?150:240);handle.setAttribute('aria-valuemax',name==='books'?340:640);}}
  const saveSizes=()=>{try{localStorage.setItem('notesPaneSizes',JSON.stringify(paneSizes));}catch{}};sizePanes();
  root.querySelectorAll('[data-nw-resize]').forEach(handle=>{handle.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();const n=handle.dataset.nwResize;paneSizes[n]=e.key==='Home'?(n==='books'?200:360):paneSizes[n]+(e.key==='ArrowRight'?20:-20);sizePanes();saveSizes();};handle.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const start=e.clientX,n=handle.dataset.nwResize,width=paneSizes[n];handle.setPointerCapture(e.pointerId);handle.onpointermove=m=>{paneSizes[n]=width+m.clientX-start;sizePanes();};handle.onpointerup=()=>{handle.onpointermove=null;saveSizes();};handle.onpointercancel=()=>{handle.onpointermove=null;saveSizes();};};});
  $('#nwToggleBooks').onclick=()=>{if(innerWidth<=1100)root.dataset.booksOpen=root.dataset.booksOpen==='true'?'false':'true';else root.dataset.booksHidden=root.dataset.booksHidden==='true'?'false':'true';$('#nwToggleBooks').setAttribute('aria-expanded',String(innerWidth<=1100?root.dataset.booksOpen==='true':root.dataset.booksHidden!=='true'));};
  $('#nwFiltersToggle').onclick=()=>{const p=$('#nwFilterPanel');p.hidden=!p.hidden;$('#nwFiltersToggle').setAttribute('aria-expanded',String(!p.hidden));};

  const records=()=>D.records(host.getLegacy(),state),key=n=>D.owner(n),all=()=>records();
  function status(text,error=false){message=text;const el=$('#nwStatus');el.textContent=text;el.classList.toggle('is-error',error);el.setAttribute('role',error?'alert':'status');}
  async function run(fn){try{return await fn();}catch(e){status(String(e.message||e).replace(/^Error invoking remote method '[^']*': (Error: )?/,''),true);return null;}}
  function persist(){try{if(draft){cache.selected=key(draft);if(dirty)cache.entries[key(draft)]={record:clone(draft),base:clone(base)};else delete cache.entries[key(draft)];}localStorage.setItem(draftKey,JSON.stringify(cache));}catch{status('Entwurf konnte nicht gesichert werden. Bitte die Notiz speichern.',true);}}
  function changed(){dirty=true;revision++;persist();badge();clearTimeout(filterTimer);filterTimer=setTimeout(renderList,80);}
  function badge(){const b=$('#nwSaveState');if(b)b.textContent=saving?'Wird gespeichert …':dirty?'Ungespeicherter Entwurf':'Gespeichert';const save=$('#nwSave');if(save)save.disabled=saving||!dirty;const discard=$('#nwDiscard');if(discard)discard.hidden=!dirty;}
  function options(){return {query:$('#nFilter').value,kind:$('#nKind').value,only:$('#nOnly').checked,project:$('#nProject').value,work:$('#nWork').value,chapter:$('#nChapter').value,tag:$('#nTagFilter').value};}
  function displayRecords(){const items=records().map(n=>cache.entries[key(n)]?.record||n);for(const pending of Object.values(cache.entries)){if(!items.some(n=>key(n)===key(pending.record)))items.push(pending.record);}if(draft){const at=items.findIndex(n=>key(n)===key(draft));if(at<0)items.unshift(draft);else if(dirty)items[at]=draft;}return items;}
  function filtered(){const items=displayRecords();
   const list=D.filter(items,options(),state.projects),sort=$('#nSort').value;
   list.sort(sort==='new'?(a,b)=>(b.ts||0)-(a.ts||0):sort==='book'?(a,b)=>D.normalize(D.locations(a)[0]?.work).localeCompare(D.normalize(D.locations(b)[0]?.work))||String(D.locations(a)[0]?.chapter||'').localeCompare(String(D.locations(b)[0]?.chapter||''),undefined,{numeric:true}): (a,b)=>{const ai=manual.indexOf(key(a)),bi=manual.indexOf(key(b));return (ai<0?1e8:ai)-(bi<0?1e8:bi)||(a.order??1e9)-(b.order??1e9)||(b.ts||0)-(a.ts||0);});return list;
  }
  function selectOptions(id,items,label){const el=$(id),selected=el.value;el.innerHTML='<option value="">'+label+'</option>'+items.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');if([...el.options].some(o=>o.value===selected))el.value=selected;}
  function filters(){
   const items=records();selectOptions('#nProject',[['none','Ohne Notizbuch'],...state.projects.map(p=>[p.id,p.title])],'Alle Notizbücher');
   const works=[...new Set(items.flatMap(n=>D.locations(n).map(l=>l.work)).filter(Boolean))].sort();selectOptions('#nWork',works.map(w=>[w,w]),'Alle Werke');
   const chapters=[...new Set(items.flatMap(n=>D.locations(n).filter(l=>!$('#nWork').value||l.work===$('#nWork').value).map(l=>l.chapter)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));selectOptions('#nChapter',chapters.map(c=>[c,c]),'Alle Abschnitte');
   const tags=[...new Set(items.flatMap(n=>[...(n.tags||[]),...(n.topics||[])]))].sort();selectOptions('#nTagFilter',tags.map(t=>[t,t]),'Alle Schlagwörter');$('#ndTagList').innerHTML=tags.map(t=>'<option value="'+esc(t)+'">').join('');
  }
  function renderNotebooks(){
   const items=displayRecords(),selected=$('#nProject').value,query=D.normalize($('#nwNotebookSearch').value);
   const choices=[{id:'',title:'Alle Notizen',count:items.length},{id:'none',title:'Ohne Notizbuch',count:items.filter(n=>!n.projectId).length},...state.projects.map(p=>({id:p.id,title:p.title+(p.archived?' (archiviert)':''),count:items.filter(n=>n.projectId===p.id).length}))];
   $('#nwNotebookList').innerHTML=choices.filter(p=>!query||D.normalize(p.title).includes(query)).map(p=>'<button type="button" data-nw-book="'+esc(p.id)+'" class="nw-book'+(p.id===selected?' active':'')+'" '+(p.id===selected?'aria-current="true"':'')+'><span class="nw-book-icon" aria-hidden="true">▤</span><span><b>'+esc(p.title)+'</b><small>'+p.count+' '+(p.count===1?'Eintrag':'Einträge')+'</small></span></button>').join('')||'<p class="muted">Kein passendes Notizbuch.</p>';
  }
  function renderFilterChips(){
   const chips=[['nProject',$('#nProject').value?($('#nProject').selectedOptions[0]?.textContent||'Notizbuch'):''],['nKind',$('#nKind').value!=='all'?$('#nKind').selectedOptions[0]?.textContent:''],['nWork',$('#nWork').value],['nChapter',$('#nChapter').value?'Abschnitt '+$('#nChapter').value:''],['nTagFilter',$('#nTagFilter').value],['nOnly',$('#nOnly').checked?'Mit eigenem Text':'']];
   $('#nwFilterChips').innerHTML=chips.filter(([,label])=>label).map(([id,label])=>'<button data-nw-clear="'+id+'" title="Filter entfernen">'+esc(label)+' <span aria-hidden="true">×</span></button>').join('');
  }
  function renderList(){
   const selectedProject=state.projects.find(p=>p.id===$('#nProject').value),pending=selectedProject?displayRecords().filter(n=>n.projectId===selectedProject.id&&cache.entries[key(n)]).length:0;
   $('#nwNotebookContext').innerHTML=selectedProject?'<b>'+esc(selectedProject.title)+'</b><p>'+records().filter(n=>n.projectId===selectedProject.id).length+' gespeicherte Notizen'+(pending?' · '+pending+' mit Entwurf. Ungespeicherte Änderungen sind nur hier sichtbar.':'. Dieselben Notizen findest du unter Quellenblätter.')+'</p><button id="nwOpenResearch">Zu den Quellenblättern →</button><button id="nwRenameNotebook" class="nw-inline">Umbenennen</button>':'';
   const bridge=$('#nwOpenResearch');if(bridge)bridge.onclick=()=>run(()=>host.getResearch().showNotebook(selectedProject.id));
   const rename=$('#nwRenameNotebook');if(rename)rename.onclick=()=>run(async()=>{const dlg=document.createElement('dialog');dlg.className='nw-dialog';dlg.innerHTML='<form><h2>Notizbuch umbenennen</h2><label>Name<input id="nwRenameName" required value="'+esc(selectedProject.title)+'"></label><p class="nw-hint">Der Name wird auch unter Quellenblätter aktualisiert. Deine Notizen bleiben zugeordnet.</p><p class="nw-rename-error" role="alert"></p><button type="submit" class="primary">Speichern</button><button type="button">Abbrechen</button></form>';document.body.append(dlg);await new Promise(resolve=>{dlg.onclose=resolve;dlg.querySelector('[type=button]').onclick=()=>dlg.close();dlg.querySelector('form').onsubmit=async e=>{e.preventDefault();const title=dlg.querySelector('input').value.trim();if(!title)return;const submit=dlg.querySelector('[type=submit]');submit.disabled=true;try{await A.put('projects',{...selectedProject,title},selectedProject.version);await refresh();dlg.close();}catch(err){dlg.querySelector('.nw-rename-error').textContent=err.message;}finally{submit.disabled=false;}};dlg.showModal();dlg.querySelector('input').select();});dlg.remove();});
   const list=filtered(),labels={bookmark:'Lesezeichen',linked:'Notiz',free:'Freie Notiz'};$('#nCount').textContent=list.length+' '+(list.length===1?'Eintrag':'Einträge');renderNotebooks();renderFilterChips();
   $('#nwList').innerHTML=list.map(n=>{const stamp=n.ts?new Date(n.ts).toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'}):'Neuer Entwurf',project=state.projects.find(p=>p.id===n.projectId)?.title;return '<div class="nw-list-row" role="listitem"><button class="nw-item'+(draft&&key(n)===key(draft)?' active':'')+'" data-nw-note="'+esc(key(n))+'" '+(draft&&key(n)===key(draft)?'aria-current="true"':'')+'><b>'+esc(D.title(n))+'</b><span>'+esc(D.excerpt(n).slice(0,440)||'Noch kein eigener Text.')+'</span>'+(D.refs(n).length&&D.title(n)!==D.referenceLabel(D.refs(n)[0])?'<small class="nw-list-source">'+esc(D.referenceLabel(D.refs(n)[0])+(D.refs(n).length>1?' · +'+(D.refs(n).length-1):''))+'</small>':'')+'<small class="nw-list-meta"><span aria-hidden="true">'+(D.kind(n)==='bookmark'?'☆':'✎')+'</span> '+esc(cache.entries[key(n)]?'Entwurf':stamp)+' · '+esc(labels[D.kind(n)])+(!$('#nProject').value&&project?' · '+esc(project):'')+'</small></button>'+($('#nSort').value==='manual'?'<div class="nw-order"><button data-nw-move="-1" data-owner="'+esc(key(n))+'" aria-label="Notiz nach oben">↑</button><button data-nw-move="1" data-owner="'+esc(key(n))+'" aria-label="Notiz nach unten">↓</button></div>':'')+'</div>';}).join('')||'<p class="nw-list-empty">Keine passenden Notizen. Lege eine neue an oder ändere die Filter.</p>';
  }
  $('#nwNotebookSearch').oninput=renderNotebooks;
  function selectNotebook(id){$('#nProject').value=id;root.dataset.booksOpen='false';renderList();const list=filtered();if(!draft||!list.some(n=>key(n)===key(draft))){if(list.length)edit(list[0]);else{persist();draft=null;base=null;dirty=false;cache.selected='';persist();renderEditor();}}}
  $('#nwNotebookList').onclick=e=>{const b=e.target.closest('[data-nw-book]');if(b)selectNotebook(b.dataset.nwBook);};
  $('#nwFilterChips').onclick=e=>{const b=e.target.closest('[data-nw-clear]');if(!b)return;const id=b.dataset.nwClear,el=$('#'+id);if(id==='nOnly')el.checked=false;else el.value=id==='nKind'?'all':'';if(id==='nWork'){$('#nChapter').value='';filters();}renderList();};
  $('#nwNewNotebook').onclick=()=>run(async()=>{const dlg=document.createElement('dialog');dlg.className='nw-dialog';dlg.innerHTML='<form><h2>Neues Notizbuch</h2><label>Name<input id="nwNotebookName" required placeholder="z. B. Jesaja 4"></label><p class="nw-hint">Das Notizbuch ist auch unter Quellenblätter als Projekt verfügbar.</p><p class="nw-book-error" role="alert"></p><button type="submit" class="primary">Anlegen</button><button type="button">Abbrechen</button></form>';document.body.append(dlg);await new Promise(resolve=>{dlg.onclose=resolve;dlg.querySelector('[type=button]').onclick=()=>dlg.close();dlg.querySelector('form').onsubmit=async e=>{e.preventDefault();const title=dlg.querySelector('input').value.trim();if(!title)return;const submit=dlg.querySelector('[type=submit]');submit.disabled=true;try{const id=crypto.randomUUID();await A.put('projects',{id,title},0);D.rememberNotebook(localStorage,id);await refresh();$('#nProject').value=id;renderList();root.dataset.booksOpen='false';dlg.close();}catch(err){dlg.querySelector('.nw-book-error').textContent=err.message;}finally{submit.disabled=false;}};dlg.showModal();});dlg.remove();});

  const histories=new Map(),editorOpen=new Set();
  const ui=()=>{cache.ui??={};const value=cache.ui[key(draft)]??={direction:'auto',preview:false};if(!['auto','rtl','ltr'].includes(value.direction))value.direction='auto';return value;};
  function history(){const owner=key(draft);let h=histories.get(owner);if(!h||h.entries[h.at].text!==(draft.note||'')){h=new F.History(draft.note||'');histories.set(owner,h);}return h;}
  function textState(){const t=$('#nwText');return {text:t.value,start:t.selectionStart,end:t.selectionEnd};}
  function updateHistory(){const h=history();$('#nwUndoText').disabled=!h.canUndo;$('#nwRedoText').disabled=!h.canRedo;}
  function showPreview(){const t=$('#nwText'),p=$('#nwPreview'),rich=$('#nwRichText');if(!t||!p||!rich)return;const config=ui(),source=config.mode==='source';t.hidden=config.preview||!source;rich.hidden=config.preview||source;p.hidden=!config.preview;if(rich.__markdown!==t.value){rich.innerHTML=Rich.html(t.value);rich.__markdown=t.value;}p.innerHTML=(()=>{const h=F.markdown(t.value);if(!h)return '';try{return window.AutoRef?window.AutoRef.link(h,{last:''}):h;}catch{return h;}})()||'<p class="muted">Noch kein Notiztext.</p>'; /* Stellen in der Vorschau verlinken (Klick öffnet sie im Leser) */p.dir=config.direction;p.querySelectorAll('[dir]').forEach(n=>n.dir=config.direction);rich.dir=config.direction;t.dir=config.direction;$('#nwPreviewToggle').textContent=config.preview?'Bearbeiten':'Vorschau';$('#nwPreviewToggle').setAttribute('aria-pressed',String(config.preview));$('#nwModeToggle').textContent=source?'Formatiert':'Textansicht';}
  function syncRich(){const rich=$('#nwRichText'),value=Rich.toMarkdown(rich),h=histories.get(key(draft));rich.__markdown=value;if(value===draft.note)return;$('#nwText').value=value;h.push({text:value,start:value.length,end:value.length});draft.note=value;changed();updateHistory();}
  function applyText(next,h){if(!next)return;const t=$('#nwText');t.value=next.text;draft.note=next.text;changed();updateHistory();showPreview();if(ui().mode==='source'){t.focus();t.setSelectionRange(next.start,next.end);}else Rich.restore($('#nwRichText'));}
  function formatText(action){const h=history();if(ui().preview){ui().preview=false;showPreview();}if(ui().mode!=='source'){const rich=$('#nwRichText'),range=Rich.selection(rich);Rich.restore(rich,range);if(action==='quote'){const s=rich.ownerDocument.getSelection(),node=s?.anchorNode?.parentElement;document.execCommand('formatBlock',false,node?.closest('blockquote')?'p':'blockquote');}else document.execCommand({bold:'bold',italic:'italic',list:'insertUnorderedList'}[action]);syncRich();return;}const current=textState();h.entries[h.at]={...current};const next=F.format(current.text,current.start,current.end,action);h.push(next);applyText(next,h);}
  async function insertLink(){
   const owner=key(draft),current=textState(),richRange=ui().mode!=='source'?Rich.selection($('#nwRichText')):null,richMode=ui().mode!=='source',dlg=document.createElement('dialog');dlg.className='nw-dialog';
   dlg.innerHTML='<form><h2>Verknüpfung einfügen</h2><label>Webadresse oder Fundstelle<input id="nwLinkTarget" required placeholder="https://… oder Genesis 1:1"></label><p class="nw-hint">Webadressen öffnen im Browser, Fundstellen in Safran.</p><p class="nw-link-error" role="alert"></p><button type="submit">Einfügen</button><button type="button">Abbrechen</button></form>';document.body.append(dlg);
   await new Promise(resolve=>{dlg.onclose=resolve;dlg.querySelector('[type=button]').onclick=()=>dlg.close();dlg.querySelector('form').onsubmit=e=>{e.preventDefault();if(!draft||key(draft)!==owner){dlg.close();return;}try{const value=dlg.querySelector('input').value.trim(),target=F.target(value);if(!target)throw Error('Bitte eine gültige Webadresse oder Fundstelle eingeben.');if(richMode){const label=richRange?.toString()||value;ui().preview=false;showPreview();dlg.close();Rich.restore($('#nwRichText'),richRange);document.execCommand('insertHTML',false,'<a href="#" '+(target.url?'data-nw-url="'+esc(target.url):'data-nw-reference="'+esc(target.reference))+'">'+esc(label)+'</a>');syncRich();}else{const next=F.format(current.text,current.start,current.end,'link',value),h=history();h.entries[h.at]={...current};h.push(next);ui().preview=false;showPreview();dlg.close();applyText(next,h);}}catch(e){dlg.querySelector('.nw-link-error').textContent=e.message;}};dlg.showModal();});dlg.remove();
  }
  function sourceMarkup(r,i){
   const original=r.quote||(!i?draft.excerpt||draft.he||'':''),extra=r.quoteHe&&r.quoteHe!==original?r.quoteHe:!i&&draft.he&&draft.he!==original?draft.he:'',text=original||'',long=text.length>550,hebrew=(text.match(/[\u05d0-\u05ea]/g)||[]).length>(text.match(/[a-zA-Z\u00c0-\u024f]/g)||[]).length;
   return `<article class="nw-ref"><header><button data-nw-open-ref="${i}" class="nw-source-title">${esc(D.referenceLabel(r))}</button><details class="nw-ref-menu"><summary aria-label="Fundstelle verwalten">⋯</summary><div><button data-nw-edit-ref="${i}">Fundstelle bearbeiten …</button><button data-nw-remove-ref="${i}">Fundstelle entfernen</button></div></details></header>
    <p class="nw-edition"><span class="${r.citation?.edition?'nt':''}">${r.citation?.edition?esc(r.citation.edition):esc(I18N.t('Ausgabe nicht erfasst'))}</span> · <button data-nw-change-edition="${i}" class="nw-inline">${esc(I18N.t('Ausgabe wechseln'))}</button></p>
    <div class="nw-source-excerpt"><p class="nw-source-label">Textauszug und Quellenangabe</p>${text?`<blockquote dir="auto"${hebrew?' class="nw-hebrew"':''}>${esc(long?text.slice(0,550).replace(/\s+\S*$/,'')+' …':text)}</blockquote>${long?`<details class="nw-full-quote"><summary>Vollständigen Text anzeigen</summary><blockquote dir="auto"${hebrew?' class="nw-hebrew"':''}>${esc(text)}</blockquote></details>`:''}`:`<p class="muted">Kein Textauszug gespeichert.</p><button data-nw-edit-ref="${i}">Textauszug ergänzen …</button>`}${extra?`<blockquote dir="auto" class="nw-hebrew">${esc(extra)}</blockquote>`:''}</div></article>`;
  }
  function renderEditor(){
   const el=$('#nwEditor');if(!draft){el.innerHTML='<div class="nw-empty"><h2>Deine Notizen</h2><p>Wähle links eine Notiz oder lege eine neue an.</p></div>';return;}
   const refs=D.refs(draft),used=state.sheets.filter(s=>s.blocks.some(b=>b.noteId===draft.id)),projects=state.projects,isBookmark=D.kind(draft)==='bookmark',writing=!isBookmark||editorOpen.has(key(draft)),config=ui();
   const project=projects.find(p=>p.id===draft.projectId)?.title,organised=[...(draft.tags||[]),...(draft.topics||[])].filter(Boolean);
   el.innerHTML=`<div class="nw-editorbar"><button id="nwBackToList" aria-label="Zur Notizenliste">←</button><label class="nw-editor-notebook"><span class="nw-sr-only">Notizbuch</span><select id="nwProject" aria-label="Notizbuch der Notiz">${draft._store==='research'?'':'<option value="">Ohne Notizbuch</option>'}${projects.map(p=>`<option value="${esc(p.id)}" ${draft.projectId===p.id?'selected':''}>${esc(p.title)}</option>`).join('')}</select></label><span id="nwSaveState" role="status"></span><button id="nwSave" class="primary">Speichern</button><details class="nw-actions"><summary aria-label="Weitere Notizaktionen">⋯</summary><div><button id="nwAttach">Ins Quellenblatt …</button><button id="nwDelete" ${!base?'disabled':''}>${isBookmark?'Lesezeichen löschen':'Notiz löschen'}</button><button id="nwDiscard" ${dirty?'':'hidden'}>Entwurf verwerfen</button></div></details></div>
    <div class="nw-editor-scroll"><div class="nw-notebook-head"><label class="nw-title"><span class="nw-sr-only">Titel</span><input id="nwTitle" value="${esc(D.title(draft))}" placeholder="Titel deiner Notiz"></label><p class="nw-context" id="nwContext">${isBookmark?'Lesezeichen':refs.length?'Notiz mit verknüpften Stellen':'Freie Notiz'}</p></div>
    <div class="nw-editorbody"><section class="nw-sources" aria-label="Verknüpfte Stellen"><h3>Verknüpfte Stellen <small>${refs.length||''}</small></h3>${refs.map(sourceMarkup).join('')}<div class="nw-ref-actions"><button id="nwAddRef">＋ Stelle verknüpfen</button><button id="nwManualRef">Manuell …</button></div></section>
     <section class="nw-writing ${writing?'':'nw-bookmark'}" aria-label="Eigene Notiz">
      <div class="nw-bookmark-start" ${writing?'hidden':''}><p>Zu diesem Lesezeichen gibt es noch keinen eigenen Text.</p><button id="nwStartWriting">✎ Notiz hinzufügen</button></div>
      <div id="nwWritingTools" ${writing?'':'hidden'}><div class="nw-formatbar" role="toolbar" aria-label="Notiz formatieren"><button data-nw-format="bold" title="Fett (⌘/Strg+B)" aria-label="Fett"><b>F</b></button><button data-nw-format="italic" title="Kursiv (⌘/Strg+I)" aria-label="Kursiv"><i>K</i></button><button data-nw-format="list" title="Liste" aria-label="Liste">• Liste</button><button data-nw-format="quote" title="Zitat" aria-label="Zitat">❝</button><button id="nwInsertLink" title="Verknüpfung einfügen">↗ Link</button><button id="nwUndoText" aria-label="Textänderung rückgängig" title="Rückgängig (⌘/Strg+Z)">↶</button><button id="nwRedoText" aria-label="Textänderung wiederholen" title="Wiederholen (⌘/Strg+Umschalt+Z)">↷</button><label class="nw-direction"><span class="nw-sr-only">Schreibrichtung</span><select id="nwDirection" aria-label="Schreibrichtung"><option value="auto">Auto ↔</option><option value="rtl">Rechts nach links</option><option value="ltr">Links nach rechts</option></select></label><button id="nwModeToggle" title="Zwischen formatiertem Text und Textansicht wechseln">Textansicht</button><button id="nwPreviewToggle" aria-pressed="false">Vorschau</button></div>
       <div id="nwRichText" class="nw-rich-text" contenteditable="true" role="textbox" aria-label="Eigene Notiz formatiert bearbeiten" aria-multiline="true" dir="${config.direction}" data-placeholder="Deine Notiz …"></div><textarea id="nwText" aria-label="Eigene Notiz" rows="12" dir="${config.direction}" placeholder="Deine Notiz …">${esc(draft.note||'')}</textarea><div id="nwPreview" class="nw-preview" aria-label="Notizvorschau" hidden></div><p class="nw-hint">⌘/Strg+S: speichern · Entwürfe bleiben lokal erhalten.</p></div>
     </section></div>
     <details class="nw-organisation"><summary>Schlagwörter und Themen <span id="nwOrganisationSummary">${esc(organised.join(' · '))}</span></summary><div class="nw-meta"><label>Schlagwörter<input id="nwTags" list="ndTagList" value="${esc((draft.tags||[]).join(', '))}" placeholder="z. B. Unterricht, offene Frage"></label><label>Themen<input id="nwTopics" list="ndTagList" value="${esc((draft.topics||[]).join(', '))}" placeholder="z. B. Schöpfung, Schabbat"></label></div></details>
     ${used.length?`<div class="nw-used"><span>In Quellenblättern:</span>${used.map(s=>`<button data-nw-sheet="${esc(s.id)}">${esc(s.title)}</button>`).join('')}</div>`:''}</div>`;
   $('#nwBackToList').onclick=()=>{root.dataset.mobileView='list';};
   $('#nwTitle').oninput=e=>{if(draft._store==='legacy'&&draft.key)draft.noteTitle=e.target.value;else draft.title=e.target.value;changed();};
   const textarea=$('#nwText');history();
   textarea.oninput=()=>{const next=textState(),h=histories.get(key(draft));h.push(next);draft.note=next.text;changed();updateHistory();showPreview();};
   const undo=()=>{const h=history();applyText(h.undo(),h);},redo=()=>{const h=history();applyText(h.redo(),h);};
   textarea.addEventListener('beforeinput',e=>{const h=history();h.entries[h.at]={...textState()};if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();(e.inputType==='historyUndo'?undo:redo)();}});
   textarea.onkeydown=e=>{if(e.isComposing||!(e.metaKey||e.ctrlKey))return;const k=e.key.toLowerCase();if(['b','i','z','y'].includes(k)){e.preventDefault();if(k==='b'||k==='i')formatText(k==='b'?'bold':'italic');else if(k==='y'||e.shiftKey)redo();else undo();}};
   const rich=$('#nwRichText');rich.oninput=syncRich;rich.onkeydown=textarea.onkeydown;rich.addEventListener('beforeinput',e=>{if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();(e.inputType==='historyUndo'?undo:redo)();}});rich.onclick=e=>{if(e.target.closest('a'))e.preventDefault();};
   const insertPlain=text=>{const content=String(text).split('\n').map(line=>'<p>'+esc(line||'')+'</p>').join('');document.execCommand('insertHTML',false,content);syncRich();};
   rich.onpaste=e=>{e.preventDefault();insertPlain(e.clipboardData.getData('text/plain'));};rich.ondrop=e=>{e.preventDefault();const text=e.dataTransfer?.getData('text/plain');if(text)insertPlain(text);};
   $('#nwUndoText').onclick=undo;$('#nwRedoText').onclick=redo;
   el.querySelectorAll('[data-nw-format]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>formatText(b.dataset.nwFormat);});
   $('#nwInsertLink').onmousedown=e=>e.preventDefault();$('#nwInsertLink').onclick=()=>run(insertLink);
   $('#nwDirection').value=config.direction;$('#nwDirection').onchange=e=>{ui().direction=e.target.value;persist();showPreview();};
   $('#nwModeToggle').onclick=()=>{ui().mode=ui().mode==='source'?'rich':'source';ui().preview=false;persist();showPreview();(ui().mode==='source'?$('#nwText'):$('#nwRichText')).focus();};
   $('#nwPreviewToggle').onclick=()=>{ui().preview=!ui().preview;persist();showPreview();};
   $('#nwStartWriting').onclick=()=>{editorOpen.add(key(draft));renderEditor();(ui().mode==='source'?$('#nwText'):$('#nwRichText')).focus();};
   function organisation(){const project=state.projects.find(p=>p.id===draft.projectId)?.title;$('#nwOrganisationSummary').textContent=[project,...(draft.tags||[]),...(draft.topics||[])].filter(Boolean).join(' · ')||'Optional';}
   $('#nwTags').oninput=e=>{draft.tags=split(e.target.value);changed();organisation();};$('#nwTopics').oninput=e=>{draft.topics=split(e.target.value);changed();organisation();};$('#nwProject').onchange=e=>{draft.projectId=e.target.value;D.rememberNotebook(localStorage,draft.projectId);changed();organisation();};
   $('#nwSave').onclick=()=>run(save);$('#nwDelete').onclick=()=>run(remove);$('#nwAttach').onclick=()=>run(async()=>{if(dirty&&!await save())return;await host.getResearch().attachNote({...draft,title:D.title(draft)});});
   $('#nwAddRef').onclick=()=>run(async()=>{const owner=key(draft);await host.getResearch().pickNoteSources(items=>{if(!draft||key(draft)!==owner)return;draft.refs=[...D.refs(draft),...items.map(b=>({...clone(b.reference),quote:b.text,citation:clone(b.citation)}))];changed();renderEditor();});});
   $('#nwManualRef').onclick=()=>run(()=>manualRef());
   el.querySelectorAll('[data-nw-open-ref]').forEach(b=>b.onclick=()=>run(()=>host.getResearch().openReference(refs[+b.dataset.nwOpenRef])));
   el.querySelectorAll('[data-nw-change-edition]').forEach(b=>b.onclick=()=>run(()=>changeEdition(+b.dataset.nwChangeEdition)));
   el.querySelectorAll('[data-nw-edit-ref]').forEach(b=>b.onclick=()=>run(()=>manualRef(+b.dataset.nwEditRef)));
   el.querySelectorAll('[data-nw-remove-ref]').forEach(b=>b.onclick=()=>{const index=+b.dataset.nwRemoveRef;draft.refs.splice(index,1);if(index===0){delete draft.excerpt;delete draft.he;}changed();renderEditor();});
   el.querySelectorAll('[data-nw-sheet]').forEach(b=>b.onclick=()=>run(()=>host.getResearch().showSheet(b.dataset.nwSheet)));
   $('#nwPreview').onclick=e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();if(a.dataset.nwUrl)void run(()=>window.api.openExternal(a.dataset.nwUrl));else if(a.dataset.nwReference)void run(()=>host.getResearch().openReference({label:a.dataset.nwReference}));};
   $('#nwDiscard').onclick=()=>{const owner=key(draft);delete cache.entries[owner];histories.delete(owner);try{const q=JSON.parse(localStorage.getItem('notesQuickDraft')||'null');if(q?.record?.id===draft.id)localStorage.removeItem('notesQuickDraft');}catch{}dirty=false;if(base)draft=clone(base);else draft=null;persist();renderList();renderEditor();};badge();updateHistory();showPreview();
  }
  function edit(note,unsaved=false,initialBase){persist();const cached=cache.entries[key(note)];draft=clone(cached?.record||note);base=clone(cached?cached.base:initialBase!==undefined?initialBase:(unsaved?records().find(n=>key(n)===key(note)):note)||null);dirty=!!cached||unsaved;revision++;persist();renderList();renderEditor();if(cached)status('Ungespeicherten Entwurf wiederhergestellt.');}
  async function refresh(){const generation=++refreshId;const next=await A.state();if(generation!==refreshId)return;state=next;if(state.legacyError)status('Bibliotheksnotizen konnten nicht geladen werden: '+state.legacyError,true);filters();
   // Refresh project choices without rebuilding a dirty editor or disturbing its selection.
   const projectSelect=$('#nwProject');if(draft&&projectSelect){projectSelect.innerHTML=(draft._store==='research'?'':'<option value="">Ohne Notizbuch</option>')+state.projects.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.title)+'</option>').join('');if(draft.projectId&&!state.projects.some(p=>p.id===draft.projectId)){const option=document.createElement('option');option.value=draft.projectId;option.textContent='Bisher zugeordnetes Notizbuch';projectSelect.append(option);}projectSelect.value=draft.projectId||'';const summary=$('#nwOrganisationSummary');if(summary)summary.textContent=[state.projects.find(p=>p.id===draft.projectId)?.title,...(draft.tags||[]),...(draft.topics||[])].filter(Boolean).join(' · ')||'Optional';}
   if(!draft&&cache.selected){const note=records().find(n=>key(n)===cache.selected)||cache.entries[cache.selected]?.record;if(note)edit(note);}
   else if(draft&&!dirty&&!saving){const current=records().find(n=>key(n)===key(draft));if(current){draft=clone(current);base=clone(current);}renderEditor();}
   else if(draft&&base){const current=records().find(n=>key(n)===key(draft));if(current&&(current.version||current.ts)!==(base.version||base.ts))status('Es gibt einen neueren Speicherstand. Dein Entwurf bleibt erhalten; Speichern prüft auf Konflikte.',true);}
   renderList();
  }
  async function save(){
   if(!draft||saving)return false;if(draft._store==='research'&&!draft.title.trim())throw Error('Bitte einen Titel eingeben.');
   saving=true;badge();const outgoing=clone(draft),owner=key(draft),rev=revision;
   try{
    if(outgoing._store==='research')await A.put('notes',outgoing,base?.version||0);
    else{const {_store,...record}=outgoing;await window.notes.save({...record,expectedTs:base?.ts||0});}
    await host.reload();const stored=records().find(n=>key(n)===owner);if(!stored)throw Error('Gespeicherte Notiz konnte nicht geladen werden.');D.rememberNotebook(localStorage,stored.projectId);
    if(draft&&key(draft)===owner){base=clone(stored);if(rev===revision){draft=clone(stored);dirty=false;delete cache.entries[owner];try{const q=JSON.parse(localStorage.getItem('notesQuickDraft')||'null');if(q?.record?.id===stored.id)localStorage.removeItem('notesQuickDraft');}catch{}persist();$('#nwDelete').disabled=false;$('#nwContext').textContent=D.kind(draft)==='bookmark'?'Lesezeichen':D.refs(draft).length?'Notiz mit verknüpften Stellen':'Freie Notiz';status('');}else{draft.ts=stored.ts;draft.version=stored.version;persist();status('Weitere Änderungen sind noch nicht gespeichert.');}}
    renderList();return true;
   }finally{saving=false;badge();}
  }
  async function remove(){if(!draft||!base)return;const old=clone(base),pending=dirty?clone(draft):null;
   if(old._store==='research')await A.remove('notes',old.id,old.version);else await window.notes.remove(old.id);
   delete cache.entries[key(old)];draft=null;base=null;dirty=false;persist();await host.reload();renderEditor();
   const bar=$('#nwUndo');bar.hidden=false;bar.innerHTML='Notiz entfernt. <button>Rückgängig</button>';bar.querySelector('button').onclick=()=>run(async()=>{if(old._store==='research')await A.put('notes',{...old,version:0},0);else{const {_store,...record}=old;await window.notes.save({...record,expectedTs:0});}bar.hidden=true;await host.reload();const restored=records().find(n=>key(n)===key(old));edit(pending||restored,!!pending);if(pending)base=clone(restored);persist();});setTimeout(()=>bar.hidden=true,10000);
  }
  function replaceReference(index,items){
   const previous=D.refs(draft)[index];
   draft.refs.splice(index,1,...items.map(b=>D.recapturedReference(previous,clone(b))));
   if(index===0){delete draft.excerpt;delete draft.he;}
   changed();renderEditor();
  }
  async function changeEdition(index){
   const owner=key(draft),ref=D.refs(draft)[index];
   if(!ref)return;
   const query=D.referenceLabel(ref),dlg=document.createElement('dialog');
   const t=message=>esc(I18N.t(message));
   dlg.className='nw-dialog';
   dlg.innerHTML=`<form><h2>${t('Ausgabe wechseln')}</h2><p class="nt">${esc(query)}</p>
    <label>${t('Ausgabe')}<select id="nwEditionChoice" disabled><option value="">${t('Ausgabe auswählen …')}</option></select></label>
    <div id="nwEditionPreview" class="nt" dir="auto"></div><p class="err" role="status"></p>
    <div class="bar"><button type="submit" class="primary" disabled>${t('Übernehmen')}</button><button type="button" id="nwEditionCancel">${t('Abbrechen')}</button></div></form>`;
   document.body.append(dlg);
   const choice=dlg.querySelector('select'),submit=dlg.querySelector('[type=submit]'),preview=dlg.querySelector('#nwEditionPreview'),error=dlg.querySelector('.err');
   let generation=0,items=[];
   const fail=err=>{error.textContent=String(err.message||err).replace(/^Error invoking remote method '[^']*': (Error: )?/,'');};
   choice.onchange=async()=>{
    const request=++generation;
    items=[];submit.disabled=true;error.textContent='';preview.textContent='';
    if(!choice.value)return;
    try{
     const rel=choice.value;
     const result=ref.rel&&Array.isArray(ref.sectionPath)&&ref.labels?.length
      ?await A.sourceEditionPreview({source:{type:'source',reference:clone(ref)},rel})
      :await A.sourcePreview({query,rel});
     if(!dlg.open||request!==generation)return;
     items=result;
     preview.textContent=items.map(b=>b.text).join('\n\n');
     submit.disabled=!items.length;
    }catch(err){if(dlg.open&&request===generation)fail(err);}
   };
   await new Promise(resolve=>{
    dlg.onclose=resolve;
    dlg.querySelector('#nwEditionCancel').onclick=()=>dlg.close();
    dlg.querySelector('form').onsubmit=e=>{
     e.preventDefault();
     if(!items.length||!draft||key(draft)!==owner)return;
     replaceReference(index,items);dlg.close();
    };
    dlg.showModal();
    A.sourceEditions(query).then(({editions})=>{
     if(!dlg.open)return;
     for(const e of editions){
      const option=new Option(e.versionTitle+' · '+e.language,e.rel);
      option.className='nt';choice.add(option);
     }
     choice.disabled=!editions.length;
     if(!editions.length)error.textContent=I18N.t('Keine Editionen für diese Auswahl.');
    }).catch(err=>{if(dlg.open)fail(err);});
   });
   dlg.remove();
  }
  async function manualRef(index=null){
   const owner=key(draft),existing=index===null?null:D.refs(draft)[index],dlg=document.createElement('dialog');dlg.className='nw-dialog';
   dlg.innerHTML=`<form><h2>${existing?'Fundstelle bearbeiten':'Manuelle Fundstelle'}</h2><label>Fundstelle<input id="nwManualLabel" required placeholder="z. B. Genesis 1:1" value="${esc(existing?.label||'')}"></label><label>Ausgabe (falls bekannt)<input id="nwManualEdition" value="${esc(existing?.citation?.edition||'')}"></label><p class="nw-hint">Trage die Ausgabe ein, aus der der gespeicherte Text stammt. Ist sie unbekannt, lasse das Feld leer.</p><label>Gespeicherter Textauszug<textarea id="nwManualQuote" rows="6" dir="auto">${esc(existing?.quote||(!index&&existing?draft.excerpt||draft.he||'':''))}</textarea></label>${existing?'<details class="nw-recapture"><summary>Neuen Auszug aus der Bibliothek übernehmen</summary><p>Ersetzt diese Fundstelle und ihren gespeicherten Text durch die ausdrücklich gewählte Ausgabe.</p><button id="nwRecapture" type="button">Ausgabe und Auszug auswählen …</button></details>':''}<div class="bar"><button type="submit" class="primary">${existing?'Übernehmen':'Hinzufügen'}</button><button type="button" id="nwManualCancel">Abbrechen</button></div></form>`;document.body.append(dlg);
   let recapture=false;
   await new Promise(resolve=>{dlg.onclose=resolve;dlg.querySelector('#nwManualCancel').onclick=()=>dlg.close();const replace=dlg.querySelector('#nwRecapture');if(replace)replace.onclick=()=>{recapture=true;dlg.close();};dlg.querySelector('form').onsubmit=e=>{e.preventDefault();if(draft&&key(draft)===owner){const ref={...clone(existing||{}),label:dlg.querySelector('#nwManualLabel').value.trim(),quote:dlg.querySelector('#nwManualQuote').value,citation:{...clone(existing?.citation||{}),edition:dlg.querySelector('#nwManualEdition').value.trim()}};if(index===null)draft.refs=[...D.refs(draft),ref];else draft.refs[index]=ref;changed();renderEditor();}dlg.close();};dlg.showModal();});dlg.remove();
   if(recapture)await host.getResearch().pickNoteSources(items=>{if(!draft||key(draft)!==owner||!items.length)return;replaceReference(index,items);});
  }
  $('#nNew').onclick=()=>{root.dataset.mobileView='editor';const note={id:crypto.randomUUID(),_store:'legacy',kind:'free',title:'Neue Notiz',note:'',tags:[],topics:[],refs:[],projectId:$('#nProject').value==='none'?'':$('#nProject').value||D.lastNotebook(localStorage,state.projects),ts:0};edit(note,true);$('#nwTitle').focus();$('#nwTitle').select();};
  for(const id of ['nFilter','nKind','nOnly','nProject','nWork','nChapter','nTagFilter','nSort'])$('#'+id).addEventListener(id==='nFilter'?'input':'change',()=>{if(id==='nWork'){$('#nChapter').value='';filters();}renderList();});
  $('#nReset').onclick=()=>{for(const id of ['nFilter','nProject','nWork','nChapter','nTagFilter'])$('#'+id).value='';$('#nKind').value='all';$('#nOnly').checked=false;filters();renderList();};
  root.addEventListener('click',e=>{const n=e.target.closest('[data-nw-note]');if(n){root.dataset.mobileView='editor';const record=records().find(r=>key(r)===n.dataset.nwNote)||cache.entries[n.dataset.nwNote]?.record||draft;if(record)edit(record);return;}const b=e.target.closest('[data-nw-move]');if(b){const list=filtered(),at=list.findIndex(n=>key(n)===b.dataset.owner),next=at+Number(b.dataset.nwMove);if(next<0||next>=list.length)return;manual=records().map(key).sort((a,b)=>{const ai=manual.indexOf(a),bi=manual.indexOf(b);return (ai<0?1e8:ai)-(bi<0?1e8:bi);});const from=manual.indexOf(b.dataset.owner),target=manual.indexOf(key(list[next]));if(from<0||target<0)return;manual.splice(from,1);manual.splice(target,0,b.dataset.owner);try{localStorage.setItem('notesWorkspaceOrder',JSON.stringify(manual));}catch{}renderList();}});
  document.addEventListener('keydown',e=>{if(document.documentElement.dataset.tab==='notes'&&!document.querySelector('dialog[open]')&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();void run(save);}});
  A.onChanged(()=>{if(document.documentElement.dataset.tab==='notes')void run(refresh);});
  renderList();
  return {refresh,renderList,all,filtered,selectNotebook:id=>{$('#nReset').click();selectNotebook(id);},openSaved:note=>{root.dataset.mobileView='editor';edit(note);},edit:(note,base)=>{root.dataset.mobileView='editor';edit({...note,_store:note._store||'legacy'},true,base);},projectTitle:id=>state.projects.find(p=>p.id===id)?.title||'',backup:()=>({projects:clone(state.projects),notes:clone(state.notes)}),get draft(){return draft;}};
 }
 return {create};
})();
