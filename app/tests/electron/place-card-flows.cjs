'use strict';
// Wortkarte eines Ortes: Ereignisse aus der Karte, Orte in der Nähe, „Im Tanach suchen“
const assert=require('node:assert/strict');
module.exports=async({js,waitFor,book})=>{
 await book('Genesis');await waitFor("document.querySelector('#rTitle').textContent.includes('Genesis')",'Genesis');
 await js("document.querySelector('#rTitle').click()");
 await js(`{const j=document.querySelector('#jump');j.value='Jericho';j.dispatchEvent(new Event('input',{bubbles:true}))}`);
 const rows="[...document.querySelectorAll('#suggest:not([hidden]) .si')].map(x=>x.textContent)";
 await waitFor(`${rows}.some(t=>t.includes('📇')&&/Jericho/.test(t))`,'Wortkarte Jericho im Sprungfeld');
 await js(`{const i=${rows}.findIndex(t=>t.includes('📇')&&/Jericho/.test(t));document.querySelectorAll('#suggest .si')[i].dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))}`);
 await waitFor("document.querySelector('#wcBody .plSec .plNb')",'Ort mit Orten in der Nähe');
 const t=await js("document.querySelector('#wcBody .plSec').textContent");
 assert(/Jericho/.test(t)&&/km/.test(t),'Ort Jericho: '+t.slice(0,200));
 const near=await js("[...document.querySelectorAll('#wcBody .plSec .plNb')].map(b=>b.textContent.split(' ')[0])");
 assert.equal(new Set(near).size,near.length,'Nachbarorte ohne Doppelte: '+near);
 assert(near.includes('Gilgal'),'Gilgal in der Nähe');
 // Ereignisse: dieselben wie im Kartenfenster des Ortes (im Testprofil ohne Gliederung von Josua ggf. leer)
 await new Promise(r=>setTimeout(r,1500));
 const evCard=await js("document.querySelectorAll('#wcBody .plSec .plEv .olr.ev').length");
 await js("window.__mapQGo(window.__mapPlacesForHe('יְרִיחוֹ')[0])");
 await waitFor("!document.querySelector('#mapPanel').hidden&&window.__MP.sel>=0",'Karte Jericho');
 await new Promise(r=>setTimeout(r,1500));
 const evMap=await js("document.querySelectorAll('#mapInfo .olr.ev').length");
 assert.equal(evCard,evMap,'gleiche Ereignisse in Wortkarte und Karte');
 // Ort in der Nähe: Karte zeigt ihn
 await js("document.querySelector('#wcBody .plSec .plNb').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden&&window.__MP.sel>=0",'Karte mit Nachbarort');
 // Karte offen, aber hinter dem Reiter der Wortkarte: „Auf der Karte zeigen“ holt sie nach vorn
 await js("document.querySelector('#dockTabs [data-panel=forms]').click()");
 await waitFor("document.querySelector('#dockTabs [data-panel=forms]').getAttribute('aria-selected')==='true'&&document.querySelector('#wcBody .plSec .plMap')",'Wortkarte wieder vorn');
 await js("window.__MP.sel=-1;document.querySelector('#wcBody .plSec .plMap').click()");
 await waitFor("document.querySelector('#dockTabs [data-panel=map]').getAttribute('aria-selected')==='true'&&!document.querySelector('#mapPanel').hidden&&window.__MP.sel>=0",'Karte vorn mit dem Ort');
 await js("document.querySelector('#dockTabs [data-panel=forms]').click()");
 await waitFor("document.querySelector('#formsPanel .wsearch')",'Wortkarte für die Suche');
 // „Im Tanach suchen“ öffnet die Suche
 await js("document.querySelector('#formsPanel .wsearch').click()");
 await waitFor("document.querySelector('#sq').value==='יריחו'",'Suche geöffnet');
 await waitFor("document.querySelector('#sGo').textContent==='Suchen'",'Suche abgeschlossen (im Testprofil ist nur Genesis installiert, dort kein Jericho)',90000);
 assert.equal(await js("document.querySelectorAll('#sCatTree input:checked').length"),0,'keine Einschränkung auf Bücher');
 console.log('Electron: Wortkarte eines Ortes (Ereignisse, Nähe, Suche) bestanden.');
};
