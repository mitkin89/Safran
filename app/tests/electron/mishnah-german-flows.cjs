'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async({js,waitFor,book,win})=>{
 await book('Mishnah Berakhot');await waitFor("document.querySelector('#rOut .mgi-grid .mgi-piece')",'German Mishnah word proposals');
 assert(await js("document.querySelector('#rOut .mgi-grid').textContent.includes('Schema')"));
 assert(await js("document.querySelectorAll('#rOut .mgi-context-review').length>=10"),'both German chapter-one reviews shown');
 assert(await js("![...document.querySelector('#rOut .mgi-grid').querySelectorAll('.mgi-piece[data-mgi-he]')].some(g=>/verpflichtet/i.test(g.textContent))"),'permission is not linked as obligation');
 assert(await js("document.querySelector('#rOut').textContent.includes('Erlaubnis')&&document.querySelector('#rOut').textContent.includes('Randnachtrag')"),'context reasons remain visible in details');
 // Keep one image-pointed Hebrew edition for the interlinear reading layout.
 for(let i=0;i<12;i++){const rel=await js("[...document.querySelectorAll('#verList input:checked')].find(c=>!c.dataset.rel.includes('pointing read from the manuscript images'))?.dataset.rel");if(!rel)break;await js(`{const c=[...document.querySelectorAll('#verList input')].find(c=>c.dataset.rel===${JSON.stringify(rel)});c.click();}`);await waitFor("document.querySelector('#rOut .mgi-grid .mgi-piece')",'single Hebrew interlinear edition');}
 assert(await js("document.querySelectorAll('#rOut .mgi-grid .mgi-label').length>=2"));
 const disputedWord='.mgi-grid[data-mgi-ref="1:1"] [data-vocalized-word="1:1|46"]';
 await waitFor(`document.querySelector('${disputedWord}.mhw,${disputedWord} .mhw')`,'Kaufmann word card for מותרין');
 await js(`{const word=document.querySelector('${disputedWord}');(word.matches('.mhw')?word:word.querySelector('.mhw')).click();}`);
 await waitFor("document.querySelector('#mishnahMorphPopup .mhm-interlinear')",'German word findings in the existing card');
 assert(await js("document.querySelector('#mishnahMorphPopup .mhm-interlinear').textContent.includes('Erlaubnis')"),'card explains the difference between permission and obligation');
 await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
 await js("document.querySelector('#rOut .mgi-piece').click()");
 assert(await js("document.querySelector('#rOut .mgi-hit[data-vocalized-word],#rOut .mgi-hit[data-tc-mishnah-word]')"));
 await js("document.querySelector('#ilBtn').click()");await waitFor("document.querySelector('#ilPop input[value=\"de:goldschmidt\"]')",'German interlinear choices');
 await js("{const c=document.querySelector('#ilPop input[value=\"de:goldschmidt\"]');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));}");
 await waitFor("!document.querySelector('#rOut .mgi-piece[data-mgi-version=goldschmidt]')",'Goldschmidt disabled independently');
 assert(await js("!!document.querySelector('#rOut .mgi-piece[data-mgi-version=hoffmann]')"));
 await js("{const c=document.querySelector('#ilPop input[value=\"de:goldschmidt\"]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));}");
 await waitFor("document.querySelector('#rOut .mgi-piece[data-mgi-version=goldschmidt]')",'Goldschmidt re-enabled');
 await js("document.querySelector('#ilBtn').click()");
 await win.setSize(750,900);await new Promise(r=>setTimeout(r,200));
 assert(await js("[...document.querySelectorAll('#rOut .mgi-grid')].every(g=>g.scrollWidth<=g.clientWidth+2)"),'narrow German comparison does not overflow');
 assert(await js("[...document.querySelectorAll('#rOut .mgi-cluster')].every(c=>{const words=[...c.querySelectorAll('.mgi-hebrew')].map(w=>w.getBoundingClientRect());return words.every((r,i)=>!i||words[i-1].left>=r.right-1);})"),'narrow layout never overlaps or compresses Hebrew source words');
 await win.setSize(1250,900);await new Promise(r=>setTimeout(r,200));
 fs.writeFileSync('/workspace/exports/mishnah-german-interlinear-preview.png',(await win.webContents.capturePage()).toPNG());
 await book('Mishnah Peah');await waitFor("document.querySelector('#rOut .mgi-piece[data-mgi-version=hoffmann]')",'Mischnajot and new Sefaria Goldschmidt in Peah');
 await waitFor("document.querySelector('#rOut .mgi-piece[data-mgi-version=goldschmidt]')",'new Goldschmidt translation visible');
 let chapters=0;
 const scope=require('../fixtures/mishnah-german-sedarim.cjs')[process.env.SAFRAN_SMOKE_MISHNAH_GERMAN_SEDER||1];
 for(const title of scope.titles){
  await book(title);await waitFor(`[...document.querySelectorAll('#rOut .mgi-grid')].some(g=>g.dataset.mgiTitle===${JSON.stringify(title)})`,title+' German rows');
  const count=await js("document.querySelectorAll('#rSection option').length");
  for(let c=0;c<count;c++){
   await js(`{const s=document.querySelector('#rSection');s.value='${c}';s.dispatchEvent(new Event('change',{bubbles:true}));}`);
   await waitFor(`[...document.querySelectorAll('#rOut .mgi-grid')].some(g=>g.dataset.mgiTitle===${JSON.stringify(title)}&&g.dataset.mgiRef.startsWith('${c+1}:')&&g.querySelector('.mgi-label'))`,title+' chapter '+(c+1));
   const pendingGold=scope.pendingVersions?.goldschmidt?.includes(title);
   assert(await js(pendingGold?"!document.querySelector('#rOut .mgi-piece.mgi-hoffmann.mgi-machine')":"!document.querySelector('#rOut .mgi-machine')"),title+' preserves the reviewed sources');
   if(pendingGold)assert(await js("[...document.querySelectorAll('#rOut .mgi-piece[data-mgi-version=goldschmidt]')].every(p=>!p.classList.contains('mgi-reviewed'))"),'new Goldschmidt candidates are not labeled as reviewed');
   assert(await js("[...document.querySelectorAll('#rOut .mgi-grid')].every(g=>g.parentElement.querySelector('.mgi-context-review'))"),title+' context findings shown');
   assert(await js(`(()=>{for(const grid of document.querySelectorAll('#rOut .mgi-grid')){const b=window.MISHNAH_GERMAN_BOOKS[grid.dataset.mgiTitle];for(const [version,v]of Object.entries(b.versions)){if(!grid.querySelector('.mgi-cell.mgi-'+version))continue;const expected=window.MishnahGermanInterlinear.project(v,grid.dataset.mgiRef,b.crossUnitSources).groups,actual=[...grid.querySelectorAll('.mgi-piece[data-mgi-version="'+version+'"]')].sort((a,b)=>+a.dataset.mgiGroup-+b.dataset.mgiGroup);if(actual.length!==expected.length||actual.some((p,i)=>p.textContent!==expected[i].de||p.dataset.mgiOriginRef!==expected[i].originRef||+p.dataset.mgiOriginGroup!==expected[i].originGroup))return false;}}return true;})()`),title+' keeps every German group inline exactly once with its original source identity');
   if(title==='Mishnah Berakhot'){
    const refs=await js("[...document.querySelectorAll('#rOut .mgi-grid')].map(g=>g.dataset.mgiRef)");
    const expected=await js(`Object.keys(window.MISHNAH_GERMAN_BOOKS['Mishnah Berakhot'].versions.hoffmann.units).filter(ref=>ref.startsWith('${c+1}:'))`);
    assert.deepEqual(refs,expected,'all Kaufmann sections appear in chapter '+(c+1));
    assert(await js("[...document.querySelectorAll('#rOut .mgi-grid')].every(g=>g.querySelector('.mgi-piece[data-mgi-version=hoffmann]')&&g.querySelector('.mgi-piece[data-mgi-version=goldschmidt]'))"),'both German sources displayed in each Kaufmann section');
    assert(await js("[...document.querySelectorAll('#rOut .mgi-context-review summary')].every(s=>s.textContent.includes('Wortweise geprüft'))"),'checked source sections show the word review status');
    assert(await js("[...document.querySelectorAll('#rOut .mgi-piece:not(.mgi-punctuation)')].every(b=>b.title.includes('Wortweise geprüft'))"),'word status follows each displayed source group');
   }
   if(title==='Mishnah Yevamot'&&c===0){
    for(const [text,anchor]of [['BIS','11'],['ANS ENDE','12'],['DER WELT,','14'],['SEINES SOHNES,','19']])assert(await js(`{const g=document.querySelector('.mgi-grid[data-mgi-ref="1:1"]');[...g.querySelectorAll('.mgi-piece[data-mgi-version=goldschmidt]')].some(p=>p.textContent===${JSON.stringify(text)}&&p.dataset.mgiHe===${JSON.stringify(anchor)})}`),text+' has its own source word');
    await waitFor("document.querySelector('.mgi-grid[data-mgi-ref=\"1:1\"] [data-vocalized-word=\"1:1|13\"] .mhw,.mgi-grid[data-mgi-ref=\"1:1\"] [data-vocalized-word=\"1:1|13\"].mhw')",'Hebrew cards remain available beside German text and quoted context notes');
    await js("{const w=document.querySelector('.mgi-grid[data-mgi-ref=\"1:1\"] [data-vocalized-word=\"1:1|13\"]');window.getSelection().removeAllRanges();(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}");
    await waitFor("document.querySelector('#mishnahMorphPopup .mhm-interlinear')",'Interlinear issue in existing word card');
    assert(await js("document.querySelector('#mishnahMorphPopup .mhm-interlinear').textContent.includes('כל')"),'Concrete translation discrepancy explained in word card');
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Berakhot'&&c===3){
    assert(await js("!!document.querySelector('.mgi-grid[data-mgi-ref=\"4:6\"] .mgi-piece[data-mgi-version=goldschmidt]')"),'Gold4:5 tail displays at Kaufmann4:6');
    assert(await js("[...document.querySelectorAll('.mgi-grid[data-mgi-ref=\"4:6\"] .mgi-piece[data-mgi-version=goldschmidt]')].some(g=>g.title.includes('Quellabschnitt 4:5'))"),'source numbering retained');
   }
   if(title==='Mishnah Yevamot'&&c===13){
    assert(await js("[...document.querySelectorAll('.mgi-grid[data-mgi-ref=\"14:4\"] .mgi-piece')].some(g=>g.title.includes('Quellabschnitt 14:5'))"),'Yevamot German14:5 displays at real K14:4');
   }
   if(title==='Mishnah Sotah'&&c===8){
    assert(await js("[...document.querySelectorAll('.mgi-grid[data-mgi-ref=\"9:2\"] .mgi-piece[data-mgi-version=hoffmann]')].some(g=>g.title.includes('Quellabschnitt 9:4'))"),'Sotah source9:4 displays at actual K9:2');
    assert(await js("![...document.querySelectorAll('#rOut p.mgi-open')].some(p=>/Kein Kaufmann-Wortbezug.*:\\s*$/.test(p.textContent))"),'No misleading empty missing-K notices');
   }
   chapters++;
  }
 }
 assert.equal(chapters,scope.chapters);
 console.log(scope.name+' German context UI: '+chapters+' chapters in '+scope.titles.length+' tractates passed.');
 console.log('German Mishnah: both translations, paired highlighting, independent selection, narrow layout and missing-version handling passed.');
};
