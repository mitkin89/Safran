'use strict';
// Berakhot: Kaufmann A50 (Digital Mishnah) with only those vowel signs that were decided at the manuscript images.
// Input:  kaufmann-image-pointing/decisions.json (letter-level decisions, reviewer and Claude)
// Output: bundled/own/Mishnah Berakhot/he/<VERSION>.json and its manifest entry.
// No reference edition (Accordance, Be'eri) supplies any vowel. Letters without a decision stay unpointed.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../..');
const VERSION='Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images';
const zlib=require('zlib');
// Tractates: Berakhot uses the edited Berakhot unit data; others are rebuilt from the TEI word locations of their Seder.
const TRACTATES={
  berakhot:{title:'Mishnah Berakhot',heTitle:'משנה ברכות',categories:['Mishnah','Seder Zeraim'],decisions:'kaufmann-image-pointing/decisions.json',units:root=>require(path.join(root,'mishnah-kaufmann-berakhot-data.js')).units},
};
// Further tractates of all six orders: text from the TEI word locations, Hebrew title and categories from the Be'eri entry.
const SEDER={'kaufmann-zeraim-word-locations.json.gz':['Mishnah Peah','Mishnah Demai','Mishnah Kilayim','Mishnah Sheviit','Mishnah Terumot','Mishnah Maasrot','Mishnah Maaser Sheni','Mishnah Challah','Mishnah Orlah','Mishnah Bikkurim'],
  'kaufmann-moed-word-locations.json.gz':['Mishnah Shabbat','Mishnah Eruvin','Mishnah Pesachim','Mishnah Yoma','Mishnah Shekalim','Mishnah Sukkah','Mishnah Beitzah','Mishnah Rosh Hashanah',"Mishnah Ta'anit",'Mishnah Megillah','Mishnah Chagigah','Mishnah Moed Katan'],
  'kaufmann-nashim-word-locations.json.gz':['Mishnah Yevamot','Mishnah Ketubot','Mishnah Nedarim','Mishnah Nazir','Mishnah Sotah','Mishnah Gittin','Mishnah Kiddushin'],
  'kaufmann-nezikin-word-locations.json.gz':['Mishnah Bava Kamma','Mishnah Bava Metzia','Mishnah Bava Batra','Mishnah Sanhedrin','Mishnah Makkot','Mishnah Shevuot','Mishnah Eduyot','Mishnah Avodah Zarah','Pirkei Avot','Mishnah Horayot'],
  'kaufmann-kodashim-tahorot-word-locations.json.gz':['Mishnah Zevachim','Mishnah Menachot','Mishnah Chullin','Mishnah Bekhorot','Mishnah Arakhin','Mishnah Temurah','Mishnah Keritot','Mishnah Meilah','Mishnah Tamid','Mishnah Middot','Mishnah Kinnim','Mishnah Kelim','Mishnah Oholot','Mishnah Negaim','Mishnah Parah','Mishnah Tahorot','Mishnah Mikvaot','Mishnah Niddah','Mishnah Makhshirin','Mishnah Zavim','Mishnah Tevul Yom','Mishnah Yadayim','Mishnah Oktzin']};
const slug=t=>t.replace('Mishnah ','').toLowerCase().replace(/ /g,'-').replace(/'/g,'');
for(const[file,titles]of Object.entries(SEDER))for(const title of titles){
  const beeri=()=>JSON.parse(fs.readFileSync(path.join(ROOT,'bundled/manifest.json'),'utf8')).items.find(e=>e.title===title&&/^Mishnah based on the Kaufmann/.test(e.versionTitle));
  TRACTATES[slug(title)]={title,get heTitle(){return beeri()?.heTitle||title;},get categories(){return beeri()?.categories||['Mishnah'];},decisions:`kaufmann-image-pointing/${slug(title)}/decisions.json`,units:()=>wordUnits(file,title)};
}
function wordUnits(file,title){
  const W=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'sources',file)))).words,units={};
  for(const w of Object.values(W)){if(w.title!==title)continue;(units[w.ref]=units[w.ref]||[])[w.wordIndex]=w.originalWord;}
  const out={};
  for(const[ref,ws]of Object.entries(units)){let t='',words=[];ws.forEach((w,i)=>{if(i)t+=' ';words.push({originalWord:w,originalStart:t.length,originalEnd:t.length+w.length});t+=w;});out[ref]={originalOffsetText:t,words};}
  return out;
}
const MARK={dagesh:'ּ',shin:'ׁ',sin:'ׂ',none:''};
const SIGN={patah:'ַ',qamats:'ָ',tsere:'ֵ',segol:'ֶ',sheva:'ְ',hiriq:'ִ',holam:'ֹ',qubuts:'ֻ',hpatah:'ֲ',hsegol:'ֱ',hqamats:'ֳ',shureq:'ּ',none:''};
const sha=(b,a='sha256')=>crypto.createHash(a).update(b).digest('hex');
const isLetter=c=>c>='א'&&c<='ת';

function build({root=ROOT,tractate='berakhot'}={}){
  const T=TRACTATES[tractate];if(!T)throw new Error('Unknown tractate '+tractate);
  const TITLE=T.title,REL=`own/${TITLE}/he/${VERSION}.json`,DEC=path.join(__dirname,T.decisions);
  const D={units:T.units(root),source:tractate==='berakhot'?require(path.join(root,'mishnah-kaufmann-berakhot-data.js')).source:null};
  const input=JSON.parse(fs.readFileSync(DEC,'utf8'));
  const at=new Map();
  for(const d of input.decisions){
    if(!(d.vowel in SIGN))throw new Error('Unknown vowel '+d.vowel);
    const u=D.units[d.ref],w=u&&u.words[d.wordIndex];
    if(!w||w.originalWord!==d.originalWord)throw new Error('Stale decision '+d.reviewId);
    const key=d.ref+'/'+d.wordIndex+'/'+d.letterIndex;
    if(at.has(key))throw new Error('Duplicate decision '+key);
    at.set(key,d);
  }
  // Dagesh and shin/sin dots (marks.json, optional): letter + dagesh + dot, then the vowel.
  const MF=path.join(path.dirname(DEC),'marks.json'),marks=new Map(),markStats={dagesh:0,shin:0,sin:0,none:0};
  if(fs.existsSync(MF))for(const d of JSON.parse(fs.readFileSync(MF,'utf8')).marks){
    if(!(d.mark in MARK))throw new Error('Unknown mark '+d.mark);
    const u=D.units[d.ref],w=u&&u.words[d.wordIndex];
    if(!w||w.originalWord!==d.originalWord)throw new Error('Stale mark '+d.ref+' '+d.wordIndex);
    marks.set(d.ref+'/'+d.wordIndex+'/'+d.letterIndex,d);
  }
  const refs=Object.keys(D.units).sort((a,b)=>{const[x,y]=a.split(':').map(Number),[p,q]=b.split(':').map(Number);return x-p||y-q;});
  const text=[],stats={letters:0,decided:0,pointed:0,checkedNone:0,byReviewer:0,byClaude:0,byAuto:0,byRule:0,byModel:0,byTexts:0,wordsWithDecision:0};
  for(const ref of refs){
    const[c,m]=ref.split(':').map(Number),u=D.units[ref],src=u.originalOffsetText;
    let out='',pos=0;
    u.words.forEach((w,wi)=>{
      out+=src.slice(pos,w.originalStart);
      let li=0,word='',any=false;
      const seg=src.slice(w.originalStart,w.originalEnd);
      for(let ci=0;ci<seg.length;ci++){const ch=seg[ci];
        word+=ch;
        if(!isLetter(ch))continue;
        stats.letters++;
        // The transcription itself points a few (mostly foreign) words; its own marks stand, none are added.
        const own=/[\u05b0-\u05bc\u05c1\u05c2\u05c7]/.test(seg[ci+1]||'');
        const mk=own?null:marks.get(ref+'/'+wi+'/'+li),d=own?null:at.get(ref+'/'+wi+'/'+li);li++;
        if(mk){if(mk.letter&&mk.letter!==ch)throw new Error('Mark letter drift '+ref);markStats[mk.mark]++;if(mk.dagesh&&mk.mark!=='dagesh'){word+=MARK.dagesh;markStats.dagesh++;any=true;}if(MARK[mk.mark]){word+=MARK[mk.mark];any=true;}}
        if(!d)continue;
        if(d.letter&&d.letter!==ch)throw new Error('Letter drift '+d.reviewId);
        any=true;stats.decided++;stats[{reviewer:'byReviewer',claude:'byClaude',auto:'byAuto',rule:'byRule',model:'byModel',texts:'byTexts'}[d.decidedBy]]++;
        if(SIGN[d.vowel]){word+=SIGN[d.vowel];stats.pointed++;}else stats.checkedNone++;
      }
      if(any)stats.wordsWithDecision++;
      out+=word;pos=w.originalEnd;
    });
    out+=src.slice(pos);
    (text[c-1]=text[c-1]||[])[m-1]=out.replace(/\s+/g,' ').trim();
  }
  if(stats.decided!==at.size)throw new Error('Unused decisions: '+(at.size-stats.decided));
  const doc={
    language:'he',actualLanguage:'he',title:TITLE,heTitle:T.heTitle,versionTitle:VERSION,
    versionSource:'https://github.com/umd-mith/mishnah-data/blob/39389be30e93032d722e8dd3b7bcdfe15e76a421/mishnah/S07326.xml',
    license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
    attribution:'Kaufmann transcription: Digital Mishnah / Hayim Lapin and the Joseph and Rebecca Meyerhoff Center, CC BY 4.0. Vowel signs read from the Kaufmann A50 page images: decided letter by letter by Igor Mendel Itkin and Claude (AI), plus automatic readings (a letter classifier and line models trained in eScriptorium, one of them on lines where two comparison editions agree) accepted only where they agree with each other or with the comparison editions; where no image reading was taken, the vowel or dagesh on which two comparison editions agree (vowels confirmed at the page images in a blind sample, 152 of 153; dagesh confirmed at 8,966 of 8,970 letters the reviewer decided).',
    categories:T.categories,sectionNames:['Chapter','Mishnah'],direction:'rtl',isSource:true,isPrimary:false,
    pointingStatus:`Partial: ${stats.pointed} vowel signs, ${markStats.dagesh} dagesh and ${markStats.shin+markStats.sin} shin/sin dots on ${stats.letters} letters; undecided letters stay unpointed`,
    sourcePreservation:'Digital Mishnah characters unchanged; only decided vowel signs inserted; whitespace normalised',
    derivedFrom:{digitalMishnahSha256:D.source&&D.source.diplomaticSha256||null,decisionsSha256:sha(fs.readFileSync(DEC)),marksSha256:fs.existsSync(MF)?sha(fs.readFileSync(MF)):null,imageSource:'https://archive.org/details/Mishnah_Kaufman_ms'},
    pointingSummary:{...stats,marks:markStats},text};
  const bytes=JSON.stringify(doc,null,2)+'\n',target=path.join(root,'bundled',REL);
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
  const mf=path.join(root,'bundled/manifest.json'),manifest=JSON.parse(fs.readFileSync(mf,'utf8'));
  const entry={rel:REL,title:TITLE,heTitle:doc.heTitle,language:'Hebrew',versionTitle:VERSION,categories:doc.categories,kind:'he',hash:sha(bytes,'sha1')};
  const i=manifest.items.findIndex(e=>e.rel===REL);if(i<0)manifest.items.push(entry);else manifest.items[i]=entry;
  fs.writeFileSync(mf,JSON.stringify(manifest,null,1)+'\n');
  return stats;
}
if(require.main===module)console.log(JSON.stringify(build({tractate:process.argv[2]||'berakhot'})));
module.exports={build,VERSION,TRACTATES};
