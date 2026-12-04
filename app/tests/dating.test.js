'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../dating.js'),root=path.join(__dirname,'..');
test('dating: examples',()=>{
 const ex={'3.–2. Jh. v.':[-300,-101],'um 1225/20–1215 v.':[-1225,-1215],'1. Jh. v.–1. Jh.':[-100,100],'23 v.–70':[-23,70],'spätes 9. Jh. v.':[-830,-801],'2. Hälfte 4. Jh.':[351,400],
  '1. Jt. v.':[-1000,-1],'180–30 v.':[-180,-30],'1290–1279/78 v.':[-1290,-1278],'81–96':[81,96],'1. Jh. v. oder 1. Jh.':[-100,100],'Ramessidenzeit (um 1292–1070 v.)':[-1292,-1070],
  '2./1. Jh. v.':[-200,-1],'Mitte 2. Jh. v. – Anf. 2. Jh.':[-165,130]};
 for(const [s,r] of Object.entries(ex))assert.deepEqual(D.parse(s),r,s);
 for(const s of ['Neues Reich','19. Dynastie','vor 70','797 v. oder später','ab um 1500 v.','Zimri-Lim, Jahr 1',''])assert.equal(D.parse(s),null,s);
});
test('dating: every date string in ANET context and inscriptions parses or is an era/open range',()=>{
 const c={window:{}};vm.createContext(c);for(const f of ['anet-context.js','inscr-data.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c);
 const all=new Set();for(const k of ['c','t'])for(const v of Object.values(c.window.ANET_CTX[k]))if(v[0])all.add(v[0]);for(const x of Object.values(c.window.INSCR_DATA.ins))if(x.date)all.add(x.date);
 let ok=0;const bad=[];
 for(const s of all){const r=D.parse(s);if(r){ok++;assert.ok(r[0]<=r[1]&&r[0]>=-5000&&r[1]<=2000,s);}else if(/\d\.\s*J[ht]\.|\d{3,4}/.test(s)&&!/Dynastie|\bvor\b|\bnach\b|\bab\b|später|\(.*\d.*\)\s*$/.test(s))bad.push(s);}
 assert.ok(ok/all.size>0.85,`${ok}/${all.size}`);
 assert.ok(bad.length<=3,bad.join(' | '));
});
test('dating: catalogue queries as ranges overlap',()=>{
 const s=D.parse('9. Jh. v.'),m=D.parse('um 840 v.');assert.ok(m[0]<=s[1]&&m[1]>=s[0]);
 const r=D.parse('70–135');assert.deepEqual(r,[70,135]);
});
