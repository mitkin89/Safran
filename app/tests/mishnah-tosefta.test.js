'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..');
const ctx=()=>{const s={window:{}};for(const f of ['mishnah-textcrit-catalog.js','mishnah-tosefta-catalog.js'])vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),s);return s;};

test('Tosefta parallels cover the Digital Mishnah tractates with public-domain text only',()=>{
 const s=ctx(),cat=s.window.MISHNAH_TOSEFTA_CATALOG;
 assert.ok(Object.keys(cat).length>=55);assert.ok(!cat['Mishnah Berakhot'],'Berakhot keeps its reviewed pilot');
 let links=0,placed=0;for(const v of Object.values(cat)){links+=v.links;placed+=v.placed;}
 assert.ok(links>7000&&placed/links>0.95,`${placed}/${links}`);
 const pd=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'tools/mishnah/sources/tosefta-public-domain-all.json.gz'))));
 for(const v of Object.values(pd))assert.equal(v.license,'Public Domain');
 for(const [title,item]of Object.entries(cat)){vm.runInNewContext(fs.readFileSync(path.join(root,item.file),'utf8'),s);const b=s.window.MISHNAH_TOSEFTA_BOOKS[title];
  for(const t of Object.keys(b.reading))assert.equal(b.source.tosefta[t].license,'Public Domain');
  for(const r of b.records){assert.match(r.file,/^mtalignment-/);if(r.pd){assert.ok(r.pd.score>=0.5);for(const ref of r.pd.refs)assert.ok(b.reading[r.pd.title][ref],title+' '+ref);}}
 }
});

test('the reader shows the Tosefta parallel with the linked words highlighted',async()=>{
 const s=ctx();const item=s.window.MISHNAH_TEXTCRIT_CATALOG['Mishnah Shabbat'];
 vm.runInNewContext(fs.readFileSync(path.join(root,item.file),'utf8'),s);
 const loaded=[];const host={esc:t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),load:async(file,get)=>{loaded.push(file);if(/mishnah-tosefta\//.test(file))vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),s);return get();}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'library-mishnah-textcrit.js'),'utf8'),s);
 const ui=s.window.LibraryMishnahTextCrit.create(host);await ui.load('Mishnah Shabbat','tosefta');
 assert.ok(loaded.some(f=>f==='mishnah-tosefta/mishnah-shabbat.js'));
 const h=ui.render(5,['5:1'],['K'],'tosefta');
 assert.match(h,/Tosefta Shabbat 5:4/);assert.match(h,/<mark class="tc-tosefta-hit">הסוס<\/mark>/);assert.match(h,/Public Domain/);assert.match(h,/Projektzählung 4:4/);
});

test('with Lieberman in the reader’s library the parallel is shown there, without bundling its text',async()=>{
 const s=ctx();const item=s.window.MISHNAH_TEXTCRIT_CATALOG['Mishnah Shabbat'];
 vm.runInNewContext(fs.readFileSync(path.join(root,item.file),'utf8'),s);
 const asked=[];const text=[[],[],[],[null,null,null,'הסוס יוצא <i data-commentator="Variants"></i>בשיר וכל בעלי השיר יוצאין בשיר ונמשכין בשיר']];
 const host={esc:t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),load:async(file,get)=>{if(/mishnah-tosefta\//.test(file))vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),s);return get();},
  readText:async(title,prefer)=>{asked.push(title);return title==='Tosefta Shabbat (Lieberman)'&&prefer('The Tosefta according to to codex Vienna. Third Augmented Edition, JTS 2001')?{text,versionTitle:'The Tosefta according to to codex Vienna'}:null;}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'library-mishnah-textcrit.js'),'utf8'),s);
 const ui=s.window.LibraryMishnahTextCrit.create(host);await ui.load('Mishnah Shabbat','tosefta');
 assert.ok(asked.includes('Tosefta Shabbat (Lieberman)'));
 const h=ui.render(5,['5:1'],['K'],'tosefta');
 assert.match(h,/Tosefta Shabbat \(Lieberman\) 4:4/);assert.match(h,/<mark class="tc-tosefta-hit">הסוס<\/mark>/);assert.match(h,/aus deiner Bibliothek \(Sefaria\)/);
 const raw=fs.readFileSync(path.join(root,'mishnah-tosefta/mishnah-shabbat.js'),'utf8');assert.doesNotMatch(raw,/data-commentator/,"no Lieberman text in the bundle");
});

test('codex Vienna stands as its own version beside Sefaria’s and the parallels highlight its own words',async()=>{
 const V='Codex Vienna (ÖNB Cod. hebr. 20), Digital Mishnah transcription';
 const man=JSON.parse(fs.readFileSync(path.join(root,'bundled/manifest.json'),'utf8')).items.filter(e=>e.versionTitle===V);
 assert.equal(man.length,61);assert.ok(man.some(e=>e.title==='Tosefta Shabbat (Lieberman)'));assert.ok(man.some(e=>e.title==='Tosefta Zevachim'));
 const read=t=>JSON.parse(fs.readFileSync(path.join(root,'bundled/own',t,'he',V+'.json'),'utf8'));
 const sh=read('Tosefta Shabbat (Lieberman)');assert.match(sh.text[3][3],/^הסוס יוצא בשיר/);assert.match(sh.attribution,/Cod\. hebr\. 20/);
 const s=ctx();const item=s.window.MISHNAH_TEXTCRIT_CATALOG['Mishnah Shabbat'];
 vm.runInNewContext(fs.readFileSync(path.join(root,item.file),'utf8'),s);
 const host={esc:t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),load:async(file,get)=>{if(/mishnah-tosefta\//.test(file))vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),s);return get();},
  readText:async(title,prefer)=>prefer(V)?read(title):null};
 vm.runInNewContext(fs.readFileSync(path.join(root,'library-mishnah-textcrit.js'),'utf8'),s);
 const ui=s.window.LibraryMishnahTextCrit.create(host);await ui.load('Mishnah Shabbat','tosefta');
 const h=ui.render(5,['5:1'],['K'],'tosefta');
 assert.match(h,/Tosefta Shabbat \(Lieberman\) 4:4/);assert.match(h,/<mark class="tc-tosefta-hit">הסוס<\/mark>/);assert.match(h,/Hs\. Wien/);
});

test('Berakhot has margin jumps from the same Digital Mishnah alignment, its reviewed pilot stays separate',()=>{
 const s={window:{}};for(const f of ['mishnah-tosefta-index.js','mishnah-textcrit-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),s);
 const rows=s.window.MISHNAH_TOSEFTA_INDEX.links.filter(e=>e[0]==='Mishnah Berakhot'),pilot=s.window.MISHNAH_TEXTCRIT.tosefta.records;
 assert.equal(rows.length,pilot.length);
 for(const e of rows){assert.match(e[2],/^Tosefta .+ \(Lieberman\)$/);assert.ok(e[4]<=e[5]);assert.ok(e[7].length>0);}
 assert.ok(rows.some(e=>e[1].includes('1:1')&&e[2]==='Tosefta Berakhot (Lieberman)'&&e[3].includes('1:1')));
});
