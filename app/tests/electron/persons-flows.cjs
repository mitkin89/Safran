'use strict';
// Personen (STEPBible TIPNR) in der Wortkarte: Laban in Gen 31 – Eltern, Geschwister, Kinder; Klick auf eine Verwandte öffnet deren Wortkarte
const assert=require('node:assert/strict');
module.exports=async({js,waitFor,book})=>{
 await book('Genesis');await waitFor("document.querySelector('#rTitle').textContent.includes('Genesis')",'Genesis');
 await js("document.querySelector('#rTitle').click()");
 await js(`{const j=document.querySelector('#jump');j.value='Genesis 31:47';j.dispatchEvent(new Event('input',{bubbles:true}));j.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}`);
 await waitFor(`document.querySelector('#rOut .row[data-l="47"] .cell[data-mt="1"] .w[data-m]')`,'Gen 31,47');
 // וַיִּקְרָא־לוֹ לָבָן: Laban ist Wort 2
 assert.equal(await js(`document.querySelectorAll('#rOut .row[data-l="47"] .cell[data-mt="1"] .w[data-m]')[2].textContent.replace(/[^א-ת]/g,'')`),'לבן');
 await js(`document.querySelectorAll('#rOut .row[data-l="47"] .cell[data-mt="1"] .w[data-m]')[2].click()`);
 await waitFor("document.querySelector('#wpop .wcard')",'Wort-Popup');
 await js("document.querySelector('#wpop .wcard').click()");
 await waitFor("document.querySelector('#wcBody .psSec .psPerson[open]')",'Person in der Wortkarte');
 const t=await js("document.querySelector('#wcBody .psSec .psPerson[open]').textContent");
 for(const x of [/Bethuel|Betu[eë]l/,/Rebekah|Rebekka|Riwka/,/Rachel|Rahel/,/Leah|Lea\b/])assert(x.test(t),'Verwandte '+x+': '+t.slice(0,300));
 assert(/an dieser Stelle|at this passage/.test(t),'Person der angeklickten Stelle markiert');
 assert(/Aramäer, Bruder der (Rebekka|Riwka)/.test(t),'Kennzeichnung aus DAHPN: '+t.slice(0,200));
 const tree=await js("document.querySelector('#wcBody .psSec .psPerson[open] .psFam').textContent");
 assert(/Nahor|Nachor|Milcah|Milka/.test(tree)&&/Rachel|Rahel/.test(tree),'Stammbaum Labans: '+tree.slice(0,200));
 assert(/Laban|Lawan/.test(await js("document.querySelector('#wcBody .psSec .psPerson[open] .psMe').textContent")),'Laban in der Mitte');
 // Keine Bücherliste mehr; der Namens-Chip filtert die Verteilung auf diesen Laban, ein zweiter Klick hebt den Filter auf
 assert(!(await js("!!document.querySelector('#wcBody .psSec details.psBook')")),'keine Bücherliste unter der Person');
 const total=()=>js("+document.querySelector('#wcBody .wcAll small').textContent.replace(/\\D/g,'')"),all=await total();
 await js("document.querySelector('#wcBody .psSec .psPerson[open] .psFilter').click()");
 await waitFor("document.querySelector('#wcBody .wcPsF')",'Personenfilter aktiv');
 const only=await total();assert(only>0&&only<=all,'gefilterte Belege '+only+' von '+all);
 assert.equal(await js("document.querySelector('#wcBody .psSec .psPerson[open] .psFilter').getAttribute('aria-pressed')"),'true');
 await js("document.querySelector('#wcBody .wcAll').click()");
 await waitFor("document.querySelector('#wcBookRefs .wcRefBox')",'gefilterte Stellenliste');
 assert(/Laban|Lawan/.test(await js("document.querySelector('#wcBookRefs .fmRH').textContent")),'Liste mit Personenangabe');
 await js("document.querySelector('#wcBody .wcPsF').click()");
 await waitFor("!document.querySelector('#wcBody .wcPsF')",'Filter aufgehoben');
 assert.equal(await total(),all);assert.equal(await js("document.querySelector('#wcBody .psSec .psFilter').getAttribute('aria-pressed')"),'false');
 console.log('PSF',all,only);
 await js("[...document.querySelectorAll('#wcBody .psSec .psPerson[open] .psRel')].find(b=>/Rachel|Rahel/.test(b.textContent)).click()");
 await waitFor("/רָחֵל|רחל/.test(document.querySelector('#fmHead .fmLem')?.textContent||'')&&document.querySelector('#wcBody .psSec .psPerson')",'Wortkarte Rahel mit Person');
 assert(/Jacob|Jakob|Jaakow|Israel/.test(await js("document.querySelector('#wcBody .psSec').textContent")),'Rahel: Partner Jakob');
 // Überblick „Alles zu dieser Stelle“, ganzes Kapitel 31: Fach „Personen“ oben, keine Kommentare/Parallelstellen; Klick markiert Jakob im Kapitel
 await js("document.querySelector('#dockTabs [data-panel=all]')?document.querySelector('#dockTabs [data-panel=all]').click():document.querySelector('#apBtn').click()");
 await waitFor("!document.querySelector('#allPanel').hidden&&document.querySelector('#apBody .apBox')",'Überblick');
 await js("document.querySelector('#apWhole')?.hidden||document.querySelector('#apWhole').click()");
 await waitFor("document.querySelector('#apBody .apBox[data-b=persons]:not([hidden]) [data-ps-strong]')",'Fach Personen');
 assert(!(await js("!!document.querySelector('#apBody .apBox[data-b=commentary],#apBody .apBox[data-b=parallels]')")),'keine Kommentare/Parallelstellen im Überblick');
 const order=await js("[...document.querySelectorAll('#apBody .apBox')].map(b=>b.dataset.b).filter(b=>['stats','persons','places','anet'].includes(b))");
 assert.deepEqual(order.slice(0,3),['stats','persons','places'],'Reihenfolge: '+order);
 assert(await js("(()=>{const b=[...document.querySelectorAll('#apBody .apBox')].map(x=>x.dataset.b);return b.indexOf('inscr')>=0&&b.indexOf('things')===b.indexOf('inscr')+1})()"),'Dinge folgen auf die Inschriften: '+await js("[...document.querySelectorAll('#apBody .apBox')].map(x=>x.dataset.b).join()"));
 const ps=await js("document.querySelector('#apBody .apBox[data-b=persons]').textContent");
 assert(/Laban|Lawan/.test(ps)&&/Jacob|Jakob|Jaakow|Israel/.test(ps)&&/Rachel|Rahel/.test(ps),'Personen in Gen 31: '+ps.slice(0,200));
 await js("[...document.querySelectorAll('#apBody .apBox[data-b=persons] [data-ps-strong]')].find(b=>b.dataset.psStrong==='3290').click()");
 await waitFor("!document.querySelector('#refMarkStatus').hidden&&document.querySelectorAll('#rOut .w.ref-mark').length>30",'Jakob im Kapitel markiert');
 // Leiste: Vers 1/n mit ▲▼, Aktion „Wortkarte“; ⇧-Klick fügt Laban in zweiter Farbe hinzu, „nur gemeinsame“ beschränkt auf Verse mit beiden
 await waitFor("/^1\\/\\d+/.test(document.querySelector('#refMarkStatus .rmCnt')?.textContent||'')",'erste Stelle angesprungen');
 assert(await js("!!document.querySelector('#refMarkStatus .rmAct')"),'Aktion Wortkarte in der Leiste');
 const n1=await js("+document.querySelector('#refMarkStatus .rmCnt').textContent.split('/')[1].split(' ')[0]");
 await js("document.querySelector('#refMarkStatus .rmNext').click()");
 await waitFor("/^2\\//.test(document.querySelector('#refMarkStatus .rmCnt').textContent)",'nächster Vers');
 await js("{const b=[...document.querySelectorAll('#apBody .apBox[data-b=persons] [data-ps-strong]')].find(b=>/Laban|Lawan/.test(b.textContent));b.dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}))}");
 await waitFor("document.querySelectorAll('#refMarkStatus .rmE').length===2&&document.querySelector('#rOut .w.ref-mark[data-ref-slot=\"1\"]')",'zweiter Eintrag in eigener Farbe');
 await js("document.querySelector('#refMarkStatus .rmBoth').click()");
 await waitFor("document.querySelector('#refMarkStatus .rmBoth').getAttribute('aria-pressed')==='true'",'nur gemeinsame Verse');
 const nb=await js("+(document.querySelector('#refMarkStatus .rmCnt').textContent.match(/(\\d+) Vers/)||[0,0])[1]");
 assert(nb>0&&nb<n1,'gemeinsame Verse '+nb+' < '+n1);
 await js("document.querySelector('#refMarkStatus .rmAct').click()");
 await waitFor("/לבן|לָבָן/.test(document.querySelector('#fmHead .fmLem')?.textContent||'')",'Wortkarte aus der Leiste');
 // Ort: markiert seine Erwähnungen, „Karte“ in der Leiste zeigt ihn auf der Karte
 console.log('PL',await js("[...document.querySelectorAll('#apBody [data-place]')].map(b=>b.textContent.trim()).join(' | ')"));
 await js("[...document.querySelectorAll('#apBody [data-place]')].find(b=>/Gilead|גלעד/.test(b.textContent)).click()");
 await waitFor("document.querySelectorAll('#refMarkStatus .rmE').length===1&&/Gilead|גלעד/.test(document.querySelector('#refMarkStatus .rmE').textContent)&&document.querySelectorAll('#rOut .w.ref-mark').length>=2",'Gilead markiert');
 await js("[...document.querySelectorAll('#refMarkStatus .rmAct')].find(b=>/Karte|Map/.test(b.textContent)).click()");
 await waitFor("!document.querySelector('#mapPanel').hidden",'Karte aus der Leiste');
 await js("document.querySelector('#refMarkStatus .rmClear').click()");
 console.log('Electron: Personen (TIPNR) in der Wortkarte bestanden.');
};
