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
};
