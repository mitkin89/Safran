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
 console.log('Inscription sources: lazy loading, chapter, catalogue, exact editions and access labels passed.');
};
