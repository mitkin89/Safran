// Source annotations (corrections, hands, abbreviations, damage, notes …) on the Kaufmann words of the
// Digital-Mishnah-based reading editions: a subtle colour on the word, details on its card.
window.LibraryMishnahAnnotations=(()=>{
 'use strict';
 const VERSIONS=new Set(['Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images',"Kaufmann A50 (Digital Mishnah), vocalized after Be'eri",'Kaufmann A50 (Digital Mishnah), diplomatic scaffold']);
 // Same word pattern as tools/mishnah/build.py extract().
 const WORD=/[א-ת□][א-ת֑-ׇ□'’׳"]*/gu;
 const IGNORE='small,sup,.note,.footnote,a.aref,.aref,.mci-labels,.mci-witness,.mci-open,.mci-insertion,.mci-note,.mci-coverage-notice,.mci-unbased-notice';
 const entries=new WeakMap();
 const consonants=s=>String(s||'').replace(/[^א-ת]/g,'');
 const tr=s=>window.I18N?.textCrit?.(String(s))??String(s);
 const CAT_LABEL={correction:'Korrektur oder Nachtrag',damage:'Beschädigung oder unsichere Lesung',abbreviation:'Abkürzung',note:'Anmerkung der Bearbeiter',script:'Schriftbefund (Ligatur, Füller, Zahlzeichen …)'};
 const supports=(title,version)=>VERSIONS.has(version)&&!!window.MISHNAH_KAUFMANN_NOTES_CATALOG?.[title];
 // Card section for one annotated word; `esc` escapes and translates in the host modules.
 function sectionHtml(entry,esc){
  const A=window.MishnahAnnotations;if(!entry||!A)return '';
  const rows=entry.notes.map(a=>{const d=A.describe(a,'K');
   const details=d.details.map(x=>typeof x==='object'?x.count+' '+tr('Zeichen'):tr(x)).join(' · ');
   const he=d.expansion?`<bdi dir="rtl" lang="he">${esc(d.text)}</bdi> → <bdi dir="rtl" lang="he">${esc(d.expansion)}</bdi>`:d.text&&a.tag!=='note'?`<bdi dir="rtl" lang="he">${esc(d.text)}</bdi>`:'';
   const note=a.tag==='note'&&d.text?`<div class="mka-note" lang="en">${esc(d.text)}</div>`:'';
   return `<li class="mka-row mka-c-${d.category}"><span class="mka-label">${esc(tr(d.label))}</span>${he?': '+he:''}${details?` <span class="muted">(${esc(details)})</span>`:''}${note}</li>`;}).join('');
  return `<section class="mka-section"><h4>${esc(tr('Befund in der Handschrift'))}</h4><ul class="mka-list">${rows}</ul><p class="muted mka-credit">${esc(tr('Digital Mishnah (Kaufmann A50), CC BY 4.0. Im Lesetext steht die korrigierte Fassung.'))}</p></section>`;
 }
 function section(el,esc){return sectionHtml(entries.get(el),esc);}
 function create({$,esc,getView,load}){
  let generation=0,popup=null,anchor=null;
  function closePopup(){popup?.remove();popup=null;anchor?.classList.remove('mka-selected');anchor=null;}
  function projection(txt){
   const walker=document.createTreeWalker(txt,NodeFilter.SHOW_TEXT),nodes=[];let text='';
   for(let n;(n=walker.nextNode());){if(n.parentElement.closest(IGNORE)){text+=' ';continue;}nodes.push({node:n,start:text.length,end:text.length+n.nodeValue.length});text+=n.nodeValue;}
   return {text,nodes};
  }
  const locate=(nodes,pos)=>nodes.find(n=>n.start<=pos&&pos<n.end);
  function decorate(cell,unit){
   const txt=cell.querySelector('.txt');if(!txt||!unit)return false;
   const p=projection(txt),words=[...p.text.matchAll(WORD)];
   if(words.length!==unit.n)return false;
   for(const [i,[word]]of Object.entries(unit.w))if(consonants(words[i]?.[0])!==consonants(word))return false;
   const A=window.MishnahAnnotations,jobs=[];
   for(const [i,[word,notes]]of Object.entries(unit.w)){
    const m=words[i],first=locate(p.nodes,m.index),last=locate(p.nodes,m.index+m[0].length-1);if(!first||!last)continue;
    const r=document.createRange();r.setStart(first.node,m.index-first.start);r.setEnd(last.node,m.index+m[0].length-last.start);
    const cat=A.categoryOf(notes);
    // Unmarked words (only a bare abbreviation) still show the evidence on an existing word card.
    jobs.push({r,entry:{ref:unit.ref,index:Number(i),word,notes},cat});
   }
   // Reverse order keeps earlier text-node offsets valid while wrapping.
   for(const j of jobs.reverse()){
    const a=j.r.startContainer.parentElement?.closest('.mhw'),b=j.r.endContainer.parentElement?.closest('.mhw');
    const cards=a||b?[...txt.querySelectorAll('.mhw')].filter(w=>j.r.intersectsNode(w)):[];
    if(!j.cat){for(const el of cards)entries.set(el,j.entry);continue;}
    const targets=cards.length?cards:[(()=>{const s=document.createElement('span');s.className='mka-word';s.tabIndex=0;s.setAttribute('role','button');s.append(j.r.extractContents());j.r.insertNode(s);return s;})()];
    for(const el of targets){el.classList.add('mka','mka-c-'+j.cat);el.dataset.kaufmannNotes=j.entry.ref+'|'+j.entry.index;entries.set(el,j.entry);if(!el.title)el.title=tr('Befund in der Handschrift')+': '+tr(CAT_LABEL[j.cat]||'');}
   }
   cell.dataset.mishnahNotes='1';return true;
  }
  async function refresh(){
   const token=++generation;closePopup();
   const view=getView(),path=view?.sections?.[view.idx]?.path,title=view?.group?.title;
   if(!Array.isArray(path)||path.length!==1||!Number.isInteger(path[0]))return;
   const cells=[...$('#rOut').querySelectorAll('.cell[data-rel]')].filter(c=>!c.dataset.mishnahNotes);
   const targets=cells.map(c=>[c,view.loaded?.find(d=>d.entry.rel===c.dataset.rel)]).filter(([,d])=>d&&d.entry.title===title&&supports(title,d.entry.versionTitle||d.versionTitle));
   if(!targets.length)return;
   try{await load('mishnah-annotations.js',()=>window.MishnahAnnotations);await load(window.MISHNAH_KAUFMANN_NOTES_CATALOG[title],()=>window.MISHNAH_KAUFMANN_NOTES?.[title]);}catch{return;}
   if(token!==generation||getView()!==view)return;
   const notes=window.MISHNAH_KAUFMANN_NOTES[title];
   for(const [cell]of targets){
    if(!cell.isConnected)continue;
    const label=cell.closest('.row')?.dataset.l;if(!/^[1-9]\d*$/.test(label||''))continue;
    const ref=(path[0]+1)+':'+label,unit=notes.units[ref];
    if(unit)decorate(cell,{...unit,ref});
   }
  }
  function position(){if(!popup||!anchor?.isConnected)return;const r=anchor.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;popup.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';popup.style.top=(r.bottom+8+h>innerHeight?Math.max(8,r.top-h-8):r.bottom+8)+'px';}
  function show(el){
   const entry=entries.get(el);if(!entry)return;
   const same=el===anchor;closePopup();if(same)return;
   anchor=el;el.classList.add('mka-selected');popup=document.createElement('div');popup.id='mishnahNotesPopup';popup.setAttribute('role','dialog');popup.setAttribute('aria-label',tr('Befund in der Handschrift'));
   popup.innerHTML=`<div class="mhm-top"><bdi class="mhm-word" dir="rtl" lang="he">${esc(entry.word)}</bdi><button type="button" class="mhm-close" aria-label="${esc(tr('Schließen'))}">✕</button></div>`+sectionHtml(entry,esc);
   popup.onclick=e=>{if(e.target.closest('.mhm-close'))closePopup();};
   document.body.append(popup);position();
  }
  $('#rOut').addEventListener('click',e=>{const w=e.target.closest('.mka-word');if(!w||e.detail>1||String(window.getSelection()||'').trim())return;show(w);});
  $('#rOut').addEventListener('keydown',e=>{const w=e.target.closest('.mka-word');if(w&&(e.key==='Enter'||e.key===' ')){e.preventDefault();show(w);popup?.querySelector('button')?.focus();}});
  document.addEventListener('pointerdown',e=>{if(popup&&!e.target.closest('#mishnahNotesPopup,.mka-word'))closePopup();},true);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&popup){const a=anchor;closePopup();a?.focus?.({preventScroll:true});}},true);
  addEventListener('resize',position);document.addEventListener('scroll',position,{capture:true,passive:true});
  return {refresh,close:closePopup};
 }
 return {create,section,sectionHtml,supports};
})();
