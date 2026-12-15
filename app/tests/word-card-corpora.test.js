const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const GM=require('../gmorph'),Forms=require('../forms'),Morph=require('../morph'),API=require('../word-card-corpora');
const c={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../word-card-corpora-data'),'utf8'),c);const model=API.create(c.window.WORD_CARD_CORPORA,{GM,Forms,Morph});
test('Josephus and Philo share a lemma view with independently counted corpora',()=>{
 const rows=model.extra('λαλέω',true),all=model.count(rows),j=model.count(model.filter(rows,'Josephus',{})),p=model.count(model.filter(rows,'Philo',{}));
 assert(j>0&&p>0);assert.equal(all,model.count(model.filter(rows,'Josephus',{}))+model.count(model.filter(rows,'Philo',{}))+['Aquila','Symmachus','Theodotion'].reduce((n,k)=>n+model.count(model.filter(rows,k,{})),0));
 const selected=model.filter(rows,'Josephus',{tense:'pres',mood:'ind'});assert(selected.length>0);assert(model.count(selected)<j);assert(selected.every(r=>r.features.tense.includes('pres')&&r.features.mood.includes('ind')));
 assert(model.suggest('λαλ',true,true).some(x=>x.label==='λαλέω'));
});
test('Mishnah candidates keep ambiguity without double counting tokens',()=>{
 const rows=model.extra('אמר',false);assert(rows.length>0);assert(model.coverage.mishnah.length===63);
 assert(model.count(rows)<rows.flatMap(r=>r.hits).reduce((n,h)=>n+h.n,0)||rows.every(r=>r.status==='candidate'));
 const shipped=require('../bundled/manifest.json').items;
 const works=c.window.WORD_CARD_CORPORA.works.filter(w=>w[3]==='Mishnah');
 assert.equal(works.length,63);
 assert(works.every(([title,version,rel])=>version==='Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images'&&shipped.some(e=>!e.hidden&&e.title===title&&e.rel===rel)));
 const repeated=[{corpus:'Mishnah',features:{tense:['a']},hits:[{id:'a',n:1}]},{corpus:'Mishnah',features:{tense:['b']},hits:[{id:'a',n:1}]}];assert.equal(model.count(repeated),1);
 const f=model.facets(rows,'Mishnah',{});assert(f.pos?.length);assert(f.stem?.length);
});
test('the Tanakh lemma לקח includes the Kaufmann occurrences in Kelim at their own positions',()=>{
 const title='Mishnah Kelim',data=require('../mishnah-kaufmann-image/kelim');
 const M=require('../mishnah-morph'),source=data.sources[title],expected=[];
 source.chapters.forEach((chapter,c)=>chapter.forEach((ids,v)=>{
  (ids||[]).forEach(id=>{
   const form=data.forms[id];
   if(form.analyses.some(a=>API.fold(M.headLemma(a))==='לקח'))expected.push([c,String(v+1),form.word]);
  });
 }));
 assert(expected.length>0);
 const hits=model.unique(model.extra('לָקַח',false)).filter(h=>h.title===title);
 assert(hits.every(h=>h.corpus==='Mishnah'&&h.rel===source.rel));
 assert.deepEqual(hits.map(h=>[h.path[0],h.label,h.targetForms[0]]).sort(),expected.sort());
});
test('Hebrew and Greek grammars retain their respective dimensions',()=>{
 const h=model.features('HVpv2ms',false);assert.equal(h.stem[0],'Pi‘el');assert.equal(h.tense[0],'Imperativ');
 const g=model.features('V aor ind act 3rd pl',true);assert.deepEqual(g.tense,['aor']);assert.deepEqual(g.mood,['ind']);assert.deepEqual(g.voice,['act']);
});
test('Base-corpus occurrence counts agree with existing word cards',()=>{
 for(const [file,name,F,lemma,greek]of [['lxx-morph.js','LXX_MORPH',GM,'λαλέω',true],['oshb-forms.js','OSHB_FORMS',Forms,'559',false]]){
  const context={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8'),context);const D=context.window[name],mdl=F.model(D,lemma);
  assert.equal(model.count(model.base({D,mdl,F,greek})),mdl.total);
 }
});

test('Samaritan words retain their reading edition, morphology and surface form',()=>{
 const rows=model.filter(model.extra('ברא',false),'Samaritan',{});assert(rows.length>0);assert(rows.some(r=>r.features.pos.includes('Verb')));
 for(const h of model.unique(rows)){assert(h.version.includes('Tal–Florentin'));assert(h.rel);assert(h.targetForms.length);assert(!h.field);}
 assert(model.suggest('ברא',false,false).some(s=>s.source.includes('Samaritanus')));
});
test('All three Field witnesses are searchable with original fragments and citation identities',()=>{
 for(const source of ['Aquila','Symmachus','Theodotion']){
  const rows=model.filter(model.extra('ὀρθρίζω',true),source,{});assert(rows.length>0,source);
  const hit=model.unique(rows).find(h=>h.title==='Exodus'&&h.path[0]===31&&h.label==='6');assert(hit,source);
  assert(hit.field.reading.includes(source==='Symmachus'?'ὀρθρίσαντες':'ὤρθρισε'));assert(hit.field.sources.includes(source));assert.equal(hit.field.page,'140');
  assert(rows.some(r=>r.features.tense.includes('aor')));
 }
 assert(model.suggest('ὀρθρίζω',true,false)[0].source.includes('Aquila'));
});
test('All Greek corpora use the same grammatical paradigm and preserve occurrence identities',()=>{
 const rows=model.extra('δοκέω',true);
 for(const source of ['all','Josephus','Philo']){
  const selected=model.filter(rows,source,{}),table=model.greekModel(selected,'δοκέω');
  assert.equal(table.total,model.count(selected));assert(table.sections.some(s=>s.title==='Präsens'));
  const rendered=GM.render(table,{note:'Combined sources'});assert(rendered.includes('fmGrid'));assert(rendered.includes('fmG'));assert(!rendered.includes('Nur in der Septuaginta'));
  const indices=new Set();for(const section of table.sections)for(const block of section.blocks)for(const table of block.tables)for(const row of table.rows)for(const cell of row.cells)for(const form of cell)form.i.split(',').forEach(i=>indices.add(+i));
  assert.equal(model.count([...indices].map(i=>table.forms[i])),table.total,'Every attested form has an accessible table cell');
 }
 for(const source of ['Aquila','Symmachus','Theodotion']){
  const selected=model.filter(model.extra('ὀρθρίζω',true),source,{}),table=model.greekModel(selected,'ὀρθρίζω');
  assert.equal(table.total,model.count(selected));assert(table.sections.some(s=>s.title==='Aorist'));
 }
});
test('Alternative analyses do not inflate paradigm totals or same-form cells',()=>{
 const row=(voice)=>({form:'f',features:{pos:['V'],tense:['pres'],mood:['ind'],voice:[voice],person:['3'],number:['sg']},hits:[{id:'shared',n:1}]});
 const table=model.greekModel([row('act'),row('mid')],'x');assert.equal(table.total,1);assert.equal(table.sections[0].n,1);
 assert.equal(table.sections[0].blocks[0].tables[0].rows[0].cells[0][0].n,1);
});

test('Kaufmann word card counts each German edition at the same manuscript word',()=>{
 const rows=model.filter(model.extra('ארבע',false),'Mishnah',{}),hits=model.unique(rows);
 const four=hits.find(h=>h.title==='Mishnah Berakhot'&&h.path[0]===3&&h.label==='1'&&h.token===8);
 // Middot 2:5 quotes Ezekiel 46:22–23, with לארבעתם twice.
 const ezekiel=hits.filter(h=>h.title==='Mishnah Middot'&&h.path[0]===1&&h.label==='5');
 assert.deepEqual(ezekiel.filter(h=>[57,63].includes(h.token)).map(h=>h.token).sort(),[57,63]);
 // Menachot 3:7 contains the suffixed forms שבארבעתן and ארבעתן.
 const tzitzit=hits.filter(h=>h.title==='Mishnah Menachot'&&h.path[0]===2&&h.label==='7');
 assert.deepEqual(tzitzit.filter(h=>[41,47].includes(h.token)).map(h=>h.token).sort(),[41,47]);
 assert.equal(hits.length,372);
 const kelim=hits.find(h=>h.title==='Mishnah Kelim'&&h.path[0]===4&&h.label==='7'&&h.token===28);
 assert.equal(model.mishnahWording(kelim,1),'VIER');
 assert(model.mishnahReverse(1,'vier').groups.some(g=>g.positions.has(kelim.id)));
 assert.equal(model.mishnahWording(kelim,0),'','the unresolved negation at this word excludes it from Berlin rendering counts');
 const berlin=hits.find(h=>h.title==='Mishnah Kelim'&&h.path[0]===6&&h.label==='4'&&h.token===35);
 assert.equal(model.mishnahWording(berlin,0),'vier');
 assert(model.mishnahReverse(0,'vier').groups.some(g=>g.positions.has(berlin.id)));
 assert.equal(model.mishnahRenderings([four],0)[0][0],'vier');
 assert.equal(model.mishnahRenderings([four],1)[0][0],'vier'); // Goldschmidt's capitals in normal case
 assert.equal(model.mishnahRenderings([four],'pair')[0][0],'vier ⇄ vier');
 const labels=model.mishnahRenderings(hits,0).map(([text])=>text.toLowerCase());assert.equal(new Set(labels).size,labels.length,'no groups differing only in case or edge punctuation');
 for(const edition of [0,1,'pair']){
  const linked=model.mishnahRenderings(hits,edition).flatMap(([,group])=>group);
  assert(linked.length>0&&linked.length<hits.length);
  assert.equal(new Set(linked.map(h=>h.id)).size,linked.length);
 }
 assert.equal(Object.keys(model.mishnahBooks).length,63);
 assert.equal(new Set(Object.values(model.mishnahBooks).map(b=>b.order[0])).size,6);
 assert(rows.every(r=>!r.root));
 const family=model.mishnahRootRows('לקח');
 assert(family.length>0&&family.every(r=>r.root==='לקח'&&r.corpus==='Mishnah'));
});

test('reverse lookup follows the reviewed edition through to the individual Kaufmann word',()=>{
 const hits=model.unique(model.filter(model.extra('זיד',false),'Mishnah',{}));
 for(const edition of [0,1]){
  const group=model.mishnahRenderings(hits,edition).find(([s])=>s==='vorsätzlich');
  const reverse=model.mishnahReverse(edition,group[0]);
  const same=reverse.groups.find(g=>g.lemma==='זיד|V');
  assert.deepEqual(same.positions,new Set(group[1].map(h=>h.id)));
  assert.equal(reverse.total,edition===1?31:11);
  assert(reverse.groups.some(g=>g.head==='זוד'));
 }
 const section=hits.filter(h=>h.title==='Mishnah Terumot'&&h.path[0]===1&&h.label==='3').sort((a,b)=>a.token-b.token);
 assert.deepEqual(section.map(h=>model.mishnahWording(h,1)),['VORSÄTZLICH,','VORSÄTZLICH,','VORSÄTZLICH,','VORSÄTZLICH.']);
});

test('reverse lookup separates homographs and counts an ambiguous token once in the total',()=>{
 const api=API.create({hebrew:{'שמע':[['a','HNcmsa',[0,0]],['a','HVqp3ms',[0,0,0,0]],['b','HVqp3ms',[0,1]]]},mishnah:{text:['','die Stimme','Stimme','hörte'],translations:[[1,3,2,0]]}},{GM,Forms,Morph});
 const reverse=api.mishnahReverse(0,'Stimme');
 assert.equal(reverse.total,2);
 assert.deepEqual(reverse.groups.map(g=>[g.lemma,g.positions.size]),[['שמע|V',2],['שמע|N',1]]);
 assert.equal(api.mishnahReverse(1,'Stimme').total,0);
});

test('Mischna-Wiedergaben lassen sich nach deutschem Grundwort bündeln',()=>{
 const hits=model.unique(model.filter(model.extra('נשא',false),'Mishnah',{}));
 const single=model.mishnahRenderings(hits,0),bundled=model.mishnahRenderings(hits,0,true);
 assert(bundled.length<single.length/2,'deutlich weniger Gruppen');
 assert.equal(bundled[0][0],'heiraten');assert(bundled[0][1].length>100);
 assert(bundled[0][2].some(([v])=>v==='geheiratet hat')&&bundled[0][2].some(([v])=>/darf .*heiraten/.test(v)),'Wortlaute bleiben als Varianten');
 assert(!bundled.some(([t])=>/Fürst/.test(t)),'הַנָּשִׂיא ist das Nomen נשיא');
 const linked=bundled.flatMap(([,g])=>g);assert.equal(new Set(linked.map(h=>h.id)).size,linked.length,'jeder Beleg nur einmal');
 assert.equal(linked.length,single.flatMap(([,g])=>g).length,'Bündeln verliert keine Belege');
 assert(model.mishnahRenderings(hits,'pair',true).every(([t])=>t.split(' ⇄ ').every(Boolean)),'beide Seiten benannt');
});

test('Vienna Tosefta words carry Maʾagarim lemmas at their halakha and open the shipped edition',()=>{
 const D=c.window.WORD_CARD_CORPORA,shipped=require('../bundled/manifest.json').items;
 const works=D.works.filter(w=>w[3]==='Tosefta');
 assert.equal(works.length,61);assert.equal(D.coverage.tosefta.books,61);
 assert(works.every(([title,version,rel])=>shipped.some(e=>!e.hidden&&e.title===title&&e.rel===rel&&e.versionTitle===version)));
 const rows=model.extra('קרא',false).filter(r=>r.corpus==='Tosefta');
 const first=rows.flatMap(r=>r.hits.map(h=>({...h,form:r.form,f:r.features}))).find(h=>h.title==='Tosefta Berakhot (Lieberman)'&&h.path[0]===0&&h.label==='1'&&h.id.endsWith(':1'));
 assert.equal(first.form,'קורין');assert.deepEqual(JSON.parse(JSON.stringify(first.f)),{lemma:['קרא'],pos:['Verb'],stem:['Qal'],tense:['Partizip aktiv']});
});

test('context lines include words without a lemma and work for the Tosefta',()=>{
 const rows=model.extra('ארץ',false);
 const m=model.unique(model.filter(rows,'Mishnah',{})).find(h=>h.title==='Mishnah Berakhot'&&h.path[0]===0&&h.label==='5'&&h.token===30);
 assert(model.mishnahContext(m,0).he.some(x=>x.t==="מצרִ'"));
 const t=model.unique(model.filter(rows,'Tosefta',{})).find(h=>h.title==='Tosefta Berakhot (Lieberman)'&&h.path[0]===2&&h.label==='15'&&h.token===2);
 assert.equal(model.mishnahContext(t,0).he.map(x=>x.t).join(' '),'העומדים בחוצה לארץ מכוונין את לבם כנגד');
});

test('Mischna + Tosefta: one bar per corpus and tractate, Tosefta behind its Mishnah tractate',()=>{
 const w={I18N:{t:s=>s,loc:'de'}};w.window=w;vm.runInNewContext(fs.readFileSync(require.resolve('../word-card-chart.js'),'utf8'),w);vm.runInNewContext(fs.readFileSync(require.resolve('../mishnah-word-card.js'),'utf8'),w);
 const rows=model.filter(model.extra('נר',false),'MT',{}),hits=model.unique(rows);
 assert(hits.some(h=>h.corpus==='Mishnah')&&hits.some(h=>h.corpus==='Tosefta'));
 const html=w.MishnahWordCard.compare({api:model,hits,selected:rows,refs:()=>'',density:false},s=>String(s).replace(/</g,'&lt;'),s=>s);
 const keys=[...html.matchAll(/data-dist="([^"]+)"/g)].map(m=>m[1]);
 assert(keys.indexOf('Tosefta|Tosefta Shabbat (Lieberman)')===keys.indexOf('Mishnah|Mishnah Shabbat')+1);
 assert(keys.filter(k=>k.startsWith('Tosefta|')).length===61);
});
