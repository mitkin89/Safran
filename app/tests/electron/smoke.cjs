'use strict';
// Echte Electron-Darstellung mit Produktions-HTML, -Skripten und -Preload.
// Öffentliche Testtexte, isoliertes Profil, keine Netzwerkzugriffe und keine Nutzerdaten.
const {app,BrowserWindow,ipcMain,session}=require('electron');
const fs=require('fs'),fsp=require('fs/promises'),os=require('os'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'safran-ui-'));
app.setPath('userData',profile);
// Erst nach der Profilbereinigung mit dem tatsächlichen Testergebnis beenden.
app.on('window-all-closed',()=>{});
const manifest=require(path.join(root,'bundled/manifest.json'));
// Historical comparison scenarios explicitly load tool fixtures outside the shipped catalog.
const reference=require('../../tools/kaufmann/reference/manifest.json');
const docs=new Map();let oldTranslation=false,outlines=false,win;
const hash=text=>crypto.createHash('sha256').update(JSON.stringify(text)).digest('hex');
function add(book,kind,pattern,catalog=manifest){const item=catalog.items.find(e=>e.title===book&&e.kind===kind&&pattern.test(e.versionTitle));assert(item);const doc=JSON.parse(fs.readFileSync(path.join(root,catalog===reference?'tools/kaufmann/reference':'bundled',item.rel)));const entry={...item,own:false,bytes:Buffer.byteLength(JSON.stringify(doc))};docs.set(entry.rel,{...doc,entry,textHash:hash(doc.text)});}
if(process.env.SAFRAN_SMOKE_MACCABEES==='1'||process.env.SAFRAN_SMOKE_MACC_ALIGNMENT==='1'){
 for(const e of manifest.items.filter(e=>require('../../library-works').canonicalTitle(e.title).startsWith('Makkabäer ')))add(e.title,e.kind,new RegExp(e.versionTitle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 const base=[...docs.values()].find(d=>d.entry.title==='The Book of Maccabees I');
 for(const title of ['The Book of Maccabees I','The Book of Maccabees I (Kahana Translation)']){const rel='fixture/'+title+'/he.json',entry={...base.entry,title,rel,kind:'he',language:'Hebrew',versionTitle:'merged'},he=title===base.entry.title?require('../fixtures/maccabees-i-he.json'):process.env.SAFRAN_KAHANA_SOURCE?{text:JSON.parse(fs.readFileSync(process.env.SAFRAN_KAHANA_SOURCE,'utf8')).he}:{text:[['טקסט לבדיקה']]};docs.set(rel,{...base,...he,entry,versionTitle:'merged',textHash:hash(he.text)});}
 const h=require('../fixtures/maccabees-ii-he.json'),baseII=[...docs.values()].find(d=>d.entry.title===h.title);
 const rel='fixture/maccabees-ii/he.json',entry={...baseII.entry,title:h.title,rel,kind:'he',language:'Hebrew',versionTitle:'merged'};docs.set(rel,{...h,sectionNames:['Chapter','Verse'],entry,versionTitle:'merged',textHash:hash(h.text)});
}
// English editions belong only to the dedicated alignment regression scenario.
if(process.env.SAFRAN_SMOKE_MACC_ALIGNMENT==='1'){
 for(const slug of ['i','ii','kahana-i']){
  const d=require('../fixtures/maccabees-'+slug+'-en.json'),rel='fixture/maccabees-'+slug+'/en.json';
  const base=[...docs.values()].find(v=>v.entry.title===d.title),entry={...base.entry,title:d.title,rel,kind:'en',language:'English',versionTitle:'merged'};
  docs.set(rel,{...d,entry,textHash:hash(d.text)});
 }
}
if(process.env.SAFRAN_SMOKE_MISHNAH_GERMAN==='1'){const scope=require('../fixtures/mishnah-german-sedarim.cjs')[process.env.SAFRAN_SMOKE_MISHNAH_GERMAN_SEDER||1];for(const title of new Set(['Mishnah Berakhot','Mishnah Peah',...scope.titles]))for(const kind of ['he','de'])for(const e of manifest.items.filter(e=>e.title===title&&e.kind===kind))add(title,kind,new RegExp(e.versionTitle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));}
if(process.env.SAFRAN_SMOKE_MISHNAH_CORPUS==='1'){for(const e of reference.items.filter(e=>e.versionTitle==="Mishnah based on the Kaufmann manuscript, edited by Dan Be'eri"))add(e.title,'he',/^Mishnah based on/,reference);}
if(process.env.SAFRAN_SMOKE_MISHNAH_ZERAIM==='1'){for(const title of require('../../mishnah-morph').titles)add(title,'he',/^Mishnah based on/,reference);}
if(process.env.SAFRAN_SMOKE_KAUFMANN_BERAKHOT==='1'||process.env.SAFRAN_SMOKE_KAUFMANN_IMAGES==='1'){add('Mishnah Berakhot','he',/^Kaufmann A50 \(Digital Mishnah\), vocalized after/,reference);add('Mishnah Berakhot','he',/^Mishnah based on/,reference);}
if(process.env.SAFRAN_SMOKE_KAUFMANN_ACCORDANCE==='1'){add('Mishnah Berakhot','he',/^Kaufmann A50 \(Digital Mishnah\), provisional Accordance pointing$/);add('Mishnah Berakhot','he',/^Kaufmann A50 \(Digital Mishnah\), vocalized after/,reference);add('Mishnah Berakhot','he',/^Mishnah based on/,reference);}
if(process.env.SAFRAN_SMOKE_KAUFMANN_ZERAIM_ACCORDANCE==='1'){const ctx={window:{}};require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'mishnah-accordance-catalog.js'),'utf8'),ctx);for(const title of Object.keys(ctx.window.MISHNAH_ACCORDANCE_CATALOG).filter(t=>t!=='Mishnah Berakhot')){add(title,'he',/^Kaufmann A50 \(Digital Mishnah\), provisional Accordance pointing$/);if(reference.items.some(e=>e.title===title&&/^Mishnah based on/.test(e.versionTitle)))add(title,'he',/^Mishnah based on/,reference);}}
if(process.env.SAFRAN_SMOKE_ACCORDANCE_CARDS==='1'){for(const b of require('../../tools/mishnah-morph/accordance-card-transfer-audit.json').books)add(b.title,'he',b.seder==='kodashim'?/diplomatic scaffold$/:/provisional Accordance pointing$/);}
if(process.env.SAFRAN_SMOKE_KODASHIM==='1'){for(const title of Object.keys(require('../../mishnah-kaufmann-kodashim-catalog')))add(title,'he',/diplomatic scaffold$/);}
if(process.env.SAFRAN_SMOKE_TOSEFTA==='1'){add('Mishnah Shabbat','he',/pointing read from the manuscript images/);add('Tosefta Shabbat (Lieberman)','he',/^Codex Vienna/);}
if(process.env.SAFRAN_SMOKE_MISHNAH_MORPH==='1'){add('Mishnah Berakhot','he',/^Mishnah based on/,reference);add('Mishnah Berakhot','de',/Goldschmidt/);}
if(process.env.SAFRAN_SMOKE_KAUFMANN==='1'){
 for(const e of reference.items.filter(e=>e.versionTitle==="Mishnah based on the Kaufmann manuscript, edited by Dan Be'eri"))add(e.title,'he',/^Mishnah based on/,reference);
 add('Mishnah Berakhot','de',/Goldschmidt/);
}
if(process.env.SAFRAN_SMOKE_BIBLE_DEFAULTS==='1'){add('Genesis','de',/Philippson/);add('Exodus','de',/Philippson/);add('Genesis','he',/^Aleppo/);add('Genesis','other',/^Septuaginta/);add('Psalms','he',/^Westminster/);add('Psalms','de',/Zunz/);add('Psalms','de',/Philippson/);}
if(process.env.SAFRAN_SMOKE_DICT_CARDS==='1')add('Genesis','other',/^ETCBC Peshitta/);
if(process.env.SAFRAN_SMOKE_WITNESS_REN==='1'){add('Genesis','other',/^ETCBC Peshitta/);add('Exodus','other',/^Targum Onkelos/);}
if(process.env.SAFRAN_SMOKE_ANET==='1')add('II Kings','he',/^Westminster/);
if(process.env.SAFRAN_SMOKE_README_SHOTS==='1'){add('II Kings','he',/^Westminster/);add('II Kings','de',/Zunz/);add('Joshua','he',/^Westminster/);add('Joshua','de',/Zunz/);add('Deuteronomy','he',/^Westminster/);add('Deuteronomy','de',/Zunz/);}
if(process.env.SAFRAN_SMOKE_MEKHILTA==='1'){ // hebräischer Text aus den Wortdaten; mit SAFRAN_MEKHILTA_HE die echte Sefaria-Datei samt Fußnoten
 const T='Mekhilta DeRabbi Yishmael';add(T,'de',/Winter/);const base=[...docs.values()].find(d=>d.entry.title===T),V=require('../../bavli-il-view.js'),ctx={window:{}};
 for(const t of V.mekhilta)require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'mekhilta-wuensche',V.file(t)+'.js'),'utf8'),ctx);
 const real=process.env.SAFRAN_MEKHILTA_HE&&JSON.parse(fs.readFileSync(process.env.SAFRAN_MEKHILTA_HE,'utf8'));
 const text=real?real.text:Object.fromEntries(V.mekhilta.map(t=>['Tractate '+t,Object.values(ctx.window.WUENSCHE_IL[V.file(t)].pages).map(c=>c.map(([h])=>h))])),rel='fixture/mekhilta/he.json';
 docs.set(rel,{...base,...(real||{}),text,entry:{...base.entry,rel,kind:'he',language:'Hebrew',versionTitle:'merged'},versionTitle:'merged',textHash:hash(text)});
}
if(process.env.SAFRAN_SMOKE_MIDRASH){ // Titel, z. B. „Shemot Rabbah“; wie oben; mit SAFRAN_MIDRASH_HE die echte Sefaria-Datei
 const T=process.env.SAFRAN_SMOKE_MIDRASH;add(T,'de',/W(ü|u\u0308)nsche/);const base=[...docs.values()].find(d=>d.entry.title===T),ctx={window:{}},text=[],start=require('../../bavli-il-view.js').file(T)+'_';
 for(const f of fs.readdirSync(path.join(root,'midrasch-wuensche')).filter(f=>f.startsWith(start)))require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'midrasch-wuensche',f),'utf8'),ctx);
 for(const d of Object.values(ctx.window.WUENSCHE_IL))for(const [c,rows]of Object.entries(d.pages))text[c-1]=rows.map(([h])=>h);
 const real=process.env.SAFRAN_MIDRASH_HE&&JSON.parse(fs.readFileSync(process.env.SAFRAN_MIDRASH_HE,'utf8')),t=real?real.text:text,rel='fixture/midrash/he.json';process.env.SAFRAN_MIDRASH_CHAPTERS=String(t.length);
 docs.set(rel,{...base,...(real||{}),text:t,entry:{...base.entry,rel,kind:'he',language:'Hebrew',versionTitle:'merged'},versionTitle:'merged',textHash:hash(t)});
}
if(process.env.SAFRAN_SMOKE_INSCRIPTIONS==='1'){add('Mishnah Sukkah','he',/Kaufmann/);add('The Antiquities of the Jews','de',/Clementz/);}
add('Genesis','he',/^Westminster/);add('Isaiah','he',/^Westminster/);add('Genesis','de',/Zunz/);add('Exodus','de',/Zunz/);add('Exodus','he',/^Westminster/);
if(process.env.SAFRAN_SMOKE_NOTES_WORKSPACE==='1')add('Job','he',/^Westminster/);
if(process.env.SAFRAN_SMOKE_PSALMNOTES==='1')add('Psalms','he',/^Westminster/);
if(process.env.SAFRAN_SMOKE_CONCORDANCE==='1')add('Genesis','other',/^Septuaginta \(CATSS\)/);
if(process.env.SAFRAN_SMOKE_CONCORDANCE==='1'||process.env.SAFRAN_SMOKE_TCSEARCH==='1'||process.env.SAFRAN_SMOKE_PESHITTA_STATUS==='1')add('Genesis','other',/^ETCBC Peshitta/);
if(process.env.SAFRAN_SMOKE_CONCORDANCE==='1'||process.env.SAFRAN_SMOKE_PESHITTA_STATUS==='1')add('Ruth','other',/^ETCBC Peshitta/);
if(process.env.SAFRAN_SMOKE_MASORA_L==='1'){add('Isaiah','he',/^Westminster/);add('Isaiah','de',/Zunz/);add('Jeremiah','he',/^Westminster/);add('Jeremiah','de',/Zunz/);add('Ezekiel','he',/^Westminster/);add('Ezekiel','de',/Zunz/);add('Jonah','he',/^Westminster/);add('Jonah','de',/Zunz/);add('Joshua','he',/^Westminster/);add('Joshua','de',/Zunz/);add('Judges','he',/^Westminster/);add('Judges','de',/Zunz/);add('II Samuel','he',/^Westminster/);add('II Samuel','de',/Zunz/);add('II Kings','he',/^Westminster/);add('II Kings','de',/Zunz/);}
if(process.env.SAFRAN_SMOKE_MASORA==='1'){add('Psalms','he',/^Westminster/);add('Job','he',/^Westminster/);add('II Samuel','he',/^Westminster/);}
if(process.env.SAFRAN_SMOKE_FIELD_SIGLA==='1')add('Ezekiel','he',/^Westminster/);
if(process.env.SAFRAN_SMOKE_PSAPP==='1'){add('Ezekiel','he',/^Westminster/);add('Ezekiel','other',/^ETCBC Peshitta/);}
if(process.env.SAFRAN_SMOKE_VERSION_SESSION==='1'){
 add('Genesis','de',/Philippson/);add('Genesis','other',/^Septuaginta \(CATSS\)/);add('Genesis','other',/^ETCBC Peshitta/);
}
if(process.env.SAFRAN_SMOKE_CORPUS_CARDS==='1'){
 for(const e of manifest.items.filter(e=>/Open Greek Corpus|Samaritanischer Pentateuch|ETCBC Peshitta|ETCBC-CACCHT|Targum|Septuaginta|Westminster/.test(e.versionTitle)||e.versionTitle==="Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images")){
  const doc=JSON.parse(fs.readFileSync(path.join(root,'bundled',e.rel)));docs.set(e.rel,{...doc,entry:e,textHash:hash(doc.text)});
 }
}
const raw=require(path.join(root,'tools/bavli/berakhot/source.json'));
const bavli={title:'Berakhot',heTitle:'ברכות',language:'Hebrew',versionTitle:raw.versionTitle,sectionNames:['Daf','Line'],text:[[],[],...Object.values(raw.pages)]};
const be={rel:'fixture/Berakhot/he.json',title:bavli.title,heTitle:bavli.heTitle,language:bavli.language,versionTitle:bavli.versionTitle,kind:'he',categories:['Talmud','Bavli','Seder Zeraim'],bytes:100000};docs.set(be.rel,{...bavli,entry:be,textHash:hash(bavli.text)});
const BHSA = require('../../bhsa-index');
const handlers={
 'off:state':()=>({dir:profile,stats:{files:docs.size,titles:2,bytes:100000},catalog:null}),
 'off:library':()=>[...docs.values()].map(d=>d.entry),
 'off:read':(_e,rel)=>{const doc=structuredClone(docs.get(rel));if(!doc)throw Error(rel);if(oldTranslation&&doc.entry.title==='Genesis'&&doc.entry.kind==='de'){doc.text[0][0]+=' [abweichende Fassung]';doc.textHash=hash(doc.text);}return doc;},
 'off:bhsaStatus':async()=>{
   const {aligned,total}=await BHSA.readBundled();
   return {ready:true,aligned,total};
 },
 'off:wordSyntax':async(_e,book,verse,position)=>{
   const macula=require('../../tanakh-syntax').wordRoles(book,verse,position);
   const bhsa=BHSA.wordContext(await BHSA.readBundled(),book,verse,position);
   return bhsa?{...macula,signature:bhsa.signature,bhsa}:macula;
 },
 'off:summary':()=>[], 'notes:list':()=>[], 'dict:list':()=>({list:[]}), 'dict:suggest':()=>({list:[]}), 'dict:syriacMentions':()=>({results:[]}),
 'interlinear:read':()=>({data:{},renderings:null}), 'links:status':()=>({ready:false,complete:false,done:[],total:0}), 'topics:status':()=>({ready:false}), 'topics:find':(_e,q,o)=>require(path.join(root,'topics')).findTopics([{s:'shabbat',en:'Shabbat',de:'Schabbat',he:'שבת',n:710}],typeof _e==='string'?_e:q,typeof _e==='string'?q:o),
 'links:section':()=>[], 'links:texts':(_e,refs)=>{
   if(process.env.SAFRAN_SMOKE_WITNESS_REN!=='1'&&process.env.SAFRAN_SMOKE_CORPUS_CARDS!=='1')return {};
   const links=require(path.join(root,'links')),result={};
   for(const ref of refs){const {book,tail}=links.splitRef(ref),doc=[...docs.values()].find(d=>d.entry.title===book&&d.entry.kind==='he'&&/^Westminster/.test(d.versionTitle));if(doc)result[ref]={versionTitle:doc.versionTitle,items:links.resolveText(doc,tail)};}
   return result;
 }, 'links:preview':async(_e,ref,langs,pick,pref)=>{
   if(process.env.SAFRAN_SMOKE_WITNESS_REN==='1'||process.env.SAFRAN_SMOKE_DICT_CARDS==='1'||process.env.SAFRAN_SMOKE_CORPUS_CARDS==='1'||process.env.SAFRAN_SMOKE_TOSEFTA==='1')return require('../production-preview-handler.cjs')({getLibrary:async()=>({list:()=>[...docs.values()].map(d=>d.entry),read:async rel=>docs.get(rel)})})(_e,ref,langs,pick,pref);
   if(process.env.SAFRAN_SMOKE_MASORA!=='1'&&process.env.SAFRAN_SMOKE_MASORA_L!=='1')return {missing:true};const links=require(path.join(root,'links')),parsed=links.splitRef(ref),doc=[...docs.values()].find(d=>d.entry.title===parsed.book&&d.entry.kind==='he');return doc?{parts:[{he:true,versionTitle:doc.entry.versionTitle,items:links.resolveText(doc,parsed.tail)}]}:{missing:true};}, 'topics:section':()=>[],
 'links:versification':()=>require(path.join(root,'bundled/versification.json')),
 'links:mishnahTalmud':()=>require(path.join(root,'bundled/mishnah_talmud.json')),
 'outline:get':(_e,book)=>outlines?require(path.join(root,'outline-store')).getOutline([path.join(root,'outlines')],book):null,'dict:cites':()=>({list:[]}), 'audio:index':()=>({dir:'',files:[]}), 'audio:list':()=>({items:[]}),
 'app:calendar':()=>({today:'2026-11-17',items:[]}), 'app:checkUpdate':()=>({current:'2.5.0'}),
 'app:setLang':()=>true,'app:setTheme':()=>true,'app:startupLog':()=>true,
};
if(process.env.SAFRAN_SMOKE_MAP==='1')handlers['outline:get']=(_e,book)=>require(path.join(root,'outline-store')).getOutline([path.join(root,'outlines')],book); // Ereignisse im Ortsfenster kommen aus der Gliederung
if(process.env.SAFRAN_SMOKE_VERSE_TOOLS==='1'){handlers['links:status']=()=>({ready:true,complete:true,done:[],total:2});handlers['links:section']=()=>[{v1:1,v2:1,cat:'tanakh',type:'quotation',other:'Exodus 1:1'},{v1:2,v2:2,cat:'tanakh',type:'quotation',other:'Exodus 1:2'}];}
if(process.env.SAFRAN_SMOKE_LINK_SEARCH==='1'){const {LinkStore}=require('../../links');const store=new LinkStore(path.join(profile,'lk'),null);handlers['links:texts']=(_e,refs)=>Object.fromEntries(refs.map(r=>[r,{items:['<b>Text</b> zu '+r]}]));handlers['links:search']=async(_e,o)=>({links:await store.search(o),dict:{rows:[],total:0}});}
const readerExtras=require('./reader-extras.cjs')({profile,handlers});
for(const [channel,fn]of Object.entries(handlers))ipcMain.handle(channel,fn);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function js(code){try{return await win.webContents.executeJavaScript(code,true);}catch(err){throw new Error('Renderer evaluation failed: '+code,{cause:err});}}
async function waitFor(expression,label){const until=Date.now()+20000;while(Date.now()<until){if(await js(`Boolean(${expression})`))return;await pause(50);}throw Error('Zeitüberschreitung: '+label+'\n'+await js("document.querySelector('#rOut').textContent.slice(0,500)"));}
// Neuer Darstellungsprozess: der lange Durchlauf öffnet fast alle Datensätze und sammelte sonst rund 6 GB an
let renewing=false;
async function fresh(){
 renewing=true;const within=(p,ms)=>Promise.race([p.then(()=>true),pause(ms).then(()=>false)]);
 const gone=new Promise(r=>win.webContents.once('render-process-gone',r));win.webContents.forcefullyCrashRenderer();await within(gone,60000); // erst neu laden, wenn der alte Prozess wirklich beendet ist
 for(let n=0;;n++){const done=new Promise(r=>win.webContents.once('did-finish-load',r));win.webContents.reload();if(await within(done,45000))break;if(n>1)throw Error('Neuer Darstellungsprozess lädt nicht');}
 renewing=false;await waitFor("document.querySelector('#tree .lib-item')&&document.querySelector('#rOut .row[data-l]')",'Neuer Darstellungsprozess');
}
async function book(title,prefix='document'){await js(`{const d=${prefix};d.querySelectorAll('dialog[open]').forEach(n=>n.close());const a=[...d.querySelectorAll('#tree .lib-item')].find(a=>a.dataset.key.endsWith('¦'+${JSON.stringify(title)}));if(!a)throw Error('Buch fehlt');a.click();}`);}
// Obergrenze: bleibt etwas hängen, endet der Test mit einer Meldung statt nach Stunden
setTimeout(()=>{console.error('Error: Klicktest nach 25 Minuten abgebrochen');app.exit(1);},25*60000).unref?.();
(async()=>{
 await app.whenReady();app.dock?.hide();session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_details,cb)=>cb({cancel:true}));
 const libraryFlows=await require('./library-flows.cjs')({profile,docs,handlers});
 const dictionaryFlows=await require(process.env.SAFRAN_SMOKE_GREEK_ABBR==='1'?'./greek-abbreviations-flows.cjs':'./dictionary-flows.cjs')({profile});
 const researchFlows=await require('./research-flows.cjs')({profile,docs,handlers});
 win=new BrowserWindow({show:false,width:1250,height:900,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,nodeIntegrationInSubFrames:true,sandbox:false}});
 const errors=[];win.webContents.on('console-message',event=>{if(event.level==='error'){errors.push(event.message);console.error('Renderer:',event.message)}});
 win.webContents.on('render-process-gone',(_e,d)=>{if(renewing)return;console.error(d);app.exit(1)});
 const expectedTitles=require('../../library-works').groupEntries([...docs.values()].map(doc=>doc.entry)).length;
 await win.loadFile(path.join(root,'library.html'));await waitFor(`document.querySelectorAll('#tree .lib-item').length===${expectedTitles}`,'Start');
 await book('Genesis');await waitFor("document.querySelector('#rOut .w')",'Genesis');
 if(process.env.SAFRAN_SMOKE_LINK_SEARCH==='1'){await require('./link-search-flows.cjs')({win,js,waitFor});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_UNIFIED_SEARCH==='1'){
  await require('./unified-search-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_VERSION_SESSION==='1'){
  await require('./version-session-flows.cjs')({js,waitFor,book,restart:async()=>{
   await new Promise(resolve=>{win.once('closed',resolve);win.close();});
   win=new BrowserWindow({show:false,width:1250,height:900,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,nodeIntegrationInSubFrames:true,sandbox:false}});
   await win.loadFile(path.join(root,'library.html'));
   await waitFor("document.querySelector('#tree .lib-item')",'Sitzung nach Fensterschließen');
  }});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_TOSEFTA==='1'){await require('./tosefta-jump-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MEKHILTA==='1'||process.env.SAFRAN_SMOKE_MIDRASH){await require('./mekhilta-interlinear-flows.cjs')({win,js,waitFor,book,...(process.env.SAFRAN_SMOKE_MIDRASH?{title:process.env.SAFRAN_SMOKE_MIDRASH,chapters:Number(process.env.SAFRAN_MIDRASH_CHAPTERS),key:'midrashInterlinear'}:{})});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_INSCRIPTIONS==='1'){await require('./inscription-source-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 // README-Bilder (nicht Teil der Checks): SAFRAN_SMOKE_README_SHOTS=1, Zielordner SAFRAN_SHOTS_DIR, Sprache SAFRAN_SHOTS_LANG
 if(process.env.SAFRAN_SMOKE_README_SHOTS==='1'){await require('./readme-screenshots.cjs')({win,js,waitFor,book});win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_ANET==='1'){await require('./anet-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_CORPUS_CARDS==='1'){await require('./corpus-word-cards-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_DICT_CARDS==='1'){await require('./dictionary-cards-flows.cjs')({win,js,waitFor});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_WITNESS_REN==='1'){await require('./witness-renderings-flows.cjs')({win,js,waitFor});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MACC_ALIGNMENT==='1'){await require('./maccabees-alignment-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MACCABEES==='1'){await require('./maccabees-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_NOTES_WORKSPACE==='1'){await require('./notes-workspace-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_RESEARCH==='1'||process.env.SAFRAN_SMOKE_RESEARCH_WITNESSES==='1'){await researchFlows({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_FIELD_SIGLA==='1'){await require('./field-sigla-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_PESHITTA_STATUS==='1'){
  await require('./peshitta-status-flows.cjs')({win,js,waitFor});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_EXAMPLES==='1'){await require('./syntax-examples-flows.cjs')({js,waitFor,win});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_GENNOTES==='1'){await require('./genesis-explanations-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_PSALMNOTES==='1'){await require('./psalm-explanations-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_HXEXPL==='1'){await require('./hexapla-explanations-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_PSAPP==='1'){await require('./peshitta-apparatus-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_SEARCH==='1'){await js("document.querySelector('#splitBtn').click()");await waitFor("document.querySelector('#pane2')?.contentDocument?.querySelector('#sGo')",'Suchmaske im zweiten Fenster');await libraryFlows({js,waitFor});await require('./syntax-flows.cjs')({js,waitFor});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_OUTLINES==='1'){
  await require('./outline-search-flows.cjs')({js,waitFor,book});
  await readerExtras({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_SYNTAX==='1'){await require('./syntax-flows.cjs')({js,waitFor});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}

 if(process.env.SAFRAN_SMOKE_QUMRAN_ALL==='1'){await require('./qumran-all-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_DICT==='1'||process.env.SAFRAN_SMOKE_GREEK_ABBR==='1'){await waitFor('window.OSHB_LEMMAS','Lemmaindex für den isolierten Wörterbuchtest');await dictionaryFlows({js,waitFor});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_WORD_DBL==='1'){await require('./word-double-click-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_VERSE_TOOLS==='1'){await require('./verse-tools-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_BIBLE_DEFAULTS==='1'){await require('./bible-defaults-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_VERSIONS==='1'){
  await require('./version-menu-flows.cjs')({docs,win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_MASORA_CONTROLS==='1'){await require('./masora-controls-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MASORA_L==='1'){await require('./masora-leningradensis-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MASORA==='1'){
  await require('./masora-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_DUAL_DOCK==='1'){await require('./dual-dock-flows.cjs')({win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_DOCK==='1'){
  await require('./dock-tabs-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_STUDY==='1'){
  await require('./study-tools-flows.cjs')({win,js,waitFor});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_PLACECARD==='1'){
  await require('./place-card-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_THINGS==='1'){
  await require(process.env.SAFRAN_TH_SHOT||'./things-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_PERSONS==='1'){
  await require('./persons-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_REFERENTS==='1'){
  await require('./referents-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_JUMP==='1'){
  await require('./jump-field-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_MAP==='1'){
  await require('./map-navigation-flows.cjs')({win,js,waitFor});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_ALEPPO_IL==='1'){
  await require('./aleppo-interlinear-flows.cjs')({docs,win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_PESHITTA==='1'){
  await require('./peshitta-flows.cjs')({profile,docs,win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_GREEK==='1'){
  await require('./greek-corpus-flows.cjs')({docs,win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_STATS==='1'){
  await require('./passage-statistics-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_MISHNAH_GERMAN==='1'){await require('./mishnah-german-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MISHNAH_CORPUS==='1'){await require('./mishnah-corpus-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MISHNAH_ZERAIM==='1'){await require('./mishnah-zeraim-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_ACCORDANCE_CARDS==='1'){await require('./accordance-card-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_KODASHIM==='1'){await require('./kodashim-kaufmann-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_KAUFMANN_ZERAIM_ACCORDANCE==='1'){await require('./kaufmann-zeraim-accordance-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_KAUFMANN_ACCORDANCE==='1'){await require('./kaufmann-accordance-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_KAUFMANN_IMAGES==='1'){await require('./kaufmann-image-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_KAUFMANN_BERAKHOT==='1'){await require('./kaufmann-berakhot-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MISHNAH_MORPH==='1'){await require('./mishnah-morph-flows.cjs')({docs,win,js,waitFor,book,dictionaryRequests:dictionaryFlows.requests});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_KAUFMANN==='1'){
  await require('./kaufmann-flows.cjs')({docs,win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_MISHNAH==='1'){
  await js("localStorage.setItem('uiLang','en')");
  await require('./mishnah-textcrit-flows.cjs')({docs,win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_CONCORDANCE==='1'){
  await require('./outline-search-flows.cjs')({js,waitFor,book});
 await require('./concordance-flows.cjs')({win,js,waitFor});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_TOV==='1'){await js("for(const id of ['tcDss','tcKen','tcPs','tcHex','tcMa']){document.getElementById(id).checked=false;document.getElementById(id).dispatchEvent(new Event('change',{bubbles:true}));}");await require('./tov-flows.cjs')({docs,win,js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_LZ==='1'){
  await require('./textcrit-summary-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_TOVDETAIL==='1'){await require('./tov-details-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_MASEARCH==='1'){await require('./aleppo-search-flows.cjs')({js,waitFor,book});assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;}
 if(process.env.SAFRAN_SMOKE_TCSEARCH==='1'){
  await js("localStorage.setItem('uiLang','en')");await win.reload();await waitFor("document.documentElement.lang==='en'&&document.querySelector('#tree .lib-item')",'Englische Oberfläche');
  await require('./textcrit-search-flows.cjs')({js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 if(process.env.SAFRAN_SMOKE_APPARATUS==='1'){
  await require('./taamim-flows.cjs')({win,js,waitFor,book});
  await require('./textcrit-english-flows.cjs')({win,js,waitFor,book});
  assert.deepEqual(errors,[]);win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);return;
 }
 await js("document.querySelector('#rOut .w').click()");await waitFor("document.querySelector('#wpop .wseg')",'Tanach-Morphologie');await js("document.querySelector('#wpop .wx').click()");
 await js("document.querySelector('#ilBtn').click()");await waitFor("document.querySelector('#ilPop input[value=Zunz]')",'Interlinear-Auswahl');
 await js("{const c=document.querySelector('#ilPop input[value=Zunz]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#ilBtn').click();}");
 await waitFor("document.querySelector('#rOut .ilt[data-tr=Zunz]')",'Gebundener Zunz-Text');
 console.log('Electron: Tanach-Klick und geprüfter Interlinear-Quellstand bestanden.');
 await require('./interlinear-flows.cjs')({js,waitFor});
 await require('./word-double-click-flows.cjs')({js,waitFor,book});
 oldTranslation=true;await win.reload();await waitFor("document.querySelector('#rOut .il-source-warning')",'Abweichende beibehaltene Fassung');
 assert(await js("document.querySelector('#rOut').textContent.includes('[abweichende Fassung]')"));assert.equal(await js("!!document.querySelector('#rOut .ilt[data-tr=Zunz]')"),false);
 console.log('Electron: Abweichende Textfassung bleibt sichtbar, fremde Wortzuordnung unterbleibt.');
 // Die Wörter sind über die gemeinsame Talmudkarte anklickbar; die eigene Morphologie zu 2a–10b liegt dort hinter einem Knopf.
 await book('Berakhot');await waitFor("document.querySelector('#rOut .mhw[data-bavli-anchor=\"2a:1/2\"]')",'Berachot-Wortmarkierungen');await waitFor("document.querySelector('#rOut .gil-goldschmidt .gil-piece')",'Goldschmidt unter den Wörtern');
 await js("document.querySelector('#rOut .mhw[data-bavli-anchor=\"2a:1/2\"]').click()");await waitFor("document.querySelector('#mishnahMorphPopup .mhm-actions')",'Talmud-Wortkarte');
 await js("[...document.querySelectorAll('#mishnahMorphPopup .mhm-actions button')].find(b=>/Eigene Morphologie/.test(b.textContent)).click()");await waitFor("document.querySelector('#wpop .bvforms')",'Bavli-Morphologie');
 assert(await js("{const p=document.querySelector('#wpop'),r=p.getBoundingClientRect();r.width>0&&r.height>0&&!!document.elementFromPoint(r.left+10,r.top+10)?.closest('#wpop')}"));
 await js("document.querySelector('#wpop .bvforms').click()");await waitFor("document.querySelector('#bavliForms[open] [data-ref]')",'Belegte Formen');
 await js("document.querySelector('#bavliForms [data-ref]').click()");await waitFor("!document.querySelector('#bavliForms[open]')&&document.querySelector('#rOut .mhw')",'Rückkehr zur Stelle');
 console.log('Electron: Bavli-Klick, Wortkarte, eigene Morphologie, Formen und Stellensprung bestanden.');
 await js("document.querySelector('#splitBtn').click()");await waitFor("document.querySelector('#pane2')?.contentDocument?.querySelectorAll('#tree .lib-item').length===4",'Zweites Lesefenster');
 await book('Berakhot',"document.querySelector('#pane2').contentDocument");await waitFor("document.querySelector('#pane2').contentDocument.querySelector('#rOut .mhw[data-bavli-anchor]')",'Berachot im zweiten Fenster');
 await js("document.querySelector('#pane2').contentDocument.querySelectorAll('#rOut .mhw')[1].click()");await waitFor("document.querySelector('#pane2').contentDocument.querySelector('#mishnahMorphPopup .mhm-actions')",'Wortkarte im zweiten Fenster');
 console.log('Electron: Zweites Lesefenster mit eigenständiger Wortkarte bestanden.');
 await libraryFlows({js,waitFor});
 await require('./syntax-flows.cjs')({js,waitFor});
 await require('./concordance-flows.cjs')({win,js,waitFor});
 await dictionaryFlows({js,waitFor});
 await require('./comment-flows.cjs')({docs,win,js,waitFor,book});
 await require('./display-flows.cjs')({win,js,waitFor,book});
 await require('./tab-flows.cjs')({win,js,waitFor,book});
 oldTranslation=false;await book('Genesis');
 await require('./export-flows.cjs')({profile,docs,win,js,waitFor,book});
 await readerExtras({win,js,waitFor,book});
 await fresh();await require('./samaritan-flows.cjs')({docs,win,js,waitFor,book});
 await require('./textcrit-flows.cjs')({win,js,waitFor,book});
 await require('./textcrit-header-flows.cjs')({win,js,waitFor,book});
 await require('./textcrit-summary-flows.cjs')({win,js,waitFor,book});
 await require('./tov-flows.cjs')({docs,win,js,waitFor,book});
 await fresh();await require('./qumran-apparatus-flows.cjs')({win,js,waitFor,book});
 await require('./kennicott-flows.cjs')({win,js,waitFor,book});
 await require('./qumran-all-flows.cjs')({docs,win,js,waitFor,book});
 await require('./kennicott-all-flows.cjs')({docs,win,js,waitFor,book});
  await require('./dock-tabs-flows.cjs')({win,js,waitFor,book});
 await require('./samaritan-interlinear-flows.cjs')({win,js,waitFor,book});
 await require('./taamim-flows.cjs')({win,js,waitFor,book});
 await require('./textcrit-english-flows.cjs')({win,js,waitFor,book});
 await fresh();await require('./passage-statistics-flows.cjs')({win,js,waitFor,book});
 await require('./mishnah-textcrit-flows.cjs')({docs,win,js,waitFor,book});
 assert.deepEqual(errors,[],'Keine unbehandelten Fehler im Renderer');
 await fresh();await require('./greek-corpus-flows.cjs')({docs,win,js,waitFor,book});
 assert.deepEqual(errors,[],'Keine unbehandelten Fehler nach griechischer Morphologie');
 await require('./peshitta-flows.cjs')({profile,docs,win,js,waitFor,book});
 assert.deepEqual(errors,[],'Keine unbehandelten Fehler nach Peschitta');
 await require('./jump-field-flows.cjs')({win,js,waitFor,book});
 await require('./referents-flows.cjs')({win,js,waitFor,book});
 await js("localStorage.setItem('uiLang','de')");await fresh();await require('./persons-flows.cjs')({win,js,waitFor,book});
 await require('./things-flows.cjs')({win,js,waitFor,book});
 await require('./place-card-flows.cjs')({win,js,waitFor,book});
 outlines=true;await fresh(); // Ereignisse im Ortsfenster kommen aus der Gliederung
 await require('./map-navigation-flows.cjs')({win,js,waitFor});
 assert.deepEqual(errors,[],'Keine unbehandelten Fehler nach Karten-Navigation');
 await require('./font-restart.cjs')();
 win.destroy();await fsp.rm(profile,{recursive:true,force:true});app.exit(0);
})().catch(async err=>{console.error(err);if(win&&!win.isDestroyed())win.destroy();await fsp.rm(profile,{recursive:true,force:true}).catch(()=>{});app.exit(1)});
