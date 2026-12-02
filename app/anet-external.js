// Shared ANET source-link policy for the Electron main process and both reader views.
(function(root){
'use strict';
const hosts=new Set(['www.hethport.uni-wuerzburg.de','hethport.net','etcsl.orinst.ox.ac.uk','oracc.museum.upenn.edu','cdli.mpiwg-berlin.mpg.de','cdli.earth','papyri.info','www.livius.org','archive.org','www.britishmuseum.org','collections.louvre.fr','www.wikidata.org','www.openbible.info','www.ucl.ac.uk','thebanmappingproject.com','egymonuments.gov.eg','scholarlyeditions.brill.com','www.penn.museum','www.amarnaproject.com','www.deadseascrolls.org.il','artsandculture.google.com','thejewishmuseum.org','www.metmuseum.org','tla.digital','thesaurus-linguae-aegyptiae.de','globalegyptianmuseum.org','ochre.lib.uchicago.edu','eupt.uni-goettingen.de','elephantine.smb.museum','p612399.webspaceconfig.de']);
function allowed(value){try{const u=new URL(value);return u.protocol==='https:'&&hosts.has(u.hostname)&&!u.username&&!u.password;}catch{return false;}}
function current(value){if(!allowed(value))return value;const u=new URL(value);if(u.hostname==='www.hethport.uni-wuerzburg.de')u.hostname='hethport.net';if(u.hostname==='cdli.mpiwg-berlin.mpg.de')u.hostname='cdli.earth';return u.href;}
const api={allowed,current};if(typeof module==='object'&&module.exports)module.exports=api;else root.AnetExternal=api;
})(typeof window==='object'?window:globalThis);
