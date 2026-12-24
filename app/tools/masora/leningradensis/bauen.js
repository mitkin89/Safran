'use strict';
// Baut app/masora-own.js aus den beiden Lesungen; siehe README.md.
const fs=require('node:fs'),path=require('node:path'),here=__dirname,app=path.join(here,'../../..');
const D=require(path.join(app,'library-masora-data')),json=f=>JSON.parse(fs.readFileSync(path.join(here,f),'utf8'));
const ID='leningradensis',bare=s=>s.normalize('NFD').replace(/[\u0591-\u05c7]/g,'');
const texts={};
function verse(book,c,v){
 texts[book]??=JSON.parse(fs.readFileSync(path.join(app,'bundled/own',book,'he/Westminster Leningrad Codex (OSHB, mit Morphologie).json'),'utf8')).text;
 const s=texts[book][c-1]?.[v-1];if(!s)throw Error('Vers fehlt: '+book+' '+c+':'+v);
 return s.replace(/<[^>]+>|&[a-z]+;|\[[^\]]*\]|\{[^}]*\}/g,'').normalize('NFD').replace(/[\u0591-\u05af\u05bd\u05c0\u05c3]/g,'').replace(/־/g,' ').trim().split(/\s+/);
}
const DE={Gen:'Gen',Ex:'Exod',Lev:'Lev',Num:'Num',Dtn:'Deut',Jos:'Josh',Ri:'Judg','1 Sam':'1Sam','2 Sam':'2Sam','1 Kön':'1Kgs','2 Kön':'2Kgs','1 Chr':'1Chr','2 Chr':'2Chr',Jes:'Isa',Jer:'Jer',Ez:'Ezek',Hos:'Hos',Joel:'Joel',Am:'Amos',Mi:'Mic',Nah:'Nah',Zef:'Zeph',Sach:'Zech',Mal:'Mal',Ps:'Ps',Spr:'Prov',Hi:'Job',Hld:'Song',Koh:'Eccl',Pred:'Eccl',Klgl:'Lam',Est:'Esth',Dan:'Dan',Esr:'Ezra',Neh:'Neh'};
const N={ב:'Zweimal',ג:'Dreimal',ד:'Viermal',ה:'Fünfmal',ו:'Sechsmal',ז:'Siebenmal',ח:'Achtmal',יד:'14-mal',הי:'15-mal',יו:'16-mal',כא:'21-mal'};
const FEST={'ל וחס':'Einmalig, und defektiv geschrieben.','ל חס':'Einmalig defektiv.','ב מל בסיפ':'Zweimal plene in diesem Buch.','ל וחד וקוי יהוה המה':'Einmalig; und einmal „וקוי יהוה המה“.','י פסוק אין ואין מצע פסוק':'Zehn Verse mit „אין … ואין“ in der Versmitte.','מה לכם קרי':'Zu lesen (Qere): „מה לכם“.','נטויות ק':'Zu lesen (Qere): „נטויות“.','ל וכל שיר השיר דכו':'Einmalig; und im ganzen Hohenlied ebenso.','ס':'Seder: Hier beginnt ein Leseabschnitt.'};
function deutsch(note){
 if(FEST[note])return FEST[note];if(note==='ל')return 'Einmalig.';
 const m=/^(\S+)(?: (חס|מל))?$/.exec(note);if(!m||!N[m[1]])throw Error('Note ohne Übersetzung: '+note);
 return N[m[1]]+(m[2]?m[2]==='מל'?' plene':' defektiv':'')+'.';
}
const rows=(leser,blatt)=>fs.readFileSync(path.join(here,'lesungen',leser,blatt+'.tsv'),'utf8').split('\n').map(l=>l.split('\t')).filter(t=>t[0]==='mp');
const datei=b=>'masora-own/'+b.toLowerCase().replace(/ /g,'-')+'.js';
function build(){
 const notes=json('anmerkungen.json'),mm=json('mm.json'),used=new Set(),pages=[],citations={},index={};let contexts=0,readings=0;
 // Die beiden Probeblätter liegen noch als Rohlesungen mit getrennten Vermerken vor.
 function probe(b,entry){
  const B=rows('B',b.id);
  for(const [,,stelle,w,,noteRaw,,,belege] of rows('A',b.id)){
   const woerter=w.split(',').map(Number),[c,v]=stelle.split(':').map(Number),erst=bare(verse(b.buch,c,v)[woerter[0]-1]),key=stelle+' '+erst,x=notes[key]||{};if(notes[key])used.add(key);
   const note={'מה לכם קרו':'מה לכם קרי','הו':'הי'}[noteRaw]||noteRaw,zweite=B.find(r=>r[2]===stelle&&r[3]===w)?.[8]||'';
   // Belege nur bei Zahlen über eins und nur, wenn das Wort im Vers wirklich steht (Schreibung mit/ohne Waw, Jod gleich).
   const kern=s=>bare(s).replace(/[וי\s]/g,''),wort=kern(verse(b.buch,c,v).slice(woerter[0]-1,woerter.at(-1)).join(' '));
   const ref=/^ל/.test(note)?(note.includes('וקוי יהוה')?['Ps 37:9']:[]):[...new Set((belege||zweite).split(';').map(s=>{const m=/^\s*((?:[12] )?[A-Za-zäöü]+) (\d+),(\d+)/.exec(s);if(!m)return null;const label=DE[m[1]]&&DE[m[1]]+' '+m[2]+':'+m[3],loc=label&&D.bibleRef(label);if(!loc)throw Error('Beleg unbekannt: '+s);return kern(verse(loc.book,loc.chapter,loc.verse).join('')).includes(wort)?label:(require.main===module&&console.log('Beleg verworfen',key,s),null);}).filter(Boolean))];
   entry('mp',stelle,woerter,[[note,ref,x.de||deutsch(note),x.status]],x);
  }
  for(const m of mm[b.id])entry('mm',m.stelle,m.woerter,m.teile,m);
 }
 for(const b of json('blaetter.json')){
  const refs=[],chapters=[];
  for(let c=b.von[0];c<=b.bis[0];c++){chapters.push(b.buch+' '+c);verse(b.buch,c,1);const max=texts[b.buch][c-1].length;for(let v=c===b.von[0]?b.von[1]:1;v<=(c===b.bis[0]?b.bis[1]:max);v++)refs.push(b.kurz+' '+c+':'+v);}
  const page={id:ID+'-'+b.id,label:b.id,folio:b.blatt,url:b.bild,own:true,bibleRefs:refs,chapters,contexts:[]};
  const glatt=s=>(s||'').replace(/Etnachta/g,'Atnach').replace(/^(?:Zahl der Verse: )?(197|73|146|48|105)(?: Verse| \(Verse\))?\.$/,'Summe der Verse: $1.').replace(/^(Siebenundvierzig|Sechsundfünfzig|Dreiundfünfzig|Achtunddreißig|Zweihundertelf|Fünfundfünfzig) (?:Verse|\(Verse\))\.$/,(q,w)=>'Summe der Verse: '+{Siebenundvierzig:47,Sechsundfünfzig:56,Dreiundfünfzig:53,Achtunddreißig:38,Zweihundertelf:211,Fünfundfünfzig:55}[w]+'.').replace(/Leseabschnitt, der (neunte|zehnte|dreizehnte|vierzehnte)\.$/,(q,w)=>'Leseabschnitt (Nr. '+{neunte:9,zehnte:10,dreizehnte:13,vierzehnte:14}[w]+').').replace('Hälfte des Buches.','Mitte des Buches.').replace('Zweimal. Zweimal.','Zweimal (die Zahl steht doppelt).').replace(/^Seder: Hier beginnt ein Leseabschnitt, der (\d+)\.$/,'Seder: Hier beginnt ein Leseabschnitt (Nr. $1).').replace('Offener Abschnitt (Petucha).','Zeichen für einen offenen Abschnitt (Petucha).').replace('Zeichen für einen offenen Abschnitt.','Zeichen für einen offenen Abschnitt (Petucha).').replace(/^(Einmalig|Zweimal|Dreimal|Viermal), mit (?=\S+\.$)/,'$1 mit ').replace('Einmalig, und plene geschrieben.','Einmalig plene.').replace('mit Alef geschrieben','mit א geschrieben').replace('mit He geschrieben','mit ה geschrieben').replace(/^Seder(?: (\d+))?: Hier beginnt ein Leseabschnitt(?:, der neunzehnte| \(Nr\. (\d+)\))?\.$/,(q,a,b)=>'Seder: Hier beginnt ein Leseabschnitt'+(a||b?' (Nr. '+(a||b)+')':q.includes('neunzehnte')?' (Nr. 19)':'')+'.').replace(/^Zu lesen \(Qere\): .*$/,q=>q.normalize('NFD').replace(/[\u0591-\u05c7]/g,'').normalize('NFC'));
  const entry=(type,stelle,woerter,teile,extra)=>{
   const [c,v]=stelle.split(':').map(Number),words=verse(b.buch,c,v),at=Math.min(...woerter)-1,phrase=bare(words.slice(at,Math.max(...woerter)).join(' '));
   if(!phrase)throw Error('Bezugswort fehlt: '+stelle);if(!refs.includes(b.kurz+' '+stelle)){if(!extra.fremd)throw Error('Vers nicht auf dem Blatt: '+stelle);refs.push(b.kurz+' '+stelle);const k=b.buch+' '+c;if(!chapters.includes(k))chapters.push(k);}
   let uuid=page.id+'-'+type+'-'+stelle.replace(':','.')+'-'+(at+1);for(let n=2;page.contexts.some(e=>e.uuid===uuid);n++)uuid=uuid.replace(/b\d+$/,'')+'b'+n;
   const e={uuid,type,label:phrase,...(extra.unsicher?{uncertain:true}:{}),...(extra.bemerkung?{remark:extra.bemerkung}:{}),
    locations:[{book:b.buch,chapter:c,verse:v,endChapter:c,endVerse:v,label:b.buch+' '+stelle,phrase,wordIndex:at,method:'manuscript-reading'}],
    readings:teile.map(([text,ref=[],de='',status],i)=>[text,ref,glatt(de),status]).map(([text,ref,de,status],i)=>({uuid:uuid+'-'+i,text,dir:'rtl',...(ref.length?{references:ref.map(label=>({label}))}:{}),...(de?{de,status:status||'draft'}:{})}))};
   for(const r of e.readings)for(const x of r.references||[]){const loc=D.bibleRef(x.label);if(!loc)throw Error('Stelle unlesbar: '+x.label);verse(loc.book,loc.chapter,loc.verse);const k=loc.book+' '+loc.chapter,row=uuid.slice(ID.length+1);if(!(citations[k]??=[]).includes(row))citations[k].push(row);}
   page.contexts.push(e);contexts++;readings+=e.readings.length;
  };
  const fertig=path.join(here,'fertig',b.id+'.json');
  if(fs.existsSync(fertig)){ // von zwei Lesern gelesen und am Bild zusammengeführt
   const d=JSON.parse(fs.readFileSync(fertig,'utf8'));
   for(const x of d.mp)entry('mp',x.stelle,x.woerter,[[x.note,x.belege||[],x.de,x.status]],x);
   for(const x of d.mm)entry('mm',x.stelle,x.woerter,x.teile,{...x,fremd:true});
  }else probe(b,entry);
  page.contexts.sort((p,q)=>{const a=p.locations[0],z=q.locations[0];return a.chapter-z.chapter||a.verse-z.verse||a.wordIndex-z.wordIndex||(p.type<q.type?1:-1);});
  for(const c of chapters)(index[c]??=[]).push([ID,page.id]);pages.push(page);
 }
 const rest=Object.keys(notes).filter(k=>k[0]!=='_'&&!used.has(k));if(rest.length)throw Error('Anmerkung ohne Note: '+rest.join(', '));
 const parts={};for(const p of pages){const book=p.chapters[0].replace(/ \d+$/,'');(parts[book]??=[]).push(p);}
 return {index:{schema:1,manuscript:{id:ID,label:'Codex Leningradensis',own:true},counts:{manuscripts:1,pages:pages.length,transcribedMasoraContexts:contexts,readings},parts:Object.fromEntries(Object.keys(parts).map(b=>[b,datei(b)])),chapters:index,citations,pages:Object.entries(parts).flatMap(([part,l])=>l.map(p=>({id:p.id,label:p.label,chapters:p.chapters,part})))},parts};
}
const KOPF='// Masora des Codex Leningradensis: eigene, KI-gestützte Lesung nach Fotos; siehe tools/masora/leningradensis/README.md\n';
const wrap=d=>KOPF+'(function(d){if(typeof module!=="undefined"&&module.exports)module.exports=d;else window.MASORA_OWN=d;})('+JSON.stringify(d)+');\n';
const wrapPart=(book,pages)=>KOPF+'(function(d){if(typeof module!=="undefined"&&module.exports)module.exports=d;else (window.MASORA_OWN_PARTS??={})[d.book]=d;})('+JSON.stringify({book,pages})+');\n';
// Dateiname → Inhalt: das Verzeichnis und je Buch eine Datei
function files(){const {index,parts}=build();return {'masora-own.js':wrap(index),...Object.fromEntries(Object.entries(parts).map(([b,p])=>[index.parts[b],wrapPart(b,p)]))};}
module.exports={build,files};
if(require.main===module){fs.mkdirSync(path.join(app,'masora-own'),{recursive:true});for(const [f,s]of Object.entries(files())){fs.writeFileSync(path.join(app,f),s);console.log(f,s.length);}console.log(build().index.counts);}
