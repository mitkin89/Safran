'use strict';
// Fill unresolved forms of mishnah-moed-data.js with the Moed/Nashim draft engine (complete-moed-nashim.cjs):
// general rabbinic form lexicon, rabbinic dictionary heads, paradigm and prefix rules. Forms that already
// have analyses are left untouched. No Accordance data is read. Candidates only, not reviewed.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../..'),FILE=path.join(ROOT,'mishnah-moed-data.js');
const S=require('./complete-moed-nashim.cjs');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const RULE='moed-nashim-draft-morphology';
function main(){
 const before=fs.readFileSync(FILE),D=require(FILE),E=S.buildEngine();
 const titleOf=new Map();
 for(const[title,src]of Object.entries(D.sources))for(const ch of src.chapters)for(const m of ch||[])for(const id of m||[])if(!titleOf.has(id))titleOf.set(id,title);
 const stats={unresolvedBefore:0,filled:0,candidate:0,ambiguous:0};
 // Grammar check (Segal §§71–72; Pérez Fernández Unit 4.4–9): a 3rd-plural suffix on a singular noun ending
 // in י would be written -יהם/-יהן or -ָם/-ָן; a word ending in -ים/-ין is the plural ending, not י + suffix.
 const cons=w=>String(w).normalize('NFD').replace(/[^א-ת]/g,'');
 const impossible=(a,w)=>{const p=a.morph.slice(1).split('/'),i=p.findIndex(x=>/^S.3.p/.test(x));if(i<1)return false;const L=a.lemma.split('/');return /^N..sc/.test(p[i-1])&&/י[םן]$/.test(cons(w))&&/י$/.test(cons(L[L.length-1]));};
 stats.rejectedByGrammar=0;
 D.forms.forEach((f,id)=>{
  if(f.analyses.length)return;stats.unresolvedBefore++;
  let r=E.analyze(f.word,titleOf.get(id)||'Mishnah Shabbat');if(!r||!r.length)return;
  const before=r.length;r=r.filter(a=>!impossible(a,f.word));stats.rejectedByGrammar+=before-r.length;if(!r.length)return;
  f.analyses=r.map(a=>{const o={lemma:a.lemma,morph:a.morph,rules:[...new Set([...(a.rules||[]),RULE])],method:a.method||'draft-engine'};for(const k of['note','gloss','root','evidence'])if(a[k]!==undefined)o[k]=a[k];return o;});
  f.status=f.analyses.length===1?'candidate':'ambiguous';f.hints=[];stats.filled++;stats[f.status]++;
 });
 D.rules[RULE]=D.rules[RULE]||{label:'Entwurfsbestimmung (Regeln und rabbinische Wörterbücher)',refs:['Safran: allgemeines rabbinisches Formenlexikon, Wörterbuchköpfe (Jastrow, Levy, Krauss), Paradigmen- und Präfixregeln; nicht kontextuell geprüft']};
 for(const c of D.coverage){c.statuses={candidate:0,ambiguous:0,partial:0,unresolved:0};const src=D.sources[c.title];for(const ch of src.chapters)for(const m of ch||[])for(const id of m||[])c.statuses[D.forms[id].status]=(c.statuses[D.forms[id].status]||0)+1;}
 D.provenance.supplement={tool:'tools/mishnah-morph/supplement-moed.cjs',engineInputs:E.inputs,beforeSha256:sha(before),...stats};
 const head=before.toString().split('\n')[0];
 fs.writeFileSync(FILE,head+'\n(function(D){if(typeof module!=="undefined"&&module.exports)module.exports=D;else window.MISHNAH_MOED_DATA=D;})('+JSON.stringify(D)+');\n');
 return stats;
}
if(require.main===module)console.log(JSON.stringify(main()));
module.exports={main};
