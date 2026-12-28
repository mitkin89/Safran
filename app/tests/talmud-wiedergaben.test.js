'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const APP=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(APP,f),'utf8');
test('Wiedergaben im Talmud passen zum Talmud-Index (sonst: node tools/talmud-index/wiedergaben.cjs)',()=>{
 const stand=require('../talmud-wiedergaben/_stand.js');
 const files=fs.readdirSync(path.join(APP,'talmud-index')).filter(f=>/^l\d+\.js$/.test(f)).sort();
 assert.equal(crypto.createHash('sha1').update(files.map(f=>read('talmud-index/'+f)).join('')).digest('hex').slice(0,12),stand.index);
 assert(stand.stellen.bavli.wiedergabe/stand.stellen.bavli.stellen>.8);
});
test('נסע im Bavli: die Folge hat höchstens so viele Einträge wie Belege, „brach auf“ kommt vor',()=>{
 const c={window:{}};for(const f of ['talmud-index/catalog.js'])vm.runInNewContext(read(f),c);
 const cat=c.window.TALMUD_INDEX.catalog,li=cat.lemmas.findIndex(([l,g])=>g==='H'&&l.replace(/[^א-ת]/g,'')==='נסע'),n=li%cat.lch;
 vm.runInNewContext(read('talmud-index/l'+n+'.js'),c);vm.runInNewContext(read('talmud-wiedergaben/w'+n+'.js'),c);
 const [dict,seq]=c.window.TALMUD_WIEDERGABEN['w'+n][li],total=c.window.TALMUD_INDEX['l'+n][li].reduce((s,e)=>s+e[2].split(',').length,0);
 assert(seq.split(',').length<=total);assert(dict.some(x=>/brach auf/.test(x)));
 assert(seq.split(',').every(k=>!k||dict[parseInt(k,36)-1]));
});
