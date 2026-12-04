'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const ctx=()=>{const c={window:{},document:{}};c.window.window=c.window;vm.createContext(c);for(const f of ['xref-registry.js','inscr-data.js','library-inscr.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8').replace(/^window\./gm,'window.'),c);return c;};

test('Xref: register, query, schemes',()=>{
 const X=require('../xref-registry.js');
 X.register('t',{has:t=>t==='A',query:(t,c,v)=>[{from:{title:t,chap:c,v1:v,v2:v},target:'cos:2.23',kind:'k',source:'s',proof:'p',checked:true}]});
 assert.equal(X.query('t','A','1',2).length,1);assert.equal(X.query('t','B','1',2).length,0);assert.equal(X.query(null,'A','1',2)[0].target,'cos:2.23');
 assert.deepEqual(X.splitTarget('inscr:CIIP 2'),{scheme:'inscr',key:'CIIP 2'});assert.deepEqual(X.splitTarget('Genesis 1:1'),{scheme:'',key:'Genesis 1:1'});
 X.unregister('t');assert.ok(!X.names().includes('t'));
});

test('inscriptions provider gives the same hits as before, with proof',()=>{
 const c=ctx(),X=c.window.Xref,LI=c.window.LibraryInscr,D=c.window.INSCR_DATA;
 assert.ok(X.names().includes('inscr'));
 let n=0;
 for(const [ref] of D.refs.slice(0,400)){const p=LI.parse(ref);if(!p||!/^\d+$/.test(p.a)||p.b==null)continue;
  const title=ref.replace(/\s+\d.*$/,''),old=LI.hits(title,p.a,p.b).map(h=>D.refs[h.i][1]),now=X.query('inscr',title,p.a,p.b);
  assert.deepEqual(now.map(r=>r.data.id),old,ref);
  for(const r of now){assert.match(r.target,/^inscr:/);assert.ok(r.proof.length>2);assert.ok(['inschrift','einleitung','aufsatz'].includes(r.kind));}
  n++;}
 assert.ok(n>100,String(n));
 const mid=X.query('inscr','Mishnah Middot','2',3);assert.ok(mid.some(r=>r.target==='inscr:CIIP 2'&&/S\. 43/.test(r.proof)&&/M\.Midd\. 2,3/.test(r.proof)));
});
