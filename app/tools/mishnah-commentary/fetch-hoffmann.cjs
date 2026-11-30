'use strict';
// Lädt Hoffmanns deutsche Mischna (Sefaria: „Mischnajot mit deutscher Übersetzung und Erklärung“, Seder Zeraim) samt Fußnoten.
// Aufruf: node fetch-hoffmann.cjs <Ausgabe.json>
const fs=require('node:fs');
const VT='Mischnajot mit deutscher Übersetzung und Erklärung. Berlin 1887-1933 [de]';
const TRACTATES=['Berakhot','Peah','Demai','Kilayim','Sheviit','Terumot','Maasrot','Maaser_Sheni','Challah','Orlah','Bikkurim'];
(async()=>{
 const out={};
 for(const t of TRACTATES){
  out[t]={};
  for(let ch=1;ch<=40;ch++){
   const r=await fetch(`https://www.sefaria.org/api/texts/Mishnah_${t}.${ch}?context=0&commentary=0&ven=${encodeURIComponent(VT)}`);
   const d=await r.json();
   if(!d||d.error||!Array.isArray(d.text)||!d.text.length||d.versionTitle!==VT)break;
   out[t][ch]=d.text;
  }
  console.log(t,Object.keys(out[t]).length,'Kapitel');
 }
 fs.writeFileSync(process.argv[2]||'hoffmann-zeraim.json',JSON.stringify(out));
})();
