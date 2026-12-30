(function(global){
'use strict';
const fold=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ς/g,'σ').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);
function create(D,{GM,Forms,Morph}){
 function features(key,greek){
  if(key&&typeof key==='object')return key;
  if(greek){const f=GM.feat(key);return Object.fromEntries(Object.entries(f).filter(([,v])=>Array.isArray(v)?v.length:v).map(([k,v])=>[k,Array.isArray(v)?v:[String(v)]]));}
  const clean=key.split('/')[0].replace('*',''),d=Morph.decode(clean,'1'),s=d.segs[d.main]||{};
  const f={pos:[s.pos||''],stem:s.stem?[s.stem]:[],tense:s.tense?[s.tense]:[]};
  const info=s.info||'';for(const [k,re]of [['person',/[123]\. Pers\./],['gender',/m\.|f\.|gemeinsam/],['number',/Sg\.|Pl\.|Du\./],['state',/absolut|constructus|determiniert/]]){const m=info.match(re);if(m)f[k]=[m[0]];}
  return f;
 }
 function extra(lemma,greek){
  const source=greek?D.greek:D.hebrew,key=fold(lemma),out=[];
  for(const [head,rows] of Object.entries(source)){
   const match=greek?head.normalize('NFC')===String(lemma).normalize('NFC'):fold(head)===key;
   if(!match)continue;
   for(const [form,morph,packed,status,root] of rows){
    const byCorpus=new Map();
    for(let i=0;i<packed.length;i+=2){
     const loc=packed[i],token=packed[i+1],[work,path,label]=D.places[loc];
     const [title,version,rel,corpus]=D.works[work];
     const hit={id:'x'+loc+':'+token,loc,title,version,rel,corpus,path,label,n:1,targetForms:[form],field:D.field?.[loc]};
     if(corpus==='Tosefta')hit.token=token;
     if(corpus==='Mishnah'){
      const translations=D.mishnah?.translations[loc];
      hit.token=token;
      hit.renderings=translations?[translations[token*2],translations[token*2+1]]:[];
     }
     if(!byCorpus.has(corpus))byCorpus.set(corpus,[]);
     byCorpus.get(corpus).push(hit);
    }
    for(const [corpus,hits] of byCorpus){
     const grammar=features(morph,greek);
     out.push({form,root,features:corpus==='Mishnah'?{...grammar,lemma:[fold(head)+'|'+wordClass(morph)]}:grammar,hits,status,corpus,head,morph:typeof morph==='string'?morph:''});
    }
   }
  }
  return out;
 }
 // Word class of the head word in a Mishnah analysis (HC/Vqp3ms → V): homographs such as שמע "Shema" (N) and שמע "hear" (V) stay apart.
 function wordClass(morph){if(typeof morph!=='string')return '';const segs=morph.replace(/^H/,'').split('/');const seg=segs.find(p=>/^[NVA]/.test(p))||segs.find(p=>!/^[RCTDS]/.test(p))||segs[0]||'';return seg[0]||'';}
 function mishnahRootRows(root){
  const heads=new Set((D.mishnah?.roots[root]||[]).map(fold));
  return [...heads].flatMap(head=>extra(head,false).filter(r=>r.corpus==='Mishnah'&&r.root===root));
 }
 // Renderings are grouped by their core words: case, punctuation, and articles or small function words at the edges that only reflect the
 // German sentence ("die/der Chaliza", "und Chaliza", "durch Chaliza") do not make a different rendering. The exact wordings
 // stay with the group as variants. Goldschmidt's capitals are shown in normal case as in the interlinear line.
 const EDGE=/^[\s.,;:!?·"“”„‚‘’«»()\[\]]+|[\s.,;:!?·"“”„‚‘’«»()\[\]]+$/g;
 const FUNCTION_WORDS=new Set('der die das den dem des dieser diese dieses diesem diesen ein eine einen einem einer eines und oder durch mit zu zum zur im in ins am an auf von vom bei beim für aus nach über unter vor als wie so auch'.split(' '));
 let nounSource,nouns=new Set();
 function recase(text){
  const letters=text.match(/\p{L}/gu)||[];
  if(!letters.length||letters.filter(c=>c===c.toUpperCase()).length<letters.length*.8)return text;
  if(nounSource!==global.MISHNAH_GERMAN_CAPITALISED){nounSource=global.MISHNAH_GERMAN_CAPITALISED;nouns=new Set(nounSource);}
  return text.replace(/[\p{L}\p{M}]+/gu,w=>{if(w!==w.toUpperCase()||w.length<2)return w;const l=w.toLowerCase(),bare=l.normalize('NFC').replace(/\p{M}/gu,'');return nouns.has(bare)||/[^a-zäöüß]/.test(bare)?l[0].toUpperCase()+l.slice(1):l;});
 }
 const renderingLabel=(text,edition)=>{const t=String(text).replace(EDGE,'').replace(/\s+/g,' ');return edition===1?recase(t):t;};
 function core(label){
  const words=label.replace(/[.,;:!?·"“”„‚‘’«»()\[\]]/g,' ').split(/\s+/).filter(Boolean);
  // only at the edges: "Erteilung der Chaliza" keeps its inner article
  const fn=w=>w==='…'||FUNCTION_WORDS.has(w.toLowerCase());let a=0,b=words.length;
  while(a<b&&fn(words[a]))a++;while(b>a&&fn(words[b-1]))b--;
  return a<b?words.slice(a,b).join(' '):words.join(' ');
 }
 // Bündeln nach deutschem Grundwort: Hilfs- und Modalverben, Pronomen und Partikeln fallen weg, vom Rest zählt das
 // letzte Inhaltswort; Verbformen werden auf einen Stamm gebracht (heiratet, geheiratet, heirate, heiraten → heirat-).
 // Substantive (großgeschrieben) bleiben, wie sie sind. Angezeigt wird die häufigste belegte Form des Bündels,
 // bevorzugt der Infinitiv, wenn er vorkommt; die einzelnen Wortlaute stehen unter „Genauer Wortlaut“.
 const BUNDLE_SKIP=new Set(('ist sind war waren bin bist sei seien wäre wären werde werdest worden geworden gewesen ward hat habe haben hast hatte hatten hätte hätten habt wird werden wurde wurden würde würden wirst '+
  'darf dürfen darfst durfte durften dürfe dürfte dürften muss müssen musst musste mussten müsse kann können kannst konnte konnten könne könnte soll sollen sollst sollte sollten will wollen willst wollte wollten mag mögen möchte '+
  'er sie es ihn ihm ihr ihnen sich man jemand niemand ich du wir mich dich uns euch mir dir sein seine seinen seinem seiner ihre ihren ihrem ihrer '+
  'nicht kein keine keinen keinem keiner nur noch schon wieder dann da auch so ja nein nun aber doch denn wenn ob dass daß als wie was wer wen wem welche welcher welches '+
  'der die das den dem des ein eine einen einem einer eines und oder zu zum zur im in an auf von vom bei mit für aus nach über unter vor durch …').split(' '));
 const verbStem=w=>{let x=w.toLowerCase().replace(/ß/g,'ss');if(x.length>5&&/^ge/.test(x)&&/(t|en)$/.test(x))x=x.slice(2);let y=x.replace(/(eten|etest|etet|ete|est|et|en|st|e|t)$/,'')||x;if(y.length>=4)y=y.replace(/t$/,'');return y.replace(/ss$/,'s');};  // heiratet, heirate, geheiratet, heiraten → heira; sagten, gesagt → sag
 const germanKey=core=>{const ws=core.replace(/[.,;:!?·"“”„‚‘’«»()\[\]]/g,' ').split(/\s+/).filter(Boolean),content=ws.filter(w=>!BUNDLE_SKIP.has(w.toLowerCase()));
  if(!content.length)return core.toLowerCase();const last=content[content.length-1];
  if(/^[A-ZÄÖÜ]/.test(last)&&content.length===1)return 'N:'+last+'\u0001V:'+verbStem(last);   // groß: Substantiv oder Satzanfang
  return 'V:'+verbStem(last);};
 const germanLabel=(variants)=>{const words=new Map();for(const[v,c]of variants){const ws=v.split(/\s+/).filter(w=>w&&!BUNDLE_SKIP.has(w.toLowerCase())&&w!=='…');const w=ws[ws.length-1];if(w)words.set(w,(words.get(w)||0)+c);}
  const all=[...words].sort((a,b)=>b[1]-a[1]||a[0].length-b[0].length);if(!all.length)return '';const inf=all.find(([w])=>/en$/.test(w)&&!/^ge/.test(w.toLowerCase())&&w===w.toLowerCase());
  return (inf&&inf[1]*2>=all[0][1]?inf:all[0])[0];};  // Infinitiv, wenn er mindestens halb so oft vorkommt wie die häufigste Form
 // text: Wortlaut eines Belegs in einer Ausgabe (Talmud: hit.tr); english: Guggenheimers Englisch hat eigene Nebenwörter und Endungen
 const EN_SKIP=new Set('the a an and or of to in on at by for from with as is are was were be been being am has have had having do does did will would shall should may might must can could not no he she it they we you i him her them us me his its their our your my this that these those who whom which what if when then than so but there one also about into upon up out off away forth down back'.split(' '));
 const enKey=c=>{const ws=c.toLowerCase().replace(/[.,;:!?·"“”„‚‘’'«»()\[\]–—-]/g,' ').split(/\s+/).filter(Boolean),w=ws.filter(x=>x!=='…'&&!EN_SKIP.has(x)).pop();
  if(!w)return c.toLowerCase();return 'E:'+(w.length>4?w.replace(/(ies|ied)$/,'y').replace(/(ings?|ed|es|s)$/,'').replace(/e$/,''):w.replace(/s$/,''));};
 const enLabel=vs=>{const m=new Map();for(const[v,c]of vs){const w=v.replace(/[.,;:!?"“”()\[\]]/g,' ').split(/\s+/).filter(x=>x&&x!=='…'&&!EN_SKIP.has(x.toLowerCase())).pop();if(w)m.set(w,(m.get(w)||0)+c);}return [...m].sort((a,b)=>b[1]-a[1]||a[0].length-b[0].length)[0]?.[0]||'';};
 // Trennbare Verben zusammenfügen („brachen sie auf“ → „aufbrachen“), damit sie bei „aufbrechen“ stehen und nicht als „brachen“
 const PARTICLES=new Set('ab an auf aus ein vor nach mit um weiter weg fort los nieder hin her zurück heraus herab herauf herein herunter hervor hinab hinauf hinaus hinein vorbei vorüber zusammen'.split(' '));
 const joinVerb=l=>{const ws=l.replace(/[.,;:!?·"“”„‚‘’«»()\[\]–—]/g,' ').split(/\s+/).filter(Boolean),p=ws.at(-1);if(ws.length<2||!PARTICLES.has(p))return l;
  for(let i=ws.length-2;i>=0;i--)if(ws[i]!=='…'&&!BUNDLE_SKIP.has(ws[i].toLowerCase()))return ws[i]===ws[i].toLowerCase()?[...ws.slice(0,i),...ws.slice(i+1,-1),p+ws[i]].join(' '):l;return l;};
 function mishnahRenderings(hits,edition,bundle=false,{text:textOf=(hit,i)=>D.mishnah.text[hit.renderings?.[i]],english=false,join=false}={}){
  const coreOf=l=>core(join&&!english?joinVerb(l):l);
  const bundleKey=english?enKey:germanKey,bundleLabel=english?enLabel:germanLabel;
  const groups=new Map();
  // Großgeschriebenes Wort am Satzanfang („Sagt“) zum Verb stellen, wenn dieselbe Form klein als Verb vorkommt
  // Genitiv eines Namens („Josephs“, „Josef’s“) zur Grundform stellen, wenn diese belegt ist
  // (auch in Wortgruppen wie „Vater Abrahams“ und bei Goldschmidts Großschrift, die klein gezählt wird)
  const verbs=new Set(),keys=[];if(bundle)for(const hit of hits)for(const i of edition==='pair'?[0,1]:[edition]){const part=textOf(hit,i);if(part){const k=bundleKey(coreOf(renderingLabel(part,i)));keys.push(k);if(k.startsWith('V:'))verbs.add(k);}}
  const plain=k=>{const[n,v]=k.split('\u0001');return v&&verbs.has(v)?v:n;},seen=new Map(keys.map(k=>[plain(k).slice(2).toLowerCase(),plain(k)]));
  const resolveKey=k=>{const r=plain(k),m=/^[NV]:(.+?)(?:['’]s|s|['’])$/i.exec(r),base=m&&m[1].toLowerCase();return base&&base.length>2&&seen.has(base)?seen.get(base):r;};
  for(const hit of hits){
   const eds=edition==='pair'?[0,1]:[edition],parts=eds.map(i=>textOf(hit,i));
   if(parts.some(part=>!part))continue;
   const labels=parts.map((part,j)=>renderingLabel(part,eds[j])),cores=labels.map(coreOf);
   const text=cores.join(' ⇄ '),key=bundle?cores.map(c=>resolveKey(bundleKey(c))).join(' ⇄ '):text.toLowerCase(),exact=labels.join(' ⇄ ');
   if(!groups.has(key))groups.set(key,{hits:[],labels:new Map(),variants:new Map()});
   const g=groups.get(key);g.hits.push(hit);g.labels.set(text,(g.labels.get(text)||0)+1);g.variants.set(exact,(g.variants.get(exact)||0)+1);
  }
  const top=m=>[...m].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?1:-1));
  const label=g=>{if(!bundle)return top(g.labels)[0][0];const sides=[...g.labels.keys()][0].split(' ⇄ ').length;
   const raw=top(g.labels)[0][0].split(' ⇄ ');
   const side=j=>{const m=new Map();for(const[k,c]of g.labels){const x=k.split(' ⇄ ')[j];m.set(x,(m.get(x)||0)+c);}return bundleLabel(top(m))||raw[j];};
   return Array.from({length:sides},(_,j)=>side(j)).join(' ⇄ ');};
  return [...groups.values()].map(g=>[label(g),g.hits,top(g.variants)]).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0],'de'));
 }
 const mishnahWording=(hit,edition)=>D.mishnah.text[hit.renderings?.[edition]]||'';
 // Kontext eines Mischna-Belegs: die Handschriftformen ±W Wörter um das Wort und die Wiedergaben dieser Wörter
 // (in der Reihenfolge des hebräischen Satzes, gleiche Wiedergaben hintereinander nur einmal). Der Index Ort → Formen
 // wird beim ersten Aufruf einmal aus dem Lemma-Verzeichnis aufgebaut.
 let mishnahForms=null;const CONTEXT=new Set(['Mishnah','Tosefta']);
 function mishnahContext(hit,edition,W=4){
  if(hit?.loc==null||hit.token==null)return null;
  if(!mishnahForms){mishnahForms=new Map();
   for(const rows of Object.values(D.hebrew))for(const [form,,packed] of rows)for(let i=0;i<packed.length;i+=2){const loc=packed[i];if(!CONTEXT.has(D.works[D.places[loc][0]][3]))continue;
    let a=mishnahForms.get(loc);if(!a)mishnahForms.set(loc,a=[]);a[packed[i+1]]=form;}
   for(const [loc,gaps] of Object.entries(D.gaps||{})){let a=mishnahForms.get(+loc);if(!a)mishnahForms.set(+loc,a=[]);for(let i=0;i<gaps.length;i+=2)if(!a[gaps[i]])a[gaps[i]]=gaps[i+1];}}
  const forms=mishnahForms.get(hit.loc)||[],tr=D.mishnah?.translations[hit.loc]||[],n=Math.max(forms.length,tr.length/2),a=Math.max(0,hit.token-W),b=Math.min(n,hit.token+W+1);
  const he=[];for(let t=a;t<b;t++)if(forms[t])he.push({t:forms[t],on:t===hit.token});
  const de=[];let last=-1;for(let t=a;t<b;t++){const k=tr[t*2+edition];if(!k||k===last)continue;const x=D.mishnah.text[k];last=k;if(x)de.push({t:edition===1?recase(x):x,on:t===hit.token});}
  return {he,de,before:a>0,after:b<n};
 }
 // Resolve the clicked German rendering across the selected edition. Only the reviewed
 // single-token projection is indexed. Alternative analyses can share a manuscript token.
 const reverseKeys=[[],[]];
 let lastReverse;
 function mishnahReverse(edition,label){
  const key=label.toLowerCase();
  if(lastReverse?.edition===edition&&lastReverse.key===key)return lastReverse;
  const keys=reverseKeys[edition],groups=new Map(),positions=new Set();
  for(const [head,rows] of Object.entries(D.hebrew)){
   for(const [,morph,packed] of rows){
    let group;
    for(let i=0;i<packed.length;i+=2){
     const loc=packed[i],token=packed[i+1],id=D.mishnah.translations[loc]?.[token*2+edition];
     if(!id)continue;
     const rendering=keys[id]??(keys[id]=core(renderingLabel(D.mishnah.text[id],edition)).toLowerCase());
     if(rendering!==key)continue;
     if(!group){
      const lemma=fold(head)+'|'+wordClass(morph);
      group=groups.get(lemma);
      if(!group){group={lemma,head,morph,positions:new Set()};groups.set(lemma,group);}
     }
     const position='x'+loc+':'+token;
     group.positions.add(position);positions.add(position);
    }
   }
  }
  lastReverse={edition,key,total:positions.size,groups:[...groups.values()].sort((a,b)=>b.positions.size-a.positions.size||a.lemma.localeCompare(b.lemma,'he'))};
  return lastReverse;
 }
 function base(ctx){
  if(!ctx.mdl)return [];
  return ctx.mdl.forms.map((f,i)=>({form:f.f,features:features(f.key,ctx.greek),corpus:ctx.greek?'LXX':'Tanach',status:'indexed',hits:ctx.F.refs(ctx.D,ctx.mdl,String(i)).map((r,j)=>({id:'b'+i+':'+j,title:r.title||r.book,version:r.vt||'Westminster',path:[r.ch-1],label:String(r.v),n:r.n,targetForms:[f.f],corpus:ctx.greek?'LXX':'Tanach'}))}));
 }
 function unique(rows){const hits=new Map();for(const row of rows)for(const h of row.hits)if(!hits.has(h.id))hits.set(h.id,h);return [...hits.values()];}
 const count=rows=>unique(rows).reduce((n,h)=>n+h.n,0);
 function filter(rows,scope,filters,except){return rows.filter(r=>(scope==='all'||r.corpus===scope||scope==='MT'&&(r.corpus==='Mishnah'||r.corpus==='Tosefta'))&&Object.entries(filters).every(([k,v])=>k===except||r.features[k]?.includes(v)));}
 function facets(rows,scope,filters){const keys=[...new Set(rows.flatMap(r=>Object.keys(r.features)))],out={};for(const k of keys){const pool=filter(rows,scope,filters,k),values=[...new Set(pool.flatMap(r=>r.features[k]||[]))].filter(Boolean);if(values.length)out[k]=values.map(v=>[v,count(pool.filter(r=>r.features[k]?.includes(v)))]);}return out;}
 function greekModel(rows,head,t){
  const grouped=new Map();
  for(const row of rows){
   let alternatives=[{...GM.feat(''),case:row.features.case||[],gender:row.features.gender||[]}];
   for(const key of ['pos','tense','mood','voice','person','number','degree']){
    const values=row.features[key]?.length?row.features[key]:[''];
    alternatives=alternatives.flatMap(ft=>values.map(v=>({...ft,[key]:v})));
   }
   for(const ft of alternatives){const key=JSON.stringify([row.form,ft]);const entry=grouped.get(key)||{f:row.form,key,ft,hits:[]};entry.hits.push(...row.hits);grouped.set(key,entry);}
  }
  const forms=[...grouped.values()].map(f=>({...f,n:count([f])}));
  return GM.modelFromForms(head,forms,t,items=>count(items));
 }
 function suggest(q,greek,live){const key=fold(q);if(!key)return [];const heads=Object.keys(greek?D.greek:D.hebrew).filter(s=>live?fold(s).startsWith(key):fold(s)===key);const seen=new Set();return heads.filter(s=>{const k=greek?s:fold(s);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,60).map(label=>({key:'corpus:'+label,id:label,label,kind:'corpus',greek,count:count(extra(label,greek)),language:greek?'Griechisch':'Hebräisch',source:[...new Set(extra(label,greek).map(r=>r.corpus==='Samaritan'?'Samaritanus':r.corpus==='Mishnah'?'Mischna':r.corpus))].join(' / ')}));}
 return {features,extra,base,unique,count,filter,facets,greekModel,suggest,coverage:D.coverage,mishnahBooks:D.mishnah?.books,toseftaBooks:D.tosefta?.books,mishnahRootRows,mishnahRenderings,renderingLabel,mishnahWording,mishnahContext,mishnahReverse,wordClass};
}
const api={create,fold};if(typeof module==='object'&&module.exports)module.exports=api;else global.WordCardCorpora=api;
})(typeof window==='object'?window:globalThis);
