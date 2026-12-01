'use strict';
// Suche „Verlinkungen“: Quelle -> Ziel und Ziel allein, mit den mitgelieferten Links eigener Bücher.
const assert=require('node:assert/strict');
module.exports=async({js,waitFor})=>{
 await js("document.querySelector('header nav [data-tab=search]').click();document.querySelector('#sLinksTab').click()");
 assert.equal(await js("document.querySelector('#sLinks').hidden"),false);
 assert.equal(await js("document.querySelector('#sText').hidden"),true);
 await js("document.querySelector('#lkSrc').value='Graetz, Geschichte der Juden';document.querySelector('#lkTgt').value='Berakhot';document.querySelector('#lkGo').click()");
 await waitFor("document.querySelector('#sOut .lkRow')",'Treffer Quelle→Ziel');
 assert(await js("[...document.querySelectorAll('#sOut .lkRow')].every(r=>r.textContent.includes('Graetz')&&r.textContent.includes('Berakhot'))"));
 await js("document.querySelector('#lkSrc').value='';document.querySelector('#lkTgt').value='Mishnah Peah 6';document.querySelector('#lkGo').click()");
 await waitFor("[...document.querySelectorAll('#sOut .lkRow')].some(r=>r.textContent.includes('Flora der Juden'))",'Treffer nur Ziel');
 assert(await js("[...document.querySelectorAll('#sOut .lkRow')].every(r=>/Mishnah Peah 6/.test(r.querySelectorAll('a')[1].dataset.ref))"));
 await js("document.querySelector('#lkSrc').value='';document.querySelector('#lkTgt').value='';document.querySelector('#lkGo').click()");
 await waitFor("document.querySelector('#lkInfo').textContent.includes('Quelle oder ein Ziel')",'Leere Eingabe');
 await js("document.querySelector('#sTextTab').click()");
 assert.equal(await js("document.querySelector('#sLinks').hidden"),true);
 // Hinweis am Werkzeuge-Knopf: Zahl der Orte (Karte), nur bei geschlossener Leiste
 await js("for(const id of ['mapBtn','tpBtn','lkBtn','tcBtn'])document.getElementById(id).hidden=true;document.getElementById('studyBtn').classList.remove('active')");
 await waitFor("document.querySelector('#studyBtn .studyDot').hidden",'Zähler leer');
 await js("document.getElementById('mapBtn').innerHTML='🗺<span class=\"bl\">Karte</span> 5';document.getElementById('mapBtn').hidden=false;");
 await waitFor("document.querySelector('#studyBtn .studyDot').textContent==='5'",'Zahl der Orte');
 await js("document.getElementById('tpBtn').hidden=false");await new Promise(r=>setTimeout(r,100));
 assert.equal(await js("document.querySelector('#studyBtn .studyDot').textContent"),'5','Themen zählen nicht mit');
 assert((await js("document.getElementById('studyBtn').title")).includes('Karte (5)'));
 await js("document.getElementById('studyBtn').classList.add('active')");
 assert.equal(await js("getComputedStyle(document.querySelector('#studyBtn .studyDot')).display"),'none');
};
