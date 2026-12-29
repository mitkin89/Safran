// Overview for the Kaufmann corpus, shared by both entry points into the word card.
window.MishnahWordCard = (() => {
 'use strict';
 const orders=['Seraim','Moed','Naschim','Nesikin','Kodaschim','Toharot'];
 const editions=['Mischnajot','Goldschmidt'];
 const num=n=>n.toLocaleString(I18N.loc,{maximumFractionDigits:2});
 const belege=(n,t)=>num(n)+' '+t(n===1?'Beleg':'Belege');
 // Kontextzeile unter einem Beleg: Nachbarwörter der Handschrift, darunter ihre Wiedergaben je Ausgabe; das Wort hervorgehoben
 const ctxOn=()=>{try{return localStorage.getItem('wcTrCtx')!=='0';}catch{return true;}};
 function context(state,hit,sources,esc){
  return contextLines(sources.map(i=>state.api.mishnahContext?.(hit,i)).filter(Boolean),esc);
 }
 const contextLine=(xs,before,after,esc)=>(before?'… ':'')+xs.map(x=>x.on?`<mark>${esc(x.t)}</mark>`:esc(x.t)).join(' ').replace(/\s+([,.;:!?])/g,'$1')+(after?' …':'');
 const translationLine=(c,esc)=>c.de.length?`<span class="wcCxDe" lang="${c.lang||'de'}" dir="ltr">${contextLine(c.de,c.before,c.after,esc)}</span>`:'';
 function contextLines(parts,esc){
  if(!parts.length)return '';
  const line=(xs,before,after)=>contextLine(xs,before,after,esc);
  const he=parts[0].he.length?`<span class="wcCxHe" lang="he" dir="rtl">${line(parts[0].he,parts[0].before,parts[0].after)}</span>`:'';
  const de=parts.map(c=>translationLine(c,esc)).join('');
  return he||de?`<div class="wcCx">${he}${de}</div>`:'';
 }
 const contextToggle=(esc,t)=>`<div class="cxT"><button type="button" class="wcTrCtxT" aria-pressed="${ctxOn()}">${esc(t(ctxOn()?'Kontext ausblenden':'Kontext zeigen'))}</button></div>`;
 function occurrences(state,hits,sources,esc,t){
  let tractate='',html='';
  for(const [index,hit] of hits.slice(0,state.limit).entries()){
   if(hit.title!==tractate){
    tractate=hit.title;
    html+=`<div class="bk">${esc(tractate.replace(/^Mishnah /,''))}</div>`;
    if(sources.length===2)html+=`<div class="ln mhPair muted"><span></span><span></span><span>Mischnajot</span><span>Goldschmidt</span></div>`;
   }
   const ref=state.hitLink(hit,[hit.path[0]+1,hit.label].join(','));
   const sameSection=other=>other?.title===hit.title&&other.path[0]===hit.path[0]&&other.label===hit.label;
   const position=!ctxOn()&&(sameSection(hits[index-1])||sameSection(hits[index+1]))?` <small class="muted">${esc(I18N.t('{}. Wort im Abschnitt',num(hit.token+1)))}</small>`:'';
   const de=sources.map(i=>`<bdi class="de" lang="de">${esc(state.api.mishnahWording(hit,i))}</bdi>`).join('');
   html+=`<div class="ln${sources.length===2?' mhPair':''}" data-token="${hit.token}">${ref}<span><bdi class="he" lang="he">${esc(hit.targetForms[0])}</bdi>${position}</span>${de}${ctxOn()?context(state,hit,sources,esc):''}</div>`;
  }
  return `<div class="wcTrCx">${contextToggle(esc,t)}${html}${hits.length>state.limit?`<button type="button" data-more>${esc(t('Weitere Belege'))}</button>`:''}</div>`;
 }
 function reversePanel(state,esc,t){
  if(!state.reverse)return '';
  const {edition,label}=state.reverse,result=state.api.mishnahReverse(edition,label);
  const items=result.groups.slice(0,state.reverseLimit).map(({lemma,head,morph,positions})=>{
   const gloss=window.MishnahMeanings?.lookup({lemma:head,morph},I18N.lang)?.text||'';
   const open=state.reverseLemma===lemma;
   let detail='';
   if(open){
    const rows=state.api.filter(state.api.extra(head,false),'Mishnah',{lemma});
    const hits=state.api.unique(rows).filter(h=>positions.has(h.id)).sort(state.orderHits);
    detail=occurrences(state,hits,[edition],esc,t);
   }
   return `<div><button type="button" data-m-reverse-refs="${esc(lemma)}" aria-expanded="${open}">${open?'▾':'›'} <bdi lang="he">${esc(head)}</bdi> ${esc(gloss)} <small>${num(positions.size)}</small></button>
    <button class="wcLink" type="button" data-m-open-lemma="${esc(head)}" data-m-morph="${esc(morph)}" data-gloss="${esc(gloss)}">${esc(t('Wortkarte'))} →</button>${detail}</div>`;
  }).join('');
  return `<section class="mhReverse"><h4>${esc(t('Rückübersetzung'))} · ${esc(editions[edition])} · <bdi lang="de">${esc(label)}</bdi><button type="button" class="wcLink" data-m-reverse-close aria-label="${esc(t('Schließen'))}">×</button></h4>
   <p class="muted">${esc(I18N.t('{} Belege in der Mischna · {} mögliche Grundformen',num(result.total),num(result.groups.length)))}</p>${items}
   ${result.groups.length>state.reverseLimit?`<button type="button" data-m-reverse-more>${esc(t('Weitere Grundformen'))}</button>`:''}</section>`;
 }
 function translationGrammar(state,rows,esc,t){
  const filters=state.translationFilters||{},facets=state.api.facets(rows,state.scope,filters);
  const primary=facets.stem||facets.tense?['stem','tense']:['pos','number'];
  const keys=Object.keys(facets).filter(k=>k!=='lemma');
  const more=keys.some(k=>!primary.includes(k));
  return `<div class="wcTrF">${more?`<button type="button" class="wcTrMoreB" data-m-more-features aria-expanded="${!!state.moreTranslationFeatures}">${esc(t('Weitere Merkmale'))} ${state.moreTranslationFeatures?'▴':'▾'}</button>`:''}${keys.filter(k=>primary.includes(k)||state.moreTranslationFeatures||filters[k]).map(k=>
   `<div class="wcTrFR"><span class="muted">${esc(t(state.dimensions[k]))}</span>${facets[k].map(([v,n])=>
    `<button type="button" class="wcTrFV${filters[k]===v?' on':''}" data-m-feature="${k}" data-val="${esc(v)}" aria-pressed="${filters[k]===v}">${esc(state.featureLabel(k,v))} <small>${num(n)}</small></button>`).join('')}</div>`).join('')}</div>`;
 }
 function translations(state,esc,t){
  const edition=state.edition||0,sources=edition===2?[0,1]:[edition];
  const has=(h,i)=>!!h.renderings?.[i];
  const reviewed=state.selected.map(row=>({...row,hits:row.hits.filter(h=>sources.every(i=>has(h,i)))})).filter(row=>row.hits.length);
  const selected=new Set(state.api.unique(state.api.filter(reviewed,'Mishnah',state.translationFilters||{})).map(h=>h.id));
  const bundle=state.bundleRenderings!==false,groups=state.api.mishnahRenderings(state.hits.filter(h=>selected.has(h.id)),edition===2?'pair':edition,bundle);
  const counts=[0,1,2].map(i=>state.hits.filter(h=>i===2?has(h,0)&&has(h,1):has(h,i)).length);
  const tabs=[...editions,t('Ausgaben vergleichen')].map((name,i)=>{
   const portrait=i<2&&state.portraitOf?.(['Hoffmann','Goldschmidt'][i]);
   const pic=portrait?`<img class="wcTrPic" src="portraits/${encodeURIComponent(portrait.img)}" alt="">`:'';
   return `<button type="button" class="wcTrSrc${i===edition?' on':''}" data-m-edition="${i}" aria-pressed="${i===edition}">${pic}${esc(name)} <small>${num(counts[i])}</small></button>`;
  }).join('');
  const total=selected.size,title=t('Wie wird das Wort übersetzt?');
  const percent=n=>num(100*n/total)+' %';
  const slices=groups.slice(0,7).map(([text,hits],i)=>({k:String(i),t:text,n:hits.length,c:i+1}));
  const rest=total-slices.reduce((sum,g)=>sum+g.n,0);
  if(rest)slices.push({k:'rest',t:t('Andere'),n:rest,c:0});
  const ring=window.WordCardChart.ring(slices,total,state.root||state.ctx.head,title,esc,num,percent);
  const rows=(state.allRenderings?groups:groups.slice(0,10)).map(([text,hits,variants],i)=>{
   const open=state.rendering===text,n=hits.length;
   const labels=edition===2?text.split(' ⇄ '):[text];
   const reverse=labels.map((v,j)=>`<button type="button" class="wcSamePick" data-m-reverse="${esc(v)}" data-source="${sources[j]}" aria-pressed="${state.reverse?.label===v&&state.reverse?.edition===sources[j]}" title="${esc(t('Rückübersetzung')+' · '+editions[sources[j]])}">${esc(v)}</button>`).join(' ⇄ ');
   const variantsLine=open&&(variants.length>1||variants[0]?.[0]!==text)?`<p class="muted mhVariants">${esc(t('Genauer Wortlaut'))}: ${variants.map(([v,c])=>`<bdi>${esc(v)}</bdi> ${num(c)}`).join(' · ')}</p>`:'';
   return `<div class="wcTrR can c${i<7?i+1:0}${open?' open':''}"><button type="button" class="mhChevron" data-m-rendering="${esc(text)}" aria-label="${esc(t('Belege')+' · '+text)}" aria-expanded="${open}">${open?'▾':'›'}</button><i class="sw"></i><span class="f">${reverse}</span><span class="b"><i style="width:${100*n/groups[0][1].length}%"></i></span><small class="n">${num(n)}</small><small class="p">${percent(n)}</small></div>${open?`<div class="wcTrX">${variantsLine}${occurrences(state,hits,sources,esc,t)}</div>`:''}`;
  }).join('');
  const more=groups.length>10?`<button type="button" data-m-expand>${esc(state.allRenderings?t('Weniger anzeigen'):I18N.t('alle {} Wiedergaben zeigen',num(groups.length)))}</button>`:'';
  return `<section class="wcSec mhCardTranslations"><h4>${esc(title)}</h4><div class="wcTrTabs">${tabs}</div><p class="muted">${esc(I18N.t('{} von {} Belegen mit wortweise geprüfter Einzelzuordnung',num(counts[edition]),num(state.hits.length)))}</p>
   <strong>${esc(total===1?belege(1,t):I18N.t('{} Belege · {} Wiedergaben',num(total),num(groups.length)))}</strong> <button type="button" class="wcSamePick mhBundle" data-m-bundle aria-pressed="${bundle}" title="${esc(t('Formen eines deutschen Worts zusammenfassen (heiratet, geheiratet hat, darf … heiraten → heiraten); ausgeschaltet zählt jeder Wortlaut einzeln'))}">${esc(t(bundle?'nach Grundwort gebündelt':'jeder Wortlaut einzeln'))}</button>${translationGrammar(state,reviewed,esc,t)}
   ${total?`<div class="wcTrBody"><div class="wcTrRingW">${ring}</div><div class="wcTrL">${rows}${more}</div></div>`:''}${reversePanel(state,esc,t)}</section>`;
 }
 // Talmud: Goldschmidt (Bavli) und Guggenheimer (Jeruschalmi, Seder Seraim), nach der Wort-für-Wort-Zuordnung (talmud-wiedergaben/)
 function talmudTranslations(state,esc,t){
  const bavli=state.scope==='bavli',edition=bavli?'Goldschmidt':'Guggenheimer',title=t('Wie wird das Wort übersetzt?'),head=`<h4>${esc(title)} <small>${esc(edition)}</small></h4>`;
  const wrap=html=>`<section class="wcSec mhCardTranslations">${head}${html}</section>`;
  if(state.wording!=='da')return wrap(`<p class="muted">${esc(t(state.wording==='fehler'?'Die Wiedergaben konnten nicht geladen werden.':'Lädt …'))}</p>`);
  const reviewed=state.selected.map(row=>({...row,hits:row.hits.filter(h=>h.tr)})).filter(row=>row.hits.length),known=state.hits.filter(h=>h.tr).length;
  const seraim=bavli?'':' '+t('Guggenheimers Übersetzung ist bisher für den Seder Seraim zugeordnet.');
  if(!known)return state.hits.length?wrap(`<p class="muted">${esc(t('Für diese Belege gibt es keine Einzelzuordnung.')+seraim)}</p>`):'';
  const selected=new Set(state.api.unique(state.api.filter(reviewed,state.scope,state.translationFilters||{})).map(h=>h.id)),bundle=state.bundleRenderings!==false;
  const groups=state.api.mishnahRenderings(state.hits.filter(h=>selected.has(h.id)),bavli?1:0,bundle,{text:h=>h.tr,english:!bavli,join:true}),total=selected.size,percent=n=>num(100*n/total)+' %';
  const slices=groups.slice(0,7).map(([text,hits],i)=>({k:String(i),t:text,n:hits.length,c:i+1})),rest=total-slices.reduce((sum,g)=>sum+g.n,0);
  if(rest)slices.push({k:'rest',t:t('Andere'),n:rest,c:0});
  const lang=bavli?'de':'en';
  const rows=(state.allRenderings?groups:groups.slice(0,10)).map(([text,hits,variants],i)=>{
   const open=state.rendering===text,n=hits.length;
   const more=variants.length>12?' · …':'';
   const detail=open?`<div class="wcTrX">${variants.length>1||variants[0]?.[0]!==text?`<p class="muted mhVariants">${esc(t('Genauer Wortlaut'))}: ${variants.slice(0,12).map(([v,c])=>`<bdi lang="${lang}">${esc(v)}</bdi> ${num(c)}`).join(' · ')}${more}</p>`:''}${state.refs(hits)}${hits.length>state.limit?`<button type="button" data-more>${esc(t('Weitere Belege'))}</button>`:''}</div>`:'';
   return `<div class="wcTrR can c${i<7?i+1:0}${open?' open':''}"><button type="button" class="mhChevron" data-m-rendering="${esc(text)}" aria-label="${esc(t('Belege')+' · '+text)}" aria-expanded="${open}">${open?'▾':'›'}</button><i class="sw"></i><span class="f" lang="${lang}">${esc(text)}</span><span class="b"><i style="width:${100*n/groups[0][1].length}%"></i></span><small class="n">${num(n)}</small><small class="p">${percent(n)}</small></div>${detail}`;
  }).join('');
  const all=groups.length>10?`<button type="button" data-m-expand>${esc(state.allRenderings?t('Weniger anzeigen'):I18N.t('alle {} Wiedergaben zeigen',num(groups.length)))}</button>`:'';
  return wrap(`<p class="muted">${esc(I18N.t('{} von {} Belegen mit eindeutiger Einzelzuordnung.',num(known),num(state.hits.length))+seraim)}</p>
   <strong>${esc(total===1?belege(1,t):I18N.t('{} Belege · {} Wiedergaben',num(total),num(groups.length)))}</strong> <button type="button" class="wcSamePick mhBundle" data-m-bundle aria-pressed="${bundle}">${esc(t(bundle?'nach Grundwort gebündelt':'jeder Wortlaut einzeln'))}</button>${translationGrammar(state,reviewed,esc,t)}
   ${total?`<div class="wcTrBody"><div class="wcTrRingW">${window.WordCardChart.ring(slices,total,state.root||state.ctx.head,title,esc,num,percent)}</div><div class="wcTrL">${rows}${all}</div></div>`:''}`);
 }
 // Hinweis im Mischna-Überblick: dasselbe Wort in der Tosefta, mit Sprung zum Vergleich
 function tosHint(state,esc,t){
  const rows=state.api.filter(state.rows||[],'Tosefta',{}),hs=state.api.unique(rows);if(!hs.length)return '';
  const n=hs.reduce((a,h)=>a+h.n,0),books=new Set(hs.map(h=>h.title)).size;
  return `<p class="wcTosHint">${esc(I18N.t('In der Tosefta: {} Belege in {} Traktaten',num(n),num(books)))} · <button type="button" class="wcLink" data-goto-scope="Tosefta">${esc(t('Zur Tosefta'))}</button></p>`;
 }
 function overview(state,formsList,esc,t){
  const {api,hits,refs}=state,counts=new Map();
  for(const h of hits)counts.set(h.title,(counts.get(h.title)||0)+1);
  const plain=x=>x.replace(/^Mishnah |['’]/g,''),seder=state.scope==='yerushalmi'?new Map(Object.entries(api.mishnahBooks||{}).map(([k,b])=>[plain(k),b.order[0]])):null; // Jeruschalmi: Ordnungen wie in der Mischna
  const sederOf=name=>seder?.has(plain(name||''))?t(orders[seder.get(plain(name))-1]):'';
  const talmud=state.scope==='bavli'||state.scope==='yerushalmi';
  const academy=state.academy,tos=!academy&&state.scope==='Tosefta'&&!!api.toseftaBooks; // Tosefta: eigene Traktate und Überschrift
  const books=academy?academy.books.map(b=>[b.title,b]):Object.entries(tos?api.toseftaBooks:api.mishnahBooks).sort((a,b)=>a[1].order[0]-b[1].order[0]||a[1].order[1]-b[1].order[1]);
  const bars=books.map(([title,{order,words,group,name:short}])=>{
   const name=short||title.replace(/^(Mishnah|Tosefta) | \(Lieberman\)$/g,''),count=counts.get(title)||0,rate=words?1000*count/words:0;
   return {key:state.scope+'|'+title,corpus:state.scope,group:sederOf(short)||group||t(orders[order[0]-1]),name,n:state.density?rate:count,label:name+' · '+belege(count,t)+(state.density?' · '+num(rate)+' '+t('je 1000 Wörter'):'')};
  });
  const chart=window.WordCardChart.render(bars,esc,{},true);
  const forms=formsList.slice(0,12).map(([form,rows])=>`<button type="button" class="fmF" data-f="${esc(form)}"><span lang="he" dir="rtl">${esc(form)}</span><small>${num(api.count(rows))}×</small></button>`).join('');
  const book=state.book?bars.find(b=>b.key===state.book):null;
  return `<div class="wcAct"><button type="button" class="wcAll" data-m-tab="concordance">${esc(t(state.root?'Alle Stellen dieser Wurzel':'Alle Stellen dieses Wortes'))} <small>${num(hits.length)}</small></button><button type="button" data-m-copy>${esc(t('Als Text kopieren'))}</button></div>
   ${academy||tos?'':tosHint(state,esc,t)}<section class="wcSec"><h4>${esc(academy?t('Verteilung')+' · '+academy.name:t(tos?'Verteilung in der Tosefta':'Verteilung in der Mischna'))} <small>${esc(hits.length===1?belege(1,t):I18N.t(academy&&!talmud?'{} Belege in {} von {} Werken':'{} Belege in {} von {} Traktaten',num(hits.length),num(counts.size),num(books.length)))}</small><button type="button" class="wcLink" data-m-density aria-pressed="${!!state.density}">${esc(t(state.density?'Absolute Häufigkeit':'je 1000 Wörter'))}</button></h4>${chart}
   ${book?`<div class="wcRefBox"><strong>${esc(book.label)}</strong>${refs(hits.filter(h=>state.scope+'|'+h.title===book.key))}</div>`:''}</section>
   <section class="wcSec"><h4>${esc(t('Häufigste Formen'))} ${formsList.length>1?`<button type="button" class="wcLink" data-m-tab="forms">${esc(I18N.t('alle {} Formen',num(formsList.length))+' →')}</button>`:''}</h4>
   <div class="wcFiltForms">${forms}</div><div class="wcRefBox" data-filt-refs></div></section>${academy?(state.wording?talmudTranslations(state,esc,t):''):tos?'':translations(state,esc,t)}`;
 }
 // Mischna und Tosefta nebeneinander: je Traktat ein Balken für die Mischna und dahinter einer für die Tosefta
 function compare(state,esc,t){
  const {api,hits,refs}=state,counts=new Map(),M=api.mishnahBooks,T=api.toseftaBooks;
  for(const h of hits){const k=h.corpus+'|'+h.title;counts.set(k,(counts.get(k)||0)+h.n);}
  const tosOf=new Map();for(const [title,b] of Object.entries(T))if(b.mishnah){if(!tosOf.has(b.mishnah))tosOf.set(b.mishnah,[]);tosOf.get(b.mishnah).push(title);}
  const bar=(corpus,title,order,words)=>{const name=title.replace(/^(Mishnah|Tosefta) | \(Lieberman\)$/g,''),count=counts.get(corpus+'|'+title)||0,rate=words?1000*count/words:0;
   return {key:corpus+'|'+title,corpus,group:t(orders[order[0]-1]),name,n:state.density?rate:count,label:name+' · '+t(corpus==='Tosefta'?'Tosefta':'Mischna')+' · '+belege(count,t)+(state.density?' · '+num(rate)+' '+t('je 1000 Wörter'):'')};};
  const bars=[];for(const [title,b] of Object.entries(M).sort((a,c)=>a[1].order[0]-c[1].order[0]||a[1].order[1]-c[1].order[1])){bars.push(bar('Mishnah',title,b.order,b.words));for(const tt of (tosOf.get(title)||[]).sort((a,c)=>T[a].order[1]-T[c].order[1]))bars.push(bar('Tosefta',tt,b.order,T[tt].words));}
  const sum=c=>{const xs=hits.filter(h=>h.corpus===c);return [xs.reduce((n,h)=>n+h.n,0),new Set(xs.map(h=>h.title)).size];},[mn,mb]=sum('Mishnah'),[tn,tb]=sum('Tosefta');
  const book=state.book?bars.find(b=>b.key===state.book):null;
  const forms=c=>{const m=new Map();for(const r of state.selected)if(r.corpus===c)m.set(r.form,(m.get(r.form)||0)+api.count([r]));return [...m].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([f,n])=>`<button type="button" class="fmF" data-f="${esc(f)}"><span lang="he" dir="rtl">${esc(f)}</span><small>${num(n)}×</small></button>`).join('');};
  return `<section class="wcSec"><h4>${esc(t('Mischna und Tosefta'))} <small>${esc(I18N.t('Mischna: {} Belege in {} Traktaten · Tosefta: {} Belege in {} Traktaten',num(mn),num(mb),num(tn),num(tb)))}</small><button type="button" class="wcLink" data-m-density aria-pressed="${!!state.density}">${esc(t(state.density?'Absolute Häufigkeit':'je 1000 Wörter'))}</button></h4>
   <div class="wcCorpusLegend"><span data-corpus="Mishnah"><i></i>${esc(t('Mischna'))} · Kaufmann A50</span><span data-corpus="Tosefta"><i></i>${esc(t('Tosefta'))} · ${esc(t('Wiener Handschrift'))}</span></div>
   ${window.WordCardChart.render(bars,esc,{},true)}
   ${book?`<div class="wcRefBox"><strong>${esc(book.label)}</strong>${refs(hits.filter(h=>h.corpus+'|'+h.title===book.key))}</div>`:`<p class="muted">${esc(t('Klick auf einen Balken zeigt die Stellen des Traktats.'))}</p>`}</section>
   <section class="wcSec"><h4>${esc(t('Häufigste Formen'))}</h4><p class="muted">${esc(t('Mischna'))}</p><div class="wcFiltForms">${forms('Mishnah')}</div><p class="muted">${esc(t('Tosefta'))}</p><div class="wcFiltForms">${forms('Tosefta')}</div><div class="wcRefBox" data-filt-refs></div></section>
   <p class="muted">${esc(t('Die Belege beruhen auf verschiedenen Grundlagen: Mischna nach Safrans Bestimmungen der Kaufmann-Handschrift, Tosefta nach Maʾagarim (Wiener Handschrift).'))}</p>`;
 }
 function copyText(state,t){
  const sections=[state.root||state.ctx.head,state.academy?.name||t('Verteilung in der Mischna')],books=new Map(),forms=new Map();
  for(const hit of state.hits){
   books.set(hit.title,(books.get(hit.title)||0)+1);
   const form=hit.targetForms[0];forms.set(form,(forms.get(form)||0)+1);
  }
  const lines=map=>[...map].map(([label,count])=>label+' · '+num(count)).join('\n');
  sections.push(lines(books),t('Häufigste Formen'),lines([...forms].sort((a,b)=>b[1]-a[1])));
  if(!state.academy)editions.forEach((name,i)=>sections.push(name,lines(state.api.mishnahRenderings(state.hits,i).map(([label,hits])=>[label,hits.length]))));
  return sections.join('\n');
 }
 // Kontext unter einem Beleg der Stellenlisten (Mischna mit beiden Ausgaben, Tosefta nur hebräisch)
 function refContext(state,hit,esc){return hit?.token!=null&&ctxOn()?context(state,hit,hit.corpus==='Mishnah'?[0,1]:[0],esc):'';}
 return {overview,copyText,refContext,compare,contextLines,translationLine,contextToggle,ctxOn};
})();
