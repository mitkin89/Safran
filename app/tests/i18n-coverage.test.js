'use strict';
// Jeder deutsche Oberflächentext, der im Code über I18N.t(…) bzw. t(…) läuft, braucht eine englische Fassung in i18n.js
// (auch wenn sie gleich lautet, z. B. „Verb“). Neue Texte ohne Eintrag fallen hier auf.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
test('every UI string passed to I18N.t has an English entry',()=>{
 const src=fs.readFileSync(path.join(root,'i18n.js'),'utf8');
 const c={alert(){},confirm(){},prompt(){},MutationObserver:class{observe(){}},localStorage:{getItem:()=> 'en',setItem(){}},navigator:{language:'en'},
  document:{documentElement:{},body:{},addEventListener(){},querySelectorAll:()=>[],readyState:'complete',createTreeWalker:()=>({nextNode:()=>null})}};c.window=c;vm.createContext(c);
 vm.runInContext(src,c);const I=c.I18N;
 const known=k=>I.t(k)!==k||src.includes(JSON.stringify(k))||src.includes("'"+k.replace(/'/g,"\\'")+"'")||!/[a-zäöüß]{2}/i.test(k);
 const files=fs.readdirSync(root).filter(f=>/^(library|mishnah|study|textcrit|row|xref).*\.js$/.test(f)&&!/data\.js$/.test(f));
 const re=/(?:\bI18N\.t|(?<![\w.])t)\(\s*(['"])((?:\\.|(?!\1).)*?)\1/g,miss=[];
 for(const f of files){const s=fs.readFileSync(path.join(root,f),'utf8');let m;while((m=re.exec(s))){const k=m[2].replace(/\\(['"\\])/g,'$1').replace(/\\n/g,'\n');if(k==='Kein ')continue;if(!known(k))miss.push(f+': '+k);}}
 assert.deepEqual(miss,[],miss.join('\n'));
});
