'use strict';
// Wortklärungen aus Hoffmanns Fußnoten (Seder Zeraim) -> app/mishnah-commentary-glosses.js
// Aufruf: node build-hoffmann-glosses.cjs <hoffmann-zeraim.json> [--review <n>]
// Ein Eintrag je Fußnote, deren erstes passendes hebräisches Wort ein Lemma/eine Form aus Zeraim trägt und die wie eine Wortklärung aussieht.
const fs=require('node:fs'),path=require('node:path');
const Z=require('../../mishnah-zeraim-data.js');
const cons=s=>String(s).normalize('NFD').replace(/[^א-ת]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]);
const forms=new Set(),lemmas=new Set();
for(const f of Z.forms){forms.add(cons(f.word));for(const a of f.analyses||[])for(const l of String(a.lemma).split('/')){const c=cons(l);if(c)lemmas.add(c);}}
const PRE=['','ו','ה','ב','כ','ל','מ','ש','וה','וב','ול','ומ','וש','שה','של','שב','מה','לה','בה','כה'];
const STOP=new Set(['את','לא','אם','כי','על','אל','מן','הוא','היא','אשר','כל','גם','או','אין','יש','זה','זו','וגו']);
function headword(c){for(const p of PRE){if(p&&!c.startsWith(p))continue;const r=c.slice(p.length);if(r.length>=2&&!STOP.has(r)&&(lemmas.has(r)||forms.has(r)))return r;}return null;}
const FN=/<sup class="footnote-marker">(\d+)<\/sup><i class="footnote">([\s\S]*?)<\/i>/g;
const EXPLAIN=/ = |bedeutet|heisst|heißt|ist ein|ist eine|sind |so viel als|bezeichnet|Name|genannt|übersetz|Bedeutung|abgeleitet|stammt|griech|arab|lat\.|aramä|syr|chald|persisch|ist nach|nach Aruch|nach Rambam|nach Bartenora/i;
const ORIGIN=[['griechisch',/griech|[Ͱ-Ͽἀ-῿]/i],['lateinisch',/\blat|lateinisch|cadus|\bas\b/i],['arabisch',/arab|[؀-ۿ]/i],['syrisch',/syr|chald|aramä|[܀-ݏ]/i],['persisch',/pers/i]];
const clean=h=>h.replace(/<span dir="rtl">([^<]*)<\/span>/g,'$1').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const TR={Berakhot:'Berakhot',Peah:'Peah',Demai:'Demai',Kilayim:'Kilayim',Sheviit:'Sheviit',Terumot:'Terumot',Maasrot:'Maasrot',Maaser_Sheni:'Maaser Sheni',Challah:'Challah',Orlah:'Orlah',Bikkurim:'Bikkurim'};
const src=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const entries=[];
for(const [t,chs] of Object.entries(src))for(const [ch,ms] of Object.entries(chs))ms.forEach((m,i)=>{
 if(typeof m!=='string')return;
 for(const [,,html] of [...m.matchAll(FN)].map(x=>[x[1],0,x[2]])){
  const txt=clean(html);if(txt.length<12||txt.length>700)continue;
  const toks=[...txt.matchAll(/[א-תְ-ׇ"׳״'־]+/g)],words=toks.map(x=>cons(x[0])).filter(Boolean);
  if(!words.length||!EXPLAIN.test(txt))continue;
  if(toks[0].index>(/^(Das Wort|Der Ausdruck|Der Name|Das Zeichen|Nach \w+ (ist|heisst|bedeutet)|Nach \w+ soll)/.test(txt)?45:20)||/^(Denn|Es heisst|Nämlich|Das ist|Bevor|Wenn |So wie|Eine Stelle|In |Die |Der Betrunkene)/.test(txt))continue; // das Stichwort steht am Anfang der Fußnote; keine Bibelzitate/Sacherklärungen
  const key=headword(words[0])||null; // nur das erste hebräische Wort: meist das Stichwort
  if(!key)continue;
  const origin=ORIGIN.filter(([,r])=>r.test(txt)).map(x=>x[0]);
  const raw=toks[0][0].replace(/[\u05B0-\u05C7"׳״']/g,''),rc=cons(raw);let head=raw;
  for(const p of PRE){if(rc.startsWith(p)&&rc.slice(p.length)===key){head=raw.slice(p.length);break;}}
  entries.push({key,head,ref:`Mishnah ${TR[t]} ${ch}:${i+1}`,text:txt,origin});
 }
});
const out={},heads=new Map();
for(const e of entries){(out[e.key]=out[e.key]||[]).push([e.ref,e.text,e.origin.join(',')]);if(!heads.has(e.key))heads.set(e.key,e.head);}
// Wörterbuch im Format der mitgelieferten DSL-Wörterbücher (siehe app/dsl.js: add/exportBundled)
const crypto=require('node:crypto'),zlib=require('node:zlib');
const ORIGIN_LABEL={griechisch:'griech.',lateinisch:'lat.',arabisch:'arab.',syrisch:'syr./aram.',persisch:'pers.'};
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const NAME='Hoffmann, Wortklärungen aus den Mischna-Fußnoten (Seder Zeraim)';
const keys=[...heads.keys()].sort((a,b)=>heads.get(a).localeCompare(heads.get(b),'he'));
const data={name:NAME,indexLang:'Hebrew',contentsLang:'German',
 heads:keys.map(k=>[...new Set([heads.get(k),k])]),
 html:keys.map(k=>`<div class="dl" style="margin-left:0em">\u200e<b><span lang="he" dir="rtl">${esc(heads.get(k))}</span></b></div>`+out[k].map(([ref,text,o])=>`<div class="dl" style="margin-left:1em"><a class="dsrc" data-sref="${esc(ref)}">${esc(ref.replace(/^Mishnah /,''))}</a>${o?' <i>('+esc(o.split(',').map(x=>ORIGIN_LABEL[x]||x).join(', '))+')</i>':''} ${esc(text)}</div>`).join(''))};
const id=crypto.createHash('sha1').update(data.name+'\u0000'+data.heads.length).digest('hex').slice(0,12);
const buf=Buffer.from(JSON.stringify(data)),dir=path.join(__dirname,'../../bundled/dict');
fs.writeFileSync(path.join(dir,id+'.json.gz'),zlib.gzipSync(buf,{level:9}));
const mp=path.join(dir,'manifest.json'),man=JSON.parse(fs.readFileSync(mp,'utf8'));
man.items=man.items.filter(x=>x.id!==id&&x.name!==NAME);
man.items.push({id,name:NAME,count:data.heads.length,hash:crypto.createHash('sha1').update(buf).digest('hex')});
fs.writeFileSync(mp,JSON.stringify(man,null,1));
console.log(entries.length,'Notizen zu',keys.length,'Stichworten -> bundled/dict/'+id+'.json.gz');
const n=+(process.argv[process.argv.indexOf('--review')+1]||0);
if(n){let s=7;const pick=[];const a=[...entries];while(pick.length<n&&a.length){s=(s*1103515245+12345)&0x7fffffff;pick.push(a.splice(s%a.length,1)[0]);}for(const e of pick)console.log(`[${e.key}] ${e.ref} ${e.origin.join('/')||'-'} | ${e.text.slice(0,200)}`);}
