window.LibraryWordCardCorpora={create({$,esc,load,gm,forms,morph,jump,trLines,trValue,trPct,portraitOf,openMishnah,changed,readAcademySource,academyVersion}){
 let pending,state=null;
 const panel=document.createElement('div');panel.id='fmCorpusControls';panel.hidden=true;$('#fmTabs').before(panel);
 const body=document.createElement('div');body.id='fmCorpusBody';body.hidden=true;$('#fmTabs').after(body);
 const t=s=>I18N.t(s),names={all:'Alle',Tanach:'Tanach',Mishnah:'Mischna',Tosefta:'Tosefta',MT:'Mischna + Tosefta',LXX:'Septuaginta',Josephus:'Josephus',Philo:'Philo',Samaritan:'Samaritanus',Aquila:'Aquila',Symmachus:'Symmachus',Theodotion:'Theodotion'};
 const dimensions={source:'Herkunft',lemma:'Lemma',pos:'Wortart',stem:'Binyan',tense:'Form',mood:'Modus',voice:'Genus verbi',person:'Person',gender:'Genus',number:'Numerus',case:'Kasus',state:'Status',degree:'Steigerung'};
 const labels={pres:'Präsens',imperf:'Imperfekt',fut:'Futur',aor:'Aorist',perf:'Perfekt',plup:'Plusquamperfekt',futperf:'Futur II',ind:'Indikativ',subj:'Konjunktiv',opt:'Optativ',imperat:'Imperativ',inf:'Infinitiv',ptc:'Partizip',act:'Aktiv',mid:'Medium',pass:'Passiv','mid/pass':'Medium/Passiv',sg:'Sg.',pl:'Pl.',dual:'Du.',masc:'m.',fem:'f.',neut:'n.',nom:'Nominativ',gen:'Genitiv',dat:'Dativ',acc:'Akkusativ',voc:'Vokativ'};
 const label=(k,v)=>k==='lemma'?String(v).replace(/\|[A-Z]?$/,''):t(k==='pos'?(gm().POS[v]||v):(labels[v]||v));
 function model(){return pending||(pending=Promise.all([load('word-card-corpora.js',()=>window.WordCardCorpora),load('word-card-corpora-data.js',()=>window.WORD_CARD_CORPORA)]).then(([api,D])=>api.create(D,{GM:gm(),Forms:forms(),Morph:morph()})).catch(e=>{pending=null;throw e;}));}
 // Umschalter Tanach/Mischna/Talmud: in der Tanach-Karte bei „Vorkommen“, sonst (andere Textsammlung, Formen, Konkordanz) unter den Reitern
 function platz(){const h=$('#wcDist h4'),card=$('#fmTabs [aria-selected=true]')?.dataset.t==='card';
  if(h&&card&&!enabled()){if(h.nextElementSibling!==panel)h.after(panel);}else if($('#fmTabs').nextElementSibling!==panel)$('#fmTabs').after(panel);}
 function reset(){if(!panel.isConnected||panel.closest('#wcBody'))$('#fmTabs').after(panel);state=null;panel.hidden=true;body.hidden=true;$('#formsPanel').classList.remove('corpus-filtered');}
 async function attach(ctx,current){reset();const marker=state={ctx,loading:true};try{const api=await model();if(state!==marker||!current())return;
  const MR=window.MidrashRabbah,talHeads=ctx.greek?[]:[...(ctx.heads||[ctx.head]),ctx.jerusalem?.lemma].filter(Boolean);
  // Bavli und Jeruschalmi aus dem Talmud-Index (alle bestimmten Wortstellen), übrige rabbinische Werke aus Maʾagarim
  const [tanach,index0,tal]=await Promise.all([ctx.loadTanach?.().catch(()=>null),ctx.academy?MR.concordance(ctx.academy,load,readAcademySource):null,talHeads.length&&MR?.talmudConcordance?MR.talmudConcordance(talHeads,load,readAcademySource).catch(()=>null):null]);
  // Angezeigt werden nur Korpora mit eigener Wortbestimmung: Tanach, Mischna, Tosefta, Bavli, Jeruschalmi
  // (Midraschim, Mischne Tora usw. aus Maʾagarim und der Samaritanus bleiben vorerst ausgeblendet)
  const SHOW=new Set(['bavli','yerushalmi','Tosefta']),pick=o=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>SHOW.has(k)));
  const merged=MR?.mergeTalmud?MR.mergeTalmud(index0,tal):index0;
  // Tanach-Karte: Talmud nur hebräisch und mit derselben Wortart – sonst fände die gleiche Schreibung andere Wörter (חָרַךְ „versengen“ ≠ aram. חרך „rösten“)
  const tanPos=ctx.D?new Set(api.base(tanach||ctx).flatMap(r=>r.features?.pos||[])):null;
  const talOk=r=>!tanPos||!['bavli','yerushalmi'].includes(r.corpus)||!/\(aram\.\)$/.test(r.features?.lemma?.[0]||'')&&(r.features?.pos||[]).some(p=>tanPos.has(p));
  const rows0=merged?merged.rows.filter(r=>SHOW.has(r.corpus)&&talOk(r)):[],has=new Set(rows0.map(r=>r.corpus)),pick2=o=>Object.fromEntries(Object.entries(pick(o)).filter(([k])=>has.has(k)));
  const index=merged&&{...merged,rows:rows0,rootRows:(merged.rootRows||[]).filter(r=>SHOW.has(r.corpus)&&talOk(r)),books:pick2(merged.books),names:pick2(merged.names)};
  if(state!==marker||!current())return;
  const base=ctx.rows||api.base(tanach||ctx),extra=ctx.rows?[]:[...new Set((ctx.heads||[ctx.head]).map(h=>ctx.greek?h:window.WordCardCorpora.fold(h)))].flatMap(h=>api.extra(h,ctx.greek));Object.assign(marker,{api,lemmaPreset:ctx.restore?.filters?.lemma?undefined:{head:ctx.head,cls:api.wordClass?.(ctx.mishnahMorph)||''},openTanach:tanach?.open,index,rows:[...base,...extra,...(index?.rows||[])].filter(r=>ctx.greek||ctx.aramaic||r.corpus!=='Samaritan').filter(r=>!(r.corpus==='Tosefta'&&!String(r.hits?.[0]?.id||'').startsWith('tal-')&&index?.rows?.some(x=>x.corpus==='Tosefta'))) /* Tosefta aus Safrans eigener Bestimmung statt Maʾagarim, sobald der Index sie liefert */,scope:ctx.only||ctx.greek?'all':'Tanach',filters:{...(ctx.restore?.filters||{})},limit:100,more:false,loading:false,root:ctx.restore?.root,edition:ctx.restore?.edition,reverse:ctx.restore?.reverse,translationFilters:{...ctx.restore?.translationFilters},reverseLemma:ctx.restore?.reverseLemma,reverseLimit:ctx.restore?.reverseLimit||30,density:ctx.restore?.density,rootCache:new Map()});if(ctx.restore?.scope&&(ctx.greek||ctx.aramaic||['all','Tanach','Mishnah','Tosefta','bavli','yerushalmi'].includes(ctx.restore.scope)))marker.scope=ctx.restore.scope;else if(ctx.restore?.scope)marker.scope='all';panel.hidden=false;render();
 }catch{if(state===marker){panel.hidden=false;panel.textContent=t('Korpusdaten konnten nicht geladen werden.');}}}
 const enabled=()=>state&&!state.loading&&(state.ctx.only||state.scope!==(state.ctx.greek?'LXX':'Tanach')||Object.keys(state.filters).length);

 // Semitische Formen nach Lemma, Wortart und grammatischer Bestimmung.
 function semiticModel(rows,api){
  const v=(r,k)=>{const x=(r.features[k]||[])[0];return x?(k==='lemma'?x:label(k,x)):'';},items=rows.map((r,i)=>({i,f:r.form,n:api.count([r]),r}));
  const sum=a=>api.count(a.map(x=>x.r)),group=(a,fn)=>{const m=new Map();for(const x of a){const k=fn(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x);}return m;};
  const byN=a=>{const m=new Map();for(const x of a){const y=m.get(x.f);if(y){y.rows.push(x.r);y.i+=','+x.i;}else m.set(x.f,{f:x.f,rows:[x.r],i:String(x.i),keys:[]});}return [...m.values()].map(x=>({...x,n:api.count(x.rows)})).sort((x,y)=>y.n-x.n||(x.f<y.f?-1:1));};
  const RANK=['1','2','3','m.','f.','c.','Sg.','Singular','Du.','Dual','Pl.','Plural'],rk=s=>{const i=RANK.findIndex(w=>s.includes(w));return i<0?99:i;};
  const pgnKey=k=>k.split(' ').map(rk).reduce((a,b)=>a*100+b,0);
  const rowsTable=(a,key,cols)=>{const g=group(a,key),ks=[...g.keys()].sort((x,y)=>pgnKey(x)-pgnKey(y)||(x<y?-1:1));
   if(!cols)return {n:sum(a),cols:null,rows:ks.map(k=>({label:k||'–',cells:[byN(g.get(k))]}))};
   const cs=[...new Set(a.map(cols))].sort();return {n:sum(a),cols:cs.map(c=>c||'–'),rows:ks.map(k=>({label:k||'–',cells:cs.map(c=>byN(g.get(k).filter(x=>cols(x)===c)))}))};};
  const sections=[];
  for(const [lem,la] of [...group(items,x=>v(x.r,'lemma'))].sort((a,b)=>sum(b[1])-sum(a[1]))){
   for(const [pos,pa] of [...group(la,x=>v(x.r,'pos'))].sort((a,b)=>sum(b[1])-sum(a[1]))){
    const verb=/verb/i.test(pos);
    if(verb){
     for(const [stem,sa] of [...group(pa,x=>v(x.r,'stem'))].sort((a,b)=>sum(b[1])-sum(a[1]))){
      const blocks=[...group(sa,x=>v(x.r,'tense'))].sort((a,b)=>sum(b[1])-sum(a[1])).map(([tense,ta])=>({title:tense,n:sum(ta),tables:[rowsTable(ta,x=>[v(x.r,'person'),v(x.r,'gender'),v(x.r,'number')].filter(Boolean).join(' '),ta.some(x=>v(x.r,'state'))?(x=>v(x.r,'state')):null)]}));
      sections.push({lemma:lem,title:[pos,stem].filter(Boolean).join(' · '),kind:'verb',n:sum(sa),blocks});
     }
    }else sections.push({lemma:lem,title:pos||'–',kind:'nom',n:sum(pa),blocks:[{title:'',n:sum(pa),tables:[rowsTable(pa,x=>[v(x.r,'gender'),v(x.r,'number')].filter(Boolean).join(' '),pa.some(x=>v(x.r,'state'))?(x=>v(x.r,'state')):null)]}]});
   }
  }
  return {forms:rows,sections,total:sum(items)};
 }
 // Übersetzungen (je Traktat eine Datei) erst laden, wenn die Stelle ins Bild kommt
 const waiting=new WeakMap(),seen=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){seen.unobserve(e.target);waiting.get(e.target)?.();waiting.delete(e.target);}},{rootMargin:'300px'}):null;
 function whenSeen(el,fn){if(!seen){fn();return;}waiting.set(el,fn);seen.observe(el);}
 // Fill only the references actually shown, including mixed lists and form drill-downs.
 function showContexts(box){
  const S=state,card=window.MishnahWordCard;
  if(!S?.index?.context||!card.ctxOn())return;
  for(const link of box.querySelectorAll('.wcCorpusRef > a[data-hit]')){
   const hit=S.linkedHits[link.dataset.hit];
   if(!S.index.books[hit.corpus])continue;
   S.index.context(hit).then(part=>{
    if(!part||state!==S||!body.contains(link))return;
    const ref=link.parentElement;ref.insertAdjacentHTML('beforeend',card.contextLines([part],esc));
    if((hit.corpus==='bavli'||hit.corpus==='yerushalmi')&&part.at&&window.BavliInterlinear?.excerpt)whenSeen(ref,async()=>{
     const tr=await window.BavliInterlinear.excerpt(load,hit.title,part.at).catch(()=>null);
     if(tr&&state===S&&ref.isConnected)ref.querySelector('.wcCx')?.insertAdjacentHTML('beforeend',card.translationLine(tr,esc));
    });
   });
  }
 }
 function render(){
  renderBody();
  if(!body.hidden)showContexts(body);
 }
 function renderBody(){const S=state;if(!S||S.loading)return;const {api,rows,scope,filters}=S,scopes=S.ctx.aramaic?['all',...new Set(rows.map(r=>r.corpus))]:S.ctx.greek?['all','LXX','Josephus','Philo','Aquila','Symmachus','Theodotion']:['all','Tanach','Mishnah','Tosefta'];
  const index=S.index;
  if(index){Object.assign(names,index.names);scopes.push(...Object.keys(index.names));}
  const academy=index?.books[scope];
  S.academy=academy?{books:academy,name:names[scope]}:null;
  const coverageNote=academy&&index.talmud&&(scope==='bavli'||scope==='yerushalmi')?'<p class="muted">'+esc(t('Safrans Wortbestimmung des Talmud: Grundform, Grammatik und Bedeutung sind Vorschläge (KI und maschineller Vergleich). „Herkunft“ zeigt, worauf eine Bestimmung beruht; „Maʾagarim bestätigt“ heißt, dass Maʾagarim an derselben Stelle dieselbe Grundform hat.'))+'</p>':academy?'<p class="muted">'+esc(t('Maʾagarim · Maschinell zugeordnete Belege. Zitate ohne Grundform und offene Stellen sind ausgenommen.'))+'</p>':!S.ctx.greek&&!S.ctx.aramaic&&scope==='Mishnah'?'<p class="muted">'+esc(I18N.t('Kaufmann A50 · {} Traktate. Die Belege beruhen auf möglichen Grundformen. Die gleiche Schreibung kann im Tanach eine andere Bedeutung haben.',api.coverage.mishnah.length))+'</p>':!S.ctx.greek&&scope==='Tosefta'?'<p class="muted">'+esc(rows.some(r=>r.corpus==='Tosefta'&&r.morph)?I18N.t('Wiener Handschrift · Safrans Wortbestimmung: Grundform und Grammatik sind Vorschläge (Regel, Kontext, Übertragung). „Herkunft“ zeigt, worauf eine Bestimmung beruht.'):I18N.t('Wiener Handschrift · {} Traktate. Grundformen nach Maʾagarim an der Stelle; Wörter ohne Zuordnung fehlen.',api.coverage.tosefta?.books||0))+'</p>':'';
  const mishnah=scope==='Mishnah'&&!!api.mishnahBooks;
  const roots=mishnah?[...new Set(rows.filter(r=>r.corpus==='Mishnah'&&r.root).map(r=>r.root))]:[];
  if(mishnah&&S.root&&!roots.includes(S.root))S.root=null;
  const rootRows=root=>{if(!S.rootCache.has(root))S.rootCache.set(root,api.mishnahRootRows(root));return S.rootCache.get(root);};
  if(academy&&S.root!==index.root)S.root=null;
  const pool=academy&&S.root?index.rootRows:mishnah&&S.root?rootRows(S.root):rows;
  // Mischna: gleich geschriebene Grundformen (z. B. שמע „Schema“ und שָׁמַע „hören“) getrennt wählbar; die angeklickte ist vorgewählt.
  const lemmaList=[];
  if(mishnah){
   const {lemma:chosen,...others}=filters,counts=new Map();
   for(const r of api.filter(pool,scope,others)){const l=r.features.lemma?.[0];if(!l)continue;const e=counts.get(l)||{rows:[],morph:r.morph};e.rows.push(r);counts.set(l,e);}
   for(const [l,e] of counts){const cls=l.split('|')[1],spell=new Map();for(const r of e.rows)spell.set(r.head,(spell.get(r.head)||0)+api.count([r]));const head=[...spell].sort((a,b)=>/[\u05b0-\u05bc]/.test(b[0])-/[\u05b0-\u05bc]/.test(a[0])||b[1]-a[1])[0]?.[0]||l.split('|')[0];lemmaList.push({l,head,cls,n:api.count(e.rows),gloss:window.MishnahMeanings?.lookup({lemma:head,morph:e.morph},I18N.lang||'de')?.text||'',pos:e.rows[0].features.pos?.[0]||''});}
   lemmaList.sort((a,b)=>b.n-a.n);
   if(S.lemmaPreset){const p=S.lemmaPreset,same=lemmaList.filter(x=>x.l.split('|')[0]===window.WordCardCorpora.fold(p.head)),hit=same.find(x=>x.cls===p.cls)||same[0];if(lemmaList.length>1&&hit&&!chosen)filters.lemma=hit.l;S.lemmaPreset=undefined;}
   if(filters.lemma&&!counts.has(filters.lemma))delete filters.lemma;
  }
  const facets=api.facets(pool,scope,filters),selected=api.filter(pool,scope,filters),n=api.count(selected);
  const lemmaControl=lemmaList.length>1?`<div class="wcCorpusScopes wcLemmaScopes" role="group" aria-label="${esc(t('Grundform'))}"><button type="button" ${filters.lemma?`data-dim="lemma" data-val="${esc(filters.lemma)}"`:''} aria-pressed="${!filters.lemma}">${esc(t('Alle Grundformen'))}</button>${lemmaList.map(x=>`<button type="button" data-dim="lemma" data-val="${esc(x.l)}" aria-pressed="${filters.lemma===x.l}"><bdi lang="he">${esc(x.head)}</bdi>${x.gloss||x.pos?` <span class="muted">${esc(x.gloss||label('pos',x.pos))}</span>`:''} <small>${x.n.toLocaleString(I18N.loc)}</small></button>`).join('')}</div>`:'';
  const rootControl=academy&&index.root?`<div class="wcCorpusScopes"><button type="button" data-m-root="" aria-pressed="${!S.root}">${esc(t('Dieses Wort'))}</button><button type="button" data-m-root="${esc(index.root)}" aria-pressed="${!!S.root}">${esc(t('Wurzel'))} <bdi dir="rtl">${esc(index.root.split(' - ')[0])}</bdi> <small>${api.count(api.filter(index.rootRows,scope,{})).toLocaleString(I18N.loc)}</small></button></div>`:roots.length?`<div class="wcCorpusScopes"><button type="button" data-m-root="" aria-pressed="${!S.root}">${esc(t('Dieses Wort'))}</button>${roots.map(root=>`<button type="button" data-m-root="${esc(root)}" aria-pressed="${S.root===root}">${esc(t('Wurzel'))} <bdi lang="he">${esc(root)}</bdi> <small>${api.count(rootRows(root)).toLocaleString(I18N.loc)}</small></button>`).join('')}</div>`:'';

  const main=new Set(S.ctx.aramaic?['lemma','stem','tense']:S.ctx.greek?['tense','mood']:['stem','tense']);
  const entries=Object.entries(facets).filter(([k])=>!(lemmaControl&&k==='lemma')),extra=entries.filter(([k])=>!main.has(k));
  const row=([k,vs])=>`<div class="wcCorpusFilter"><span class="muted">${esc(t(S.ctx.greek&&k==='tense'?'Tempus':k==='stem'&&!S.ctx.greek&&!S.ctx.aramaic?'Binyan (Verben)':dimensions[k]||k))}</span>${vs.map(([v,c])=>`<button type="button" data-dim="${k}" data-val="${esc(v)}" aria-pressed="${filters[k]===v}">${esc(label(k,v))} <small>${c.toLocaleString(I18N.loc)}</small></button>`).join('')}</div>`;
  const overlap=k=>k==='all'&&scopes.includes('Samaritan'),gOpen=S.grammar||Object.keys(filters).length>0;
  panel.innerHTML=rootControl+lemmaControl+`<div class="wcCorpusScopes" role="group" aria-label="${esc(t('Korpus'))}">${scopes.map(k=>`<button type="button" data-corpus="${k}" aria-pressed="${scope===k}"${overlap(k)?` title="${esc(t('Ohne Gesamtzahl: Tanach und Samaritanus enthalten weitgehend dieselben Tora-Verse.'))}"`:''}>${esc(t(names[k]||k))}${overlap(k)?'':` <small>${api.count(api.filter(rows,k,{})).toLocaleString(I18N.loc)}</small>`}</button>`).join('')}</div>${coverageNote}<button type="button" class="wcGramToggle"${S.ctx.name&&!Object.keys(filters).length?' hidden':''} data-grammar aria-expanded="${gOpen}">${esc(t('Nach Grammatik filtern'))} ${gOpen?'▴':'▾'}</button><div class="wcCorpusGrammar"${gOpen?'':' hidden'}><div class="wcCorpusFilterTools">${Object.keys(filters).length?`<button type="button" data-reset>${esc(t('Filter zurücksetzen'))}</button>`:''}${extra.length?`<button type="button" data-features aria-expanded="${S.more}">${esc(t('Weitere Merkmale'))} ${S.more?'▴':'▾'}</button>`:''}</div>${entries.filter(([k])=>main.has(k)||S.more||filters[k]).map(row).join('')}</div>`;

  body.classList.remove('fmTrOn');
  const on=!!enabled();$('#formsPanel').classList.toggle('corpus-filtered',on);body.hidden=!on;platz();
  if(!on)return;
  const hits=api.unique(selected),dist=new Map(),fm=new Map();for(const h of hits){const k=h.corpus+'|'+h.title;if(!dist.has(k))dist.set(k,{name:h.title,corpus:h.corpus,n:0});dist.get(k).n+=h.n;}for(const r of selected){if(!fm.has(r.form))fm.set(r.form,[]);fm.get(r.form).push(r);}
  const tab=$('#fmTabs [aria-selected=true]')?.dataset.t||'card',formsList=[...fm].sort((a,b)=>api.count(b[1])-api.count(a[1]));
  const active=[scope!==(S.ctx.only||S.ctx.greek?'all':'Tanach')?t(names[scope]||scope):'',...Object.entries(filters).map(([k,v])=>label(k,v))].filter(Boolean);
  const banner=active.length?`<p class="wcFiltBanner">${esc(t('Gefilterte Ansicht:'))} <b>${active.map(esc).join(' · ')}</b> <button type="button" data-clear>${esc(t(S.ctx.only?'Filter aufheben':'Zurück zur Wortkarte'))}</button>${!S.ctx.greek&&window.__safranSearchForm&&['all','Tanach','Mishnah','Tosefta','bavli','yerushalmi'].includes(scope)?` <button type="button" data-as-search title="${esc(t('Diese Auswahl in der Suche nach Wortmerkmalen öffnen – dort sammeln, exportieren, als Lesetext'))}">${esc(t('Als Suche öffnen'))}</button>`:''}</p>`:'';
  const summary=banner+`<p><b>${n.toLocaleString(I18N.loc)} ${esc(t('Belege'))}</b> · ${fm.size.toLocaleString(I18N.loc)} ${esc(t('Wortformen'))}</p>`;
  const note=S.ctx.greek&&selected.some(r=>['Josephus','Philo'].includes(r.corpus))?`<p class="muted">${esc(t('Josephus/Philo: automatische Analysen mit vorhandenen manuellen Korrekturen.'))}</p>`:'';
  S.orderHits=(a,b)=>{const u=api.mishnahBooks[a.title].order,v=api.mishnahBooks[b.title].order;return u[0]-v[0]||u[1]-v[1]||a.path[0]-b.path[0]||Number(a.label)-Number(b.label)||a.token-b.token;};
  if(mishnah)hits.sort(S.orderHits);
  if(academy){
   const order=new Map(academy.map((b,i)=>[b.title,i]));
   hits.sort((a,b)=>order.get(a.title)-order.get(b.title)||a.unit-b.unit||a.token-b.token);
  }
  // Mischna + Tosefta: Traktate in der Reihenfolge der Mischna, die Tosefta jeweils dahinter
  const mt=scope==='MT'&&!!api.toseftaBooks&&!!api.mishnahBooks;
  if(mt){const ord=h=>h.corpus==='Tosefta'?api.toseftaBooks[h.title]?.order||[9,0]:api.mishnahBooks[h.title]?.order||[9,0];hits.sort((a,b)=>{const u=ord(a),v=ord(b);return u[0]-v[0]||u[1]-v[1]||(a.corpus<b.corpus?-1:a.corpus>b.corpus?1:0)||a.path[0]-b.path[0]||Number(a.label)-Number(b.label);});}
  const positions=new Map(hits.map((h,i)=>[h.id,i]));
  S.linkedHits=hits.slice();
  function hitIx(h){
   if(!positions.has(h.id)){positions.set(h.id,S.linkedHits.length);S.linkedHits.push(h);}
   return positions.get(h.id);
  }
  function reference(h){
   const parts=h.path.filter(n=>n!=='').map(n=>typeof n==='number'?n+1:n);
   if(h.corpus==='bavli')parts[0]=window.Reader.dafLabel(h.path[0]);
   return h.title+' '+[...parts,h.label].join(':');
  }
  const versionOf=h=>h.version==='merged'&&academyVersion?.(h)||h.version; // wirklich vorhandene Fassung, für die Vorschau
  S.hitLink=(h,caption)=>`<a href="#" data-hit="${hitIx(h)}" data-hover-ref="${esc(reference(h))}" data-preview-source="${esc(JSON.stringify({title:h.title,rel:h.rel,path:h.path,label:h.label,field:h.field,version:versionOf(h),corpus:h.corpus}))}" data-target-forms="${esc(JSON.stringify(h.targetForms||[]))}" data-hover-version="${esc(versionOf(h))}">${esc(caption)}</a>`;
  const samePlace=(a,b)=>!!b&&a.title===b.title&&a.unit===b.unit; // zwei Belege im selben Abschnitt: ohne Kontextzeile unterscheidet sie die Wortnummer
  const refs=(list=hits)=>`<div class="fmRL">${academy&&list.length?`<div class="wcTrCx">${window.MishnahWordCard.contextToggle(esc,t)}</div>`:''}${list.slice(0,S.limit).map((h,i)=>`<div class="wcCorpusRef">${S.hitLink(h,reference(h))} · ${mishnah||index?.books[h.corpus]||h.corpus==='Tosefta'?`<bdi lang="he">${esc(h.shown||h.targetForms[0])}</bdi>`+(mishnah?'':index?.books[h.corpus]?(!window.MishnahWordCard.ctxOn()&&(samePlace(h,list[i-1])||samePlace(h,list[i+1]))?` <small class="muted">${esc(I18N.t('{}. Wort im Abschnitt',h.token+1))}</small>`:''):scope==='Tosefta'?'':' · '+esc(t(names[h.corpus]))):esc(t(names[h.corpus]||h.corpus))}${h.n>1?' ×'+h.n:''}${h.field?`<br><bdi lang="grc">${esc(h.field.reading)}</bdi><br><small>Field ${h.field.volume===2?'II':'I'}, ${esc(String(h.field.page))} · ${esc(h.field.head)}</small><details data-hx-source="${h.field.index}"><summary>Field · Original</summary><div class="wcHexOriginal"></div></details>`:''}${window.MishnahWordCard?.refContext(S,h,esc)||''}</div>`).join('')}</div>${list.length>S.limit?`<button type="button" data-more>${esc(t('Weitere Belege'))}</button>`:''}`;
  // Wiedergaben im Talmud erst laden, wenn der Reiter offen ist
  const talmudTab=academy&&index.renderings&&(scope==='bavli'||scope==='yerushalmi');
  if(!talmudTab)S.wording=null;
  else if(S.wordingLoaded)S.wording='da';
  else if((tab==='card'||tab==='forms')&&S.wording!=='laedt'){
   const first=S.wording!=='fehler';
   if(first){S.wording='laedt';Promise.all([index.renderings(),load('mishnah-german-case.js',()=>window.MISHNAH_GERMAN_CAPITALISED).catch(()=>null)]).then(()=>{S.wordingLoaded=true;S.wording='da';},()=>{S.wording='fehler';}).then(()=>{if(state===S&&!body.hidden)render();});}
  }
  S.hits=hits;S.refs=refs;S.selected=selected;S.portraitOf=portraitOf;S.featureLabel=label;S.dimensions=dimensions;
  if(mt&&tab!=='concordance'&&tab!=='forms'){body.innerHTML=window.MishnahWordCard.compare(S,esc,t);showSelectedForm();return;}
  const tosefta=scope==='Tosefta'&&selected.some(r=>r.morph); // Tosefta nach Safrans eigener Wortbestimmung: Formen wie in der Mischna
  if(mishnah||academy||tosefta){
   if(tab==='concordance')body.innerHTML=`<p><b>${n.toLocaleString(I18N.loc)} ${esc(t('Belege'))}</b></p>`+refs();
   else if(tab==='forms'){
    // Talmud und Tosefta nach Safrans Wortbestimmung: Tabelle wie im Tanach (talmud-forms.js)
    S.own=!!selected.length&&(mishnah||selected.every(r=>r.morph&&String(r.hits[0]?.id||'').startsWith('tal-')));
    S.table=S.own?window.TalmudForms.model(selected,forms(),t):semiticModel(selected,api);
    body.innerHTML=forms().render(S.table,{esc,t,lemmaLabel:x=>label('lemma',x),note:academy&&index?.talmud&&(scope==='bavli'||scope==='yerushalmi')?t('Belegte Formen nach Safrans Wortbestimmung des Talmud. Vorsilben wie ו, ד, ב, כ, ל, מ, ש sind abgetrennt, wo das Wort dann für sich lesbar bleibt. Klick auf eine Form zeigt ihre Stellen.'):academy?t('Belegte Schreibweisen · Formenbestimmungen nach Maʾagarim, soweit vorhanden.'):tosefta?t('Belegte Formen der Wiener Handschrift nach Safrans Wortbestimmung. Klick auf eine Form zeigt ihre Stellen.'):t('Belegte Kaufmann-Formen nach grammatischer Analyse. Vorsilben wie ו, ש, ב, כ, ל, מ sind abgetrennt, der Artikel steht in eigener Spalte. Mehrdeutige Formen können in mehreren Gruppen vorkommen. Klick auf eine Form zeigt ihre Stellen.')})+'<div class="wcRefBox" data-form-refs></div>';
    if(S.own){formTranslations(S,talmudTab,mishnah);showFormRow(S);}
    else if(S.formIndices)body.querySelector('[data-form-refs]').innerHTML=refs(api.unique(S.formIndices.map(i=>S.table.forms[i]).filter(Boolean)));
   }else {body.innerHTML=window.MishnahWordCard.overview(S,formsList,esc,t);showSelectedForm();}
   return;
  }
  const greekTable=tab==='forms'&&S.ctx.aramaic?forms().render(S.table=semiticModel(selected,api),{esc,t,lemmaLabel:x=>x,note:t('Belegte Formen der ausgewählten Quellen, nach Lemma, Wortart, Stamm und Zeitform geordnet; die Zahl nennt die Häufigkeit. Mehrdeutig bestimmte Formen stehen unter ihrer ersten Bestimmung.')})+'<div class="wcRefBox" data-form-refs></div>':tab==='forms'&&S.ctx.greek?gm().render(S.table=api.greekModel(selected,S.ctx.head,t),{esc,t,note:t('Belegte Formen der ausgewählten Quellen. Mehrdeutige Formen erscheinen in jeder passenden Zelle; Belege werden dabei nicht mehrfach gezählt.')})+'<div class="wcRefBox" data-form-refs></div>':null;
  body.innerHTML=summary+(tab==='forms'?(greekTable??`<table class="fmT"><tbody>${formsList.map(([f,rs])=>`<tr><td><bdi>${esc(f)}</bdi></td><td>${api.count(rs)}</td><td>${esc([...new Set(rs.flatMap(r=>Object.entries(r.features).flatMap(([k,vs])=>vs.map(v=>label(k,v)))))].join(' · '))}</td></tr>`).join('')}</tbody></table>`):tab==='concordance'?refs():`<section class="wcSec"><h4>${esc(t('Verteilung'))}</h4>${S.ctx.greek?`<div class="wcCorpusLegend">${scopes.filter(k=>k!=='all').map(k=>`<span data-corpus="${k}"><i aria-hidden="true"></i>${esc(t(names[k]||k))}</span>`).join('')}</div>`:''}${window.WordCardChart.render([...dist].map(([key,d])=>({...d,key})),esc,Object.fromEntries(Object.entries(names).map(([k,v])=>[k,t(v)])))}${S.book?`<div class="wcRefBox">${refs(hits.filter(h=>h.corpus+'|'+h.title===S.book))}</div>`:''}</section><section class="wcSec"><h4>${esc(t('Häufigste Formen'))}</h4><div class="wcFiltForms" dir="ltr">${formsList.slice(0,12).map(([f,rs])=>`<span class="fmF" role="button" tabindex="0" data-f="${esc(f)}"><span lang="${S.ctx.greek?'grc':S.ctx.aramaic?'arc':'he'}" dir="auto">${esc(f)}</span><small>${api.count(rs).toLocaleString(I18N.loc)}×</small></span>`).join('')}</div><div class="wcRefBox" data-filt-refs></div></section>`)+note+(selected.some(r=>r.corpus==='Samaritan')?'<p class="muted">'+esc(api.coverage.samaritan)+'</p>':'')+(selected.some(r=>['Aquila','Symmachus','Theodotion'].includes(r.corpus))?'<p class="muted">'+esc(api.coverage.field)+'</p>':'');
  if(greekTable&&S.formIndices)body.querySelector('[data-form-refs]').innerHTML=refs(api.unique(S.formIndices.map(i=>S.table.forms[i]).filter(Boolean)));
  showSelectedForm();
 }
 // Wiedergabe unter jeder Form wie im Tanach: Bavli nach Goldschmidt, Jeruschalmi nach Guggenheimer
 let trOff=false;try{trOff=localStorage.getItem('fmTrTalmud')==='off';}catch{/* ohne Speicher */}
 // Mischna: Hoffmann und Goldschmidt zur Wahl, dieselbe Ausgabe wie im Überblick
 function formTranslations(S,talmudTab,mishnah){
  S.tr=null;if(!mishnah&&(!talmudTab||S.wording!=='da'))return;
  if(mishnah&&!window.MISHNAH_GERMAN_CAPITALISED&&!S.caseAsked){S.caseAsked=true;load('mishnah-german-case.js',()=>window.MISHNAH_GERMAN_CAPITALISED).then(()=>{if(state===S&&!body.hidden)render();},()=>{});}
  const bavli=S.scope==='bavli',lang=bavli||mishnah?'de':'en',ed=mishnah?(S.edition===1?1:0):bavli?1:0,name=mishnah?['Mischnajot','Goldschmidt'][ed]:bavli?'Goldschmidt':'Guggenheimer',text=mishnah?h=>S.api.mishnahWording(h,ed):h=>h.tr;
  const R=window.TalmudForms.renderings(S.selected,{lang,text,clean:x=>S.api.renderingLabel(x,ed),groups:S.api.mishnahRenderings(S.hits,ed,true,{text,english:lang==='en',join:true})});
  if(!R.total&&!mishnah)return;
 const pic=portraitOf?.(name),face=p=>p?`<img class="wcTrPic" src="portraits/${encodeURIComponent(p.img)}" alt="" loading="lazy">`:'';
  const pick=mishnah?['Mischnajot','Goldschmidt'].map((nm,i)=>`<button type="button" class="wcTrSrc${!trOff&&i===ed?' on':''}" data-tal-tr="on" data-ed="${i}">${face(portraitOf?.(i?nm:'Hoffmann'))}${nm} <small>${S.hits.filter(h=>h.renderings?.[i]).length.toLocaleString(I18N.loc)}</small></button>`).join(''):`<button type="button" class="wcTrSrc${trOff?'':' on'}" data-tal-tr="on">${face(pic)}${name} <small>${R.total.toLocaleString(I18N.loc)}</small></button>`;
  body.insertAdjacentHTML('afterbegin',`<div class="fmTrBar"><span class="muted">${esc(t('Übersetzung unter den Formen:'))}</span>${pick}<button type="button" class="wcTrSrc${trOff?' on':''}" data-tal-tr="off">${esc(t('aus'))}</button>${trOff?'':`<span class="fmTrN muted" dir="auto">${esc(t('Wort für Wort zugeordnet: Subjekt und Hilfsverb stehen oft bei einem anderen Wort. Grau: Bindewort für die Vorsilbe. Klick auf eine Form zeigt alle Wiedergaben und die Stellen.'))}</span>`}</div>`);
  if(trOff)return;
  S.tr={R,lang,name};body.classList.add('fmTrOn');
  for(const chip of body.querySelectorAll('.fmT .fmF[data-i]')){
   const E=R.entry(chip.dataset.i.split(',').map(Number));if(!E)continue;
   const [l1,l2,tip]=trLines(E,{labels:R.labels},name),sp=document.createElement('span');
   sp.className='fmTrL can';sp.lang=lang;sp.dir='ltr';sp.title=tip;sp.innerHTML=`<span class="l1">${l1}</span>${l2?`<span class="l2">${l2}</span>`:''}`;chip.appendChild(sp);
  }
 }
 // Stellen der angeklickten Form als Zeile unter ihrer Tabellenzeile, mit allen Wiedergaben
 function showFormRow(S){
  body.querySelectorAll('.fmRefRow').forEach(x=>x.remove());body.querySelectorAll('.fmF.sel').forEach(x=>x.classList.remove('sel'));
  if(!S.formIndices)return;const key=S.formIndices.join(','),chip=[...body.querySelectorAll('.fmT .fmF[data-i]')].find(x=>x.dataset.i===key);if(!chip)return;
  chip.classList.add('sel');const fold=chip.closest('details');if(fold)fold.open=true;const hid=chip.closest('.fmMore[hidden]');if(hid){hid.hidden=false;hid.nextElementSibling.hidden=true;}
  const rows=S.formIndices.map(i=>S.table.forms[i]).filter(Boolean),E=S.tr?.R.entry(S.formIndices),n=x=>x.toLocaleString(I18N.loc),lab=g=>S.tr.R.labels[g]?.forms[0]||t('Andere');
  const wide=E?E.cores.slice(0,S.allCores?undefined:12):[],rest=E?E.cores.length-wide.length:0;
  const dist=E?`<div class="fmTrD">${wide.map(x=>`<span class="t" lang="${S.tr.lang}">${trValue(x)}</span><span class="b"><i style="width:${(x.c/E.n*100).toFixed(1)}%"></i></span><small class="n">${n(x.c)}</small><small class="p">${trPct(x.c,E.n)}</small>`).join('')}</div>${rest?`<div class="mr"><button type="button" class="fmTrMore" data-all-cores>${esc(I18N.t('alle {} Wiedergaben zeigen',n(E.cores.length)))}</button></div>`:''}${E.k>1?`<div class="fmTrG"><span class="muted">${esc(t('Nach Grundform:'))}</span> ${E.groups.slice(0,8).map(([g,m])=>`<span class="fm" lang="${S.tr.lang}">${esc(lab(g))} <small>${trPct(m,E.n)}</small></span>`).join(' · ')}${E.groups.length>8?' …':''}</div>`:''}`:'';
  const tr=document.createElement('tr');tr.className='fmRefRow';
  tr.innerHTML=`<td colspan="99"><div class="fmRH"><span dir="rtl" lang="he">${esc(chip.querySelector('span').textContent)}</span><span class="muted">${E?esc(S.tr.name)+' · '+esc(I18N.t('{} Stellen mit eigener Wiedergabe · {} verschiedene',n(E.n),n(E.k))):''}</span><button type="button" class="fmRX" title="${esc(t('Schließen'))}">✕</button></div>${dist}${S.refs(S.api.unique(rows))}</td>`;
  chip.closest('tr').after(tr);return tr;
 }
 function showSelectedForm(){
  const S=state,box=body.querySelector('[data-filt-refs]');
  if(!box||!S.selectedForm)return;
  const chip=[...body.querySelectorAll('.wcFiltForms .fmF')].find(el=>el.dataset.f===S.selectedForm);
  if(chip){chip.classList.add('sel');box.innerHTML=S.refs(S.api.unique(S.selected.filter(r=>r.form===S.selectedForm)));}
 }
 panel.onclick=e=>{
  if(!state||state.loading)return;
  const scope=e.target.closest('[data-corpus]')?.dataset.corpus,facet=e.target.closest('[data-dim]');
  const rootButton=e.target.closest('[data-m-root]');
  if(rootButton){state.translationFilters={};state.reverse=null;state.root=rootButton.dataset.mRoot;state.filters={};state.book=null;state.rendering=null;state.limit=100;state.selectedForm=null;state.formIndices=null;render();changed();return;}
  if(scope==='Tanach'&&state.openTanach){state.openTanach();return;}
  if(e.target.closest('[data-grammar]')){state.grammar=!(state.grammar||Object.keys(state.filters).length>0);if(!state.grammar)state.filters={};render();changed();return;}
  if(e.target.closest('[data-features]')){state.more=!state.more;render();return;}
  if(scope){state.scope=scope;state.root=null;state.filters={};state.book=null;}
  else if(facet){const {dim,val}=facet.dataset;if(state.filters[dim]===val)delete state.filters[dim];else state.filters[dim]=val;}
  else if(e.target.closest('[data-reset]'))state.filters={};
  else return;
  state.translationFilters={};state.reverse=null;state.limit=100;state.selectedForm=null;state.formIndices=null;render();changed();
 };
 body.onclick=async e=>{
 const action=e.target.closest('button');
 const goto=e.target.closest('[data-goto-scope]');if(goto&&state){state.scope=goto.dataset.gotoScope;state.filters={};state.book=null;render();changed();return;}
 if(action&&state?.scope==='MT'&&'mDensity' in action.dataset){state.density=!state.density;render();return;}
 if(action&&(state?.scope==='Mishnah'||state?.academy)){
  const d=action.dataset;
  if(d.mTab){$('#fmTabs [data-t="'+d.mTab+'"]').click();return;}
  if('mDensity' in d){state.density=!state.density;render();return;}
  if('mEdition' in d){state.translationFilters={};state.reverse=null;state.edition=Number(d.mEdition);state.rendering=null;state.allRenderings=false;render();return;}
  if('mFeature' in d){
   const filters=state.translationFilters||(state.translationFilters={});
   if(filters[d.mFeature]===d.val)delete filters[d.mFeature];else filters[d.mFeature]=d.val;
   state.rendering=null;state.reverse=null;render();return;
  }
  if('mMoreFeatures' in d){state.moreTranslationFeatures=!state.moreTranslationFeatures;render();return;}
  if('mReverseClose' in d){state.reverse=null;render();return;}
  if('mReverse' in d){
   const edition=Number(d.source);
   state.reverse=state.reverse?.label===d.mReverse&&state.reverse.edition===edition?null:{edition,label:d.mReverse};
   state.reverseLemma=null;state.reverseLimit=30;render();
   body.querySelector('.mhReverse')?.scrollIntoView({block:'nearest'});return;
  }
  if('mReverseRefs' in d){state.reverseLemma=state.reverseLemma===d.mReverseRefs?null:d.mReverseRefs;state.limit=100;render();return;}
  if('mReverseMore' in d){state.reverseLimit+=30;render();return;}
  if('mOpenLemma' in d){openMishnah(d.mOpenLemma,d.mMorph,d.gloss,state.reverse.edition);return;}
  if('mExpand' in d){state.allRenderings=!state.allRenderings;render();return;}
  if('mBundle' in d){state.bundleRenderings=state.bundleRenderings===false;state.rendering=null;render();return;}
  if('mRendering' in d){state.rendering=state.rendering===d.mRendering?null:d.mRendering;state.limit=100;render();return;}
 }

 const renderingRow=e.target.closest('.mhCardTranslations .wcTrR');
 if(renderingRow){renderingRow.querySelector('[data-m-rendering]').click();return;}
 const fc=e.target.closest('.wcFiltForms .fmF[data-f]');if(fc&&state?.selected){state.selectedForm=state.selectedForm===fc.dataset.f?null:fc.dataset.f;render();return;}
 if(e.target.closest('[data-as-search]')&&state){ // gefilterte Wortkarte → Suche nach Wortmerkmalen (Grundform + gewählte Merkmale, im Korpus der Karte)
  const ids={pos:'gPos',stem:'gStem',tense:'gTense',person:'gPerson',gender:'gGender',number:'gNumber',state:'gState'},norm=x=>String(x||'').toLowerCase().replace(/[^a-zäöüß0-9]/g,'');
  const alias={sg:'singular',pl:'plural',du:'dual',cstr:'constructus',abs:'absolut'},fields={};
  for(const [dim,v] of Object.entries(state.filters||{})){const id=ids[dim];if(!id)continue;const el=document.getElementById(id);if(!el)continue;const want=alias[norm(v)]||norm(v);
   const o=[...el.options].find(o=>o.value&&(norm(o.textContent)===want||norm(o.textContent).startsWith(want)||want.startsWith(norm(o.textContent))));if(o)fields[id]=o.value;}
  const corpus={all:'',Tanach:'',Mishnah:'mishnah',Tosefta:'tosefta',bavli:'bavli',yerushalmi:'yerushalmi'}[state.scope]??'';
  window.__safranSearchForm({lemma:state.ctx.head||state.ctx.heads?.[0]||'',fields,corpus});return;}
 if(e.target.closest('[data-clear]')&&state){state.filters={};state.scope=state.ctx.only||state.ctx.greek?'all':'Tanach';state.book=null;state.limit=100;state.selectedForm=null;state.formIndices=null;render();changed();return;}
 const trB=e.target.closest('[data-tal-tr]');if(trB&&state){trOff=trB.dataset.talTr==='off';if(trB.dataset.ed){state.edition=Number(trB.dataset.ed);state.rendering=null;state.reverse=null;}try{localStorage.setItem('fmTrTalmud',trOff?'off':'on');}catch{/* ohne Speicher */}render();return;}
 if(state&&e.target.closest('[data-all-cores]')){state.allCores=true;showContexts(showFormRow(state)||body);return;}
 if(state?.own&&e.target.closest('.fmRX')){state.formIndices=null;showFormRow(state);return;}
 const chip=e.target.closest('.fmF[data-i]');if(chip&&state?.table&&state.own){
  const same=state.formIndices?.join(',')===chip.dataset.i;state.allCores=false;state.limit=30;state.formIndices=same?null:chip.dataset.i.split(',').map(Number);
  const tr=showFormRow(state);if(tr){showContexts(tr);tr.scrollIntoView({block:'nearest'});}return;
 }
 if(chip&&state?.table){
  const indices=state.formIndices=chip.dataset.i.split(',').map(Number),rows=indices.map(i=>state.table.forms[i]).filter(Boolean);
  body.querySelectorAll('.fmF.sel').forEach(b=>b.classList.remove('sel'));chip.classList.add('sel');
  const box=body.querySelector('[data-form-refs]');
  const tbl=chip.closest('table');if(tbl&&tbl.nextElementSibling!==box)tbl.after(box); // Belege direkt unter der Tabelle der angeklickten Form, nicht am Ende der Formenübersicht
  box.innerHTML=state.refs(state.api.unique(rows));showContexts(box);box.scrollIntoView({block:'nearest'});return;
 }
 const nav=e.target.closest('.fmNav [data-sec]');if(nav){const section=body.querySelector('.fmSec[data-sec="'+nav.dataset.sec+'"]');section.open=true;section.scrollIntoView({block:'start'});return;}
 const more=e.target.closest('.fmMoreB');if(more){more.previousElementSibling.hidden=false;more.hidden=true;return;}
 const bar=e.target.closest('[data-dist]');if(bar){state.book=state.book===bar.dataset.dist?null:bar.dataset.dist;render();return;}const a=e.target.closest('[data-hit]');if(a){e.preventDefault();jump(state.linkedHits[+a.dataset.hit],e);}if(e.target.closest('[data-more]')){state.limit+=100;render();}if(e.target.closest('.wcTrCtxT')){const on=localStorage.getItem('wcTrCtx')==='0';try{localStorage.setItem('wcTrCtx',on?'1':'0');}catch{/* egal */}render();}};
 return {model,attach,reset,platz,render,enabled,snapshot:()=>state&&!state.loading?{scope:state.scope,filters:{...state.filters},root:state.root,edition:state.edition,reverse:state.reverse,reverseLemma:state.reverseLemma,reverseLimit:state.reverseLimit,translationFilters:{...state.translationFilters},density:state.density}:null,restore:s=>{if(state&&!state.loading&&s){state.scope=s.scope;state.root=s.root;state.edition=s.edition;state.reverse=s.reverse;state.reverseLemma=s.reverseLemma;state.reverseLimit=s.reverseLimit||30;state.translationFilters={...s.translationFilters};state.density=s.density;state.filters={...s.filters};render();}}};
}};
