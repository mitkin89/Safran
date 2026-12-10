'use strict';
// Bezüge (MACULA): Wort anklicken → „verweist auf“ im Popup → alle Stellen im Kapitel markieren
const assert=require('node:assert/strict');
module.exports=async({js,waitFor,book})=>{
 await book('Genesis');await waitFor("document.querySelector('#rTitle').textContent.includes('Genesis')",'Genesis');
 await js("document.querySelector('#rTitle').click()");
 await js(`{const j=document.querySelector('#jump');j.value='Genesis 31:47';j.dispatchEvent(new Event('input',{bubbles:true}));j.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}`);
 await waitFor(`document.querySelector('#rOut .row[data-l="47"] .cell[data-mt="1"] .w[data-m]')`,'Gen 31,47 im Westminster-Text');
 // „und Laban nannte ihn“: וַיִּקְרָא־לוֹ – לוֹ (Wort 1 nach dem Maqqef) verweist auf den Haufen (31,46)
 assert.equal(await js(`document.querySelectorAll('#rOut .row[data-l="47"] .cell[data-mt="1"] .w[data-m]')[1].textContent.replace(/[^א-ת]/g,'')`),'לו');
 await js(`document.querySelectorAll('#rOut .row[data-l="47"] .cell[data-mt="1"] .w[data-m]')[1].click()`);
 await waitFor("document.querySelector('#wpop .refSec .refMarkBtn')",'Bezug im Wort-Popup');
 const line=await js("document.querySelector('#wpop .refSec').textContent.replace(/[\\u0591-\\u05C7]/g,'')");
 assert(/גל/.test(line)&&/Haufen|heap/i.test(line),'verweist auf den Haufen: '+line);
 await js("[...document.querySelectorAll('#wpop .refSec .refLine')].find(l=>/Haufen|heap/i.test(l.textContent)).querySelector('button').click()");
 await waitFor("!document.querySelector('#refMarkStatus').hidden&&document.querySelectorAll('#rOut .w.ref-mark').length>=4",'Haufen im Kapitel markiert');
 const marked=await js(`[...document.querySelectorAll('#rOut .w.ref-mark')].map(w=>w.closest('.row').dataset.l+':'+w.dataset.refKind)`);
 assert(marked.some(x=>x==='46:n'),'der Haufen selbst (31,46) markiert: '+marked);
 assert(marked.some(x=>x==='47:p'),'„ihn“ in 31,47 als Verweis markiert');
 // Markierung bleibt beim Neuaufbau, verschwindet mit ✕
 await js("document.querySelector('#refMarkStatus .rmClear').click()");
 await waitFor("document.querySelector('#refMarkStatus').hidden&&!document.querySelector('#rOut .w.ref-mark')",'Markierung entfernt');
 console.log('Electron: Bezüge (MACULA) im Wort-Popup und Markierung im Kapitel bestanden.');
};
