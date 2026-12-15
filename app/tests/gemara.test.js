'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = path.join(__dirname, '..');
const window = {Morph:require('../morph.js'), BavliMorph:require('../bavli-core.js')};
function script(file) {
  return vm.runInNewContext(fs.readFileSync(path.join(app,file),'utf8'),{window,URL,URLSearchParams});
}
script('library-midrash-rabbah.js');
script('rabbinic-lemmas.js');
script('bavli-maagarim/berakhot.js');
script('bavli-context/berakhot.js');
script('gemara/berakhot.js');
const book = window.BAVLI_BOOKS.Berakhot;
const cards = window.MidrashRabbah;
function at(addr, index, word, edition = book) {
  const record = edition.units[addr][2].find(r=>r[0]===index);
  return cards.card(edition,record,null,'local',word,[addr,index]);
}

test('Berakhot 11a keeps the language notice, lexical role, witness, and alternative',()=>{
  const said = at('[20,0]',5,'מְפָרְשִׁי');
  assert.match(said.badge,/KI-Lesungen/);
  assert.match(said.analyses[0].description,/Pa‘el.*Partizip.*Pl.*Prädikat/);
  assert.ok(said.maagarim.links.length);
  const derivation = at('[20,4]',1,'מַשְׁמַע');
  assert.equal(derivation.status,'ambiguous');
  assert.equal(derivation.analyses.filter(a=>a.gemara).length,2);
  assert.equal(derivation.analyses[0].lemma,'שמע');
  assert.equal(derivation.analyses[1].lemma,'משמע');
});

test('wrong edition, wrong pointing, and Mishnah are excluded from the supplement',()=>{
  const has = (a,i,w,b) => at(a,i,w,b).analyses.some(x=>x.gemara);
  assert.ok(!has('[20,0]',5,'מְפָרְשִׁי',{...book,textHash:'wrong'}));
  assert.ok(!has('[20,0]',5,'מפרשי'));
  assert.ok(!has('[20,0]',5,'מְפָרְשֵׁי'));
  assert.ok(!has('[20,23]',2,'מְבָרֵךְ'));
  assert.ok(!has('[21,20]',1,'בְּרָכָה'));
  assert.ok(!has('[22,9]',30,'עַל'));
  assert.ok(!has('[23,22]',0,'מַתְנִי׳'));
  assert.ok(!has('[20,0]',0,'גְּמָ׳'));
});

test('every Gemara supplement fits its tractate and reviewed labels are position-specific',()=>{
  const files=fs.readdirSync(path.join(app,'gemara')).filter(name=>name.endsWith('.js'));
  assert.equal(files.length,37);
  let checked=0, pairs=0;
  for (const file of files) {
    const data=script('gemara/'+file);
    script('bavli-maagarim/'+file);
    const original=window.BAVLI_BOOKS[data.title];
    assert.equal(data.textHash,original.textHash);
    for(const [address,ids] of Object.entries(data.units)){
      assert.equal(ids.length,original.units[address][0]);
      const page=JSON.parse(address)[0];
      for(const id of ids) {
        if(!id)continue;
        const [w,status,analyses]=data.readings[id];
        assert.ok(w && data.labels[status]);
        assert.equal(analyses.length===0,status.endsWith('-open'));
        if(status.startsWith('pair-')){
          assert.equal(data.title,'Berakhot');
          assert.ok(page<20 || page>33);
          assert.ok(analyses[0][4]);
          pairs++;
        }
        if(['resolved','agree','partial','ambiguous'].includes(status)){
          assert.equal(data.title,'Berakhot');
          assert.ok(page>=20 && page<=33);
          checked++;
        }
      }
    }
  }
  assert.equal(checked,6523);
  assert.equal(pairs,60064);
});

test('Berakhot keeps the object suffix in the first quotation only',()=>{
  const a=at('[27,12]',12,'וּקְשַׁרְתָּם״').analyses[0];
  const b=at('[27,12]',27,'וּקְשַׁרְתֶּם״').analyses[0];
  assert.equal(a.morph,'HC/Vqq2ms/Sp3mp');
  assert.match(a.description,/Pronominalsuffix/);
  assert.match(a.note,/Dtn 6,8/);
  assert.equal(b.morph,'HC/Vqq2mp');
  assert.doesNotMatch(b.description,/Pronominalsuffix/);
  assert.match(b.note,/Dtn 11,18/);
  const c=at('[25,18]',41,'דְּאָמְרַתְּ').analyses;
  assert.match(c[0].description,/Subjektklitikon.*2\. Pers/);
  assert.doesNotMatch(c[1].description,/Subjektklitikon/);
});

test('Berakhot masks resumptions of the Mishnah and keeps the separate baraita',()=>{
  for (const [address,indices] of [
      ['[24,28]',[5,8]],['[25,25]',[0,2]],['[25,26]',[21,25]],['[25,28]',[4,34]],
      ['[26,0]',[0,7]],['[26,12]',[3,7]],['[27,10]',[0,9]],['[28,10]',[2,11]],
      ['[29,4]',[12,41]],['[30,19]',[0,3]],['[31,8]',[0,3]],['[32,7]',[37,44]],
      ['[33,6]',[16,46]],['[33,15]',[1,2]]]){
    for (const i of indices) assert.ok(!window.GEMARA_CARDS.Berakhot.units[address]?.[i],address+' '+i);
  }
  assert.ok(window.GEMARA_CARDS.Berakhot.units['[26,1]'][0]);
  assert.ok(window.GEMARA_CARDS.Berakhot.units['[28,21]'][14]);
});

test('previously unresolved pilot entries keep their separate review status',()=>{
  const x=at('[8,3]',28,'וְאִיתֵּימָא');
  assert.match(x.badge,/KI-Gegenprüfung/);
  assert.match(x.analyses[0].note,/Pilot/);
  assert.equal(x.status,'ambiguous');
  assert.deepEqual(Array.from(x.analyses.filter(a=>a.gemara),a=>a.morph),['AC/Vip3ms','AC/T']);
});

test('Berakhot covers every retained word from 2a to 64a with a gloss and morphology',()=>{
  const data = window.GEMARA_CARDS.Berakhot;
  const pages = new Set();
  let n = 0;
  for (const [address,ids] of Object.entries(data.units)) {
    const page = JSON.parse(address)[0];
    for (const id of ids) {
      if (!id) continue;
      const [word,status,options] = data.readings[id];
      const [lemma,morph,source,gloss] = options[0];
      assert.ok(word && lemma && /^[AH].+/.test(morph) && source && gloss && data.labels[status],address);
      pages.add(page);
      n++;
    }
  }
  assert.equal(n,66587);
  assert.deepEqual([...pages].sort((a,b)=>a-b),Array.from({length:125},(_,i)=>i+2));
});

test('Berakhot distinguishes sentence readings, form comparisons and the final page',()=>{
  assert.equal(at('[34,0]',8,'שְׁמַע').analyses[0].gloss,'Schma');
  const noise = at('[76,9]',21,'תּוֹךְ').analyses[0];
  assert.match(noise.description,/Interjektion.*Brodeln/);
  const entered = at('[123,3]',2,'עָל');
  assert.match(entered.badge,/KI-Gegenprüfung/);
  assert.match(entered.analyses[0].note,/Vergleich/);
  assert.equal(entered.analyses[0].lemma,'עלל');
  const last = at('[126,0]',1,'פְּעֻלְּתַי');
  assert.match(last.badge,/KI-Gegenprüfung/);
  assert.equal(last.analyses[0].gloss,'Peulletai');
});

test('Berakhot keeps the original gaps in short and cross-page quotations',()=>{
  const data = window.GEMARA_CARDS.Berakhot;
  for (const [addr,start,end] of [['[56,5]',4,9],['[65,25]',1,4],['[102,18]',15,20],
      ['[103,0]',1,9],['[123,3]',32,53],['[124,23]',41,50],['[125,18]',22,38]]) {
    for(let i=start-1;i<end;i++) assert.ok(!data.units[addr]?.[i],addr+' '+i);
  }
  for(const i of [30,53]) assert.ok(data.units['[123,3]'][i]);
});

test('contextual review distinguishes the imperative and the two readings of וברך',()=>{
  const go = at('[5,28]',75,'לְכוּ').analyses[0];
  assert.equal(go.morph,'HVqv2mp');
  assert.match(go.gloss,/geht/);
  const open = at('[42,7]',25,'פְּתַח').analyses[0];
  assert.equal(open.morph,'HVqv2ms');
  assert.equal(at('[95,6]',8,'וּבֵרַךְ').analyses[0].morph,'HC/Vpq3ms');
  assert.equal(at('[95,6]',17,'וּבָרֵךְ״').analyses[0].morph,'HC/Vpv2ms');
});

test('Berakhot keeps the verbal and nominal readings of עָנֵי apart',()=>{
  for (const index of [1,15]) {
    const response = at('[89,23]',index,'עָנֵי').analyses[0];
    assert.equal(response.morph,'AVqrmsa');
    assert.equal(response.gloss,'antwortete');
  }
  assert.equal(at('[115,2]',26,'עָנֵי').analyses[0].gloss,'armer Mann');
});

test('follow-up distinguishes doubt, the final clause and the bricks of 61b',()=>{
  const doubt = at('[5,27]',26,'מְסַפְּקָא').analyses[0];
  assert.equal(doubt.morph,'AVpsfsa');
  assert.match(doubt.note,/Sokoloff S. 827/);
  const end = at('[2,9]',2,'סֵיפָא').analyses[0];
  assert.equal(end.morph,'ANcfsd');
  assert.match(end.note,/Siegal S. 57/);
  const bricks = at('[121,15]',4,'לִבְנֵי').analyses[0];
  assert.equal(bricks.lemma,'לבינתא');
  assert.equal(bricks.gloss,'Ziegelsteine');
  assert.match(bricks.note,/Sokoloff S. 617/);
});

test('the two opaque words in the formula on 62a remain visibly uncertain',()=>{
  for (const [pos,word] of [[17,'תַּחִים'],[19,'תַּחְתִּים']]) {
    const card = at('[122,21]',pos,word);
    assert.match(card.badge,/unsichere Lesart/);
    assert.match(card.analyses[0].gloss,/unklar/);
  }
});

test('Berakhot blind review fixes a homograph and two misplaced analyses of לה',()=>{
  const said = at('[64,34]',42,'לַהּ').analyses[0];
  assert.equal(said.lemma,'ל');
  assert.equal(said.morph,'AR/Sp3fs');
  assert.equal(said.gloss,'es');
  const recipient = at('[35,6]',40,'לָהּ').analyses[0];
  assert.equal(recipient.morph,'HR/Sp3fs');
  assert.equal(recipient.gloss,'ihr');
  const offering = at('[123,10]',5,'מִנְחָה״').analyses[0];
  assert.equal(offering.gloss,'eine Opfergabe');
  assert.equal(at('[110,11]',16,'קָאוֵי').analyses[0].gloss,'wird sauer');
});

test('Berakhot retains the two interpretations on 8a and marks the copula on 30a',()=>{
  const entry=at('[14,12]',32,'כְּפִיטּוּרֵי');
  assert.equal(entry.status,'ambiguous');
  assert.deepEqual(Array.from(entry.analyses.filter(a=>a.gemara),a=>a.gloss),['wie Pilze','wie Stricke']);
  assert.match(entry.analyses[0].note,/Sokoloff.*899/);
  const identity=at('[58,17]',3,'הַיְינוּ').analyses[0];
  assert.match(identity.description,/Kopula/);
  assert.match(identity.note,/Siegal.*102/);
});

test('Shabbat displays the reviewed Gemara and skips the embedded Mishnah',()=>{
  script('bavli-maagarim/shabbat.js');
  const data=script('gemara/shabbat.js');
  const shabbat=window.BAVLI_BOOKS.Shabbat;
  const reviewed=(addr,i,word)=>cards.card(shabbat,shabbat.units[addr][2].find(r=>r[0]===i),
    null,'local',word,[addr,i]).analyses.filter(a=>a.gemara);
  assert.equal(reviewed('[3,2]',0,'יְצִיאוֹת').length,0);
  assert.equal(reviewed('[3,3]',4,'שְׁתַּיִם').length,0);
  assert.equal(reviewed('[4,4]',0,'שְׁנֵיהֶן').length,0);
  assert.match(reviewed('[3,10]',8,'עָסְקִינַן')[0].description,/Subjektklitikon/);
  assert.match(reviewed('[5,0]',16,'תְּשַׁיְּילֵיהּ')[0].description,/Pa‘el.*Präfixkonjugation.*Pronominalsuffix/);
  assert.equal(reviewed('[6,4]',5,'מִחַיַּיב')[0].lemma,'חוב');
  assert.equal(reviewed('[7,5]',14,'מְחַיֵּיב')[0].lemma,'חייב');
  assert.equal(reviewed('[8,1]',12,'מִי')[0].lemma,'מי');
  assert.equal(reviewed('[8,16]',12,'מֵי')[0].lemma,'מים');
  assert.equal(reviewed('[9,4]',0,'שֶׁמֶן')[0].lemma,'שמן');
  assert.equal(reviewed('[9,4]',12,'שֶׁמֶן').length,0);
  assert.equal(reviewed('[10,0]',0,'מִידֵּי')[0].lemma,'מידי');
  assert.equal(reviewed('[11,9]',24,'הַבִּקְעָה').length,0);
  assert.equal(reviewed('[206,3]',22,'אָלֶ״ף')[0].gloss,'Buchstabe Alef');
  assert.equal(reviewed('[313,1]',0,'וּמִדִּבְרֵיהֶם').length,0);
  assert.equal(reviewed('[313,1]',6,'עוּלָּא')[0].lemma,'עולא');
  assert.equal(reviewed('[313,1]',37,'אֲנָא')[0].gloss,'ich');
  const pages=new Set();
  let count=0, singles=0, total=0;
  for(const [addr,ids] of Object.entries(data.units)){
    const page=JSON.parse(addr)[0];
    for(const id of ids) if(id){
      const [,status,options]=data.readings[id];
      assert.ok(status.startsWith('shabbat-'));
      assert.ok(options[0][0] && options[0][1] && options[0][3] && options[0][4]);
      pages.add(page);
      total++;
      const inBatch=status==='shabbat-context';
      assert.equal(inBatch,page>=2 && page<=9);
      if(inBatch) count++;
      if(status==='shabbat-terminal') singles++;
    }
  }
  assert.equal(total,105810);
  assert.equal(singles,175);
  assert.equal(pages.size,312);
  assert.equal(count,1685);
});

test('Shabbat follow-up keeps homographs, letters and the repeated verse apart',()=>{
  const data=script('gemara/shabbat.js');
  const get=(addr,i)=>data.readings[data.units[addr][i]][2][0];
  assert.equal(get('[12,1]',5)[0],'כ/ד/עולא');
  assert.equal(get('[12,3]',9)[1],'HVNrmsa');
  assert.equal(get('[39,10]',26)[3],'er schälte ab');
  assert.equal(get('[157,0]',7)[3],'Pergament');
  assert.equal(get('[62,1]',14)[3],'Magd');
  assert.equal(get('[194,2]',11)[3],'Elle');
  assert.equal(get('[41,9]',4)[3],'am fünfundzwanzigsten');
  assert.equal(get('[205,5]',7)[3],'Buchstabe Alef');
  assert.equal(get('[257,15]',23)[3],'deine Nabelschnur');
  assert.equal(get('[257,16]',9)[1],'HVPp3ms');
  assert.equal(get('[19,5]',71)[6],'1cs');
  assert.equal(get('[157,4]',7)[6],'1cp');
  assert.equal(get('[182,6]',37)[1],'AVip3ms');
  assert.equal(get('[188,2]',36)[3],'Schilfrohre');
  assert.equal(get('[66,8]',8)[3],'soll Geltung erlangen');
  assert.ok(data.units['[240,3]'].slice(14,27).every(x=>!x));
  assert.ok(data.units['[240,3]'][27]);
  assert.ok(data.units['[240,4]'].slice(53,62).every(x=>!x));
});

test('Eruvin 2a–5b retains the discussion and masks the Mishnah citations',()=>{
  const data=script('gemara/eruvin.js');
  const ids=data.units['[2,2]'];
  assert.equal(ids[0],0);
  assert.ok(ids.slice(3,13).every(x=>!x));
  assert.equal(ids[18],0);
  assert.equal(data.readings[ids[20]][2][0][3],'Zugangsgasse');
  assert.ok(data.units['[2,6]'][0]);
  assert.ok(data.units['[2,6]'].slice(1).every(x=>!x));
  const counts = Array(8).fill(0);
  for(const [addr,line] of Object.entries(data.units)){
    const page=JSON.parse(addr)[0];
    for(const id of line) if(id){
      const [,status,options]=data.readings[id];
      assert.equal(status==='eruvin-context',page>=2 && page<=9);
      if(status==='eruvin-context'){
        counts[page-2]++;
        assert.ok(options[0][0] && options[0][1] && options[0][3] && options[0][4]);
      }
    }
  }
  assert.deepEqual(counts,[214,266,473,212,192,247,288,187]);
  assert.ok(data.units['[3,13]'].slice(21).every(x=>!x));
  assert.ok(data.units['[3,14]'].slice(15,18).every(x=>!x));
  assert.equal(data.readings[data.units['[3,14]'][20]][2][0][3],'lehre ihn');
});

test('Eruvin distinguishes quotations, readings with the same consonants and subject clitics',()=>{
  script('bavli-maagarim/eruvin.js');
  const data=script('gemara/eruvin.js');
  const eruvin=window.BAVLI_BOOKS.Eruvin;
  const first=(addr,i,word)=>cards.card(eruvin,eruvin.units[addr][2].find(r=>r[0]===i),
    null,'local',word,[addr,i]).analyses.find(a=>a.gemara);
  assert.match(first('[4,0]',15,'דִּתְנַן').note,/Middot 3,7/);
  assert.equal(first('[4,0]',16,'חָמֵשׁ'),undefined);
  assert.equal(first('[4,19]',10,'מַדְכְּרִי').morph,'AVarmpa');
  assert.equal(first('[4,24]',15,'מִדַּכְרִי').morph,'AVirmpa');
  assert.equal(first('[4,24]',15,'מַדְכְּרִי'),undefined);
  assert.match(first('[5,1]',5,'תַּנְיָא').note,/Baraita/);
  assert.ok(data.units['[5,1]'].slice(8,18).every(Boolean));
  assert.equal(data.units['[5,16]'],undefined);
  assert.equal(data.units['[5,17]'],undefined);
  assert.match(first('[6,11]',1,'לִכְדִתְנַן').note,/Negaim 13,9/);
  assert.ok(data.units['[6,11]'].slice(2).every(x=>!x));
  assert.equal(first('[7,6]',13,'נִימָא').gloss,'ein Haar');
  assert.ok(data.units['[7,15]'].slice(3,7).every(x=>!x));
  assert.equal(first('[7,15]',7,'מַאי').gloss,'was');
  assert.equal(first('[8,7]',13,'אִין').gloss,'ja');
  assert.equal(first('[8,8]',6,'אֵין').gloss,'nicht');
  assert.match(first('[8,9]',3,'מַשְׁכַּחַתְּ').description,/Subjektklitikon.*2\. Pers/);
  assert.match(first('[9,10]',8,'שֶׁנִּפְרַץ').description,/Nif‘al/);
});

test('Eruvin has source-aware suggestions through 105a, distinct from individual readings',()=>{
  const data=script('gemara/eruvin.js');
  const pages=new Set();
  let total=0,singles=0;
  for(const [addr,line] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    pages.add(page);
    for(const id of line) if(id){
      const [,status,options]=data.readings[id];
      assert.ok(status.startsWith('eruvin-'));
      assert.ok(options[0][3].trim());
      assert.ok(options[0][0] && options[0][1] && options[0][4]);
      total++;
      if(status==='eruvin-terminal' || status==='eruvin-context') singles++;
    }
  }
  assert.equal(pages.size,207);
  assert.equal(total,62054);
  assert.equal(singles,2301);
  const first=(addr,i)=>data.readings[data.units[addr][i-1]]?.[2][0];
  assert.match(first('[2,2]',14)[5],/Sokoloff 634–635.*Siegal 95–96/);
  assert.equal(first('[7,2]',14)[1],'APdxcp');
  assert.equal(first('[15,17]',7)[6],'1cp');
  assert.equal(first('[21,12]',19)[1],'AVqv2ms/Sp3mp');
  assert.equal(first('[21,12]',22)[1],'AVqp3ms/Sp3mp');
  assert.equal(first('[34,13]',11),undefined);
  assert.equal(first('[34,13]',12)[0],'מאי');
  assert.equal(first('[34,13]',13)[0],'דיופרא');
  assert.equal(first('[15,15]',11)[0],'ב/שנים');
  assert.equal(first('[101,7]',17)[0],'ב/שנה');
  assert.equal(first('[53,10]',5)[3],'Rindvieh');
  assert.equal(first('[86,0]',9)[0],'מלא');
  assert.equal(first('[105,5]',24)[3],'Esel');
  assert.equal(first('[105,5]',27)[3],'Wein');
  assert.equal(first('[105,8]',11)[3],'Schöpfkelle');
  assert.match(first('[105,8]',11)[5],/Jastrow/);
  assert.equal(first('[105,8]',13)[3],'gegen den Krug');
  assert.equal(first('[105,9]',14)[3],'im Krug');
  assert.match(first('[105,10]',13)[5],/Mangold/);
  assert.match(first('[105,10]',15)[5],/Senf/);
  assert.equal(first('[105,13]',18)[1],'HC/Vhp3fs/Sp3ms');
  assert.equal(first('[208,7]',36),undefined);
  assert.equal(first('[208,9]',6),undefined);
  assert.equal(first('[208,9]',19)[1],'HVqrmsa/Sp3fs');
  assert.equal(first('[208,10]',18)[0],'רבנן');
});

test('Pesachim 2a–121b keeps source positions and separates proposals from individual readings',()=>{
  script('bavli-maagarim/pesachim.js');
  script('bavli-context/pesachim.js');
  const data=script('gemara/pesachim.js');
  const pesachim=window.BAVLI_BOOKS.Pesachim;
  assert.equal(data.textHash,pesachim.textHash);
  let count=0,singles=0,alternatives=0;
  const pages=new Set();
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    pages.add(page);
    assert.equal(ids.length,pesachim.units[addr][0]);
    for(const id of ids) if(id){
      const [word,status,options]=data.readings[id];
      assert.ok(word && data.labels[status] && status.startsWith('pesachim-'));
      const [lemma,morph,,gloss,role]=options[0];
      assert.ok(lemma && morph && gloss.trim() && role);
      if(status==='pesachim-terminal') singles++;
      else assert.ok(page!==2 && page!==241);
      if(options.length>1) alternatives++;
      count++;
    }
  }
  assert.deepEqual([Math.min(...pages),Math.max(...pages),pages.size],[2,241,240]);
  assert.deepEqual([count,singles,alternatives],[76846,433,8822]);
  const first=(addr,i,word)=>cards.card(pesachim,pesachim.units[addr][2].find(r=>r[0]===i-1),
    null,'local',word,[addr,i-1]).analyses.find(a=>a.gemara);
  assert.equal(first('[2,2]',3,'אוֹר').morph,'HVqp3ms');
  assert.equal(first('[2,2]',7,'אוֹר״').morph,'HNcbsa');
  assert.equal(first('[2,2]',20,'נְהַר').gloss,'wurde hell');
  assert.equal(first('[2,3]',5,'שָׁמֶשׁ').gloss,'die Sonne');
  assert.match(first('[4,8]',25,'נַגְהֵי״').note,/Vorabend/);
  assert.match(first('[5,9]',23,'קָאָכֵילְנָא').description,/Subjektklitikon.*1\. Pers/);
  assert.equal(data.readings[data.units['[5,9]'][22]][2][0][4],'Prädikat');
  assert.ok(data.units['[22,4]'].slice(1,20).every(id=>!id));
  assert.match(first('[22,4]',21,'וְתַנְיָא').note,/Nebenfragen/);
  assert.match(first('[69,14]',2,'דְּנִפְדּוּ').description,/Nif‘al/);
  assert.equal(first('[241,1]',17,'שְׁאֵיל').gloss,'fragte');
  assert.equal(first('[241,1]',17,'שָׁאַל'),undefined);
  assert.match(first('[241,1]',30,'שְׁתַּיִם').note,/Segenssprüche/);
});

test('Yoma preserves gaps, the earlier readings and the new individual decisions',()=>{
  script('bavli-maagarim/yoma.js');
  script('bavli-context/yoma.js');
  const data=script('gemara/yoma.js');
  const yoma=window.BAVLI_BOOKS.Yoma;
  assert.equal(data.textHash,yoma.textHash);
  const numbers=new Set(['[25,0].10','[25,2].47','[43,3].26','[44,10].11','[45,8].16','[51,5].16','[137,19].9','[137,20].7']);
  const secondReadings=new Set(['[17,17].22','[50,2].5','[142,11].27','[143,19].28','[171,11].16','[171,11].25','[172,15].10']);
  let count=0,missing=0,earlier=0,priority=0;
  for(const [addr,ids] of Object.entries(data.units)){
    assert.equal(ids.length,yoma.units[addr][0]);
    for(const [i,id] of ids.entries()) if(id){
      const [word,status,options]=data.readings[id];
      assert.ok(word && data.labels[status] && status.startsWith('yoma-'));
      const number=numbers.delete(addr+'.'+(i+1));
      const second=secondReadings.delete(addr+'.'+(i+1));
      assert.equal(status==='yoma-terminal',number || second || [2,174].includes(JSON.parse(addr)[0]));
      if(number) assert.deepEqual(Array.from(options[0].slice(0,2)),['ב/שנים','HR/Acmpc']);
      else if(!second && status==='yoma-terminal') earlier++;
      assert.ok(status!=='yoma-tentative' && status!=='yoma-extra');
      if(status==='yoma-reviewed' || status==='yoma-review-uncertain') priority++;
      const [lemma,morph,,gloss,role]=options[0];
      assert.ok(lemma && morph && role);
      if(!gloss.trim()) missing++;
      count++;
    }
  }
  assert.equal(numbers.size,0);
  assert.equal(secondReadings.size,0);
  assert.deepEqual([count,missing,earlier,priority],[51770,0,421,7962]);
  const start=data.units['[2,2]'];
  assert.ok(start[1] && start[2] && start.slice(3,26).every(id=>!id) && start[26]);
  assert.equal(data.units['[110,0]'],undefined);
  assert.equal(at('[27,2]',9,'הַמִּצְפָּה',yoma).analyses.find(a=>a.gemara).gloss,'Mizpa');
});

test('Yoma cards distinguish similar words by their immediate context',()=>{
  script('bavli-maagarim/yoma.js');
  script('bavli-context/yoma.js');
  const data=script('gemara/yoma.js');
  const first=(addr,n)=>{
    const word=data.readings[data.units[addr][n-1]][0];
    return at(addr,n-1,word,window.BAVLI_BOOKS.Yoma);
  };
  assert.equal(first('[116,14]',5).analyses[0].gloss,'der Altarrampe');
  assert.equal(first('[123,4]',30).analyses[0].gloss,'Lamm');
  assert.equal(first('[137,9]',5).analyses[0].gloss,'ein einzelnes Haar');
  assert.equal(first('[138,16]',11).analyses[0].gloss,'wurden dargebracht');
  assert.equal(first('[161,9]',2).analyses[0].gloss,'Salzlake');
  assert.equal(first('[173,4]',2).analyses[0].gloss,'er spricht es');
  const more=first('[157,0]',57);
  assert.match(more.badge,/KI-Einzelprüfung im Satz/);
  assert.equal(more.analyses[0].gloss,'und noch etwas darüber');
  assert.match(more.analyses[0].note,/Raschi.*79b/);
  assert.equal(first('[159,1]',26).analyses[0].gloss,'dass bei dieser Menge');
  assert.equal(first('[159,4]',18).analyses[0].gloss,'dass in dieser Zeit');
  assert.match(first('[159,1]',27).badge,/weiterhin unsicher/);
  assert.equal(first('[174,9]',1).analyses[0].gloss,'trägt vor');
  assert.equal(first('[174,9]',2).analyses[0].gloss,'ein Tradent');
});

test('Sukkah 2a–56b retains quotation gaps and identifies readings by address and word',()=>{
  script('bavli-maagarim/sukkah.js');
  script('bavli-context/sukkah.js');
  const data=script('gemara/sukkah.js');
  const sukkah=window.BAVLI_BOOKS.Sukkah;
  assert.equal(data.textHash,sukkah.textHash);
  const pages=new Set();
  let count=0,singles=0,alternatives=0;
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    pages.add(page);
    assert.equal(ids.length,sukkah.units[addr][0]);
    for(const id of ids) if(id){
      const [word,status,options]=data.readings[id];
      assert.ok(word && data.labels[status] && status.startsWith('sukkah-'));
      const [lemma,morph,,gloss,role]=options[0];
      assert.ok(lemma && morph && gloss.trim() && role);
      if(status==='sukkah-terminal') singles++;
      else assert.ok(page!==2 && page!==111);
      if(options.length>1) alternatives++;
      count++;
    }
  }
  assert.deepEqual([Math.min(...pages),Math.max(...pages),pages.size],[2,111,110]);
  assert.deepEqual([count,singles,alternatives],[29386,737,3390]);
  const start=data.units['[2,2]'];
  assert.ok(start[1] && start[2] && start.slice(3).every(id=>!id));
  assert.equal(data.units['[11,5]'],undefined);
  const first=(addr,i,word)=>cards.card(sukkah,sukkah.units[addr][2].find(r=>r[0]===i-1),
    null,'local',word,[addr,i-1]).analyses.find(a=>a.gemara);
  assert.match(first('[2,2]',2,'תְּנַן').note,/Eruvin/);
  assert.equal(first('[3,4]',13,'לַסְּכָךְ').morph,'HR/Td/Ncmsa');
  assert.equal(first('[22,2]',14,'לְסַכֵּךְ').morph,'HR/Vpc');
  assert.equal(first('[22,2]',14,'לַסְּכָךְ'),undefined);
  assert.match(first('[90,5]',19,'דִּמְ').note,/דממשמשי/);
  assert.equal(first('[111,6]',26,'אִין').gloss,'ja');
  assert.equal(first('[111,7]',25,'יֹאכֵלוּ״').gloss,'sie werden essen');
});

const gapProposals=fs.readFileSync(path.join(app,'tools/maagarim-index/gemara/gap-proposals.tsv'),'utf8')
  .trimEnd().split('\n').slice(1).map(line=>line.split('\t'));

for(const [title,slug,pageCount,words,singles,alternatives,pendingCount=0] of [
  ['Beitzah','beitzah',78,22892,110,2701],
  ['Rosh Hashanah','rosh-hashanah',67,21440,84,2168],
  ['Taanit','taanit',59,24469,98,2592],
  ['Megillah','megillah',61,27164,98,2951],
  ['Moed Katan','moed-katan',55,21592,80,2336],
  ['Chagigah','chagigah',51,17194,131,1628],
  ['Yevamot','yevamot',241,76582,802,8877],
  ['Ketubot','ketubot',222,66420,816,8430],
  ['Nedarim','nedarim',176,28567,1259,3708],
  ['Nazir','nazir',129,23867,1412,3167],
  ['Sotah','sotah',96,33922,809,3186],
  ['Gittin','gittin',178,55667,1126,6995],
  ['Kiddushin','kiddushin',162,55539,1103,6297],
  ['Bava Kamma','bava-kamma',236,80213,2075,9297,0],
  ['Bava Metzia','bava-metzia',235,79378,2448,9982,0],
  ['Bava Batra','bava-batra',349,83583,2749,9915,0],
  ['Sanhedrin','sanhedrin',223,96146,2791,9335,0],
  ['Makkot','makkot',46,15191,318,1605,0],
  ['Shevuot','shevuot',95,29130,631,3467,0],
  ['Avodah Zarah','avodah-zarah',150,48585,1682,5723,0],
  ['Horayot','horayot',25,11675,309,1411,0],
  ['Zevachim','zevachim',236,63998,1321,6843,0],
  ['Menachot','menachot',217,66743,1435,6918,0],
  ['Chullin','chullin',281,85644,2813,10426,0],
  ['Bekhorot','bekhorot',119,36655,1062,4047,0],
  ['Arakhin','arakhin',65,21836,598,2373,0],
  ['Temurah','temurah',65,21349,509,2562,0],
  ['Keritot','keritot',53,23739,566,2554,0],
  ['Meilah','meilah',41,6287,211,761,0],
  ['Tamid','tamid',12,2496,245,282,0],
  ['Niddah','niddah',143,47077,1472,5533,0],
]){
  test(title+' cards match the individual readings and leave citation positions empty',()=>{
    script('bavli-maagarim/'+slug+'.js');
    script('bavli-context/'+slug+'.js');
    const data=script('gemara/'+slug+'.js');
    const edition=window.BAVLI_BOOKS[title];
    assert.equal(data.textHash,edition.textHash);
    const rows=name=>fs.readFileSync(path.join(app,'tools/maagarim-index/gemara',slug+'-'+name+'.tsv'),'utf8')
      .trimEnd().split('\n').slice(1).map(line=>line.split('\t'));
    const address=ref=>{
      const [,daf,side,segment]=ref.match(/^(\d+)([ab]):(\d+)$/);
      return JSON.stringify([2*Number(daf)-2+(side==='b'?1:0),Number(segment)-1]);
    };
    const pages=new Set();
    const pending=new Map();
    if(pendingCount) for(const [ref,word,kind] of rows('pending')){
      const [segment,n]=ref.split('.');
      pending.set(address(segment)+'.'+n,[word,slug+'-'+kind]);
    }
    assert.equal(pending.size,pendingCount);
    let count=0,individual=0,multiple=0;
    for(const [addr,ids] of Object.entries(data.units)){
      pages.add(JSON.parse(addr)[0]);
      assert.equal(ids.length,edition.units[addr][0]);
      for(const [index,id] of ids.entries()) if(id){
        const [word,status,options]=data.readings[id];
        assert.ok(word && data.labels[status] && status.startsWith(slug+'-'));
        const key=addr+'.'+(index+1);
        if(pending.has(key)){
          assert.deepEqual([word,status],pending.get(key));
          assert.equal(options.length===0,status===slug+'-open');
          pending.delete(key);
        } else {
          const [lemma,morph,,gloss,role]=options[0];
          assert.ok(lemma && morph && gloss.trim() && role);
          assert.ok(status!==slug+'-open' && status!==slug+'-partial');
        }
        if(status===slug+'-terminal') individual++;
        if(options.length>1) multiple++;
        count++;
      }
    }
    assert.equal(pending.size,0);
    for(const [book,word,,,lemma,morph,,,gloss,refs] of gapProposals){
      if(book!==title) continue;
      for(const ref of refs.split(' ')){
        const [segment,n]=ref.split('.');
        const addr=address(segment);
        const id=data.units[addr][n-1];
        const [surface,status,options]=data.readings[id];
        assert.deepEqual([surface,status],[word,slug+'-tentative'],ref);
        assert.deepEqual([options[0][0],options[0][1],options[0][3]],[lemma,morph,gloss],ref);
        const card=at(addr,n-1,word,edition).analyses.find(a=>a.gemara);
        const revised=data.sourceReviews?.readings[data.sourceReviews.units[addr]?.[n-1]];
        assert.match(data.labels[status],/unsichere Analyse/,ref);
        assert.equal(card.gemara,data.labels[revised?.[1] || status],ref);
        assert.match(card.note,/vorläufig/,ref);
      }
    }
    const firstPage=title==='Tamid'?50:['Yevamot','Nedarim','Sanhedrin','Shevuot','Keritot'].includes(title)?3:2;
    // Nedarim 45b, 52a and 57a contain only Mishnah. Nazir 33b is empty. Bava Batra 158a is Mishnah.
    // Zevachim 71a and 112b and Tamid 30b and 31a contain only Mishnah.
    const gaps=({Nedarim:[89,102,112],Nazir:[65],'Bava Batra':[314],Zevachim:[140,223],Tamid:[59,60]})[title] || [];
    const expectedPages=Array.from({length:pageCount+gaps.length},(_,i)=>i+firstPage);
    assert.deepEqual(pages,new Set(expectedPages.filter(page=>!gaps.includes(page))));
    assert.deepEqual([count,individual,multiple],[words,singles,alternatives]);
    const readings=rows('passages');
    assert.equal(readings.length,singles);
    for(const [ref,word,lemma,morph,,,gloss,note] of readings){
      const [segment,n]=ref.split('.');
      const addr=address(segment);
      const original=data.readings[data.units[addr][n-1]];
      assert.match(data.labels[original[1]],/KI-Einzellesung/,ref);
      assert.deepEqual([original[2][0][0],original[2][0][1],original[2][0][3]],[lemma,morph,gloss],ref);
      const hit=at(addr,n-1,word,edition).analyses.find(a=>a.gemara);
      assert.ok(hit,ref);
      const review=data.verbReviews?.[addr]?.[n-1] ??
        data.sourceReviews?.readings[data.sourceReviews.units[addr]?.[n-1]];
      assert.equal(hit.gemara,data.labels[review?.[1] || original[1]],ref);
      if(review?.[1]?.endsWith('-open')) assert.match(hit.gemara,/Deutung offen/,ref);
      const effective=review?.[2][0] || original[2][0];
      assert.deepEqual([hit.lemma,hit.morph,hit.gloss],[effective[0],effective[1],effective[3]],ref);
      if(note!=='-') assert.ok(hit.note.includes(note),ref);
    }
    for(const [ref,start,quote] of rows('quotes')){
      const addr=address(ref);
      const end=Number(start)-1+quote.split(' ').length;
      assert.ok(start>=1 && end<=edition.units[addr][0],ref);
      for(let i=start-1;i<end;i++) assert.ok(!data.units[addr]?.[i],ref);
    }
  });
}

test('Yevamot distinguishes homographs, preserves split words, and excludes the opening Mishnah',()=>{
  script('bavli-maagarim/yevamot.js');
  script('bavli-context/yevamot.js');
  const data=script('gemara/yevamot.js');
  const edition=window.BAVLI_BOOKS.Yevamot;
  const first=(addr,i,word)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  assert.equal(first('[2,0]',1,'חֲמֵשׁ'),undefined);
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    if(page===3 || page===243){
      for(const id of ids) if(id) assert.equal(data.readings[id][1],'yevamot-terminal');
    }
  }
  assert.equal(first('[5,1]',7,'צָרַת').gloss,'Mitfrau von');
  assert.equal(first('[125,14]',3,'צָרַת').gloss,'um die Sorge');
  assert.equal(first('[211,8]',21,'יְבָמִי״').morph,'HNcmsc/Sp1cs');
  assert.equal(first('[211,8]',24,'יַבְּמִי״').morph,'HVpc/Sp1cs');
  assert.equal(first('[211,8]',24,'יְבָמִי״'),undefined);
  assert.match(first('[81,13]',11,'ינַן').note,/משגח\[ינן\]/);
  assert.match(first('[208,5]',6,'יְבָמָהּ').note,/unsicher/);
});

test('Ketubot separates quoted words from discussion and distinguishes uses of the same form',()=>{
  script('bavli-maagarim/ketubot.js');
  script('bavli-context/ketubot.js');
  const data=script('gemara/ketubot.js');
  const edition=window.BAVLI_BOOKS.Ketubot;
  const first=(addr,i,word)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  assert.equal(data.units['[2,0]'],undefined);
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    if(page===2 || page===223){
      for(const id of ids) if(id) assert.equal(data.readings[id][1],'ketubot-terminal');
    }
  }
  assert.equal(first('[3,1]',7,'נִישְּׂאוּ'),undefined);
  assert.equal(first('[3,1]',13,'נָשְׂאוּ״').morph,'HVqp3cp');
  assert.equal(first('[3,1]',18,'נִישְּׂאוּ״').morph,'HVNp3cp');
  assert.equal(first('[8,5]',5,'בָּרְבִיעִי').gloss,'am Mittwoch');
  assert.equal(first('[17,1]',10,'הָרְבִיעִי'),undefined);
  assert.match(first('[17,1]',11,'לְיוֹם').note,/Abajes Folgerung/);
  assert.equal(first('[83,1]',33,'מַעַל״').gloss,'einen Treubruch');
  assert.equal(first('[178,0]',8,'כְּתוּבָּה').gloss,'die Eheurkunde');
  assert.equal(first('[178,0]',14,'כְּתוּבָּה').gloss,'Ketubba-Betrag');
  assert.equal(first('[189,15]',4,'נִיזּוֹנֶת״').morph,'HVNrfsa');
  assert.equal(first('[189,15]',7,'הַנִּיזּוֹנֶת״').morph,'HTd/VNrfsa');
  assert.match(first('[207,6]',13,'ן').note,/Jastrow.*unsicher/);
});

test('Nedarim preserves the discussion, technical senses, split mnemonic and wordplay',()=>{
  script('bavli-maagarim/nedarim.js');
  script('bavli-context/nedarim.js');
  const data=script('gemara/nedarim.js');
  const edition=window.BAVLI_BOOKS.Nedarim;
  const first=(addr,i,word)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  const individual=[0,0];
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    if(page===3 || page===181){
      for(const id of ids) if(id){
        assert.equal(data.readings[id][1],'nedarim-terminal');
        individual[page===3?0:1]++;
      }
    }
  }
  assert.deepEqual(individual,[97,181]);
  assert.equal(first('[3,3]',8,'הָאוֹמֵר'),undefined);
  assert.match(first('[3,3]',7,'יָדוֹת').note,/Jastrow/);
  assert.equal(first('[9,4]',2,'יָדַיִם').gloss,'unvollständige Erklärungen');
  assert.match(first('[39,7]',15,'ת').note,/Merkhilfe/);
  assert.match(first('[39,7]',17,'ח').note,/Merkhilfe/);
  assert.equal(first('[65,5]',20,'בַּעַל').gloss,'Eigentümer');
  assert.equal(first('[181,5]',13,'בַּעַל').gloss,'der Ehemann');
  assert.equal(first('[131,7]',11,'בָּבָא').gloss,'Bava');
  assert.equal(first('[131,7]',14,'אַבָּבָא').gloss,'am Tor');
  assert.equal(first('[136,2]',4,'שְׁאֵלָה').gloss,'die Bitte um Entbindung');
  assert.equal(first('[151,0]',13,'יְפֵרֶנּוּ״').morph,'HVhi3ms/Sp3ms');
  assert.equal(first('[160,3]',22,'נִשְׁאַל').gloss,'wurde gestellt');
  assert.match(first('[181,3]',12,'בִּכְלָאֵי').note,/unsicher/);
});

test('Nazir distinguishes the frame of a citation and contextual readings across folios',()=>{
  script('bavli-maagarim/nazir.js');
  script('bavli-context/nazir.js');
  const data=script('gemara/nazir.js');
  const edition=window.BAVLI_BOOKS.Nazir;
  const first=(addr,i,word)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  const completed=new Map([[2,103],[3,136],[4,188],[41,207],[42,134],
    [52,27],[64,31],[76,153],[117,26],[131,70]]);
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    if(!completed.has(page)) continue;
    for(const id of ids) if(id){
      assert.equal(data.readings[id][1],'nazir-terminal');
      completed.set(page,completed.get(page)-1);
    }
  }
  for(const [page,remaining] of completed) assert.equal(remaining,0,String(page));
  assert.equal(first('[2,7]',15,'מַדְלִיקִין'),undefined);
  assert.equal(first('[2,7]',16,'וּמְפָרֵשׁ').gloss,'und er erläutert');
  assert.equal(first('[2,7]',17,'אֵין'),undefined);
  assert.equal(first('[9,6]',13,'שְׁלֵימִין״').gloss,'volle');
  assert.equal(first('[9,7]',1,'תְּנַן').gloss,'wir haben gelernt');
  assert.equal(first('[41,8]',4,'בַּעַל').gloss,'der Ehemann');
  assert.equal(first('[41,8]',16,'בְּעָלֶיהָ').gloss,'seine Eigentümer');
  assert.match(first('[64,0]',10,'אִי').note,/unsicher/);
  assert.equal(first('[76,3]',7,'רָבֵי').gloss,'wächst es');
  assert.match(first('[77,0]',1,'עִיקְבֵי').note,/Blattwechsel/);
  assert.equal(first('[88,10]',8,'ב').gloss,'zwei');
  assert.equal(first('[131,3]',2,'רַבִּי').gloss,'Rabbi');
  assert.equal(first('[131,3]',17,'וְרַב').gloss,'und groß ist');
});

test('Sotah keeps homographs, split words and the final baraita at their source positions',()=>{
  script('bavli-maagarim/sotah.js');
  script('bavli-context/sotah.js');
  const data=script('gemara/sotah.js');
  const edition=window.BAVLI_BOOKS.Sotah;
  const first=(addr,i,word)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  const completed=new Map([[2,186],[97,447]]);
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    if(!completed.has(page)) continue;
    for(const id of ids) if(id){
      assert.equal(data.readings[id][1],'sotah-terminal');
      completed.set(page,completed.get(page)-1);
    }
  }
  for(const [page,remaining] of completed) assert.equal(remaining,0,String(page));
  assert.equal(first('[2,9]',10,'עַד').gloss,'bis');
  assert.equal(first('[2,9]',19,'עֵד').gloss,'Zeuge');
  assert.equal(first('[2,10]',3,'עֵד'),undefined);
  assert.equal(first('[46,9]',8,'י').gloss,'Wortende von קנויי');
  assert.equal(first('[46,9]',9,'מְקַנֵּי').gloss,'er verwarnt');
  assert.equal(first('[54,2]',12,'בַּעַל״').morph,'HNcmsa');
  assert.equal(first('[54,2]',14,'בּוֹעֵל״').morph,'HVqrmsa');
  assert.equal(first('[97,15]',5,'הַחׇכְמָה'),undefined);
  assert.equal(first('[97,15]',6,'תָּנוּ').gloss,'es lehrten');
  assert.match(first('[97,16]',12,'מִשֶּׁמֵּת').note,/Baraita/);
});

test('Gittin preserves quotation boundaries, split words and rival readings of the same verse',()=>{
  script('bavli-maagarim/gittin.js');
  script('bavli-context/gittin.js');
  const data=script('gemara/gittin.js');
  const edition=window.BAVLI_BOOKS.Gittin;
  const first=(addr,i,word)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  const completed=new Map([[2,4],[3,95],[4,315],[5,72],[178,303],[179,152]]);
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    if(!completed.has(page)) continue;
    for(const id of ids) if(id){
      assert.equal(data.readings[id][1],'gittin-terminal');
      completed.set(page,completed.get(page)-1);
    }
  }
  for(const [page,remaining] of completed) assert.equal(remaining,0,String(page));
  assert.equal(first('[2,5]',4,'רַבָּה').gloss,'Rabba');
  assert.equal(first('[3,1]',1,'רָבָא').gloss,'Rava');
  assert.match(first('[3,1]',7,'לְקַיְּימוֹ').note,/Jastrow/);
  assert.equal(first('[5,0]',11,'דִּתְנַן').gloss,'denn wir haben gelernt');
  assert.equal(first('[5,0]',17,'עַל'),undefined);
  assert.equal(first('[42,1]',8,'בַּעַל').gloss,'der Eigentümer');
  assert.match(first('[66,6]',17,'י').note,/unsicher/);
  assert.equal(first('[102,15]',30,'הַבַּיִת״'),undefined);
  assert.match(first('[102,15]',31,'תְּנַן').note,/Waisen/);
  assert.equal(first('[126,1]',3,'בַּעַל').gloss,'der Ehemann');
  assert.equal(first('[143,0]',5,'בְּעַל').lemma,'ב/על');
  assert.equal(first('[178,10]',10,'כִּי').gloss,'weil');
  assert.equal(first('[178,10]',23,'כִּי').gloss,'wenn');
  assert.match(first('[179,4]',3,'שַׁלַּח״').note,/umstritten/);
});

test('Kiddushin distinguishes grammatical gender, legal senses and the baraita following a quotation',()=>{
  script('bavli-maagarim/kiddushin.js');
  script('bavli-context/kiddushin.js');
  const data=script('gemara/kiddushin.js');
  const edition=window.BAVLI_BOOKS.Kiddushin;
  const first=(addr,i,word)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  const completed=new Map([[2,42],[3,332],[4,110],[163,220]]);
  for(const [addr,ids] of Object.entries(data.units)){
    const [page]=JSON.parse(addr);
    if(!completed.has(page)) continue;
    for(const id of ids) if(id){
      assert.equal(data.readings[id][1],'kiddushin-terminal');
      completed.set(page,completed.get(page)-1);
    }
  }
  for(const [page,remaining] of completed) assert.equal(remaining,0,String(page));
  assert.equal(first('[2,2]',3,'נִקְנֵית'),undefined);
  assert.match(first('[2,3]',5,'קִיחָה״').note,/Efrons/);
  assert.equal(first('[3,4]',16,'אִין').gloss,'ja');
  assert.equal(first('[3,5]',20,'הַדֶּרֶךְ').morph,'HTd/Ncfsa');
  assert.equal(first('[3,6]',22,'בְּדֶרֶךְ').morph,'HR/Ncmsa');
  assert.equal(first('[4,5]',14,'מִקַּנְיָא').morph,'AVtrfsa');
  assert.equal(first('[5,0]',2,'מַקְנְיָא').morph,'AVarfsa');
  assert.equal(first('[26,12]',8,'קִידֵּשׁ').gloss,'weihte');
  assert.equal(first('[154,6]',3,'קִידֵּשׁ').gloss,'er verlobte sich');
  assert.equal(first('[154,6]',5,'בָּעַל').morph,'HVqp3ms');
  assert.match(first('[73,4]',7,'בִּיאוֹת').note,/Einzug/);
  assert.match(first('[153,1]',7,'בִּיאוֹת').note,/Witwe/);
  assert.equal(first('[102,0]',15,'מִיָּדָם'),undefined);
  assert.match(first('[114,4]',7,'ה').note,/Levy/);
  assert.match(first('[161,10]',5,'מְכַלֵּ').note,/Pluralvariante/);
  assert.equal(first('[163,3]',8,'מִיָּמֶיךָ'),undefined);
  assert.match(first('[163,3]',9,'תַּנְיָא').note,/Baraita/);
  assert.match(first('[163,3]',19,'קַיָּיץ').note,/Feigentrockner/);
  assert.match(first('[163,4]',70,'יְנוּבוּן').note,/Schlussnun/);
});

test('Nesikin preserves citation gaps, textual variants and both window references',()=>{
  const az=window.BAVLI_BOOKS['Avodah Zarah'];
  const first=(addr,i,word,edition)=>at(addr,i-1,word,edition).analyses.find(a=>a.gemara);
  assert.equal(first('[2,1]',6,'אֵידֵיהֶן״',az).lemma,'איד');
  assert.equal(first('[2,1]',9,'עֵידֵיהֶן״',az).lemma,'עיד');
  assert.equal(first('[2,2]',18,'עֵדֵיהֶם',az).lemma,'עד');
  assert.equal(window.GEMARA_CARDS.Shevuot.units['[4,0]'],undefined);
  assert.match(first('[4,1]',1,'חֲדָא',window.BAVLI_BOOKS.Shevuot).gemara,/Einzellesung/);
  const hor=window.BAVLI_BOOKS.Horayot;
  assert.equal(first('[3,8]',32,'מִעוּטִין',hor).lemma,'מיעוט');
  assert.match(first('[3,14]',15,'דְּמִיחַיְּיבוּ',hor).gemara,/KI-Einzellesung/);
  const prefix=first('[24,6]',17,'לַ',hor);
  assert.equal(prefix.morph,'HR/Td');
  assert.match(prefix.note,/\(לַ\)יוֹם/);
  assert.equal(first('[24,6]',18,'יוֹם',hor).lemma,'יום');
  assert.equal(first('[10,7]',8,'אַחַיִּים',hor).gloss,'für die Lebenden');
  assert.equal(first('[10,7]',11,'אַמֵּתִים',hor).gloss,'für die Toten');
  for(const i of [9,24]){
    const opposite=first('[3,14]',i,'מִכְּנֶגְדָּן',window.BAVLI_BOOKS['Bava Batra']);
    assert.match(opposite.gemara,/KI-Einzellesung/);
    assert.equal(opposite.morph,'HR/R/R/Sp3fp');
    assert.equal(opposite.lemma,'מן/כ/נגד');
    assert.match(opposite.note,/Fenster/);
  }
  assert.match(first('[26,5]',23,'תֵּיקוּ',hor).note,/Schlussformel/);
  assert.equal(first('[25,5]',50,'מִזּוּהֲמָא',hor).lemma,'מ/זומליסטרון');
  assert.equal(first('[25,5]',51,'לִיסְטְרוֹן',hor).lemma,'זומליסטרון');
});

test('Makkot 3b distinguishes the addressee from the sabbatical year in the same segment',()=>{
  const reading=index=>at('[5,9]',index,'תְּשַׁמְּטֵנִי',window.BAVLI_BOOKS.Makkot).analyses.find(a=>a.gemara);
  assert.equal(reading(5).morph,'HVpi2ms/Sp1cs');
  assert.equal(reading(13).morph,'HVpi3fs/Sp1cs');
});

test('Kodaschim preserves the different suffixes in Keritot and the page boundary in Tamid',()=>{
  const load=(title,slug)=>{
    script('bavli-maagarim/'+slug+'.js');
    script('bavli-context/'+slug+'.js');
    script('gemara/'+slug+'.js');
    const book=window.BAVLI_BOOKS[title];
    return (addr,n,w)=>at(addr,n-1,w,book).analyses.find(a=>a.gemara);
  };
  const keritot=load('Keritot','keritot');
  assert.equal(keritot('[55,7]',19,'בָּנָיִךְ״').morph,'HNcmpc/Sp2fs');
  assert.equal(keritot('[55,7]',22,'בָּנֶיךָ').morph,'HNcmpc/Sp2ms');
  assert.equal(keritot('[55,7]',24,'בּוֹנָיִךְ').lemma,'בנה');
  const meilah=load('Meilah','meilah');
  assert.match(meilah('[34,5]',11,'לְנַוְולָה').note,/Jastrow.*Levy.*unsicher/);
  const tamid=load('Tamid','tamid');
  assert.match(tamid('[62,9]',24,'אַתְרֵיסְתּוּן').note,/Afel.*Itpeel/);
  assert.equal(tamid('[53,17]',3,'אִישׁ'),undefined);
  assert.match(tamid('[54,1]',11,'מַתְנִיתָא').note,/Middot/);
  assert.equal(tamid('[61,10]',8,'דְּשַׁיִשׁ').gloss,'aus Marmor');
});

test('Passage readings distinguish variant wording, cited letters and uncertain anatomical terms',()=>{
  const read=(title,addr,n,word)=>{
    const slug=title.toLowerCase();
    script('bavli-maagarim/'+slug+'.js');
    script('bavli-context/'+slug+'.js');
    script('gemara/'+slug+'.js');
    const card=at(addr,n-1,word,window.BAVLI_BOOKS[title]).analyses.find(a=>a.gemara);
    assert.match(card.gemara,/KI-Einzellesung/);
    return card;
  };
  assert.equal(read('Keritot','[9,9]',11,'נִמְעַל').morph,'HVqi1cp');
  assert.equal(read('Keritot','[4,8]',5,'לְמִיתְנָא').gloss,'zu lehren');
  assert.match(read('Temurah','[34,8]',14,'מִמִּירְעַיְיהוּ').gloss,/Weideplätzen/);
  assert.match(read('Temurah','[34,8]',17,'מִמּוֹרִגַּיְיהוּ').gloss,/Dreschschlitten/);
  assert.match(read('Arakhin','[37,1]',22,'הָאַצִּיל').note,/Ellenbogen.*Levy.*Achsel/);
  assert.equal(read('Shevuot','[69,5]',15,'לַייָ׳״').lemma,'ל/יהוה');
  assert.match(read('Shevuot','[69,5]',16,'ל׳').gloss,/Buchstabe Lamed/);
});

test('Money and blood stay distinct even within a single segment',()=>{
  const data=script('gemara/menachot.js');
  const words=data.units['[86,1]'].map(id=>data.readings[id]);
  assert.equal(words[14][2][0][0],'ו/ב/דם');
  const price=words[18];
  assert.equal(price[1],'menachot-terminal');
  assert.deepEqual(Array.from(price[2][0].slice(0,2)),['דמים','HNcmpc/Sp3ms']);
  assert.equal(price[2][0][3],'sein Preis');
  assert.match(price[2][0][5],/בדמו.*Blut/);
  const niddah=script('gemara/niddah.js');
  for(const index of [6,13]){
    const reading=niddah.readings[niddah.units['[16,6]'][index]][2][0];
    assert.equal(reading[0],'דם');
    assert.equal(reading[3],'ihre Blutungen');
  }
});

test('Same pointed form can refer to years or an ordinal day',()=>{
  const pesachim=script('gemara/pesachim.js');
  const years=pesachim.readings[pesachim.units['[110,9]'][41]];
  const chagigah=script('gemara/chagigah.js');
  const day=chagigah.readings[chagigah.units['[16,12]'][38]];
  assert.equal(years[0],day[0]);
  assert.equal(years[2][0][0],'ב/שנה');
  assert.equal(day[2][0][0],'ב/שני');
  assert.equal(day[2][0][3],'am zweiten Tag');
  assert.match(day[2][0][5],/Punktierung/);
});

test('Niddah distinguishes a witness, an examination cloth and an inclusive limit',()=>{
  const data=script('gemara/niddah.js');
  const read=(addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  assert.equal(read('[14,6]',6)[3],'eines Zeugen');
  assert.equal(read('[23,2]',8)[3],'Prüftüchern');
  assert.match(read('[23,2]',8)[5],/Jastrow/);
  assert.equal(read('[115,20]',2)[3],'bei „bis“');
});

test('Chullin preserves the three different suffixes on הכשר',()=>{
  const data=script('gemara/chullin.js');
  const read=n=>data.readings[data.units['[53,9]'][n-1]][2][0];
  assert.deepEqual([8,15,22].map(n=>read(n)[1]),['HNcmsc/Sp3fs','HNcmsc/Sp3fp','HNcmsc/Sp3ms']);
  assert.match(read(2)[5],/Levy/);
  assert.match(read(16)[5],/unsicher/);
  assert.equal(read(34)[3],'Schuppenhaut');
});

test('Niddah keeps the discussion around Mishnah citations and distinguishes the closing wordplay',()=>{
  script('bavli-maagarim/niddah.js');
  script('bavli-context/niddah.js');
  script('gemara/niddah.js');
  const first=(addr,n,w)=>at(addr,n-1,w,window.BAVLI_BOOKS.Niddah).analyses.find(a=>a.gemara);
  assert.match(first('[3,1]',4,'דִּתְנַן').note,/Mikwaot/);
  assert.equal(first('[3,1]',5,'מִקְוֶה'),undefined);
  assert.equal(first('[3,4]',19,'חָסַר').morph,'HVqp3ms');
  assert.equal(first('[3,4]',21,'חָסֵר').morph,'HAamsa');
  assert.equal(first('[101,6]',20,'שֶׁבֶת').gloss,'Dill');
  assert.equal(first('[143,9]',3,'תְּלוּיִין'),undefined);
  assert.match(first('[143,9]',4,'מַאי').note,/10,8/);
  assert.equal(first('[144,14]',16,'הֲלִיכוֹת').lemma,'הליכה');
  assert.equal(first('[144,14]',23,'הֲלָכוֹת').lemma,'הלכה');
  assert.equal(first('[144,14]',23,'הֲלִיכוֹת'),undefined);
});

test('Bekhorot interprets the shepherds’ phrase as a construct chain in 21b',()=>{
  const data=script('gemara/bekhorot.js');
  const read=n=>data.readings[data.units['[41,3]'][n-1]][2][0];
  assert.equal(read(7)[3],'die Hirten');
  assert.equal(read(8)[0],'ד/צלתא');
  assert.equal(read(9)[3],'Kontraktion');
  assert.equal(read(10)[3],'der Gebärmutter');
  assert.match(read(10)[5],/Jastrow/);
});

test('Bekhorot preserves both eyebrow readings and distinguishes the two kinds of removal',()=>{
  const data=script('gemara/bekhorot.js');
  const read=(addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  assert.equal(read('[86,12]',15)[1],'HNcmpa');
  assert.equal(read('[86,12]',16)[1],'HNcmpc/Sp3ms');
  assert.match(read('[86,12]',16)[5],/זיפין/);
  assert.equal(read('[86,21]',13)[0],'ד/עקר');
  assert.equal(read('[86,21]',16)[0],'ד/גמם');
  assert.equal(read('[86,21]',5)[3],'und ihr knöcherner Kern');
});

test('Niddah distinguishes a command from the identically pointed narration in 66a',()=>{
  const data=script('gemara/niddah.js');
  const read=n=>data.readings[data.units['[130,11]'][n-1]];
  assert.equal(read(14)[0],read(16)[0]);
  assert.equal(read(14)[2][0][1],'AVpv2ms/Sp3fs');
  assert.equal(read(16)[2][0][1],'AVpp3ms/Sp3fs');
  assert.equal(read(14)[2][0][3],'erschrecke sie');
  assert.equal(read(16)[2][0][3],'er erschreckte sie');
});

test('Menachot keeps the three ornaments of the lampstand with possessive suffixes',()=>{
  const data=script('gemara/menachot.js');
  const read=n=>data.readings[data.units['[54,13]'][n-1]][2][0];
  assert.deepEqual([23,24,25].map(n=>read(n)[0]),['גביע','כפתור','ו/פרח']);
  for(const n of [23,24,25]) assert.match(read(n)[1],/Sp3fs$/);
});

test('Zevachim distinguishes the crop as subject from the prepositional phrase',()=>{
  const data=script('gemara/zevachim.js');
  const read=n=>data.readings[data.units['[68,15]'][n-1]][2][0];
  assert.equal(read(16)[0],'מוראה');
  assert.equal(read(16)[4],'Subjekt');
  assert.equal(read(17)[0],'ב/מוראה');
  assert.equal(read(17)[4],'Präpositionale Ergänzung');
});

test('Bava Kamma 84a pairs three personal descriptions with their corresponding verbs',()=>{
  const data=script('gemara/bava-kamma.js');
  const read=n=>data.readings[data.units['[166,1]'][n-1]][2][0];
  for(const n of [22,24,26]){
    assert.equal(read(n)[1],'HAamsa');
    assert.equal(read(n+1)[1],'HC/Vpp3ms');
  }
  assert.equal(read(26)[0],'חיגר');
  assert.equal(read(27)[0],'ו/חגר');
});

test('Bava Metzia distinguishes the value of samples from the speaker’s blood',()=>{
  const data=script('gemara/bava-metzia.js');
  const read=(addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  assert.equal(read('[79,2]',12)[0],'ו/דמי');
  assert.match(read('[79,2]',12)[5],/ברזניתא/);
  assert.equal(read('[197,10]',5)[0],'ו/דמי');
  assert.equal(read('[116,0]',46)[1],'HNcmsc/Sp1cs');
  assert.equal(read('[116,0]',46)[3],'mein Blut');
});

test('Avodah Zarah distinguishes the besiegers from the site of the siege',()=>{
  const data=script('gemara/avodah-zarah.js');
  const read=(addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  for(const [segment,n] of [[4,5],[5,7],[5,24],[5,25],[6,2],[6,3]]){
    assert.match(read('[35,'+segment+']',n)[3],/Belagerungslager/);
  }
  assert.equal(read('[140,0]',5)[3],'ein Belagerungsheer');
});

test('Monetary readings explain the actual complement of דמי',()=>{
  const read=(slug,addr,n)=>{
    const data=script('gemara/'+slug+'.js');
    return data.readings[data.units[addr][n-1]][2][0];
  };
  assert.match(read('bava-kamma','[84,3]',6)[5],/Leibesfrüchte|Föten|Kinder/);
  const ket=read('ketubot','[166,9]',6);
  const bek=read('bekhorot','[103,16]',25);
  for(const entry of [ket,bek]){
    assert.equal(entry[3],'den Gegenwert von');
    assert.match(entry[5],/Grabstätte/);
    assert.match(entry[5],/Maʾagarim/);
  }
});

test('Chullin distinguishes ears from lung lobes and retains both agreements of כבד',()=>{
  const data=script('gemara/chullin.js');
  const read=(addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  assert.equal(read('[74,0]',15)[3],'die Ohren');
  assert.equal(read('[94,6]',5)[3],'der Lungenlappen');
  assert.equal(read('[90,10]',8)[1],'HNcfsa');
  assert.equal(read('[94,0]',5)[1],'HNcmsa');
});

test('Sanhedrin 79b and 80a distinguish judgments concerning one, several and a cow',()=>{
  const data=script('gemara/sanhedrin.js');
  const read=(addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  assert.equal(read('[157,11]',9)[1],'HVNp3ms');
  for(const [addr,n,suffix] of [['[157,11]',10,'3ms'],['[157,11]',15,'3mp'],['[158,3]',11,'3fs']]){
    const row=read(addr,n);
    assert.equal(row[1],'HNcmsc/Sp'+suffix);
    assert.equal(row[4],'Subjekt');
  }
});

test('Ketubot preserves all four instances of the Nitpael in נסתחפה שדהו',()=>{
  const data=script('gemara/ketubot.js');
  for(const [addr,n] of [['[2,8]',23],['[2,9]',6],['[3,0]',5],['[3,0]',22]]){
    const row=data.readings[data.units[addr][n-1]][2][0];
    assert.equal(row[0],'סחף');
    assert.equal(row[1],'HVDp3fs');
    assert.match(row[5],/Nitpael/);
  }
});

test('Second readings distinguish narrative verbs from lookalike nouns',()=>{
  const read=(data,addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  const shabbat=script('gemara/shabbat.js');
  const eruvin=script('gemara/eruvin.js');
  const yoma=script('gemara/yoma.js');
  assert.equal(read(shabbat,'[60,7]',16)[3],'und er las');
  assert.equal(read(shabbat,'[66,7]',7)[1],'HC/Vpv2ms');
  assert.equal(read(eruvin,'[182,12]',9)[3],'er säte');
  for(const [addr,n] of [['[83,0]',3],['[83,2]',6],['[83,5]',9],['[119,8]',13]]){
    assert.equal(read(eruvin,addr,n)[1],'HC/Vqrmsa');
    assert.equal(read(eruvin,addr,n)[3],'und er geht weiter');
  }
  for(const n of [16,25]) assert.equal(read(yoma,'[171,11]',n)[3],'er wiederholte sie');
});

test('Berakhot keeps the relative clause, prayer posture and the perfect after כאילו apart',()=>{
  const data=script('gemara/berakhot.js');
  const read=(addr,n)=>data.readings[data.units[addr][n-1]][2][0];
  assert.equal(read('[55,10]',14)[3],'der kommt');
  for(const [addr,n] of [['[58,1]',28],['[58,4]',3],['[58,13]',6]]){
    assert.equal(read(addr,n)[1],'HD');
    assert.equal(read(addr,n)[3],'im Stehen');
  }
  assert.equal(read('[68,20]',14)[1],'HVNp3ms');
  assert.match(read('[68,20]',14)[5],/Partizip/);
  assert.match(read('[7,21]',10)[5],/femininen Anrede/);
});

test('Bavli verb comparisons apply to the pointed position and retain the academy record',()=>{
  const data = window.GEMARA_CARDS.Berakhot;
  const addr = '[18,24]';
  const base = data.readings[data.units[addr][9]];
  const hit = at(addr,9,'מְלֵאָה');
  assert.match(hit.badge,/KI-Einzellesung · Quellenvergleich/);
  assert.ok(hit.maagarim.links.length);
  assert.equal(hit.analyses[0].gloss,'sie erfüllt');
  assert.equal(hit.analyses[0].morph,'HVqrfsa');
  assert.match(hit.analyses[0].note,/direktes Objekt/);
  assert.notEqual(base[2][0][1],hit.analyses[0].morph);
  assert.ok(!at(addr,9,'מלאה').analyses.some(a=>a.gemara));
  const kept = at('[3,7]',21,'שֶׁהַכֹּהֲנִים');
  assert.match(kept.analyses[0].note,/Priesteramts/);
  assert.match(kept.badge,/KI-Gegenprüfung/);
});

test('open Bavli comparisons explain the uncertainty without changing the prior analysis',()=>{
  script('bavli-maagarim/sukkah.js');
  script('gemara/sukkah.js');
  const hit = at('[69,14]',8,'כְּשֵׁרָה',window.BAVLI_BOOKS.Sukkah);
  assert.match(hit.badge,/Deutung offen/);
  assert.match(hit.analyses[0].note,/Etrog/);
  assert.ok(hit.maagarim.links.length);
});

test('Bavli source reviews distinguish an uncertain attribution from the citation formula',()=>{
  const uncertain=at('[36,4]',0,'אָמַר');
  assert.match(uncertain.badge,/Deutung offen/);
  assert.match(uncertain.analyses[0].note,/Hebräischen und im Aramäischen/);
  const formula=at('[63,20]',8,'אָמַר');
  assert.match(formula.badge,/KI-Einzellesung · Quellenvergleich/);
  assert.equal(formula.analyses[0].morph,'AVqp3ms');
  assert.match(formula.analyses[0].note,/Schrift das Subjekt/);
  const beginning=at('[3,7]',2,'מַתְחִילִין');
  assert.equal(beginning.analyses[0].lemma,'תחל');
  assert.ok(beginning.maagarim.links.length);
  assert.equal(at('[2,10]',10,'מִילֵּי').analyses[0].lemma,'מלה');
});

test('each packed Bavli source decision reaches only the indexed word of its edition',()=>{
  let total=0;
  for(const file of fs.readdirSync(path.join(app,'gemara')).filter(name=>name.endsWith('.js'))){
    const data=script('gemara/'+file);
    const title=data.title;
    script('bavli-maagarim/'+file);
    const edition=window.BAVLI_BOOKS[title];
    const {units,readings}=data.sourceReviews;
    for(const [addr,changes] of Object.entries(units)){
      for(const [index,id] of Object.entries(changes)){
        const [word,status,options]=readings[id];
        const raw=data.readings[data.units[addr][index]];
        assert.equal(word,raw[0]);
        assert.equal(data.verbReviews?.[addr]?.[index],undefined);
        const hit=at(addr,Number(index),word,edition);
        assert.equal(hit.badge,data.labels[status],title+' '+addr+' '+index);
        const first=hit.analyses.find(a=>a.gemara);
        assert.equal(first.lemma,options[0][0]);
        assert.equal(first.morph,options[0][1]);
        assert.equal(first.gloss,options[0][3]);
        assert.ok(first.note.includes(options[0][5]));
        total++;
      }
    }
  }
  assert.equal(total,50958);
});
