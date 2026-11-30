'use strict';
// Loanwords from Krauss, Griechische und lateinische Lehnwörter (Teil II; bundled dictionary d701423861c6),
// for words that still have no analysis. A word is taken only where a Krauss article whose headword equals
// the word (after the usual bound prefixes and plural/suffix endings) cites this very Mishnah passage.
// Gender and the Greek form come from the article head; inflection and prefixes from the word form.
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const MG=require('./maagarim.cjs');
const DICT_ID='d701423861c6',RULE='krauss-passage';
const RULE_INFO={label:'Lehnwort nach Krauss (Artikel zitiert diese Mischna-Stelle)',refs:['Krauss, Griechische und lateinische Lehnwörter im Talmud, Midrasch und Targum, Teil II (Berlin 1899), Artikel mit Verweis auf die Stelle','Flexion und Vorsilben aus der Wortform: Segal §§ 67–78, 281; Pérez Fernández, Unit 3, 8']};
const fin=s=>s.replace(/[ךםןףץ]/g,c=>({'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'}[c]));
const cons=s=>fin(String(s||'').replace(/[^א-ת]/g,''));
const PF=['','ו','ה','ב','ל','מ','ש','כ','וה','וב','ול','ומ','וש','שה','שב','של','מה','בה','לה','וכ','כה','ושה','ומה','ובה','ולה','שבה'];
const EN=['','ות','ין','ים','א','יא','ה','ן','ס','יות','ייא','ו','יה'];
function load(root){
 const d=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'bundled','dict',DICT_ID+'.json.gz'))));
 const heads=new Map(),refs=d.html.map(h=>new Set([...h.matchAll(/data-sref="Mishnah ([^"]+)"/g)].map(m=>m[1])));
 d.heads.forEach((hs,i)=>hs.forEach(h=>{const k=cons(h);if(k.length<3)return;if(!heads.has(k))heads.set(k,[]);heads.get(k).push(i);}));
 const info=i=>{const text=d.html[i].replace(/<[^>]+>/g,' ').replace(/\s+/g,' '),head=text.slice(0,260);
  const greek=(head.match(/[Ͱ-Ͽἀ-῿][Ͱ-Ͽἀ-῿\s]*[Ͱ-Ͽἀ-῿]/)||[''])[0].trim();
  return {head:d.heads[i][0],entry:i,proper:/n\. ?pr\./.test(head),adj:/\bAdj\b/.test(head),gender:/(^|[\s,(])m\.\s*[,)(]/.test(head)?'m':/(^|[\s,(])f\.\s*[,)(]/.test(head)?'f':null,greek};};
 return {find(ref,word){const w=cons(word);
  for(const p of PF){if(!w.startsWith(p))continue;const b=w.slice(p.length);
   for(const e of EN){if(e&&!b.endsWith(fin(e)))continue;const s=e?b.slice(0,-e.length):b;if(s.length<3||!heads.has(s))continue;
    const ids=heads.get(s).filter(i=>refs[i].has(ref));if(ids.length)return {stem:s,...info(ids[0])};}}
  return null;}};
}
function analyses(word,k,lex){
 const m={lemma:k.head,lemmaConsonants:String(k.head).replace(/[^א-ת]/g,''),tag:k.proper?'שם פרטי':undefined};
 const g=k.gender,L=new Map(lex);if(!k.proper)for(const key of[k.stem,cons(m.lemmaConsonants)])L.set(key,new Map([[(k.adj?'Aa':'Nc')+(g||'x'),1]]));
 const built=MG.synthesize(word,m,L);
 const loan=k.greek?{language:'Griechisch',form:k.greek,source:'Krauss'}:null;
 return built.map(a=>({...a,rules:[RULE],method:'krauss-passage',...(loan?{loanword:loan}:{}),evidence:[{dictId:DICT_ID,entry:k.entry}],note:'Krauss führt das Wort als Lehnwort und zitiert diese Stelle; Flexion und Vorsilben aus der Wortform bestimmt'+(g?'':', Genus bei Krauss nicht angegeben')+'.'}));
}
const sameLemma=(a,k)=>{const h=MG.head(a).lemma;return !!h&&(cons(h)===k.stem||cons(h)===cons(k.head));};
module.exports={RULE,RULE_INFO,load,analyses,sameLemma};
