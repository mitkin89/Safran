'use strict';
// Sprungfeld oben: Verlauf beim Anklicken, Wortkarte für Namen und hebräische Wörter, Orte, ANET-Stichwörter, Suche im Buch und Wörterbuch
const assert=require('node:assert/strict');
module.exports=async({js,waitFor,book})=>{
 await book('Genesis');await waitFor("document.querySelector('#rTitle').textContent.includes('Genesis')",'Genesis');
 const rows="[...document.querySelectorAll('#suggest:not([hidden]) .si')].map(x=>x.textContent)";
 const type=async v=>{await js(`{const j=document.querySelector('#jump');j.value=${JSON.stringify(v)};j.dispatchEvent(new Event('input',{bubbles:true}))}`);};
 // Anklicken ohne Tippen: zuletzt geöffnete Stellen statt „Suche nach Genesis …“
 await js("document.querySelector('#rTitle').click()");
 await waitFor("!document.querySelector('#suggest').hidden&&document.querySelector('#suggest .sh')",'Verlauf beim Anklicken');
 assert(await js(`${rows}.some(t=>t.includes('Genesis'))`),'Verlauf nennt Genesis');
 assert(!(await js(`${rows}.some(t=>/Suche nach|Search for/.test(t))`)),'keine Suche nach dem eigenen Titel');
 // biblischer Name: Wortkarte, Ort auf der Karte
 await type('Laban');
 await waitFor(`${rows}.some(t=>t.includes('📇')&&t.includes('Laban'))`,'Wortkarte für Laban');
 await waitFor(`${rows}.some(t=>t.startsWith('👤')&&t.includes('Aramäer'))`,'Person Laban mit DAHPN-Kennzeichnung');
 assert(!(await js(`${rows}.some(t=>t.includes('in allen Werken')||t.includes('in all works'))`)),'keine Konkordanzsuche');
 assert(await js(`${rows}.some(t=>t.includes('Wörterbuch')||t.includes('dictionary'))`),'Wörterbuch angeboten');
 assert(await js(`${rows}.some(t=>/in Genesis/.test(t))`),'Suche im offenen Buch angeboten');
 await type('אבימל'); // Wortanfang genügt
 await waitFor(`${rows}.some(t=>t.includes('📇')&&t.includes('Abimelech'))&&${rows}.filter(t=>t.startsWith('👤')).length>=3`,'Abimelech schon beim Tippen');
 await type('Henoch');
 await waitFor(`${rows}.filter(t=>t.startsWith('👤')).length>=2`,'mehrere Personen Henoch');
 await js(`{const i=${rows}.findIndex(t=>t.startsWith('👤')&&/7 Stellen|7 places/.test(t));document.querySelectorAll('#suggest .si')[i].dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))}`);
 await waitFor("document.querySelector('#fmHead .psKopf .psPerson')",'Wortkarte mit dieser Person');
 assert(/Methuselah|Metuschelach/.test(await js("document.querySelector('#fmHead .psKopf .psPerson').textContent")),'Henoch, Vater Metuschelachs');
 await js("document.querySelector('#rTitle').click()");
 await type('Lachisch');
 await waitFor(`${rows}.some(t=>t.startsWith('🗺')&&/Lachish/.test(t))`,'Ort Lachisch');
 await js(`{const i=${rows}.findIndex(t=>t.startsWith('🗺'));document.querySelectorAll('#suggest .si')[i].dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))}`);
 await waitFor("!document.querySelector('#mapPanel').hidden&&window.__MP.sel>=0&&/Lachish/.test(document.querySelector('#mapInfo h4')?.textContent||'')",'Karte zeigt Lachisch');
 // ANET-Stichwort
 await js("document.querySelector('#rTitle').click()");await type('Passa');
 await waitFor(`${rows}.some(t=>t.startsWith('🏛'))`,'ANET-Stichwort Passa');
 await js(`{const i=${rows}.findIndex(t=>t.startsWith('🏛'));document.querySelectorAll('#suggest .si')[i].dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))}`);
 await waitFor("!document.querySelector('#anetPanel').hidden&&document.querySelector('#anFilter').value==='Passa'&&document.querySelector('#anBody [data-cos-id],#anBody [data-tuat-id]')",'ANET-Katalog mit Passa');
 // Themen als eigene Gruppe, vor den Suchen
 await js("document.querySelector('#rTitle').click()");await type('Schabbat');
 await waitFor("[...document.querySelectorAll('#suggest:not([hidden]) .sh')].some(x=>/^(Themen|Topics)$/.test(x.textContent))&&[...document.querySelectorAll('#suggest .si')].some(x=>/710/.test(x.textContent))",'Themen in den Vorschlägen');
 // hebräisches Wort: Wortkarte
 await js("document.querySelector('#rTitle').click()");await type('לבן');
 await waitFor(`${rows}.some(t=>t.includes('📇'))`,'Wortkarte für לבן');
 await js(`{const i=${rows}.findIndex(t=>t.includes('📇'));document.querySelectorAll('#suggest .si')[i].dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))}`);
 await waitFor("!document.querySelector('#formsPanel').hidden&&document.querySelector('#fmHead .fmLem')",'Wortkarte geöffnet');
 // Stellenformate: deutsche Kommaschreibung, Kürzel, Sefaria-Link
 const enter=async v=>{await js("document.querySelector('#rTitle').click()");await type(v);await js("document.querySelector('#jump').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))");};
 await enter('1 Mo 29,3');
 await waitFor("/\\b29\\b/.test(document.querySelector('#rSection').selectedOptions[0]?.textContent||'')&&!document.querySelector('#rOut .sres')&&document.querySelector('#rOut .row[data-l=\"3\"]')",'Kommaschreibung öffnet Kapitel 29');
 assert(!(await js("document.querySelector('#passDlg').open")),'kein Stellenfenster für 29,3');
 await enter('https://www.sefaria.org/Genesis.30.2?lang=bi');
 await waitFor("/\\b30\\b/.test(document.querySelector('#rSection').selectedOptions[0]?.textContent||'')&&document.querySelector('#rOut .row[data-l=\"2\"]')",'Sefaria-Link öffnet Genesis 30');
 await enter('Gen 1,1-2,4');
 await waitFor("document.querySelector('#passDlg').open&&document.querySelectorAll('#passOut .pgb').length===2",'Bereich über Kapitelgrenze');
 assert(/2:?.*1–4|1–4/.test(await js("document.querySelectorAll('#passOut .pgh')[1].textContent")),'zweiter Block endet bei 2,4');
 // Stellenfenster: Knöpfe je Abschnitt, Übersetzung zuschaltbar
 assert.equal(await js("document.querySelectorAll('#passOut .pgact').length"),2,'Knöpfe je Abschnitt');
 // Übersetzung zuschalten: das Fenster baut sich neu auf und behält die Abschnitte (ist schon eine Übersetzung gewählt, kommt keine Spalte dazu)
 await js("{const c=document.querySelector('#passTr');c.checked=!c.checked;c.dispatchEvent(new Event('change',{bubbles:true}))}");
 await waitFor("document.querySelectorAll('#passOut .pgb').length===2&&document.querySelector('#passTr')",'Fenster nach Umschalten');
 await js("{const c=document.querySelector('#passTr');c.checked=!c.checked;c.dispatchEvent(new Event('change',{bubbles:true}))}");
 await waitFor("document.querySelectorAll('#passOut .pgb').length===2",'Fenster nach Zurückschalten');
 // Schriftgröße: A+ vergrößert den Text des Fensters
 const fs0=await js("parseFloat(getComputedStyle(document.querySelector('#passOut .pgb')).fontSize)");
 await js("document.querySelector('#passOut [data-pa=\"fs+\"]').click()");
 assert(await js("parseFloat(getComputedStyle(document.querySelector('#passOut .pgb')).fontSize)")>fs0,'A+ vergrößert die Schrift');
 await js("document.querySelector('#passOut [data-pa=\"fs-\"]').click()");
 await js("document.querySelector('#passDlg').close()");
 console.log('Electron: Sprungfeld mit Verlauf, Wortkarte, Orten, ANET-Stichwörtern und weiteren Suchzielen bestanden.');
};
