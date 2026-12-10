'use strict';
// Ma'agarim (Historical Dictionary Project, Academy of the Hebrew Language) word analyses for the Kaufmann
// Mishnah, as looked up by the reviewer for all six orders (maagarim-<seder>-evidence.json, built by maagarim-evidence.py from the reviewer's result sheets). Ma'agarim gives the lemma at the passage and, for
// verbs, stem and tense; person, gender, number, state and prefixes are read here from the word form.
// Safran's own candidates that agree with the lemma (and stem/tense) are kept; disagreeing ones give way
// to forms built from the Ma'agarim lemma. No Accordance data is read.
const fs=require('fs'),path=require('path');
const RULE='maagarim';
const RULE_INFO={label:'Ma’agarim-Beleg an der Stelle (Grundform; bei Verben Stamm und Zeitform)',refs:['Ma’agarim – Historisches Wörterbuch der hebräischen Sprache, Akademie für die hebräische Sprache: Mischna nach Hs. Kaufmann, Wortanalyse an der Stelle (vom Nutzer abgefragt)','Person, Genus, Numerus, Status und Vorsilben aus der Wortform: Segal §§ 67–78, 281, 375–381; Pérez Fernández, Unit 3, 8, 10–13']};
const cons=s=>String(s||'').normalize('NFD').replace(/[^א-ת]/g,'');
const fin=s=>s.replace(/ך/g,'כ').replace(/ם/g,'מ').replace(/ן/g,'נ').replace(/ף/g,'פ').replace(/ץ/g,'צ');
const strip=s=>fin(cons(s)).replace(/[וי]/g,'');
const uniq=a=>[...new Map(a.map(x=>[JSON.stringify([x.lemma,x.morph]),x])).values()];

function loadEvidence(files=['moed','zeraim','nashim','nezikin','kodashim','toharot','nachfrage','audit'].map(x=>'maagarim-'+x+'-evidence.json').map(f=>path.join(__dirname,f))){
 const docs=(Array.isArray(files)?files:[files]).filter(f=>fs.existsSync(f)).map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
 // One word position may appear in both sheets; the first file's entry counts.
 const seenIds=new Set(),doc={...docs[0],entries:docs.flatMap(d=>d.entries).filter(e=>{const k=e.wordId+'|'+e.word;if(seenIds.has(k))return false;seenIds.add(k);return true;})},by=new Map();
 for(const e of doc.entries){const k=e.title+'|'+e.ref+'|'+fin(cons(e.word));if(!by.has(k))by.set(k,{analyses:e.analyses,links:[]});by.get(k).links.push({wordId:e.wordId,url:e.url});}
 // Beyond the passage: the same written form at other passages, only where at least two looked-up
 // passages of that form give the same analysis and none differs. Other spellings are not pooled:
 // ו/י often mark a different form (פוטר/פטור, הקרובים/הקרבים).
 const sig=aa=>JSON.stringify(aa.filter(m=>m.lemmaConsonants).map(m=>[m.lemmaConsonants,m.homonym||0,m.stem||'',m.tense||'']).sort());
 const pool=(keyOf)=>{const g=new Map();for(const e of doc.entries){const k=keyOf(e.word);if(!g.has(k))g.set(k,{sigs:new Set(),analyses:e.analyses,links:[],words:new Set()});const x=g.get(k);x.sigs.add(sig(e.analyses));x.n=(x.n||0)+1;x.words.add(fin(cons(e.word)));if(x.links.length<3)x.links.push({wordId:e.wordId,url:e.url,title:e.title,ref:e.ref});}
  for(const[k,x]of g)if(x.sigs.size!==1||sig(x.analyses)==='[]'||x.n<2)g.delete(k);return g;};
 const form=pool(w=>fin(cons(w)));
 const get=(title,ref,word)=>{const w=fin(cons(word)),e=by.get(title+'|'+ref+'|'+w);if(e)return {...e,scope:'passage'};
  const f=form.get(w);if(f)return {analyses:f.analyses,links:f.links,scope:'form'};
  return null;};
 return {doc,by,get};
}

// Part of speech and gender of a lemma as Safran's Mishnah lexica already record it (main segment only).
function corpusLexicon(root){
 const lex=new Map();
 for(const f of ['mishnah-morph-data.js','mishnah-zeraim-data.js','mishnah-moed-data.js']){let D;try{D=require(path.join(root,f));}catch{continue;}
  for(const form of D.forms||[])for(const a of form.analyses||[]){const h=head(a);if(!h.code)continue;const k=fin(cons(h.lemma));if(!k)continue;const m=lex.get(k)||new Map(),sig=h.code[0]==='N'||h.code[0]==='A'?h.code.slice(0,3):h.code[0]==='V'?'V':h.code;m.set(sig,(m.get(sig)||0)+1);lex.set(k,m);}
 }
 return lex;
}
function head(a){const ms=String(a.morph||'').slice(1).split('/'),ls=String(a.lemma||'').split('/');let i=ms.findIndex(p=>/^[NVA]/.test(p));if(i<0)i=ms.findIndex(p=>/^[PDRCT]/.test(p));if(i<0)i=0;const li=ms.slice(0,i).filter(p=>!/^S/.test(p)).length;return {lemma:ls[li]||ls.at(-1)||'',code:ms[i]||'',index:i};}

function sameLemma(ours,m){const L=strip(ours);if(!L)return false;for(const x of [m.lemmaConsonants,...(m.variants||[])]){const M=strip(x);if(!M)continue;if(L===M)return true;if(m.stem&&L.replace(/ה$/,'')===M.replace(/[הי]$/,''))return true;if(m.stem&&strip(L.replace(/ה$/,'י'))===M)return true;}
 // Expressions Ma'agarim files under a noun (e.g. בשביל under שביל) that Safran treats as one word.
 return [...String(m.gloss||'').matchAll(/"([^"]+)"/g)].some(q=>strip(q[1])===L);}
function agrees(a,m){const h=head(a);if(!sameLemma(h.lemma,m))return false;if(m.stem){const tense=/[PH]/.test(m.stem)&&m.tense==='r'?'s':m.tense;if(!/^V/.test(h.code)||h.code[1]!==m.stem||(h.code[2]!==tense&&h.code[2]!==m.tense))return false;}else if(/^V/.test(h.code)&&!/^[NA]/.test(h.code))return false;return true;}

// Bound prefixes in Mishnaic order: ו + ש + (ה | ב/כ/ל | מ [ה]).
const PREFIXES=(()=>{const out=[];for(const c of ['','ו'])for(const s of ['','ש'])for(const p of ['','ה','ב','כ','ל','מ','מה']){const letters=c+s+p,codes=[],lemmas=[];if(c){codes.push('C');lemmas.push('ו');}if(s){codes.push('Tr');lemmas.push('ש');}if(p==='ה'){codes.push('Td');lemmas.push('ה');}else if('בכל'.includes(p)&&p){codes.push('R');lemmas.push(p);}else if(p==='מ'){codes.push('R');lemmas.push('מן');}else if(p==='מה'){codes.push('R','Td');lemmas.push('מן','ה');}out.push({letters,codes,lemmas});}for(const c of ['','ו'])for(const p of ['כ','מ','ל']){out.push({letters:c+p+'ש',codes:[...(c?['C']:[]),'R','Tr'],lemmas:[...(c?['ו']:[]),p==='מ'?'מן':p,'ש']});}return out.sort((a,b)=>a.letters.length-b.letters.length);})();

const SG_SUFFIX=[['ו','3ms'],['ה','3fs'],['ך','2ms'],['נו','1cp'],['כם','2mp'],['כן','2fp'],['ם','3mp'],['ן','3fp'],['הם','3mp'],['הן','3fp'],['י','1cs']];
const PL_SUFFIX=[['יו','3ms'],['יה','3fs'],['יך','2ms'],['ינו','1cp'],['יכם','2mp'],['יהם','3mp'],['יהן','3fp'],['י','1cs']];
function nominalForms(lemma){
 // Stem (spelling may differ in ו/י) + literal ending; returns [{stem, ending, gender?, number, state, suffix?}]
 const L=cons(lemma),out=[],fem=/ה$/.test(L),st=L.replace(/ה$/,''),sgBase=fem?st+'ת':L;
 const o=(stem,ending,x)=>out.push({stem,ending,...x});
 o(L,'',{number:'s',state:'a'});
 if(fem)o(st,'ת',{number:'s',state:'c',gender:'f'});
 for(const[e,p]of SG_SUFFIX)o(fem?st:L,(fem?'ת':'')+e,{number:'s',state:'c',suffix:p});
 if(/(ים|ין)$/.test(L)&&L.length>3){const b=L.slice(0,-2);o(b,'ים',{number:'p',state:'a'});o(b,'ין',{number:'p',state:'a'});o(b,'י',{number:'p',state:'c'});for(const[e,p]of PL_SUFFIX)o(b,e,{number:'p',state:'c',suffix:p});return out;}
 if(/ות$/.test(L)&&L.length>3){const b=L.slice(0,-2);o(b,'ות',{number:'p',state:'a'});o(b,'ות',{number:'p',state:'c'});for(const[e,p]of PL_SUFFIX)o(b,'ות'+e,{number:'p',state:'c',suffix:p});return out;}
 o(st,'יים',{number:'d',state:'a'});o(st,'ים',{number:'p',state:'a',gender:'m'});o(st,'ין',{number:'p',state:'a',gender:'m'});o(st,'י',{number:'p',state:'c',gender:'m'});
 for(const[e,p]of PL_SUFFIX)o(st,e,{number:'p',state:'c',gender:'m',suffix:p});
 o(st,'ות',{number:'p',state:'a',gender:'f'});o(st,'ות',{number:'p',state:'c',gender:'f'});
 for(const[e,p]of PL_SUFFIX)o(st,'ות'+e,{number:'p',state:'c',gender:'f',suffix:p});
 return out;
}
const stemRe=stem=>{const ls=[...fin(cons(stem))];return ls.map((c,i)=>i>0&&i<ls.length-1&&/[וי]/.test(c)?'[וי]*':c+'[וי]*').join('').replace(/(\[וי\]\*)+/g,'[וי]*');};
// Verb forms: affixes per stem and tense; root letters may carry ו/י between them (plene spelling, weak roots).
function rootRegex(root,{dropFirstNun=false}={}){
 let r=fin(cons(root));if(r.length===3&&r.endsWith('י'))r=r.slice(0,2)+'ה';
 const letters=[...r],lastH=letters.at(-1)==='ה'&&letters.length===3,first=letters[0];
 let core=letters.slice(0,lastH?-1:undefined).map((c,i,a)=>(/[וי]/.test(c)&&i>0&&i<a.length-(lastH?0:1)?'':c)).filter(Boolean);
 const parts=core.map((c,i)=>i===0&&/[וי]/.test(c)?'[וי]?':c==='נ'&&i===0&&dropFirstNun?'נ?':c);
 if(!lastH&&letters.length===3&&letters[1]===letters[2])parts[parts.length-1]=parts.at(-1)+'?';
 return {re:parts.join('[וי]*'),lastH};
}
const PERSON_PREFIX={י:['3ms','3mp'],ת:['2ms','3fs','2mp'],א:['1cs'],נ:['1cp']};
function verbPatterns(stem,tense){
 // [prefix regex, suffix regex (for lastH roots the suffix replaces final ה), code tail]
 const P=[];const add=(pre,post,tail,postH)=>P.push({pre,post,postH:postH??post,tail});
 if(stem==='tm')stem='tm';
 const perf={tm:['ה[וי]?','נ[וי]?'],q:[''],N:['נ'],p:[''],P:[''],h:['ה'],H:['ה'],t:['ה[וי]?ת','נ[וי]?ת'],o:['']}[stem]||[''];
 const ptc={tm:['מ[וי]?'],q:[''],N:['נ'],p:['מ'],P:['מ'],h:['מ'],H:['מ'],t:['מ[וי]?ת'],o:['מ']}[stem]||[''];
 const impf={tm:'',q:'',N:'',p:'',P:'',h:'',H:'',t:'ת',o:''}[stem]??'';
 if(tense==='p'){for(const pre of perf){add(pre,'','3ms','ה');add(pre,'(ה|תה)','3fs','תה|ת');add(pre,'ו','3cp','ו');add(pre,'ת','2ms','ית');add(pre,'תה','2ms','יתה');add(pre,'ת','2fs','ית');add(pre,'תי','1cs','יתי');add(pre,'נו','1cp','ינו');add(pre,'תם','2mp','יתם');add(pre,'תן','2fp','יתן');}}
 if(tense==='r'||tense==='s'){for(const pre of ptc){add(pre,'','ms','ה');add(pre,'(ת|ה)','fs','ה|ית');add(pre,'י[םן]','mp','י[םן]');add(pre,'ות','fp','ות');}}
 if(tense==='i'){for(const[px,ps]of Object.entries(PERSON_PREFIX))for(const p of ps){const pl=/p$/.test(p)&&p!=='1cp';add(px+'[וי]?'+impf,pl?'ו':'',p,pl?'ו':'ה');}add('ת[וי]?'+impf,'י','2fs','י');}
 if(tense==='c'){const pre={q:[''],N:['ה','י',''],p:[''],P:[''],h:['ה',''],H:['ה'],t:['ה[וי]?ת','[וי]?ת'],o:['']}[stem]||[''];for(const p of pre)add('[וי]?'+p,'','','ות');}
 if(tense==='v'){const pre={q:[''],N:['ה'],p:[''],h:['ה'],t:['הת'],o:['']}[stem]||[''];for(const p of pre){add(p,'','2ms','ה');add(p,'י','2fs','י');add(p,'ו','2mp','ו');}}
 return P;
}
const OBJ=[['ו','3ms'],['הו','3ms'],['ה','3fs'],['ם','3mp'],['ן','3mp'],['ן','3fp'],['הם','3mp'],['הן','3fp'],['ך','2ms'],['ני','1cs'],['נו','1cp'],['יה','3fs'],['יו','3ms']];
const t_obj=t=>t==='r'||t==='p'||t==='i'||t==='c';
function verbAnalyses(body,m){
 const out=[],sfx=[],w=fin(body);
 const roots=[[m.lemmaConsonants,m.stem]];const r0=fin(cons(m.lemmaConsonants));
 // Hitpael with sibilant first radical: the ת stands after it (הִשְׁתַּמֵּשׁ, הִצְטָרֵךְ, הִזְדַּקֵּק).
 if(m.stem==='t'&&/^[סשצז]/.test(r0))roots.push([r0[0]+({צ:'ט',ז:'ד'}[r0[0]]||'ת')+r0.slice(1),'tm']);
 for(const[root,stem]of roots)for(const dropFirstNun of [false,true]){const {re,lastH}=rootRegex(root,{dropFirstNun});
  for(const p of verbPatterns(stem,m.tense)){const post=lastH?p.postH:p.post;if(new RegExp('^(?:'+fin(p.pre)+')'+(p.pre?'[וי]?':'')+re+'(?:'+fin(post)+')$').test(w)){
   const t=m.tense;let code='V'+m.stem+t;if(t==='r'||t==='s')code+=p.tail+'a';else if(t==='c')code+='';else code+=p.tail;out.push(code);}
   // Object suffix on participle or finite verb (דּוֹחֲפוֹ, שׁוֹטְחָן, מוֹצְאֶיהָ).
   if(t_obj(m.tense))for(const[sx,pers]of OBJ){const base=lastH?p.postH:p.post;if(new RegExp('^(?:'+fin(p.pre)+')'+(p.pre?'[וי]?':'')+re+'(?:'+fin(base==='י[םן]'?'י':base)+')'+fin(sx)+'$').test(w)){const t=m.tense;let code='V'+m.stem+t+(t==='r'||t==='s'?p.tail+'c':p.tail);sfx.push(code+'/Sp'+pers);}}
  }}
 const passive=c=>/^V[PH]r/.test(c)?c.slice(0,2)+'s'+c.slice(3):c;
 return [...new Set((out.length?out:sfx).map(passive))];
}
function nounAnalyses(body,m,lex){
 const w=strip(body),res=[];const L=m.lemmaConsonants,exact=()=>[L,...(m.variants||[])].some(x=>new RegExp('^'+stemRe(x)+'$').test(fin(cons(body))));
 const known=lex.get(fin(cons(L)))||(m.variants||[]).map(v=>lex.get(fin(cons(v)))).find(Boolean);let pos='N',sub='c',gender=null;
 if(/שם פרטי|שם מקום|שם חיבור/.test(m.tag||''))return exact()?[{code:'Np'}]:[];
 if(/מילת יחס/.test(m.gloss||'')){pos='R';}else if(/מילת קישור/.test(m.gloss||'')){pos='C';}else if(/מילת שאלה/.test(m.gloss||'')){pos='Ti';}
 if(/מלשון אירופית|ערבית/.test(m.tag||'')&&pos==='N'){const g=known&&[...known.keys()].find(k=>/^Nc[mf]/.test(k));gender=g?g[2]:null;}
 if(known&&pos==='N'&&!/מלשון אירופית|ערבית/.test(m.tag||'')){const best=[...known.entries()].filter(([k])=>!/^Np/.test(k)).sort((a,b)=>b[1]-a[1]);if(best.length&&!/^[NAV]/.test(best[0][0])){return exact()?[{code:best[0][0]}]:[];}const nom=best.filter(([k])=>/^[NA]/.test(k));if(nom.length){pos=nom[0][0][0];sub=nom[0][0][1];gender=/[mfcb]/.test(nom[0][0][2])?nom[0][0][2]:null;}else if(best.length&&!/^V/.test(best[0][0])){const c=best[0][0];if(strip(L)===w)return [{code:c}];return [];}}
 if(/שם ייחוס/.test(m.tag||'')&&!known){pos='A';sub='g';}
 if(pos==='R'||pos==='C'||pos==='Ti')return exact()?[{code:pos}]:[];
 const raw=fin(cons(body));
 for(const f of nominalForms(L)){const re=new RegExp('^'+stemRe(f.stem).replace(/\[וי\]\*$/,'')+fin(f.ending)+'$');if(f.ending?!re.test(raw):!new RegExp('^'+stemRe(f.stem)+'$').test(raw))continue;if(f.ending===''&&/[וי]$/.test(raw)&&!/[וי]$/.test(fin(cons(f.stem))))continue;const g=gender||(pos==='N'&&/[הת]$/.test(fin(cons(L)))?'f':null)||'x';if(gender&&f.gender&&gender!==f.gender&&pos==='N'){/* plural ending of the other gender, as Mishnaic Hebrew allows */}
  const code=pos+sub+g+f.number+f.state+(f.suffix?'/Sp'+f.suffix:'');res.push({code});}
 return uniq(res.map(r=>({lemma:'',morph:r.code}))).map(r=>({code:r.morph}));
}
function synthesize(word,m,lex){
 const w=fin(cons(word)),out=[];
 for(const pf of PREFIXES){if(!w.startsWith(fin(pf.letters)))continue;const body=w.slice(pf.letters.length);if(body.length<2)continue;
  const codes=m.stem?verbAnalyses(body,m).map(code=>({code})):nounAnalyses(body,m,lex);
  for(const c of codes){if(pf.codes.includes('Td')&&!/^[NA]|^V.[rs]/.test(c.code))continue;if(pf.codes.length&&/^R/.test(pf.codes.at(-1))&&/^V/.test(c.code)&&!/^V.[crs]/.test(c.code))continue;
   const lem=m.stem&&/^[א-ת]{2}י$/.test(m.lemmaConsonants)?m.lemmaConsonants.slice(0,2)+'ה':m.lemmaConsonants;
   out.push({lemma:[...pf.lemmas,lem].join('/'),morph:'H'+[...pf.codes,c.code].join('/'),prefixLength:pf.letters.length});}
 }
 // Prefer the analyses with the fewest bound prefixes (a ה/ש/מ read as root letter beats a prefix reading).
 if(!out.length)return [];const min=Math.min(...out.map(a=>a.prefixLength));return uniq(out.filter(a=>a.prefixLength===min)).map(({prefixLength,...a})=>a);
}
function describeEvidence(m){return [m.lemma,m.homonym?String(m.homonym):'',m.gloss?'('+m.gloss+')':'',m.tag?'['+m.tag+']':''].filter(Boolean).join(' ');}

// Apply the evidence to one word position. Returns null when nothing changes.
function apply(word,analyses,ev,lex){
 if(!ev||/[׳'’]/.test(word))return null;const ms=ev.analyses.filter(m=>m.lemmaConsonants),links=ev.links.slice(0,3),scope=ev.scope||'passage',evidence={source:'Ma’agarim',analyses:ms.map(describeEvidence),links,scope};
 if(!ms.length)return null;
 const tag=a=>({...a,rules:[...new Set([...(a.rules||[]),RULE])],maagarim:evidence});
 const agreeing=analyses.filter(a=>ms.some(m=>agrees(a,m)));
 if(scope!=='passage'&&agreeing.length&&agreeing.length<analyses.length)return null;
 if(agreeing.length)return {analyses:agreeing.map(tag),change:agreeing.length===analyses.length?'confirmed':'narrowed',scope};
 // Transferred evidence (another passage or spelling) never overrides Safran's own candidates.
 if(scope!=='passage'&&analyses.length)return null;
 const where=scope==='passage'?'an dieser Stelle':'für dieselbe Wortform an anderer Stelle';
 const built=uniq(ms.flatMap(m=>synthesize(word,m,lex).map(a=>({...a,rules:[RULE],method:'maagarim-lemma-form-candidate',note:'Grundform'+(m.stem?', Stamm und Zeitform':'')+' nach Ma’agarim '+where+'; '+(m.stem?'Person, Genus und Numerus':'Genus, Numerus, Status und Vorsilben')+' aus der Wortform bestimmt.'+(/x/.test(a.morph.split('/').at(-1).slice(2,3))?' Genus im Safran-Lexikon noch nicht belegt.':''),maagarim:evidence}))));
 if(built.length)return {analyses:built,change:analyses.length?'replaced':'filled',scope};
 if(scope!=='passage')return null;
 return {analyses,hint:'Ma’agarim: '+evidence.analyses.join(' | '),change:'hint',scope};
}

// Lemma check beyond the passage: an analysis Safran derived from the image-pointed word form is kept only
// where its head lemma is one Ma'agarim gives at some looked-up Mishnah passage, as the same kind of word
// (verb with a stem, or noun/adjective/particle without). The form itself is not taken from Ma'agarim.
function lemmaIndex(doc){const ix=new Map();for(const e of doc.entries)for(const m of e.analyses||[]){if(!m.lemmaConsonants)continue;const k=strip(m.lemmaConsonants);if(!k)continue;const x=ix.get(k)||{verb:false,other:false,links:[],lemma:m.lemma||m.lemmaConsonants};if(m.stem)x.verb=true;else x.other=true;if(x.links.length<2)x.links.push({wordId:e.wordId,url:e.url,title:e.title,ref:e.ref});ix.set(k,x);}return ix;}
function confirmLemma(a,ix){const h=head(a);if(!h.code)return null;const x=ix.get(strip(h.lemma));if(!x)return null;const verb=/^V/.test(h.code);return (verb?x.verb:x.other)?x:null;}
module.exports={RULE,RULE_INFO,loadEvidence,corpusLexicon,apply,synthesize,agrees,head,lemmaIndex,confirmLemma};
