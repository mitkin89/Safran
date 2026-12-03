// Overview for the Kaufmann corpus, shared by both entry points into the word card.
window.MishnahWordCard = (() => {
 'use strict';
 const orders=['Seraim','Moed','Naschim','Nesikin','Kodaschim','Toharot'];
 const editions=['Mischnajot','Goldschmidt'];
 const num=n=>n.toLocaleString(I18N.loc,{maximumFractionDigits:2});
 function translations(state,esc,t){
  const edition=state.edition||0;
  const versions=editions.map((name,i)=>{
   const groups=state.api.mishnahRenderings(state.hits,i);
   return {name,groups,total:groups.reduce((sum,[,hits])=>sum+hits.length,0)};
  });
  const pairs=state.api.mishnahRenderings(state.hits,'pair');
  versions.push({name:t('Ausgaben vergleichen'),groups:pairs,total:pairs.reduce((sum,[,hits])=>sum+hits.length,0)});
  const tabs=versions.map(({name,total},i)=>`<button type="button" class="wcTrSrc${i===edition?' on':''}" data-m-edition="${i}" aria-pressed="${i===edition}">${esc(name)} <small>${num(total)}</small></button>`).join('');
  const {groups,total}=versions[edition];
  const title=t('Wie wird das Wort übersetzt?');
  const percent=n=>num(100*n/total)+' %';
  const slices=groups.slice(0,7).map(([text,hits],i)=>({k:String(i),t:text,n:hits.length,c:i+1}));
  const rest=total-slices.reduce((sum,g)=>sum+g.n,0);
  if(rest)slices.push({k:'rest',t:t('Andere'),n:rest,c:0});
  const ring=window.WordCardChart.ring(slices,total,state.root||state.ctx.head,title,esc,num,percent);
  const rows=(state.allRenderings?groups:groups.slice(0,10)).map(([text,hits,variants=[]],i)=>{
   const open=state.rendering===text,n=hits.length;
   return `<button type="button" class="wcTrR can c${i<7?i+1:0}" data-m-rendering="${esc(text)}" aria-expanded="${open}"><span>${open?'▾':'›'}</span><i class="sw"></i><bdi class="f">${esc(text)}</bdi><span class="b"><i style="width:${100*n/groups[0][1].length}%"></i></span><small class="n">${num(n)}</small><small class="p">${percent(n)}</small></button>${open?(variants.length>1||variants[0]?.[0]!==text?`<p class="muted mhVariants">${esc(t('Genauer Wortlaut'))}: ${variants.map(([v,c])=>`<bdi>${esc(v)}</bdi> ${num(c)}`).join(' · ')}</p>`:'')+state.refs(hits):''}`;
  }).join('');
  const more=groups.length>10?`<button type="button" data-m-expand>${esc(state.allRenderings?t('Weniger anzeigen'):I18N.t('alle {} Wiedergaben zeigen',num(groups.length)))}</button>`:'';
  return `<section class="wcSec mhCardTranslations"><h4>${esc(title)}</h4><div class="wcTrTabs">${tabs}</div><p class="muted">${esc(I18N.t('{} von {} Belegen mit wortweise geprüfter Einzelzuordnung',num(total),num(state.hits.length)))}</p>${total?`<div class="wcTrBody"><div class="wcTrRingW">${ring}</div><div class="wcTrL">${rows}${more}</div></div>`:''}</section>`;
 }
 function overview(state,formsList,esc,t){
  const {api,hits,refs}=state,counts=new Map();
  for(const h of hits)counts.set(h.title,(counts.get(h.title)||0)+1);
  const books=Object.entries(api.mishnahBooks).sort((a,b)=>a[1].order[0]-b[1].order[0]||a[1].order[1]-b[1].order[1]);
  const bars=books.map(([title,{order,words}])=>{
   const name=title.replace(/^Mishnah /,''),count=counts.get(title)||0,rate=words?1000*count/words:0;
   return {key:'Mishnah|'+title,corpus:'Mishnah',group:t(orders[order[0]-1]),name,n:state.density?rate:count,label:name+' · '+num(count)+' '+t('Belege')+(state.density?' · '+num(rate)+' '+t('je 1000 Wörter'):'')};
  });
  const chart=window.WordCardChart.render(bars,esc,{},true);
  const forms=formsList.slice(0,12).map(([form,rows])=>`<button type="button" class="fmF" data-f="${esc(form)}"><span lang="he" dir="rtl">${esc(form)}</span><small>${num(api.count(rows))}×</small></button>`).join('');
  const book=state.book?bars.find(b=>b.key===state.book):null;
  return `<div class="wcAct"><button type="button" class="wcAll" data-m-tab="concordance">${esc(t(state.root?'Alle Stellen dieser Wurzel':'Alle Stellen dieses Wortes'))} <small>${num(hits.length)}</small></button><button type="button" data-m-copy>${esc(t('Als Text kopieren'))}</button></div>
   <section class="wcSec"><h4>${esc(t('Verteilung in der Mischna'))} <small>${esc(I18N.t('{} Belege in {} von {} Traktaten',num(hits.length),num(counts.size),num(books.length)))}</small><button type="button" class="wcLink" data-m-density aria-pressed="${!!state.density}">${esc(t(state.density?'Absolute Häufigkeit':'je 1000 Wörter'))}</button></h4>${chart}
   ${book?`<div class="wcRefBox"><strong>${esc(book.label)}</strong>${refs(hits.filter(h=>'Mishnah|'+h.title===book.key))}</div>`:''}</section>
   <section class="wcSec"><h4>${esc(t('Häufigste Formen'))} <button type="button" class="wcLink" data-m-tab="forms">${esc(I18N.t('alle {} Formen',num(formsList.length))+' →')}</button></h4>
   <div class="wcFiltForms">${forms}</div><div class="wcRefBox" data-filt-refs></div></section>${translations(state,esc,t)}`;
 }
 function copyText(state,t){
  const sections=[state.root||state.ctx.head,t('Verteilung in der Mischna')],books=new Map(),forms=new Map();
  for(const hit of state.hits){
   books.set(hit.title,(books.get(hit.title)||0)+1);
   const form=hit.targetForms[0];forms.set(form,(forms.get(form)||0)+1);
  }
  const lines=map=>[...map].map(([label,count])=>label+' · '+num(count)).join('\n');
  sections.push(lines(books),t('Häufigste Formen'),lines([...forms].sort((a,b)=>b[1]-a[1])));
  editions.forEach((name,i)=>sections.push(name,lines(state.api.mishnahRenderings(state.hits,i).map(([label,hits])=>[label,hits.length]))));
  return sections.join('\n');
 }
 return {overview,copyText};
})();
