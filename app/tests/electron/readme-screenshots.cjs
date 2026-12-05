'use strict';
// README-Bilder aus der echten Oberfläche (gebündelte Texte, kein Netz, leeres Profil).
// Aufruf: SAFRAN_SMOKE_README_SHOTS=1 SAFRAN_SHOTS_DIR=… SAFRAN_SHOTS_LANG=en|de xvfb-run electron tests/electron/smoke.cjs
const fs=require('node:fs'),path=require('node:path');
module.exports=async({win,js,waitFor,book})=>{
 const dir=process.env.SAFRAN_SHOTS_DIR||'/tmp/safran-readme-shots',lang=process.env.SAFRAN_SHOTS_LANG||'en',suffix=lang==='en'?'':'.'+lang;
 fs.mkdirSync(dir,{recursive:true});
 const frame=()=>js("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,400))))");
 const shot=async(name,sel)=>{await frame();const rect=sel?await js(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)}})()`):undefined;const file=path.join(dir,name+suffix+'.png');fs.writeFileSync(file,(await win.webContents.capturePage(rect)).toPNG());console.log('shot',file);};
 win.setContentSize(1440,900);
 // Sprache und Kartengröße werden beim Laden gelesen
 await js(`localStorage.setItem('uiLang','${lang}');localStorage.setItem('mapW','760');localStorage.setItem('mapH2','560');location.reload()`);await new Promise(r=>setTimeout(r,1500));
 await waitFor("document.querySelector('#tree .lib-item')",'Bibliothek geladen');
 const allVersions=()=>js("{for(const n of document.querySelectorAll('#verList input[data-rel]'))if(!n.checked){n.checked=true;n.dispatchEvent(new Event('change',{bubbles:true}));}}");
 const chapter=async(title,idx,row,all=true)=>{await book(title);await new Promise(r=>setTimeout(r,1200));await js(`{const s=document.querySelector('#rSection');s.value='${idx}';s.dispatchEvent(new Event('change',{bubbles:true}))}`);await new Promise(r=>setTimeout(r,1500));await waitFor(`document.querySelector('#rSection').value==='${idx}'&&document.querySelector('#rOut .row[data-l="${row}"]')`,title+' Kapitel');if(all){await allVersions();await new Promise(r=>setTimeout(r,800));}};
 // 1 · ANET: 2 Kön 3 mit Mescha (COS 2.23)
 await chapter('II Kings',2,4);
 await js("document.querySelector('#anBtn').click()");
 await waitFor("document.querySelector('#anBody [data-cos-id=\"2.23\"]')",'Mescha-Eintrag');
 await js("{const e=document.querySelector('#anBody [data-cos-id=\"2.23\"]');e.scrollIntoView({block:'start'});let p=e.parentElement;while(p&&p.scrollHeight<=p.clientHeight+2)p=p.parentElement;if(p)p.scrollTop-=12;const r=document.querySelector('#rOut .row[data-l=\"4\"]');r&&r.scrollIntoView({block:'start'})}");
 await shot('anet-panel');
 await js("document.querySelector('#anClose')?.click()");
 // 2 · Inschriften: Dtn 6 (Schma, Mesusot und Tefillin in Inschriften und Papyri)
 await chapter('Deuteronomy',5,4);
 await js("document.querySelector('#inBtn').click()");
 await waitFor("document.querySelector('#inBody .inE')",'Inschriften-Einträge');
 await js("{const r=document.querySelector('#rOut .row[data-l=\"4\"]');r&&r.scrollIntoView({block:'start'})}");
 await shot('inscriptions-panel');
 await js("document.querySelector('#inClose')?.click()");
 // 3 · Karte: alle Fundorte der ANET-Texte
 await chapter('Joshua',9,10);
 await js("if(document.querySelector('#mapPanel').hidden)document.querySelector('#mapBtn').click()");
 await waitFor("!document.querySelector('#mapPanel').hidden",'Karte offen');
 await js("{const P=document.querySelector('#mapPanel');if(P.classList.contains('docked'))P.querySelector('.pinB')?.click()}");await new Promise(r=>setTimeout(r,500));
 await js("{const P=document.querySelector('#mapPanel');P.style.width='820px';P.style.height='860px';document.querySelector('#mapWrap').style.flex='0 0 420px';window.dispatchEvent(new Event('resize'))}");await new Promise(r=>setTimeout(r,500));
 await js("document.querySelector('#mapAnetAll')?.click()");
 await new Promise(r=>setTimeout(r,1200));
 await js("window.dispatchEvent(new Event('resize'))");await new Promise(r=>setTimeout(r,800));
 await js("document.querySelector('#mapZin').click()");await new Promise(r=>setTimeout(r,900));
 await shot('map-findspots','#mapWrap');
};
