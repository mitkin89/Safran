'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const dir=path.join(__dirname,'../bundled/dict'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
const item=manifest.items.find(x=>x.name.startsWith('Hoffmann, Wortklärungen'));
test('Hoffmann word explanations ship as a bundled dictionary with a matching hash',()=>{
 assert(item&&item.count>=50);
 const gz=fs.readFileSync(path.join(dir,item.id+'.json.gz')),buf=zlib.gunzipSync(gz);
 assert.equal(require('node:crypto').createHash('sha1').update(buf).digest('hex'),item.hash);
 const d=JSON.parse(buf);
 assert.equal(d.heads.length,item.count);assert.equal(d.html.length,item.count);
 const at=w=>d.html[d.heads.findIndex(h=>h.includes(w))]||'';
 assert.match(at('פרפרת'),/griech\./);
 assert.match(at('שבת'),/Dill/);
 assert.match(at('לוף'),/data-sref="Mishnah Peah 6:10"/);
});
