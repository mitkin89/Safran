'use strict';
// Überblick: Fach „Dinge“ (SDBH-Kategorien) – Klick markiert im Kapitel; Kategoriesuche im ganzen Tanach springt und markiert
const assert=require('node:assert/strict');
module.exports=async({js,waitFor,book})=>{
 await book('Genesis');await waitFor("document.querySelector('#rTitle').textContent.includes('Genesis')",'Genesis');
 await js("document.querySelector('#rTitle').click()");
 await js(`{const j=document.querySelector('#jump');j.value='Genesis 31:46';j.dispatchEvent(new Event('input',{bubbles:true}));j.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}`);
 await waitFor(`document.querySelector('#rOut .row[data-l="46"] .cell[data-mt="1"] .w[data-m]')`,'Gen 31,46');
 await js("document.querySelector('#dockTabs [data-panel=all]')?document.querySelector('#dockTabs [data-panel=all]').click():document.querySelector('#apBtn').click()");
 await waitFor("!document.querySelector('#allPanel').hidden&&document.querySelector('#apBody .apBox')",'Überblick');
 await js("document.querySelector('#apWhole')?.hidden||document.querySelector('#apWhole').click()");
 await waitFor("document.querySelector('#apBody .apBox[data-b=things]:not([hidden]) [data-th-pos]')",'Fach Dinge');
 const order=await js("[...document.querySelectorAll('#apBody .apBox')].map(b=>b.dataset.b).filter(b=>['stats','persons','places','anet','inscr','things'].includes(b))");
 assert.deepEqual(order,['stats','persons','places','anet','inscr','things'],'Reihenfolge: '+order);
 const t=await js("document.querySelector('#apBody .apBox[data-b=things]').textContent");
 assert(/Stein/.test(t),'Stein in Gen 31: '+t.slice(0,300));
 await js("[...document.querySelectorAll('#apBody .apBox[data-b=things] [data-th-pos]')].find(b=>/אבן/.test(b.textContent.replace(/[\u0591-\u05C7]/g,''))).click()");
 await waitFor("!document.querySelector('#refMarkStatus').hidden&&document.querySelectorAll('#rOut .w.ref-mark').length>=2",'Steine markiert');
 // Kategorie im Tanach: Stein (Stoffe) – Ergebnisliste, Sprung, Markierung
 await js("[...document.querySelectorAll('#apBody .apBox[data-b=things] .apThSearch')].find(b=>b.nextElementSibling?.textContent.includes('Stein')).click()");
 await waitFor("document.querySelector('#apBody .apThRes .apThWord')",'Kategoriesuche: Wörter der Gruppe',120000);
 await js("[...document.querySelectorAll('#apBody .apThRes .apThWord')].find(b=>/אבן/.test(b.textContent.replace(/[\u0591-\u05C7]/g,''))).click()");
 await waitFor("document.querySelector('#apBody .apThRes [data-th-ref]')",'Stellen von Stein');
 const res=await js("document.querySelector('#apBody .apThRes').textContent");
 assert(/1 Mose|Genesis/.test(res),'Treffer in Genesis');
 await js("[...document.querySelectorAll('#apBody .apThRes [data-th-ref]')].find(a=>a.dataset.thBook==='Genesis'&&a.dataset.thRef==='28:11').click()");
 await waitFor("/\\b28\\b/.test(document.querySelector('#rSection').selectedOptions[0]?.textContent||'')&&document.querySelectorAll('#rOut .w.ref-mark').length>=2",'Sprung nach Gen 28 mit Markierung');
 await js("document.querySelector('#refMarkStatus .rmClear').click()");
 console.log('Electron: Dinge im Überblick und Kategoriesuche bestanden.');
};
