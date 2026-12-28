'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async({js,waitFor,book,win})=>{
 await book('Mishnah Berakhot');await waitFor("document.querySelector('#rOut .mgi-grid .mgi-piece')",'German Mishnah word proposals');
 assert(await js("document.querySelector('#rOut .mgi-grid').textContent.includes('Schema')"));
 assert(await js("document.querySelectorAll('#rOut .mgi-context-review').length>=10"),'both German chapter-one reviews shown');
 assert(await js("![...document.querySelector('#rOut .mgi-grid').querySelectorAll('.mgi-piece[data-mgi-he]')].some(g=>/verpflichtet/i.test(g.textContent))"),'permission is not linked as obligation');
 assert(await js("document.querySelector('#rOut').textContent.includes('Erlaubnis')&&document.querySelector('#rOut').textContent.includes('Randnachtrag')"),'context reasons remain visible in details');
 // Keep one image-pointed Hebrew edition for the interlinear reading layout.
 for(let i=0;i<12;i++){const rel=await js("[...document.querySelectorAll('#verList input[data-rel]:checked')].find(c=>!c.dataset.rel.includes('pointing read from the manuscript images'))?.dataset.rel");if(!rel)break;await js(`{const c=[...document.querySelectorAll('#verList input[data-rel]')].find(c=>c.dataset.rel===${JSON.stringify(rel)});c.click();}`);await waitFor("document.querySelector('#rOut .mgi-grid .mgi-piece')",'single Hebrew interlinear edition');}
 assert(await js("document.querySelectorAll('#rOut .mgi-grid .mgi-label').length>=2"));
 assert(await js("![...document.querySelectorAll('#verList input[data-rel]')].some(c=>/Be.eri/i.test(c.dataset.rel))"),'no Be’eri reading edition');
 const attribution='.mgi-grid[data-mgi-ref="1:1"] .mgi-piece[data-mgi-version="hoffmann"][data-mgi-display-he="14"].mgi-addition';
 assert(await js(`{const a=document.querySelector('${attribution}');a?.textContent==='(Dies sind die)'&&!a.hasAttribute('data-mgi-he')&&a.closest('.mgi-cell').querySelector('[data-mgi-he="14,15"]')?.textContent==='Worte des'}`),'The parenthesis is displayed with the attribution to Eliezer');
 await js(`document.querySelector('${attribution}').click()`);
 await waitFor("document.querySelector('#mishnahMorphPopup .mhm-interlinear')?.textContent.includes('(Dies sind die)')",'attribution addition in the Kaufmann word card');
 await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
 const readingCell='.cell[data-rel*="pointing read from the manuscript images"]';
 const firstReadingWord='#rOut .row[data-l="1"] '+readingCell+' [data-vocalized-word="1:1|1"]';
 await waitFor(`document.querySelector('${firstReadingWord}')?.closest('.mhw')||document.querySelector('${firstReadingWord} .mhw')`,'image-based Kaufmann word');
 await js(`{const w=document.querySelector('${firstReadingWord}');(w.closest('.mhw')||w.querySelector('.mhw')).click();}`);
 await js("document.querySelector('#rSection').value='0';document.querySelector('#rSection').dispatchEvent(new Event('change',{bubbles:true}))");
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
  if(scope.name==='Kodashim'||scope.name==='Tahorot'){
   // These tractates can open multiple Hebrew editions. Check the image-pointed edition by itself.
   const imageEdition='pointing read from the manuscript images';
   await js(`{const wanted=[...document.querySelectorAll('#verList input[data-rel]')].find(e=>e.dataset.rel.includes(${JSON.stringify(imageEdition)}));if(!wanted)throw Error('Missing image-pointed edition');if(!wanted.checked)wanted.click();}`);
   const loadedSelection="([...document.querySelectorAll('#rOut .row.head [data-hv]')].flatMap(e=>JSON.parse(e.dataset.hv)).length===document.querySelectorAll('#verList input[data-rel]:checked').length)";
   await waitFor(loadedSelection,title+' loaded Hebrew editions');
   for(const rel of await js(`[...document.querySelectorAll('#verList input[data-rel]:checked')].map(e=>e.dataset.rel).filter(rel=>!rel.includes(${JSON.stringify(imageEdition)}))`)){
    await js(`[...document.querySelectorAll('#verList input[data-rel]:checked')].find(e=>e.dataset.rel===${JSON.stringify(rel)}).click()`);
    await waitFor(loadedSelection,title+' reloaded selected edition');
   }
   await waitFor(`document.querySelector('.mgi-grid[data-mgi-title="'+${JSON.stringify(title)}+'"]')`,title+' single image-pointed edition');
  }
  const options=await js("Array.from(document.querySelector('#rSection').options,o=>({value:o.value,label:o.textContent}))");
  const chapterNumbers=options.map(o=>Number(o.label.match(/\d+$/)?.[0]));
  assert(chapterNumbers.every(Number.isInteger)&&chapterNumbers.every(n=>n>0),title+' has numbered chapter labels');
  if(title==='Mishnah Keritot')assert.deepEqual(chapterNumbers,[1,2,3,5,6]);
  for(const [index,option]of options.entries()){
   const c=chapterNumbers[index]-1;
   await js(`{const s=document.querySelector('#rSection');s.value=${JSON.stringify(option.value)};s.dispatchEvent(new Event('change',{bubbles:true}));}`);
   await waitFor(`[...document.querySelectorAll('#rOut .mgi-grid')].some(g=>g.dataset.mgiTitle===${JSON.stringify(title)}&&g.dataset.mgiRef.startsWith('${c+1}:')&&g.querySelector('.mgi-label'))`,title+' chapter '+(c+1));
   assert(await js("!document.querySelector('#rOut .mgi-machine')"),title+' preserves the reviewed sources');
   assert(await js("[...document.querySelectorAll('#rOut .mgi-grid')].every(g=>g.parentElement.querySelector('.mgi-context-review'))"),title+' context findings shown');
   const failures=await js(`(()=>{
    const failures=[],title=${JSON.stringify(title)},book=window.MISHNAH_GERMAN_BOOKS[title];
    const grids=[...document.querySelectorAll('#rOut .mgi-grid')],chapter='${c+1}:';
    const wordReviewed=${Boolean(scope.wordReviewed)};
    if(wordReviewed){
     const critical=title==='Mishnah Berakhot'?window.MISHNAH_TEXTCRIT:window.MISHNAH_TEXTCRIT_BOOKS[title];
     const refs=Object.keys(critical.witnesses.K.units).filter(ref=>ref.startsWith(chapter)).sort((a,b)=>Number(a.split(':')[1])-Number(b.split(':')[1]));
     if(JSON.stringify(grids.map(g=>g.dataset.mgiRef))!==JSON.stringify(refs))failures.push('expected Kaufmann sections '+refs.join(',')+', rendered '+grids.map(g=>g.dataset.mgiRef).join(','));
    }
    for(const grid of grids){
     const ref=grid.dataset.mgiRef;
     if(grid.dataset.mgiTitle!==title||!ref.startsWith(chapter)){failures.push('wrong chapter '+ref);continue;}
     for(const [version,v]of Object.entries(book.versions)){
      const projection=window.MishnahGermanInterlinear.project(v,ref,book.crossUnitSources);
      const pieces=[...grid.querySelectorAll('.mgi-piece[data-mgi-version="'+version+'"]')].sort((a,b)=>+a.dataset.mgiGroup-+b.dataset.mgiGroup);
      const label=grid.querySelector('.mgi-label.mgi-'+version);
      if(!projection){
       if(pieces.length||label||wordReviewed)failures.push(ref+' '+version+' missing or unbound projection');
       continue;
      }
      if(!label||label.textContent!==v.label){failures.push(ref+' '+version+' missing source label');continue;}
      const expected=version==='goldschmidt'?window.MishnahGermanInterlinear.recaseGroups(projection.groups):projection.groups; // Goldschmidt's capitals are shown in normal case
      if(pieces.length!==expected.length||pieces.some((p,i)=>+p.dataset.mgiGroup!==i||p.textContent!==expected[i].de||p.dataset.mgiOriginRef!==expected[i].originRef||+p.dataset.mgiOriginGroup!==expected[i].originGroup))failures.push(ref+' '+version+' group text or source identity');
      if(wordReviewed||projection.wordReviewed){
       const summaries=[...grid.parentElement.querySelectorAll('.mgi-context-review summary')];
       if(!summaries.some(s=>s.textContent===v.label+' · Wortweise geprüft'))failures.push(ref+' '+version+' review status');
       if(!projection.wordReviewed||pieces.some(p=>!p.classList.contains('mgi-punctuation')&&!p.title.includes('Wortweise geprüft')))failures.push(ref+' '+version+' word review missing');
       if(title==='Mishnah Berakhot'&&!pieces.length)failures.push(ref+' '+version+' missing Berakhot translation');
      }
     }
    }
    return failures;
   })()`);
   assert.deepEqual(failures,[],title+' chapter '+(c+1)+' displays the reviewed projections exactly once');
   if(title==='Mishnah Berakhot'&&c===3){
    const four='.mgi-grid[data-mgi-ref="4:1"] [data-vocalized-word="4:1|8"]';
    await js(`{const w=document.querySelector('${four}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click()}`);
    await waitFor("document.querySelector('#mishnahMorphPopup [data-mhm-card]')",'Wortkarte button for אַרְבַּע');
    await js("document.querySelector('#mishnahMorphPopup [data-mhm-card]').click()");
    const corpus="#fmCorpusControls [data-corpus=Mishnah][aria-pressed=true]";
    await waitFor(`document.querySelector('${corpus}')&&!document.querySelector('#formsPanel').hidden`,'Mishnah selected in the shared word card');
    assert(await js("document.querySelector('#fmHead').textContent.includes('ארבע')&&document.querySelector('#fmHead .fmGloss').textContent==='vier'"));
    assert.equal(await js("document.querySelector('#fmCorpusControls [data-corpus=Mishnah] small').textContent"),'368');
    assert.equal(await js("document.querySelector('#fmCorpusControls [data-corpus=Tanach] small').textContent"),'318');
    const card='#fmCorpusBody';
    assert(await js(`document.querySelector('${card}').getBoundingClientRect().width>0&&getComputedStyle(document.querySelector('${card} .wcTrS.c1')).fill!==getComputedStyle(document.querySelector('${card} .wcTrS.c2')).fill`));
    assert.equal(await js(`document.querySelectorAll('${card} .wcAx').length`),6);
    assert.equal(await js(`document.querySelectorAll('${card} [data-dist]').length`),63);
    assert.equal(await js(`document.querySelector('${card} [data-m-edition="0"] small').textContent`),'300');
    assert.equal(await js(`document.querySelector('${card} [data-m-edition="1"] small').textContent`),'274');
    // Wiedergaben nach Grundwort gebündelt (Standard); ausgeschaltet jeder Wortlaut einzeln
    const groups=()=>js(`+document.querySelector('${card} .mhCardTranslations strong').textContent.match(/(\\d+) (Wiedergaben|renderings)/)[1]`);
    assert.equal(await js(`document.querySelector('${card} [data-m-bundle]').getAttribute('aria-pressed')`),'true');
    const bundled=await groups();await js(`document.querySelector('${card} [data-m-bundle]').click()`);
    await waitFor(`document.querySelector('${card} [data-m-bundle]')?.getAttribute('aria-pressed')==='false'`,'Wortlaut einzeln');
    assert((await groups())>bundled,'einzeln mehr Wiedergaben als gebündelt');
    await js(`document.querySelector('${card} [data-m-bundle]').click()`);
    await waitFor(`document.querySelector('${card} [data-m-bundle]')?.getAttribute('aria-pressed')==='true'`,'wieder gebündelt');
    await js(`document.querySelector('${card} [data-m-edition="1"]').click();document.querySelector('${card} [data-m-rendering="vier"]').click()`);
    assert(await js(`!!document.querySelector('${card} .mhCardTranslations a[data-preview-source]')`));
    assert(await js(`[...document.querySelectorAll('${card} .wcTrCx .ln')].every(row=>row.querySelector('a[data-hit]')&&row.querySelector('[lang=he]')&&row.querySelector('[lang=de]').textContent)`));
    // Kontext: Nachbarwörter der Handschrift und ihre Wiedergaben, das Wort hervorgehoben; abschaltbar
    assert(await js(`[...document.querySelectorAll('${card} .wcTrCx .ln:not(.muted)')].every(row=>row.querySelector('.wcCx .wcCxHe mark')&&row.querySelector('.wcCx .wcCxDe'))`),'Kontextzeilen');
    console.log('MCX',await js(`document.querySelector('${card} .wcTrCx .ln .wcCx').textContent`));
    await js(`document.querySelector('${card} .wcTrCtxT').click()`);await waitFor(`!document.querySelector('${card} .wcCx')`,'Kontext aus');
    await js(`document.querySelector('${card} .wcTrCtxT').click()`);await waitFor(`document.querySelector('${card} .wcCx')`,'Kontext an');
    await js(`document.querySelector('${card} [data-m-reverse="vier"][data-source="1"]').click()`);
    const reverse='.mhReverse',other=reverse+' [data-m-reverse-refs="ארבעה|N"]';
    await waitFor(`document.querySelector('${other}')`,'other Mishnah lemma for the Goldschmidt rendering');
    await js(`document.querySelector('${other}').click()`);
    assert(await js(`document.querySelector('${reverse} .ln .de').textContent.toLowerCase().includes('vier')`));
    await js(`document.querySelector('${reverse} [data-m-open-lemma="ארבעה"]').click()`);
    await waitFor(`document.querySelector('#fmHead .fmLem')?.textContent==='ארבעה'&&document.querySelector('${card} [data-m-edition="1"][aria-pressed=true]')`,'reverse lookup opens the other Mishnah card in Goldschmidt');
    await js("document.querySelector('#fmBack').click()");
    await waitFor(`document.querySelector('#fmHead .fmLem')?.textContent==='ארבע'&&document.querySelector('${other}[aria-expanded=true]')`,'history restores the reverse lookup');
    await js(`document.querySelector('${card} [data-m-feature]').click()`);
    assert(await js(`!!document.querySelector('${card} [data-m-feature][aria-pressed=true]')&&!document.querySelector('${reverse}')`));
    await js(`document.querySelector('${card} [data-m-edition="2"]').click()`);
    assert(await js(`!!document.querySelector('${card} [data-m-rendering="vier ⇄ vier"]')`));
    await js(`document.querySelector('${card} [data-m-density]').click()`);
    assert(await js(`document.querySelector('${card} [data-dist]').dataset.chartLabel.includes('1000')`));
    await js(`document.querySelector('${card} [data-m-tab="forms"]').click();document.querySelector('${card} .fmF[data-i]').click()`);
    assert(await js(`!!document.querySelector('${card} [data-form-refs] a[data-hit]')`));
    await js("document.querySelector('#fmTabs [data-t=card]').click()");
    await js(`document.querySelector('${card} [data-m-tab="concordance"]').click()`);
    assert(await js(`!!document.querySelector('${card} .wcCorpusRef bdi[lang=he]')`));
    await js("document.querySelector('#fmTabs [data-t=card]').click()");
    await js("document.querySelector('#fmCorpusControls [data-corpus=Tanach]').click()");
    await waitFor("document.querySelector('#wcBody .wcAll small')?.textContent==='318'&&document.querySelector('#fmHead [data-wc-scope=family]')",'native Tanakh overview and root');
    assert(await js("document.querySelector('#fmCorpusBody').hidden&&document.querySelector('#fmHead [data-lem=\"702\"]').getAttribute('aria-pressed')==='true'"));
    assert(await js("document.querySelector('#fmHead [data-lem=\"703\"]').textContent.includes('8')"));
    await waitFor("document.querySelector('#wcTr h4')?.textContent.includes('Wie wird das Wort übersetzt?')",'native translation statistics');
    await js("document.querySelector('#fmBack').click()");
    await waitFor(`document.querySelector('${corpus}')&&!document.querySelector('#fmCorpusBody').hidden`,'history returns to the Mishnah register');
    await js("document.querySelector('#fmClose').click()");
   }
   if(title==='Mishnah Challah'&&c===3){
    const word='.mgi-grid[data-mgi-ref="4:6"] [data-vocalized-word="4:6|22"]';
    await waitFor(`document.querySelector('${word}.mhw,${word} .mhw')`,'Challa 4:6 word card');
    await js(`{const w=document.querySelector('${word}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}`);
    await waitFor("document.querySelector('#mishnahMorphPopup .mhm-interlinear')",'Challa 4:6 translation finding');
    const finding=await js("document.querySelector('#mishnahMorphPopup .mhm-interlinear').textContent");
    assert(finding.includes('Goldschmidt')&&finding.toUpperCase().includes('UNREINEM')&&finding.includes('das Reine'),'Goldschmidt changes the direction of the purity rule');
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Moed Katan'&&c===2){
    const row='.mgi-grid[data-mgi-ref="3:9"]';
    const hanukkah=row+' .mgi-piece[data-mgi-version="goldschmidt"][data-mgi-he="2"][data-mgi-origin-ref="3:8"]';
    assert(await js(`{const p=document.querySelector('${hanukkah}');p?.textContent.toUpperCase().includes('ḤANUKAFESTE')&&p.title.includes('Quellabschnitt 3:8 → Kaufmann 3:9')}`),'Moed Katan 3:8 projects the Hanukkah reference onto Kaufmann 3:9 word 2');
    const word=row+' [data-vocalized-word="3:9|5"]';
    await waitFor(`document.querySelector('${word}.mhw,${word} .mhw')`,'Moed Katan 3:9 word card');
    await js(`{const w=document.querySelector('${word}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}`);
    await waitFor("document.querySelector('#mishnahMorphPopup .mhm-interlinear [data-mgi-kind=uncertain]')",'foreign-source negative reading in Moed Katan 3:9');
    assert(await js("[...document.querySelectorAll('#mishnahMorphPopup .mhm-interlinear [data-mgi-kind=uncertain]')].some(i=>i.textContent.includes('Goldschmidt')&&i.textContent.includes('3:8')&&i.textContent.includes('ולא')&&i.querySelector('[lang=de]')?.textContent.toUpperCase().includes('UND'))"),'word card explains Goldschmidt’s divergent conjunction under its own source number');
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Bava Batra'&&c===9){
    const row='.mgi-grid[data-mgi-ref="10:2"]',word=row+' [data-vocalized-word="10:2|9"]';
    await waitFor(`document.querySelector('${word}.mhw,${word} .mhw')`,'Bava Batra 10:2 witness-number word card');
    await js(`{const w=document.querySelector('${word}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}`);
    const finding='#mishnahMorphPopup .mhm-interlinear [data-mgi-kind="uncertain"]';
    await waitFor(`document.querySelector('${finding}')`,'variant in the required number of witnesses');
    assert(await js(`[...document.querySelectorAll('${finding}')].some(e=>e.textContent.includes('Goldschmidt')&&e.textContent.includes('10:1')&&e.textContent.includes('שני')&&e.querySelector('[lang=de]')?.textContent.toUpperCase()==='„EIN“')`),'one German witness in source 10:1 is shown at Kaufmann’s two in 10:2');
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Negaim'&&c===13){
    const word='.mgi-grid[data-mgi-ref="14:1"] [data-vocalized-word="14:1|11"]';
    await waitFor(`document.querySelector('${word}.mhw,${word} .mhw')`,'Kaufmann quantity in Negaim 14:1');
    await js(`{const w=document.querySelector('${word}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}`);
    const finding='#mishnahMorphPopup .mhm-interlinear [data-mgi-kind="uncertain"]';
    await waitFor(`[...document.querySelectorAll('${finding}')].some(e=>e.textContent.includes('Mischnajot')&&e.textContent.includes('חצי')&&e.querySelector('[lang=de]')?.textContent==='„ein Viertel“')`,'Berlin quarter and Kaufmann half log in the word card');
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Oktzin'&&c===1){
    const word='.mgi-grid[data-mgi-ref="2:6"] [data-vocalized-word="2:6|17"]';
    await waitFor(`document.querySelector('${word}.mhw,${word} .mhw')`,'Oktzin 2:6 manuscript word for the time limit');
    await js(`{const w=document.querySelector('${word}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}`);
    const finding='#mishnahMorphPopup .mhm-interlinear [data-mgi-kind="uncertain"]';
    await waitFor(`[...document.querySelectorAll('${finding}')].some(e=>e.textContent.includes('Goldschmidt')&&e.textContent.includes('2:5')&&e.textContent.includes('משירסם')&&e.querySelector('[lang=de]')?.textContent.toUpperCase()==='„BIS“')`,'Goldschmidt 2:5 marks the divergent time limit at Kaufmann 2:6');
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Arakhin'&&c===1){
    const word='.mgi-grid[data-mgi-ref="2:3"] [data-vocalized-word="2:3|22"]';
    await waitFor(`document.querySelector('${word}.mhw,${word} .mhw')`,'Arakhin flute count word card');
    await js(`{const w=document.querySelector('${word}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}`);
    const finding='#mishnahMorphPopup .mhm-interlinear [data-mgi-kind="uncertain"]';
    await waitFor(`document.querySelector('${finding}')`,'translation findings for מששה');
    for(const edition of ['Mischnajot','Goldschmidt']){
     assert(await js(`[...document.querySelectorAll('${finding}')].some(e=>e.textContent.includes('${edition}')&&e.textContent.includes('מששה')&&e.querySelector('[lang=de]')?.textContent.toUpperCase()==='„ZWEI“')`),'Documented flute count for '+edition);
    }
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Nazir'&&c===3){
    const word='.mgi-grid[data-mgi-ref="4:2"] [data-vocalized-word="4:2|9"]';
    await waitFor(`document.querySelector('${word}.mhw,${word} .mhw')`,'Nazir 4:2 word card at בטל');
    await js(`{const w=document.querySelector('${word}');(w.matches('.mhw')?w:w.querySelector('.mhw')).click();}`);
    const finding='#mishnahMorphPopup .mhm-interlinear [data-mgi-kind="uncertain"]';
    await waitFor(`document.querySelector('${finding}')`,'Nazir disagreement over whether the vow stands');
    assert(await js(`[...document.querySelectorAll('${finding}')].some(e=>e.textContent.includes('Goldschmidt')&&e.textContent.includes('4:1')&&e.textContent.includes('בטל')&&e.querySelector('[lang=de]')?.textContent.toUpperCase()==='„BLEIBT BESTEHEN.“')`),'Goldschmidt 4:1 retains its separate source reference on Kaufmann 4:2');
    await js("document.querySelector('#mishnahMorphPopup .mhm-close').click()");
   }
   if(title==='Mishnah Yevamot'&&c===0){
    for(const [text,anchor]of [['BIS','11'],['ANS ENDE','12'],['DER WELT,','14'],['SEINES SOHNES,','19']])assert(await js(`{const g=document.querySelector('.mgi-grid[data-mgi-ref="1:1"]');[...g.querySelectorAll('.mgi-piece[data-mgi-version=goldschmidt]')].some(p=>p.textContent.toUpperCase()===${JSON.stringify(text)}&&p.dataset.mgiHe===${JSON.stringify(anchor)})}`),text+' has its own source word');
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
    const brothers='.mgi-grid[data-mgi-ref="14:4"] .mgi-piece[data-mgi-origin-ref="14:5"]';
    for(const version of ['hoffmann','goldschmidt'])for(const [text,anchor]of [['VOLLSINNIGE','42'],['BRÜDER','41']]){
     assert(await js(`[...document.querySelectorAll('${brothers}[data-mgi-version="${version}"]')].some(p=>p.textContent.toUpperCase()===${JSON.stringify(text)}&&p.dataset.mgiHe===${JSON.stringify(anchor)}&&p.title.includes('Quellabschnitt 14:5'))`),version+' Yevamot 14:5 keeps the reordered '+text+' at Kaufmann 14:4 word '+anchor);
    }
   }
   if(title==='Mishnah Sotah'&&c===8){
    const measure='.mgi-grid[data-mgi-ref="9:2"] .mgi-piece[data-mgi-version="hoffmann"][data-mgi-origin-ref="9:4"]';
    for(const [text,anchor]of [['Von seinem Nabel an.','72'],['Von seiner Nase an.','76']]){
     assert(await js(`[...document.querySelectorAll('${measure}')].some(p=>p.textContent===${JSON.stringify(text)}&&p.dataset.mgiHe===${JSON.stringify(anchor)}&&p.title.includes('Quellabschnitt 9:4'))`),'Sotah 9:4 preserves the anatomical point of measurement at Kaufmann 9:2 word '+anchor);
    }
    assert(await js("![...document.querySelectorAll('#rOut p.mgi-open')].some(p=>/Kein Kaufmann-Wortbezug.*:\\s*$/.test(p.textContent))"),'No misleading empty missing-K notices');
   }
   chapters++;
  }
 }
 assert.equal(chapters,scope.kaufmannChapters??scope.chapters);
 console.log(scope.name+' German context UI: '+chapters+' chapters in '+scope.titles.length+' tractates passed.');
 console.log('German Mishnah: both translations, paired highlighting, independent selection, narrow layout and missing-version handling passed.');
};
