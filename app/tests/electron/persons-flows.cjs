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
 for(const x of ['Bethuel','Rebekah','Rachel','Leah'])assert(t.includes(x),'Verwandte '+x+': '+t.slice(0,300));
 assert(/an dieser Stelle|at this passage/.test(t),'Person der angeklickten Stelle markiert');
 assert(t.includes('Aramäer, Bruder der Rebekka'),'Kennzeichnung aus DAHPN: '+t.slice(0,200));
 await js("[...document.querySelectorAll('#wcBody .psSec .psPerson[open] .psRel')].find(b=>/Rachel/.test(b.textContent)).click()");
 await waitFor("/רָחֵל|רחל/.test(document.querySelector('#fmHead .fmLem')?.textContent||'')&&document.querySelector('#wcBody .psSec .psPerson')",'Wortkarte Rahel mit Person');
 assert(/Jacob|Israel/.test(await js("document.querySelector('#wcBody .psSec').textContent")),'Rahel: Partner Jakob');
 console.log('Electron: Personen (TIPNR) in der Wortkarte bestanden.');
};
