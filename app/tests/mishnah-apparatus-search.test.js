'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={},run=file=>vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{window});
run('mishnah-textcrit-catalog.js');
run('library-mishnah-search.js');
run('library-mishnah-textcrit.js');
const {create,filter,records,categories}=window.LibraryMishnahSearch;
const files=[];
const host={$:()=>null,esc:s=>String(s).replaceAll('"','&quot;'),load:async(file,get)=>{
 if(!get()){files.push(file);run(file);}
 return get();
}};
const search=create(host);
test('lazy search includes all source records, in tractate and numeric reference order',async()=>{
 assert.deepEqual(files,[]);
 const rows=await search.load();
 assert.equal(rows.length,58459);
 assert.equal(new Set(rows.map(r=>r.book)).size,63);
 assert.deepEqual(new Set(rows.map(r=>r.type)),new Set(Object.values(categories).flat()));
 assert.equal(files.length,63);
 assert(files.every(file=>file.startsWith('mishnah-apparatus-notes/')));
 assert.strictEqual(await search.load(),rows);
 for(const [i,row] of rows.entries()){
  const previous=rows[i-1];
  if(previous?.book===row.book)assert(previous.ch<row.ch||previous.ch===row.ch&&previous.v<=row.v);
  assert.equal(window.MISHNAH_APPARATUS_NOTES[row.book][row.key][1],row.note);
 }
});
test('German, Hebrew, type group, source and witness filters combine without treating gaps as agreements',async()=>{
 const rows=await search.load();
 const matched=filter(rows,{query:'טָהוֹר unrein',type:'Bedeutung',book:'Mishnah Chullin',both:true});
 assert.equal(matched.length,2);
 const section=filter(rows,{query:'Berakhot 1,1'});
 assert(section.length>0&&section.every(r=>r.ref==='1:1'));
 assert(matched.every(r=>r.type==='Reinheit'&&r.ref==='9:4'));
 assert.equal(filter(matched,{witnesses:'C'}).length,1);
 assert.equal(filter(rows,{type:'Textlücke',both:true}).length,0);
 assert.equal(filter(rows,{type:'Zuordnung offen',both:true}).length,0);
 assert.equal(filter(rows,{type:'Mögliche Auslassung'}).length,1585);
 assert.equal(filter(rows,{type:'Auslassung'}).length,2);
 const sorted=filter(rows,{book:'Mishnah Berakhot',sort:'type'});
 assert(sorted.every((r,i)=>!i||r.type.localeCompare(sorted[i-1].type)>=0));
});
test('repeated words and insertions at different Kaufmann positions do not imply shared readings',()=>{
 const rows=records('Test',{
  '1:2|P|1:2 #9|1:2|1:2 #9|ב|א':['Wortwechsel',''],
  '1:2|C|1:2 #10|1:2|1:2 #9|ב|א':['Wortwechsel',''],
  '1:2|P|nach 1:2 #3|1:2|1:2 #4|—|א':['Zusatz',''],
  '1:2|C|nach 1:2 #9|1:2|1:2 #10|—|א':['Zusatz','']
 });
 assert.equal(filter(rows,{both:true}).length,0);
 assert.deepEqual(Array.from(rows,r=>r.offset),[3.5,9,9.5,10]);
});
test('search key opens one exact variant, including a spelling inside collapsed details',async()=>{
 const rows=await search.load(),ui=window.LibraryMishnahTextCrit.create(host);
 const [r]=filter(rows,{book:'Mishnah Berakhot',type:'Pluralendung',query:'1:1 נכנסים',witnesses:'P'});
 await ui.load(r.book,'apparatus');
 const html=ui.render(r.ch,[r.ref],['K','P','C'],'apparatus',r.key);
 assert.equal(html.match(/data-tc-match/g)?.length,1);
 assert.match(html,/data-tc-match[^>]*><bdi[^>]*>נכנסין</);
 assert(!files.some(s=>s.includes('tosefta')));
 assert(!ui.render(r.ch,[r.ref],['K','C'],'apparatus',r.key).includes('data-tc-match'));
});
