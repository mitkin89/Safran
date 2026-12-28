// Shared ANET source-link policy for the Electron main process and both reader views.
(function(root){
'use strict';
const hosts=new Set(['cal.huc.edu','www.onomasticon.net','onomasticon.net','www.dahpn.gwi.uni-muenchen.de','www.hethport.uni-wuerzburg.de','hethport.net','etcsl.orinst.ox.ac.uk','oracc.museum.upenn.edu','cdli.mpiwg-berlin.mpg.de','cdli.earth','papyri.info','www.livius.org','archive.org','www.britishmuseum.org','collections.louvre.fr','www.wikidata.org','www.openbible.info','www.ucl.ac.uk','thebanmappingproject.com','egymonuments.gov.eg','scholarlyeditions.brill.com','www.penn.museum','www.amarnaproject.com','www.deadseascrolls.org.il','artsandculture.google.com','thejewishmuseum.org','www.metmuseum.org','tla.digital','thesaurus-linguae-aegyptiae.de','globalegyptianmuseum.org','ochre.lib.uchicago.edu','eupt.uni-goettingen.de','elephantine.smb.museum','p612399.webspaceconfig.de','doi.org','books.google.com','github.com','assets.cambridge.org','www.imj.org.il','cudl.lib.cam.ac.uk','insaph-os.kdl.kcl.ac.uk','www.sardisexpedition.org','cpi.csad.ox.ac.uk','attalus.org','lupa.at',
 // Frei lesbare Ausgaben (anet-reads.js), geprüft 2026-12-03
 'sites.cs.st-andrews.ac.uk','oi-idb-static.uchicago.edu','isac-idb-static.uchicago.edu','isac-assets.s3.amazonaws.com','lrc.la.utexas.edu','d-nb.info','www.die-bibel.de','www.degruyterbrill.com','mnamon.sns.it','deaps.osu.edu','edoc.hu-berlin.de','www.kchanson.com','avalon.law.yale.edu','www.diva-portal.org','www.sbl-site.org','mc.dlib.nyu.edu','epub.ub.uni-muenchen.de','www.cambridge.org','titus.uni-frankfurt.de','archiv.ub.uni-heidelberg.de','www.assyriologie.uni-muenchen.de',
 // Quellen und Lizenzen der Bilder zu „Urim“ (vfv-bilder.js)
 'commons.wikimedia.org','creativecommons.org','www.loc.gov','openn.library.upenn.edu','blogs.timesofisrael.com','archive.org']);
function allowed(value){try{const u=new URL(value);return u.protocol==='https:'&&hosts.has(u.hostname)&&!u.username&&!u.password;}catch{return false;}}
// Explicit text-to-project routes: parent-project shortcuts can return “unknown project”.
// ORACC's project list and indexed editions checked 2026-12-02.
const oraccProjects={
 Q004607:'riao/ria5',Q004613:'riao/ria5',Q004615:'riao/ria5',Q004619:'riao/ria5',Q004645:'riao/ria5',Q004693:'riao/ria5',
 Q003455:'rinap/rinap1',Q003460:'rinap/rinap1',Q003461:'rinap/rinap1',Q003462:'rinap/rinap1',
 Q006482:'rinap/rinap2',Q006524:'rinap/rinap2',Q006555:'rinap/rinap2',Q003496:'rinap/rinap3',Q003710:'rinap/rinap5'
};
function current(value){
 if(!allowed(value))return value;
 const u=new URL(value);
 if(u.hostname==='www.hethport.uni-wuerzburg.de')u.hostname='hethport.net';
 if(u.hostname==='cdli.mpiwg-berlin.mpg.de')u.hostname='cdli.earth';
 if(u.hostname==='oracc.museum.upenn.edu'){
  const match=u.pathname.match(/^\/(riao|rinap)\/(Q\d{6})(?=\/|\.|$)/),project=match&&oraccProjects[match[2]];
  if(project&&project.startsWith(match[1]+'/'))u.pathname=u.pathname.replace('/'+match[1]+'/', '/'+project+'/');
 }
 return u.href;
}
// Suchwort im Text; eine COS-Nummer wie „1.32“ zählt nur als ganze Nummer, nicht als Teil von „11.32“
function has(hay,q){return /^\d+\.\d+[a-z]?$/.test(q)?new RegExp('(?<!\\d|\\d\\.)'+q.replace('.','\\.')).test(hay):hay.includes(q);}
const api={allowed,current,has};if(typeof module==='object'&&module.exports)module.exports=api;else root.AnetExternal=api;
})(typeof window==='object'?window:globalThis);
