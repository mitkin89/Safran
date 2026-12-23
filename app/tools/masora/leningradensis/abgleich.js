'use strict';
// Gegenprobe: eigene Zahlen gegen die der Heidelberger Handschriften am selben Wort
const path=require('node:path').join(__dirname,'../../../');const D=require(path+'library-masora-data'),bima=require(path+'masora-index');D.setWordLinks(require(path+'masora-word-links'));
const own=['isaiah','jeremiah','ezekiel'].map(b=>[b,require(path+'masora-own/'+b).pages]);
const loc={};
for(const m of bima.manuscripts)for(const p of require(path+m.file).pages)for(const e of p.contexts){if(e.type!=='mp')continue;const L=D.locations(p,e);if(new Set(L.map(l=>l.label+l.wordIndex)).size!==1)continue;const l=L[0];if(!['Isaiah','Jeremiah','Ezekiel'].includes(l.book))continue;
 const t=e.readings.map(D.text).join(' ');(loc[l.book+' '+l.chapter+':'+l.verse+' '+D.wordTokens(l.phrase).join(' ')]??=[]).push(m.label+': '+t);}
const z=s=>{const w=D.wordTokens(s)[0]||'';return w==='לית'?'ל':w==='חי'||w==='יח'?'יח':w==='הי'||w==='יה'||w==='טו'?'טו':w==='יו'?'טז':w;};
for(const [b,ps]of own){let gl=0,ab=0,uok=0,out=[];for(const p of ps)for(const e of p.contexts){if(e.type!=='mp')continue;const l=e.locations[0],r=loc[l.label+' '+D.wordTokens(e.label).join(' ')];if(!r)continue;const a=z(e.readings[0].text);if(!/^[א-ת]{1,2}$/.test(a)||a==='ס'||a==='פ')continue;const h=r.map(x=>z(x.split(': ').slice(1).join(': ')));if(h.includes(a)){gl++;if(e.uncertain){uok++;out.push('BESTÄTIGT '+l.label+' '+e.label+' | '+e.readings[0].text+' | '+(e.remark||'')+' | '+r.join(' ; '));}}else if(h.some(x=>/^[א-ת]{1,2}$/.test(x)&&!['ק','מל','חס','קר'].includes(x))){ab++;out.push('ANDERS '+(e.uncertain?'(unsicher) ':'')+l.label+' '+e.label+' | '+e.readings[0].text+' | '+r.join(' ; '));}}
console.log('##',b,'gleich',gl,'anders',ab,'unsicher bestätigt',uok);console.log(out.join('\n'));}
