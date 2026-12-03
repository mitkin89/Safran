'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),ctx={window:{}};vm.createContext(ctx);
for(const f of ['anet-reads.js','anet-data.js','tuat-data.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
const E=require('../anet-external');
test('Reading editions point to existing COS or TUAT texts and allowed hosts only',()=>{
 const R=ctx.window.ANET_READS,D=ctx.window.ANET_DATA,T=ctx.window.TUAT_DATA;
 assert(Object.keys(R).length>=70);
 for(const [c,xs] of Object.entries(R)){assert(/^T\d{4}$/.test(c)?T.t[c]:D.docs[c],c);for(const [short,ed,,lang,url] of xs){assert(short&&ed,c);assert(['Deutsch','Englisch','Umschrift'].includes(lang),c);assert(E.allowed(url),url);assert(!/nbu\.bg/.test(url),url);}}
 assert(R['2.23'].some(x=>x[0]==='WiBiLex'));assert(R['3.92D'].some(x=>x[0]==='Knudtzon'));assert(R['T1044'].some(x=>x[0]==='TUAT'));
});
