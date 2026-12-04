'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
// ANET-Reiter (COS-Randverweise) und das Fach im Überblick.
module.exports=async({win,js,waitFor,book})=>{
 await book('Genesis');await waitFor("document.querySelector('#rTitle').textContent.includes('Genesis')",'Genesis');
 await js("document.querySelector('#rSection').value='0';document.querySelector('#rSection').dispatchEvent(new Event('change',{bubbles:true}))");
 await waitFor("document.querySelector('#rOut .row[data-l=\"1\"] .w')",'Lesetext');
 await waitFor("!document.querySelector('#anBtn').hidden",'ANET-Knopf für ein Buch des Tanach');
 await js("document.querySelector('#anBtn').click()");
 await waitFor("!document.querySelector('#anetPanel').hidden&&document.querySelector('#anBody .anE')",'ANET-Fenster mit Einträgen');
 assert.match(await js("document.querySelector('#anTitle').textContent"),/Genesis 1|1\. Mose 1|Bereschit 1|1/);
 const n=await js("document.querySelectorAll('#anBody .anE').length");assert(n>10,'viele Parallelen zu Gen 1: '+n);
 assert(await js("[...document.querySelectorAll('#anBody .anE')].some(e=>e.textContent.includes('COS 1.111'))"),'Enuma Elisch zu Gen 1');
 assert(await js("document.querySelectorAll('#anBody [data-cos-id=\"1.111\"] .anCtx').length===1"),'nach Vers: Datierung/Namen nur beim ersten Vorkommen eines Textes');
 assert(await js("[...document.querySelectorAll('#anBody .anE .anTu')].some(e=>/TUAT III\\/4, S\\. 565/.test(e.textContent))"),'COS 1.111 verweist auf Enuma Elisch in TUAT III/4');
 assert(await js("[...document.querySelectorAll('#anBody .anE a.anRead')].some(a=>/archive\\.org\\/details\\/gtu_32400005669209_1\\/page\\/108\\//.test(a.dataset.url)&&a.textContent.includes('AOT²'))"),'COS 1.111 verlinkt AOT², S. 108 bei archive.org (📖)');
 assert(await js("window.AnetExternal.allowed('https://cal.huc.edu/get_a_chapter.php?file=13200&sub=202&cset=T')"),'CAL ist als Lesetext-Quelle erlaubt');
 assert(await js("window.TUAT_DATA.s['3.46'].d[0][1]==='n69'"),'Sachau 1911: Passahbrief S. 36');
 assert(await js("!!window.ANET_CTX&&window.ANET_CTX.c['1.111'][3].length>0"),'Kontextdaten (Gottheiten zu Enuma Elisch) geladen');
 assert(await js("[...document.querySelectorAll('#anBody .anCtxD')].every(e=>!/Chr/.test(e.textContent))"),'Datierung ohne „Chr.“');
 assert(await js("!!document.querySelector('#anBody .anE a.anCos[data-cos=\"1.111\"]')"),'COS-Nummer im Kapitel ist ein Link');
 await js("document.querySelector('#anAll').click()");await js("{const f=document.querySelector('#anFilter');f.value='Tiamat';f.dispatchEvent(new Event('input'))}");
 await waitFor("[...document.querySelectorAll('#anBody .anE')].some(e=>e.textContent.includes('COS 1.111'))",'Katalogsuche findet Texte über Namen (Tiamat → COS 1.111)');
 await js("{const f=document.querySelector('#anFilter');f.value='David';f.dispatchEvent(new Event('input'))}");
 await waitFor("[...document.querySelectorAll('#anBody .anE')].some(e=>/COS 2\\.39/.test(e.textContent))",'Suche „David“ findet die Tel-Dan-Stele (COS 2.39)');
 assert(await js("![...document.querySelectorAll('#anBody .anE')].some(e=>/Die Inschrift des Katwas/.test(e.textContent))"),'Übersetzernamen (J. David Hawkins) zählen nicht als Treffer');
 assert(await js("![...document.querySelectorAll('#anBody .anE .anW')].some(e=>/Vorwort \\. \\./.test(e.textContent))"),'Kein Inhaltsverzeichnis-Rest im Katalog');
 await js("{const f=document.querySelector('#anFilter');f.value='';f.dispatchEvent(new Event('input'))}");await js("document.querySelector('#anAll').click()");
 // The UI separates provenance evidence from coordinate references and discloses gaps.
 await waitFor("document.querySelector('#anBody [data-cos-id=\"1.111\"] .anSources')",'Geographic source details');
 assert(await js("(async()=>{const d=document.querySelector('#anBody [data-cos-id=\\'1.111\\'] .anSources'),s=d.querySelector('summary'),row=d.closest('.anE,.anG')||d.parentElement,rel=()=>{const x=s.getBoundingClientRect(),y=row.getBoundingClientRect();return {top:x.top-y.top,left:x.left-y.left}},a=rel();d.open=true;await new Promise(r=>requestAnimationFrame(r));const b=rel();d.open=false;return Math.abs(a.top-b.top)<1&&Math.abs(a.left-b.left)<1})()"),'ⓘ bleibt beim Aufklappen an seiner Stelle');
 await js("document.querySelector('#anBody [data-cos-id=\"1.111\"] .anSources').open=true");
 assert(await js("document.querySelector('#anBody [data-cos-id=\"1.111\"] .anSources a[data-url=\"https://cdli.earth/artifacts/365278\"]')!==null"),'Enuma elish now has a specific manuscript record');
 assert(await js("!/konkreter Objekt|specific object/.test(document.querySelector('#anBody [data-cos-id=\"1.111\"] .anSources').textContent)"),'A verified manuscript no longer has the missing-evidence warning');
 assert(await js("[...document.querySelectorAll('#anBody .anSources a')].some(a=>a.dataset.url.includes('cdli.earth/artifacts/'))"),'Exact public catalogue records are linked');
 assert(await js("[...document.querySelectorAll('#anBody .anSources a')].every(a=>a.href.startsWith('https://'))"),'Source links are usable HTTPS URLs');
 assert(await js("[...document.querySelectorAll('#anBody .anSourceGroup > b')].every(b=>!/Koordinatenquelle|Coordinate source/.test(b.textContent))"),'Coordinate source category is hidden while object sources remain available');
 // Findspots are not repeated on every entry; a red dot on the map button signals that there are places.
 assert(await js("!document.querySelector('#anBody [data-an-site]')"),'No per-entry findspot chips');
 await waitFor("document.querySelector('#anMap').classList.contains('hasSites')",'Red dot on the map button');
 // The map uses only rendered entries, de-duplicates COS identities and preserves uncertainty.
 await js("document.querySelector('#anMap').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden&&window.__MP.over?.siteNames",'ANET findspots on map');
 assert(await js("Object.values(window.__MP.over.siteNames).some(n=>/Nineveh|Ninive/.test(n)&&/uncertain|unsicher/.test(n))"),'Representative literary sites visibly marked uncertain');
 await js("document.querySelector('#mapClose').click();document.querySelector('#anBtn').click()");
 const count=await js("window.__MP.cur.length");assert(count>0,'Map has findspots');
 await js("{const f=document.querySelector('#anFilter');f.value='no-such-cos-entry-xyz';f.dispatchEvent(new Event('input'));document.querySelector('#anMap').click()}");
 await waitFor("/no findspot|kein Fundort/.test(document.querySelector('#anMap').title)",'Empty results explain missing sites');
 await js("{const f=document.querySelector('#anFilter');f.value='';f.dispatchEvent(new Event('input'))}");
 // Katalog „Alle Texte“
 await js("document.querySelector('#anAll').click()");
 await waitFor("document.querySelectorAll('#anBody details.tuBand').length>=28",'TUAT-Katalog nach Bänden');
 await js("{const f=document.querySelector('#anFilter');f.value='Feldkauf in Ugarit';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelector('#anBody [data-tuat-id=\"T0046\"] .anSources')",'TUAT identity with unresolved object evidence');
 assert(await js("/konkreter Objekt|specific object/.test(document.querySelector('#anBody [data-tuat-id=\"T0046\"] .anSources').textContent)"),'Remaining missing object-level provenance is disclosed');
 await js("{const f=document.querySelector('#anFilter');f.value='Gilgamesch-Epos';f.dispatchEvent(new Event('input'))}");
 await waitFor("[...document.querySelectorAll('#anBody .tuE')].some(e=>e.textContent.includes('TUAT III/4')&&e.textContent.includes('COS 1.132'))",'Katalogsuche mit COS-Zuordnung');
 await js("document.querySelector('#anMap').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden&&Object.values(window.__MP.over.siteNames).some(n=>/Nineveh|Ninive/.test(n))",'TUAT catalogue shares COS geography');
 await js("document.querySelector('#mapClose').click();document.querySelector('#anBtn').click()");
 // Museum-number provenance for an independent TUAT text.
 await js("{const f=document.querySelector('#anFilter');f.value='VAT 13719';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelector('#anBody [data-tuat-id=\"T0570\"]')&&document.querySelector('#anMap').classList.contains('hasSites')",'TUAT-only findspot: red dot on the map button');
 assert(await js("!document.querySelector('#anBody [data-tuat-id=\"T0570\"]').dataset.cosIds"),'Test text has no COS link');
 await js("document.querySelector('#anMap').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden&&Object.values(window.__MP.over.siteNames).some(n=>/Assur/.test(n))",'TUAT-only map selection');
 await js("document.querySelector('#mapClose').click();document.querySelector('#anBtn').click()");
 // A specific TUAT witness must not inherit the representative COS findspot.
 await js("{const f=document.querySelector('#anFilter');f.value='BM 47449';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelector('#anBody [data-tuat-id=\"T0797\"]')&&document.querySelector('#anMap').classList.contains('hasSites')",'Specific Dilbat witness');
 await js("document.querySelector('#anMap').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden&&Object.values(window.__MP.over.siteNames).some(n=>/Dilbat/.test(n))",'Dilbat on map');
 assert(await js("Object.values(window.__MP.over.siteNames).every(n=>!/Nineveh|Ninive/.test(n))"),'TUAT-only filter does not include unrelated COS witnesses');
 await js("document.querySelector('#mapClose').click();document.querySelector('#anBtn').click();{const f=document.querySelector('#anFilter');f.value='EA 29559';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelector('#anBody [data-tuat-id=\"T2670\"]')",'Egyptian Antiquities inventory');
 await waitFor("!document.querySelector('#anMap').classList.contains('hasSites')",'Egyptian inventory has no invented Amarna site (no red dot)');
 assert(await js("!document.querySelector('#anBody [data-tuat-id=\"T2670\"] .anSources')"),'Entries without a site omit the entire geographic sources section');
 await js("document.querySelector('#anMap').click()");
 await waitFor("/no findspot|kein Fundort/.test(document.querySelector('#anMap').title)",'No invented Amarna map for Egyptian inventory');
 await js("{const f=document.querySelector('#anFilter');f.value='Enki und Ninmach';f.dispatchEvent(new Event('input'))}");
 await waitFor("[...document.querySelectorAll('#anBody .tuE a.anExt')].some(a=>/etcsl\\.orinst\\.ox\\.ac\\.uk\\/section1\\/tr112\\.htm/.test(a.dataset.url))",'ETCSL-Link im Katalog');
 await js("document.querySelector('#anAll').click()");
 await waitFor("document.querySelector('#anBody .anE:not(.tuE)')&&!document.querySelector('#anBody details.tuBand')",'zurück zum Kapitel');
 // anpinnen -> Reiter in der Werkzeugleiste
 await js("{const p=document.querySelector('#anetPanel');if(!p.querySelector('.pinB').classList.contains('on'))p.querySelector('.pinB').click();}");
 await waitFor("document.querySelector('#anetPanel').classList.contains('docked')&&document.querySelector('#dockTabs [data-panel=anet]')",'ANET als Werkzeug-Reiter');
 assert.equal(await js("document.querySelector('#dockTabs [data-panel=anet] .dock-tab-label').textContent"),'ANET');
 // Vers wählen: Hervorhebung und „Nur V. 7“
 await js("document.querySelector('#rOut .row[data-l=\"7\"] .verse-tool').click()");
 await waitFor("document.querySelector('#anBody .anE.cur')",'Einträge zu V. 7 hervorgehoben');
 await js("document.querySelector('#anWhole').click()");await js("new Promise(r=>setTimeout(r,500))");
 await waitFor("document.querySelector('#anTitle').textContent.includes(',7')||document.querySelector('#anTitle').textContent.includes(':7')",'nur V. 7');
 const only=await js("document.querySelectorAll('#anBody .anE').length");assert(only>0&&only<n,'Vers-Auswahl filtert: '+only);
 await js("document.querySelector('#anWhole').click()");
 // Filter
 await js("{const f=document.querySelector('#anFilter');f.value='1.111';f.dispatchEvent(new Event('input'))}");
 await waitFor("[...document.querySelectorAll('#anBody .anE')].every(e=>e.textContent.includes('1.111'))",'Filter');
 await js("{const f=document.querySelector('#anFilter');f.value='';f.dispatchEvent(new Event('input'))}");
 // Kapitelwechsel
 await js("document.querySelector('#nextSec').click()");
 await waitFor("/2\\b/.test(document.querySelector('#anTitle').textContent)&&document.querySelector('#anBody .anE')",'ANET folgt dem Kapitel');
 await js("document.querySelector('#prevSec').click()");
 await waitFor("document.querySelector('#anBody .anE')",'zurück zu Kapitel 1');
 // Überblick: Fach „Altorientalische Parallelen“
 await js("document.querySelector('#dockTabs [data-panel=all]')?document.querySelector('#dockTabs [data-panel=all]').click():document.querySelector('#apBtn').click()");
 await waitFor("!document.querySelector('#allPanel').hidden&&document.querySelector('#apBody .apBox[data-b=anet]:not([hidden]) .anE')",'ANET-Fach im Überblick');
 assert(await js("[...document.querySelectorAll('#apBody .apBox[data-b=anet] .anE:not(.tuE)')].every(e=>e.textContent.includes('COS'))"),'Einträge mit COS-Nummer');
 assert(await js("!document.querySelector('#anBtn').getClientRects().length"),'ANET-Knopf nicht doppelt in der Leiste');
 await js("document.querySelector('#apBody .apBox[data-b=anet] .anV[data-v=\"7\"]')?.click()||document.querySelector('#apBody .apBox[data-b=anet] .anV').click()");
 await waitFor("document.querySelector('#rOut .row.cmtrow')&&!/ganzes Kapitel/.test(document.querySelector('#apTitle').textContent)",'Versnummer im Überblick wählt den Vers');
 await js("document.querySelector('#apBody .apBox[data-b=anet] .apAll').click()");
 await waitFor("!document.querySelector('#anetPanel').hidden",'„alle anzeigen“ öffnet den ANET-Reiter');
 if(process.env.SAFRAN_ANET_CAPTURE){await js("document.querySelector('#rOut .row[data-l=\"7\"] .verse-tool').click()");await js("new Promise(r=>setTimeout(r,300))");fs.writeFileSync(process.env.SAFRAN_ANET_CAPTURE+'-tab.png',(await win.webContents.capturePage()).toPNG());}
 await book('II Kings');
 await js("document.querySelector('#rSection').value='17';document.querySelector('#rSection').dispatchEvent(new Event('change',{bubbles:true}))");
 await waitFor("document.querySelector('#rOut .row[data-l=\"1\"]')",'II Kings 18 reader');
 await js("if(document.querySelector('#anetPanel').hidden)document.querySelector('#anBtn').click()");
 await waitFor("document.querySelector('#anTitle').textContent.includes('18')&&document.querySelector('#anBody [data-cos-id=\"2.119B\"]')",'II Kings 18 Assyrian texts');
 await js("document.querySelector('#anMap').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden&&Object.values(window.__MP.over?.siteNames||{}).some(n=>/Nineveh|Ninive/.test(n))",'II Kings 18 findspots include Nineveh');
 console.log('ANET findspots: chapter, catalogue, missing sites and Nineveh map passed.');

 // Karte: alle Fundorte der ANET-Texte bzw. der Inschriften
 await js("window.__anetMapAll()");await waitFor("window.__MP.over&&window.__MP.over.list.length>40",'Karte: alle ANET-Fundorte');
 await waitFor("document.querySelector('#mapAnetAll').classList.contains('on')&&!document.querySelector('#mapInscrAll').classList.contains('on')",'Knopf 🏛 hervorgehoben');
 await js("window.__inscrMapAll()");await waitFor("window.__MP.over&&/Inschriften|Inscriptions/.test(window.__MP.over.label)&&window.__MP.over.list.length>20",'Karte: alle Fundorte der Inschriften');
 console.log('Karte:',await js("window.__MP.over.list.length"));
 await js("document.querySelector('#mapClose')?.click()");
 // Wortkarte: biblischer Name auf Fundstücken (onomasticon.net) – Hiskija in 2 Kön 18,1
 await js("document.querySelector('#rSection').value='17';document.querySelector('#rSection').dispatchEvent(new Event('change',{bubbles:true}))");
 await waitFor("document.querySelector('#rOut .row[data-l=\"1\"] .w')",'2 Kön 18');
 await js("[...document.querySelectorAll('#rOut .row[data-l=\"1\"] .w[data-m]')].find(x=>x.textContent.replace(/[\\u0591-\\u05C7]/g,'').includes('חזקיה')).click()");
 await waitFor("document.querySelector('#wpop .wcard')",'Wort-Popup Hiskija');
 await js("document.querySelector('#wpop .wcard').click()");
 await waitFor("/Bulle|Bulla/.test(document.querySelector('#wcBody .onomaSec')?.textContent||'')",'Wortkarte: Hiskija auf Fundstücken',20000);
 assert(await js("/\\d+ (Belege|attestations)/.test(document.querySelector('#wcBody .onomaSec h4').textContent)"),'Zahl der Belege');
 await waitFor("/Stark ist Yah/.test(document.querySelector('#wcBody .dahpnSec')?.textContent||'')",'Wortkarte: Namensdeutung nach DAHPN',20000);
 assert(await js("(()=>{const d=document.querySelector('#wcBody .dahpnSec'),o=document.querySelector('#wcBody .onomaSec');return !!(d&&o&&d.compareDocumentPosition(o)&Node.DOCUMENT_POSITION_FOLLOWING)})()"),'Namensdeutung vor den Fundstücken');
 assert(await js("/„/.test(document.querySelector('#wcBody .onomaSec .dahpnGl')?.textContent||'')"),'Deutung beim Fundstück');
 await js("document.querySelector('#formsPanel').hidden=true");
 // ANET-Leiste: Namen des Kapitels auf Fundstücken (2 Kön 18: Hiskija u. a.)
 await js("document.querySelector('#anBtn').click()");
 await waitFor("document.querySelector('#anBody .anOnoma')",'ANET-Leiste: Namen auf Fundstücken',20000);
 assert(await js("[...document.querySelectorAll('#anBody .anOnoma .onomaName summary')].some(s=>s.textContent.replace(/[\\u0591-\\u05C7]/g,'').includes('חזקיהו'))"),'Hiskija in der ANET-Leiste');
 // Richelle: Hiskia-Bulle mit Hiskia gleichgesetzt; Kapitelblock „Althebräische Inschriften“
 await waitFor("document.querySelector('#anBody .anRich')",'ANET-Leiste: Richelle-Block',20000);
 assert(await js("/Hiskia/.test(document.querySelector('#anBody .anRich').textContent)"),'Richelle: Hiskia in 2 Kön 18');
 assert(await js("[...document.querySelectorAll('#anBody .anOnoma .onomaRich')].some(x=>/Richelle/.test(x.textContent)&&/18/.test(x.textContent))"),'Gleichsetzung beim Fundstück');
 // Filter der Leiste durchsucht auch die beiden Blöcke
 await js("{const f=document.querySelector('#anFilter');f.value='Ostrakon';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelector('#anBody .anOnoma details[open]')",'Filter: Namen auf Fundstücken',20000);
 assert(await js("[...document.querySelectorAll('#anBody .anOnoma .onomaList li')].every(li=>/Ostrakon|Ostracon/.test(li.textContent))"),'Filter: nur Ostraka');
 assert(await js("!document.querySelector('#anBody .anRich')"),'Filter: Richelle-Eintrag zur Bulle ausgeblendet');
 await js("{const f=document.querySelector('#anFilter');f.value='Bulle';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelector('#anBody .anRich') && /Hiskia/.test(document.querySelector('#anBody .anOnoma')?.textContent||'')",'Filter: Bulle Hiskias',20000);
 await js("{const f=document.querySelector('#anFilter');f.value='';f.dispatchEvent(new Event('input'))}");
 // Katalog: Richelle-Einträge suchbar
 await js("document.querySelector('#anAll').click()");await js("{const f=document.querySelector('#anFilter');f.value='Lachisch';f.dispatchEvent(new Event('input'))}");
 await waitFor("document.querySelectorAll('#anBody .anRichCat .richE').length>=3",'Katalog: Richelle Lachisch',20000);
 // Stichwörter aus dem COS-Register: deutsche Suche „Passa“ findet den Passa-Brief aus Elephantine (COS 3.46)
 await js("{const f=document.querySelector('#anFilter');f.value='Passa';f.dispatchEvent(new Event('input'))}");
 await waitFor("/3\\.46/.test(document.querySelector('#anBody').textContent)&&/Passover/.test(document.querySelector('#anBody').textContent)",'Katalog: Passa → COS 3.46 mit Stichwort',20000);
 await js("{const f=document.querySelector('#anFilter');f.value='ahab';f.dispatchEvent(new Event('input'))}");
 await waitFor("[...document.querySelectorAll('#anBody .anOnomaCat .onomaList li')].some(li=>/Siegel|Seal/.test(li.textContent)&&li.textContent.replace(/[\\u0591-\\u05C7]/g,'').includes('אחאב'))",'Katalog: Siegel mit dem Namen Ahab',20000);
 await js("document.querySelector('#anBody .anOnomaCat .onomaMap[data-k=\"-1\"]').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden&&window.__MP.over?.list?.length>=2",'Karte: Fundorte der Ahab-Siegel');
 assert(await js("Object.values(window.__MP.over.siteNames).some(n=>/Lachish/.test(n))&&Object.values(window.__MP.over.siteNames).some(n=>/Beth-Shemesh/.test(n))"),'Lachisch und Bet-Schemesch auf der Karte');
 await js("document.querySelector('#mapClose').click()");
 await js("{const f=document.querySelector('#anFilter');f.value='';f.dispatchEvent(new Event('input'))}");await js("document.querySelector('#anAll').click()");
};
