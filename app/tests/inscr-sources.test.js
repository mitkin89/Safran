'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),ctx={window:{}};vm.createContext(ctx);
for(const name of ['inscr-data.js','inscr-sources.js','library-inscr.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),ctx);
const D=ctx.window.INSCR_DATA,S=ctx.window.INSCR_SOURCES,I=ctx.window.LibraryInscr,E=require('../anet-external');
test('Every inscription and introduction links the edition of its own corpus and volume',()=>{
 for(const [id,x]of Object.entries(D.ins)){
  const links=I.onlineSources(id),volume=links.find(l=>l.kind==='volume');
  assert(volume,id);assert.equal(volume.url,S.editions[x.c+(x.vol?' '+x.vol:'')].url,id);
  for(const l of links){assert(E.allowed(l.url),l.url);assert(['volume','digital','museum','preview'].includes(l.kind));}
 }
 assert(I.onlineSources('CIIP 5').some(l=>l.url==='https://doi.org/10.1515/9783110222203'));
 assert(I.onlineSources('CIIP 1277').some(l=>l.url==='https://doi.org/10.1515/9783110222180'));
 assert(I.onlineSources('JIWE II 588').some(l=>l.url.includes('CBO9780511520631')));
});
test('Individual records use reviewed identities and do not inherit comparison references',()=>{
 for(const id of Object.keys(S.entries))assert(D.ins[id],id);
 assert(I.onlineSources('CIIP 9').some(l=>l.kind==='digital'&&l.url.endsWith('/jeru0591.xml')));
 assert(I.onlineSources('CIIP 2').some(l=>l.url.endsWith('/jeru0598.xml')));
 assert(I.onlineSources('CIIP 2').some(l=>l.url.endsWith('/jeru0599.xml')));
 assert(I.onlineSources('IJO II 14').some(l=>l.url.endsWith('/iAph110055.html')));
 assert(I.onlineSources('CPJ 609').some(l=>l.url.endsWith('/MS-OR-00233/1')));
 assert(I.onlineSources('CIIP 3468').every(l=>l.kind==='volume'),'A comparison with CIIP 9 is not an equivalent object');
 assert.deepEqual(Array.from(I.onlineSources('missing')),[]);
});
test('Generated inscription source links match the auditable input',()=>{
 const input=require('../tools/ciip/online-sources.json');
 assert.deepEqual(JSON.parse(JSON.stringify(S)),{editions:input.editions,entries:input.entries});
 const checks=require('../tools/ciip/online-source-checks.json');
 for(const record of checks.records){assert.match(record.sha256,/^[a-f0-9]{64}$/);assert(S.entries[record.entry].some(l=>l.url===record.url));}
});
