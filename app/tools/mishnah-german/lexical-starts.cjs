'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'../..'),M=require(path.join(ROOT,'mishnah-meanings'));
const out={};let count=0;
function add(form){for(const analysis of form.analyses||[]){const gloss=M.lookup(analysis,'de');if(!gloss||gloss.text.length>150)continue;(out[form.word]??=[]).push(gloss.text);count++;}}
for(const f of ['mishnah-morph-data','mishnah-zeraim-data','mishnah-moed-data','mishnah-nashim-data'])for(const form of require(path.join(ROOT,f)).forms||[])add(form);
const c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,'mishnah-kaufmann-image-catalog.js'),'utf8'),c);
for(const item of Object.values(c.window.MISHNAH_KAUFMANN_IMAGE_CATALOG)){
 const s={window:{}};vm.runInNewContext(fs.readFileSync(path.join(ROOT,item.file),'utf8'),s);for(const form of s.window[item.global].forms||[])add(form);
}
for(const k in out)out[k]=[...new Set(out[k])];fs.writeFileSync(path.join(__dirname,'lexical-starts.json'),JSON.stringify(out));console.log(Object.keys(out).length,'Mishnah forms with existing lexical starting glosses;',count,'analyses (candidates, not context decisions)');
