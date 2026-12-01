'use strict';
// Suche „Verlinkungen“: Quelle -> Ziel und Ziel allein, mit den mitgelieferten Links eigener Bücher.
const assert=require('node:assert/strict');
module.exports=async({js,waitFor})=>{
 await js("document.querySelector('header nav [data-tab=search]').click();document.querySelector('#sLinksTab').click()");
 assert.equal(await js("document.querySelector('#sLinks').hidden"),false);
 assert.equal(await js("document.querySelector('#sTools').hidden"),true,'Treffer sammeln gehört nur zur Textsuche');
 assert.equal(await js("document.querySelector('#sText').hidden"),true);
 await js("document.querySelector('#lkSrc').value='Graetz, Geschichte der Juden';document.querySelector('#lkTgt').value='Berakhot';document.querySelector('#lkGo').click()");
 await waitFor("document.querySelector('#sOut .lkCard')",'Treffer Quelle→Ziel');
 assert(await js("[...document.querySelectorAll('#sOut .lkCard')].every(r=>r.textContent.includes('Graetz')&&r.textContent.includes('Berakhot'))"));
 await js("document.querySelector('#lkSrc').value='';document.querySelector('#lkTgt').value='Mishnah Peah 6';document.querySelector('#lkGo').click()");
 await waitFor("[...document.querySelectorAll('#sOut .lkCard .lkSrcTxt')].some(e=>/^Text zu /.test(e.textContent))&&[...document.querySelectorAll('#sOut .lkCard .lkTgtTxt')].some(e=>/^Text zu Mishnah Peah 6/.test(e.textContent))",'Textstellen von Quelle und Ziel');
 await waitFor("[...document.querySelectorAll('#sOut .lkCard')].some(r=>r.textContent.includes('Flora der Juden'))",'Treffer nur Ziel');
 assert(await js("[...document.querySelectorAll('#sOut .lkCard')].every(r=>/Mishnah Peah 6/.test(r.querySelectorAll('a')[1].dataset.ref))"));
 await js("document.querySelector('#lkSrc').value='';document.querySelector('#lkTgt').value='';document.querySelector('#lkGo').click()");
 await waitFor("document.querySelector('#lkInfo').textContent.includes('Quelle oder ein Ziel')",'Leere Eingabe');
 // Bücherspalte erscheint auch hier; angekreuzte Bücher zählen als Quelle
 assert.equal(await js("document.querySelector('#sCatPanel').hidden"),false);
 assert((await js("document.querySelector('#sCatHint').textContent")).includes('Quelle'));
 // Vorschau beim Tippen im Quelle-Feld und im Filter der Bücherspalte
 for(const sel of ['#lkSrc','#sCatFilter']){
  await js(`{const i=document.querySelector('${sel}');i.focus();i.value='gen';i.dispatchEvent(new Event('input',{bubbles:true}))}`);
  await waitFor("!document.querySelector('#suggest').hidden&&document.querySelector('#suggest').textContent.includes('Genesis')",'Vorschau '+sel);
  await js("document.querySelector('#suggest').hidden=true;document.querySelector('"+'${sel}'.replace('${sel}',sel)+"').value=''");
  await js(`document.querySelector('${sel}').dispatchEvent(new Event('input',{bubbles:true}))`);
 }
 await js("document.querySelector('#lkSrc').value='';document.querySelector('#lkTgt').value='';const c=document.querySelector('#sCatTree input[data-st=\"Genesis\"]');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))");
 await js("document.querySelector('#lkGo').click()");
 await waitFor("!document.querySelector('#lkInfo').textContent.includes('Quelle oder ein Ziel')&&!document.querySelector('#lkInfo').textContent.includes('Suche')",'Suche mit angekreuztem Buch');
 // „Im Buch“ im Reiter Verlinkungen: bleibt dort und kreuzt das offene Buch an
 await js("document.querySelector('#sCatTree').querySelectorAll('input:checked').forEach(c=>{c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}))});document.querySelector('#bookSearch').click()");
 await waitFor("document.querySelector('#tab-search')&&!document.querySelector('#tab-search').hidden&&!document.querySelector('#sLinks').hidden&&document.querySelector('#sCatTree input[data-st]:checked')",'Im Buch bleibt bei Verlinkungen');
 // Autor im Vorschlag (aus dem Versionsnamen)
 await js("{const i=document.querySelector('#lkSrc');i.focus();i.value='westm';i.dispatchEvent(new Event('input',{bubbles:true}))}");
 await waitFor("!document.querySelector('#suggest').hidden&&/Westminster/.test(document.querySelector('#suggest').textContent)",'Autor in der Vorschau');
 await js("document.querySelector('#suggest').hidden=true");
 await js("document.querySelector('#sTextTab').click()");
 assert.equal(await js("document.querySelector('#sTools').hidden"),false);
 assert.equal(await js("document.querySelector('#sLinks').hidden"),true);
 // Hinweis am Werkzeuge-Knopf: Punkt für Orte (Karte), nur bei geschlossener Leiste
 await js("for(const id of ['mapBtn','tpBtn','lkBtn','tcBtn'])document.getElementById(id).hidden=true;document.getElementById('studyBtn').classList.remove('active')");
 await waitFor("document.querySelector('#studyBtn .studyDot').hidden",'Zähler leer');
 await js("document.getElementById('mapBtn').innerHTML='🗺<span class=\"bl\">Karte</span> 5';document.getElementById('mapBtn').hidden=false;");
 await waitFor("!document.querySelector('#studyBtn .studyDot').hidden",'Punkt für Orte');
 await js("document.getElementById('tpBtn').hidden=false");await new Promise(r=>setTimeout(r,100));
 assert.equal(await js("document.querySelector('#studyBtn .studyDot').textContent"),'','nur ein Punkt, keine Zahl');
 assert((await js("document.getElementById('studyBtn').title")).includes('Karte (5)'));
 await js("document.getElementById('studyBtn').classList.add('active')");
 assert.equal(await js("getComputedStyle(document.querySelector('#studyBtn .studyDot')).display"),'none');
};
