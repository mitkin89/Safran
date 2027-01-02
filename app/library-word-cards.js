// LibraryWordCards: eigener Zustand und explizite Anbindung an den Leser.
window.LibraryWordCards = (() => {
  'use strict';
  function create(host) {
  // ---------- Wortkarte: Überblick zu einem Lemma (Wörterbücher, Verteilung, häufigste Formen, Septuaginta) + Formentabelle ----------
  // Ein Fenster mit zwei Reitern: „Überblick“ (die Wortkarte) und „Alle Formen (Tabelle)“. Grundlage sind der Formen-Index (oshb-forms.js),
  // die eingebundenen Wörterbücher (dict:lookup wie „Im Wörterbuch nachschlagen“) und für die Septuaginta der Index oshb-lxx.js.
  let onoma = null, formsP = null, fmCur = null, fmTab = 'card', wcToken = 0; // fmCur: { D, mdl, lemma, lem } des gezeigten Wortes
  const lazyScript = (src, get) => new Promise((res, rej) => {
    if (get()) return res(get());
    const el = document.createElement('script'); el.src = src;
    el.onload = () => (get() ? res(get()) : rej(new Error(src)));
    el.onerror = () => rej(new Error(src));
    document.body.appendChild(el);
  });
  const corpora=window.LibraryWordCardCorpora.create({$:host.$,esc:host.esc,load:lazyScript,gm:()=>window.GMorph,forms:()=>window.Forms,morph:()=>window.Morph,
    trLines:(E,D,name)=>fmTrLines(E,D,name),trValue:x=>fmTrV(x),trPct:(c,n)=>fmTrPct(c,n),
    portraitOf:host.portraitOf,readAcademySource:(hit,n)=>host.readAcademySource(hit,n),academyVersion:hit=>host.academyEntries(hit)[0]?.versionTitle,
    openMishnah:(head,morph,gloss,edition)=>openCorpusForms(head,false,'card',null,{morph,gloss,edition,dictionaries:window.LibraryMishnahMorph.dictionaries()}),
    jump:(hit,e)=>host.openCorpusRef(hit,host.BG(e)),changed:()=>{try{const sc=corpora.snapshot()?.scope;if(fmCur?.greek&&hebState&&sc&&sc in hebState.groups&&hebState.source!==sc){hebState.source=sc;renderHebrew();}}catch{/* Hebräische Vorlage zieht die Quelle des Diagramms mit */}fmShowTab();fmHistSave();}});
  async function openCorpusForms(head,greek,tab='card',rest,mishnah=rest?.info?.mishnah){
    if(greek){const D=await host.loadGM(),id=window.GMorph.findLemma(D,head);if(id&&window.GMorph.model(D,id)?.total)return openGForms(id,null,tab,rest);}
    const lemma=(mishnah?.academy?'academy:'+mishnah.academy.code+':':mishnah?.corpus?mishnah.corpus+':':mishnah?'mishnah:':'corpus:')+head,info={corpus:true,head,greek,mishnah};fmHistOpen(greek,lemma,info,tab,rest);corpora.reset();
    const token=++wcToken;fmTrData=null;fmCur={lemma,greek,lem:[head],corpusOnly:true,dictionaryScope:mishnah?.dictionaries};host.$('#formsPanel').hidden=false;
    host.$('#fmHead').innerHTML='<span class="fmLem" dir="auto">'+host.esc(head)+'</span>'+(mishnah?.gloss?'<span class="fmGloss">'+host.esc(mishnah.gloss)+'</span>':'')+'';
    host.$('#wcBody').replaceChildren();host.$('#fmBody').replaceChildren();host.$('#fmConcordanceBody').replaceChildren();fmShowTab(tab);glossCase(token);
    if(mishnah?.reading){
      const line=document.createElement('div');
      line.className='muted';
      line.textContent=mishnah.reading;
      host.$('#fmHead').append(line);
    }
    if(!greek&&!verbal(mishnah))corpusCategories(head,token,/tosefta/i.test(String(mishnah?.corpus||''))?'Tosefta':'Mishnah'); // Sachkategorie, Löw, Krauss nur für Nomina (הִידְּסוּ „zertraten“ ist nicht הֲדַס „Myrte“)
    if(!greek&&properNoun(mishnah?.morph))corpusBacher(head,token,mishnah?.sage);
    if(!greek&&!mishnah?.gloss&&!mishnah?.reading)corpusGloss(head,mishnah?.morph,token);
    if(!greek&&!verbal(mishnah))registerRow({he:head,names:properNoun(mishnah?.morph)},token); // Orte, Dinge und Namen im gemeinsamen Register
    await corpora.attach({head,greek,only:true,academy:mishnah?.academy,jerusalem:mishnah?.jerusalem,mishnahMorph:mishnah?.morph,loadTanach:mishnah?()=>tanachComparison(head):null,restore:rest?.corpus||(mishnah?{scope:mishnah.talmud||(mishnah.lexical?'all':mishnah.corpus||mishnah.academy?.corpus||(mishnah.jerusalem?'yerushalmi':'')||'Mishnah'),edition:mishnah.edition}:null)},()=>token===wcToken);
    if(token===wcToken)fmShowTab(tab);
  }
  const properNoun=mo=>!!mo&&(typeof mo==='string'?/^[HA]?Np/.test(mo):[].concat(mo.pos||[]).includes('Eigenname'));
  // Artikel zum Wort nach dem gemeinsamen Register (library-register.js), unter dem Kopf der Wortkarte
  function registerRow(q,token){
    window.LibraryRegister?.wordRow({...q,label:'Im Lexikon'}).then(row=>{if(row&&token===wcToken&&!host.$('#fmHead .rgWord'))host.$('#fmHead').append(row);});
  }
  // Kurzbedeutung, wenn die Wortkarte ohne sie geöffnet wurde (z. B. aus dem Überblick): Safrans Mischna-Bedeutungen
  // (mishnah-meanings.js), sonst Levys erste Bedeutungsangabe (word-card-categories.js, dg)
  // Kurzbedeutung der Mischna-/Tosefta-Karte: Substantive groß („Öl“ statt „öl“) nach Goldschmidts Großschreibung (mishnah-german-case.js)
  async function glossCase(token){
    if(I18N.lang!=='de')return;const L=await lazyScript('mishnah-german-case.js',()=>window.MISHNAH_GERMAN_CAPITALISED).catch(()=>null);if(!L||token!==wcToken)return;
    const N=glossCase.set||(glossCase.set=new Set(L));
    for(const g of host.$$('#fmHead .fmGloss')){const t=g.textContent,u=t.replace(/[\p{L}]+/gu,w=>w[0]===w[0].toLowerCase()&&N.has(w.toLowerCase())?w[0].toUpperCase()+w.slice(1):w);if(u!==t)g.textContent=u;}
  }
  async function corpusGloss(head,morph,token){
    const [M,W]=await Promise.all([lazyScript('mishnah-meanings.js',()=>window.MishnahMeanings),lazyScript('word-card-categories.js',()=>window.WORD_CARD_CATEGORIES)]).catch(()=>[]);
    if(token!==wcToken||host.$('#fmHead .fmGloss'))return;
    let text='',src='';for(const m of [morph,'HNcmsa','HNcfsa'].filter(Boolean)){const r=M?.lookup({lemma:head,morph:m},I18N.lang==='de'?'de':'en');if(r?.text){text=r.text;break;}}
    if(!text&&I18N.lang==='de'){const k=String(head).normalize('NFD').replace(/[^\u05d0-\u05ea]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);text=levyGlossFor(W,head);src=text?' title="'+host.esc(I18N.t('Erste Bedeutungsangabe bei Levy'))+'"':'';}
    if(text){host.$('#fmHead .fmLem')?.insertAdjacentHTML('afterend','<span class="fmGloss"'+src+'>'+host.esc(text)+'</span>');glossCase(token);}
  }
  // Sachkategorien einer Mischna-/Tosefta-Grundform (word-card-categories.js): SDBH über das gleich geschriebene Tanach-Wort,
  // Löw (Pflanzen) und Krauss (Talmudische Archäologie) nach ihren Registern; Klick öffnet die Kategoriesuche bzw. die Stelle im Buch
  // Ist die angeklickte Form ein Verb? Code (OSHB, Hauptsegment), Mischna-Morphologie oder Beschreibung der Lesung
  function verbal(m){
    if(!m)return false;const mo=m.morph;
    if(typeof mo==='string'&&/^[HA][A-Z]/.test(mo)){const parts=mo.slice(1).split('/'),i=window.BavliMorph?window.BavliMorph.mainIndex(mo):parts.findIndex(x=>x[0]!=='S');return (parts[i]||'')[0]==='V';}
    if(mo&&typeof mo==='object'&&[].concat(mo.pos||[]).some(x=>/Verb/.test(x)))return true;
    const text=[m.description,m.reading,m.lexical?m.gloss:''].filter(Boolean).join(' · ');
    return /(?:^|[·+]\s*)Verb\b/.test(text)&&!/(?:^|[·+]\s*)(?:Nomen|Substantiv|Adjektiv|Eigenname)\b/.test(text);
  }
  async function corpusCategories(head,token,corpus='Mishnah'){
    const fold=s=>String(s||'').normalize('NFD').replace(/[^\u05d0-\u05ea]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);
    const [W]=await Promise.all([lazyScript('word-card-categories.js',()=>window.WORD_CARD_CATEGORIES),window.LibraryThings?.loadLabels()]).catch(()=>[]);
    const w=W?.[fold(head)],head_=host.$('#fmHead');if(!w||token!==wcToken||!head_||head_.querySelector('.fmCats'))return;
    const e=host.esc,t=I18N.t,parts=[],more=(xs,n)=>xs.length>n?` <small class="muted">${e(I18N.t('+{} weitere',xs.length-n))}</small>`:'';
    const ref=(x,cls)=>`<button type="button" class="fmCat ${cls}" data-sref="${e(x[1])}" title="${e(x[1])}">${e(x[0])}</button>`;
    const TH=window.LibraryThings,main=TH?.rabbinicMain(w,head),sd=main?.src==='tanach'?TH.rabbinicSdbh(w,head):null;
    if(main?.src==='lieberman'){parts.push(`<span class="fmCatSrc" title="${e(t('Bestimmung in Saul Liebermans Tosefta Kifschuta (zusammengefasst)'))}">${e(t('nach Lieberman'))}:</span> `+w.lb.slice(0,2).map(x=>{const d=TH.describeCode(x[2]);return `<button type="button" class="fmCat" data-code="${e(x[2])}" title="${e(x[0]+(x[1]?' · '+x[1]:''))}">${e(d.top)}${d.fine?' › '+e(d.fine):''}</button> <a class="fmLbRef" href="https://www.sefaria.org/${encodeURIComponent(x[3].replace(/ (\d+):(\d+)$/,'.$1.$2').replace(/ /g,'_'))}" title="${e(t('Stelle bei Sefaria öffnen'))}">${e(x[0])}${x[1]?' · <i>'+e(x[1])+'</i>':''}</a>`;}).join(' / '));}
    else if(main?.src==='editorial'){const d=TH.describeCode(main.code);parts.push(`<span class="fmCatSrc" title="${e(t('Redaktionell eingeordnet (Safran) nach der Kurzbedeutung und der Worterklärung im Kommentar'))}">${e(t('redaktionell'))}:</span> <button type="button" class="fmCat" data-code="${e(main.code)}" title="${e(d.en||'')}">${e(d.top)}${d.fine?' › '+e(d.fine):''}</button> `+(w.ed[1]?ref([t('Erklärung'),w.ed[1]],'fmCatBook'):''));}
    else if(main){const cats=sd?TH.describeList(sd):TH.describeList([[main.code,1]]);parts.push(`<span class="fmCatSrc" title="${e(t(main.src==='de'?'Kategorie nach den deutschen Wiedergaben dieses Wortes in der Mischna (Mischnajot, Goldschmidt), eingeordnet über die Tanach-Interlinearen':main.src==='levy'?'Kategorie nach Levys Bedeutungsangabe, eingeordnet über die Tanach-Interlinearen':main.src==='jastrow'?'Kategorie nach Jastrows Bedeutungsangabe, eingeordnet über die englische Tanach-Interlineare (JPS 1985)':'SDBH-Kategorie des gleich geschriebenen Tanach-Wortes'))}">${e(t(main.src==='de'?'nach den Übersetzungen':main.src==='levy'?'nach Levy':main.src==='jastrow'?'nach Jastrow':'wie im Tanach'))}:</span> `+cats.map(c=>`<button type="button" class="fmCat" data-code="${e(c.code)}" title="${e(t('Alle Wörter dieser Kategorie im Tanach')+' · SDBH: '+c.en)}">${e(c.top)}${c.fine?' › '+e(c.fine):''}</button>`).join(' / '));}
    if(w.l&&!w.gu&&!w.gn&&(!main||TH.plantCode(main.code)))parts.push(`<span class="fmCatSrc">Löw:</span> `+w.l.slice(0,2).map(x=>ref(x,'fmCatBook')).join(' / ')+more(w.l,2));
    // Krauss' Wortregister nennt Fundstellen, keine Kategorie: nur der Paragraph, klar als „besprochen bei“ bezeichnet
    if(w.k)parts.push(`<span class="fmCatSrc" title="${e(t('Stellen, an denen Krauss das Wort in der Talmudischen Archäologie bespricht (Wortregister) – keine Sachkategorie'))}">${e(t('besprochen bei Krauss'))}:</span> `+w.k.slice(0,2).map(x=>ref([x[0].split(' › ').pop(),x[1]],'fmCatBook')).join(' / ')+more(w.k,2));
    head_.insertAdjacentHTML('beforeend',`<span class="fmCats">${parts.join(' · ')}</span>`);
    for(const b of head_.querySelectorAll('.fmCats .fmCat'))b.addEventListener('click',()=>b.dataset.code?host.openThings?.(b.dataset.code,corpus):b.dataset.sref&&host.jumpTo(b.dataset.sref)); // Kategoriesuche im Korpus der Wortkarte (Mischna bzw. Tosefta)
    for(const a of head_.querySelectorAll('.fmLbRef'))a.addEventListener('click',ev=>{if(window.api?.openExternal){ev.preventDefault();window.api.openExternal(a.href);}});
  }
  function levyGlossFor(W,head){ // Levys erste Bedeutung nur, wenn die Punktierung zum Stichwort passt (כֹּפֶר Lösegeld ≠ כָּפָר Dorf)
    const k=String(head).normalize('NFD').replace(/[^\u05d0-\u05ea]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]),x=W?.[k];if(!x?.dg)return '';
    const p=String(head).normalize('NFD').replace(/[\u0591-\u05af\u05bc\u05bd\u05bf\u05c0\u05c3-\u05c6]/g,'').replace(/[^\u05b0-\u05bb\u05c1\u05c2\u05c7\u05d0-\u05ea]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]),pointed=/[\u05b0-\u05bb]/.test(p);
    if(!pointed)return x.dgs?'':x.dg;
    if(x.dgs){const m=x.dgs.find(a=>a[0]===p);return m?m[1]:'';}
    return x.dp&&x.dp!==p?'':x.dg;}
  // Eigennamen in Mischna und Tosefta: die Gelehrten dieses Namens, nach der Zeit geordnet – Generation nach Sefarias Personendaten
  // (rabbis-data.js), sonst nach Bachers Band und Kapitel (bacher-rabbis-data.js, Guttmanns Register); dazu Bachers Kapitel und,
  // wo Sefaria sie nennt, Lehrer, Schüler und Familie (wie der Stammbaum im Tanach)
  const RB_GEN = g => { const m = /^([ZTA])(\d)?/.exec(g || ''); if (!m) return null; return g === 'TA' ? 6.5 : m[1] === 'Z' ? +m[2] / 10 : m[1] === 'T' ? +m[2] : 7 + +m[2]; };
  const RB_VOL = { 'Ag. d. Tann. I': 2.5, 'Ag. d. Tann. II': 4.5, 'Ag. d. pal. Am. I': 8, 'Ag. d. bab. Am.': 9.5, 'Ag. d. pal. Am. II': 9.6, 'Ag. d. pal. Am. III': 11 };
  const rbGenLabel = g => { if (!g) return ''; const t = I18N.t; if (g === 'TA') return t('Übergang Tannaiten/Amoräer');
    return g.split('/').map(x => { const m = /^([ZTA])(\d)/.exec(x); return m ? t(m[1] === 'Z' ? '{}. Paar (Zugot)' : m[1] === 'T' ? '{}. Gen. Tannaiten' : '{}. Gen. Amoräer', m[2]) : x; }).join(' / '); };
  window.__rbGenLabel = rbGenLabel;
  // Karte eines Gelehrten aus der Zeitleiste: sein Name, er selbst zuerst; sage = { r: Kennung in rabbis-data.js, b: Nummern bei Bacher }
  const openSage=(word,sage)=>openCorpusForms(word,false,'card',null,{morph:'HNp',sage,dictionaries:window.LibraryMishnahMorph.dictionaries()});
  async function corpusBacher(head,token,sage){
    const fold=s=>String(s||'').normalize('NFD').replace(/[^א-ת ]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]).replace(/[אה](?= |$)/g,'א').replace(/ בר /g,' בן ').trim(); // עקיבה = עקיבא
    const RG=window.LibraryRegister;const [B,S]=await Promise.all([lazyScript('bacher-rabbis-data.js',()=>window.BACHER_RABBIS).catch(()=>null),lazyScript('rabbis-data.js',()=>window.RABBIS).catch(()=>null),RG?.load().catch(()=>null)]);
    const h=fold(head),head_=host.$('#fmHead');if((!B&&!S)||!h||h.includes(' ')||token!==wcToken||!head_||head_.querySelector('.fmBacher'))return;
    const TITLE=/^(רבי|רבן|רב|מר|אבא)$/,words=he=>fold(he).split(' ').filter(w=>w&&!TITLE.test(w)),key=he=>{const f=String(he||'').normalize('NFD').replace(/[^\u05d0-\u05ea ]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]).replace(/ בר /g,' בן ').trim(),ws=f.split(/\s+/).filter(w=>w&&!TITLE.test(w));return ws.join(' ')||f;}; // genau (רבה ≠ רבא); „רב“ allein bleibt „רב“
    // Personen: Sefaria-Einträge (über alle hebräischen Namen) und Bachers Kapitel, über den Namen zusammengeführt
    const people=[],bySef=new Map(),byKey=new Map();
    if(S)S.forEach((r,i)=>{const names=[r[1],...r[4]].filter(Boolean);if(!names.some(n=>words(n).includes(h)))return;const p={sef:i,names,bacher:null};people.push(p);bySef.set(i,p);for(const n of names)byKey.set(key(n),p);});
    if(B){const seen=new Set();for(const [he,i] of B.he){if(seen.has(i)||!words(he).includes(h))continue;seen.add(i);const p=byKey.get(key(he));if(p&&!p.bacher){p.bacher=i;continue;}if(!p)people.push({sef:null,names:[he],bacher:i});}}
    if(sage){let w=people.find(p=>p.sef!=null&&S[p.sef][0]===sage.r)||people.find(p=>p.bacher!=null&&sage.b?.includes(p.bacher));const i=sage.r&&S?S.findIndex(r=>r[0]===sage.r):-1;if(!w&&i>=0)people.push(w={sef:i,names:[S[i][1],...S[i][4]].filter(Boolean),bacher:null});if(w){w.wahl=true;if(w.bacher==null&&sage.b?.length&&B)w.bacher=sage.b[0];if(w.sef==null&&i>=0)w.sef=i;for(let j=people.length;j--;)if(people[j]!==w&&w.bacher!=null&&people[j].bacher===w.bacher){if(people[j].sef==null)people.splice(j,1);else people[j].bacher=null;}}}
    if(!people.length)return;
    const e=host.esc,t=I18N.t;
    for(const p of people){const r=p.sef!=null?S[p.sef]:null,bp=p.bacher!=null?B.p[p.bacher]:null;
      p.name=bp?bp[0]:(r&&r[2]||r&&r[1]||p.names[0]);p.gen=r?r[3]:'';
      const ch=bp?+(/(\d+)(?::\d+)?$/.exec(bp[2][0][0])||[0,0])[1]:0;
      p.sort=RB_GEN(p.gen)??(bp?(RB_VOL[bp[2][0][1]]??9)+ch/1000:99);p.only=words(p.names[0]).length===1;p.first=p.wahl||p.names.some(n=>words(n)[0]===h);p.rel=r&&(r[5].length||r[6].length||r[7].length);}
    people.sort((a,b)=>(!!b.wahl-!!a.wahl)||(b.first-a.first)||a.sort-b.sort||(b.only-a.only));
    const own=people.filter(p=>p.first),sons=people.filter(p=>!p.first); // „Josua“ selbst – „… b. Josua“ (Vatersname)
    const bacherBtns=p=>p.bacher==null?'':B.p[p.bacher][2].slice(0,1).map(([ref,lab])=>` <button type="button" class="fmCat fmCatBook" data-sref="${e(ref)}" title="${e(t('Bachers Kapitel über den Gelehrten'))}">${e(lab)}</button>`).join('');
    // Artikel über denselben Gelehrten nach dem gemeinsamen Register (Encyclopaedia Judaica, Hamburger)
    const regOf=p=>(p.bacher!=null&&RG?.byBacher(p.bacher))||(p.sef!=null&&RG?.byRabbi(p.sef))||null,regLinks=n=>RG.links(n).filter(l=>/^(Encyclopaedia|Hamburger)/.test(l.label));
    const topicBtn=p=>p.sef!=null&&RG?.hasTopic(S[p.sef][0])?` <button type="button" class="fmCat fmCatTopic" data-slug="${e(S[p.sef][0])}" title="${e(t('Thema öffnen: Beschreibung und Quellen'))}">${e(t('Thema'))}</button>`:'';
    const regBtns=p=>{const n=regOf(p);return (n?regLinks(n).map((l,j)=>` <button type="button" class="fmCat fmCatReg" data-rg="${e(n[0])}" data-j="${j}" title="${e(l.title)}">${e(l.label)}</button>`).join(''):'')+topicBtn(p);};
    // Sefaria-Person → Bachers Kapitel (über die hebräischen Namen): deutscher Name nach Bacher, Klick öffnet das Kapitel
    let bIx=null;const bOf=i=>{if(!B)return null;if(!bIx){bIx=new Map();for(const [he,j] of B.he)if(!bIx.has(key(he)))bIx.set(key(he),j);}const r=S[i];for(const n of [r[1],...r[4]]){const j=bIx.get(key(n));if(j!=null)return j;}return null;};
    const nm=i=>{const r=S[i],j=bOf(i),g=r[3]?` <small class="muted">${e(r[3])}</small>`:'';
      if(j!=null){const P=B.p[j];return `<a href="#" class="rbLink" data-sref="${e(P[2][0][0])}" title="${e(r[1]+' · '+P[2][0][1])}">${e(P[0])}</a>${g}`;}
      return `<span title="${e(r[1])}">${e(r[2]||r[1])}</span>${g}`;};
    const REL={'child-of':'Sohn/Tochter von','parent-of':'Vater/Mutter von','sibling-of':'Geschwister','spouse-of':'Ehe mit','child-in-law-of':'Schwiegersohn/-tochter von','parent-in-law-of':'Schwiegervater/-mutter von','ancestor-of':'Vorfahr von','descendant-of':'Nachkomme von'};
    const tree=p=>{const r=S[p.sef],row=(k,v)=>`<div class="psFRow"><span class="psFKey muted">${e(t(k))}</span><div class="psFVal">${v}</div></div>`,list=xs=>xs.map(nm).join('<span class="psSep">·</span>');
      const fam={};for(const [rel,j] of r[7])(fam[rel]||=[]).push(j);
      return `<div class="psFam rbFam">`+(r[5].length?row('Lehrer',list(r[5])):'')+Object.entries(fam).map(([k,v])=>row(REL[k]||k,list(v))).join('')+(r[6].length?row('Schüler',list(r[6].slice(0,12))+(r[6].length>12?` <small class="muted">${e(t('+{} weitere',r[6].length-12))}</small>`:'')):'')+`</div>`;};
    const rbData=p=>` data-rb="${e(JSON.stringify({r:p.sef!=null?S[p.sef][0]:'',b:p.bacher,g:p.gen}))}"`; // Zeitleiste, wird nachgetragen
    const item=p=>{const g=rbGenLabel(p.gen);const top=`<span class="rbName">${e(p.name)}</span>${g?` <small class="muted">· ${e(g)}</small>`:''}${bacherBtns(p)}${regBtns(p)}`;
      return p.rel?`<details class="rbItem${p.wahl?' rbWahl':''}"${rbData(p)} open><summary>${top} <small class="muted">· ${e(t('Lehrer und Schüler'))}</small></summary>${tree(p)}</details>`:`<div class="rbItem${p.wahl?' rbWahl':''}"${rbData(p)}>${top}</div>`;};
    const shown=own.slice(0,8),rest=own.length-shown.length;
    const sonsHtml=sons.length?`<div class="rbItem muted">${e(t('als Vatersname'))}: ${sons.slice(0,6).map(p=>e(p.name)+bacherBtns(p)).join('<span class="psSep">·</span>')}${sons.length>6?' '+e(t('+{} weitere',sons.length-6)):''}</div>`:'';
    head_.insertAdjacentHTML('beforeend',`<div class="fmBacher rbList"><div class="fmCatSrc" title="${e(t('Generation nach Sefarias Personendaten, sonst nach Bachers Band und Kapitel; Lehrer, Schüler und Familie nach Sefaria'))}">${e(t(own.length>1?'Gelehrte dieses Namens, nach der Zeit':'Der Gelehrte'))}:</div>${shown.map(item).join('')}${rest?`<div class="muted">${e(t('+{} weitere',rest))}</div>`:''}${sonsHtml}</div>`);
    if(window.__zeitRabbi)for(const el of head_.querySelectorAll('.fmBacher [data-rb]'))window.__zeitRabbi(JSON.parse(el.dataset.rb)).then(h=>{const n=el.querySelector('.rbName');if(h&&n)(n.nextElementSibling?.matches('small')?n.nextElementSibling:n).insertAdjacentHTML('afterend',' '+h);}).catch(()=>{});
    for(const b of head_.querySelectorAll('.fmBacher .fmCatTopic'))b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();RG.openTopic(b.dataset.slug);});
    for(const b of head_.querySelectorAll('.fmBacher .fmCatReg'))b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();regLinks(RG.byId(b.dataset.rg))[+b.dataset.j]?.run();});
    for(const b of head_.querySelectorAll('.fmBacher .fmCat:not(.fmCatReg), .fmBacher .rbLink'))b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();host.jumpTo(b.dataset.sref);});
  }
  // Wie die deutschen Übersetzer das Wort meist wiedergeben (lemma-de.js, nur wo die maschinelle Kurzbedeutung dort kaum vorkommt)
  // Bedeutung im Kopf: die häufigste Wiedergabe der Übersetzer („segnen, preisen“), klein dahinter die Grundbedeutung aus dem Lexikon („knien“), wo sie davon abweicht
  const usualOf = lemma => I18N.lang === 'de' ? window.LEMMA_DE?.[lemma]?.[0] || '' : '';
  const headGloss = (lemma, lem) => { const g = wcGloss(I18N.lang === 'de' && lem[2] ? lem[2] : lem[1]), u = usualOf(lemma), x = u && window.LEMMA_DE[lemma];
    return u ? `<span class="fmGloss" title="${host.esc(`Häufigste Wiedergabe bei Zunz, Philippson und Breuer: ${x[1]} von ${x[2]} Belegen`)}">${host.esc(u)}</span><span class="fmUsual muted" title="Maschinell aus dem englischen Lexikon (BDB) übersetzt">Grundbedeutung: ${host.esc(g)}</span>` : `<span class="fmGloss">${host.esc(g)}</span>`; };
  async function tanachComparison(head){
    const [D,lemmas]=await Promise.all([loadForms(),lazyScript('oshb-lemmas.js',()=>window.OSHB_LEMMAS)]);
    const spelling=window.WordCardCorpora.fold(head);
    const ids=(host.lemIdsFor(head)||[]).filter(id=>window.WordCardCorpora.fold(lemmas[id][0])===spelling);
    // Start with the first entry in the native card's homonym list. Keep the others selectable there.
    const [entry]=homonymEntries(D,ids);
    if(!entry)return null;
    return {D,mdl:entry.model,F:window.Forms,open:()=>openForms(entry.id,null,fmTab)};
  }
  async function openAramaicRoot(item,tab='card',rest){
    const lemma='arc:'+item.spelling;fmHistOpen(false,lemma,{aramaicRoot:item},tab,rest);corpora.reset();
    const token=++wcToken;fmCur={lemma,lem:[item.spelling],corpusOnly:true,aramaicRoot:item,dictQueries:[item.spelling,...item.members.map(m=>m.label)]};fmTrData=null;
    host.$('#formsPanel').hidden=false;host.$('#fmHead').innerHTML='<span class="fmLem" dir="rtl">'+host.esc(item.spelling)+'</span><span class="fmGloss">'+host.esc(I18N.t('Wurzel'))+' · '+host.esc(I18N.t('Aramäisch'))+'</span>';
    host.$('#wcBody').innerHTML='<p class="muted">'+host.esc(I18N.t('Lädt …'))+'</p>';host.$('#fmBody').replaceChildren();host.$('#fmConcordanceBody').replaceChildren();fmShowTab(tab);
    const api=await corpora.model(),rows=[];
    for(const m of item.members){
      const firstRow=rows.length;
      if(m.kind==='peshitta'){
        await loadPeshittaCards();const D=window.PESHITTA_WORD_INDEX,x=D.lex[m.id];if(!x)continue;
        x.forms.forEach((f,i)=>{const features={},keys=['pos','stem','tense','person','gender','number','voice','state'];f[1].forEach((v,j)=>{if(v&&!['NA','unknown','n/a'].includes(v))features[keys[j]]=[window.SyriacMorph.describe({[['sp','vs','vt','ps','gn','nu','vo','st'][j]]:v},s=>s)[j===0?'pos':'info']||v];});rows.push({form:f[0],features,corpus:'Peshitta',hits:f[2].map((r,j)=>({id:m.key+':'+i+':'+j,title:D.books[r[0]][0],version:D.books[r[0]][1],path:[r[1]-1],label:String(r[2]),n:r[3],corpus:'Peshitta',targetForms:[f[0]]}))});});
      }else if(m.kind==='targum'){
        const D=await loadTForms(),mdl=window.TargumForms.model(D,m.id);if(!mdl)continue;
        mdl.forms.forEach((f,i)=>{const hits=window.TargumForms.refs(D,mdl,String(i)).map((r,j)=>({id:m.key+':'+i+':'+j,title:r.title,version:r.vt,path:[r.ch-1],label:String(r.v),n:r.n,corpus:D.B.find(b=>b[0]===r.title&&b[1]===r.vt)?.[2]||'Targumim',targetForms:[f.f]}));for(const corpus of new Set(hits.map(h=>h.corpus)))rows.push({form:f.f,features:window.TargumForms.features(f.key),corpus,hits:hits.filter(h=>h.corpus===corpus)});});
      }else if(!m.root){const D=await loadForms(),mdl=window.Forms.model(D,m.id);if(mdl)rows.push(...api.base({D,mdl,F:window.Forms,greek:false}).map(r=>({...r,hits:r.hits.map(h=>({...h,id:m.key+':'+h.id}))})));}
      rows.slice(firstRow).forEach(r=>{r.features.lemma=[m.label+(m.gloss?' · '+m.gloss:'')];});
    }
    if(token!==wcToken)return;
    host.$('#fmHead').insertAdjacentHTML('beforeend','<span class="fmCnt">'+api.count(rows).toLocaleString(I18N.loc)+' '+host.esc(I18N.t('Belege'))+'</span>');
    await corpora.attach({rows,aramaic:true,head:item.spelling,only:true,restore:rest?.corpus},()=>token===wcToken);fmShowTab(tab);
    wcAramHeb(token);
  }
  function loadForms() { // der Index (ca. 2 MB) wird erst beim ersten Wort-Popup geladen
    if (!formsP) formsP = lazyScript('oshb-forms.js', () => window.OSHB_FORMS).catch(e => { formsP = null; throw e; });
    return formsP;
  }
  let peshCardsP=null;
  const loadPeshittaCards=()=>peshCardsP||(peshCardsP=Promise.all([lazyScript('peshitta-word-index.js',()=>window.PESHITTA_WORD_INDEX),lazyScript('peshitta-word-cards.js',()=>window.PeshittaWordCards),lazyScript('syriac-morph.js',()=>window.SyriacMorph)]).then(([data,api,morph])=>api.create(data,morph)).catch(e=>{peshCardsP=null;throw e;}));
  function renderPeshitta(){
    if(!fmCur?.peshitta)return;
    const out=fmCur.model.render(fmCur.id,fmCur.filters,fmCur.limit,host.esc,s=>I18N.t(s));if(!out)return;
    host.$('#fmHead').innerHTML=out.head;
    host.$('#wcBody').innerHTML='<div class="wcPeshGrammar">'+out.grammar+'</div>'+out.card;
    host.$('#fmBody').innerHTML='<div class="wcPeshGrammar">'+out.grammar+'</div>'+out.forms;
    host.$('#fmConcordanceBody').innerHTML='<div class="wcPeshGrammar">'+out.grammar+'</div>'+out.concordance;
  }
  async function openPForms(id,info={},tab='card',rest){
    info={...info,peshitta:true,id};fmHistOpen(false,'ps:'+id,info,tab,rest);corpora.reset();
    const token=++wcToken;fmCur=null;fmTrData=null;host.$('#formsPanel').hidden=false;fmShowTab(tab);
    host.$('#fmHead').textContent=I18N.t('Lädt …');
    host.$('#wcBody').replaceChildren();host.$('#fmBody').replaceChildren();host.$('#fmConcordanceBody').replaceChildren();
    try{const model=await loadPeshittaCards();if(token!==wcToken)return;
      const out=model.render(id,{},200,host.esc,s=>I18N.t(s));if(!out)throw Error('Missing Peshitta lemma');
      fmCur={peshitta:true,lemma:'ps:'+id,id,model,filters:{...(rest?.peshFilters||{})},limit:200,lem:[out.label]};
      renderPeshitta();fmShowTab(tab);
    }catch{if(token===wcToken)host.$('#wcBody').textContent=I18N.t('Wortkarte konnte nicht geladen werden.');}
  }
  host.$('#formsPanel').addEventListener('click',e=>{
    if(!fmCur?.peshitta)return;
    const filter=e.target.closest('[data-pesh-field]'),more=e.target.closest('[data-pesh-more]'),ref=e.target.closest('[data-pesh-ref]');
    if(filter){const k=filter.dataset.peshField,v=filter.dataset.value;if(fmCur.filters[k]===v)delete fmCur.filters[k];else fmCur.filters[k]=v;fmCur.limit=200;renderPeshitta();fmHistSave();}
    if(more){fmCur.limit+=200;renderPeshitta();}
    if(ref){e.preventDefault();host.openPeshittaRef(ref.dataset.book,ref.dataset.gvt,ref.dataset.chapter,ref.dataset.verse,host.BG(e));}
  });
  let lxxP = null;
  let stemP = null;
  const loadStems = () => stemP || (stemP = lazyScript('oshb-stems.js', () => window.OSHB_STEMS).catch(() => { stemP = null; return null; }));
  let qumP = null;
  const loadQum = () => qumP || (qumP = lazyScript('qumran-lex.js', () => window.QUMRAN_LEX).catch(() => { qumP = null; return null; }));
  const loadLxx = () => lxxP || (lxxP = lazyScript('oshb-lxx.js', () => window.OSHB_LXX).catch(() => { lxxP = null; return null; }));
  function fmTabName(t) {
    return t === 'forms' || t === 'concordance' ? t : 'card';
  }
  function fmShowTab(t = fmTab) {
    fmTab = fmTabName(t);
    host.$$('#fmTabs button').forEach(b => { const on = b.dataset.t === fmTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    host.$('#wcBody').hidden = fmTab !== 'card'; host.$('#fmBody').hidden = fmTab !== 'forms';
    host.$('#fmConcordance').disabled = !fmCur?.lem?.[0];
    host.$('#fmConcordanceBody').hidden = fmTab !== 'concordance';
    corpora.render();
    const dictionaries=host.$('#wcDict');
    if(dictionaries)dictionaries.hidden=fmTab!=='card'||!fmCur;
    if(fmCur?.lem?.[0])wcDicts(wcToken);
    host.$('#wcHebrew').hidden=fmTab!=='card'||!(fmCur?.greek||fmCur?.aramHeb);
    if(fmCur?.greek)wcHeb(wcToken);
    if (fmTab === 'concordance' && !fmCur?.peshitta && !fmCur?.corpusOnly && !corpora.enabled()) wcLoadConcordance(wcConcordance?.token === wcToken ? wcConcordance.mode : fmCur?.family ? 'root' : 'lemma');
    host.hovApi && host.hovApi.hide();
    wcFindSoon();
  }
  let wcConcordance;
  async function wcLoadConcordance(mode = 'lemma') {
    const box = host.$('#fmConcordanceBody');
    const t = key => host.esc(I18N.t(key));
    const card = fmCur;
    const query = card?.lem?.[0];
    if (!query) {
      box.innerHTML = '<p class="muted">' + t('Lädt …') + '</p>';
      return;
    }
    const token = wcToken;
    if (wcConcordance?.token === token && wcConcordance.mode === mode) return;
    const exactLemma = !card.greek && !card.syriac && !card.targum ? card.lemma : '';
    const state = wcConcordance = { token, query, mode, exactLemma, results: [] };
    const active = () => token === wcToken && wcConcordance === state;
    box.innerHTML = `<div class="wcCcTools"><span class="muted" role="status">${t('Bibliothek wird durchsucht …')}</span>
      ${mode === 'lemma' ? `<button type="button" data-cc-search>${t('In der Suche öffnen')}</button>` : ''}</div>`;
    try {
      const stats = !card.greek && !card.syriac && !card.targum
        ? await host.loadPassageStats().catch(() => null) : null;
      if (!active()) return;
      const family = window.Forms.rootInfo(stats?.roots, card.lemma);
      const root = mode === 'root' && family ? (card.family?'all:':'')+card.lemma.replace(/\s+/g, '') : '';
      state.root = root;
      if (root) state.query = family.root;
      const result = await host.O.search({
        query: state.query, kinds: ['he', 'other'], concordance: true, concordanceRoot: root, concordanceLemma: exactLemma, concordancePreview: true, crossLanguage: true,
        lemma: true, limit: 12, perFile: 3,
      });
      if (!active()) return;
      if (!result || result.cancelled || result.error) throw new Error('Concordance unavailable');
      state.results = result.results;
      const summary = state.results.length
        ? t('Konkordanz-Vorschau')
        : t('Keine Belege gefunden.');
      const modes = family && !card.family ? `<div class="wcCcModes" role="group" aria-label="${t('Suchumfang')}">
        <button type="button" data-cc-mode="lemma" aria-pressed="${!root}">${t('Grundform')}</button>
        <button type="button" data-cc-mode="root" aria-pressed="${!!root}">${t('Wurzel')} <bdi lang="he">${host.esc(family.root)}</bdi></button>
        </div>` : '';
      box.innerHTML = `${modes}<div class="wcCcTools"><span role="status">${summary}${result.errors ? ' · ' + host.esc(I18N.t('{} Dateien konnten nicht gelesen werden', result.errors)) : ''}</span>
        <button type="button" data-cc-search>${t(state.results.length ? 'Weitere Belege in der Suche' : 'In der Suche öffnen')}</button></div>
        <p class="muted">${root ? t('Die Wortfamilie umfasst mehrere Lemmata mit derselben Lexikonwurzel. Unter „Grundform“ siehst du nur das ausgewählte Lemma.') : exactLemma ? host.esc(I18N.t('Belege für das ausgewählte Lemma (Strong {}).', exactLemma)) : t('Belege zur Wortform und Grundform. Gleich geschriebene Lemmata können mit erscheinen.')}</p>
        ${host.concordanceCoverageHtml(result, true)}
        ${state.results.map(wcConcordanceRow).join('')}`;
      wcFindSoon();
    } catch {
      if (!active()) return;
      box.innerHTML = `<p class="muted" role="status">${t('Die Suche ist fehlgeschlagen.')}</p><button type="button" data-cc-retry>${t('Erneut versuchen')}</button>`;
    }
  }
  function wcConcordanceRow(hit, index) {
    const esc = host.esc;
    const lang = row => row.language === 'Syriac' ? 'syr' : row.kind === 'he' ? 'he' : 'grc';
    const address = row => esc([row.title, row.where].filter(Boolean).join(' · '));
    const { before, hit: word, after } = hit.snippet;
    const lemma = window.OSHB_LEMMAS?.[hit.matchedLemmaId];
    const gloss = lemma?.[I18N.lang === 'de' ? 2 : 1] || lemma?.[1];
    const peers = (hit.parallels || []).map((peer, i) => `<button type="button" data-cc-hit="${index}" data-cc-peer="${i}" class="wcCcPeer">
      <bdi lang="${lang(peer)}">${esc(peer.snippet.hit)}</bdi><small>${address(peer)} · ${esc(peer.analysisSource)}</small></button>`).join('');
    return `<article class="wcCcHit"><button type="button" data-cc-hit="${index}">
      <span>${address(hit)}</span>${hit.matchedLemma ? ` · <bdi lang="he">${esc(hit.matchedLemma)}</bdi>${gloss ? ' · ' + esc(gloss) : ''}` : ''}<small>${esc([hit.versionTitle, I18N.t(hit.basis === 'root' ? 'Wurzel' : hit.basis === 'lemma' ? 'Grundform' : 'Wortform'), hit.analysisSource && I18N.t(hit.analysisSource), hit.analysisReference].filter(Boolean).join(' · '))}</small>
      <span class="ccContext" dir="auto" lang="${lang(hit)}">${esc(before)}<mark>${esc(word)}</mark>${esc(after)}</span>
      </button>${peers ? '<div class="wcCcPeers">' + peers + '</div>' : ''}</article>`;
  }
  let syCardsP=null;
  function loadSyriacCards(){return syCardsP||(syCardsP=Promise.all([lazyScript('syriac-cards.js',()=>window.SyriacCards),lazyScript('sedra-data.js',()=>window.SEDRA_DATA)]).then(([api,data])=>api.create(data)).catch(e=>{syCardsP=null;throw e;}));}
  async function canOpenCard(kind,key){
    try{
      if(kind==='syriac')return (await loadSyriacCards()).lookup(key).length>0;
      if(kind==='hebrew')return !!window.Forms.model(await loadForms(),key)?.total;
      if(kind==='greek')return !!window.GMorph.model(await host.loadGM(),key)?.total;
      if(kind==='targum')return !!window.TargumForms.model(await loadTForms(),key)?.total;
    }catch{}return false;
  }
  async function openTextCard(word,current=()=>true){
    if(/[\u0710-\u072f]/u.test(word)&&await canOpenCard('syriac',word)&&current()){openSForms(word);return true;}
    if(/[\u05d0-\u05ea]/u.test(word)){const ids=host.lemIdsFor(word)||[];if(ids.length===1&&await canOpenCard('hebrew',ids[0])&&current()){openForms(ids[0],{word},'card');return true;}}
    if(/[\u0370-\u03ff\u1f00-\u1fff]/u.test(word)){try{const D=await host.loadGM(),ids=window.GMorph.dictionaryLemmas(D,word);if(ids.length===1&&await canOpenCard('greek',ids[0])&&current()){openGForms(ids[0],null,'card');return true;}}catch{}}
    return false;
  }
  async function openSForms(query,info={},tab='card',rest){
    info={...info,syriac:true,query};
    const key='sy:'+(info.id||query);
    fmHistOpen(false,key,info,tab,rest);corpora.reset();
    const token=++wcToken,p=host.$('#formsPanel');fmCur=null;fmTrData=null;fmRest=null;
    p.hidden=false;fmShowTab(tab);host.$('#fmHead').textContent=query;
    host.$('#wcBody').innerHTML=host.$('#fmBody').innerHTML=`<p class="muted">${host.esc(I18N.t('Lädt …'))}</p>`;
    try{
      const model=await loadSyriacCards();if(token!==wcToken||p.hidden)return;
      const ids=model.lookup(query),id=info.id&&window.SEDRA_DATA.lexemes[info.id]?String(info.id):ids.length===1?ids[0]:null;
      const out=model.render(id,query,host.esc,s=>I18N.t(s));
      fmCur={syriac:true,greek:false,lemma:key,lem:[query],model,id,query};
      fmShowTab();
      host.$('#fmHead').innerHTML=out.head+`<button type="button" class="wdict" data-q="${host.esc(query)}"${id?` data-sedra-id="${id}"`:''}>${host.esc(I18N.t('Im Wörterbuch nachschlagen'))}</button>`;
      host.$('#wcBody').innerHTML=(info.apparatusSource?`<p class="sc-apparatus-source muted"><bdi lang="syr" dir="rtl">${host.esc(info.apparatusSource.form)}</bdi> · ${host.esc(I18N.t('Peschitta-Zählung'))}: ${host.esc(info.apparatusSource.book)} ${host.esc(info.apparatusSource.ref)}${info.apparatusSource.ref!==info.apparatusSource.mtRef?' · '+host.esc(I18N.t('MT-Zählung'))+': '+host.esc(info.apparatusSource.mtRef):''}</p>`:'')+out.card;host.$('#fmBody').innerHTML=out.forms;
      host.$('#wcBody').insertAdjacentHTML('beforeend',`<section class="wcSec" id="wcSyriacMentions"><h4>${host.esc(I18N.t('Syrische Belege in anderen Wörterbüchern'))}</h4><p class="muted">${host.esc(I18N.t('Lädt …'))}</p></section>`);
      wcSyriacMentions(token);
      wcDicts(token);
      if(rest)fmRestBase(rest);else p.scrollTop=0;
    }catch{if(token===wcToken)host.$('#wcBody').innerHTML=host.$('#fmBody').innerHTML=`<p class="muted">${host.esc(I18N.t('SEDRA konnte nicht geladen werden.'))}</p>`;}
  }
  function homonymEntries(D,ids){
    const lemmas=window.OSHB_LEMMAS||{};
    return (ids||[]).map(id=>{
      const model=window.Forms.model(D,id);
      return {id,lem:lemmas[id],model,total:model?.total||0};
    }).filter(e=>e.lem&&e.total).sort((a,b)=>b.total-a.total||a.id.localeCompare(b.id));
  }
  function fmHomonyms(D,lemma,members){
    const ids=members?.map(member=>member.lemma)||host.lemIdsFor(window.OSHB_LEMMAS?.[lemma]?.[0]||'');
    const entries=homonymEntries(D,ids);
    if(entries.length<2)return '';
    const gl=e=>usualOf(e.id)||(I18N.lang==='de'&&e.lem[2]?e.lem[2]:e.lem[1]),dup=new Set(entries.map(gl).filter((g,i,a)=>a.indexOf(g)!==i));
    const n=entries.length-1;
    return `${members?'<span':'<details'} class="fmHomonyms" role="group" aria-label="${host.esc(I18N.t(members ? 'Wurzel' : 'Einträge mit denselben Konsonanten:'))}">${members?'':`<summary>${host.esc(n===1?I18N.t('1 gleich geschriebenes Wort'):I18N.t('{} gleich geschriebene Wörter',n))}</summary>`}${entries.map(e=>`<button type="button" class="wcTrHm${e.id===lemma&&!members?' on':''}" data-lem="${host.esc(e.id)}" aria-pressed="${e.id===lemma&&!members}" title="${host.esc(I18N.t('Lexikoneintrag wechseln: {} Belege im Tanach, Strong {}.',e.total,e.id))}"><bdi class="fmLemma" lang="he" dir="rtl">${host.esc(e.lem[0])}</bdi> ${host.esc(gl(e))}${dup.has(gl(e))?` <small class="fmHmId">${host.esc(/\+$/.test(e.id)?I18N.t('als Teil eines Namens'):entries.filter(x=>gl(x)===gl(e)&&!/\+$/.test(x.id)).length>1?e.id:'')}</small>`:''} <small>${e.total}</small></button>`).join('')}${members?'</span>':'</details>'}`;
  }
  // Wortkarte eines Eigennamens: feste Plätze in der Reihenfolge der Leserfragen (Wer? – Ort – Bedeutung – Fundstücke – Vorkommen),
  // damit die nachgeladenen Abschnitte nicht nach Ladezeit durcheinander stehen
  function wcSlot(card, name, sec) {
    const slot = card.querySelector(`[data-slot="${name}"]`);
    if (slot) { slot.replaceChildren(sec); return; }
    const after = card.querySelector('.wcSec'); after ? after.after(sec) : card.append(sec);
  }
  const wcGloss = g => String(g || '').replace(/\.\s+(Vergleiche|Siehe auch|Compare|See also)\b.*$/, '').trim();
  const WC_POS = { V: 'Verb', N: 'Substantiv', A: 'Adjektiv', Np: 'Eigenname', D: 'Adverb', P: 'Pronomen', R: 'Präposition', C: 'Konjunktion', T: 'Partikel' };
  // Eigenname: ohne Grammatikfilter; „Eigenname“ mit 👤 (Person) oder 📍 (Ort) steht neben dem Namen und öffnet die Liste aller Eigennamen (library-namen.js)
  const isName = (id, family) => !family && window.LibraryNamen.istName(id);
  const wcArt = sym => {
    const head = host.$('#fmHead'); if (sym == null) { head.querySelector('#fmArt')?.remove(); return; }
    let el = head.querySelector('#fmArt');
    if (!el) {
      el = document.createElement('button'); el.type = 'button'; el.id = 'fmArt'; el.title = I18N.t('Alle Eigennamen auflisten');
      el.onclick = () => host.openNamen(fmCur?.lemma, /👤/.test(el.textContent) ? 'person' : /📍/.test(el.textContent) ? 'ort' : '');
      (head.querySelector('.wcDeut') || head.querySelector('.fmUsual') || head.querySelector('.fmGloss'))?.after(el);
    }
    el.textContent = (sym ? sym + ' ' : '') + I18N.t('Eigenname');
  };
  const wcPos = id => { const p = (window.OSHB_LEMMA_POS || {})[id]; return p && WC_POS[p[0]] ? I18N.t(WC_POS[p[0]]) : ''; };
  async function openForms(lemma, info, tab, rest) { // rest: Verlaufseintrag, dessen Zustand wiederhergestellt wird (Zurück/Vor)
    fmHistOpen(false, lemma, info, tab, rest);corpora.reset();
    const p = host.$('#formsPanel'), body = host.$('#fmBody'), card = host.$('#wcBody'), LEM = window.OSHB_LEMMAS || {}, lem = LEM[lemma];
    const token = ++wcToken; wcArt(null);
    fmRest = rest ? { h: rest, token } : null;
    p.hidden = false; fmCur = null; fmTrData = null; fmShowTab(tab || 'card');
    host.$('#fmHead').innerHTML = lem ? `<span class="fmLem" dir="rtl" lang="he">${host.esc(lem[0])}</span>${headGloss(lemma, lem)}` : '';
    if (!window.LEMMA_DE && I18N.lang === 'de') lazyScript('lemma-de.js', () => window.LEMMA_DE).then(() => { const g = host.$('#fmHead .fmGloss'); if (g && token === wcToken && !fmCur?.family && !rest?.family && usualOf(lemma) && !host.$('#fmHead .fmUsual')) g.outerHTML = headGloss(lemma, lem); }).catch(() => {});
    body.innerHTML = card.innerHTML = `<p class="muted">${host.esc(I18N.t('Lädt …'))}</p>`;
    let D = null;
    try { D = await loadForms(); } catch { /* unten gemeldet */ }
    if (token !== wcToken) return;
    let family;
    if (rest?.family && D) {
      const roots = (await host.loadPassageStats().catch(() => null))?.roots;
      if (token !== wcToken) return;
      const selected = window.Forms.rootInfo(roots, lemma);
      if (selected) {
        const ids = window.Forms.rootEntries(D, roots).filter(([, r]) => r.root === selected.root && r.lang === selected.lang).map(([id]) => id);
        family = { root: selected.root, ids };
      }
    }
    const mdl = D && (family ? window.Forms.familyModel(D, family.ids, s => I18N.t(s))
      : window.Forms.model(D, lemma, s => I18N.t(s)));
    if (!mdl) { body.innerHTML = card.innerHTML = `<p class="muted">${host.esc(I18N.t('Zu diesem Wort sind keine Formen verzeichnet.'))}</p>`; return; }
    fmCur = { D, mdl, lemma, lem, family, F: window.Forms, place: info?.place };
    if (family) host.$('#fmHead').innerHTML = `<span class="fmLem" dir="rtl" lang="he">${host.esc(family.root)}</span><span class="fmGloss">${host.esc(I18N.t('Wurzel'))}</span>`;
    corpora.attach({D,mdl,F:window.Forms,head:lem?.[0]||lemma,heads:family?mdl.members.map(m=>(window.OSHB_LEMMAS[m.lemma]||[])[0]).filter(Boolean):null,greek:false,name:isName(lemma,family),restore:rest?.corpus},()=>token===wcToken);
    fmShowTab();
    (host.$('#fmHead .fmUsual') || host.$('#fmHead .fmGloss'))?.insertAdjacentHTML('afterend',fmHomonyms(D,lemma,mdl.members));
    const name = isName(lemma, family); if (name) wcArt('');
    const cur = info && info.m ? window.Forms.analyze(info.word, info.m, info.l) : null;
    host.$('#fmHead').insertAdjacentHTML('beforeend', `<span class="fmCnt"${family ? '' : ` title="${host.esc(I18N.t('Formen: verschiedene Schreibungen des Wortes im Text, mit Vokalen, Vorsilben und Endungen gezählt'))}"`}>${!family && !name && wcPos(lemma) ? `<b class="fmPos">${host.esc(wcPos(lemma))}</b> · ` : ''}${host.esc(family ? I18N.t('{} Belege im Tanach · {} Lemmata', wcNum(mdl.total), wcNum(mdl.members.length)) : name ? '' /* steht schon bei „Vorkommen“ */ : (window.Forms.topForms(mdl, 0).kinds > 1 ? I18N.t('{} Belege im Tanach · {} verschiedene Formen', wcNum(mdl.total), wcNum(window.Forms.topForms(mdl, 0).kinds)) : wcZahl(mdl.total, '1 Beleg im Tanach', '{} Belege im Tanach')))}</span>`);
    if (!family) registerRow({ lemma }, token);
    if (!family && window.LibraryThings) window.LibraryThings.categoriesOf(lemma).then(cats => { // SDBH-Kategorie neben der Wortart
      const cnt = host.$('#fmHead .fmCnt'); if (token !== wcToken || !cats.length || !cnt || cnt.querySelector('.fmCat')) return;
      const html = cats.map(c => `<button type="button" class="fmCat" data-code="${host.esc(c.code)}" title="${host.esc(I18N.t('Alle Wörter dieser Kategorie im Tanach') + ' · SDBH: ' + c.en + ' · ' + I18N.t('{} von {} Belegen', wcNum(c.n), wcNum(c.total)))}">${host.esc(c.top)}${c.fine ? ' › ' + host.esc(c.fine) : ''}</button>`).join(' / ');
      const pos = cnt.querySelector('.fmPos'); if (pos) pos.insertAdjacentHTML('afterend', ' · ' + html); else cnt.insertAdjacentHTML('afterbegin', html + (name ? '' : ' · '));
      for (const b of cnt.querySelectorAll('.fmCat')) b.addEventListener('click', () => host.openThings?.(b.dataset.code));
    }).catch(() => {});
    // Löw (nur bei Pflanzen) und Krauss auch an der Tanach-Wortkarte, nach den Registern zur Mischna (gleiche Punktierung)
    if (!family && window.LibraryThings?.sachInfo) window.LibraryThings.sachInfo(lemma).then(info => {
      const hd = host.$('#fmHead'); if (token !== wcToken || !info || !hd || hd.querySelector('.fmCats') || (!info.loew && !info.krauss)) return;
      const e = host.esc, ref = (x, label) => `<button type="button" class="fmCat fmCatBook" data-sref="${e(x[1])}" title="${e(x[0])}">${e(label || x[0])}</button>`, parts = [];
      if (info.loew) parts.push(`<span class="fmCatSrc">Löw:</span> ` + info.loew.slice(0, 2).map(x => ref(x)).join(' / '));
      if (info.krauss) parts.push(`<span class="fmCatSrc" title="${e(I18N.t('Stellen, an denen Krauss das Wort in der Talmudischen Archäologie bespricht (Wortregister) – keine Sachkategorie'))}">${e(I18N.t('besprochen bei Krauss'))}:</span> ` + info.krauss.slice(0, 2).map(x => ref(x, x[0].split(' › ').pop())).join(' / '));
      hd.insertAdjacentHTML('beforeend', `<span class="fmCats">${parts.join(' · ')}</span>`);
      for (const b of hd.querySelectorAll('.fmCats .fmCat')) b.addEventListener('click', () => host.jumpTo(b.dataset.sref));
    }).catch(() => {});
    const ST = await loadStems(); if (token !== wcToken) return;
    const gloss = (sk, id = lemma) => { const g = ST && ST[id] && ST[id][sk]; return g ? { text: I18N.lang === 'de' ? g[0] : g[1], u: !!g[2] } : null; };
    body.innerHTML = window.Forms.render(mdl, { esc: host.esc, t: s => I18N.t(s), current: family && cur ? { ...cur, lemma } : cur, gloss, lemmaLabel: wcLemmaLabel });
    wcRender(token, cur);
    // Personenname auf Fundstücken der Eisenzeit II (onomasticon.net), unter der Verteilung
    if (!family && lem && window.LibraryOnomasticon) { onoma ||= window.LibraryOnomasticon.create(host); onoma.dahpn(lem[0], lem[1]).then(d => { const head = host.$('#fmHead'), g = head.querySelector('.fmUsual') || head.querySelector('.fmGloss') || head.querySelector('.fmLem'); if (!d || token !== wcToken || !g || head.querySelector('.wcDeut')) return; g.after(d.zeile); if (d.grund) (head.querySelector('#fmArt') || d.zeile).after(d.grund); }); onoma.section(lem[0], lem[1]).then(sec => { if (sec && token === wcToken) wcSlot(card, 'onoma', sec); }); }
    // Ort dieses Namens (Karte, OpenBible): Ereignisse am Ort aus der Gliederung und Orte in der Nähe
    const ortZeigen = places => {
      if (places.length) {
        if (isName(lemma) && !/👤/.test(host.$('#fmArt')?.textContent || '')) wcArt('📍');
        const sec = document.createElement('section'); sec.className = 'wcSec plSec';
        const render = () => {
          sec.innerHTML = places.map(i => {
            const P = window.__mapPlace(i), near = window.__mapNearby(i, 8);
            return `<h4>📍 ${host.esc(I18N.t('Ort'))}: ${host.esc(P.name)} <small>${host.esc([P.type, ...wcPlaceCounts(P)].filter(Boolean).join(' · '))}</small> <button type="button" class="plMap" data-pl="${i}">🗺 ${host.esc(I18N.t('Auf der Karte zeigen'))}</button></h4>`
              + ((acts => acts.length ? `<div class="sub plActs">${acts.map((a, n) => `<button type="button" class="plAct" data-pa="${i}:${n}" title="${host.esc(a.title)}">${host.esc(a.label)}</button>`).join(' ')}</div>` : '')(window.__placeActs ? window.__placeActs(i, { card: false }) : []))
              + `<div class="plEv">${window.__mapEvents(i, () => { if (sec.isConnected) render(); }) || ''}</div>`
              + (near.length ? `<div class="sub"><b>${host.esc(I18N.t('In der Nähe'))}</b></div><div class="plNear">${near.map(q => `<button type="button" class="plNb" data-pl="${q.i}" title="${host.esc([q.type, I18N.t(q.n === 1 ? '1 Stelle' : '{} Stellen', q.n)].filter(Boolean).join(' · '))}">${host.esc(q.name)}${q.he ? ` <bdi lang="he" dir="rtl">${host.esc(q.he.split(/[,;(]/)[0])}</bdi>` : ''} <small class="muted">${Math.round(q.km)} km</small></button>`).join('')}</div>` : '');
          }).join('');
        };
        render(); for (const i of places) window.__placeActsBereit?.(i)?.then(() => { if (sec.isConnected) render(); });
        sec.addEventListener('click', e => {
          const pa = e.target.closest('[data-pa]'); if (pa) { const [pi, n] = pa.dataset.pa.split(':').map(Number); window.__placeActs(pi, { card: false })[n]?.run(); return; }
          const m = e.target.closest('[data-pl]'); if (m) { (window.__mapShowPlace || window.__mapQGo)(+m.dataset.pl); return; }
          const all = e.target.closest('.evall[data-refs]'); if (all) { e.preventDefault(); host.jumpTo(all.dataset.refs, false); return; }
          const ev = e.target.closest('.olr.ev[data-ref]'); if (ev) host.jumpTo(ev.dataset.ref, false);
        });
        wcSlot(card, 'place', sec);
      }
    };
    if (!family && lem && window.__mapPlacesForHe && /^[A-ZÄÖÜ]/.test(lem[1] || '')) {
      const places = window.__mapPlacesForHe(lem[0]).slice(0, 2);
      if (places.length) ortZeigen(places);
      else window.LibraryThings?.categoriesOf(String(lemma).replace(/\+$/, '')).then(cats => { // nur als Teil eines Ortsnamens belegt (Paddan in Paddan Aram): der eine Ort, der damit beginnt
        const teil = token === wcToken && cats.some(c => /^003001(008|010|015)/.test(c.code)) ? window.__mapPlacesForHe(lem[0], true) : []; if (teil.length === 1) ortZeigen(teil);
      }).catch(() => {});
    }
    // Person(en) dieses Namens mit Verwandten und Stellen (STEPBible TIPNR); die der angeklickten Stelle zuerst
    if (!family && lem && window.LibraryPersons && /^[A-ZÄÖÜ]/.test(lem[1] || '')) window.LibraryPersons.section(lemma, info?.place, { esc: host.esc, jumpTo: r => host.jumpTo(r, false), books: new Set((fmCur.D.books || []).map(b => b[0])), filter: (set, label, platz, who) => wcPersonFilter(set, label, platz, who), who: info?.who }).then(r => {
      if (!r || token !== wcToken) return;
      if (isName(lemma)) wcArt(r.ort ? '📍' : '👤'); host.$('#fmHead').append(r.kopf); // die gemeinte Person gleich unter dem Namen
      if (r.sec) wcSlot(card, 'person', r.sec);
      // ausdrücklich diese Person gewählt (↗, Verwandte, Suche): Verteilung und Stellen nur für sie, ✕ zeigt wieder alle; mit ← → wie verlassen
      const wen = rest && 'ps' in rest ? rest.ps : info?.who; if (wen == null || fmCur.psFilter) return;
      (r.kopf.querySelector(`.psFilter[data-ps-i="${+wen}"]`) || r.sec?.querySelector(`.psOther[data-ps-i="${+wen}"] > summary`))?.click();
      if (rest && rest.book !== '*') wcBookRefs(rest.book || null);
    });
    // Satzrolle (MACULA) und Redeebene (BHSA) des angeklickten Wortes oben in der Wortkarte
    info?.syntax?.then(context => {
      if (family || !context || token !== wcToken || isName(lemma)) return; // Eigennamen: ohne Grammatik (steht im Wortfenster)
      const sx = host.syntaxSection(context); if (sx) card.prepend(sx);
    });
    fmTrInit(token);
    p.scrollTop = 0;
    if (rest) fmRestBase(rest);
    else if (fmTab === 'forms') { const c = body.querySelector('.fmF.cur'); if (c) c.scrollIntoView({ block: 'center' }); }
  }
  // Paradigmen: unter jeder Form die Wiedergabe der gewählten Fassung (Zunz, Breuer …, Septuaginta, Targumim).
  // Deutsche Fassungen: gezählt an den Stellen genau dieser Form (interlin-ren.js, „Paradigma“ – Schlüssel und Form wie forms.js);
  // erst die Wiedergabe ohne Bindewort („und“, „da“, „so“ stehen für das ו und erscheinen grau), bei Gleichstand die Grundform statt einer Zufallsform,
  // bei schwacher Mehrheit (< 40 %) der Anteil dazu; die graue Zeile darunter nennt die Verteilung. Klick auf die Wiedergabe: alle Wiedergaben und Stellen.
  // Septuaginta/Targumim: häufigstes Lemma in den Versen der Form (über die Bestimmung zugeordnet).
  // fmTrPick: „aus“ oder die hier selbst angeklickte Fassung; ohne eigene Wahl gilt die Übersetzung im Lesetext (wcDefaultSource)
  const wcTrStored = () => { try { return localStorage.getItem('wcTrSrc') || null; } catch { return null; } };
  let fmTrData = null, fmTrPick = wcTrStored(); try { if (localStorage.getItem('fmTrSrc') === 'off') fmTrPick = 'off'; } catch { /* egal */ }
  function fmTrSelect(k) {
    fmTrPick=k;
    try { localStorage.setItem('fmTrSrc',k); if(k!=='off')localStorage.setItem('wcTrSrc',k); } catch { /* egal */ }
    fmTrApply();
  }
  function followText() { // andere Übersetzung im Lesetext gewählt: eine offene Karte geht mit
    const S = wcTrLive(); if (fmTrPick !== 'off') fmTrPick = null;
    if (S) { const k = wcDefaultSource(S.keys); if (k !== S.cur) { S.cur = k; S.cmp = null; S.open = null; S.same = null; S.sameLimits = {}; S.allRows = false; S.refLim = 12; wcTrRender(); } }
    fmTrApply();
  }
  async function fmTrInit(token) {
    const body = host.$('#fmBody'), lemma = fmCur && fmCur.lemma; if (!lemma) return;
    const S = await wcScopeSources(fmCur); if (token !== wcToken || !fmCur) return;
    fmTrData = S; body.querySelectorAll('.fmTrBar').forEach(x => x.remove());
    if (!S.keys.length) return;
    const bar = document.createElement('div'); bar.className = 'fmTrBar';
    body.prepend(bar); fmTrApply();
  }
  const fmTrCur = () => { const S = fmTrData; return !S ? 'off' : S.keys.includes(fmTrPick) ? fmTrPick : fmTrPick === 'off' ? 'off' : wcDefaultSource(S.keys); };
  const fmTrLab = (D, g) => { const L = D.labels[g]; return !L || L.other ? I18N.t('Andere') : L.forms[0]; };
  // Wiedergaben einer Form (Chip der Tabelle) in einer deutschen Fassung: { n, k, cores: [{ t, c, g, cj, cjn }], groups: [[g, n]], col }
  function fmTrEntryDe(ch, D) {
    const forms = fmCur.mdl.forms, cm = new Map(), gm = new Map(); let n = 0, k = 0, col = null, parts = 0;
    for (const i of String(ch.dataset.i).split(',')) {
      const f = forms[+i], e = f && (D.para[f.key] || {})[(f.pre ? '-' : f.waw ? '+' : '') + f.f]; if (!e) continue;
      const E = typeof e[0] === 'string' ? [1, 1, [[e[0], 1, e[1], e[2] || '', e[2] ? 1 : 0]]] : e; // Einzelbeleg kurz: [Wiedergabe, Gruppe, Bindewort?]
      parts++; n += E[0]; k += E[1]; col = parts === 1 ? E[4] || null : null;
      E[2].forEach(([t, c, g, cj, cjn]) => {
        const x = cm.get(t); cj = cj || ''; cjn = cjn || 0;
        if (!x) cm.set(t, { t, c, g, cj, cjn }); else { x.c += c; if (x.cj === cj) x.cjn += cjn; else if (cjn > x.cjn) { x.cj = cj; x.cjn = cjn; } }
      });
      (E[3] || E[2].map(x => [x[2], x[1]])).forEach(([g, m]) => gm.set(g, (gm.get(g) || 0) + m));
    }
    if (!n) return null;
    return { n, k: parts === 1 ? k : Math.max(cm.size, k), cores: [...cm.values()].sort((a, b) => b.c - a.c), groups: [...gm].sort((a, b) => b[1] - a[1]), col, de: true };
  }
  const fmTrPct = (c, n) => { const p = c / n * 100; return (p < 1 ? '< 1' : String(Math.round(p))) + ' %'; };
  // Wiedergabe mit grau abgesetztem Bindewort (steht für das ו), wenn es bei mindestens der Hälfte der Stellen steht
  const fmTrV = x => (x.cj && x.cjn * 2 >= x.c ? `<span class="cj">${host.esc(x.cj)}</span> ` : '') + `<bdi>${host.esc(x.t)}</bdi>`;
  // die beiden Zeilen unter der Form: [Hauptzeile, graue Zeile mit der Verteilung, Tooltip]
  function fmTrLines(E, D, name) {
    const cs = E.cores, top = cs[0], pc = c => `<small>${fmTrPct(c, E.n)}</small>`, lab = g => fmTrLab(D, g);
    const gl = E.groups.slice(0, 3).map(([g, m]) => `<bdi>${host.esc(lab(g))}</bdi> ${pc(m)}`).join(' · ');
    const tip = name + ': ' + E.groups.slice(0, 4).map(([g, m]) => lab(g) + ' ' + fmTrPct(m, E.n)).join(' · ') + (E.de ? ' – ' + I18N.t('Klick: alle Wiedergaben und Stellen') : '');
    if (E.k < 2 || cs.length < 2) return [fmTrV(top), '', tip];
    const tied = cs.filter(x => x.c === top.c);
    let l1, l2;
    if (tied.length > 1) { // Gleichstand: keine Zufallsform, sondern die Grundform(en) – die Formen selbst stehen darunter
      const gs = [...new Set(tied.map(x => x.g))];
      l1 = `<i class="gf">${gs.slice(0, 2).map(g => `<bdi>${host.esc(lab(g))}</bdi>`).join(' / ')}${gs.length > 2 ? ' …' : ''}</i> <small>${host.esc(I18N.t('{} versch.', wcNum(E.k)))}</small>`;
      l2 = E.de ? tied.slice(0, 3).map(fmTrV).join(' · ') + (E.k > 3 ? ' …' : '') : '';
      if (!E.de) {
        l1 = tied.slice(0, 2).map(x => `${fmTrV(x)} ${pc(x.c)}`).join(' · ');
        l2 = cs.slice(2, 4).map(x => `${fmTrV(x)} ${pc(x.c)}`).join(' · ') + (E.k > 4 ? ' …' : '');
      }
    } else if (top.c / E.n < 0.4) { // schwache Mehrheit: Anteil dazu, die zweite Wiedergabe nur, wenn sie für sich steht
      const two = cs[1] && (!cs[2] || cs[1].c > cs[2].c);
      l1 = `${fmTrV(top)} ${pc(top.c)}` + (two ? ` · ${fmTrV(cs[1])} ${pc(cs[1].c)}` : ' …');
      l2 = E.de ? gl + (E.groups.length === 1 ? ` · ${host.esc(I18N.t('{} versch.', wcNum(E.k)))}` : '') : cs.slice(two ? 2 : 1, two ? 4 : 3).map(x => `${fmTrV(x)} ${pc(x.c)}`).join(' · ');
    } else {
      l1 = fmTrV(top);
      l2 = pc(top.c) + cs.slice(1, 3).map(x => ` · ${fmTrV(x)} ${pc(x.c)}`).join('') + (E.k > 3 ? ' …' : '');
    }
    if (E.col) l2 = fmTrCol(E.col, E.n); // Formel: woran die häufigste Wiedergabe hängt (כֹּה אָמַר „so spricht …“)
    return [l1, l2, tip];
  }
  // Kollokation [Wort davor, Stellen danach, [Wiedergabe, n], [[Wiedergabe sonst, n] …]] -> „nach כֹּה (67 %): spricht 95 % · sonst: spricht 35 %, sprach 15 %“
  function fmTrCol(col, n) {
    const [w, pn, [cin, nin], out] = col, on = n - pn;
    return `${host.esc(I18N.t('nach'))} <bdi lang="he" class="cw">${host.esc(w)}</bdi> <small>(${fmTrPct(pn, n)})</small>: <bdi>${host.esc(cin)}</bdi> <small>${fmTrPct(nin, pn)}</small> · ${host.esc(I18N.t('sonst'))}: ${out.map(([t, m]) => `<bdi>${host.esc(t)}</bdi> <small>${fmTrPct(m, on)}</small>`).join(', ')}`;
  }
  // Auswahl der Fassung (Überblick und Formentabellen): ein Knopf mit der gewählten Fassung, dahinter eine Liste wie bei „Versionen“ – nach Sprache gruppiert, mit Bild, Belegzahl und „Vergleichen“
  // o: cur, cmp (zweite Fassung), attr ('src' | 'fsrc'), vgl (Vergleichen anbieten), aus (Zeile „aus“)
  // S.cmp: die Fassungen neben der ersten, mit „+“ verbunden (so steht es auch im Verlauf und im geteilten Link); höchstens fünf zusammen
  const WC_CMP_MAX = 5, wcCmpL = (S, cmp = S.cmp) => [...new Set(String(cmp || '').split('+'))].filter(k => k && k !== S.cur && S.src[k]).slice(0, WC_CMP_MAX - 1);
  const wcQGrp = k => k === 'JPS1985' ? 'en' : WC_TR_DE.has(k) ? 'de' : 'other';
  function wcQuellen(S, o) {
    const cmps = o.cmps || [], e = host.esc, t = I18N.t.bind(I18N), maxTot = Math.max(...S.keys.map(k => S.src[k].total)), nm = k => e(t(WC_TR_LABEL[k])), id = 'wcQ-' + o.attr;
    const pic = k => wcTrPic(k) || '<span class="wcTrPic leer" aria-hidden="true"></span>';
    const zeile = k => { const n = S.src[k].total, few = n < 5 || n < maxTot * 0.05;
      return `<div class="wcQR${k === o.cur ? ' on' : ''}${cmps.includes(k) ? ' cmp' : ''}"><button type="button" class="wcTrSrc${k === o.cur ? ' on' : ''}${cmps.includes(k) ? ' cmp' : ''}" data-${o.attr}="${k}" aria-pressed="${k === o.cur}"><i class="pkt" aria-hidden="true"></i>${pic(k)}<span class="vt"><span class="vn" dir="auto">${nm(k)}</span><small>${e(t('{} Belege', wcNum(n)))}${few ? ' · ' + e(t('nur wenige Belege für dieses Wort')) : ''}</small></span></button>${o.vgl && k !== o.cur && S.keys.length > 1 ? `<button type="button" class="wcTrCmpB${cmps.includes(k) ? ' on' : ''}" data-cmp="${k}" aria-pressed="${cmps.includes(k)}" title="${e(cmps.includes(k) ? t('Aus dem Vergleich nehmen') : t('Bis zu fünf Quellen vergleichen – auch mit {}-Klick auf weitere Quellen', (window.platform && window.platform.mod) || 'Strg'))}"><span aria-hidden="true">⇄</span> ${e(t('Vergleichen'))}</button>` : ''}</div>`; };
    const liste = [['en', 'Englisch'], ['de', 'Deutsch'], ['other', 'Textzeugen & weitere Sprachen']].map(([g, n]) => { const ks = S.keys.filter(k => wcQGrp(k) === g); return ks.length ? `<div class="vgrp">${e(t(n))}</div>${ks.map(zeile).join('')}` : ''; }).join('');
    const aus = o.aus ? `<div class="wcQR${o.cur === 'off' ? ' on' : ''}"><button type="button" class="wcTrSrc${o.cur === 'off' ? ' on' : ''}" data-${o.attr}="off" aria-pressed="${o.cur === 'off'}"><i class="pkt" aria-hidden="true"></i><span class="vt"><span class="vn">${e(t('aus'))}</span></span></button></div>` : '';
    const wahl = o.cur === 'off' ? `<span class="vn">${e(t('aus'))}</span>` : `${wcTrPic(o.cur)}<span class="vn">${nm(o.cur)}</span> <small>${wcNum(S.src[o.cur].total)}</small>`;
    return `<button type="button" class="wcQB" popovertarget="${id}" aria-haspopup="true" title="${e(t('Fassung wählen'))}">${wahl}${cmps.map(k => `<span class="x" aria-hidden="true">⇄</span>${wcTrPic(k)}<span class="vn">${nm(k)}</span> <small>${wcNum(S.src[k].total)}</small>`).join('')}<span class="chev" aria-hidden="true">▾</span></button><div class="wcQ" id="${id}" popover>${aus}${liste}</div>`;
  }
  const wcQOffen = () => document.querySelector('.wcQ:popover-open');
  function wcQPlatz(L) {
    const b = L && document.querySelector(`[popovertarget="${L.id}"]`); if (!b) return; const r = b.getBoundingClientRect(), unten = innerHeight - r.bottom - 18, oben = r.top - 18, auf = unten < 260 && oben > unten, w = Math.min(520, innerWidth - 24);
    Object.assign(L.style, { width: w + 'px', left: Math.max(12, Math.min(I18N.lang === 'he' ? r.right - w : r.left, innerWidth - w - 12)) + 'px', maxHeight: Math.max(160, auf ? oben : unten) + 'px', top: auf ? 'auto' : r.bottom + 6 + 'px', bottom: auf ? innerHeight - r.top + 6 + 'px' : 'auto' });
  }
  document.addEventListener('toggle', e => {
    const L = e.target; if (!L.classList?.contains('wcQ') || e.newState !== 'open') return; wcQPlatz(L);
    const S = L.id === 'wcQ-src' && wcTrState; // Vergleichen geht nur, wo alle gewählten Fassungen dieselben Verse belegen
    if (S) { const da = wcCmpL(S), mit = [S.cur, ...da].map(k => I18N.t(WC_TR_LABEL[k])).join(', '); for (const b of L.querySelectorAll('.wcTrCmpB')) { if (da.includes(b.dataset.cmp)) continue; const voll = da.length >= WC_CMP_MAX - 1, n = voll ? 0 : wcTrCommon(S, [S.cur, ...da, b.dataset.cmp]); b.disabled = !n; b.title = voll ? I18N.t('Höchstens fünf Quellen') : n ? I18N.t('{} gemeinsame Verse mit {}', wcNum(n), mit) : I18N.t('Keine gemeinsamen Verse mit {}', mit); } }
    L.querySelector('.wcQR.on')?.scrollIntoView({ block: 'nearest' });
  }, true);
  for (const ev of ['scroll', 'resize']) window.addEventListener(ev, e => { const L = wcQOffen(); if (L && !(e.target instanceof Node && L.contains(e.target))) wcQPlatz(L); }, true);
  window.addEventListener('keydown', e => { const L = e.key === 'Escape' && wcQOffen(); if (!L) return; e.preventDefault(); e.stopImmediatePropagation(); L.hidePopover(); document.querySelector(`[popovertarget="${L.id}"]`)?.focus(); }, true); // Esc schließt nur die Liste, nicht die Wortkarte
  function fmTrApply() {
    const body = host.$('#fmBody'), S = fmTrData, bar = body.querySelector('.fmTrBar'); if (!S || !bar || !fmCur) return;
    const cur = fmTrCur();
    bar.innerHTML = `<span class="muted">${host.esc(I18N.t('Übersetzung unter den Formen:'))}</span>${wcQuellen(S, { cur, attr: 'fsrc', aus: true })}${cur !== 'off' && (S.src[cur].para || S.src[cur].lang === 'de') ? `<span class="fmTrN muted" dir="auto">${host.esc(I18N.t('Wort für Wort zugeordnet: Subjekt und Hilfsverb stehen oft bei einem anderen Wort. Grau: Bindewort für das ו. Klick auf eine Wiedergabe zeigt alle Wiedergaben und die Stellen.')).replace('ו', '<span lang="he">ו</span>')}</span>` : ''}`;
    host.hovApi && host.hovApi.hide(); // die Vers-Vorschau richtet sich nach der gewählten Fassung
    body.querySelectorAll('.fmTrL').forEach(x => x.remove());
    body.querySelectorAll('.fmTrRow').forEach(x => x.remove()); body.querySelectorAll('.fmF.trsel').forEach(x => x.classList.remove('sel', 'trsel'));
    body.classList.toggle('fmTrOn', cur !== 'off');
    if (cur === 'off') return;
    const source = S.src[cur], forms = fmCur.mdl.forms, BK = S.IR?.books || [];
    const others = new Map();
    const otherFor = D => {
      const aggregate = window.RenderingSearch.surfaceIndex(cur === 'Q' ? D.cells.map(c => ({ ...c, form: fmTrLab(D, c.g) })) : D.cells);
      const numOf = r => { const b = BK.indexOf(r.book); return b < 0 ? null : b * 1e6 + r.ch * 1000 + r.v; };
      return ch => {
        const codes = new Set(String(ch.dataset.i).split(',').map(i => forms[+i] && forms[+i].key.replace('*', '')).filter(Boolean));
        const rs = !fmCur.greek ? fmCur.F.refs(fmCur.D, fmCur.mdl, ch.dataset.i) : null;
        return aggregate(codes, rs ? new Set(rs.map(numOf)) : null);
      };
    };
    const name = I18N.t(WC_TR_LABEL[cur]);
    body.querySelectorAll('.fmF[data-i]').forEach(ch => {
      const lemma = forms[parseInt(ch.dataset.i, 10)]?.lemma;
      const D = source.byLemma ? source.byLemma[lemma] : source;
      if (!D) return;
      if (!D.para && !others.has(D)) others.set(D, otherFor(D));
      const E = D.para ? fmTrEntryDe(ch, D) : others.get(D)(ch); if (!E) return;
      const [l1, l2, tip] = fmTrLines(E, D, name);
      const sp = document.createElement('span'); sp.className = 'fmTrL' + (E.de ? ' can' : ''); sp.lang = D.lang; sp.dir = 'ltr'; // Wortformen sind durch bdi isoliert; Prozentangaben bleiben links-nach-rechts.
      sp.innerHTML = `<span class="l1">${l1}</span>${l2 ? `<span class="l2">${l2}</span>` : ''}`; sp.title = tip;
      ch.appendChild(sp);
    });
  }
  // Klick auf die Wiedergabe unter einer Form: alle Wiedergaben dieser Form (mit Anteil) und die Stellen mit hebräischem Wort und deutschem Text – als Zeile unter der Tabellenzeile
  function fmTrRefs(chip, lim = 30) {
    const S = fmTrData, cur = fmTrCur(), source = S?.src[cur], { mdl } = fmCur;
    const lemma = mdl.forms[parseInt(chip.dataset.i, 10)]?.lemma || fmCur.lemma;
    const D = source?.byLemma ? source.byLemma[lemma] : source;
    const E = D?.para && fmTrEntryDe(chip, D); if (!E) return;
    const forms = mdl.forms, rs = fmCur.F.refs(fmCur.D, mdl, chip.dataset.i);
    const mine = new Set(String(chip.dataset.i).split(',').map(i => forms[+i]).filter(Boolean).map(f => f.key + '|' + (f.pre ? '-' : f.waw ? '+' : '') + f.f));
    const part = rs.slice(0, lim), refs = part.map(r => r.book + ' ' + r.ch + ':' + r.v), ready = host.ilHas(refs) && refs.every(r => wcVerseWords.has(r));
    const tr = document.createElement('tr'); tr.className = 'fmRefRow fmTrRow';
    if (!ready) Promise.all([host.loadIL(host.ilBooksOf(refs)), wcTrCtxLoad(refs)]).then(() => { if (tr.isConnected && chip.classList.contains('trsel') && window.INTERLIN) { tr.remove(); fmTrRefs(chip, lim); } }, () => {});
    const rows = E.cores.map(x => `<span class="t" lang="de">${fmTrV(x)}</span><span class="b"><i style="width:${(x.c / E.n * 100).toFixed(1)}%"></i></span><small class="n">${wcNum(x.c)}</small><small class="p">${fmTrPct(x.c, E.n)}</small>`).join('');
    const restN = E.n - E.cores.reduce((a, x) => a + x.c, 0);
    const more = restN > 0 ? `<span class="t muted">${host.esc(I18N.t('{} weitere Wiedergaben', wcNum(E.k - E.cores.length)))}</span><span class="b"><i class="o" style="width:${(restN / E.n * 100).toFixed(1)}%"></i></span><small class="n">${wcNum(restN)}</small><small class="p">${fmTrPct(restN, E.n)}</small>` : '';
    const grp = E.k > 1 ? `<div class="fmTrG"><span class="muted">${host.esc(I18N.t('Nach Grundform:'))}</span> ${E.groups.map(([g, m]) => `<span class="fm" lang="de">${host.esc(fmTrLab(D, g))} <small>${fmTrPct(m, E.n)}</small></span>`).join(' · ')}${E.groups.reduce((a, x) => a + x[1], 0) < E.n ? ' …' : ''}</div>` : '';
    const col = E.col ? `<div class="fmTrG">${fmTrCol(E.col, E.n)}</div>` : '';
    let lines = '', lb = null;
    if (ready) part.forEach((r, j) => {
      const ref = refs[j], ws = wcVerseWords.get(ref) || [], occ = new Map(wcTrOcc(cur, ref, lemma).map(o => [o.i, o]));
      if (r.book !== lb) { lines += `<div class="bk">${host.esc(fmBook(r.book))}</div>`; lb = r.book; }
      const cv = r.ch + (I18N.lang === 'de' ? ',' : ':') + r.v; let any = false;
      ws.forEach((w, k) => {
        if (w.lem !== lemma || !mine.has(w.fk + '|' + w.fr)) return; any = true; const o = occ.get(k + 1);
        lines += `<div class="ln"><a data-ref="${host.esc(ref)}">${cv}</a><span class="he" lang="he" dir="rtl">${host.esc(w.he)}</span><span class="de" lang="de">${o && o.de ? host.esc(o.de) : `<span class="muted">${host.esc(I18N.t('(mit anderen Wörtern zusammen übersetzt)'))}</span>`}</span></div>`;
      });
      if (!any) lines += `<div class="ln"><a data-ref="${host.esc(ref)}">${cv}</a><span class="he"></span><span class="de"></span></div>`;
    });
    else lines = `<p class="muted">${host.esc(I18N.t('Lädt …'))}</p>`;
    const rest = rs.length - part.length, STEP = 300;
    const moreB = ready && rest > 0 ? `<div class="mr"><button type="button" class="fmTrMore" dir="auto" data-to="${lim + Math.min(rest, STEP)}">${host.esc(rest <= STEP ? I18N.t('alle {} Verse zeigen', rs.length.toLocaleString(I18N.loc)) : I18N.t('weitere {} Stellen zeigen', wcNum(STEP)))}</button></div>` : '';
    tr.innerHTML = `<td colspan="99"><div class="fmRH"><span dir="rtl" lang="he">${host.esc(chip.querySelector('span').textContent)}</span><span class="muted">${host.esc(I18N.t(WC_TR_LABEL[cur]))} · ${host.esc(I18N.t('{} Stellen mit eigener Wiedergabe · {} verschiedene', wcNum(E.n), wcNum(E.k)))}</span><button type="button" class="fmRX" title="${host.esc(I18N.t('Schließen'))}">✕</button></div><div class="fmTrD">${rows}${more}</div>${grp}${col}<div class="fmRL wcTrCx">${lines}${moreB}</div></td>`;
    chip.closest('tr').after(tr);
  }
  host.$('#fmBody').addEventListener('click', e => { const b = e.target.closest('.fmTrBar [data-fsrc]'); if (!b) return; e.stopPropagation(); const k=b.dataset.fsrc,S=wcTrLive(); if(k!=='off'&&S&&S.src[k])fmStep(()=>{wcTrShow(k,false);});else fmTrSelect(k); }, true);
  // Griechisch (Septuaginta): dieselbe Karte aus dem Index lxx-morph.js; info = { form, key } der angeklickten Form
  async function openGForms(lemma, info, tab, rest) {
    fmHistOpen(true, lemma, info, tab, rest);corpora.reset();
    const p = host.$('#formsPanel'), body = host.$('#fmBody'), card = host.$('#wcBody'), GM = window.GMorph, t = s => I18N.t(s);
    const token = ++wcToken;
    fmRest = null;
    p.hidden = false; fmCur = null; fmShowTab(tab || 'card');
    host.$('#fmHead').innerHTML = `<span class="fmLem fmGr" lang="grc">${host.esc(lemma)}</span>`;
    body.innerHTML = card.innerHTML = `<p class="muted">${host.esc(t('Lädt …'))}</p>`;
    let D = null;
    try { D = await host.loadGM(); } catch { /* unten gemeldet */ }
    if (token !== wcToken) return;
    const li = D && GM.lemmaInfo(D, lemma), mdl = li && GM.model(D, lemma, t);
    if (!mdl || !mdl.total) { body.innerHTML = card.innerHTML = `<p class="muted">${host.esc(t('Zu diesem Wort sind keine Formen verzeichnet.'))}</p>`; return; }
    fmCur = { D, mdl, lemma, lem: [lemma, li.gloss], F: GM, greek: true };
    corpora.attach({D,mdl,F:GM,head:lemma,greek:true,restore:rest?.corpus},()=>token===wcToken);
    fmShowTab();
    const cur = info && info.form ? { form: info.form, key: info.key } : null;
    const kinds = GM.topForms(mdl, 1).kinds, pos = [...new Set(mdl.forms.filter(f => f.n).map(f => GM.describe(f.key, t).pos))].join(', ');
    host.$('#fmHead').innerHTML = `<span class="fmLem fmGr" lang="grc">${host.esc(lemma)}</span><span class="fmGloss">${host.esc(li.gloss)}</span><span class="fmCnt">${host.esc(I18N.t('{} Belege in der Septuaginta · {} verschiedene Formen · {}', mdl.total.toLocaleString(I18N.loc), kinds.toLocaleString(I18N.loc), pos))}</span>`;
    body.innerHTML = GM.render(mdl, { esc: host.esc, t, current: cur });
    wcRender(token, cur);
    p.scrollTop = 0;
    if (rest) fmRestBase(rest);
    else if (fmTab === 'forms') { const c = body.querySelector('.fmF.cur'); if (c) c.scrollIntoView({ block: 'center' }); }
  }
  let targumFormsP = null;
  const loadTForms = () => targumFormsP || (targumFormsP = Promise.all([lazyScript('targum-forms.js', () => window.TARGUM_FORMS), lazyScript('targum-jonathan-wordforms.js', () => window.TARGUM_JONATHAN_WORDFORMS).catch(() => null)]).then(([D, J]) => (window.TARGUM_FORMS = window.TargumForms.withJonathan(D, J))).catch(e => { targumFormsP = null; throw e; }));
  async function openTForms(id, info, tab, rest) {
    const lemma = 'tg:' + id;
    fmHistOpen(false, lemma, { ...(info || {}), targum: true }, tab, rest);corpora.reset();
    const token = ++wcToken, p = host.$('#formsPanel'), body = host.$('#fmBody'), card = host.$('#wcBody');
    fmRest = null; fmCur = null; p.hidden = false; fmShowTab(tab || 'card');
    host.$('#fmHead').innerHTML = ''; body.innerHTML = card.innerHTML = `<p class="muted">${host.esc(I18N.t('Lädt …'))}</p>`;
    let D; try { D = await loadTForms(); } catch { /* unten gemeldet */ }
    if (token !== wcToken) return;
    const F = window.TargumForms, mdl = D && F.model(D, id);
    if (!mdl || !mdl.total) { body.innerHTML = card.innerHTML = `<p class="muted">${host.esc(I18N.t('Zu diesem Wort sind keine Formen verzeichnet.'))}</p>`; return; }
    const lex = D.L[id][0], gloss = I18N.lang === 'de' && lex[3] || lex[2];
    fmCur = { D, mdl, lemma, lem: [lex[0], gloss], F, targum: id };
    fmShowTab();
    host.$('#fmHead').innerHTML = `<span class="fmLem" lang="arc" dir="rtl">${host.esc(lex[0])}</span><span class="fmGloss">${host.esc(gloss)}</span><span class="fmCnt">${host.esc(I18N.t('{} Belege in den Targumim · {} verschiedene Formen', wcNum(mdl.total), wcNum(F.topForms(mdl).kinds)))}</span>`;
    body.innerHTML = F.render(mdl, { esc: host.esc, t: s => I18N.t(s), current: info });
    wcRender(token, info); p.scrollTop = 0;
    if (rest) fmRestBase(rest);
  }
  const TANAKH_PARTS = [['Tora', 5], ['Propheten', 21], ['Schriften', 13]];
  const wcNum = n => n.toLocaleString(I18N.loc);
  // Beschriftung über dem höchsten Balken: Buch und Zahl zusammen, damit sie sich nicht überdecken; am Rand bündig statt mittig, sonst wäre sie abgeschnitten
  const wcPeakHtml = (book, value, i, n) => `<span class="wcPeak${i < n * 0.12 ? ' l' : i > n * 0.88 ? ' r' : ''}">${host.esc(fmBook(book))} <b>${host.esc(value)}</b></span>`;
  function wcPeakSet(card, book, value) { const l = [...card.querySelectorAll('#wcDist .wcBar')], i = l.findIndex(b => b.dataset.b === book); l.forEach(b => b.querySelector('.wcPeak')?.remove()); if (i >= 0) l[i].insertAdjacentHTML('beforeend', wcPeakHtml(book, value, i, l.length)); wcZahlen(card); }
  // Zahl über jedem Balken, damit auch ein einzelner Beleg auffällt. Wo es eng wird, gehen die niedrigen Balken vor: Die hohen sieht man auch so
  let wcZahlRO = null;
  function wcZahlen(card) {
    const plot = card.querySelector('#wcDist .wcPlot'); if (!plot) return; plot.querySelectorAll('.wcN').forEach(x => x.remove());
    const bars = [...plot.querySelectorAll('.wcBar')], box = x => x.getBoundingClientRect(), voll = bars.filter(b => !b.classList.contains('zero')).map(b => [b, box(b.firstElementChild)]), weg = bars.map(b => b.querySelector('.wcPeak')).filter(Boolean).map(box);
    for (const b of bars) if (b.dataset.n && !b.classList.contains('zero') && !b.querySelector('.wcPeak')) b.insertAdjacentHTML('beforeend', `<em class="wcN" aria-hidden="true">${host.esc(b.dataset.n)}</em>`);
    { const P = box(plot); for (const x of plot.querySelectorAll('.wcN')) { const r = box(x); if (r.left < P.left) x.classList.add('l'); else if (r.right > P.right) x.classList.add('r'); } } // am Rand bündig
    const trifft = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
    for (const [b, x, r] of voll.map(([b, h]) => [b, b.querySelector('.wcN'), h]).filter(v => v[1]).sort((a, c) => a[2].height - c[2].height).map(v => [v[0], v[1], box(v[1])])) if (weg.some(w => trifft(r, w)) || voll.some(([o, h]) => o !== b && trifft(r, h))) x.remove(); else weg.push(r);
    if (typeof ResizeObserver !== 'undefined' && plot.dataset.ro !== '1') { plot.dataset.ro = '1'; wcZahlRO?.disconnect(); let w = plot.clientWidth; wcZahlRO = new ResizeObserver(() => { if (plot.clientWidth !== w) { w = plot.clientWidth; wcZahlen(card); } }); wcZahlRO.observe(plot); }
  }
  function wcRender(token, cur) {
    const { D, mdl, F, greek, targum, family } = fmCur, card = host.$('#wcBody');
    const ds = F.dist(D, mdl), max = Math.max(1, ...ds.map(x => x.n)), nb = ds.filter(x => x.n).length;
    // Verteilung: ein Balken je Buch (Reihenfolge des Tanach, griechisch dazu die Apokryphen), in Gruppen; Höhe = Zahl der Belege
    let k = 0;
    const groups = (greek || targum ? D.groups : TANAKH_PARTS).map(([name, cnt]) => { const part = ds.slice(k, k + cnt); k += cnt; return { name, part }; });
    const peak = ds.reduce((a, x) => x.n > (a ? a.n : 0) ? x : a, null);
    const bar = x => `<button type="button" class="wcBar${x.n ? '' : ' zero'}" data-b="${host.esc(x.book)}" data-n="${host.esc(wcNum(x.n))}" style="--h:${(x.n / max * 100).toFixed(1)}" aria-label="${host.esc(fmBook(x.book) + ': ' + x.n)}"><i></i>${x === peak ? wcPeakHtml(x.book, wcNum(x.n), ds.indexOf(x), ds.length) : ''}</button>`;
    const tf = F.topForms(mdl, 8);
    const chip = x => `<button type="button" class="fmF${x.pre ? ' pre' : ''}${cur && (!x.lemma || x.lemma === fmCur.lemma) && cur.form === x.f ? ' cur' : ''}" data-i="${x.i}"><span lang="${targum ? 'arc' : greek ? 'grc' : 'he'}" dir="${greek ? 'ltr' : 'rtl'}">${host.esc(x.f)}</span><small>${wcNum(x.n)}×</small>${x.lemma ? `<small class="wcFormLemma" dir="auto">${host.esc(wcLemmaLabel(x.lemma))}</small>` : ''}</button>`;
    const hebr = !greek && !targum, akt = `<button type="button" class="wcAll" title="${host.esc(I18N.t(family ? 'Alle Stellen dieser Wurzel' : targum ? 'Alle Stellen dieses Wortes' : greek ? 'Startet die Suche nach diesem Wort in der Septuaginta (Treffer „Alle Formen“)' : 'Startet die Suche nach diesem Wort im hebräischen Tanach (Treffer „Alle Formen“)'))}">${host.esc(I18N.t(family ? 'Alle Stellen dieser Wurzel' : 'Alle Stellen dieses Wortes'))} <small>${wcNum(mdl.total)}</small></button>${hebr && !family && fmCur.lem ? `<button class="wsearch" type="button" data-q="${host.esc(fmCur.lem[0])}" title="${host.esc(I18N.t('Öffnet die Suche mit diesem Wort in der ganzen Bibliothek'))}">${host.esc(I18N.t('In der Bibliothek suchen'))}</button>` : ''}`;
    const distS = `<section class="wcSec" id="wcDist"><h4>${host.esc(I18N.t(targum ? 'Verteilung in den Targumim' : greek ? 'Verteilung in der Septuaginta' : 'Vorkommen'))} <small>${host.esc(greek || targum ? I18N.t('{} Belege in {} von {} Büchern', wcNum(mdl.total), nb, ds.length) : wcZahl(mdl.total, '1 Beleg in 1 von 39 Büchern', '{} Belege in {} von 39 Büchern', nb))}</small></h4>
        <div class="wcChart">${window.WordCardChart.controls()}<div class="wcChartViewport"><div class="wcPlot">${groups.map(g => `<div class="wcGrp" style="flex:${g.part.length}"><div class="wcBars">${g.part.map(bar).join('')}</div><div class="wcAx">${host.esc(I18N.t(g.name))}</div></div>`).join('')}</div></div><div class="wcTip" hidden></div></div>
        <div class="wcRefs" id="wcBookRefs"></div></section>`, formS = `<section class="wcSec"><h4>${host.esc(I18N.t('Häufigste Formen'))} <button type="button" class="wcLink" data-go="forms">${host.esc(I18N.t('alle {} Formen', wcNum(tf.kinds)))} →</button></h4>
        <div class="wcForms" dir="ltr">${tf.list.map(chip).join('')}</div><div class="wcRefs" id="wcFormRefs"></div></section>`;
    const leer = (...ids) => ids.map(x => `<section class="wcSec" id="${x}" hidden></section>`).join('');
    // Reihenfolge: bei Wörtern zuerst die Übersetzung, bei Eigennamen zuerst die Person (Plätze unten) und die Vorkommen
    const name0 = hebr && isName(fmCur.lemma, family);
    card.innerHTML = `${hebr ? name0 ? distS + leer('wcColl', 'wcTr', 'wcTummim') : leer('wcTr', 'wcTummim') + distS + leer('wcColl') : `<div class="wcAct">${akt}</div>` + distS}${formS}${hebr ? '' : leer('wcColl', 'wcTr')}${leer('wcOv', 'wcSyn', 'wcQum')}${hebr ? '' : leer('wcTummim')}
      <p class="fmNote">${host.esc(I18N.t(targum ? 'Belegte Wortformen und Bestimmungen aus dem ETCBC Targum Corpus (CC BY-NC 4.0): Onkelos, Neofiti 1 und Pseudo-Jonathan zum Pentateuch; dazu Targum Jonathan zu den Propheten nach Safrans Wortbestimmung (2026 mit Claude gelesen). Die Fassungen zählen getrennt; gleich geschriebene Lexeme bleiben getrennt.' : greek ? 'Belege und Formen nach der Septuaginta-Morphologie lxx-morph (Seth Kushniryk, CC BY 4.0), den Wörtern der mitgelieferten Septuaginta-Fassungen zugeordnet (Tanach: CATSS-Text in hebräischer Zählung; deuterokanonische Bücher: Rahlfs). Richter (A und B), Daniel (Septuaginta und Theodotion), Tobit, Susanna und Bel stehen in zwei Fassungen und zählen je für sich; Kurzbedeutungen englisch (STEPBible).' : 'Belege und Formen nach dem Westminster Leningrad Codex (OSHB); gezählt sind vokalisierte Wörter mit diesem Lemma. Die Suche „Alle Stellen“ geht über das Schriftbild des Lemmas und kann gleich geschriebene Wörter mitfinden.'))}</p>
      <details class="wcZaehl"><summary>${host.esc(I18N.t('Wie gezählt wird'))}</summary><div></div></details>`;
    wcZahlen(card);
    const istName = name0;
    if (hebr) { card.querySelector('.wcChart').insertAdjacentHTML('afterend', `<details class="wcAct wcSuch"><summary>${host.esc(I18N.t('Suchen'))}</summary>${akt}</details>`); corpora.platz(); } // alle Sucheinstiege unter einem Knopf
    if (tf.kinds <= (istName ? 2 : 1)) card.querySelector('#wcFormRefs').closest('.wcSec').hidden = true; // eine Form: keine Formenliste
    if (!greek && !targum && !family && mdl.total <= 3) { fmCur.selten = true; card.querySelector('.wcChart').hidden = true; const d = card.querySelector('#wcDist'); d.classList.add('selten'); if (!name0) card.prepend(d); wcBookRefs('*'); } // seltenes Wort: gleich die Verse statt der Balken
    if (istName) { // Eigenname: Plätze oben, Knöpfe zur Verteilung; nur eine Form: keine Formenliste
      card.insertAdjacentHTML('afterbegin', '<div data-slot="person"></div><div data-slot="place"></div><div data-slot="onoma"></div>');
    }
    if (!greek && !targum) { // Verteilung wahlweise je 1000 Wörter des Buches (Jeremia führt sonst vor allem wegen seiner Länge)
      host.loadPassageStats().then(ix => {
        if (token !== wcToken || !ix || !ix.books) return;
        fmCur.woerter = b => ix.books[b]?.N || 0; // Wörter je Buch, auch für das Kästchen über dem Balken
        const h4 = card.querySelector('#wcDist h4'); if (!h4 || fmCur.selten) return;
        const relOf = cur => cur.map(x => { const N = ix.books[x.book] && ix.books[x.book].N; return N ? x.n / N * 1000 : 0; });
        h4.insertAdjacentHTML('beforeend', ` <button type="button" class="wcLink wcNormB" aria-pressed="false">${host.esc(I18N.t('je 1000 Wörter'))}</button>`);
        const btn = h4.querySelector('.wcNormB');
        btn.onclick = () => {
          const on = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', String(on)); btn.classList.toggle('on', on);
          const ds = wcDistNow(), max = Math.max(1, ...ds.map(x => x.n)), rel = relOf(ds), mx = Math.max(1e-9, ...rel);
          card.querySelectorAll('.wcBar').forEach(b => { const i = ds.findIndex(x => x.book === b.dataset.b); if (i < 0) return; b.style.setProperty('--h', (on ? rel[i] / mx * 100 : ds[i].n / max * 100).toFixed(1)); b.dataset.n = on ? rel[i].toFixed(1).replace('.', I18N.lang === 'de' ? ',' : '.') : wcNum(ds[i].n); b.setAttribute('aria-label', fmBook(ds[i].book) + ': ' + (on ? rel[i].toFixed(2) + ' ' + I18N.t('je 1000 Wörter') : ds[i].n)); });
          const pi = on ? rel.indexOf(Math.max(...rel)) : ds.findIndex(x => x.n === max); wcPeakSet(card, ds[pi]?.n ? ds[pi].book : '', on ? mx.toFixed(1).replace('.', I18N.lang === 'de' ? ',' : '.') + ' ‰' : wcNum(max));
        };
      }, () => {});
    }
    if (!greek && !targum) {
      const lemma = fmCur.lemma;
      host.loadPassageStats().then(index => {
        const rinfo = window.Forms.rootInfo(index?.roots, lemma), root = rinfo?.root;
        if (token !== wcToken || !root) return;
        const e = host.esc;
        host.$('#fmHead').insertAdjacentHTML('beforeend', `<div class="wcScope" role="group" aria-label="${e(I18N.t('Suchumfang'))}">
          <button type="button" data-wc-scope="lemma" aria-pressed="${!family}">${e(I18N.t('Dieses Wort'))}${family ? '' : ` <small>${wcNum(fmCur.mdl.total)}</small>`}</button>
          <button type="button" data-wc-scope="family" aria-pressed="${!!family}">${e(I18N.t('Wurzel'))} <bdi lang="he">${e(root)}</bdi>${(() => { try { const ids = window.Forms.rootEntries(fmCur.D, index.roots).filter(([, r]) => r.root === root && r.lang === rinfo.lang).map(([id]) => id), n = ids.reduce((a, id) => a + (window.Forms.model(fmCur.D, id)?.total || 0), 0); return n ? ` <small>${e(I18N.t('{} · {} Wörter', wcNum(n), wcNum(ids.length)))}</small>` : ''; } catch { return ''; } })()}</button></div>`);
        if (!family) card.querySelector('.wcAct')?.insertAdjacentHTML('beforeend',
          `<button type="button" class="wcRoot" data-root="${host.esc(root)}">${host.esc(I18N.t('Nach Wurzel suchen'))} <bdi lang="he">${host.esc(root)}</bdi></button>`);
      }, () => {});
    }
    wcDicts(token);
    if (!greek && !targum) wcTummim(token);
    if (!greek && !targum && !family) { wcColl(token); wcSynonyms(token); }
    if (greek) wcHeb(token);
    else if (!targum) {
      wcTrans(token); wcAramHeb(token);
      // Wiedergabe in Septuaginta, Targumim und Peschitta: als anklickbare Fassung an anderer Stelle (wcLxx/wcTgRen/wcPeshittaRen bleiben für spätere Nutzung erhalten)
      if (!family) { wcQumran(token); } // Targum-Versliste („In den Targumim“) bewusst ausgeblendet; wcTargum bleibt im Code
    }
  }
  // Belegstellen als Zeilen je Buch (wie in der Formentabelle)
  function wcRefLemmaAttrs(ref) {
    if (ref.lemmas.length === 1) return ` data-same-lemma="${host.esc(ref.lemmas[0][0])}"`;
    return '';
  }
  function wcRefLemmas(ref) {
    return ` <small dir="auto">${ref.lemmas.map(([id, n]) =>
      host.esc(wcLemmaLabel(id) + (n > 1 ? ' ×' + wcNum(n) : ''))).join(' · ')}</small>`;
  }
  function wcRefList(rs, head, all) {
    const CAP = 300, shown = all ? rs : rs.slice(0, CAP), n = rs.reduce((s, r) => s + r.n, 0);
    const lines = []; let lb = null;
    // Wenige Stellen: gleich die Verse mit Text. Ein Buch mit vielen Stellen: je Kapitel eine Zeile mit Balken, aufgeklappt die Verse.
    // Septuaginta und Targum haben keine Textzeilen, dort stehen nur die Versnummern.
    const text = !fmCur?.greek && !fmCur?.targum, eins = rs.every(r => r.book === rs[0].book), kapitel = rs.length > 12 && eins, kurz = text && !kapitel && rs.length > 0 && rs.length <= 12;
    const komma = I18N.lang === 'de' ? ',' : ':', stelle = (r, label) => `<a data-ref="${host.esc((r.title || r.book) + ' ' + r.ch + ':' + r.v)}" aria-label="${host.esc(fmBook(r.book) + ' ' + r.ch + komma + r.v)}"${r.vt ? ` data-gvt="${host.esc(r.vt)}"` : ''}${r.lemmas ? wcRefLemmaAttrs(r) : ''}>${label}</a>${r.n > 1 ? `<small>×${r.n}</small>` : ''}${r.lemmas ? wcRefLemmas(r) : ''}`;
    const zeile = (r, label) => `<div class="wcSt"><span class="wcStN">${stelle(r, label)}</span></div>`;
    if (kurz) {
      for (const r of rs) lines.push(zeile(r, (eins ? '' : host.esc(fmBook(r.book)) + ' ') + r.ch + komma + r.v));
    } else if (kapitel) {
      const per = new Map(); for (const r of rs) per.has(r.ch) ? per.get(r.ch).push(r) : per.set(r.ch, [r]);
      const max = Math.max(...[...per.values()].map(x => x.length));
      for (const [ch, x] of per) lines.push(`<details class="wcKap"${per.size === 1 ? ' open' : ''}><summary><b>${host.esc(I18N.t('Kap. {}', ch))}</b><span class="wcKapB"><i style="width:${(x.length / max * 100).toFixed(1)}%"></i></span><small>${host.esc(I18N.t(x.length === 1 ? '1 Vers' : '{} Verse', x.length))}</small></summary><div class="wcKapV">${x.map(r => text ? zeile(r, r.v) : `<span class="fmR">${stelle(r, r.v)}</span> `).join('')}</div></details>`);
    } else for (const r of shown) {
      if (r.book !== lb) { lines.push(`<b>${host.esc(fmBook(r.book))}</b> `); lb = r.book; } else lines[lines.length - 1] += ' ';
      lines[lines.length - 1] += `<span class="fmR"><a data-ref="${host.esc((r.title || r.book) + ' ' + r.ch + ':' + r.v)}"${r.vt ? ` data-gvt="${host.esc(r.vt)}"` : ''}${r.lemmas ? wcRefLemmaAttrs(r) : ''}>${r.ch}${I18N.lang === 'de' ? ',' : ':'}${r.v}</a>${r.n > 1 ? `<small>×${r.n}</small>` : ''}${r.lemmas ? wcRefLemmas(r) : ''}</span>`;
    }
    const more = !kapitel && rs.length > shown.length ? `<div><button type="button" class="fmAll">${host.esc(I18N.t('alle {} Verse zeigen', wcNum(rs.length)))}</button></div>` : '';
    return `<div class="wcRefBox"><div class="fmRH">${head}<span class="muted">${host.esc(rs.length === 1 ? I18N.t('{}× in 1 Vers', wcNum(n)) : I18N.t('{}× in {} Versen', wcNum(n), wcNum(rs.length)))}</span><button type="button" class="fmRX" title="Schließen">✕</button></div><div class="fmRL${kapitel ? ' wcKapL' : kurz ? ' wcStL' : ''}">${kapitel || kurz ? lines.join('') : lines.map(l => `<div>${l}</div>`).join('')}${more}</div></div>`;
  }
  // Textzeilen einer sichtbaren Versliste nachladen: Hebräisch und Übersetzung um das Wort, das Wort hervorgehoben. formen: nur diese Formen (Schlüssel|Form) markieren
  async function wcStellenText(box, formen) {
    const rows = [...box.querySelectorAll('.wcSt:not([data-voll])')].filter(x => !x.closest('details:not([open])')); if (!rows.length || !fmCur) return;
    rows.forEach(x => { x.dataset.voll = ''; });
    const ids = new Set(fmCur.family ? fmCur.family.ids : fmCur.psFilter ? wcPsLemmas() : [fmCur.lemma]), refs = rows.map(x => x.querySelector('a[data-ref]').dataset.ref), books = [...new Set(refs.map(x => x.replace(/ \d+:\d+$/, '')))];
    const wahl = wcTrLive()?.cur, tr = I18N.lang !== 'de' ? 'JPS1985' : WC_TR_DE.has(wahl) ? wahl : 'Zunz';
    await Promise.all([wcTrCtxLoad(refs), tr === 'JPS1985' ? Promise.all(books.map(b => window.loadScript('jps-il/' + b.replace(/ /g, '_') + '.js', () => window.JPS_INTERLINEAR?.[b]).catch(() => null))) : host.loadIL(host.ilBooksOf(refs)).catch(() => null)]);
    if (!box.isConnected) return;
    rows.forEach((row, k) => {
      const ref = refs[k], m = /^(.*) (\d+:\d+)$/.exec(ref), ws = wcVerseWords.get(ref) || []; if (!m) return;
      const is = ws.map((w, j) => ids.has(w.lem) && (!formen || formen.has(w.fk + '|' + w.fr)) ? j + 1 : 0).filter(Boolean); if (!is.length) return;
      const segs = (tr === 'JPS1985' ? window.JPS_INTERLINEAR?.[m[1]]?.[m[2]]?.filter(x => x[0]?.length) : (window.INTERLIN?.[tr]?.[m[1]]?.[m[2]] || window.INTERLIN?.Zunz?.[m[1]]?.[m[2]])) || null;
      const von = i => segs ? segs.map((x, j) => x[0].includes(i) ? j : -1).filter(j => j >= 0) : [];
      row.insertAdjacentHTML('beforeend', wcTrContext(ref, { i: is[0], ks: von(is[0]), segs }, tr === 'JPS1985' ? 'en' : 'de', { i: new Set(is), ks: new Set(is.flatMap(von)) }));
    });
  }
  // Personenfilter: die Verteilung (Balken, Stellenlisten) nur für die Stellen einer Person (TIPNR)
  const wcRefKey = r => r.book + ' ' + r.ch + ':' + r.v;
  const wcPsOnly = rs => fmCur?.psFilter ? rs.filter(r => fmCur.psFilter.set.has(wcRefKey(r))) : rs;
  function wcDistNow() {
    const { D, mdl, F, psFilter } = fmCur, ds = F.dist(D, mdl); if (!psFilter) return ds;
    const out = ds.map(x => ({ ...x, n: 0, verses: 0 })), at = new Map(out.map((x, i) => [x.book, i]));
    for (const r of wcPsOnly(F.refs(D, mdl, mdl.forms.map((_, i) => i).join(',')))) { const o = out[at.get(r.book)]; if (o) { o.n += r.n; o.verses++; } }
    return out;
  }
  // Die Stellen stehen gleich offen: beim aufgeklappten Namensträger in seiner Zeile (platz), sonst unter der Verteilung
  const wcPsLemmas = () => { // alle Namen der gewählten Person (Secharja, Secharjahu, Secher), damit auch dort der Vers mit dem Namen steht
    const n = new Set([String(fmCur.lemma).split(' ')[0], ...(window.TIPNR?.p[fmCur.psFilter.who]?.[0] || []).map(f => String(f[2]))]);
    return Object.keys(window.OSHB_LEMMAS || {}).filter(k => n.has(k.split(' ')[0])).concat(fmCur.lemma);
  };
  function wcPersonFilter(set, label, platz, who) {
    if (!fmCur) return;
    fmCur.psFilter = set ? { set, label, who } : null;
    const card = host.$('#wcBody'), ds = wcDistNow(), max = Math.max(1, ...ds.map(x => x.n)), total = ds.reduce((a, x) => a + x.n, 0), nb = ds.filter(x => x.n).length;
    const peak = ds.reduce((a, x) => x.n > (a ? a.n : 0) ? x : a, null);
    const nb0 = card.querySelector('.wcNormB[aria-pressed=true]'); if (nb0) { nb0.setAttribute('aria-pressed', 'false'); nb0.classList.remove('on'); }
    card.querySelectorAll('.wcBar').forEach(b => { const x = ds.find(q => q.book === b.dataset.b); if (!x) return;
      b.style.setProperty('--h', (x.n / max * 100).toFixed(1)); b.classList.toggle('zero', !x.n); b.dataset.n = wcNum(x.n); b.setAttribute('aria-label', fmBook(x.book) + ': ' + x.n); });
    wcPeakSet(card, peak?.book || '', wcNum(max));
    const h4 = card.querySelector('#wcDist h4'), sm = h4?.querySelector(':scope > small'); if (sm) sm.textContent = total === 1 ? I18N.t('1 Beleg in 1 von 39 Büchern') : I18N.t('{} Belege in {} von 39 Büchern', wcNum(total), nb);
    h4?.querySelector('.wcPsF')?.remove();
    if (set) sm?.insertAdjacentHTML('afterend', ` <button type="button" class="wcPsF" title="${host.esc(I18N.t('Filter aufheben'))}">${host.esc(I18N.t('nur {}', label))} ✕</button>`);
    const all = card.querySelector('.wcAll small'); if (all) all.textContent = wcNum(total);
    const box = host.$('#wcBookRefs'), open = box?.dataset.b; wcRefsHeim();
    if (set && platz && box) platz.append(box);
    wcBookRefs(set ? '*' : open && open !== '*' ? open : null);
    if (!set) { host.$$('#formsPanel .psFilter').forEach(b => b.setAttribute('aria-pressed', 'false')); host.$$('#formsPanel .psOther[open]').forEach(d => { d.open = false; }); }
  }
  // Stellen eines Kartenorts nach Quelle: „42 Stellen im Tanach · 26 in der rabbinischen Literatur · 3 bei Josephus“
  function wcPlaceCounts(P) {
    const parts = [[P.nb, 'im Tanach'], [P.nr, 'in der rabbinischen Literatur'], [P.nj, 'bei Josephus']].filter(([n]) => n);
    if (parts.length < 2) return [I18N.t(P.n === 1 ? '1 Stelle' : '{} Stellen', P.n)];
    return parts.map(([n, where], k) => k ? I18N.t('{} ' + where, n) : I18N.t((n === 1 ? '1 Stelle ' : '{} Stellen ') + where, n));
  }
  const wcZahl = (n, eins, viele, ...a) => n === 1 ? I18N.t(eins, ...a) : I18N.t(viele, wcNum(n), ...a); // „1 Beleg“ / „12 Belege“
  const wcRefsHeim = () => { const box = host.$('#wcBookRefs'); if (box?.closest('.psStellen')) host.$('#wcDist').append(box); };
  function wcBookRefs(book, all) {
    const { D, mdl } = fmCur, box = host.$('#wcBookRefs'); if (!book && fmCur.selten) book = '*'; if (book && book !== '*') wcRefsHeim();
    host.$$('#wcBody .wcBar').forEach(b => b.classList.toggle('sel', b.dataset.b === book));
    if (!book) { box.innerHTML = ''; box.dataset.b = ''; return; }
    const rs = book === '*' && (fmCur.targum || fmCur.psFilter || mdl.total <= 3) ? fmCur.F.refs(D, mdl, mdl.forms.map((_, i) => i).join(',')) : fmCur.F.refsIn(D, mdl, book);
    let nur = wcPsOnly(rs), anders = '';
    if (book === '*' && fmCur.psFilter && !nur.length) { // an seinen Stellen steht der Name in anderer Schreibung (Secharja / Secharjahu): dann diese Verse
      nur = [...fmCur.psFilter.set].map(r => /^(.*) (\d+):(\d+)$/.exec(r)).filter(Boolean).map(([, b, ch, v]) => ({ book: b, ch: +ch, v: +v, n: 1 })); anders = ` <span class="muted">${host.esc(I18N.t('in anderer Schreibung des Namens'))} ·</span> `;
    }
    if (book === '*' && nur.length && nur.every(r => r.book === nur[0].book)) anders = ` <span class="muted">${host.esc(fmBook(nur[0].book))} ·</span> ` + anders; // die Liste nennt bei nur einem Buch nur Kapitel und Vers
    box.dataset.b = book; box.innerHTML = wcRefList(nur, `<b>${host.esc(book === '*' ? fmCur.psFilter?.label || I18N.t('Alle Stellen dieses Wortes') : fmBook(book))}</b>${fmCur.psFilter && book !== '*' ? ` <span class="muted">· ${host.esc(fmCur.psFilter.label)}</span>` : ''}${anders}`, all);
    wcStellenText(box);
  }
  function wcFormRefs(chip, all) {
    const { D, mdl } = fmCur, box = host.$('#wcFormRefs');
    host.$$('#wcBody .wcForms .fmF').forEach(c => c.classList.toggle('sel', c === chip));
    if (!chip) { box.innerHTML = ''; return; }
    box.innerHTML = wcRefList(fmCur.F.refs(D, mdl, chip.dataset.i), `<span dir="${fmCur.greek ? 'ltr' : 'rtl'}" lang="${fmCur.targum ? 'arc' : fmCur.greek ? 'grc' : 'he'}">${host.esc(chip.querySelector('span').textContent)}</span>`, all);
    box._formen = wcFormSet(chip); wcStellenText(box, box._formen);
  }
  const wcFormSet = chip => fmCur.greek || fmCur.targum ? null : new Set(String(chip.dataset.i).split(',').map(i => fmCur.mdl.forms[+i]).filter(Boolean).map(f => f.key + '|' + (f.pre ? '-' : f.waw ? '+' : '') + f.f));
  // Wörterbücher: Einträge zum Lemma aus den eingebundenen Wörterbüchern (dieselbe Suche wie „Im Wörterbuch nachschlagen“), je Wörterbuch die ersten Treffer
  function dictionaryScope(){
    return corpora.snapshot()?.scope==='Mishnah'?window.LibraryMishnahMorph.dictionaries():fmCur?.dictionaryScope;
  }
  let dictToken;
  async function wcDicts(token) {
    const scope=dictionaryScope(),request=token+'|'+(scope?.id||'');
    if(dictToken===request||!fmCur?.lem?.[0])return;
    dictToken=request;
    const card=fmCur,{ lem, greek, targum, syriac, id } = card;
    const section=host.$('#wcDict');
    section.hidden=fmTab!=='card';
    section.innerHTML='<h4>'+host.esc(I18N.t('Wörterbücher'))+'</h4><p class="muted">'+host.esc(I18N.t('Lädt …'))+'</p>';
    const box = () => host.$('#wcDict');
    const queries=[...new Set((card.dictQueries||[lem[0]]).filter(Boolean))];
    const done = html => { if (token === wcToken && dictToken===request && box()) box().innerHTML = `<h4>${host.esc(I18N.t('Wörterbücher'))}</h4>` + html; };
    if (!lem) return done(`<p class="muted">${host.esc(I18N.t('Kein Eintrag in den Wörterbüchern.'))}</p>`);
    let r = null;
    try {
      const answers=await Promise.all(queries.map(q=>host.O.dictLookup(q,scope?.id||(host.dictSel?.length?host.dictSel:null),false).catch(()=>null)));
      const seen=new Set();r={results:answers.flatMap((a,i)=>(a?.results||[]).map(x=>({...x,query:queries[i]}))).filter(x=>{const key=x.dictId+':'+x.k;if(seen.has(key))return false;seen.add(key);return true;})};
    } catch { r = null; }
    if (token !== wcToken) return;
    let res = (r && r.results) || [];
    if (targum && (!host.dictSel || !host.dictSel.length || host.dictSel.includes('9ce7ea6c00f1'))) {
      // Levy darf nicht durch die Treffergrenze anderer Wörterbücher verdrängt werden.
      try {
        const levy = await host.O.dictLookup(lem[0], '9ce7ea6c00f1', false);
        if (token !== wcToken) return;
        const seen = new Set(res.map(x => x.dictId + ':' + x.k));
        res = res.concat(((levy && levy.results) || []).filter(x => !seen.has(x.dictId + ':' + x.k)));
      } catch { /* übrige Wörterbücher weiterhin zeigen */ }
    }
    if(syriac){
      // A SEDRA spelling can denote unrelated lexemes. Preview only the chosen entry.
      if(id)res=res.filter(x=>x.dictId!=='7fab63c14df2'||new RegExp('data-sedra-id="'+id+'"').test(x.html||''));
      const fold=window.SyriacCards.norm,want=new Set([lem[0],id&&window.SEDRA_DATA.lexemes[id]?.form].filter(Boolean).map(fold));
      const exact=res.filter(x=>x.dictId==='7fab63c14df2'||String(x.head).split(/[·,;/]/).some(h=>want.has(fold(h))));
      if(exact.length)res=exact;
    }else { // für die Wortkarte nur Stichwörter mit genau diesem Schriftbild (falls es welche gibt)
      const cons = greek ? t => window.GMorph.fold(t) : targum ? window.TargumForms.fold : t => String(t).replace(/[^\u05D0-\u05EA]/g, '');
      const wanted=new Set(queries.map(q=>/[\u0710-\u074f]/u.test(q)?q.normalize('NFD').replace(/[\u0730-\u074a]/gu,''):cons(q)).filter(Boolean));
      const exact = res.filter(x => String(x.head).split(/[·,;/]/).some(h => wanted.has(/[\u0710-\u074f]/u.test(h)?h.normalize('NFD').replace(/[\u0730-\u074a]/gu,'').trim():cons(h))));
      if (exact.length) res = exact;
    }
    if (!res.length) return done(`<p class="muted">${host.esc(I18N.t('Kein Eintrag in den Wörterbüchern.'))}</p>`);
    const by = new Map(); for (const x of res) { if (!by.has(x.dictId)) by.set(x.dictId, { id: x.dictId, name: x.dict, xs: [] }); by.get(x.dictId).xs.push(x); }
    const hue = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
    const snip = h => { const t = String(h).replace(/<sup class="dfn">.*?<\/sup>|<span class="dnote">.*?<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > 190 ? t.slice(0, 190).replace(/\s+\S*$/, '') + ' …' : t; };
    const entry = x => `<details class="wcDE"><summary><b dir="auto"${/[\u0710-\u074f]/u.test(x.head)?' lang="syr"':''}>${host.esc(x.head)}</b> <span class="snip" dir="ltr">${host.heFix(snip(x.html))}</span></summary><div class="dbody" dir="ltr">${host.heFix(/Gesenius/.test(x.dict || '') && window.GAbk ? window.GAbk.mark(x.html) : window.GreekAbbreviations?window.GreekAbbreviations.mark(x.html,x.dict):x.html)}</div></details>`;
    const myNum = !greek && !targum && !syriac ? parseInt(String(fmCur.lemma || '').replace(/^\D+/, ''), 10) : NaN;
    const strongOf = x => { const m = /^\s*H(\d+)/.exec(String(x.head || '').replace(/<[^>]+>/g, '')); return m ? +m[1] : null; };
    // Der Eintrag zu genau diesem Wort zuerst: gleiche Punktierung oder eine seiner Bedeutungen am Anfang des Artikels; andere gleich geschriebene Wörter (ב als Buchstabe, בֵּין „zwischen“) eingeklappt dahinter
    const punkt = x => String(x).normalize('NFD').replace(/[\u0591-\u05af\u05bd\u05bf\u05c0\u05c3]/g, '').replace(/[^\u05b0-\u05ea]/g, ''), ziel = punkt(lem[0]), hebr = !greek && !targum && !syriac && /[\u05b0-\u05bc]/.test(ziel), arc = hebr && window.Forms.rootInfo((await host.loadPassageStats().catch(() => null))?.roots, fmCur.lemma)?.lang === 'arc'; if (token !== wcToken) return;
    const bed = hebr ? [...new Set([lem[1], lem[2], window.LEMMA_DE?.[fmCur.lemma]?.[0]].join(' ').toLowerCase().split(/[^\p{L}]+/u).filter(x => x.length > 2 && !/^(the|and|with|sich|sein|eine?r?|der|die|das|for|vergleiche|siehe|auch)$/.test(x)))] : [];
    const rang = x => { const hs = String(x.head).split(/[·,;/]/).map(punkt), txt = ' ' + String(x.html).replace(/<[^>]+>/g, ' ').toLowerCase().trim().slice(0, 400).split(/[^\p{L}]+/u).filter(Boolean).join(' ') + ' ', titel = String(x.head).toLowerCase().split(/[^\p{L}]+/u);
      const p = (hs.includes(ziel) ? 2 : 0) + (bed.some(b => titel.includes(b)) ? 2 : 0) + (bed.some(b => txt.includes(' ' + b)) ? 1 : 0); return p && Math.max(0, p - (/ (buchstabe\p{L}*|letter of) /u.test(txt.slice(0, 200)) ? 1 : 0) - (!arc && / aramäischer teil /.test(txt.slice(0, 60)) ? 0.5 : 0)); };
    done([...by.values()].map(d => {
      const pic = host.portraitOf(d.name);
      // BDB nennt die Strong-Nummer im Stichwort: Einträge zu anderen gleich geschriebenen Wörtern (z. B. דָּבָר „Pest“ statt „Wort“) stehen eingeklappt am Ende
      const mine = Number.isFinite(myNum) ? d.xs.filter(x => strongOf(x) === myNum) : [], oth = mine.length ? d.xs.filter(x => strongOf(x) !== null && strongOf(x) !== myNum) : [];
      if (oth.length) d = { ...d, xs: d.xs.filter(x => !oth.includes(x)), oth };
      else if (hebr && !mine.length && d.xs.length > 1) { const rs = d.xs.map(x => [x, rang(x)]), best = Math.max(...rs.map(x => x[1])); if (best) d = { ...d, xs: rs.filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]), oth: rs.filter(x => !x[1]).map(x => x[0]) }; }
      return `<div class="wcD" style="--dh:${hue(d.id)}"><div class="wcDH"><span>${pic ? `<img class="vpic" src="portraits/${encodeURIComponent(pic.img)}" alt="" data-title="${host.esc(pic.name || '')}" loading="lazy">` : ''}${host.esc(d.name)}</span><button type="button" class="wcDGo" data-q="${host.esc(d.xs[0].query||lem[0])}" data-id="${host.esc(d.id)}" data-name="${host.esc(d.name)}" title="${host.esc(I18N.t('Im Wörterbuch nachschlagen'))}">↗ ${host.esc(I18N.t('Wörterbuch'))}</button></div>${d.xs.slice(0, 1).map(entry).join('')}${d.xs.length > 1 ? `<div class="wcDMore" hidden>${d.xs.slice(1).map(entry).join('')}</div><button type="button" class="fmAll wcDMoreB" data-n="${d.xs.length - 1}">${host.esc(I18N.t('+ {} weitere', d.xs.length - 1))}</button>` : ''}${d.oth?.length ? `<details class="wcDOth"><summary>${host.esc(I18N.t('Andere gleich geschriebene Wörter'))} <small>${d.oth.length}</small></summary>${d.oth.map(entry).join('')}</details>` : ''}</div>`;
    }).join(''));
  }
  async function wcSyriacMentions(token){
    const {query,id}=fmCur,box=()=>host.$('#wcSyriacMentions');
    const title=`<h4>${host.esc(I18N.t('Syrische Belege in anderen Wörterbüchern'))}</h4><p class="muted">${host.esc(I18N.t('Artikel, die diese syrische Schreibung erwähnen; die Zuordnung der Bedeutung bleibt beim jeweiligen Wörterbuch.'))}</p>`;
    const done=html=>{if(token===wcToken&&box())box().innerHTML=title+html;};
    const queries=[...new Set([query,id&&window.SEDRA_DATA.lexemes[id]?.form].filter(Boolean))];
    let answer;try{answer=await host.O.dictSyriacMentions(queries,host.dictSel?.length?host.dictSel:null);}catch{answer={error:true};}
    if(token!==wcToken)return;
    if(answer.error)return done(`<p class="muted">${host.esc(I18N.t('Wörterbuchbelege konnten nicht geladen werden.'))}</p>`);
    if(!answer.results?.length)return done(`<p class="muted">${host.esc(I18N.t('Keine weiteren syrischen Belege in den ausgewählten Wörterbüchern.'))}</p>`);
    const fold=window.SyriacCards.norm,by=new Map();
    for(const x of answer.results){if(!by.has(x.dictId))by.set(x.dictId,{name:x.dict,xs:[]});by.get(x.dictId).xs.push(x);}
    const entry=x=>{
      const plain=x.html.replace(/<[^>]+>/g,' ').replace(/&(?:amp|lt|gt|quot|nbsp);/g,e=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&nbsp;':' '}[e])).replace(/\s+/g,' ').trim(),matches=[...plain.matchAll(/[\u0710-\u072f][\u0710-\u074f\u0300-\u036f\u200c\u200d]*/gu)],at=matches.find(m=>x.matched.includes(fold(m[0])))?.index||0,start=Math.max(0,at-45);
      const text=(start?'… ':'')+plain.slice(start,start+190)+(plain.length>start+190?' …':'');
      const snip=host.heFix(host.esc(text)).replace(/[\u0710-\u074f]+/gu,'<bdi lang="syr" dir="rtl">$&</bdi>');
      const html=host.heFix(/Gesenius/.test(x.dict)&&window.GAbk?window.GAbk.mark(x.html):window.GreekAbbreviations?window.GreekAbbreviations.mark(x.html,x.dict):x.html);
      return `<details class="wcDE"><summary><b dir="auto">${host.esc(x.head)}</b> <span class="snip" dir="ltr">${snip}</span></summary><button type="button" class="wcDGo wcSyDictGo" data-id="${host.esc(x.dictId)}" data-name="${host.esc(x.dict)}" data-q="${host.esc(x.query)}">↗ ${host.esc(I18N.t('Wörterbuch'))}</button><div class="dbody" dir="ltr">${html}</div></details>`;
    };
    done([...by].map(([id,d])=>`<div class="wcD" data-sy-dict="${host.esc(id)}"><div class="wcDH"><span>${host.esc(d.name)}</span><small>${d.xs.length}</small></div>${d.xs.slice(0,3).map(entry).join('')}${d.xs.length>3?`<div class="wcDMore" hidden>${d.xs.slice(3).map(entry).join('')}</div><button type="button" class="fmAll wcDMoreB" data-n="${d.xs.length-3}">${host.esc(I18N.t('+ {} weitere',d.xs.length-3))}</button>`:''}</div>`).join(''));
  }
  // Field supplies lexical statistics only for exact, single-word MT anchors.
  let wcHexP = null;
  const loadHexRen = () => wcHexP || (wcHexP = lazyScript('hexapla-word-index.js', () => window.HEXAPLA_WORD_INDEX).catch(() => { wcHexP = null; return null; }));
  const WC_TR_HEX = new Set(['Aquila','Symmachus','Theodotion']);
  function wcFieldNotes(refs) {
    const index=window.HEXAPLA_WORD_INDEX,e=host.esc;
    return [...new Set((refs||[]).flatMap(r=>r.fieldIds||[]))].map(id=>{
      const r=index?.rows[id];if(!r)return '';
      return `<details class="wcFieldNote" data-hx-source="${id}"><summary>${e(r.ref)} · Field ${r.volume===2?'II':'I'}, ${e(String(r.page))} · <bdi lang="grc">${e(r.head)}</bdi></summary><div class="wcHexOriginal"></div></details>`;
    }).join('');
  }
  host.$('#formsPanel').addEventListener('toggle', async event => {
    const details = event.target;
    if (!details.matches?.('[data-hx-source]') || !details.open || details.dataset.loaded) return;
    details.dataset.loaded = '1';
    const index=await loadHexRen();
    const row = index?.rows[+details.dataset.hxSource];
    if (!row) return;
    const match = /^(.*) (\d+:\d+)$/.exec(row.ref), target = details.querySelector('.wcHexOriginal');
    try {
      const data = await lazyScript('hexapla-data/' + match[1].replace(/ /g,'_') + '.js', () => window.HEXAPLA_DATA?.[match[1]]);
      const unit = data.verses[match[2]][row.unit], e = host.esc;
      target.innerHTML = `<p lang="grc">${e(unit.t)}</p>` + (unit.fn || []).map(key => {
        const note = data.notes[key];
        return note ? `<p><b>${e(key.split('.').at(-1))}</b> <span lang="en">${e(note.en || '')}</span></p><p lang="la">${e(note.la || '')}</p>` : '';
      }).join('');
    } catch { delete details.dataset.loaded; target.textContent = I18N.t('Nicht verfügbar'); }
  }, true);
  // Septuaginta: häufigste griechische Lemmata für dieses hebräische Lemma (CATSS-Zuordnung + lxx-morph, Index oshb-lxx.js); Klick öffnet die griechische Wortkarte
  async function wcLxx(token) {
    const { lemma } = fmCur;
    const X = await loadLxx();
    if (token !== wcToken || !X || !window.Lxx) return;
    const r = window.Lxx.renderings(X, lemma), box = host.$('#wcLxx');
    if (!r || !r.list.length || !box) return;
    const mx = r.list[0].n;
    box.hidden = false;
    box.innerHTML = `<h4>${host.esc(I18N.t('Wiedergabe in der Septuaginta'))} <small>${host.esc(I18N.t('{} Zuordnungen · {} griechische Wörter', wcNum(r.total), wcNum(r.kinds)))}</small></h4>
      <div class="wcLx">${r.list.slice(0, 10).map(x => `<div class="wcLxR">${x.g.includes(' ') ? `<span class="g" lang="grc">${host.esc(x.g)}</span>` : `<button type="button" class="g wcGL" lang="grc" data-gl="${host.esc(x.g)}" title="${host.esc(I18N.t('Griechische Wortkarte öffnen'))}">${host.esc(x.g)}</button>`}<span class="b"><i style="width:${Math.max(2, x.n / mx * 100).toFixed(1)}%"></i></span><small>${wcNum(x.n)}</small></div>`).join('')}</div>
      <p class="muted wcLxN">${host.esc(I18N.t('Nach der Wort-für-Wort-Zuordnung von CATSS; die griechischen Wörter sind auf ihr Lemma zurückgeführt (lxx-morph), ohne Artikel und – wo das hebräische Wort Vorsilbe oder Suffix hat – ohne Präposition und Pronomen. Klick auf ein Wort öffnet seine Wortkarte.'))}</p>`;
  }
  // Übersetzungsstatistik („Wie wird das Wort übersetzt?“): Liste der Wiedergaben einer wortgenau zugeordneten Fassung, je Zeile ein Balken (Breite = Anteil) –
  // deutsch (interlin-ren.js: Zunz, Breuer, Philippson, Herxheimer; Gruppen nach deutscher Grundform, mit Formen und Stellen), griechisch (Septuaginta, oshb-lxx.js)
  // und aramäisch (Targumim, targum-ren.js). Zeilen der deutschen Fassungen lassen sich aufklappen (Formen mit Anzahl, Stellen mit hebräischer Form und deutschem Segment);
  // Wiedergaben mit nur einem Beleg stehen zusammen unter „Einzelbelege“. Gleich geschriebene Lemmata (Homonyme) lassen sich über eine eigene Zeile umschalten.
  let ilRenP = null, wcTrState = null;
  let lxxRenP = null, witnessRenP = null;
  const loadWitnessRen = () => witnessRenP || (witnessRenP = lazyScript('witness-ren.js', () => window.WITNESS_REN).catch(() => { witnessRenP = null; return null; }));
  const WC_TR_WITNESSES = { Samaritan: 'he', Peshitta: 'syr' };
  // alte Fassungen (Septuaginta, Targumim, Qumran) schon ab einem zugeordneten Beleg zeigen – bei seltenen Wörtern ist oft nur eine Stelle zugeordnet
  const WC_TR_ANCIENT = new Set(['LXX', 'O', 'PJ', 'N', 'TJ', 'Q']);
  let wcTrMore = false; try { wcTrMore = localStorage.getItem('wcTrMore') === '1'; } catch { /* egal */ }
  let qRenP = null; // Lesarten der Qumran-Rollen je Lemma (tools/dss/ren.py)
  const loadQRen = () => qRenP || (qRenP = lazyScript('qumran-ren.js', () => window.QUMRAN_REN).catch(() => { qRenP = null; return null; }));
  const loadLxxRen = () => lxxRenP || (lxxRenP = lazyScript('lxx-ren.js', () => window.LXX_REN).catch(() => { lxxRenP = null; return null; }));
  const loadIlRen = () => ilRenP || (ilRenP = (async () => {
    const revision = host.ilRevision;
    const [built] = await Promise.all([lazyScript('interlin-ren.js', () => window.INTERLIN_REN), host.loadIL([])]);
    if (revision !== host.ilRevision) return loadIlRen();
    const all = built || { books: host.ilPrivateRen ? host.ilPrivateRen.books : [], tr: {} };
    all.tr = all.tr || {};
    delete all.tr.BuberRosenzweig;
    if (host.ilPrivateRen && JSON.stringify(all.books) === JSON.stringify(host.ilPrivateRen.books)) all.tr.BuberRosenzweig = host.ilPrivateRen.tr.BuberRosenzweig;
    window.INTERLIN_REN = all;
    return all;
  })().catch(() => { ilRenP = null; return null; }));
  const WC_TR_DE = new Set(['Mendelssohn', 'BuberRosenzweig', 'Zunz', 'Breuer', 'Philippson', 'Herxheimer', 'Goldschmidt', 'Hirsch', 'JuliusHirsch', 'Wolf']);
  const WC_TR_LABEL = { JPS1985: 'JPS (1985)', Mendelssohn: 'Mendelssohn (1815)', Wolf: 'Wolf', BuberRosenzweig: 'Buber/Rosenzweig', Zunz: 'Zunz (1838)', Breuer: 'Breuer', Philippson: 'Philippson', Herxheimer: 'Herxheimer', Goldschmidt: 'Goldschmidt (1921)', Hirsch: 'S. R. Hirsch', JuliusHirsch: 'Julius Hirsch', LXX: 'Septuaginta', Aquila:'Aquila', Symmachus:'Symmachus', Theodotion:'Theodotion', O: 'Onkelos', PJ: 'Pseudo-Jonathan', N: 'Neofiti 1', TJ: 'Targum Jonathan', Q: 'Qumran-Rollen', Samaritan: 'Samaritanus', Peshitta: 'Peschitta' };
  // Porträt im Quell-Chip (wie in der Interlinear-Auswahl): Schlüssel der Fassung -> Name in portraits/index.js; fehlt das Bild, bleibt der Chip ohne
  // Vers-Vorschau in der Wortkarte: Text aus der dort gewählten Fassung (Tabelle: „Übersetzung unter den Formen“, Überblick: Quell-Chip der Übersetzungsstatistik);
  // der Versionstitel wird wie in der Interlinear-Ansicht über IL_VT erkannt. „aus“ oder keine Auswahl: wie überall (null)
  const WC_TR_VT = { JPS1985: /^Tanakh:? The Holy Scriptures,? published by JPS/, O: host.IL_VT.Onkelos, PJ: host.IL_VT['Pseudo-Jonathan'], N: host.IL_VT.Neofiti, TJ: host.IL_VT.Jonathan, LXX: /^Septuaginta \(CATSS(?:, Judges A \(Codex Alexandrinus\))?\)$/, Q: /^Qumran-Rollen \(ETCBC DSS\)/, Peshitta:/^ETCBC Peshitta/, Samaritan:/^Samaritanischer Pentateuch/ };
  function wcDefaultSource(keys) {
    for (const title of host.getBibleTranslations?.() || []) { const key = keys.find(k => (host.IL_VT[k] || WC_TR_VT[k])?.test(title)); if (key) return key; }
    return keys[0];
  }
  const RTL = l => l === 'arc' || l === 'he' || l === 'syr';
  function wcHovPick(a) {
    // Hebrew equivalents need the annotated MT even when opened from a Greek card.
    if (a.closest('#wcHebrew') && a.dataset.sameLemma) {
      return { vt: '^Septuaginta \\(CATSS', rtl: false, label: 'Septuaginta', greek: fmCur?.lemma, lem: a.dataset.sameLemma, mt: true };
    }
    if (fmCur && fmCur.targum && a.closest('.fmRL') && a.dataset.gvt) {
      return { vt: '^' + a.dataset.gvt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', rtl: true, label: 'Targum', targum: fmCur.targum };
    }
    if (fmCur && fmCur.greek && a.closest('.fmRL')) {
      const vt = a.dataset.gvt;
      return { vt: vt ? '^' + vt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$' : '^Septuaginta', rtl: false, label: 'Septuaginta', greek: fmCur.lemma };
    }
    if (a.closest('#wcQum') && fmCur?.lem) { // Qumran-Zeile: Wort mit dem Lemma der Karte markieren
      const qk = String(fmCur.lem[0]).replace(/[^\u05D0-\u05EA]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
      return { vt: '^Qumran', rtl: true, label: 'Qumran', qumKey: qk };
    }
    const k = a.closest('#fmBody') ? (fmTrData ? fmTrCur() : 'off') : a.closest('#wcBody') ? (wcTrLive() ? wcTrLive().cur : 'off') : 'off';
    if(WC_TR_HEX.has(k))return {lem:a.dataset.sameLemma||fmCur?.lemma};
    const sameLemma=a.dataset.sameLemma;
    const lem = sameLemma || (fmCur && !fmCur.family && !fmCur.greek && !fmCur.targum ? fmCur.lemma : null); // das Wort der Wortkarte wird in der Vorschau markiert
    if (!k || k === 'off' || (fmCur && fmCur.greek)) return lem ? { lem } : null;
    const re = WC_TR_VT[k] || host.IL_VT[k] || new RegExp(String(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return { vt: re.source, rtl: RTL(WC_TR_WITNESSES[k]) || k === 'O' || k === 'PJ' || k === 'N' || k === 'TJ', label: WC_TR_LABEL[k] || k, lem, targetForm:a.dataset.targetForm || '', targetPosition:Number(a.dataset.targetPosition)||null };
  }
  const WC_TR_PIC = { JPS1985: 'The Holy Scriptures, published by JPS', Mendelssohn: 'Mendelssohn', Wolf: 'Wolf, Das Buch Samuel', Zunz: 'Zunz', Breuer: 'Raphael Breuer', Philippson: 'Philippson', Herxheimer: 'Herxheimer', Goldschmidt: 'Goldschmidt', Hirsch: 'Samson Raphael Hirsch', JuliusHirsch: 'Julius Hirsch', LXX: 'Septuaginta', O: 'Targum Onkelos', PJ: 'Targum Pseudo-Jonathan', N: 'Targum Neofiti', Q: 'Qumran', Samaritan: 'Samaritan Pentateuch', Peshitta: 'Peshitta', BuberRosenzweig: 'Martin Buber gemeinsam mit Franz Rosenzweig' };
  host.$('#formsPanel').addEventListener('error',e=>{if(e.target.matches?.('img.wcTrPic'))e.target.remove();},true);
  const wcTrPic = k => { const pic = WC_TR_PIC[k] && host.portraitOf(WC_TR_PIC[k]); return pic ? `<img class="wcTrPic" src="portraits/${encodeURIComponent(pic.img)}" alt="" loading="lazy">` : ''; };
  // Stellen: Buch*1000000 + Kapitel*1000 + Vers als Differenzen (Basis 36) -> Zahlen
  function unB36(str) { let prev = 0; return String(str || '').split('.').filter(Boolean).map(x => (prev += parseInt(x, 36))); }
  // Bestimmung des hebräischen Worts -> Filtermerkmale (Binjan, Form, Person, Genus, Numerus, Status, Suffix)
  const WC_TR_DIMS = [['stem', 'Binjan'], ['tense', 'Form'], ['person', 'Person'], ['gender', 'Genus'], ['number', 'Numerus'], ['state', 'Status'], ['suffix', 'Suffix']];
  const wcFeatCache = new Map();
  function wcFeat(code, lemma) {
    if (wcFeatCache.has(code)) return wcFeatCache.get(code);
    let d = null; try { d = window.Morph && window.Morph.decode(code, lemma); } catch { d = null; }
    const seg = d && d.segs[d.main] || {}, f = {};
    if (seg.stem) f.stem = seg.stem;
    if (seg.tense) f.tense = seg.tense === 'P' ? 'Partizip passiv' : seg.tense;
    String(seg.info || '').split(', ').forEach(t => {
      if (/Pers\./.test(t)) f.person = t; else if (/^(m\.|f\.|c\.|m\.\/f\.)$/.test(t)) f.gender = t; else if (/^(Sg\.|Pl\.|Du\.)$/.test(t)) f.number = t; else if (/absolut|constructus|bestimmt/.test(t)) f.state = t;
    });
    f.suffix = d && d.segs.some(x => x.suffix) ? 'mit Suffix' : 'ohne Suffix';
    wcFeatCache.set(code, f); return f;
  }
  // Quellen der Übersetzungsstatistik für ein Lemma: {src: {Fassung: {lang, labels, cells}}, keys, IR}
  // labels[g].forms: deutsche Fassungen [Grundform, [Form, Anzahl], …]; Septuaginta und Targumim [Lemma]
  async function wcTrSources(lemma) {
    const [IR, LR, TR, QR, WR, HR, JR] = await Promise.all([loadIlRen(), loadLxxRen(), loadTgRen(), loadQRen(), loadWitnessRen(), loadHexRen(), loadTjRen()]);
    const src = {};
    if (IR) for (const [tr, M] of Object.entries(IR.tr)) { const x = M[lemma]; if (!x) continue; src[tr] = { lang: tr === 'JPS1985' ? 'en' : 'de', labels: x[0].map(f => ({ forms: f })), cells: x[1].map(([g, code, n, refs, f]) => ({ g, code, n, refs, f })), para: x[2] || {} }; }
    const lx = LR && LR[lemma];
    if (lx) { // Wortgruppen aus Inhaltswort + Funktionswort (z. B. „σκότος αὐτός“) zählen als das Inhaltswort; die Originalformen bleiben je Beleg erhalten
      const FN = new Set(['αὐτός', 'ὁ', 'καί', 'σύ', 'ἐγώ', 'οὗτος', 'ἐν', 'ἐκ', 'εἰς', 'πρός', 'ἐπί', 'ὅς', 'μή', 'οὐ', 'δέ', 'γάρ', 'ἐάν', 'ὅτι', 'ἵνα', 'ἄν', 'τε']);
      const labels = lx[0].map(g => ({ forms: [g], other: g === '*' })), idx = new Map(labels.map((L, i) => [L.forms[0], i])), map = labels.map((L, i) => {
        const w = L.forms[0].split(' ');
        if (L.other || w.length < 2) return i;
        const core = w.filter(x => !FN.has(x)); if (!core.length || core.length === w.length) return i;
        const k = core.join(' '); if (!idx.has(k)) { idx.set(k, labels.length); labels.push({ forms: [k], other: false }); } return idx.get(k);
      });
      src.LXX = { lang: 'grc', labels, cells: lx[1].map(([g, code, n, refs, forms]) => ({ g: map[g], code, n, refs, targets: forms?.map(form => [null, form]) })) };
    }
    const tg = TR && TR[lemma];
    if (tg) ['O', 'PJ', 'N'].forEach((k, i) => { const cells = tg[1].map(c => ({ g: c[0], code: c[1], n: c[2 + i], refs: c[5 + i], targets:c[8+i] })).filter(c => c.n); if (cells.length) src[k] = { lang: 'arc', labels: tg[0].map(([l, gl, id]) => ({ forms: [l], gl, targumLex:id, other: l === '*' })), cells }; });
    const tj = JR && JR[lemma];
    if (tj) src.TJ = { lang: 'arc', labels: tj[0].map(([l, gl, id]) => ({ forms: [l], gl, targumLex: id || null, other: l === '*' })), cells: tj[1].map(([g, code, n, refs, targets]) => ({ g, code, n, refs, targets })) };
    // Qumran-Rollen: was die Rollen dort haben, wo der masoretische Text das Wort hat (gleich / andere Schreibweise / andere Lesart)
    const qr = QR && QR[lemma];
    if (qr) src.Q = { lang: 'he', labels: qr[0].map(l => { if (l === '*') return { forms: ['*'], other: true }; const k = l[0], w = l.slice(2); return k === '0' ? { forms: [I18N.t('gleich (= MT)')], same: true } : { forms: [w], gl: I18N.t(k === '1' ? 'andere Schreibweise' : 'andere Lesart') }; }), cells: qr[1].map(([g, code, n, refs]) => ({ g, code, n, refs })) };
    // All indices encode references in the same book order.
    if (WR && (!IR || JSON.stringify(IR.books) === JSON.stringify(WR.books))) {
      for (const [key, lang] of Object.entries(WC_TR_WITNESSES)) {
        const grouped = WR.groups?.[key]?.[lemma], entry = grouped || WR[key][lemma];
        if (!entry) continue;
        const [labels, cells] = entry;
        src[key] = { lang, grouped:!!grouped, labels: grouped ? labels : labels.map(form => ({ forms: [form] })),
          cells: cells.map(([g, code, n, refs, form]) => ({ g, code, n, refs, form })) };
      }
    }
    if(HR && (!IR || JSON.stringify(IR.books)===JSON.stringify(HR.books)))for(const key of WC_TR_HEX){
      const entry=HR.renderings[key]?.[lemma];if(!entry)continue;
      src[key]={lang:'grc',grouped:false,labels:entry[0],cells:entry[1].map(([g,code,n,refs,form,fieldIds])=>({g,code,n,refs,form,fieldIds}))};
    }
    for (const k in src) src[k].total = src[k].cells.reduce((a, c) => a + c.n, 0);
    const keys = Object.keys(WC_TR_LABEL).filter(k => src[k]?.total >= (Object.hasOwn(WC_TR_WITNESSES, k) || WC_TR_HEX.has(k) || WC_TR_ANCIENT.has(k) ? 1 : 2));
    return { src, keys, IR: IR || WR && { books: WR.books } };
  }
  function wcScopeSources(card) {
    if (!card.family) return wcTrSources(card.lemma);
    const revision = host.ilRevision;
    if (!card.translationSources || card.translationSources.revision !== revision) {
      const promise = Promise.all(card.family.ids.map(async id => [id, await wcTrSources(id)])).then(entries => {
        const src = window.RenderingSearch.familySources(entries);
        return { src, keys: Object.keys(WC_TR_LABEL).filter(key => src[key]?.total), IR: entries[0]?.[1].IR };
      });
      card.translationSources = { revision, promise };
    }
    return card.translationSources.promise;
  }
  async function wcTrans(token) {
    const { lemma, family } = fmCur;
    const R = await wcScopeSources(fmCur);
    if (token !== wcToken || !host.$('#wcTr')) return;
    if (!R.keys.length) return;
    // Schwester-Lemmata: gleiche Konsonanten, anderes Lemma (עָנָה antworten / singen / gebeugt sein) – nur die, zu denen es eine Statistik gibt
    const LEM = window.OSHB_LEMMAS || {}, ids = (!family && LEM[lemma] && host.lemIdsFor(LEM[lemma][0])) || [], sis = [{ id: lemma, ...R }];
    for (const id of ids) { if (id === lemma) continue; const r = await wcTrSources(id); if (r.keys.length) sis.push({ id, ...r }); }
    const box = host.$('#wcTr'); if (token !== wcToken || !box) return;
    const pick = wcTrStored();
    wcTrState = { src: R.src, keys: R.keys, cur: R.keys.includes(pick) ? pick : wcDefaultSource(R.keys), open: null, IR: R.IR, f: {}, lemma, family, sis: sis.length > 1 ? sis : [], allRows: false, refLim: 12, base: lemma, tok: token };
    const wasRest = !!(fmRest && fmRest.token === token);
    if (fmRest && fmRest.token === token) { fmRestTr(fmRest.h); fmRest = null; } // Zurück/Vor: Fassung, Homonym, Filter und aufgeklappte Zeile des Verlaufseintrags
    if (!wasRest && fmTrPick !== 'off') { fmTrPick = pick; fmTrApply(); } // ein Ersatz für dieses eine Wort wird nicht gemerkt
    box.hidden = false;
    wcTrRender(); wcOverview(token, R);
  }
  // Nr. 9: Wortfeld – andere hebräische Wörter, die die Septuaginta mit denselben griechischen Wörtern wiedergibt (Überschneidung der Wiedergaben: Σ min(Anteil dieses Wortes, Anteil des anderen))
  async function wcSynonyms(token) {
    const box = host.$('#wcSyn'); if (!box) return;
    const X = await loadLxx(); if (token !== wcToken || !X || !host.$('#wcSyn')) return;
    const L = fmCur.lemma, LEM = window.OSHB_LEMMAS || {}, parse = str => { const [tot, , l] = String(str).split('|'); return { tot: +tot, m: new Map(String(l || '').split(',').filter(Boolean).map(x => { const i = x.lastIndexOf(':'); return [x.slice(0, i), +x.slice(i + 1)]; })) }; };
    if (!X.lem[L]) { box.hidden = true; return; }
    const A = parse(X.lem[L]), sc = new Map(); if (A.tot < 5 || isName(L)) { box.hidden = true; return; } // wenige Belege: Zufall; Eigennamen haben kein Wortfeld
    const roots = (await host.loadPassageStats().catch(() => null))?.roots; if (token !== wcToken || !host.$('#wcSyn')) return;
    const aram = h => window.Forms.rootInfo(roots, h)?.lang === 'arc', cons = h => String(LEM[h][0]).replace(/[^א-ת]/g, ''), hier = cons(L), arc = aram(L);
    for (const [g, n] of A.m) {
      const row = X.gr[g]; if (!row) continue;
      for (const x of String(row.split('|')[2] || '').split(',').filter(Boolean)) {
        const i = x.lastIndexOf(':'), h = x.slice(0, i); if (h === L || !LEM[h] || !X.lem[h]) continue;
        const H = parse(X.lem[h]); if (H.tot < 8) continue;
        const v = Math.min(n / A.tot, (H.m.get(g) || 0) / H.tot), e = sc.get(h) || { s: 0, best: null, bs: 0 };
        e.s += v; if (v > e.bs) { e.bs = v; e.best = g; } sc.set(h, e);
      }
    }
    const top = [...sc.entries()].filter(([h, e]) => e.s >= 0.12 && !(cons(h) === hier && aram(h) !== arc)).sort((a, b) => b[1].s - a[1].s).slice(0, 8);
    if (!top.length) { box.hidden = true; return; }
    const e = host.esc;
    box.innerHTML = `<h4>${e(I18N.t('Wortfeld'))} <small>${e(I18N.t('Wörter, die die Septuaginta mit denselben griechischen Wörtern wiedergibt'))}</small></h4><div class="wcSynL">${top.map(([h, x]) => { const l = LEM[h], g = I18N.lang === 'de' && l[2] ? l[2] : l[1]; return `<button type="button" class="wcHL wcSy" data-hl="${e(h)}" title="${e(I18N.t('Wortkarte öffnen'))}"><bdi lang="he" dir="rtl">${e(l[0])}</bdi> ${e(g)} <small>${aram(h) && !arc ? e(I18N.t('aramäisch')) + ' · ' : ''}${Math.round(x.s * 100)} % · <bdi lang="grc">${e(x.best)}</bdi></small></button>`; }).join('')}</div><p class="muted wcLxN">${e(I18N.t('Je höher der Prozentsatz, desto mehr gleiche griechische Wiedergaben. Aramäische Entsprechungen und Wörter, die nur in einem Teil der Fälle dasselbe Wort treffen, können dabei sein; das ist keine Synonymenliste im strengen Sinn.'))}</p>`;
    box.hidden = false;
  }
  // Nr. 4: Wortverbindungen im Status constructus (Nomen + folgendes Nomen) aus dem Westminster-Text (Index tools/oshb/build_colloc.py)
  const loadColloc = () => collocP || (collocP = lazyScript('oshb-colloc.js', () => window.OSHB_COLLOC).catch(() => { collocP = null; return null; }));
  let collocP = null;
  // „In Tummim erklärt“: Verse, in denen Safrans Wortkommentar dieses Wort bespricht – die Stelle, von der man kommt, zuerst, dann Deutungsfragen,
  // seltene Wörter und Herkunft. Reine Formangaben stehen nicht im Index. Der Kommentar ist deutsch, der Abschnitt deshalb nur in der deutschen Oberfläche.
  let tummimP = null; const tummimText = new Map();
  const loadTummim = () => tummimP || (tummimP = Promise.all([lazyScript('tummim-index.js', () => window.TUMMIM_INDEX), lazyScript('tummim-karten.js', () => window.TummimKarten)]).catch(() => { tummimP = null; return null; }));
  const tummimBook = rel => { if (!tummimText.has(rel)) tummimText.set(rel, Promise.resolve(host.O.read(rel)).then(d => d && d.text).catch(() => { tummimText.delete(rel); return null; })); return tummimText.get(rel); };
  async function wcTummim(token) {
    if (I18N.lang !== 'de') return;
    const { lemma, family } = fmCur, pl = fmCur.place, here = pl ? `${pl.book} ${pl.chap}:${pl.verse}` : '', got = await loadTummim(); if (token !== wcToken || !got) return;
    const [X, TK] = got, rows = [], seen = new Set();
    for (const id of family ? family.ids : [lemma]) {
      const a = X.lem[id] || [];
      for (let i = 0; i < a.length; i += 3) { const key = a[i] + ':' + a[i + 1]; if (!seen.has(key)) { seen.add(key); rows.push({ r: a[i], n: a[i + 1], k: a[i + 2] }); } }
    }
    if (!rows.length) return;
    for (const x of rows) { const [book, rel] = X.books[Math.floor(x.r / 1e6)]; Object.assign(x, { book, rel, c: Math.floor(x.r / 1000) % 1000, v: x.r % 1000 }); x.ref = `${book} ${x.c}:${x.v}`; }
    const books = [...new Set(rows.map(x => x.rel))], texts = new Map(await Promise.all(books.map(async rel => [rel, await tummimBook(rel)])));
    const box = host.$('#wcTummim'); if (token !== wcToken || !box) return;
    const list = rows.map(x => ({ ...x, b: TK.split(texts.get(x.rel)?.[x.c - 1]?.[x.v - 1])[x.n] })).filter(x => x.b)
      .sort((p, q) => (q.ref === here) - (p.ref === here) || p.k - q.k || p.r - q.r || p.n - q.n);
    if (!list.length) return;
    const e = host.esc, link = (h, x) => { try { return window.AutoRef ? window.AutoRef.link(h, { last: '', home: `${x.book} ${x.c}` }) : h; } catch { return h; } };
    const row = x => {
      const text = TK.plain([x.b.tail, ...x.b.subs].join(' ')).trim(), cut = text.length > 150 ? text.slice(0, 150).replace(/\s+\S*$/, '') + ' …' : text;
      return `<details class="wcDE wcTm"${x.ref === here ? ' open' : ''}><summary><span class="fmRL"><a data-ref="${e(x.ref)}">${e(fmBook(x.book))} ${x.c},${x.v}</a></span> ${TK.plain(x.b.head).startsWith(TK.KINDS[x.k]) ? '' : `<small class="wcTmK">${e(TK.KINDS[x.k])}</small> `}<span class="wcTmH">${host.heFix(x.b.head)}</span> <span class="snip">${host.heFix(e(cut))}</span></summary><div class="dbody" dir="ltr">${host.heFix(link(x.b.tail, x))}${x.b.subs.length ? `<ul>${x.b.subs.map(s => `<li>${host.heFix(link(s, x))}</li>`).join('')}</ul>` : ''}</div></details>`;
    };
    const N = 2, more = list.length - N;
    box.hidden = false;
    box.innerHTML = `<h4>In Tummim erklärt <small>${list.length === 1 ? '1 Erklärung' : wcNum(list.length) + ' Erklärungen'} · ${e(books.map(rel => fmBook(rows.find(x => x.rel === rel).book)).join(', '))}</small></h4>${list.slice(0, N).map(row).join('')}`
      + (more > 0 ? `<div class="wcDMore" hidden>${list.slice(N).map(row).join('')}</div><button type="button" class="fmAll wcDMoreB" data-n="${more}">${e(I18N.t('+ {} weitere', more))}</button>` : '');
  }
  async function wcColl(token) {
    const box = host.$('#wcColl'); if (!box) return;
    const C = await loadColloc(); if (token !== wcToken || !C || !host.$('#wcColl')) return;
    const list = C[fmCur.lemma]; if (!list || !list.length) { box.hidden = true; return; }
    const e = host.esc, quelle = I18N.lang === 'de' ? 'Zunz' : 'JPS 1985';
    // Übersetzung der ganzen Verbindung („Kinder Jisraël“), nicht die Grundbedeutung des anderen Wortes („Sohn“)
    const chip = ([side, other, n, surface, ref, de, en]) => { const g = I18N.lang === 'de' ? de : en; return `<a data-ref="${e(ref)}" class="wcCo" title="${e(I18N.t('Beispielstelle: {}', ref))}"><bdi lang="he" dir="rtl">${e(surface)}</bdi> <small>${wcNum(n)}×${g ? ' · ' + e(g) : ''}</small></a>`; };
    const SHOW = 10;
    box.innerHTML = `<h4>${e(I18N.t('Wortverbindungen (Status constructus)'))} <small>${e(I18N.t('Nomen im Constructus mit dem folgenden Nomen im Tanach, alle Formen zusammengezählt'))} · ${e(I18N.t('Übersetzung: {}', quelle))}</small></h4><div class="fmRL wcCoL">${list.slice(0, SHOW).map(chip).join('')}</div>${list.length > SHOW ? `<details class="wcCoMore"><summary>${e(I18N.t('+ {} weitere', list.length - SHOW))}</summary><div class="fmRL wcCoL">${list.slice(SHOW).map(chip).join('')}</div></details>` : ''}`;
    box.hidden = false;
  }
  // Nr. 6: Übersetzer im Vergleich – je Quelle ein gestapelter Balken der häufigsten Wiedergaben (Anteil an den Belegen)
  function wcOverview(token, R) {
    const box = host.$('#wcOv'); if (!box || token !== wcToken) return;
    const keys = R.keys.filter(k => R.src[k] && R.src[k].total >= 1 && R.src[k].labels && !R.src[k].grouped);
    if (keys.length < 2) { box.hidden = true; return; }
    const COL = ['#4c78a8', '#e6783c', '#3aa07b', '#d6a21e', '#b45f9a'], e = host.esc;
    const rows = keys.map(k => {
      const D = R.src[k], by = new Map();
      for (const c of D.cells) { const L = D.labels[c.g], name = !L || L.other ? I18N.t('Andere') : String(L.forms[0]); by.set(name, (by.get(name) || 0) + c.n); }
      const list = [...by.entries()].sort((a, b) => (b[0] === I18N.t('Andere')) - (a[0] === I18N.t('Andere')) || b[1] - a[1]).filter(([n]) => n !== I18N.t('Andere')).concat([...by.entries()].filter(([n]) => n === I18N.t('Andere')));
      const top = list.slice(0, 5), rest = D.total - top.reduce((a, x) => a + x[1], 0), dir = RTL(D.lang) ? 'rtl' : 'ltr';
      const pct = n => (n / D.total * 100 < 1 ? '< 1' : Math.round(n / D.total * 100)) + ' %';
      const seg = top.map(([n, c], i) => `<i style="flex:${c};background:${COL[i]}" title="${e(n + ' ' + pct(c))}"></i>`).join('') + (rest > 0 ? `<i style="flex:${rest};background:#999" title="${e(I18N.t('Andere') + ' ' + pct(rest))}"></i>` : '');
      const txt = top.map(([n, c], i) => `<span><b style="color:${COL[i]}">●</b> <bdi lang="${D.lang}" dir="${dir}">${e(n)}</bdi> ${pct(c)}</span>`).join(' · ') + (rest > 0 ? ` · <span><b style="color:#999">●</b> ${e(I18N.t('Andere'))} ${pct(rest)}</span>` : '');
      return `<div class="wcOvR"><span class="wcOvN">${e(I18N.t(WC_TR_LABEL[k]).replace(/ \(.*$/, ''))} <small>${wcNum(D.total)}</small></span><div class="wcOvB">${seg}</div><div class="wcOvT">${txt}</div></div>`;
    }).join('');
    box.innerHTML = `<details><summary><b>${e(I18N.t('Übersetzer im Vergleich'))}</b> <small>${e(I18N.t('Balken = Anteil der häufigsten Wiedergaben je Quelle'))}</small></summary><div class="wcOv">${rows}</div></details>`;
    box.hidden = false;
  }
  // Verse (Buch*1000000 + Kapitel*1000 + Vers), in denen eine Fassung das Lemma einzeln wiedergibt – für den Vergleich zweier Fassungen
  function wcTrVerses(S, k) {
    const cache = S.vs ||= {}, key = S.lemma + '|' + k;
    if (!cache[key]) {
      const seen = new Map();
      for (const cell of S.src[k].cells) {
        for (const ref of unB36(cell.refs)) seen.set(ref + '|' + (cell.lemma || S.lemma), ref);
      }
      cache[key] = seen;
    }
    return cache[key];
  }
  function wcTrCommon(S, ks) {
    const [A, ...B] = ks.map(k => wcTrVerses(S, k)), verses = new Set();
    for (const [key, ref] of A) if (B.every(b => b.has(key))) verses.add(ref);
    return verses.size;
  }
  // Fassung wählen; second (Strg/Cmd-Klick oder „Vergleichen“ in der Liste): als weitere Fassung daneben (Vergleich) – ein Klick auf eine verglichene Fassung stellt sie nach vorn
  function wcTrShow(k, second) {
    const S = wcTrState; if (!S || !S.src[k]) return; host.hovApi && host.hovApi.hide();
    if (second) {
      if (k === S.cur) return; const da = wcCmpL(S);
      if (da.includes(k)) S.cmp = da.filter(x => x !== k).join('+') || null; else if (da.length >= WC_CMP_MAX - 1 || !wcTrCommon(S, [S.cur, ...da, k])) return; else S.cmp = [...da, k].join('+');
    } else { const da = wcCmpL(S); if (da.includes(k)) { S.cmp = da.map(x => x === k ? S.cur : x).join('+'); S.cur = k; } else { S.cur = k; if (da.length && !wcTrCommon(S, [k, ...da])) S.cmp = null; } }
    S.same=null;S.sameLimits={};S.open = null; S.allRows = false; S.refLim = 12; fmTrSelect(S.cur); wcTrRender();
  }
  function wcTrCmpOff() { const S = wcTrState; if (!S) return; S.cmp = null; S.open = null; S.allRows = false; S.refLim = 12; wcTrRender(); }
  function wcTrRefs(key) { const S = wcTrState; if (!S) return; S.open = S.open === key ? null : key; S.refLim = 12; wcTrRender(); }
  function wcTrFilt(dim, val) { const S = wcTrState; if (!S) return; if (dim === '*') S.f = {}; else if (S.f[dim] === val || val == null) delete S.f[dim]; else S.f[dim] = val; S.open = null; S.refLim = 12; wcTrRender(); }
  // A homonym is a different lexical entry: rebuild the entire card and save
  // the old one in history. Keep the chosen translation, reset lexical filters.
  function wcTrLemma(id) {
    if(!fmCur||fmCur.greek||fmCur.targum||(!fmCur.family&&fmCur.lemma===id))return;
    const ids = fmCur.family?.ids || host.lemIdsFor(fmCur.lem?.[0] || '');
    if (!ids.includes(id) || !window.Forms.model(fmCur.D,id)) return;
    const S=wcTrLive();
    fmHistSave();
    const tab = fmTab === 'concordance' ? 'concordance' : 'card';
    const next={greek:false,lemma:id,info:null,tab,scroll:0,book:'',chip:null,fchip:null,
      tr:S?{lemma:id,cur:S.cur,cmp:S.cmp||null,f:{},open:null,allRows:false,refLim:12}:null};
    fmHistPush(next);openForms(id,null,tab,next);
  }
  // ----- Stellen mit Kontext: Westminster-Wörter des Verses (Lemma, Bestimmung, Form) + Segmente der Fassung aus interlin.js -----
  const wcVerseWords = new Map(); // „Genesis 18:27“ -> [{lem, code, he}] (leer, wenn der Vers nicht zu lesen war)
  let wcTrCtx = (() => { try { return localStorage.getItem('wcTrCtx') !== '0'; } catch { return true; } })(); // Kontextzeilen in den Stellenlisten (gemerkt)
  const wcMcode = (l, m) => { // wie tools/interlinear/renderings.py: Bestimmung des Hauptworts, Suffix angehängt
    const ls = l.split('/'), ms = m.slice(1).split('/'); let i = ls.findIndex(x => /\d/.test(x)); if (i < 0) i = ls.length - 1;
    const suf = ms.slice(i + 1).filter(x => x[0] === 'S');
    return m[0] + (i < ms.length ? ms[i] : ms[ms.length - 1]) + (suf.length ? '/' + suf[0] : '');
  };
  const wcClean = t => { const w = String(t).replace(/\.\.\.|[„“”‚‘’"«»,.;:!?()[\]—–…']/g, ' ').split(/\s+/).filter(Boolean); while (w.length > 1 && /^(und|der|die|das|den|dem|des)$/i.test(w[0])) w.shift(); return w.join(' ').toLowerCase(); };
  async function wcTrCtxLoad(refs) {
    const need = [...new Set(refs)].filter(r => !wcVerseWords.has(r));
    if (!need.length) return;
    let res = null; try { res = await host.LK.texts(need, 'he', true); } catch { res = null; }
    for (const r of need) {
      const t = res && res[r], ws = [];
      if (t && t.items && /westminster/i.test(t.versionTitle || '')) {
        const re = /<span class="w" data-l="([^"]*)" data-m="([^"]*)"[^>]*>([^<]*)/g, html = t.items.join(' '); let m;
        while ((m = re.exec(html))) { // fk/fr: Schlüssel und Form wie in der Formentabelle (Forms.analyze) – bindet eine Stelle an genau eine Form
          const a = window.Forms ? window.Forms.analyze(m[3], m[2], m[1]) : null;
          ws.push({ lem: (m[1].split('/').find(x => /\d/.test(x)) || '').trim(), code: wcMcode(m[1], m[2]), he: m[3].replace(/[֑-ֽ֯]/g, ''), fk: a ? a.key : '', fr: a ? a.raw : '' });
        }
      }
      wcVerseWords.set(r, ws);
    }
  }
  // Vorkommen des Lemmas in einem Vers mit dem deutschen Segment der Fassung (nur Segmente, die diesem Wort allein zugeordnet sind – wie in der Zählung)
  function wcTrOcc(tr, ref, lemma) {
    const IL = window.INTERLIN, ws = wcVerseWords.get(ref) || [], m = /^(.*) (\d+:\d+)$/.exec(ref);
    if (!WC_TR_DE.has(tr) && !(tr === 'JPS1985' && window.JPS_INTERLINEAR?.[m?.[1]])) return ws.map((w, k) => ({ i: k + 1, he: w.he, code: w.code, de: '', cl: '' })).filter((w, k) => ws[k].lem === lemma); // Septuaginta/Targum: nur die hebräische Form, die Wiedergabe ist die Zeile selbst
    const segs = tr === 'JPS1985' ? (window.JPS_INTERLINEAR[m[1]][m[2]] || []).filter(x => x[0]?.length) : m && IL && IL[tr] && IL[tr][m[1]] && IL[tr][m[1]][m[2]]; if (!segs || !ws.length) return [];
    const per = new Map();
    segs.forEach(([idx, t], k) => { const c = idx.filter(i => i >= 1 && i <= ws.length && ws[i - 1].lem && ws[i - 1].lem !== '853'); if (c.length === 1) (per.get(c[0]) || per.set(c[0], []).get(c[0])).push([k, t]); });
    const out = [];
    per.forEach((xs, i) => { const w = ws[i - 1]; if (w.lem !== lemma) return; out.push({ i, he: w.he, code: w.code, de: xs.map(([k, t], j) => (j ? (k === xs[j - 1][0] + 1 ? ' ' : ' … ') : '') + t).join(''), cl: wcClean(xs.map(x => x[1]).join(' ')), ks: xs.map(x => x[0]), segs }); });
    return out.sort((a, b) => a.i - b.i);
  }
  // Kontext einer Stelle: hebräisch ±4 Wörter um das Wort, Übersetzung ±7 Segmente um die Wiedergabe (in ihrer eigenen Wortfolge); das Wort hervorgehoben
  function wcTrContext(ref, o, lang, alle) { // alle: weitere Vorkommen im Vers, die ebenfalls hervorgehoben werden
    if (!o) return '';
    const ws = wcVerseWords.get(ref) || [], i = o.i - 1, W = 4, S = 7;
    const he = ws.length ? (i - W > 0 ? '… ' : '') + ws.slice(Math.max(0, i - W), i + W + 1).map((w, k) => { const j = Math.max(0, i - W) + k; return j === i || alle?.i.has(j + 1) ? `<mark>${host.esc(w.he)}</mark>` : host.esc(w.he); }).join(' ') + (i + W + 1 < ws.length ? ' …' : '') : '';
    let de = '';
    if (o.segs && o.ks && o.ks.length) {
      const a = Math.max(0, Math.min(...o.ks) - S), b = Math.min(o.segs.length, Math.max(...o.ks) + S + 1), mark = alle?.ks || new Set(o.ks);
      de = (a > 0 ? '… ' : '') + o.segs.slice(a, b).map(([, t], k) => mark.has(a + k) ? `<mark>${host.esc(t)}</mark>` : host.esc(t)).join(' ').replace(/\s+([,.;:!?])/g, '$1') + (b < o.segs.length ? ' …' : '');
    }
    if (!he && !de) return '';
    return `<div class="wcCx">${he ? `<span class="wcCxHe" lang="he" dir="rtl">${he}</span>` : ''}${de ? `<span class="wcCxDe" lang="${lang}" dir="auto">${de}</span>` : ''}</div>`;
  }
  function wcSameHtml(S,D){
    if(S.same==null)return '';
    const label=D.labels[+S.same]?.forms[0];if(!label)return '';
    const matches=D.lang==='de'||D.lang==='en' ? window.RenderingSearch.find(S.IR,S.cur,label) : window.RenderingSearch.findAncient({LXX:window.LXX_REN,targum:window.TARGUM_REN,witness:window.WITNESS_REN,hexapla:window.HEXAPLA_WORD_INDEX},S.cur,D.labels[+S.same]);
    const LEM=window.OSHB_LEMMAS||{};
    const t=(s,...a)=>host.esc(I18N.t(s,...a));
    return `<section class="wcSame"><h5>${t('Gleiche Wiedergabe')}: <bdi lang="${D.lang}" dir="${RTL(D.lang)?'rtl':'ltr'}">${host.esc(label)}</bdi> · ${t(WC_TR_LABEL[S.cur])}<button type="button" class="wcSameClose" aria-label="${t('Schließen')}">✕</button></h5>
      <p class="muted">${t(D.lang==='de' ? 'Gleiche deutsche Grundform in dieser Übersetzung, über alle erfassten Tanachstellen. Das bedeutet keine identische Bedeutung im Kontext; Wortformfilter gelten hier nicht.' : 'Gleiches Lexem bzw. gleiche Wortform oder Wortgruppe in dieser Quelle, über alle erfassten Tanachstellen. Wortformfilter gelten hier nicht.')}</p>
      <p>${t('{} Wörter · {} zugeordnete Belege',wcNum(matches.length),wcNum(matches.reduce((n,x)=>n+x.count,0)))}</p>
      ${matches.map(x=>{const lem=LEM[x.lemma],lim=S.sameLimits?.[x.lemma]||60;
        return `<details class="wcSameEntry" data-lemma="${host.esc(x.lemma)}"><summary><bdi lang="he" dir="rtl">${host.esc(lem?.[0]||x.lemma)}</bdi> ${host.esc(lem?(I18N.lang==='de'&&lem[2]?lem[2]:lem[1]):'')} ${x.languages.includes('arc')?' ('+t('Aramäisch')+')':''} · ${x.count===1?t('1 Beleg'):t('{} Belege',wcNum(x.count))}${x.lemma===S.lemma?' · '+t('Aktuelles Wort'):''}</summary>
        <button type="button" class="wcHL" data-hl="${host.esc(x.lemma)}">${t('Wortkarte öffnen')}</button>
        <p lang="${D.lang}" dir="${RTL(D.lang)?'rtl':'ltr'}">${x.forms.map(([f,n])=>host.esc(f)+' ('+wcNum(n)+')').join(' · ')}</p>
        <div class="fmRL">${x.refs.slice(0,lim).map(num=>{const book=S.IR.books[Math.floor(num/1e6)],c=Math.floor(num/1000)%1000,v=num%1000,ref=book+' '+c+':'+v;return `<a data-ref="${host.esc(ref)}" data-same-lemma="${host.esc(x.lemma)}">${host.esc(fmBook(book))} ${c}:${v}</a>`;}).join(' · ')}${x.refs.length>lim?`<button type="button" class="wcSameMore" data-lemma="${host.esc(x.lemma)}" data-limit="${lim+60}">${t('weitere {} Stellen zeigen',wcNum(Math.min(60,x.refs.length-lim)))}</button>`:''}</div></details>`;
      }).join('')}
    </section>`;
  }
  function wcTrLemmaCaption(lemma) {
    return lemma ? ` <small class="wcFormLemma" dir="auto">${host.esc(wcLemmaLabel(lemma))}</small>` : '';
  }
  function wcTrRender() {
    const S = wcTrState, box = host.$('#wcTr'); if (!S || !box) return;
    const D = S.src[S.cur], fk = Object.keys(S.f), de = D.lang === 'de', LEM = window.OSHB_LEMMAS || {};
    const gloss = id => { const l = LEM[id]; return l ? (I18N.lang === 'de' && l[2] ? l[2] : l[1]) : ''; };
    const srcName = k => I18N.t(WC_TR_LABEL[k]).replace(/ \(.*$/, '');
    const match = (c, skip) => { const f = wcFeat(c.code, c.lemma || S.lemma); return fk.every(k => k === skip || f[k] === S.f[k]); };
    // Filter: je Merkmal die vorkommenden Werte mit Anzahl (gezählt unter den übrigen gewählten Filtern)
    const dims = WC_TR_DIMS.map(([k, name]) => {
      const cnt = new Map();
      D.cells.forEach(c => { if (!match(c, k)) return; const v = wcFeat(c.code, c.lemma || S.lemma)[k]; if (v) cnt.set(v, (cnt.get(v) || 0) + c.n); });
      return { k, name, vals: [...cnt].sort((a, b) => b[1] - a[1]) };
    }).filter(d => d.vals.length > 1 || S.f[d.k]);
    // Gruppen unter dem Filter; Stellen je Gruppe in der Reihenfolge des Tanach (Doppelte bleiben: zwei Vorkommen im Vers = zwei Zeilen)
    const gn = new Map(), grefs = new Map();
    D.cells.forEach(c => { if (!match(c)) return; gn.set(c.g, (gn.get(c.g) || 0) + c.n); if (c.refs) { const a = grefs.get(c.g) || grefs.set(c.g, []).get(c.g); unB36(c.refs).forEach((num,j) => a.push({ num, code: c.code, g: c.g, lemma: c.lemma, form:c.targets?.[j]?.[1] || c.form, position:c.targets?.[j]?.[0], fieldIds:c.fieldIds })); } });
    grefs.forEach(a => a.sort((x, y) => x.num - y.num));
    const gs = [...gn].map(([g, n]) => ({ ...D.labels[g], g, n, lang: D.labels[g] && D.labels[g].same ? I18N.lang : D.lang, refs: grefs.get(g) }))  /* Qumran „gleich …“: Text der Oberfläche, nicht hebräisch */.sort((a, b) => (!!a.other - !!b.other) || b.n - a.n);
    const tot = gs.reduce((a, g) => a + g.n, 0), all = D.total;
    const pct = n => { const p = n / tot * 100; return (p < 1 ? '< 1' : String(Math.round(p))) + ' %'; };
    const lab = g => g.other ? I18N.t('Andere') : g.forms[0];
    // Einzelbelege: Wiedergaben mit nur einem Beleg zusammengefasst (wenn es genug sind und daneben noch andere stehen)
    const ones = gs.filter(g => g.n === 1 && !g.other), fold = !WC_TR_HEX.has(S.cur) && ones.length >= 3 && ones.length < gs.length;
    const main = fold ? gs.filter(g => g.n !== 1 || g.other) : gs, CAP = 8;
    const shown = S.allRows ? main : main.slice(0, CAP);
    // abweichende Deutung: dieselbe Grundform ist bei einem gleich geschriebenen Lemma deutlich häufiger -> die Fassung liest hier wohl das andere Wort
    const sisIdx = S.sis.filter(s => s.id !== S.lemma && s.src[S.cur]).map(s => { const d = s.src[S.cur], m = new Map(); d.cells.forEach(c => { const L = d.labels[c.g]; if (L && !L.other) m.set(L.forms[0], (m.get(L.forms[0]) || 0) + c.n); }); return { id: s.id, m, total: d.total }; });
    const hint = g => {
      if (g.other || !sisIdx.length || RTL(D.lang)) return null; // Targum: aramäische Lexeme sind oft selbst Homonyme
      const share = g.n / tot; if (share >= 0.1) return null; let best = null;
      for (const s of sisIdx) { const n2 = s.m.get(g.forms[0]) || 0, sh = n2 / s.total; if (n2 >= 3 && n2 > g.n && sh >= 0.1 && sh >= 4 * share && (!best || sh > best.sh)) best = { id: s.id, sh }; }
      return best && gloss(best.id) ? I18N.t('{} liest hier wohl „{}“', srcName(S.cur), gloss(best.id)) : null;
    };
    // ----- Stellen einer aufgeklappten Zeile -----
    const BOOKS = S.IR && S.IR.books || [];
    const refOf = num => BOOKS[Math.floor(num / 1e6)] + ' ' + (Math.floor(num / 1000) % 1000) + ':' + (num % 1000);
    let formSets = null;
    const fset = g => { if (!formSets) { formSets = new Map(); D.labels.forEach((L, i) => formSets.set(i, new Set(L.forms.slice(1).map(f => String(f[0]).toLowerCase())))); } return formSets.get(g) || new Set(); };
    const anyForm = cl => { fset(0); for (const s of formSets.values()) if (s.has(cl)) return true; return false; };
    const ctx = (items, key, withLabel) => {
      const lim = Math.min(items.length, S.refLim), part = items.slice(0, lim), refs = part.map(it => refOf(it.num));
      if (refs.some(r => !wcVerseWords.has(r)) || (!Object.hasOwn(WC_TR_WITNESSES, S.cur) && !host.ilHas(refs) && !S.ilFail)) { // Kontext nachladen, dann neu zeichnen
        if (!S.loading) { S.loading = true; Promise.all([Object.hasOwn(WC_TR_WITNESSES, S.cur) || host.loadIL(host.ilBooksOf(refs)), wcTrCtxLoad(refs)]).then(([IL]) => { S.loading = false; if (!IL) S.ilFail = true; if (wcTrState === S && S.open === key) wcTrRender(); }, () => { S.loading = false; S.ilFail = true; }); }
      }
      const occs = new Map(), used = new Map(), hs = withLabel ? new Map(ones.map(g => [g.g, hint(g)])) : null; let lb = null, html = '';
      part.forEach((it, j) => {
        const r = refs[j], bk = Math.floor(it.num / 1e6);
        const lemma = it.lemma || S.lemma, occurrenceKey = r + '|' + lemma;
        if (!occs.has(occurrenceKey)) { occs.set(occurrenceKey, wcTrOcc(S.cur, r, lemma)); used.set(occurrenceKey, new Set()); }
        const u = used.get(occurrenceKey), mine = fset(it.g); let o = null, bs = -1;
        occs.get(occurrenceKey).forEach(x => { if (u.has(x.i)) return; const s = (x.code === it.code ? 4 : 0) + (mine.has(x.cl) ? 2 : anyForm(x.cl) ? 0 : 1); if (s > bs) { bs = s; o = x; } });
        if (o) u.add(o.i);
        if (bk !== lb) { html += `<div class="bk">${host.esc(fmBook(BOOKS[bk]))}</div>`; lb = bk; }
        const cv = (Math.floor(it.num / 1000) % 1000) + (I18N.lang === 'de' ? ',' : ':') + (it.num % 1000);
        html += `<div class="ln"><a data-ref="${host.esc(r)}"${it.form ? ` data-target-form="${host.esc(it.form)}"` : ''}${it.position ? ` data-target-position="${it.position}"` : ''}${it.lemma ? ` data-same-lemma="${host.esc(it.lemma)}"` : ''}>${cv}</a><span class="he" lang="he" dir="rtl">${o ? host.esc(o.he) : ''}${wcTrLemmaCaption(it.lemma)}</span><span class="de" lang="${de ? 'de' : D.lang}" dir="${RTL(D.lang) ? 'rtl' : 'ltr'}">${o && o.de ? host.esc(o.de) : S.cur === 'Q' ? (D.labels[it.g].same ? '=' : host.esc(D.labels[it.g].forms[0])) : !de ? host.esc(it.form || D.labels[it.g].forms[0]) : withLabel ? `<span class="muted">${host.esc(D.labels[it.g].forms[0])}</span>` : ''}${hs && hs.get(it.g) ? ` <small class="hint">${host.esc(hs.get(it.g))}</small>` : ''}</span>${wcTrCtx ? wcTrContext(r, o, de ? 'de' : D.lang) : ''}</div>`;
      });
      const rest = items.length - lim, STEP = 300;
      const more = rest > 0 ? `<div class="mr"><button type="button" class="wcTrMoreRefs" dir="auto" data-to="${lim + Math.min(rest, STEP)}">${host.esc(rest <= STEP ? I18N.t('alle {} Stellen zeigen', wcNum(items.length)) : I18N.t('weitere {} Stellen zeigen', wcNum(STEP)))}</button></div>` : '';
      const tgl = `<div class="cxT"><button type="button" class="wcTrCtxT" aria-pressed="${wcTrCtx}">${host.esc(I18N.t(wcTrCtx ? 'Kontext ausblenden' : 'Kontext zeigen'))}</button></div>`;
      return `<div class="fmRL wcTrCx${wcTrCtx ? ' withCx' : ''}">${tgl}${html}${more}</div>`;
    };
    const detail = g => {
      const fm = g.forms.slice(1), sum = fm.reduce((a, f) => a + f[1], 0), gAll = D.cells.reduce((a, c) => a + (c.g === g.g ? c.n : 0), 0), h = hint(g);
      return `<div class="wcTrX">${h ? `<p class="wcTrHint" dir="auto">${host.esc(h)} <span class="muted">– ${host.esc(I18N.t('diese Wiedergabe ist bei dem gleich geschriebenen Wort deutlich häufiger.'))}</span></p>` : ''}
        ${fm.length ? `${D.grouped ? `<details class="wcTrForms"><summary>${host.esc(I18N.t('{} belegte Originalformen',wcNum(fm.length)))}</summary>` : ''}<div class="wcTrFm"><span class="muted">${host.esc(I18N.t('Formen:'))}</span>${fm.map(([f, n]) => `<span class="fm" lang="${D.lang}" dir="${RTL(D.lang) ? 'rtl' : 'ltr'}">${host.esc(f)} <small>${wcNum(n)}</small></span>`).join('')}${sum < gAll ? `<span class="muted">${host.esc(I18N.t('… und weitere Formen'))}</span>` : ''}${fk.length ? `<span class="muted">(${host.esc(I18N.t('ohne Filter gezählt'))})</span>` : ''}</div>${D.grouped ? '</details>' : ''}` : ''}
        ${g.refs ? ctx(g.refs, String(g.g)) : ''}${WC_TR_HEX.has(S.cur)?wcFieldNotes(g.refs):''}</div>`;
    };
    // Ring: die häufigsten Wiedergaben (bis 7, ohne die zusammengefassten Einzelbelege) in den Kategorienfarben, der Rest grau; dieselbe Farbe trägt die Zeile in der Liste
    const TOP = 7, slices = main.filter(g => !g.other).slice(0, TOP).map((g, i) => ({ g, n: g.n, c: i + 1, k: String(g.g), t: lab(g) }));
    const col = new Map(slices.map(x => [x.g.g, x.c])), restN = tot - slices.reduce((a, x) => a + x.n, 0);
    if (restN > 0) slices.push({ n: restN, c: 0, k: 'rest', t: I18N.t('Andere') });
    const lemHe = S.family?.root || (LEM[S.lemma] || [])[0] || (fmCur && fmCur.lem ? fmCur.lem[0] : '');
    const ring=window.WordCardChart.ring(slices,tot,lemHe,I18N.t('Wie wird das Wort übersetzt?'),host.esc,wcNum,pct);
    const cOf = g => col.get(g.g) || 0, sOf = g => col.has(g.g) ? String(g.g) : 'rest';
    const chev = can => `<span class="chev" aria-hidden="true">${can ? '›' : ''}</span>`;
    const sw = '<i class="sw" aria-hidden="true"></i>';
    const bar = n => `<span class="b"><i style="width:${(n / tot * 100).toFixed(1)}%"></i></span>`;
    const name = g => (de || ['Peshitta','LXX','O','Samaritan',...WC_TR_HEX].includes(S.cur))&&!g.other ? `<button type="button" class="wcSamePick" data-g="${g.g}" aria-pressed="${S.same===String(g.g)}" title="${host.esc(I18N.t('Andere hebräische Wörter mit dieser Wiedergabe zeigen'))}">${host.esc(lab(g))}</button>` : g.lang === 'arc' && !g.other ? `<button type="button" class="wcTgL" data-q="${host.esc(g.forms[0])}" title="${host.esc(I18N.t('Im Wörterbuch nachschlagen'))}">${host.esc(lab(g))}</button>` : host.esc(lab(g));
    const row = g => {
      const key = String(g.g), can = !!g.refs && !g.other, open = can && S.open === key, h = hint(g);
      return `<div class="wcTrR c${cOf(g)}${can ? ' can' : ''}${open ? ' open' : ''}${h ? ' odd' : ''}" data-g="${key}" data-s="${sOf(g)}"${g.targumLex ? ` data-tg-lexeme="${host.esc(g.targumLex)}"` : ''}${can ? ` role="button" tabindex="0" aria-expanded="${open}"${open ? '' : ` title="${host.esc(I18N.t('Formen und Stellen zeigen'))}"`}` : ''}>${chev(can)}${sw}<span class="f"><span lang="${g.lang}"${RTL(g.lang) ? ' dir="rtl"' : ''}>${name(g)}</span>${g.gl ? ` <small class="muted">${host.esc(g.gl)}</small>` : ''}${D.grouped ? ` <small class="muted wcTrKind">${host.esc(I18N.t(g.type === 'lemma' ? 'Lemma' : g.type === 'phrase' ? 'Wortgruppe' : 'Wortform ohne sichere Lemma-Zuordnung'))}</small>` : ''}${h ? ` <small class="hint" title="${host.esc(h)}">${host.esc(h)}</small>` : ''}</span>${bar(g.n)}<small class="n">${wcNum(g.n)}</small><small class="p">${pct(g.n)}</small></div>${open ? detail(g) : ''}`;
    };
    const onesRow = () => {
      const open = S.open === 'ones', n = ones.length;
      const body = !open ? '' : de ? `<div class="wcTrX"><div class="wcSameChoices">${ones.map(name).join(' ')}</div>${ctx(ones.map(g => g.refs[0]).sort((x, y) => x.num - y.num), 'ones', true)}</div>`
        : `<div class="wcTrX"><div class="wcTrFm">${ones.map(g => `<span class="fm" lang="${g.lang}"${RTL(g.lang) ? ' dir="rtl"' : ''}>${name(g)}${g.gl ? ` <small>${host.esc(g.gl)}</small>` : ''}</span>`).join('')}</div>${ones.every(g => g.refs && g.refs.length) ? ctx(ones.map(g => g.refs[0]).sort((x, y) => x.num - y.num), 'ones', true) : ''}</div>`;
      return `<div class="wcTrR c0 can ones${open ? ' open' : ''}" data-g="ones" data-s="rest" role="button" tabindex="0" aria-expanded="${open}">${chev(true)}${sw}<span class="f"><bdi>${host.esc(I18N.t('Einzelbelege'))}</bdi> <small class="muted">(${wcNum(n)})</small></span>${bar(n)}<small class="n">${wcNum(n)}</small><small class="p">${pct(n)}</small></div>${body}`;
    };
    const others = shown.filter(g => g.other), normal = shown.filter(g => !g.other);
    const list = D.grouped ? (['lemma','form','phrase'].map(type=>{
      const members=gs.filter(g=>g.type===type);if(!members.length)return '';
      const rows=members.map(row).join('');if(type==='lemma')return rows;
      const title=I18N.t(type==='form' ? 'Wortformen ohne sichere Lemma-Zuordnung' : 'Wortgruppen');
      return `<details class="wcTrUnresolved"${members.some(g=>String(g.g)===S.open)?' open':''}><summary>${host.esc(title)} · ${wcNum(members.length)} · ${host.esc(I18N.t('{} Belege',wcNum(members.reduce((n,g)=>n+g.n,0))))}</summary>${rows}</details>`;
    }).join('') || `<p class="muted">${host.esc(I18N.t('Keine Belege für diese Auswahl.'))}</p>`) : gs.length ? normal.map(row).join('') + (main.length > shown.length ? `<div class="mr"><button type="button" class="wcTrAllRows" dir="auto">${host.esc(I18N.t('alle {} Wiedergaben zeigen', wcNum(main.length)))}</button></div>` : '') + (fold ? onesRow() : '') + others.map(row).join('')
      : `<p class="muted">${host.esc(I18N.t('Keine Belege für diese Auswahl.'))}</p>`;
    // ----- Vergleich zweier Fassungen: an denselben Stellen gibt A das Wort mit X wieder, B mit Y (Paare nach A gruppiert); Klick auf ein Paar zeigt die Stellen mit beiden Wiedergaben -----
    function cmpView(ks) {
      const kB = ks[0], B = S.src[kB], deB = B.lang === 'de';
      const per = Dx => { const m = new Map(); let n = 0; Dx.cells.forEach(c => { if (!match(c)) return; n += c.n; unB36(c.refs).forEach((num,j) => (m.get(num) || m.set(num, []).get(num)).push({ g: c.g, code: c.code, lemma: c.lemma, form:c.targets?.[j]?.[1] || c.form, position:c.targets?.[j]?.[0], fieldIds:c.fieldIds })); }); return { m, n }; };
      const picker = (k, Dx) => { // das Vorkommen im Vers, das zu dieser Zeile gehört (wie in der einfachen Stellenliste)
        const sets = new Map(Dx.labels.map((L, i) => [i, new Set(L.forms.slice(1).map(f => String(f[0]).toLowerCase()))])), any = cl => { for (const s of sets.values()) if (s.has(cl)) return true; return false; };
        const occs = new Map(), used = new Map();
        return (r, g, code, lemma = S.lemma) => {
          const occurrenceKey = r + '|' + lemma;
          if (!occs.has(occurrenceKey)) { occs.set(occurrenceKey, wcTrOcc(k, r, lemma)); used.set(occurrenceKey, new Set()); }
          const u = used.get(occurrenceKey), mine = sets.get(g) || new Set(); let o = null, bs = -1;
          occs.get(occurrenceKey).forEach(x => { if (u.has(x.i)) return; const s = (x.code === code ? 4 : 0) + (mine.has(x.cl) ? 2 : any(x.cl) ? 0 : 1); if (s > bs) { bs = s; o = x; } });
          if (o) u.add(o.i); return o;
        };
      };
      if (ks.length > 1) return mehrView([S.cur, ...ks], per, picker);
      const PA = per(D), PB = per(B), pairs = new Map(); let np = 0;
      PA.m.forEach((as, num) => { // mehrere Vorkommen im Vers: erst die mit gleicher Bestimmung zusammen, dann der Reihe nach
        const bs = PB.m.get(num); if (!bs) return; const free = bs.slice(), pr = [], left = [];
        as.forEach(a => { const j = free.findIndex(b => b.lemma === a.lemma && b.code === a.code); if (j >= 0) pr.push([a, free.splice(j, 1)[0]]); else left.push(a); });
        left.forEach(a => { const j = free.findIndex(b => b.lemma === a.lemma); if (j >= 0) pr.push([a, free.splice(j, 1)[0]]); });
        pr.forEach(([a, b]) => { const key = 'x' + a.g + '-' + b.g, p = pairs.get(key) || pairs.set(key, { key, a: a.g, b: b.g, n: 0, refs: [] }).get(key); p.n++; p.refs.push({ num, lemma: a.lemma, code: a.code, codeB: b.code, g: a.g, gb: b.g, form:a.form, formB:b.form, position:a.position, positionB:b.position }); np++; });
      });
      const lA = g => D.labels[g].other ? I18N.t('Andere') : D.labels[g].forms[0], lB = g => B.labels[g].other ? I18N.t('Andere') : B.labels[g].forms[0];
      const sameLang = D.lang === B.lang, isSame = p => sameLang && !D.labels[p.a].other && !B.labels[p.b].other && String(lA(p.a)).toLowerCase() === String(lB(p.b)).toLowerCase();
      const ga = new Map(); pairs.forEach(p => { p.refs.sort((x, y) => x.num - y.num); ga.set(p.a, (ga.get(p.a) || 0) + p.n); });
      const order = [...ga].sort((x, y) => (!!D.labels[x[0]].other - !!D.labels[y[0]].other) || y[1] - x[1]).map(x => x[0]), rank = new Map(order.map((g, i) => [g, i]));
      const rowsAll = [...pairs.values()].sort((x, y) => rank.get(x.a) - rank.get(y.a) || y.n - x.n), rows = S.allRows ? rowsAll : rowsAll.slice(0, 20);
      const nSame = rowsAll.reduce((a, p) => a + (isSame(p) ? p.n : 0), 0), pc = n => { const q = n / np * 100; return (q > 0 && q < 1 ? '< 1' : String(Math.round(q))) + ' %'; };
      const span = (Dx, t, other) => `<span lang="${other ? '' : Dx.lang}"${RTL(Dx.lang) && !other ? ' dir="rtl"' : ''}>${host.esc(t)}</span>`;
      const cx = p => {
        const lim = Math.min(p.refs.length, S.refLim), part = p.refs.slice(0, lim), refs = part.map(it => refOf(it.num));
        if (refs.some(r => !wcVerseWords.has(r)) || ((de || deB) && !host.ilHas(refs) && !S.ilFail)) {
          if (!S.loading) { S.loading = true; Promise.all([de || deB ? host.loadIL(host.ilBooksOf(refs)) : true, wcTrCtxLoad(refs)]).then(([IL]) => { S.loading = false; if (!IL) S.ilFail = true; if (wcTrState === S && S.open === p.key) wcTrRender(); }, () => { S.loading = false; S.ilFail = true; }); }
        }
        const pa = picker(S.cur, D), pb = picker(kB, B);
        const cell = (Dx, o, t, form) => `<span class="de" lang="${Dx.lang}" dir="${RTL(Dx.lang) ? 'rtl' : 'ltr'}">${o && o.de ? host.esc(o.de) : `<span class="muted">${host.esc(form || t)}</span>`}</span>`;
        let lb = null, html = `<div class="ln ln2 hd" aria-hidden="true"><span></span><span></span><span>${host.esc(srcName(S.cur))}</span><span>${host.esc(srcName(kB))}</span></div>`;
        part.forEach((it, j) => {
          const r = refs[j], bk = Math.floor(it.num / 1e6), oa = pa(r, it.g, it.code, it.lemma), ob = pb(r, it.gb, it.codeB), he = (oa || ob || {}).he || '';
          if (bk !== lb) { html += `<div class="bk">${host.esc(fmBook(BOOKS[bk]))}</div>`; lb = bk; }
          const cv = (Math.floor(it.num / 1000) % 1000) + (I18N.lang === 'de' ? ',' : ':') + (it.num % 1000);
          html += `<div class="ln ln2"><a data-ref="${host.esc(r)}"${it.form ? ` data-target-form="${host.esc(it.form)}"` : ''}${it.position ? ` data-target-position="${it.position}"` : ''}${it.lemma ? ` data-same-lemma="${host.esc(it.lemma)}"` : ''}>${cv}</a><span class="he" lang="he" dir="rtl">${host.esc(he)}${wcTrLemmaCaption(it.lemma)}</span>${cell(D, oa, lA(it.g),it.form)}${cell(B, ob, lB(it.gb),it.formB)}</div>`;
        });
        const rest = p.refs.length - lim, STEP = 300;
        return `<div class="wcTrX"><div class="fmRL wcTrCx">${html}${rest > 0 ? `<div class="mr"><button type="button" class="wcTrMoreRefs" dir="auto" data-to="${lim + Math.min(rest, STEP)}">${host.esc(rest <= STEP ? I18N.t('alle {} Stellen zeigen', wcNum(p.refs.length)) : I18N.t('weitere {} Stellen zeigen', wcNum(STEP)))}</button></div>` : ''}</div></div>`;
      };
      let prev = null;
      const list = !np ? `<p class="muted" dir="auto">${host.esc(I18N.t('Keine gemeinsamen Belege für diese Auswahl.'))}</p>` : rows.map(p => {
        const open = S.open === p.key, first = p.a !== prev, same = isSame(p), i = rank.get(p.a), c = D.labels[p.a].other || i >= 7 ? 0 : i + 1; prev = p.a;
        return `<div class="wcTrR wcTrP can c${c}${first ? ' first' : ''}${same ? ' same' : ''}${open ? ' open' : ''}" data-g="${p.key}" role="button" tabindex="0" aria-expanded="${open}"${open ? '' : ` title="${host.esc(I18N.t('Stellen zeigen'))}"`}><span class="chev" aria-hidden="true">›</span><i class="sw" aria-hidden="true"></i><span class="f fa">${span(D, lA(p.a), D.labels[p.a].other)}</span><span class="ar"${same ? ` title="${host.esc(I18N.t('gleiche Wiedergabe'))}"` : ''}>${same ? '=' : '→'}</span><span class="f fb">${span(B, lB(p.b), B.labels[p.b].other)}${B.labels[p.b].gl ? ` <small class="muted">${host.esc(B.labels[p.b].gl)}</small>` : ''}</span><span class="b"><i style="width:${(p.n / np * 100).toFixed(1)}%"></i></span><small class="n">${wcNum(p.n)}</small><small class="p">${pc(p.n)}</small></div>${open ? cx(p) : ''}`;
      }).join('') + (rowsAll.length > rows.length ? `<div class="mr"><button type="button" class="wcTrAllRows" dir="auto">${host.esc(I18N.t('alle {} Paare zeigen', wcNum(rowsAll.length)))}</button></div>` : '');
      const head = `<span class="cnt${fk.length ? ' filt' : ''}" dir="auto"><bdi>${host.esc(srcName(S.cur))}</bdi> ↔ <bdi>${host.esc(srcName(kB))}</bdi> <span class="muted">· ${host.esc(I18N.t('{} gemeinsame Belege (von {} / {})', wcNum(np), wcNum(PA.n), wcNum(PB.n)))}</span></span><button type="button" class="wcTrCmpX" title="${host.esc(I18N.t('Vergleich beenden'))}" aria-label="${host.esc(I18N.t('Vergleich beenden'))}">✕</button>${sameLang && np ? `<span class="wcTrAgree" dir="auto">${host.esc(I18N.t('stimmen überein: {} ({} von {})', pc(nSame), wcNum(nSame), wcNum(np)))}</span>` : ''}`;
      return { head, list, hidden: rowsAll.slice(rows.length).map(p => lA(p.a) + ' \n ' + lB(p.b)).join(' \n ') };
    }
    // ----- Vergleich von drei bis fünf Fassungen: je Zeile eine Verbindung von Wiedergaben, je Spalte eine Fassung; gezählt sind nur Stellen, die alle einzeln wiedergeben -----
    function mehrView(ks, per, picker) {
      const Q = ks.map(k => S.src[k]), P = Q.map(per), combos = new Map(); let np = 0;
      P[0].m.forEach((as, num) => {
        const reihen = P.slice(1).map(p => { // mehrere Vorkommen im Vers: wie beim Paar erst gleiche Bestimmung, dann der Reihe nach
          const free = (p.m.get(num) || []).slice(), out = as.map(a => { const j = free.findIndex(b => b.lemma === a.lemma && b.code === a.code); return j >= 0 ? free.splice(j, 1)[0] : null; });
          return out.map((b, i) => { if (b) return b; const j = free.findIndex(x => x.lemma === as[i].lemma); return j >= 0 ? free.splice(j, 1)[0] : null; }); });
        as.forEach((a, i) => { const xs = [a, ...reihen.map(r => r[i])]; if (xs.some(x => !x)) return; const key = 'm' + xs.map(x => x.g).join('-'), c = combos.get(key) || combos.set(key, { key, gs: xs.map(x => x.g), n: 0, refs: [] }).get(key); c.n++; c.refs.push({ num, xs }); np++; });
      });
      const L = (q, g) => Q[q].labels[g].other ? I18N.t('Andere') : Q[q].labels[g].forms[0], klein = (q, g) => String(L(q, g)).toLowerCase();
      const gleich = (c, q) => q > 0 && Q[q].lang === Q[0].lang && !Q[0].labels[c.gs[0]].other && !Q[q].labels[c.gs[q]].other && klein(q, c.gs[q]) === klein(0, c.gs[0]);
      const pc = n => { const q = n / np * 100; return (q > 0 && q < 1 ? '< 1' : String(Math.round(q))) + ' %'; };
      const ga = new Map(); combos.forEach(c => { c.refs.sort((x, y) => x.num - y.num); ga.set(c.gs[0], (ga.get(c.gs[0]) || 0) + c.n); });
      const order = [...ga].sort((x, y) => (!!Q[0].labels[x[0]].other - !!Q[0].labels[y[0]].other) || y[1] - x[1]).map(x => x[0]), rank = new Map(order.map((g, i) => [g, i]));
      const rowsAll = [...combos.values()].sort((x, y) => rank.get(x.gs[0]) - rank.get(y.gs[0]) || y.n - x.n), rows = S.allRows ? rowsAll : rowsAll.slice(0, 20);
      const sameLang = Q.every(q => q.lang === Q[0].lang), nSame = rowsAll.reduce((a, c) => a + (ks.every((k, q) => !q || gleich(c, q)) ? c.n : 0), 0);
      const kopf = ks.map(k => `<span>${host.esc(srcName(k))}</span>`).join('');
      const stellen = c => {
        const lim = Math.min(c.refs.length, S.refLim), part = c.refs.slice(0, lim), refs = part.map(it => refOf(it.num)), deX = Q.some(q => q.lang === 'de');
        if (!S.loading && (refs.some(r => !wcVerseWords.has(r)) || (deX && !host.ilHas(refs) && !S.ilFail))) {
          S.loading = true; Promise.all([deX ? host.loadIL(host.ilBooksOf(refs)) : true, wcTrCtxLoad(refs)]).then(([IL]) => { S.loading = false; if (!IL) S.ilFail = true; if (wcTrState === S && S.open === c.key) wcTrRender(); }, () => { S.loading = false; S.ilFail = true; });
        }
        const pick = ks.map((k, q) => picker(k, Q[q])); let lb = null, html = `<div class="ln lnM hd" aria-hidden="true"><span></span><span></span>${kopf}</div>`;
        part.forEach((it, j) => {
          const r = refs[j], bk = Math.floor(it.num / 1e6), os = it.xs.map((x, q) => pick[q](r, x.g, x.code, x.lemma)), a = it.xs[0], he = os.find(o => o?.he)?.he || '';
          if (bk !== lb) { html += `<div class="bk">${host.esc(fmBook(BOOKS[bk]))}</div>`; lb = bk; }
          const cv = (Math.floor(it.num / 1000) % 1000) + (I18N.lang === 'de' ? ',' : ':') + (it.num % 1000);
          html += `<div class="ln lnM"><a data-ref="${host.esc(r)}"${a.form ? ` data-target-form="${host.esc(a.form)}"` : ''}${a.position ? ` data-target-position="${a.position}"` : ''}${a.lemma ? ` data-same-lemma="${host.esc(a.lemma)}"` : ''}>${cv}</a><span class="he" lang="he" dir="rtl">${host.esc(he)}${wcTrLemmaCaption(a.lemma)}</span>${os.map((o, q) => `<span class="de" data-q="${host.esc(srcName(ks[q]))}" lang="${Q[q].lang}" dir="${RTL(Q[q].lang) ? 'rtl' : 'ltr'}">${o && o.de ? host.esc(o.de) : `<span class="muted">${host.esc(it.xs[q].form || L(q, it.xs[q].g))}</span>`}</span>`).join('')}</div>`;
        });
        const rest = c.refs.length - lim, STEP = 300;
        return `<div class="wcTrX"><div class="fmRL wcTrCx">${html}${rest > 0 ? `<div class="mr"><button type="button" class="wcTrMoreRefs" dir="auto" data-to="${lim + Math.min(rest, STEP)}">${host.esc(rest <= STEP ? I18N.t('alle {} Stellen zeigen', wcNum(c.refs.length)) : I18N.t('weitere {} Stellen zeigen', wcNum(STEP)))}</button></div>` : ''}</div></div>`;
      };
      let prev = null;
      const zeilen = rows.map(c => {
        const open = S.open === c.key, first = c.gs[0] !== prev, i = rank.get(c.gs[0]), farbe = Q[0].labels[c.gs[0]].other || i >= 7 ? 0 : i + 1; prev = c.gs[0];
        const zelle = (g, q) => `<span class="f m${q}${gleich(c, q) ? ' gl' : ''}" data-q="${host.esc(srcName(ks[q]))}"><span lang="${Q[q].labels[g].other ? '' : Q[q].lang}"${RTL(Q[q].lang) && !Q[q].labels[g].other ? ' dir="rtl"' : ''}>${host.esc(L(q, g))}</span>${q && Q[q].labels[g].gl ? ` <small class="muted">${host.esc(Q[q].labels[g].gl)}</small>` : ''}</span>`;
        return `<div class="wcTrR wcTrM can c${farbe}${first ? ' first' : ''}${open ? ' open' : ''}" data-g="${c.key}" role="button" tabindex="0" aria-expanded="${open}"${open ? '' : ` title="${host.esc(I18N.t('Stellen zeigen'))}"`}><span class="chev" aria-hidden="true">›</span><i class="sw" aria-hidden="true"></i>${c.gs.map(zelle).join('')}<small class="n">${wcNum(c.n)}</small><small class="p">${pc(c.n)}</small></div>${open ? stellen(c) : ''}`;
      }).join('');
      const list = !np ? `<p class="muted" dir="auto">${host.esc(I18N.t('Keine gemeinsamen Belege für diese Auswahl.'))}</p>` : `<div class="wcTrMs" style="--k:${ks.length}"><div class="wcTrR wcTrM hd" aria-hidden="true"><span></span><span></span>${kopf}</div>${zeilen}${rowsAll.length > rows.length ? `<div class="mr"><button type="button" class="wcTrAllRows" dir="auto">${host.esc(I18N.t('alle {} Zeilen zeigen', wcNum(rowsAll.length)))}</button></div>` : ''}</div>`;
      const ende = host.esc(I18N.t('Vergleich beenden')), head = `<span class="cnt${fk.length ? ' filt' : ''}" dir="auto">${host.esc(I18N.t('{} Quellen', ks.length))} <span class="muted">· ${host.esc(I18N.t('{} gemeinsame Belege', wcNum(np)))}</span></span><button type="button" class="wcTrCmpX" title="${ende}" aria-label="${ende}">✕</button>${sameLang && np ? `<span class="wcTrAgree" dir="auto">${host.esc(I18N.t('alle gleich: {} ({} von {})', pc(nSame), wcNum(nSame), wcNum(np)))}</span>` : ''}`;
      return { head, list, hidden: rowsAll.slice(rows.length).map(c => c.gs.map((g, q) => L(q, g)).join(' \n ')).join(' \n ') };
    }
    // ----- Kopf: Homonyme, Fassungen, Zählung + Filter -----
    const lem=LEM[S.lemma],hom='';
    const tabs = `<div class="wcTrTabs">${wcQuellen(S, { cur: S.cur, cmps: wcCmpL(S), attr: 'src', vgl: true })}</div>`;
    const dimRow = d => `<div class="wcTrFR"><span class="muted">${host.esc(I18N.t(d.name))}</span>${d.vals.map(([v, n]) => `<button type="button" class="wcTrFV${S.f[d.k] === v ? ' on' : ''}" data-dim="${d.k}" data-val="${host.esc(v)}" aria-pressed="${S.f[d.k] === v}">${host.esc(I18N.t(v))} <small>${wcNum(n)}</small></button>`).join('')}${S.f[d.k] && !d.vals.some(([v]) => v === S.f[d.k]) ? `<button type="button" class="wcTrFV on" data-dim="${d.k}" data-val="${host.esc(S.f[d.k])}" aria-pressed="true">${host.esc(I18N.t(S.f[d.k]))} <small>0</small></button>` : ''}</div>`;
    // Wie gibt die Fassung jede Stammform wieder? („Pi‘el: segnen, preisen“) – nur ohne Filter und ohne Vergleich
    const stamm = (() => { const d = dims.find(x => x.k === 'stem'); if (!d || S.f.stem || wcCmpL(S).length) return '';
      const per = new Map(); D.cells.forEach(c => { if (!match(c) || D.labels[c.g].other) return; const v = wcFeat(c.code, c.lemma || S.lemma).stem; if (!v) return; const m = per.get(v) || per.set(v, new Map()).get(v); m.set(c.g, (m.get(c.g) || 0) + c.n); });
      const zeilen = d.vals.filter(([v]) => per.has(v)).map(([v, n]) => { const l = [...per.get(v)].sort((a, b) => b[1] - a[1]), top = l.filter(([, x], i) => !i || x >= l[0][1] * 0.3 && x > 1).slice(0, 3); return `<button type="button" class="wcTrFV wcTrStm" data-dim="stem" data-val="${host.esc(v)}" aria-pressed="false"><b>${host.esc(I18N.t(v))}</b><span lang="${D.lang}" dir="${RTL(D.lang) ? 'rtl' : 'ltr'}">${host.esc(top.map(([g]) => D.labels[g].forms[0]).join(', '))}</span><small>${wcNum(n)}</small></button>`; });
      return zeilen.length > 1 ? `<div class="wcTrStL"><h5>${host.esc(I18N.t('Nach Stammform'))}</h5>${zeilen.join('')}</div>` : ''; })();
    const vgl = wcCmpL(S), X = vgl.length ? cmpView(vgl) : null;
    const groupSummary = D.grouped ? [I18N.t('{} Belege',wcNum(tot)), ...[
      ['lemma','{} Lemma','{} Lemmata'], ['form','{} Wortform ohne Lemma','{} Wortformen ohne Lemma'], ['phrase','{} Wortgruppe','{} Wortgruppen']
    ].flatMap(([type,singular,plural])=>{const n=gs.filter(g=>g.type===type).length;return n?[I18N.t(n===1?singular:plural,wcNum(n))]:[];})].join(' · ') : wcZahl(tot, '1 Beleg', '{} Belege') + ' · ' + wcZahl(gs.length, '1 Wiedergabe', '{} Wiedergaben');
    const sum = `<div class="wcTrSum${X ? ' cmp' : ''}">${X ? X.head : `<span class="cnt${fk.length ? ' filt' : ''}" dir="auto">${host.esc(fk.length ? I18N.t('{} von {} Belegen', wcNum(tot), wcNum(all)) : groupSummary)}</span>`}${fk.map(k => `<button type="button" class="wcTrFV on rm" data-dim="${k}" data-val="${host.esc(S.f[k])}" title="${host.esc(I18N.t('Filter entfernen'))}">${host.esc(I18N.t(S.f[k]))} <span aria-hidden="true">✕</span></button>`).join('')}${fk.length > 1 ? `<button type="button" class="wcTrFV wcTrAll" data-dim="*">↺ ${host.esc(I18N.t('Alle Formen'))}</button>` : ''}${dims.length ? `<button type="button" class="wcTrMoreB" aria-expanded="${wcTrMore}"><bdi>${host.esc(I18N.t('Nach Form filtern'))}</bdi> <span aria-hidden="true">${wcTrMore ? '▴' : '▾'}</span></button>` : ''}</div>`;
    const note = vgl.length > 1 ? 'Verglichen sind die Stellen, an denen alle gewählten Quellen dieses Wort einzeln wiedergeben; jede Zeile ist eine Verbindung von Wiedergaben. Grün: gleich wie in der ersten Spalte. Klick auf eine Zeile zeigt die Stellen; Klick auf eine Quelle in der Liste stellt sie nach vorn.' : X ? 'Verglichen sind die Stellen, an denen beide Quellen dieses Wort einzeln wiedergeben: jede Zeile zeigt, welche Wiedergabe der einen auf welche der anderen trifft. Klick auf eine Zeile zeigt die Stellen; Klick auf die zweite Quelle tauscht die Seiten.' : WC_TR_HEX.has(S.cur) ? 'Field Hexapla (1875): nur erhaltene Lesarten mit eindeutiger Zuordnung zu einem einzelnen hebräischen Wort. Mehrdeutige Wortgruppen und bloße Verweise sind nicht gezählt; alternative Lesarten können dasselbe Wort mehrfach belegen. Quellen und Fußnoten stehen bei den Belegen.' : de ? 'Gezählt sind die Stellen, an denen die Übersetzung diesem Wort allein (ohne weiteres Inhaltswort) zugeordnet ist; die Formen sind nach ihrer deutschen Grundform zusammengefasst, „und“ und Artikel am Anfang weggelassen. Klick auf eine Zeile zeigt die Formen und die Stellen.' : S.cur === 'LXX' ? 'Septuaginta nach der Wort-für-Wort-Zuordnung von CATSS, griechische Wörter als Lemma (lxx-morph).' : S.cur === 'TJ' ? 'Targum Jonathan zu den Propheten: Wortzuordnung Vers für Vers durchgesehen; die Grundformen sind nach den bestimmten Wörtern des ETCBC Targum Corpus erschlossen, unsichere Wörter stehen in ihrer Wortform.' : S.cur === 'Q' ? 'Qumran-Rollen: was die biblischen Rollen dort haben, wo der masoretische Text dieses Wort hat – je erhaltene Rolle gezählt (maschinell zugeordnet, ETCBC DSS, CC BY-NC 4.0); von den Herausgebern ergänzte Wörter zählen nicht.' : S.cur === 'Samaritan' ? 'Samaritanus: nach belegten Lexemen der eigenen Wortanalysen gruppiert. Originalformen und Fundstellen bleiben erhalten; Wörter ohne sichere Zuordnung und Wortgruppen stehen separat.' : S.cur === 'Peshitta' ? 'Peschitta: nach belegten Lexemen der eigenen Wortanalysen gruppiert. Originalformen und Fundstellen bleiben erhalten; Wörter ohne sichere Zuordnung und Wortgruppen stehen separat.' : 'Targum nach der maschinellen Wortzuordnung zum Westminster-Text (ETCBC Targum Corpus, CC BY-NC 4.0).';
    { // was gerade eingeklappt ist (Formen einer Zeile, Einzelbelege, weitere Wiedergaben, weitere Merkmale) – die Suche im Fenster (wcFind) findet es und klappt es beim Springen auf
      const hid = [], gtxt = g => lab(g) + (g.gl ? ' ' + g.gl : '');
      if (X) { if (X.hidden) hid.push({ act: 'rows', sel: '.wcTrAllRows', text: X.hidden }); }
      else normal.concat(others).forEach(g => { const fm = g.forms.slice(1); if (g.refs && !g.other && S.open !== String(g.g) && fm.length) hid.push({ act: 'open', key: String(g.g), sel: `.wcTrR[data-g="${g.g}"]`, text: fm.map(f => f[0]).join(' \n ') }); });
      if (!X && main.length > shown.length) hid.push({ act: 'rows', sel: '.wcTrAllRows', text: main.slice(shown.length).map(gtxt).join(' \n ') });
      if (!X && fold && S.open !== 'ones') hid.push({ act: 'open', key: 'ones', sel: '.wcTrR.ones', text: ones.map(gtxt).join(' \n ') });
      if (dims.length && !wcTrMore) hid.push({ act: 'more', sel: '.wcTrMoreB', text: dims.map(d => I18N.t(d.name) + ' \n ' + d.vals.map(v => I18N.t(v[0])).join(' \n ')).join(' \n ') });
      S.hid = hid;
    }
    const fo = document.activeElement && box.contains(document.activeElement) && document.activeElement.closest('.wcTrR[data-g]'), foKey = fo && fo.dataset.g; // Tastaturfokus über das Neuzeichnen retten
    box.innerHTML = `<h4>${host.esc(I18N.t('Wie wird das Wort übersetzt?'))}${S.family ? ` <small class="wcTrLem">${host.esc(I18N.t('Wurzel'))} <bdi lang="he">${host.esc(S.family.root)}</bdi></small>` : ''}</h4>
      ${hom}${tabs}
      <div class="wcTrF">${sum}<div class="wcTrFAll"${wcTrMore ? '' : ' hidden'}>${dims.map(dimRow).join('')}</div></div>
      ${X ? `<div class="wcTrBody cmp"><div class="wcTrL">${X.list}</div></div>` : `<div class="wcTrBody${gs.length === 1 ? ' eins' : ''}"><div class="wcTrRingW">${ring}</div><div class="wcTrL">${list}</div></div>${stamm}`}
      ${wcSameHtml(S,D)}<p class="muted wcLxN">${host.esc(I18N.t(note))}</p>`;
    // Ring und Liste hängen über die Farbe zusammen: Zeigen auf ein Segment hebt die Zeile hervor und umgekehrt
    const hl = k => box.querySelectorAll('.wcTrS, .wcTrR').forEach(x => x.classList.toggle('dim', k != null && x.dataset.s !== k));
    box.querySelectorAll('.wcTrS, .wcTrR').forEach(x => { if (!x.dataset.s) return; x.addEventListener('mouseenter', () => hl(x.dataset.s)); x.addEventListener('mouseleave', () => hl(null)); });
    if (foKey != null) { const n = [...box.querySelectorAll('.wcTrR[data-g]')].find(x => x.dataset.g === foKey); if (n) n.focus({ preventScroll: true }); }
  }
  // Targumim: häufigste aramäische Lexeme, mit denen Onkelos, Pseudo-Jonathan und Neofiti dieses hebräische Lemma wiedergeben
  // (maschinelle Wortzuordnung tools/targum/align.py, Index targum-ren.js); Klick schlägt das Lexem im Wörterbuch nach
  let tgRenP = null, tjRenP = null;
  // Targum Jonathan (Propheten): eigener Index, Grundformen erschlossen (tools/targum/jonathan/wiedergaben.py)
  const loadTjRen = () => tjRenP || (tjRenP = lazyScript('targum-jonathan-ren.js', () => window.TARGUM_JONATHAN_REN).catch(() => { tjRenP = null; return null; }));
  const loadTgRen = () => tgRenP || (tgRenP = lazyScript('targum-ren.js', () => window.TARGUM_REN).catch(() => { tgRenP = null; return null; }));
  async function wcTgRen(token) {
    const { lemma } = fmCur;
    const [X, J] = await Promise.all([loadTgRen(), loadTjRen()]), box = host.$('#wcTgR');
    if (token !== wcToken || !box || !X?.[lemma] && !J?.[lemma]) return;
    const [labels, cells] = X?.[lemma] || [[], []], agg = labels.map(([l, g, id]) => ({ l, g, id, c: [0, 0, 0, 0], n: 0 }));
    cells.forEach(([gi, , o, p, n]) => { const x = agg[gi]; x.c[0] += o; x.c[1] += p; x.c[2] += n; x.n += o + p + n; });
    if (J?.[lemma]) { const at = J[lemma][0].map(([l, g, id]) => { let x = agg.find(y => l === '*' ? y.l === '*' : id ? y.id === id : !y.id && y.l === l); if (!x) agg.push(x = { l, g, id, c: [0, 0, 0, 0], n: 0 }); return x; }); J[lemma][1].forEach(([g, , n]) => { at[g].c[3] += n; at[g].n += n; }); }
    const tot = agg.reduce((a, x) => a + x.n, 0), kinds = agg.filter(x => x.l !== '*').length + (agg.some(x => x.l === '*') ? 1 : 0);
    const list = agg.filter(x => x.n && x.l !== '*').sort((a, b) => b.n - a.n);
    if (!list.length) return;
    const mx = Math.max(...list.map(x => x.n)), TGN = ['Onkelos', 'Pseudo-Jonathan', 'Neofiti 1', 'Targum Jonathan'], ct = [0, 0, 0, 0]; list.forEach(x => x.c.forEach((v, i) => { ct[i] += v; }));
    box.hidden = false;
    box.innerHTML = `<h4>${host.esc(I18N.t('Wiedergabe in den Targumim'))} <small>${host.esc(I18N.t('{} Zuordnungen · {} aramäische Wörter', wcNum(tot), wcNum(kinds)))}</small></h4>
      <div class="wcLx wcTgX">${list.slice(0, 10).map(x => `<div class="wcLxR"><span class="wcTgW"><button type="button" class="g wcTgL" lang="arc" dir="rtl" data-q="${host.esc(x.l)}" title="${host.esc(I18N.t('Im Wörterbuch nachschlagen'))}">${host.esc(x.l)}</button>${x.g ? `<small class="muted">${host.esc(x.g)}</small>` : ''}</span><span class="b" title="${host.esc(x.c.map((v, i) => TGN[i] + ': ' + wcNum(v)).join(' · '))}">${x.c.map((v, i) => v ? `<i class="t${i}" style="width:${Math.max(1, v / mx * 100).toFixed(1)}%"></i>` : '').join('')}</span><small>${wcNum(x.n)}</small></div>`).join('')}</div>
      <p class="wcTgK">${TGN.map((t, i) => ct[i] ? `<span><i class="t${i}"></i>${host.esc(t)} <small>${wcNum(ct[i])}</small></span>` : '').join('')}</p>
      <p class="muted wcLxN">${host.esc(I18N.t('Nach einer maschinellen Wort-für-Wort-Zuordnung der Targumim zum Westminster-Text (gleiche Wurzel, gleiche Bedeutung, feste Wiedergaben, Wortfolge); gezählt sind die aramäischen Lexeme ohne Vorsilben (ETCBC Targum Corpus, CC BY-NC 4.0). Klick auf ein Wort schlägt es im Wörterbuch nach.'))}${ct[3] ? ' ' + host.esc(I18N.t('Targum Jonathan (Propheten): Zuordnung Vers für Vers durchgesehen, Grundformen nach Onkelos erschlossen.')) : ''}</p>`;
  }
  // Aramäische Wortkarte: welche hebräischen Wörter geben die Targumim mit diesem aramäischen Wort wieder? (Gegenrichtung von targum-ren.js; Zuordnung über Wurzelkonsonanten und Lexem-Nummern)
  // Aufbau wie „Hebräische Vorlage“ der griechischen Karte: Quellenwahl, Ring, aufklappbare Zeilen mit Stellen (hebräisches Wort, aramäische Form), Hervorhebung beim Überfahren
  let aramState = null;
  const WC_TG_NAMES = ['Onkelos', 'Pseudo-Jonathan', 'Neofiti 1'];
  async function wcAramHeb(token) {
    const card = fmCur, box = host.$('#wcHebrew'); if (!card || card.greek || card.targum || card.peshitta || card.syriac) return;
    let root = card.aramaicRoot?.spelling;
    if (!root) {
      if (card.corpusOnly) return;
      const index = await host.loadPassageStats().catch(() => null); if (token !== wcToken || card !== fmCur) return;
      const info = window.Forms.rootInfo(index?.roots, card.lemma); if (!info || info.lang !== 'arc') return;
      root = info.root;
    }
    const [X, IR] = await Promise.all([loadTgRen(), loadIlRen()]); if (token !== wcToken || card !== fmCur || !X) return;
    const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }, norm = w => String(w).replace(/[ךםןףץ]/g, m => FIN[m]).replace(/[^א-ת]/g, '').replace(/[אהוי]/g, '');
    const key = norm(root); if (!key) return;
    const tgIds = new Set((card.aramaicRoot?.members || []).filter(m => m.kind === 'targum').map(m => String(m.id)));
    const rows = [];
    for (const [h, [labels, cells]] of Object.entries(X)) {
      const hit = labels.map(([l, , id]) => norm(l) === key || tgIds.has(String(id))), c = [0, 0, 0], cs = [];
      cells.forEach(([g, code, o, p, n, ro, rp, rn, fo, fp, fn]) => { if (!hit[g]) return; c[0] += o; c[1] += p; c[2] += n; cs.push({ code, c: [o, p, n], refs: [ro, rp, rn], forms: [fo, fp, fn], lex: labels[g][0] }); });
      if (c[0] + c[1] + c[2]) rows.push({ h, c, cs });
    }
    card.aramHeb = true; box.hidden = fmTab !== 'card';
    aramState = { card, rows, src: 'all', books: IR?.books || [], root };
    renderAram();
  }
  function aramRows() {
    const S = aramState, v = r => S.src === 'all' ? r.c[0] + r.c[1] + r.c[2] : r.c[S.src];
    return S.rows.map(r => ({ ...r, n: v(r) })).filter(r => r.n).sort((x, y) => y.n - x.n);
  }
  function renderAram() {
    const S = aramState; if (!S) return;
    const e = host.esc, t = (k, ...a) => e(I18N.t(k, ...a)), box = host.$('#wcHebrew'), rows = aramRows(), total = rows.reduce((n, r) => n + r.n, 0), LEM = window.OSHB_LEMMAS || {};
    const COLS = ['#3688e8', '#d95420', '#179e78', '#cc9100', '#cc4c86', '#16a400', '#9683dc'];
    const sums = [0, 1, 2].map(k => S.rows.reduce((n, r) => n + r.c[k], 0)), all = sums[0] + sums[1] + sums[2];
    const lab = r => (LEM[r.h]?.[0]) || r.h, gl = r => { const l = LEM[r.h]; return l ? (I18N.lang === 'de' && l[2] ? l[2] : l[1]) : ''; };
    const btn = (k, text, n) => `<button type="button" data-aram-source="${k}" aria-pressed="${String(S.src) === String(k)}">${e(text)} <small>${wcNum(n)}</small></button>`;
    const pt = (r, a) => [100 + r * Math.sin(a), 100 - r * Math.cos(a)].map(v => v.toFixed(2)).join(' ');
    let ang = 0;
    const arcs = rows.map((r, i) => {
      const end = ang + r.n / total * 2 * Math.PI, big = end - ang > Math.PI ? 1 : 0;
      const d = rows.length === 1 ? 'M 100 6 A 94 94 0 1 1 99.99 6 L 99.99 40 A 60 60 0 1 0 100 40 Z' : `M ${pt(94, ang)} A 94 94 0 ${big} 1 ${pt(94, end)} L ${pt(60, end)} A 60 60 0 ${big} 0 ${pt(60, ang)} Z`;
      ang = end;
      const label = lab(r) + ': ' + wcNum(r.n) + ' (' + Math.round(r.n / total * 100) + ' %)';
      return `<path class="wcHebSlice" d="${d}" fill="${COLS[i % COLS.length]}" data-hebrew-slice="${e(r.h)}" role="button" tabindex="0" aria-expanded="false" aria-label="${e(label)}"><title>${e(label)}</title></path>`;
    }).join('');
    box.innerHTML = `<h4>${t('Hebräische Vorlage')}</h4>
      <div class="wcHebSources">${btn('all', I18N.t('Alle'), all)}${WC_TG_NAMES.map((n, k) => sums[k] ? btn(k, n, sums[k]) : '').join('')}</div>
      <p class="muted">${t('{} Zuordnungen · {} hebräische Wörter', wcNum(total), wcNum(rows.length))}</p>
      ${rows.length ? `<div class="wcHebViz"><svg class="wcHebRing" viewBox="0 0 200 200" role="group" aria-label="${t('Hebräische Vorlage')}">${arcs}<text x="100" y="100" class="wcHebCenter" lang="arc">${e(S.root)}</text><text x="100" y="123" class="wcHebTotal">${wcNum(total)}</text></svg>
      <div class="wcHebRows">${rows.map((r, i) => {
        const p = r.n / total * 100, per = r.c.map((v, k) => v ? `${e(WC_TG_NAMES[k])} ${wcNum(v)}` : '').filter(Boolean).join(' · ');
        return `<details class="wcHebEntry" data-hebrew-lemma="${e(r.h)}" style="--hc:${COLS[i % COLS.length]}"><summary><span class="wcHebLabel"><bdi lang="he" dir="rtl" class="wcHebW">${e(lab(r))}</bdi> <small>${e(gl(r))}</small></span><span class="wcHebBar"><i style="width:${p}%"></i></span><span>${wcNum(r.n)}</span><small>${p < 1 ? '&lt; 1' : Math.round(p)} %</small></summary><button type="button" class="wcHL" data-hl="${e(r.h)}">${t('Hebräische Wortkarte öffnen')}</button><p class="muted">${per}${[...new Set(r.cs.map(c => c.lex))].length ? ' · ' + [...new Set(r.cs.map(c => c.lex))].map(x => `<bdi lang="arc" dir="rtl">${e(x)}</bdi>`).join(' ') : ''}</p><div class="wcHebOccurrences fmRL"></div></details>`;
      }).join('')}</div></div>` : `<p class="muted">${t('Keine Zuordnungen vorhanden.')}</p>`}
      <p class="muted">${t('Nach der maschinellen Wort-für-Wort-Zuordnung der Targumim zum hebräischen Text (ETCBC Targum Corpus, CC BY-NC 4.0); gezählt sind aramäische Wörter mit denselben Wurzelkonsonanten wie diese Wurzel, daher können verwandte Wörter mitgezählt sein.')}</p>`;
  }
  async function renderAramOccurrences(entry, limit = 12) {
    const S = aramState, h = entry.dataset.hebrewLemma, box = entry.querySelector('.wcHebOccurrences'), row = S?.rows.find(r => r.h === h);
    if (!S || !box || !row) return;
    const occ = [];
    for (const c of row.cs) for (const w of S.src === 'all' ? [0, 1, 2] : [S.src]) {
      let ref = 0; const refs = String(c.refs[w] || '').split('.').filter(Boolean).map(d => (ref += parseInt(d, 36)));
      refs.forEach((r, k) => occ.push({ ref: r, w, i: c.forms[w]?.[k]?.[0], form: c.forms[w]?.[k]?.[1] || '' }));
    }
    occ.sort((a, b) => a.ref - b.ref || a.w - b.w);
    const shown = occ.slice(0, limit), refOf = n => S.books[Math.floor(n / 1e6)] + ' ' + (Math.floor(n / 1000) % 1000) + ':' + (n % 1000);
    await wcTrCtxLoad(shown.map(o => refOf(o.ref)));
    if (aramState !== S || !box.isConnected) return;
    let book = null;
    box.innerHTML = shown.map(o => {
      const ref = refOf(o.ref), bi = Math.floor(o.ref / 1e6), words = wcVerseWords.get(ref) || [], heb = o.i ? words[o.i - 1]?.he : '';
      const head = book === bi ? '' : `<b class="bk">${host.esc(fmBook(S.books[bi]))}</b>`; book = bi;
      return head + `<div class="wcHebOccurrence"><a href="#" data-ref="${host.esc(ref)}" data-same-lemma="${host.esc(h)}">${Math.floor(o.ref / 1000) % 1000}:${o.ref % 1000}</a><span lang="he" dir="rtl">${host.esc(heb || '—')}</span><span lang="arc" dir="rtl">${host.esc(o.form || '—')}</span><small class="muted">${host.esc(WC_TG_NAMES[o.w])}</small></div>`;
    }).join('') + (occ.length > limit ? `<button type="button" data-hebrew-more="${limit + 300}">${host.esc(I18N.t('weitere {} Stellen zeigen', Math.min(300, occ.length - limit)))}</button>` : '');
  }
  async function wcPeshittaRen(token) {
    const card = fmCur, sources = await wcScopeSources(card);
    if (token !== wcToken || card !== fmCur) return;
    const D = sources.src.Peshitta, box = host.$('#wcPsR');
    if (!D || !box) return;
    const counts = new Map();
    D.cells.forEach(c => counts.set(c.g, (counts.get(c.g) || 0) + c.n));
    const rows = [...counts].map(([g, n]) => ({ g, n, ...D.labels[g] })).sort((a, b) => b.n - a.n);
    if (!rows.length) return;
    const max = rows[0].n, e = host.esc;
    const row = x => `<div class="wcLxR"><span class="wcPsW"><button type="button" class="g" lang="syr" dir="rtl" data-ps-group="${x.g}">${e(x.forms[0])}</button>${x.type === 'form' ? `<small>${e(I18N.t('Wortform ohne sichere Lemma-Zuordnung'))}</small>` : x.type === 'phrase' ? `<small>${e(I18N.t('Wortgruppen'))}</small>` : ''}</span><span class="b"><i style="width:${(x.n / max * 100).toFixed(1)}%"></i></span><small>${wcNum(x.n)}</small></div>`;
    box.innerHTML = `<h4>${e(I18N.t('Wiedergabe in der Peschitta'))} <small>${e(I18N.t('{} Belege', wcNum(D.total)))}</small></h4>
      <div class="wcLx wcPsX">${rows.slice(0, 10).map(row).join('')}</div>${rows.length > 10 ? `<details class="wcPsMore"><summary>${e(I18N.t('+ {} weitere', wcNum(rows.length - 10)))}</summary><div class="wcLx wcPsX">${rows.slice(10).map(row).join('')}</div></details>` : ''}
      <p class="muted wcLxN">${e(I18N.t('Peschitta (ETCBC): belegte syrische Wortformen aus den Interlinear-Zuordnungen zum Westminster-Text.'))} ${e(I18N.t('Gruppiert nach belegten Lemmata; Formen ohne sichere Lemma-Zuordnung und Wortgruppen bleiben getrennt. Klick zeigt die Originalformen und Stellen.'))}</p>`;
    box.hidden = false;
  }
  // Qumran (nichtbiblische Rollen, Index qumran-lex.js): Vorkommen des Lemmas (nach Konsonanten) je Buch mit Sprung zur Zeile
  async function wcQumran(token) {
    const { lem } = fmCur;
    if (!lem) return;
    const key = String(lem[0]).replace(/[^\u05D0-\u05EA]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
    const Q = await loadQum(), box = host.$('#wcQum');
    if (token !== wcToken || !Q || !box) return;
    const a = Q.l[key];
    if (!a || !a.length) return;
    const by = new Map();
    for (let i = 0; i < a.length; i += 3) { const b = a[i]; if (!by.has(b)) by.set(b, []); by.get(b).push([a[i + 1], a[i + 2]]); }
    const books = [...by.entries()].sort((x, y) => y[1].length - x[1].length);
    const CAP = 80;
    box.hidden = false;
    box.innerHTML = `<h4>${host.esc(I18N.t('In den Qumran-Rollen'))} <small>${host.esc(wcZahl(a.length / 3, '1 Zeile', '{} Zeilen') + ' · ' + wcZahl(books.length, '1 Rolle', '{} Rollen'))}</small></h4>
      ${books.slice(0, 12).map(([b, rs]) => `<details class="wcQbuch"><summary><b>${host.esc(Q.b[b])}</b> <small>${wcNum(rs.length)}</small></summary><div class="fmRL">${rs.slice(0, CAP).map(([f, l]) => `<span class="fmR"><a data-ref="${host.esc(Q.b[b] + ' ' + f + ':' + l)}">${f}:${l}</a></span>`).join(' ')}${rs.length > CAP ? ' …' : ''}</div></details>`).join('')}
      ${books.length > 12 ? `<p class="muted">${host.esc(I18N.t('… und {} weitere Bücher', wcNum(books.length - 12)))}</p>` : ''}
      <p class="muted wcLxN">${host.esc(I18N.t('Nichtbiblische Rollen (ETCBC DSS, CC BY-NC 4.0); gezählt nach dem Lemma in Konsonantenschrift, daher können gleich geschriebene Wörter mitgezählt sein.'))}</p>`;
  }
  // Targumim (ETCBC, Neofiti 1, Pseudo-Jonathan und Onkelos zum Pentateuch): Verse, in denen ein Targum-Wort dieses Lemma als Lexem oder Wurzel hat
  const loadTgIdx = () => tgIdxP || (tgIdxP = lazyScript('targum-idx.js', () => window.TARGUM_IDX).catch(() => { tgIdxP = null; return null; }));
  let tgIdxP = null;
  async function wcTargum(token) {
    const { lem } = fmCur;
    if (!lem) return;
    const key = String(lem[0]).replace(/[^\u05D0-\u05EA]/g, '').replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
    const X = await loadTgIdx(), box = host.$('#wcTg');
    if (token !== wcToken || !X || !box || !X.r[key]) return;
    let n = 0; const refs = X.r[key].map(d => (n += d)), TGN = ['N', 'PJ', 'O'];
    const by = new Map(); // Vers -> [Targume]
    refs.forEach(r => { const t = r % 4, q = (r - t) / 4, v = q % 1000, c = Math.floor(q / 1000) % 100, b = Math.floor(q / 100000), k = X.b[b] + ' ' + c + ':' + v; if (!by.has(k)) by.set(k, [b, c, v, []]); by.get(k)[3].push(t); });
    const verses = [...by.entries()], CAP = 120, cnt = [0, 0, 0]; refs.forEach(r => cnt[r % 4]++);
    box.hidden = false;
    box.innerHTML = `<h4>${host.esc(I18N.t('In den Targumim'))} <small>${host.esc(I18N.t('{} Verse (Onkelos: {}, Neofiti 1: {}, Pseudo-Jonathan: {})', wcNum(verses.length), wcNum(cnt[2]), wcNum(cnt[0]), wcNum(cnt[1])))}</small></h4>
      <div class="fmRL">${verses.slice(0, CAP).map(([k, [, , , ts]]) => `<span class="fmR"><a data-ref="${host.esc(k)}">${host.esc(k)}</a><small>${[...new Set(ts)].sort((a, b) => (b === 2) - (a === 2) || a - b).map(t => TGN[t]).join(' ')}</small></span>`).join('')}</div>
      ${verses.length > CAP ? `<p class="muted">${host.esc(I18N.t('… und {} weitere Verse', wcNum(verses.length - CAP)))}</p>` : ''}
      <p class="muted wcLxN">${host.esc(I18N.t('Targum Onkelos (O, Ausgabe Sperber), Neofiti 1 (N) und Pseudo-Jonathan (PJ), ETCBC Targum Corpus (CC BY-NC 4.0); gezählt nach Lexem oder Wurzel des aramäischen Wortes in Konsonantenschrift, daher können verwandte oder gleich geschriebene Wörter mitgezählt sein.'))}</p>`;
  }
  // Griechische Karte: welche hebräischen Wörter gibt dieses Lemma wieder? (Gegenrichtung desselben Index); Klick öffnet die hebräische Wortkarte
  let hebToken=-1,hebState=null;
  async function wcHeb(token) {
    if(hebToken===token||!fmCur?.greek)return;
    hebToken=token;hebState=null;
    const head=fmCur.lem[0],box=host.$('#wcHebrew');
    box.innerHTML='<p class="muted">'+host.esc(I18N.t('Lädt …'))+'</p>';
    const [LXX,hexapla,books]=await Promise.all([loadLxxRen(),loadHexRen(),loadWitnessRen()]);
    if(token!==wcToken)return;
    const groups=window.WordCardHebrew.collect({LXX,hexapla},head,window.GMorph.fold,window.RenderingSearch.findAncient);
    hebState={head,groups,lxxTotal:fmCur.mdl?.total||0,indices:{LXX,hexapla},books:books?.books||hexapla?.books||[],source:'all'};
    renderHebrew();
  }
  function renderHebrew(){
    if(!hebState)return;
    const S=hebState,e=host.esc,t=(s,...args)=>e(I18N.t(s,...args)),box=host.$('#wcHebrew'),rows=S.groups[S.source],total=rows.reduce((n,r)=>n+r.count,0),LEM=window.OSHB_LEMMAS||{};
    const name=k=>k==='all'?I18N.t('Alle'):k==='LXX'?'Septuaginta':k,colors=['#3688e8','#d95420','#179e78','#cc9100','#cc4c86','#16a400','#9683dc'];
    const pt=(r,a)=>[100+r*Math.sin(a),100-r*Math.cos(a)].map(x=>x.toFixed(2)).join(' ');
    let angle=0;
    const arcs=rows.map((r,i)=>{
      const end=angle+r.count/total*2*Math.PI,big=end-angle>Math.PI?1:0;
      const d=rows.length===1?'M 100 6 A 94 94 0 1 1 99.99 6 L 99.99 40 A 60 60 0 1 0 100 40 Z':`M ${pt(94,angle)} A 94 94 0 ${big} 1 ${pt(94,end)} L ${pt(60,end)} A 60 60 0 ${big} 0 ${pt(60,angle)} Z`;
      angle=end;const label=(LEM[r.lemma]?.[0]||r.lemma)+': '+wcNum(r.count)+' ('+Math.round(r.count/total*100)+' %)';
      return '<path class="wcHebSlice" d="'+d+'" fill="'+colors[i%colors.length]+'" data-hebrew-slice="'+e(r.lemma)+'" role="button" tabindex="0" aria-expanded="false" aria-label="'+e(label)+'"><title>'+e(label)+'</title></path>';
    }).join('');
    const ring='<svg class="wcHebRing" viewBox="0 0 200 200" role="group" aria-label="'+t('Hebräische Vorlage')+'">'+arcs+'<text x="100" y="100" class="wcHebCenter" lang="grc">'+e(S.head)+'</text><text x="100" y="123" class="wcHebTotal">'+wcNum(total)+'</text></svg>';
    box.innerHTML='<h4>'+t('Hebräische Vorlage')+'</h4><div class="wcHebSources">'+Object.entries(S.groups).map(([k,rs])=>'<button type="button" data-hebrew-source="'+k+'" aria-pressed="'+(k===S.source)+'">'+name(k)+' <small>'+wcNum(rs.reduce((n,r)=>n+r.count,0))+'</small></button>').join('')+'</div>'+
      '<p class="muted">'+e(name(S.source))+' · '+t('{} Zuordnungen · {} hebräische Wörter',wcNum(total),wcNum(rows.length))+'</p>'+
      '<p class="muted wcHebCoverage">'+t('Die Grafik zählt Wortzuordnungen, nicht sämtliche Vorkommen. Septuaginta insgesamt: {} Belege; eindeutig zugeordnete CATSS-Belege dieses Lemmas: {}. Erfasst sind bestimmte Tanach-Fassungen; deuterokanonische Bücher und nicht eindeutig zugeordnete Wortgruppen sind hier nicht enthalten.',wcNum(S.lxxTotal),wcNum(S.groups.LXX.reduce((n,r)=>n+r.count,0)))+'</p>'+
      (rows.length?'<div class="wcHebViz">'+ring+'<div class="wcHebRows">'+rows.map((r,i)=>{
       const lemma=LEM[r.lemma],label=lemma?.[0]||r.lemma,gloss=lemma?(I18N.lang==='de'&&lemma[2]?lemma[2]:lemma[1]):'',percent=r.count/total*100;
       return '<details class="wcHebEntry" data-hebrew-lemma="'+e(r.lemma)+'" style="--hc:'+colors[i%colors.length]+'"><summary><span class="wcHebLabel"><button type="button" class="wcHebWord" data-hebrew-reverse="'+e(r.lemma)+'" title="'+t('Andere griechische Wiedergaben anzeigen')+'"><bdi lang="he" dir="rtl">'+e(label)+'</bdi></button> <small>'+e(gloss||'')+'</small></span><span class="wcHebBar"><i style="width:'+percent+'%"></i></span><span>'+wcNum(r.count)+'</span><small>'+(percent<1?'&lt; 1':Math.round(percent))+' %</small></summary><button type="button" data-hebrew-reverse="'+e(r.lemma)+'">'+t('Andere griechische Wiedergaben anzeigen')+'</button><div class="wcHebReverse" hidden></div><button type="button" class="wcHL" data-hl="'+e(r.lemma)+'">'+t('Hebräische Wortkarte öffnen')+'</button>'+(r.sources?'<p class="muted">'+r.sources.map(x=>e(name(x.source))+' '+wcNum(x.count)).join(' · ')+'</p>':'')+'<div class="wcHebOccurrences fmRL"></div></details>';
      }).join('')+'</div></div>':'<p class="muted">'+t('Keine Zuordnungen vorhanden.')+'</p>')+
      '<p class="muted">'+t('Zuordnungen des Lemmas aus den gewählten Übersetzungen, unabhängig vom Korpus- und Grammatikfilter oben. Für Josephus und Philo liegen keine hebräischen Wortzuordnungen vor.')+'</p>';
  }
  async function renderHebrewOccurrences(entry,limit=12){
    const S=hebState,lemma=entry.dataset.hebrewLemma,box=entry.querySelector('.wcHebOccurrences');
    if(!S||!box)return;
    const rows=window.WordCardHebrew.occurrences(S.indices,lemma,S.head,window.GMorph.fold,S.source),shown=rows.slice(0,limit);
    const refOf=n=>S.books[Math.floor(n/1e6)]+' '+(Math.floor(n/1000)%1000)+':'+(n%1000);
    await wcTrCtxLoad(shown.map(r=>refOf(r.ref)));
    if(hebState!==S||!box.isConnected)return;
    const used=new Map();let book=null;
    box.innerHTML=shown.map(r=>{
      const ref=refOf(r.ref),bi=Math.floor(r.ref/1e6),key=ref+'|'+r.source;
      const words=wcVerseWords.get(ref)||[],taken=used.get(key)||new Set();used.set(key,taken);
      let i=words.findIndex((w,i)=>!taken.has(i)&&w.lem===lemma&&w.code===r.code);
      if(i<0)i=words.findIndex((w,i)=>!taken.has(i)&&w.lem===lemma);
      if(i>=0)taken.add(i);
      const heading=book===bi?'':'<b class="bk">'+host.esc(fmBook(S.books[bi]))+'</b>';book=bi;
      return heading+'<div class="wcHebOccurrence"><a href="#" data-ref="'+host.esc(ref)+'" data-same-lemma="'+host.esc(lemma)+'">'+(Math.floor(r.ref/1000)%1000)+':'+(r.ref%1000)+'</a><span lang="he" dir="rtl">'+host.esc(words[i]?.he||'—')+'</span><span lang="grc">'+host.esc(r.form||'—')+'</span><small class="muted">'+host.esc(r.source==='LXX'?'Septuaginta':r.source)+'</small></div>';
    }).join('')+(rows.length>limit?'<button type="button" data-hebrew-more="'+(limit+300)+'">'+host.esc(I18N.t('weitere {} Stellen zeigen',Math.min(300,rows.length-limit)))+'</button>':'');
  }
  host.$('#wcHebrew').addEventListener('toggle',e=>{
    if(!e.target.matches('.wcHebEntry'))return;
    const entry=e.target;
    host.$('#wcHebrew').querySelectorAll('[data-hebrew-slice]').forEach(slice=>{
      if(slice.dataset.hebrewSlice!==entry.dataset.hebrewLemma)return;
      slice.setAttribute('aria-expanded',String(entry.open));slice.classList.toggle('selected',entry.open);
    });
    if(entry.open)(fmCur?.aramHeb?renderAramOccurrences:renderHebrewOccurrences)(entry);
  },true);
  function toggleHebrewSlice(slice){
    const entry=[...host.$('#wcHebrew').querySelectorAll('.wcHebEntry')].find(x=>x.dataset.hebrewLemma===slice.dataset.hebrewSlice);
    if(!entry)return;entry.open=!entry.open;
    if(entry.open)entry.scrollIntoView({block:'nearest'});
  }
  {
    const box=host.$('#wcHebrew');
    const highlight=lemma=>box.querySelectorAll('.wcHebSlice,.wcHebEntry').forEach(x=>{
      const same=(x.dataset.hebrewSlice||x.dataset.hebrewLemma)===lemma;
      x.classList.toggle('dim',!!lemma&&!same);x.classList.toggle('highlight',!!lemma&&same);
    });
    const key=node=>node?.closest?.('.wcHebSlice,.wcHebEntry');
    for(const event of ['mouseover','focusin'])box.addEventListener(event,e=>{const x=key(e.target);if(x)highlight(x.dataset.hebrewSlice||x.dataset.hebrewLemma);});
    for(const event of ['mouseout','focusout'])box.addEventListener(event,e=>{if(!key(e.target))return;const x=key(e.relatedTarget);highlight(x?.dataset.hebrewSlice||x?.dataset.hebrewLemma||null);});
    box.addEventListener('keydown',e=>{const slice=e.target.closest('.wcHebSlice');if(slice&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggleHebrewSlice(slice);}});
  }
  host.$('#wcHebrew').addEventListener('click',e=>{
    const slice=e.target.closest('.wcHebSlice');if(slice){toggleHebrewSlice(slice);return;}
    const asrc=e.target.closest('[data-aram-source]');if(asrc&&aramState){const v=asrc.dataset.aramSource;aramState.src=v==='all'?'all':+v;renderAram();return;}
    const more=e.target.closest('[data-hebrew-more]');if(more){(fmCur?.aramHeb?renderAramOccurrences:renderHebrewOccurrences)(more.closest('.wcHebEntry'),+more.dataset.hebrewMore);return;}
    const source=e.target.closest('[data-hebrew-source]');if(source&&hebState){hebState.source=source.dataset.hebrewSource;renderHebrew();return;}
    const word=e.target.closest('[data-greek-rendering]');if(word){openCorpusForms(word.dataset.greekRendering,true);return;}
    const reverse=e.target.closest('[data-hebrew-reverse]');if(!reverse||!hebState)return;
    e.preventDefault();const entry=reverse.closest('.wcHebEntry'),box=entry.querySelector('.wcHebReverse');entry.open=true;
    if(!box.hidden){box.hidden=true;return;}box.hidden=false;
    const S=hebState,esc=host.esc,rows=window.WordCardHebrew.renderings(S.indices,reverse.dataset.hebrewReverse,S.source);
    box.innerHTML='<h5>'+esc(I18N.t('Griechische Wiedergaben dieses hebräischen Lemmas'))+'</h5>'+rows.map(r=>{
      const current=window.GMorph.fold(r.label)===window.GMorph.fold(S.head);
      return '<details><summary>'+(r.type==='lemma'?'<button type="button" data-greek-rendering="'+esc(r.label)+'"><bdi lang="grc">'+esc(r.label)+'</bdi></button>':'<bdi lang="grc">'+esc(r.label)+'</bdi>')+' · '+wcNum(r.count)+(current?' · '+esc(I18N.t('Aktuelles Wort')):'')+'</summary>'+r.sources.map(x=>'<p>'+esc(x.source==='LXX'?'Septuaginta':x.source)+' · '+wcNum(x.count)+'</p><div class="fmRL">'+x.refs.map(n=>{
        const book=S.books[Math.floor(n/1e6)],ch=Math.floor(n/1000)%1000,v=n%1000,ref=book+' '+ch+':'+v;
        return '<a href="#" data-ref="'+esc(ref)+'" data-same-lemma="'+esc(reverse.dataset.hebrewReverse)+'">'+esc(fmBook(book))+' '+ch+':'+v+'</a>';
      }).join(' · ')+'</div>').join('')+'</details>';
    }).join('');
  });
  // Lemma-Suche griechisch: Sprache „Andere“, Treffer „Alle Formen“
  function gSearchAll(lemma) {
    closeForms(); host.showTab('search');
    host.sEntApply({ q: lemma, l: 'other', m: 'lemma' });
    host.renderSearchSaved(); host.runSearch();
  }
  function wcSearchAll() { // Lemma-Suche in der Suchmaske: Hebräisch, Treffer „Alle Formen“
    const { lem } = fmCur; if (!lem) return;
    if (fmCur.family) { const { family, lemma } = fmCur; closeForms(); host.openConcordance(family.root, 'all:'+lemma.replace(/\s+/g,'')); return; }
    if (fmCur.targum || fmCur.psFilter) { wcBookRefs('*', true); host.$('#wcBookRefs').scrollIntoView({ block: 'nearest' }); return; }
    if (fmCur.greek) { gSearchAll(lem[0]); return; }
    closeForms(); host.showTab('search');
    host.sEntApply({ q: lem[0].replace(/[^א-ת]/g, ''), l: 'he', m: 'lemma' });
    host.renderSearchSaved(); host.runSearch();
  }
  // ---------- Wortkarte: Verlauf (Zurück/Vor) ----------
  // Wie im Browser: jeder Schritt, der den Inhalt wesentlich wechselt (anderes Wort, anderer Reiter, Homonym, Fassung, Filter), legt einen Eintrag an und
  // schneidet den Vorwärts-Teil ab. Ein Eintrag hält den ganzen Zustand der Karte (Wort, Reiter, Fassung, Homonym, Filter, aufgeklappte Zeile, gewählte
  // Stellenlisten, Scrollposition); der Zustand des aktuellen Eintrags wird beim Verlassen nachgetragen. Der Verlauf bleibt über das Schließen hinaus
  // erhalten (bis zum Neustart), höchstens FM_HMAX Einträge.
  const FM_HMAX = 50;
  let fmHist = [], fmHi = -1, fmRest = null, fmActive = false, fmHold = null; // fmActive: die Wortkarte ist das Fenster, in dem man gerade arbeitet
  const wcTrLive = () => (wcTrState && fmCur && !fmCur.greek && !fmCur.syriac && wcTrState.tok === wcToken && wcTrState.base === fmCur.lemma ? wcTrState : null);
  const fmLemGloss = id => { const l = (window.OSHB_LEMMAS || {})[id]; return l ? (I18N.lang === 'de' && l[2] ? l[2] : l[1]) : ''; };
  function wcLemmaLabel(id) {
    const head = window.OSHB_LEMMAS?.[id]?.[0];
    return head ? [head, fmLemGloss(id) || id].join(' · ') : id;
  }
  function wcScope(family) {
    if (!fmCur || !!fmCur.family === family) return;
    const { lemma } = fmCur, h = fmHist[fmHi];
    fmHistSave();
    const next = { greek: false, lemma, family, info: h?.info, tab: fmTab, scroll: 0,
      tr: h?.tr ? { ...h.tr, f: {}, open: null, same: null, sameLimits: {}, allRows: false, refLim: 12 } : null };
    fmHistPush(next);
    openForms(lemma, next.info, fmTab, next);
  }
  function fmHistLabel(h) { // für den Tooltip: wohin führt der Schritt?
    if(h.info?.syriac)return h.info.query+' · SEDRA'+(h.tab==='forms'?' · '+I18N.t('Alle Formen (Tabelle)'):'');
    const l = !h.greek && (window.OSHB_LEMMAS || {})[h.lemma];
    let s = h.info && h.info.targum ? (((window.TARGUM_FORMS || {}).L || {})[h.lemma.slice(3)] || [[h.lemma]])[0][0] : h.greek ? h.lemma : l ? l[0] + ' ' + fmLemGloss(h.lemma) : String(h.lemma);
    if (h.tab === 'forms') s += ' – ' + I18N.t('Alle Formen (Tabelle)');
    else if (h.tr) {
      s += ' – ' + I18N.t(WC_TR_LABEL[h.tr.cur] || h.tr.cur);
      if (h.tr.cmp) for (const k of h.tr.cmp.split('+')) s += ' ↔ ' + I18N.t(WC_TR_LABEL[k] || k);
      if (h.tr.lemma !== h.lemma && fmLemGloss(h.tr.lemma)) s += ' · ' + fmLemGloss(h.tr.lemma);
      const fv = Object.values(h.tr.f || {}); if (fv.length) s += ' · ' + fv.map(v => I18N.t(v)).join(', ');
    }
    return s;
  }
  function fmHistUI() {
    const mac = !!(window.platform && window.platform.isMac);
    [['#fmBack', -1, 'Zurück', 'Zurück: {}', mac ? 'Cmd+[' : 'Alt+←'], ['#fmFwd', 1, 'Vor', 'Vor: {}', mac ? 'Cmd+]' : 'Alt+→']].forEach(([id, d, none, to, key]) => {
      const b = host.$(id), h = fmHist[fmHi + d]; if (!b) return;
      b.disabled = !h; b.title = (h ? I18N.t(to, fmHistLabel(h)) : I18N.t(none)) + ' (' + key + ')';
    });
  }
  const fmKey = () => { const S = wcTrLive(); return JSON.stringify([fmTab, S ? [S.lemma, S.cur, S.f, S.cmp || 0] : 0]); };
  function fmHistSave() { // Zustand der gezeigten Karte in den aktuellen Eintrag schreiben
    const h = fmHist[fmHi], p = host.$('#formsPanel');
    if (!h || p.hidden || !fmCur || fmCur.lemma !== h.lemma || !!fmCur.greek !== h.greek) return; // geschlossen oder noch am Laden
    h.tab = fmTab; h.scroll = p.scrollTop;h.corpus=corpora.snapshot();
    if(fmCur.peshitta)h.peshFilters={...fmCur.filters};
    const S = wcTrLive(); if (S) h.tr = { lemma: S.lemma, cur: S.cur, cmp: S.cmp || null, f: { ...S.f }, open: S.open, allRows: S.allRows, refLim: S.refLim, same:S.same??null,sameLimits:{...S.sameLimits} };
    const bx = host.$('#wcBookRefs'), c = host.$('#wcBody .wcForms .fmF.sel'), fc = host.$('#fmBody .fmF.sel');
    h.book = (bx && bx.dataset.b) || ''; h.ps = fmCur.psFilter?.who ?? null; h.chip = c ? c.dataset.i : null; h.fchip = fc ? fc.dataset.i : null;
  }
  function fmHistPush(e) {
    fmHist.length = fmHi + 1; fmHist.push(e); // Vorwärts-Teil abschneiden
    if (fmHist.length > FM_HMAX) fmHist.splice(0, fmHist.length - FM_HMAX);
    fmHi = fmHist.length - 1; fmHistUI();
  }
  function fmHistOpen(greek, lemma, info, tab, rest) { // eine Wortkarte wird geöffnet (aus dem Text, aus einer anderen Karte, aus dem Wörterbuch …)
    if (rest) return; // Zurück/Vor: kein neuer Eintrag
    fmActive = !(typeof host.pins !== 'undefined' && host.pins.forms) || fmActive; // schwebend liegt die Karte über dem Text und ist damit das aktive Fenster; angepinnt erst nach einem Klick hinein
    fmHistSave();
    const fresh = { greek, lemma, family: false, info: info || null, tab: fmTabName(tab), tr: null, book: '', chip: null, fchip: null, scroll: 0 }, h = fmHist[fmHi];
    if (h && h.lemma === lemma && h.greek === greek && h.info?.who === info?.who) { Object.assign(h, fresh); fmHistUI(); } else fmHistPush(fresh); // dasselbe Wort (und dieselbe Person) noch einmal: kein doppelter Eintrag
  }
  // Schritt innerhalb der Karte (Reiter, Fassung, Filter, Homonym): vorher den Stand merken, danach – wenn sich etwas geändert hat – ein neuer Eintrag
  function fmStep(fn) {
    const h = fmHist[fmHi];
    if (!h || !fmCur || fmCur.lemma !== h.lemma) { fn(); return; }
    fmHistSave(); const before = fmKey(); fn();
    if (fmKey() === before) return;
    fmHistPush({ ...h, tr: h.tr ? { ...h.tr, f: { ...h.tr.f } } : null }); fmHistSave(); fmHistUI();
  }
  function fmRestTr(h) { // Übersetzungsstatistik: Homonym, Fassung, Filter, aufgeklappte Zeile eines Eintrags einsetzen
    const S = wcTrState, t = h.tr; if (!S || !t) return;
    if (t.lemma !== S.lemma) { const x = S.sis.find(s => s.id === t.lemma); if (x) { S.lemma = x.id; S.src = x.src; S.keys = x.keys; S.IR = x.IR; } }
    S.cur = S.keys.includes(t.cur) ? t.cur : S.keys[0]; S.cmp = wcCmpL(S, t.cmp).join('+') || null; S.f = { ...t.f }; S.open = t.open; S.allRows = !!t.allRows; S.refLim = t.refLim || 12;S.same=t.same??null;S.sameLimits={...t.sameLimits};
    if (fmTrPick !== 'off') fmTrPick = S.cur; // nur für diese Karte
    fmTrApply();
  }
  function fmScrollHold(top) { // Scrollposition halten, bis die nachgeladenen Abschnitte (Wörterbücher, Stellen …) stehen oder man selbst scrollt
    fmHold = { top, token: wcToken, until: Date.now() + 5000 }; host.$('#formsPanel').scrollTop = top;
  }
  function fmRestBase(h) {
    corpora.restore(h.corpus); // Reiter, gewählte Stellenlisten und Scrollposition eines Eintrags
    fmShowTab(h.tab);
    if (fmCur) {
      if (host.$('#wcBookRefs')) wcBookRefs(h.ps != null && h.book === '*' ? null : h.book || null); // Stellen einer Person: sobald ihre Zeile da ist
      if (host.$('#wcFormRefs')) wcFormRefs((h.chip != null && host.$$('#wcBody .wcForms .fmF').find(x => x.dataset.i === h.chip)) || null);
      host.$$('#fmBody .fmRefRow').forEach(x => x.remove()); host.$$('#fmBody .fmF.sel').forEach(x => x.classList.remove('sel'));
      const fc = h.fchip != null && host.$$('#fmBody .fmF').find(x => x.dataset.i === h.fchip);
      if (fc && fc.closest('tr')) { fc.classList.add('sel'); fmRefs(fc, false); }
    }
    fmScrollHold(h.scroll || 0);
  }
  function fmHistGo(d) {
    const k = fmHi + d, p = host.$('#formsPanel'); if (k < 0 || k >= fmHist.length || p.hidden) return;
    fmHistSave(); const who = fmHist[fmHi]?.info?.who; fmHi = k; const h = fmHist[k]; fmHistUI();
    host.hovApi && host.hovApi.hide();
    if (fmCur && fmCur.lemma === h.lemma && !!fmCur.greek === h.greek && !!fmCur.family === !!h.family && who === h.info?.who && host.$('#wcBody .wcSec') && (!h.tr || wcTrLive())) { // dasselbe Wort, dieselbe Person: nur den Zustand umstellen
      if (h.tr) { fmRestTr(h); wcTrRender(); }
      fmRestBase(h);
    } else fmLoad(h);
  }
  function fmLoad(h) { // die Karte eines Verlaufseintrags laden
    if(h.info?.aramaicRoot)return openAramaicRoot(h.info.aramaicRoot,h.tab,h);
    else if(h.info?.corpus)return openCorpusForms(h.info.head,h.info.greek,h.tab,h);
    else if(h.info?.peshitta)return openPForms(h.info.id,h.info,h.tab,h);
    else if(h.info?.syriac)return openSForms(h.info.query,h.info,h.tab,h);
    else if (h.info && h.info.targum) return openTForms(h.lemma.slice(3), h.info, h.tab, h);
    else return (h.greek ? openGForms : openForms)(h.lemma, h.info, h.tab, h);
  }
  // Teilen: Link zu dieser Karte mit Reiter, Textbereich und Übersetzung (library-share.js); am Handy das Teilen-Menü des Geräts, sonst in die Zwischenablage
  const fmShare = host.$('#fmShare'), fmShareIcon = () => { fmShare.innerHTML = window.LibraryVerseMenu?.icon('share') || '↗'; };
  fmShareIcon();
  fmShare.onclick = async () => {
    fmHistSave(); const h = fmHist[fmHi], link = h && window.LibraryShare.wordHash(h); if (!link) return;
    const name = (host.$('#fmHead .fmLem')?.textContent || fmHistLabel(h)) + (h.tab === 'forms' ? ' – ' + I18N.t('Alle Formen (Tabelle)') : h.tab === 'concordance' ? ' – ' + I18N.t('Konkordanz') : ''), url = (window.__teilen ? location.origin + location.pathname.replace(/[^/]*$/, '') : window.LibraryShare.WEB) + link;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: name + ' – Safran', text: name, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); } catch { prompt(I18N.t('Link'), url); return; }
    fmShare.textContent = '✓'; fmShare.title = I18N.t('Link kopiert'); setTimeout(() => { fmShareIcon(); fmShare.title = I18N.t('Link zu dieser Wortkarte oder Tabelle teilen'); }, 1600);
  };
  // Ist der Kopf der Karte aus dem Bild gescrollt, steht das Wort statt „Wortkarte“ in der Leiste
  { const p = host.$('#formsPanel'), b = p.querySelector('.lhead > b'); let alt = null;
    const zeig = () => { const l = host.$('#fmHead .fmLem'), weg = l?.textContent && l.getBoundingClientRect().bottom < b.getBoundingClientRect().bottom; if (weg) { alt ??= b.textContent; if (b.textContent !== l.textContent) b.textContent = l.textContent; } else if (alt != null) { b.textContent = alt; alt = null; } };
    p.addEventListener('scroll', zeig, { passive: true }); }
  async function openShared(hash) { // geteilter Link: Karte wie beim Absender, als neuer Schritt im Verlauf
    const h = window.LibraryShare.wordParse(hash); if (!h) return false;
    if (h.info?.corpus && h.info.mishnah) h.info.mishnah.dictionaries = window.LibraryMishnahMorph?.dictionaries?.();
    if (!h.greek && !h.info) await lazyScript('oshb-lemmas.js', () => window.OSHB_LEMMAS).catch(() => null); // beim ersten Aufruf noch nicht geladen: sonst fehlt das Wort im Kopf
    fmHistSave(); fmHistPush(h); fmActive = true; await fmLoad(h);
    if (h.tab !== 'card') setTimeout(() => { if (fmHist[fmHi] === h && !host.$('#formsPanel').hidden) { fmHold = null; host.$('#fmTabs').scrollIntoView({ block: 'start' }); } }, 900); // gleich zur Tabelle
    return true;
  }
  host.$('#fmBack').onclick = () => fmHistGo(-1);
  host.$('#fmFwd').onclick = () => fmHistGo(1);
  fmHistUI();
  if (window.ResizeObserver) { // nachgeladene Abschnitte ändern die Höhe: die wiederhergestellte Scrollposition nachführen
    const ro = new ResizeObserver(() => { const p = host.$('#formsPanel'); if (!fmHold) return; if (fmHold.token !== wcToken || Date.now() > fmHold.until) { fmHold = null; return; } if (Math.abs(p.scrollTop - fmHold.top) > 1) p.scrollTop = fmHold.top; });
    ro.observe(host.$('#wcBody')); ro.observe(host.$('#fmBody'));
  }
  host.$('#formsPanel').addEventListener('scroll', e => { if (fmHold && fmHold.token === wcToken && Date.now() <= fmHold.until && Math.abs(e.target.scrollTop - fmHold.top) > 1) e.target.scrollTop = fmHold.top; }, { passive: true }); // der Browser gleicht nachgeladene Abschnitte selbst aus und verschöbe die Stelle
  ['wheel', 'pointerdown', 'touchstart', 'keydown'].forEach(ev => host.$('#formsPanel').addEventListener(ev, () => { fmHold = null; }, { passive: true, capture: true }));
  document.addEventListener('pointerdown', e => { fmActive = !!(e.target.closest && e.target.closest('#formsPanel')); }, true);
  host.$('#formsPanel').addEventListener('focusin', () => { fmActive = true; });

  // ---------- Wortkarte: Suche im Fenster (Cmd/Strg+F, solange die Wortkarte aktiv ist) ----------
  // Durchsucht Kopf und gezeigten Reiter; verglichen wird ohne Groß-/Kleinschreibung, hebräisch ohne Vokale und Akzente, griechisch ohne Akzente.
  // Auch Zugeklapptes wird gefunden und beim Springen aufgeklappt: Wörterbuchartikel, „+ weitere“, Abschnitte der Formentabelle sowie – über das
  // Verzeichnis S.hid aus wcTrRender – die Formen eingeklappter Zeilen, Einzelbelege, weitere Wiedergaben und „Weitere Merkmale“.
  // Nicht durchsucht werden die Stellen (Verse) eingeklappter Zeilen: sie werden erst beim Aufklappen geladen.
  const wcF = { hits: [], idx: -1, timer: null };
  const wcFHl = (name, rs) => { try { if (!rs.length) CSS.highlights.delete(name); else CSS.highlights.set(name, new Highlight(...rs)); } catch { /* ältere Engine */ } };
  const wcFCh = c => { let o = ''; for (const x of c.toLowerCase().normalize('NFD')) { if (/[̀-֑ͯ-ֽֿׁׂׄ-ׇ\u0730-\u074a]/.test(x)) continue; o += x === 'ς' ? 'σ' : x === '־' || /\s/.test(x) ? ' ' : x; } return o; };
  const wcFNorm = s => { let o = ''; for (const c of String(s)) o += wcFCh(c); return o.replace(/ +/g, ' '); };
  const wcFMore = h => h && h.nextElementSibling && h.nextElementSibling.matches('.wcDMoreB, .fmMoreB') ? h.nextElementSibling : null;
  const wcFindWanted = () => { const p = host.$('#formsPanel'); return !p.hidden && !document.querySelector('dialog[open]') && (fmActive || p.contains(document.activeElement) || p.matches(':hover')); };
  function wcFindRun(keep, scroll) {
    const p = host.$('#formsPanel'), prev = wcF.idx, cnt = host.$('#fmFindN'), q = wcFNorm(host.$('#fmFindIn').value).trim();
    wcF.hits = []; wcF.idx = -1; wcFHl('wcfind', []); wcFHl('wcfind-active', []); cnt.textContent = ''; cnt.title = '';
    if (host.$('#fmFind').hidden || p.hidden || !q) return;
    const hits = [];
    for (const root of [host.$('#fmHead'), host.$(corpora.enabled()?'#fmCorpusBody':{ forms: '#fmBody', card: '#wcBody', concordance: '#fmConcordanceBody' }[fmTab]),...(fmTab==='card'?[host.$('#wcDict'),host.$('#wcHebrew')]:[])]) {
      const groups = new Map(), walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement; if (!el || el.closest('svg, script, style')) continue;
        const h = el.closest('[hidden]'); if (h && !wcFMore(h)) continue; // versteckt und nicht aufklappbar
        if (!h && !el.closest('details:not([open])') && el.checkVisibility && !el.checkVisibility()) continue;
        const key = el.closest('summary, p, li, td, th, button, h4, .ln, .bk, .wcTrR, .fm, .fmR, div') || root;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(node);
      }
      for (const nodes of groups.values()) {
        let n = ''; const map = []; let last = null; // map[i] = [Textknoten, Position] zu jedem Zeichen von n
        for (const node of nodes) {
          if (last && node.parentElement !== last && n && !n.endsWith(' ')) { n += ' '; map.push(null); } // getrennte Elemente (Wort und Zahl daneben) nicht zusammenziehen
          last = node.parentElement;
          const txt = node.nodeValue;
          for (let i = 0; i < txt.length; i++) for (const c of wcFCh(txt[i])) { if (c === ' ' && (!n || n.endsWith(' '))) continue; n += c; map.push([node, i]); }
        }
        for (let pos = n.indexOf(q); pos >= 0; pos = n.indexOf(q, pos + q.length)) {
          let s0 = pos, e0 = pos + q.length - 1;
          while (s0 <= e0 && !map[s0]) s0++;
          while (e0 >= s0 && !map[e0]) e0--;
          if (s0 > e0) continue;
          const r = document.createRange(); r.setStart(map[s0][0], map[s0][1]); r.setEnd(map[e0][0], map[e0][1] + 1); hits.push({ r });
        }
      }
    }
    const S = fmTab === 'card' && wcTrLive(); // Eingeklapptes der Übersetzungsstatistik: Treffer ohne Textstelle, an ihrer Zeile verankert
    if (S && S.hid) for (const x of S.hid) {
      const a = host.$('#wcTr ' + x.sel); if (!a) continue;
      const n = wcFNorm(x.text); let k = 0;
      for (let pos = n.indexOf(q); pos >= 0; pos = n.indexOf(q, pos + q.length)) { const r = document.createRange(); r.selectNodeContents(a); r.collapse(false); hits.push({ r, v: x, k: k++ }); }
    }
    hits.sort((a, b) => a.r.compareBoundaryPoints(Range.START_TO_START, b.r) || (a.k || 0) - (b.k || 0));
    wcF.hits = hits; wcFHl('wcfind', hits.filter(x => !x.v).map(x => x.r));
    cnt.title = I18N.t('Eingeklapptes wird mit durchsucht und beim Springen aufgeklappt; die Stellen einer eingeklappten Zeile erst nach dem Aufklappen.');
    if (!hits.length) { cnt.textContent = I18N.t('keine Treffer'); return; }
    if (keep && prev >= 0) wcFindGo(Math.min(prev, hits.length - 1), false);
    else { const j = hits.findIndex(x => !x.v); wcFindGo(j >= 0 ? j : 0, scroll); } // beim Tippen zuerst ein sichtbarer Treffer
  }
  function wcFindGo(i, scroll, reveal) {
    const n = wcF.hits.length, cnt = host.$('#fmFindN'); if (!n) return;
    i = ((i % n) + n) % n; const h = wcF.hits[i];
    if (h.v && reveal) { wcFindReveal(h); return; }
    wcF.idx = i; cnt.textContent = I18N.t('{} von {}', wcNum(i + 1), wcNum(n));
    if (h.v) { wcFHl('wcfind-active', []); const a = host.$('#wcTr ' + h.v.sel); if (a && scroll) a.scrollIntoView({ block: 'center', inline: 'nearest' }); return; }
    const el = h.r.startContainer.parentElement;
    if (scroll && el) {
      for (let d = el.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) d.open = true;
      const mb = wcFMore(el.closest('[hidden]')); if (mb) mb.click();
      fmHold = null; el.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
    wcFHl('wcfind-active', [h.r]);
  }
  function wcFindReveal(h) { // Treffer in Eingeklapptem: aufklappen, neu suchen, zum ersten Treffer im Aufgeklappten
    const S = wcTrLive(), x = h.v; if (!S || !host.$('#wcTr')) return;
    const seen = new Set(host.$$('#wcTr .wcTrR[data-g]').map(e => e.dataset.g)), nfr = host.$$('#wcTr .wcTrFR').length;
    if (x.act === 'open') { S.open = x.key; S.refLim = 12; } else if (x.act === 'rows') S.allRows = true; else wcTrMore = true;
    wcTrRender(); wcFindRun(true, false);
    const inside = r => {
      const el = r.startContainer.parentElement;
      if (x.act === 'open') { const X = el.closest('.wcTrX'), R = X && X.previousElementSibling; return !!R && R.dataset.g === x.key; }
      if (x.act === 'rows') { const R = el.closest('.wcTrR[data-g]'); return !!R && !seen.has(R.dataset.g); }
      const F = el.closest('.wcTrFR'); return !!F && host.$$('#wcTr .wcTrFR').indexOf(F) >= nfr;
    };
    let j = wcF.hits.findIndex(y => !y.v && inside(y.r));
    if (j >= 0) { for (let c = 0; c < h.k && wcF.hits[j + 1] && !wcF.hits[j + 1].v && inside(wcF.hits[j + 1].r); c++) j++; wcFindGo(j, true); return; }
    const a = host.$('#wcTr ' + (x.act === 'open' ? `.wcTrR[data-g="${x.key}"]` : '.wcTrL')); // noch kein Text dazu (Stellen laden nach): die aufgeklappte Zeile zeigen
    if (a) { fmHold = null; a.scrollIntoView({ block: 'center', inline: 'nearest' }); const r0 = document.createRange(); r0.selectNode(a); const k = wcF.hits.findIndex(y => y.r.compareBoundaryPoints(Range.START_TO_START, r0) >= 0); if (k >= 0) wcFindGo(k, false); }
  }
  function wcFindStep(fwd) {
    if (!host.$('#fmFindIn').value.trim()) return;
    if (!wcF.hits.length) { wcFindRun(false, true); return; }
    const cur = wcF.hits[wcF.idx];
    if (cur && cur.v) { wcFindReveal(cur); return; } // der gezeigte Treffer steckt in einer eingeklappten Zeile: erst aufklappen
    wcFindGo(wcF.idx + (fwd ? 1 : -1), true, true);
  }
  function wcFindSoon() { if (host.$('#fmFind').hidden) return; clearTimeout(wcF.timer); wcF.timer = setTimeout(() => wcFindRun(true, false), 150); } // Inhalt hat sich geändert: Markierungen nachziehen, ohne zu springen
  function wcFindOpen() { const b = host.$('#fmFind'), i = host.$('#fmFindIn'); b.hidden = false; fmActive = true; i.focus(); i.select(); if (i.value.trim()) wcFindRun(true, false); }
  function wcFindClose() { clearTimeout(wcF.timer); host.$('#fmFind').hidden = true; wcF.hits = []; wcF.idx = -1; wcFHl('wcfind', []); wcFHl('wcfind-active', []); host.$('#fmFindN').textContent = ''; }
  host.$('#fmFindIn').addEventListener('input', () => wcFindRun(false, true));
  host.$('#fmFindIn').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); wcFindStep(!e.shiftKey); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); wcFindStep(e.key === 'ArrowDown'); }
  });
  host.$('#fmFindNext').onclick = () => wcFindStep(true);
  host.$('#fmFindPrev').onclick = () => wcFindStep(false);
  host.$('#fmFindX').onclick = wcFindClose;
  { const mo = new MutationObserver(wcFindSoon); ['#fmHead', '#wcBody', '#fmBody', '#wcDict', '#wcHebrew'].forEach(s => mo.observe(host.$(s), { childList: true, subtree: true, characterData: true })); }
  // Tasten der Wortkarte: Zurück/Vor (Alt+←/→, Cmd/Strg+[ / ]), Suche (Cmd/Strg+F), Escape schließt zuerst die Suche – alles nur, solange die Wortkarte aktiv ist
  document.addEventListener('keydown', e => {
    const p = host.$('#formsPanel'); if (p.hidden || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') { if (!host.$('#fmFind').hidden) { e.preventDefault(); e.stopImmediatePropagation(); wcFindClose(); if (p.contains(document.activeElement)) document.activeElement.blur(); } return; }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f') { if (wcFindWanted()) { e.preventDefault(); e.stopImmediatePropagation(); wcFindOpen(); } return; }
    let d = 0;
    if (e.altKey && !mod && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return; d = e.key === 'ArrowLeft' ? -1 : 1; }
    else if (mod && !e.shiftKey && !e.altKey && (e.key === '[' || e.key === ']')) d = e.key === '[' ? -1 : 1;
    if (!d || !(fmActive || p.contains(document.activeElement))) return;
    e.preventDefault(); e.stopImmediatePropagation(); fmHistGo(d);
  }, true);
  // „↗ Wörterbuch“: im Wörterbuch der Werkzeugleiste; nur wer schon im großen Wörterbuch arbeitet, bleibt dort
  function insWoerterbuch(q, only, sedraId) { if (document.documentElement.dataset.tab === 'dict') { closeForms(); host.dictLookup(q, only, false, sedraId); } else host.openDict(q, only, sedraId); }
  const closeForms = () => { fmHistSave(); wcFindClose(); fmActive = false; host.$('#formsPanel').hidden = true; host.hovApi && host.hovApi.hide(); wcToken++; };
  host.$('#fmClose').onclick = closeForms;
  host.$('#fmTabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return; fmStep(() => { fmShowTab(b.dataset.t); if (fmTab === 'forms') { const c = host.$('#fmBody .fmF.cur'); if (c) c.scrollIntoView({ block: 'center' }); } else host.$('#formsPanel').scrollTop = 0; }); });
  host.$('#formsPanel').addEventListener('click', e => {
    if(!e.target.closest('#wcBody,#wcDict,#wcHebrew,.psKopf'))return;
    if (!fmCur) return;
    if(fmCur.syriac){const b=e.target.closest('[data-sid],[data-family-id]');if(b){const id=b.dataset.sid||b.dataset.familyId,query=b.dataset.familyId?window.SEDRA_DATA.lexemes[id].form:fmCur.query;openSForms(query,{id},'card');return;}if(!e.target.closest('#wcDict,#wcSyriacMentions'))return;}

    const syGo=e.target.closest('.wcSyDictGo');if(syGo){const q=syGo.dataset.q,only={id:syGo.dataset.id,name:syGo.dataset.name};insWoerterbuch(q,only);return;}
    const src = e.target.closest('.dbody .dsrc[data-sref]'); // Stellenangabe im aufgeklappten Wörterbuchartikel
    if (src) { e.preventDefault(); host.hovApi && host.hovApi.hide(); host.jumpTo(src.dataset.sref, host.BG(e)); return; }
    const dr = e.target.closest('.dbody .dref[data-q]'); if (dr) { const only=dictionaryScope();closeForms();host.openDict(dr.dataset.q,only);return; }
    const a = e.target.closest('.fmRL a[data-ref]');
    if (a) { e.preventDefault();host.hovApi && host.hovApi.hide(); host.jumpTo(a.dataset.ref, host.BG(e)); return; }
    const rx = e.target.closest('.fmRX'); if (rx) { if (rx.closest('#wcBookRefs')) wcBookRefs(null); else wcFormRefs(null); return; }
    const mb = e.target.closest('.wcDMoreB'); if (mb) { const m = mb.previousElementSibling; m.hidden = !m.hidden; mb.textContent = m.hidden ? I18N.t('+ {} weitere', mb.dataset.n) : I18N.t('weniger'); return; }
    const al = e.target.closest('.fmAll'); if (al) { if (al.closest('#wcBookRefs')) wcBookRefs(host.$('#wcBookRefs').dataset.b, true); else wcFormRefs(host.$('#wcBody .wcForms .fmF.sel'), true); return; }
    const rootButton = e.target.closest('.wcRoot');
    if (rootButton) {
      const lemma = fmCur.lemma;
      closeForms();
      host.openConcordance(rootButton.dataset.root, lemma);
      return;
    }
    if (e.target.closest('.wcAll')) { wcSearchAll(); return; }
    const ws = e.target.closest('.wsearch'); if (ws) { host.searchTanakh?.(ws.dataset.q); return; }
    const gl = e.target.closest('.wcGL[data-gl]'); if (gl) { openGForms(gl.dataset.gl, null, 'card'); return; }
    const ps = e.target.closest('[data-ps-group]');
    if (ps && wcTrState?.src.Peshitta) {
      wcTrState.cur = 'Peshitta'; wcTrState.cmp = null; wcTrState.f = {}; wcTrState.open = ps.dataset.psGroup;
      wcTrRender(); host.$('#wcTr').scrollIntoView({ block: 'start' }); return;
    }
    const tq = e.target.closest('.wcTgL[data-q]'); if (tq) { host.openDict(tq.dataset.q); return; }
    const same=e.target.closest('.wcSamePick');if(same){const S=wcTrLive();if(S){S.same=S.same===same.dataset.g?null:same.dataset.g;S.sameLimits={};wcTrRender();host.$('#wcTr .wcSame')?.scrollIntoView({block:'nearest'});}return;}
    if(e.target.closest('.wcSameClose')){if(wcTrState){wcTrState.same=null;wcTrRender();}return;}
    const moreSame=e.target.closest('.wcSameMore');if(moreSame){const S=wcTrLive();if(S){S.sameLimits={...S.sameLimits,[moreSame.dataset.lemma]:+moreSame.dataset.limit};const opened=[...host.$$('#wcTr .wcSameEntry[open]')].map(x=>x.dataset.lemma);wcTrRender();host.$$('#wcTr .wcSameEntry').forEach(x=>x.open=opened.includes(x.dataset.lemma));}return;}
    const ts = e.target.closest('.wcTrSrc[data-src]'); if (ts) { fmStep(() => wcTrShow(ts.dataset.src, e.ctrlKey || e.metaKey)); return; }
    const cb = e.target.closest('.wcTrCmpB[data-cmp]'); if (cb) { const top = cb.closest('.wcQ')?.scrollTop || 0; fmStep(() => wcTrShow(cb.dataset.cmp, true)); const L = host.$('#wcQ-src'); if (L?.showPopover) { L.addEventListener('toggle', () => { L.scrollTop = top; }, { once: true }); L.showPopover(); } return; } // Liste bleibt offen: so lassen sich gleich mehrere wählen
    if (e.target.closest('.wcTrCmpX')) { fmStep(wcTrCmpOff); return; }
    const tf = e.target.closest('.wcTrFV[data-dim]'); if (tf) { fmStep(() => wcTrFilt(tf.dataset.dim, tf.dataset.val)); return; }
    const th = e.target.closest('.wcTrHm[data-lem]'); if (th) { wcTrLemma(th.dataset.lem); return; }
    if (e.target.closest('.wcTrMoreB')) { wcTrMore = !wcTrMore; try { localStorage.setItem('wcTrMore', wcTrMore ? '1' : '0'); } catch { /* egal */ } wcTrRender(); return; }
    if (e.target.closest('.wcTrAllRows')) { if (wcTrState) { wcTrState.allRows = true; wcTrRender(); } return; }
    const tm = e.target.closest('.wcTrMoreRefs[data-to]'); if (tm) { if (wcTrState) { wcTrState.refLim = +tm.dataset.to; wcTrRender(); } return; }
    const tc = e.target.closest('.wcTrCtxT'); if (tc) { wcTrCtx = !wcTrCtx; try { localStorage.setItem('wcTrCtx', wcTrCtx ? '1' : '0'); } catch { /* egal */ } if (wcTrState) { wcTrState.ctx = wcTrCtx; wcTrRender(); } return; }
    const tr = e.target.closest('.wcTrR.can[data-g]'); if (tr && !e.target.closest('a')) { wcTrRefs(tr.dataset.g); return; }
    if (e.target.closest('.wcPsF')) { wcPersonFilter(null); return; }
    const hl = e.target.closest('.wcHL[data-hl]'); if (hl) { openForms(hl.dataset.hl, hl.dataset.who ? { who: +hl.dataset.who, person: true } : null, 'card'); return; }
    const go = e.target.closest('.wcLink[data-go]'); if (go) { fmStep(() => { fmShowTab(go.dataset.go); host.$('#formsPanel').scrollTop = 0; }); return; }
    const dg = e.target.closest('.wcDGo'); if (dg) { const q = dg.dataset.q||fmCur.lem[0], only = { id: dg.dataset.id, name: dg.dataset.name }; insWoerterbuch(q, only, fmCur.syriac ? fmCur.id : undefined); return; }
    const bar = e.target.closest('.wcBar[data-b]'); if (bar) { wcBookRefs(host.$('#wcBookRefs').dataset.b === bar.dataset.b ? null : bar.dataset.b); return; }
    const chip = e.target.closest('.wcForms .fmF'); if (chip) { wcFormRefs(chip.classList.contains('sel') ? null : chip); }
  });
  host.$('#wcBody').addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const tr = e.target.closest && e.target.closest('.wcTrR.can[data-g]'); if (!tr || e.target !== tr) return; e.preventDefault(); wcTrRefs(tr.dataset.g); });
  { // Chromium delivers trackpad pinch gestures as Ctrl+wheel.
    const zoomChart=(chart,value,clientX)=>{
      const viewport=chart.querySelector('.wcChartViewport'),plot=chart.querySelector('.wcPlot');
      const old=+(chart.dataset.zoom||1),zoom=Math.max(.5,Math.min(6,value));
      const x=Math.max(0,Math.min(viewport.clientWidth,clientX-viewport.getBoundingClientRect().left));
      const anchor=(viewport.scrollLeft+x)/old;
      chart.dataset.zoom=zoom;plot.style.width=(zoom*100)+'%';
      chart.querySelector('.wcChartPercent').textContent=Math.round(zoom*100)+'%';
      viewport.scrollLeft=anchor*zoom-x;
      chart.querySelector('.wcChartReset').hidden=zoom===1;
      chart.querySelector('.wcTip').hidden=true;
    };
    host.$('#formsPanel').addEventListener('wheel',e=>{
      const chart=e.target.closest('.wcChart');if(!chart||!(e.ctrlKey||e.metaKey)||!e.target.closest('.wcChartViewport'))return;
      e.preventDefault();e.stopPropagation();
      const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?chart.clientHeight:1);
      zoomChart(chart,+(chart.dataset.zoom||1)*(delta<0?1.15:1/1.15),e.clientX);
    },{passive:false});
    host.$('#formsPanel').addEventListener('click',e=>{
      const control=e.target.closest('[data-chart-zoom],.wcChartReset');if(!control)return;const chart=control.closest('.wcChart'),viewport=chart.querySelector('.wcChartViewport');
      zoomChart(chart,control.classList.contains('wcChartReset')?1:+(chart.dataset.zoom||1)*(control.dataset.chartZoom==='in'?1.4:1/1.4),viewport.getBoundingClientRect().left+viewport.clientWidth/2);
    });
  }
  {
    const show=e=>{const bar=e.target.closest('[data-chart-label]');if(!bar)return;const tip=bar.closest('.wcChart').querySelector('.wcTip');tip.textContent=bar.dataset.chartLabel;tip.hidden=false;const c=tip.parentElement.getBoundingClientRect(),r=bar.getBoundingClientRect();tip.style.left=Math.max(0,Math.min(c.width-tip.offsetWidth,r.left-c.left+r.width/2-tip.offsetWidth/2))+'px';};
    const hide=e=>{const bar=e.target.closest('[data-chart-label]');if(bar)bar.closest('.wcChart').querySelector('.wcTip').hidden=true;};
    host.$('#formsPanel').addEventListener('mouseover',show);host.$('#formsPanel').addEventListener('focusin',show);
    host.$('#formsPanel').addEventListener('mouseout',hide);host.$('#formsPanel').addEventListener('focusout',hide);
    host.$('#formsPanel').addEventListener('click',e=>{const bar=e.target.closest('#wcBody [data-dist]');if(!fmCur?.peshitta||!bar)return;const key=bar.classList.contains('sel')?null:bar.dataset.dist;host.$$('#wcBody [data-dist]').forEach(b=>b.classList.toggle('sel',b.dataset.dist===key));host.$$('#wcBody [data-pesh-book]').forEach(p=>p.hidden=key!==null&&p.dataset.peshBook!==key);});
  }
  // „Wie gezählt wird“: die Hinweise aller Abschnitte gesammelt am Ende der Karte (an Ort und Stelle sind sie ausgeblendet)
  host.$('#wcBody').addEventListener('toggle', e => { const d = e.target; if (!d.classList?.contains('wcZaehl') || !d.open) return;
    d.lastElementChild.innerHTML = [...host.$$('#wcBody .fmNote, #wcBody .wcLxN')].filter(p => p.textContent.trim() && !p.closest('[hidden]')).map(p => { const h = !p.classList.contains('fmNote') && p.closest('.wcSec')?.querySelector('h4')?.firstChild?.textContent.trim(); return `<p>${h ? `<b>${host.esc(h)}:</b> ` : ''}${p.innerHTML}</p>`; }).join(''); }, true);
  // Kapitel aufgeklappt: erst dann die Verse laden
  host.$('#wcBody').addEventListener('toggle', e => { const d = e.target; if (d.classList?.contains('wcKap') && d.open) wcStellenText(d, d.closest('#wcFormRefs')?._formen); }, true);
  { // Balken: Buch und Zahl sofort beim Überfahren (und bei Tastaturfokus)
    const tip = (b, on) => {
      const t = host.$('#wcBody .wcTip'); if (!t) return;
      if (!on || !fmCur) { t.hidden = true; return; }
      const x = wcDistNow().find(q => q.book === b.dataset.b); if (!x) return;
      const jeW = !fmCur.greek && !fmCur.targum, N = jeW ? fmCur.woerter?.(x.book) : 0, zahl = v => v.toLocaleString(I18N.loc, { maximumFractionDigits: 1 }); // dasselbe Maß wie der Umschalter „je 1000 Wörter“; Septuaginta und Targum haben nur Verse
      const mass = jeW ? N ? zahl(x.n / N * 1000) + ' ' + I18N.t('je 1000 Wörter') : '' : I18N.t('{} je 1000 Verse', zahl(x.verses / x.size * 1000));
      t.innerHTML = `<b>${host.esc(fmBook(x.book))}</b> ${x.n ? host.esc(I18N.t('{}× in {} Versen', wcNum(x.n), wcNum(x.verses))) + (mass ? ` <span class="muted">· ${host.esc(mass)}</span>` : '') : host.esc(I18N.t('kein Beleg'))}`;
      t.hidden = false;
      const c = t.parentElement.getBoundingClientRect(), r = b.getBoundingClientRect();
      t.style.left = Math.max(0, Math.min(c.width - t.offsetWidth, r.left - c.left + r.width / 2 - t.offsetWidth / 2)) + 'px';
    };
    host.$('#wcBody').addEventListener('mouseover', e => { const b = e.target.closest('.wcBar[data-b]'); if (b) tip(b, true); });
    host.$('#wcBody').addEventListener('mouseout', e => { const b = e.target.closest('.wcBar[data-b]'); if (b && !b.contains(e.relatedTarget)) tip(b, false); });
    host.$('#wcBody').addEventListener('focusin', e => { const b = e.target.closest('.wcBar[data-b]'); if (b) tip(b, true); });
    host.$('#wcBody').addEventListener('focusout', e => { const b = e.target.closest('.wcBar[data-b]'); if (b) tip(b, false); });
  }
  { const refOf = e => { const a = e.target.closest('.fmRL a[data-ref], .dbody .dsrc[data-sref]'); return a ? [a, (a.dataset.ref || a.dataset.sref).replace(/(\d[ab]?)-.*$/, '$1')] : [null, '']; };
    host.$('#formsPanel').addEventListener('mouseover', e => { const [a, ref] = refOf(e); if (!a || !host.hovApi || ref === host.hovApi.current()) return; host.hovApi.start(a, ref, true, false, wcHovPick(a)); });
    host.$('#formsPanel').addEventListener('mouseout', e => { const [a] = refOf(e); if (a && host.hovApi && !a.contains(e.relatedTarget)) host.hovApi.hide(); }); }
  { let z = 1; try { z = +localStorage.getItem('fmZoom') || 1; } catch { /* egal */ }
    const apz = () => {
      z = Math.max(0.7, Math.min(2, Math.round(z * 20) / 20));
      for (const selector of ['#fmHead', '#wcBody', '#fmBody', '#fmConcordanceBody', '#wcDict', '#wcHebrew']) {
        host.$(selector).style.zoom = z;
      }
      try { localStorage.setItem('fmZoom', String(z)); } catch { /* egal */ }
    };
    apz();
    host.$('#fmSm').onclick = () => { z -= 0.1; apz(); }; host.$('#fmBg').onclick = () => { z += 0.1; apz(); };
    host.$('#fmSm').ondblclick = host.$('#fmBg').ondblclick = () => { z = 1; apz(); }; }
  { let wide = false; try { wide = localStorage.getItem('fmWide') === '1'; } catch { /* egal */ }
    const ap = () => host.$('#formsPanel').classList.toggle('wide', wide); ap();
    host.$('#fmWide').onclick = () => { wide = !wide; const panel=host.$('#formsPanel');panel.classList.remove('panel-sized');ap();window.dispatchEvent(new CustomEvent('study-panel-width',{detail:wide?1040:560}));try { localStorage.removeItem('panelSize:formsPanel');localStorage.setItem('fmWide', wide ? '1' : '0'); } catch { /* egal */ } }; }
  host.$('#fmConcordanceBody').addEventListener('click', e => {
    if (e.target.closest('[data-cc-retry]')) { const mode = wcConcordance?.mode; wcConcordance = null; wcLoadConcordance(mode); return; }
    if (wcConcordance?.token !== wcToken) return;
    const mode = e.target.closest('[data-cc-mode]')?.dataset.ccMode;
    if (mode) { wcLoadConcordance(mode); return; }
    if (e.target.closest('[data-cc-search]')) { host.openConcordance(wcConcordance.query, wcConcordance.root, wcConcordance.exactLemma); return; }
    const button = e.target.closest('[data-cc-hit]');
    if (!button) return;
    const hit = wcConcordance.results[+button.dataset.ccHit];
    const target = button.dataset.ccPeer == null ? hit : hit?.parallels?.[+button.dataset.ccPeer];
    if (target) {host.hovApi?.hide();host.openConcordanceHit(target, host.BG(e));}
  });
  { // Aligned Greek/Syriac peers: full native verse, exact aligned positions.
    const box=host.$('#fmConcordanceBody');
    const start=e=>{
      const button=e.target.closest('[data-cc-hit]');
      if(!button||button.contains(e.relatedTarget)||wcConcordance?.token!==wcToken||!host.hovApi)return;
      const row=wcConcordance.results[+button.dataset.ccHit],hit=button.dataset.ccPeer==null?row:row?.parallels?.[+button.dataset.ccPeer];
      if(hit)host.hovApi.start(button,[hit.title,hit.where].join(' · '),true,false,{concordance:hit});
    };
    const stop=e=>{const b=e.target.closest('[data-cc-hit]');if(b&&!b.contains(e.relatedTarget))host.hovApi?.hide();};
    box.addEventListener('mouseover',start);box.addEventListener('focusin',start);
    box.addEventListener('mouseout',stop);box.addEventListener('focusout',stop);
  }
  host.$('#fmHead').addEventListener('click', e => { const scope=e.target.closest('[data-wc-scope]');if(scope){wcScope(scope.dataset.wcScope==='family');return;}const hom=e.target.closest('.wcTrHm[data-lem]');if(hom){wcTrLemma(hom.dataset.lem);return;}const b = e.target.closest('.wdict'); if (b) host.openDict(b.dataset.q,dictionaryScope()||null,b.dataset.sedraId); const sr = e.target.closest('.wsearch'); if (sr) host.searchTanakh?.(sr.dataset.q); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !host.$('#formsPanel').dataset.embedded && !host.$('#formsPanel').hidden && !host.$('#formsPanel').classList.contains('docked') && !document.querySelector('dialog[open]')) closeForms(); });
  // Belegstellen einer Form: nach Büchern geordnet, als Zeile unter der Tabellenzeile
  function fmBook(b) { // griechische Bücher in zwei Fassungen tragen ein Kennzeichen: „Judges (B)“, „Daniel (Theodotion)“
    const m = /^(.*?)( \((?:A|B|Theodotion|Sinaiticus|Onkelos|Neofiti 1|Pseudo-Jonathan|Targum Jonathan)\))?$/.exec(b), base = m[1];
    return ((I18N.lang === 'de' && host.deNames(base).split(' / ')[0]) || base) + (m[2] || '');
  }
  function fmRefs(chip, all) {
    const { D, mdl } = fmCur, rs = fmCur.F.refs(D, mdl, chip.dataset.i), CAP = 300;
    const shown = all ? rs : rs.slice(0, CAP), n = rs.reduce((s, r) => s + r.n, 0);
    const lines = []; let lb = null;
    for (const r of shown) {
      if (r.book !== lb) { lines.push(`<b>${host.esc(fmBook(r.book))}</b> `); lb = r.book; } else lines[lines.length - 1] += ' ';
      lines[lines.length - 1] += `<span class="fmR"><a data-ref="${host.esc((r.title || r.book) + ' ' + r.ch + ':' + r.v)}"${r.vt ? ` data-gvt="${host.esc(r.vt)}"` : ''}${r.lemmas ? wcRefLemmaAttrs(r) : ''}>${r.ch}${I18N.lang === 'de' ? ',' : ':'}${r.v}</a>${r.n > 1 ? `<small>×${r.n}</small>` : ''}${r.lemmas ? wcRefLemmas(r) : ''}</span>`;
    }
    const more = rs.length > shown.length ? `<div><button type="button" class="fmAll">${host.esc(I18N.t('alle {} Verse zeigen', rs.length.toLocaleString(I18N.loc)))}</button></div>` : '';
    const tr = document.createElement('tr'); tr.className = 'fmRefRow';
    tr.innerHTML = `<td colspan="99"><div class="fmRH"><span dir="${fmCur.greek ? 'ltr' : 'rtl'}" lang="${fmCur.targum ? 'arc' : fmCur.greek ? 'grc' : 'he'}">${host.esc(chip.querySelector('span').textContent)}</span><span class="muted">${host.esc(I18N.t('{}× in {} Versen', n.toLocaleString(I18N.loc), rs.length.toLocaleString(I18N.loc)))}</span><button type="button" class="fmRX" title="Schließen">✕</button></div><div class="fmRL">${lines.map(l => `<div>${l}</div>`).join('')}${more}</div></td>`;
    chip.closest('tr').after(tr);
  }
  host.$('#fmBody').addEventListener('click', e => {
    const closeRefs = () => { host.$$('#fmBody .fmRefRow').forEach(x => x.remove()); host.$$('#fmBody .fmF.sel').forEach(x => x.classList.remove('sel', 'trsel')); };
    const a = e.target.closest('.fmRL a[data-ref]');
    if (a) { e.preventDefault();host.hovApi && host.hovApi.hide(); host.jumpTo(a.dataset.ref, host.BG(e)); return; }
    if (e.target.closest('.fmRX')) { closeRefs(); return; }
    if (e.target.closest('.fmAll')) { const c = host.$('#fmBody .fmF.sel'); if (c && fmCur) { host.$$('#fmBody .fmRefRow').forEach(x => x.remove()); fmRefs(c, true); } return; }
    const mb = e.target.closest('.fmMoreB');
    if (mb) { const m = mb.previousElementSibling; m.hidden = !m.hidden; mb.textContent = m.hidden ? '+' + mb.dataset.n : '−'; return; }
    const nv = e.target.closest('.fmNav button');
    if (nv) { const s = host.$(`#fmBody .fmSec[data-sec="${nv.dataset.sec}"]`); if (s) { s.open = true; s.scrollIntoView({ block: 'start' }); } return; }
    const tm = e.target.closest('.fmTrMore[data-to]'); // Wiedergaben einer Form: weitere Stellen
    if (tm) { const c = host.$('#fmBody .fmF.trsel'); if (c && fmCur) { host.$$('#fmBody .fmRefRow').forEach(x => x.remove()); fmTrRefs(c, +tm.dataset.to); } return; }
    const chip = e.target.closest('.fmF');
    if (chip && fmCur && e.target.closest('.fmTrL.can')) { // Klick auf die Wiedergabe: alle Wiedergaben und Stellen dieser Form
      const was = chip.classList.contains('trsel'); closeRefs(); if (!was) { chip.classList.add('sel', 'trsel'); fmTrRefs(chip); } return;
    }
    if (chip && fmCur) { const was = chip.classList.contains('sel') && !chip.classList.contains('trsel'); closeRefs(); if (!was) { chip.classList.add('sel'); fmRefs(chip, false); } }
  });
  // Vorschau des Verses beim Überfahren einer Belegstelle (wie bei den Verknüpfungen)
  host.$('#fmBody').addEventListener('mouseover', e => { const a = e.target.closest('.fmRL a[data-ref]'); if (!a || !host.hovApi || a.dataset.ref === host.hovApi.current()) return; host.hovApi.start(a, a.dataset.ref, true, false, wcHovPick(a)); });
  host.$('#fmBody').addEventListener('mouseout', e => { const a = e.target.closest('.fmRL a[data-ref]'); if (a && host.hovApi && !a.contains(e.relatedTarget)) host.hovApi.hide(); });
  { // Corpus and Peshitta references use the same native-edition hover preview as other cards.
    const box=host.$('#formsPanel'),selector='a[data-pesh-ref],a[data-hover-ref]';
    const start=e=>{const a=e.target.closest(selector);if(!a||a.contains(e.relatedTarget)||!host.hovApi)return;
      const ref=a.dataset.peshRef||a.dataset.hoverRef,version=a.dataset.gvt||a.dataset.hoverVersion;
      const vt=version==='Westminster'?'^Westminster':'^'+version.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$';
      host.hovApi.start(a,ref,true,false,{vt,rtl:!!a.dataset.peshRef||!fmCur?.greek,label:version,source:a.dataset.previewSource?JSON.parse(a.dataset.previewSource):null,targetForms:a.dataset.targetForms?JSON.parse(a.dataset.targetForms):null});
    };
    const stop=e=>{const a=e.target.closest(selector);if(a&&!a.contains(e.relatedTarget))host.hovApi?.hide();};
    box.addEventListener('mouseover',start);box.addEventListener('focusin',start);box.addEventListener('mouseout',stop);box.addEventListener('focusout',stop);
  }
  host.$('#formsPanel').addEventListener('scroll', () => host.hovApi && host.hovApi.hide(), { passive: true });

    return {
      snapshot(){fmHistSave();return JSON.parse(JSON.stringify({history:fmHist,index:fmHi}));},
      restore(snapshot){
        ++wcToken;fmCur=null;fmHold=null;host.hovApi?.hide();
        fmHist=JSON.parse(JSON.stringify(snapshot?.history||[]));fmHi=snapshot?.index??-1;fmHistUI();
        host.$('#formsPanel').hidden=fmHi<0;
        if(fmHi>=0)fmHistGo(0);
      },
      // Jeder Lesetab hat seine eigene Wortkarte mit eigenem Verlauf: beim Wechsel tauschen. Ist das Fenster zu, lädt reopen() die Karte erst beim Öffnen
      swap(snapshot){
        fmHistSave();if(JSON.stringify({history:fmHist,index:fmHi})===JSON.stringify(snapshot))return;
        ++wcToken;wcFindClose();fmCur=null;fmTrData=null;fmHold=null;host.hovApi?.hide();
        fmHist=JSON.parse(JSON.stringify(snapshot.history));fmHi=snapshot.index;fmHistUI();
        if(fmHi<0)host.$('#formsPanel').hidden=true;else if(!host.$('#formsPanel').hidden)fmHistGo(0);
      },
      get title(){return fmCur?.lem?.[0]||'';},
      get canReopen(){return !!fmCur||fmHi>=0;},
      async openRoot(lemma) { fmHistSave(); const next={greek:false,lemma,family:true,info:null,tab:'card',scroll:0,tr:null}; fmHistPush(next); return openForms(lemma,null,'card',next); },
      reopen() { if(!fmCur&&fmHi<0)return false;host.$('#formsPanel').hidden=false;fmActive=true;if(!fmCur)fmHistGo(0);return true; },
      get gSearchAll() { return gSearchAll; },
      get ilRenP() { return ilRenP; }, set ilRenP(value) { ilRenP = value; },
      get lazyScript() { return lazyScript; },
      get loadForms() { return loadForms; },
      get loadTForms() { return loadTForms; },
      async matchSyriacAnalysis(query,part){if(!part)return null;try{return (await loadSyriacCards()).matchAnalysis(query,part);}catch{return null;}},
      get followText() { return followText; },
      get canOpenCard(){return canOpenCard;},
      get openTextCard(){return openTextCard;},
      get openShared(){return openShared;},
      get corpusModel(){return corpora.model;},
      get openCorpusForms(){return openCorpusForms;},
      get openAramaicRoot(){return openAramaicRoot;},
      get loadPeshittaCards(){return loadPeshittaCards;},
      get openPForms(){return openPForms;},
      get openSForms() { return openSForms; },
      get openForms() { return openForms; },
      get openGForms() { return openGForms; },
      get openTForms() { return openTForms; },
      get openSage() { return openSage; },
      get wcFindOpen() { return wcFindOpen; },
      get wcFindWanted() { return wcFindWanted; },
      get wcTrCtxLoad() { return wcTrCtxLoad; },
      get wcTrState() { return wcTrState; }, set wcTrState(value) { wcTrState = value; },
      get wcVerseWords() { return wcVerseWords; },
    };
  }
  return { create };
})();
