'use strict';
const assert=require('node:assert/strict');
module.exports=async({js,waitFor,book})=>{
 await book('Mishnah Sukkah');
 await waitFor("document.querySelector('#rTitle').textContent.includes('Sukkah')",'Mishnah Sukkah');
 await js("document.querySelector('#rSection').value='4';document.querySelector('#rSection').dispatchEvent(new Event('change',{bubbles:true}))");
 await waitFor("document.querySelector('#rOut .row[data-l=\"5\"]')",'Sukkah chapter 5');
 await js("document.querySelector('#inBtn').click()");
 await waitFor("document.querySelector('#inBody .inE[data-id=\"CIIP 5\"] .inSources')",'Chapter source links loaded lazily');
 assert(await js("document.querySelector('#inBody .inE[data-id=\"CIIP 5\"] a[data-in-url=\"https://www.imj.org.il/en/node/6580950\"]')!==null"),'Trumpeting inscription museum record');
 await js("document.querySelector('#inAll').click()");
 await waitFor("document.querySelectorAll('#inBody .inSources').length===Object.keys(window.INSCR_DATA.ins).length",'All catalogue entries link their edition');
 await js("{const f=document.querySelector('#inFilter');f.value='IJO II 14';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelector('#inBody .inE[data-id=\"IJO II 14\"] a[data-in-url$=\"iAph110055.html\"]')",'Specific Aphrodisias digital edition');
 assert(await js("[...document.querySelectorAll('#inBody a.inExt')].every(a=>a.href===a.dataset.inUrl&&window.AnetExternal.allowed(a.href))"),'External links use the shared allowlist and real HTTPS targets');
 assert(await js("document.querySelector('#inBody .inSources').textContent.includes('Zugang')"),'Volume access requirements are visible');
 // The German Josephus layout has book 20, rows 8:1 etc.; references use 20:8:5.
 await js("document.querySelector('#inAll').click()");
 await book('The Antiquities of the Jews');
 await js("{const s=document.querySelector('#rSection'),o=[...s.options].find(o=>/(?:^|\\D)20$/.test(o.textContent));if(!o)throw Error('Book 20 missing');s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))}");
 await waitFor("document.querySelector('#rOut .row[data-l=\"8:5\"]')",'Josephus book 20, chapter:paragraph rows');
 await waitFor("document.querySelector('#inBody .inE[data-id=\"CIIP 495\"]')",'Doras inscription in the current Josephus book');
 assert.equal(await js("document.querySelector('#inBody .inE[data-id=\"CIIP 495\"] .anV').dataset.v"),'8:5');
 assert(await js("document.querySelector('#rOut .row[data-l=\"8:5\"] .inMk')!==null"),'Correct Josephus row receives inscription marker');
 await js("document.querySelector('#rOut .row[data-l=\"8:5\"] .verse-tool').click()");
 await waitFor("document.querySelector('#inBody .inE[data-id=\"CIIP 495\"].cur')",'Josephus inscription selection');
 await js("document.querySelector('#inBody .inE[data-id=\"CIIP 495\"] .anV').click()");
 await waitFor("document.querySelector('#rOut .row.hit[data-l=\"8:5\"]')",'Inscription link targets full chapter:paragraph label');
 // A catalogue reference must also jump back from a different Josephus book.
 await js("document.querySelector('#inAll').click();{const f=document.querySelector('#inFilter');f.value='CIIP 495';f.dispatchEvent(new Event('input'))}");
 await js("{const s=document.querySelector('#rSection'),o=[...s.options].find(o=>/(?:^|\\D)1$/.test(o.textContent));s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))}");
 await waitFor("!document.querySelector('#rOut .row[data-l=\"8:5\"]')",'Leave book 20 before catalogue jump');
 await js("{const e=document.querySelector('#inBody .inE[data-id=\"CIIP 495\"]');e.querySelector('.inMore').open=true;e.querySelector('a[data-ref=\"The Antiquities of the Jews 20:8:5\"]').click()}");
 await waitFor("document.querySelector('#rOut .row.hit[data-l=\"8:5\"]')",'AJ 20,163 catalogue reference opens book 20 at 8:5');
 console.log('Inscription sources: lazy loading, chapter, catalogue, exact editions and access labels passed.');
};
