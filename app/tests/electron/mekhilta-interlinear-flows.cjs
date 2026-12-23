'use strict';
// Mechilta und Bereschit Rabba: Wünsche Wort für Wort unter dem hebräischen Text, eigener Schalter am „Interlinear“-Knopf.
const assert=require('assert/strict'),fs=require('fs');
module.exports=async({win,js,waitFor,book,title='Mekhilta DeRabbi Yishmael',chapters=82,key='mekhiltaInterlinear'})=>{
 await book(title);await waitFor("document.querySelector('#rOut .gil-wuensche')",'Mechilta-Interlinear');
 const state=await js(`(()=>{const cells=[...document.querySelectorAll('#rOut .cell[data-k="he"][data-rel] .txt')].filter(t=>/[א-ת]/.test(t.textContent));return{cells:cells.length,done:cells.filter(t=>t.classList.contains('gil')).length,notice:document.querySelector('.gil-notice')?.textContent,first:[...document.querySelectorAll('#rOut .gil-block')].slice(0,8).map(b=>b.querySelector('.gil-he').textContent+' = '+(b.querySelector('.gil-de')?.textContent||''))}})()`);
 console.log(JSON.stringify(state,null,1));
 if(process.env.SAFRAN_SHOT){win.showInactive();await new Promise(r=>setTimeout(r,600));fs.writeFileSync(process.env.SAFRAN_SHOT,(await win.webContents.capturePage()).toPNG());}
 assert(state.cells>0);assert.equal(state.done,state.cells,'jeder hebräische Abschnitt ist zugeordnet');
 // alle Kapitel: kein Abschnitt ohne Zuordnung
 const all=await js(`(async()=>{const bad=[],seen=new Set(),out=document.querySelector('#rOut');for(let i=0;i<100;i++){
  const cells=[...out.querySelectorAll('.cell[data-k="he"][data-rel] .txt')].filter(t=>/[א-ת]/.test(t.textContent)),key=cells[0]?.textContent+'|'+cells.length;seen.add(key);
  cells.forEach((t,j)=>{if(!t.classList.contains('gil'))bad.push(document.querySelector('#rSec')?.selectedOptions?.[0]?.textContent+':'+t.closest('.row').dataset.l+' '+t.textContent.slice(0,80));});
  const sel=[...document.querySelectorAll('select')].find(s=>s.options.length>=${chapters});if(!sel)return{error:'keine Kapitelliste'};if(sel.selectedIndex>=sel.options.length-1)return{bad,chapters:sel.options.length};
  const old=out.firstElementChild;sel.selectedIndex++;sel.dispatchEvent(new Event('change',{bubbles:true}));for(let k=0;k<200&&(out.firstElementChild===old||!out.querySelector('.gil-notice'));k++)await new Promise(r=>setTimeout(r,25));}return{bad,error:'zu viele'};})()`);
 console.log(JSON.stringify(all,null,1));assert.equal(all.chapters,chapters);assert.deepEqual(all.bad,[]);
 // Abschalten gilt nur für die Mechilta
 await js("document.querySelector('#ilBtn').click()");await waitFor("document.querySelector('input[value=\"wuensche\"]')",'Auswahl');
 await js("(()=>{const i=document.querySelector('input[value=\"wuensche\"]');i.checked=false;i.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await waitFor("!document.querySelector('#rOut .gil-wuensche')&&document.querySelector('#rOut .cell[data-k=\"he\"]')",'abgeschaltet');
 assert.deepEqual(await js(`[localStorage.getItem('${key}'),localStorage.getItem('bavliInterlinear')]`),['[]',null]);
};
