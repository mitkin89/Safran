// Digital Mishnah source annotations: which word a TEI annotation belongs to, and how it is labelled.
// German labels; English through I18N_TEXTCRIT_EN. Original TEI values are never rewritten.
(function(root){
 'use strict';
 const PLACE={'above':'über der Zeile','above line':'über der Zeile','below':'unter der Zeile','margin-right':'am rechten Rand','margin-left':'am linken Rand','margin-bottom':'am unteren Rand','margin-top':'am oberen Rand','inline':'in der Zeile','overwritten':'über getilgte Buchstaben geschrieben','inline overwritten':'über getilgte Buchstaben geschrieben'};
 const DEL={'overwritten':'überschrieben','strikeThrough':'durchgestrichen','strikethrough':'durchgestrichen','strike':'durchgestrichen','deletion-mark':'mit Tilgungszeichen','deletion mark':'mit Tilgungszeichen','deletion-mark-overLine':'Tilgungszeichen über der Zeile','rubbing':'ausradiert','rubbed':'ausradiert','implied-pointing':'durch die Punktierung als nicht zu lesen angezeigt','overStrokes':'mit Strichen darüber','verticalStroke':'mit senkrechtem Strich'};
 const LETTER={'lig':'Ligatur','ligature':'Ligatur','wide':'gedehnter Buchstabe','long':'verlängerter Buchstabe','tall':'hoher Buchstabe','wide tall':'gedehnter hoher Buchstabe','altform':'Buchstaben-Nebenform','superscript':'hochgestellter Buchstabe','superlinear':'hochgestellter Buchstabe','ornamented':'verzierter Buchstabe','other':'besondere Buchstabenform'};
 // Category order decides the colour of a marked word: correction > damage > abbreviation > other.
 const CATS=['correction','damage','abbreviation','note','script'];
 function hand(a,sig){
  const h=String(a.attrs?.hand||'').replace(/^#/,'');
  if(h==='h2')return sig==='K'?'zweite Hand (Punktator)':'zweite Hand';
  if(h==='h1')return 'erste Hand (Schreiber)';
  return h?'andere Hand':'';
 }
 function category(a){
  if(a.tag==='add'||a.tag==='del'||a.tag==='metamark'||a.tag==='choice'&&a.attrs?.type==='corr')return 'correction';
  if(a.tag==='damage'||a.tag==='unclear'||a.tag==='gap'||a.tag==='alt')return 'damage';
  if(a.tag==='choice'||a.tag==='am')return 'abbreviation';
  if(a.tag==='note')return 'note';
  return 'script';
 }
 // One label line: {category, label, details[], text, expansion}. Hebrew stays separate from the label.
 function describe(a,sig){
  const at=a.attrs||{},d=[],h=hand(a,sig);let label=a.tag;
  if(a.tag==='add'){
   if(at.type==='comm')label='Randkommentar (Quelle)';
   else if(at.place==='implied')label=at.rend==='pointing'?'Vom Punktator vorausgesetzter Buchstabe':'Editorische Ergänzung';
   else label='Nachtrag';
   if(PLACE[at.place])d.push(PLACE[at.place]);
  }else if(a.tag==='del'){
   label=at.rend==='implied-pointing'?'Vom Punktator als nicht zu lesen angezeigt':'Getilgt';
   if(at.rend!=='implied-pointing'&&DEL[at.rend])d.push(DEL[at.rend]);
  }else if(a.tag==='choice')label=at.type==='reg'?'Normalisierte Schreibung':at.type==='corr'?'Fehlerhafte Schreibung (sic)':'Abkürzung';
  else if(a.tag==='surplus')label='Zeilenfüller (kein Wort)';
  else if(a.tag==='damage')label='Beschädigung';
  else if(a.tag==='gap')label='Lücke';
  else if(a.tag==='unclear')label='Unsichere Lesung';
  else if(a.tag==='note')label='Anmerkung der Bearbeiter (Digital Mishnah)';
  else if(a.tag==='c')label=LETTER[at.rend]||'besondere Buchstabenform';
  else if(a.tag==='space')label='Freiraum in der Zeile';
  else if(a.tag==='am')label='Abkürzung (ohne Auflösung in der Transkription)';
  else if(a.tag==='fw')label=a.attrs?.type==='catchw'?'Kustode (Wort am Seitenende)':a.attrs?.type==='quireNo'?'Lagenzählung':'Seitenvermerk';
  else if(a.tag==='alt')label='Mehrere mögliche Buchstaben (der erste steht im Text)';
  else if(a.tag==='num')label='Zahlzeichen';
  else if(a.tag==='metamark')label=/transp/.test(at.function||'')?'Umstellungszeichen':'Randzeichen';
  if(a.tag==='metamark'&&PLACE[at.place])d.push(PLACE[at.place]);
  if((a.tag==='gap'||a.tag==='space')&&at.extent)d.push({count:Number(at.extent)||at.extent});
  if(a.tag==='gap'&&at.reason==='damage'||a.tag==='unclear'&&at.reason==='damage')d.push('wegen Beschädigung');
  if(h)d.push(h);
  return {category:category(a),label,details:d,text:a.tag==='gap'||a.tag==='space'?'':String(a.text||''),expansion:a.tag==='choice'?String(a.expansion||''):''};
 }
 // Word index for every annotation of a unit. Spans go to every word they touch; a point
 // (deleted text, line filler, note, space) goes to the word it sits in, else the preceding word.
 function attach(unit){
  const words=unit?.words||[],out=words.map(()=>[]);
  for(const a of unit?.annotations||[]){
   if(a.end>a.start){words.forEach((w,i)=>{if(a.start<w.end&&a.end>w.start)out[i].push(a);});continue;}
   let i=words.findIndex(w=>w.start<a.start&&a.start<w.end);
   if(i<0)for(let j=words.length-1;j>=0;j--)if(words[j].end<=a.start){i=j;break;}
   if(i<0)i=words.findIndex(w=>w.start>=a.start);
   if(i>=0)out[i].push(a);
  }
  return out;
 }
 // A bare apostrophe abbreviation is visible in the text itself; it alone does not colour a word.
 function categoryOf(list){const c=list.filter(a=>a.tag!=='am').map(category);return CATS.find(x=>c.includes(x))||null;}
 const api={attach,describe,category,categoryOf,CATS};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MishnahAnnotations=api;
})(typeof window!=='undefined'?window:globalThis);
