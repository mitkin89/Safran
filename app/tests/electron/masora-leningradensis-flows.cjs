"use strict";
// Eigene Lesung der Masora des Codex Leningradensis im Masora-Fenster (Jesaja 3 und 40).
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async({win,js,waitFor,book})=>{
 const shot=async n=>{if(!process.env.SAFRAN_SHOT)return;win.showInactive();await new Promise(r=>setTimeout(r,500));fs.writeFileSync(process.env.SAFRAN_SHOT.replace('.png','-'+n+'.png'),(await win.webContents.capturePage()).toPNG());};
 const go=async(c,v)=>{await js(`document.querySelector('#rSection').value='${c-1}';document.querySelector('#rSection').dispatchEvent(new Event('change',{bubbles:true}))`);
  await waitFor(`document.querySelector('#rOut .row[data-l="${v}"]')&&document.querySelector('#rSection').value==='${c-1}'`,'Kapitel '+c);await new Promise(r=>setTimeout(r,300));
  await js(`document.querySelector('#rOut .row[data-l="${v}"] .verse-tool').click()`);};
 await book('Isaiah');await waitFor("document.querySelector('#rSection option[value=\"39\"]')",'Jesaja');
 await go(40,18);await js("if(document.querySelector('#dockTabs').hidden)document.querySelector('#studyBtn').click();document.querySelector('#dockTabs [data-panel=masora]').click()");
 await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('40:18')&&document.querySelectorAll('.masora-primary .masora-entry').length===3",'Noten zu Jes 40,18');
 await waitFor("/Viermal/.test(document.querySelector('.masora-primary').textContent)",'deutsche Fassung');
 await js("[...document.querySelectorAll('.masora-primary .masora-entry-head .masora-word')].find(b=>b.textContent.includes('ואל מי')).click()");
 await waitFor("document.querySelectorAll('#rOut .tc-mt-selected').length===2",'Wortgruppe markiert');await shot('40');
 await js("document.querySelector('#masoraWhole').click()");await waitFor("document.querySelectorAll('.masora-primary .masora-entry').length>30",'ganzes Blatt');
 await go(3,1);await js("document.querySelector('#masoraScope').value='verse';document.querySelector('#masoraScope').dispatchEvent(new Event('change',{bubbles:true}))");
 await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('3:1')&&document.querySelector('[data-masora-context^=\"leningradensis-\"]')",'Jes 3,1');
 // „משען“ steht dreimal im Vers; nur das gemeinte Wort wird markiert
 await js("[...document.querySelectorAll('.masora-primary .masora-word-group')].find(g=>g.querySelector('[data-masora-context^=\"leningradensis-F221B-mp-3.1-9\"]')).querySelector('.masora-entry-head .masora-word').click()");
 await waitFor("document.querySelectorAll('#rOut .tc-mt-selected').length===1",'nur ein Wort markiert');
 await js("document.querySelector('[data-masora-context^=\"leningradensis-\"] .masora-page-source').open=true");await shot('3');
 assert.match(await js("document.querySelector('[data-masora-context^=\"leningradensis-\"] .masora-page-source').textContent"),/KI-gestützt/);
 await go(53,5);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('53:5')&&document.querySelector('[data-masora-context^=\"leningradensis-\"]')",'Jes 53,5');await shot('53');
 await go(3,1);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('3:1')",'zurück');
 await js("document.querySelector('#masoraWhole').click()");await waitFor("[...document.querySelectorAll('.masora-page-source p')].some(p=>p.textContent.startsWith('Vat.Urb.ebr.1'))&&document.querySelector('[data-masora-context^=\"leningradensis-\"]')",'neben den Heidelberger Handschriften');
 await js("document.querySelector('#masoraWhole').click()");await book('Jeremiah');await waitFor("document.querySelector('#rSection option[value=\"51\"]')&&document.querySelectorAll('#rSection option').length===52",'Jeremia');
 await go(31,34);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('31:34')&&document.querySelector('[data-masora-context^=\"leningradensis-F263\"]')",'Jer 31,34');await shot('jer');
 await book('Ezekiel');await waitFor("document.querySelectorAll('#rSection option').length===48",'Ezechiel');
 await go(1,3);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('1:3')&&document.querySelector('[data-masora-context^=\"leningradensis-F276B-Ez\"]')",'Ez 1,3');await shot('ez');
 await book('Jonah');await waitFor("document.querySelectorAll('#rSection option').length===4",'Jona');
 await go(1,2);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('1:2')&&document.querySelector('[data-masora-context^=\"leningradensis-F312B-Jonah\"]')",'Jona 1,2');await shot('jona');
 await book('Joshua');await waitFor("document.querySelectorAll('#rSection option').length===24",'Josua');
 await go(1,8);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('1:8')&&document.querySelector('[data-masora-context^=\"leningradensis-F121B\"]')",'Jos 1,8');await shot('jos');
 await book('Judges');await waitFor("document.querySelectorAll('#rSection option').length===21",'Richter');
 await go(5,3);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('5:3')&&document.querySelector('[data-masora-context^=\"leningradensis-F138B\"]')",'Ri 5,3');await shot('ri');
 await book('II Samuel');await waitFor("document.querySelectorAll('#rSection option').length===24",'2 Samuel');
 await go(22,3);await waitFor("document.querySelector('#masoraPlace').textContent.endsWith('22:3')&&document.querySelector('[data-masora-context^=\"leningradensis-F182A\"]')",'2 Sam 22,3');await shot('sam');
};
