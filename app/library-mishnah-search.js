// Search the source-bound Lesarten records, without loading the 63 full manuscript editions.
window.LibraryMishnahSearch=(()=>{
'use strict';
const categories={
 'Wortlaut':['Wortwechsel','Wortgruppe','Zusatz','Auslassung','Mögliche Auslassung','Verneinung','Namensform','Zusammenziehung'],
 'Grammatik und Wortform':['Wortform','Anlaut','Endung','Pluralendung','Geschlecht'],
 'Schrift und Trennung':['Schreibweise','Buchstaben','Schriftzeichen','Wortgrenze','Kurzform','Abkürzung','Abkürzungszeichen'],
 'Bedeutung':['Reinheit','Haftung','Lobpreis'],
 'Offene Befunde':['Textlücke','Zuordnung offen','Transkription']
};
const orders=['Seraim','Moed','Naschim','Nesikin','Kodaschim','Toharot'];
const fold=s=>String(s).normalize('NFD').replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7\u0300-\u036f]/gu,'').replace(/[׳’]/g,"'").replace(/״/g,'"').toLowerCase();
const short=book=>book.replace(/^Mishnah /,'');
function records(book,notes){
 const rows=[],pairs=new Map();
 for(const [key,[type,note]] of Object.entries(notes)){
  const [ref,w,anchor,source,position,base,reading]=key.split('|');
  const [ch,v]=ref.split(':').map(Number);
  const row={key,book,ch,v,ref,w,anchor,source,position,base,reading,type,note,
   offset:Number(anchor.match(/#(\d+)/)?.[1]||0)+(anchor.startsWith('nach ')?0.5:0)};
  rows.push(row);
  // Only identical readings at the same Kaufmann span. A lacuna is not agreement.
  if(categories['Offene Befunde'].includes(type)||type==='Mögliche Auslassung'||base===reading||(base+reading).includes('□'))continue;
  const pair=[ref,anchor,base,reading].join('|'),other=pairs.get(pair);
  if(other&&other.w!==w)other.both=row.both=true;
  pairs.set(pair,row);
 }
 return rows.sort((a,b)=>a.ch-b.ch||a.v-b.v||a.offset-b.offset||b.w.localeCompare(a.w));
}
function filter(rows,{query='',witnesses='PC',type='',book='',both=false,sort='place'},t=s=>s){
 const parts=fold(query).trim().split(/\s+/).filter(Boolean);
 const isRef=q=>/^\d+[:,]\d+$/.test(q);
 const refs=parts.filter(isRef).map(q=>q.replace(',',':')),terms=parts.filter(q=>!isRef(q));
 const labels=new Map();
 function label(type){
  if(!labels.has(type))labels.set(type,t(type));
  return labels.get(type);
 }
 const result=rows.filter(r=>{
  if(!witnesses.includes(r.w)||both&&!r.both||book&&book!==r.book)return false;
  if(type&&r.type!==type&&!categories[type]?.includes(r.type))return false;
  if(refs.length&&!refs.includes(r.ref))return false;
  if(!terms.length)return true;
  const text=fold([r.book,r.ref,r.w==='P'?'Parma':'Cambridge',r.base,r.reading,r.type,label(r.type),r.note].join(' '));
  return terms.every(q=>text.includes(q));
 });
 if(sort==='type'){
  const collator=new Intl.Collator(window.I18N?.loc);
  result.sort((a,b)=>collator.compare(label(a.type),label(b.type)));
 }
 return result;
}
function create(host){
 const {$}=host,box=$('#tcMishnahSearch'),raw=s=>host.esc(String(s)),t=s=>window.I18N?.textCrit?.(s)??s,esc=s=>raw(t(s));
 const books=Object.values(window.MISHNAH_TEXTCRIT_CATALOG).sort((a,b)=>a.coordinate[0]-b.coordinate[0]||a.coordinate[1]-b.coordinate[1]);
 let loading,shown=150,timer,results=[];
 function load(){
  return loading??=Promise.all(books.map(async b=>{
   const notes=await host.load('mishnah-apparatus-notes/'+b.slug+'.js',()=>window.MISHNAH_APPARATUS_NOTES?.[b.title]);
   return records(b.title,notes);
  })).then(lists=>lists.flat()).catch(err=>{loading=null;throw err;});
 }
 function mount(){
  if(box.dataset.ready)return;
  box.dataset.ready='1';
  const option=(value,label)=>'<option value="'+raw(value)+'">'+raw(label)+'</option>';
  const group=(label,items)=>'<optgroup label="'+esc(label)+'">'+items.join('')+'</optgroup>';
  const types=Object.entries(categories).map(([label,items])=>group(label,[option(label,t(label)+' · '+t('Alle')),...items.map(k=>option(k,t(k)))])).join('');
  const titles=orders.map((order,i)=>group(order,books.filter(b=>b.coordinate[0]===i+1).map(b=>option(b.title,short(b.title))))).join('');
  box.innerHTML='<div class="tcs-form"><input type="search" dir="auto" id="tcmsQ" aria-label="'+esc('Lesarten durchsuchen')+'" placeholder="'+esc('Hebräisch, Kurzbefund oder Stelle')+'">'+
   '<div class="tcs-filters"><label><input type="checkbox" data-ms-w="P" checked> Parma</label><label><input type="checkbox" data-ms-w="C" checked> Cambridge</label>'+
   '<label><input type="checkbox" id="tcmsBoth"> '+esc('P und C gemeinsam gegen K')+'</label></div>'+
   '<div class="tcs-filters"><select id="tcmsType" aria-label="'+esc('Art der Lesart')+'">'+option('',t('Alle Arten'))+types+'</select>'+
   '<select id="tcmsBook" aria-label="'+esc('Traktat')+'">'+option('',t('Ganze Mischna'))+titles+'</select>'+
   '<select id="tcmsSort" aria-label="'+esc('Sortierung')+'">'+option('place',t('Nach Stelle'))+option('type',t('Nach Art'))+'</select>'+
   '<button type="button" data-ms-reset>'+esc('Zurücksetzen')+'</button></div></div><div id="tcmsOut" aria-live="polite"></div>';
  function update(e){
   clearTimeout(timer);
   timer=setTimeout(()=>{
    shown=150;
    $('#textcritPanel').scrollTop=0;
    run();
   },e.target.id==='tcmsQ'?160:0);
  }
  box.addEventListener('input',update);
  box.addEventListener('change',e=>{if(e.target.id!=='tcmsQ')update(e);});
  box.addEventListener('click',e=>{
   if(e.target.closest('[data-ms-reset]')){
    for(const input of box.querySelectorAll('input,select')){
     if(input.type==='checkbox')input.checked=input.defaultChecked;else input.value=input.tagName==='SELECT'?input.options[0].value:'';
    }
    update(e);return;
   }
   if(e.target.closest('.tcs-more')){shown+=150;run();return;}
   const button=e.target.closest('[data-ms-hit]');
   if(!button)return;
   const hit=results[Number(button.dataset.msHit)];
   host.goVerse(hit.book,hit.ch,hit.v,hit);
  });
 }
 async function run(){
  if(box.hidden)return;
  const out=$('#tcmsOut');
  if(!loading)out.innerHTML='<p class="muted">'+esc('Lesarten werden geladen …')+'</p>';
  let all;
  try{all=await load();}catch{out.textContent=t('Lesarten konnten nicht geladen werden.');return;}
  if(box.hidden)return;
  const query=$('#tcmsQ').value;
  results=filter(all,{query,witnesses:[...box.querySelectorAll('[data-ms-w]:checked')].map(e=>e.dataset.msW),
   type:$('#tcmsType').value,book:$('#tcmsBook').value,sort:$('#tcmsSort').value,both:$('#tcmsBoth').checked},t);
  const count=new Set(results.map(r=>r.book+' '+r.ref)).size;
  const terms=new Set(fold(query).split(/\s+/).filter(Boolean));
  const mark=s=>s.split(/([\p{L}\p{N}\p{M}]+)/u).map(x=>terms.has(fold(x))?'<mark>'+raw(x)+'</mark>':raw(x)).join('');
  const he=s=>'<bdi lang="he" dir="rtl">'+mark(s)+'</bdi>';
  const row=(r,i)=>'<button type="button" class="tcs-hit" data-ms-hit="'+i+'" title="'+raw('K · '+r.anchor+' / '+r.w+' · '+(r.position==='—'?r.source:r.position))+'">'+
   '<span class="tcs-ref">'+raw(short(r.book)+' '+r.ref)+'</span> <span class="tc-witness-label">'+(r.w==='P'?'Parma':'Cambridge')+'</span> '+
   '<span class="tc-tov-tag">'+esc(r.type)+'</span> '+(r.both?'<span class="tcs-both">P+C</span> ':'')+
   '<span dir="ltr">'+he(r.base)+' K ] '+he(r.reading)+' '+r.w+'</span>'+
   '<span class="tcs-note" lang="de">'+mark(r.note)+'</span></button>';
  out.innerHTML='<p class="tcs-count muted">'+raw(I18N.t(results.length===1?'{} Lesart':'{} Lesarten',results.length.toLocaleString(I18N.loc)))+' · '+raw(I18N.t(count===1?'{} Abschnitt':'{} Abschnitte',count.toLocaleString(I18N.loc)))+' · '+esc('maschineller Vergleich')+'</p>'+
   results.slice(0,shown).map(row).join('')+(results.length>shown?'<button type="button" class="tcs-more">'+esc('Weitere anzeigen')+'</button>':'');
 }
 return {load,open(){mount();run();$('#tcmsQ').focus();}};
}
return {create,records,filter,categories};
})();
