'use strict';
// Mischna ↔ Tosefta: „→ Tosefta“ an der Mischna (Vorschau mit markierten Wörtern, Sprung mit Markierung) und zurück.
const assert=require('node:assert/strict');
module.exports=async({win,js,waitFor,book})=>{
 const shot=async n=>{if(process.env.SAFRAN_SHOTS)require('fs').writeFileSync(process.env.SAFRAN_SHOTS+'/'+n+'.png',(await win.webContents.capturePage()).toPNG());};
 await book('Mishnah Shabbat');
 await waitFor("document.querySelector('#rTitle').textContent.includes('Mishnah Shabbat')&&document.querySelector('#rOut .row[data-l=\"1\"] .txt')",'Mischna Schabbat');
 await js("{const s=document.querySelector('#rSection');s.value=[...s.options].find(o=>/ 5$|^5$|5\\b/.test(o.textContent))?.value??'4';s.dispatchEvent(new Event('change',{bubbles:true}));}");
 await waitFor("document.querySelector('#rOut .row[data-l=\"1\"] .lab .mtt')",'Tosefta-Knopf an Mischna 5:1');
 const label=await js("document.querySelector('#rOut .row[data-l=\"1\"] .lab .mtt').textContent");assert.match(label,/Tosefta 4:4/);
 await js("{const j=document.querySelector('#rOut .row[data-l=\"1\"] .lab .mtt');j.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));}");
 await waitFor("document.querySelector('#lkHover:not([hidden]) .pvhl')",'Vorschau mit markierten Wörtern');
 assert.equal(await js("document.querySelector('#lkHover .pvhl').textContent"),'הסוס');await new Promise(r=>setTimeout(r,300));await shot('1-hover');
 await js("document.querySelector('#rOut .row[data-l=\"1\"] .lab .mtt').click()");
 await waitFor("document.querySelector('#rTitle').textContent.includes('Tosefta Shabbat')&&document.querySelector('#rOut .row[data-l=\"4\"] .tfmk')",'Tosefta geöffnet, Wörter markiert');
 assert.equal(await js("document.querySelector('#rOut .row[data-l=\"4\"] .tfmk').textContent"),'הסוס');await new Promise(r=>setTimeout(r,500));await shot('2-tosefta');
 await waitFor("document.querySelector('#rOut .row[data-l=\"4\"] .lab .mtt')",'Rückweg zur Mischna');
 assert.match(await js("[...document.querySelectorAll('#rOut .row[data-l=\"4\"] .lab .mtt')].map(x=>x.textContent).join(' ')"),/Mischna 5:1/);
 await js("[...document.querySelectorAll('#rOut .row[data-l=\"4\"] .lab .mtt')].find(x=>/5:1/.test(x.textContent)).click()");
 await waitFor("document.querySelector('#rTitle').textContent.includes('Mishnah Shabbat')&&document.querySelector('#rOut .row[data-l=\"1\"] .tfmk')",'Zurück in der Mischna, Wörter markiert');await new Promise(r=>setTimeout(r,800));await shot('3-mishnah');
};
