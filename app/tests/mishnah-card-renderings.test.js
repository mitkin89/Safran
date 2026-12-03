const test=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {renderings}=require('../../scripts/mishnah-card-renderings.cjs');

test('only reviewed single-word links are projected, with cross-unit indices and source checks',()=>{
 const source={versionTitle:'test',text:[['a','b']]};
 const textHash=createHash('sha256').update(JSON.stringify(source.text)).digest('hex');
 const he=['א','ב','ג','ד'],other=['ה'];
 const group=(de,he,rest)=>({de,he,status:'reviewed',...rest});
 const edition={versionTitle:source.versionTitle,textHash,units:{'1:1':{he,wordReview:{},groups:[
  group('erstes',[0]),group('Zusatz',[],{displayAt:0}),group('Wort',[0]),
  group('übergreifend',[1,2]),group('sicherer Teil',[3]),group('offener Teil',[],{candidateHe:[3]}),
  group('versetzt',[0],{heRef:'1:2'})
 ]},'2:1':{he:other,contextReview:{},groups:[group('nur im Kontext',[0])]}}};
 const book={witnessSha256:'w',versions:{hoffmann:edition},crossUnitSources:{'1:2':{he:other}}};
 const unit=letters=>({words:letters.map(originalWord=>({originalWord}))});
 const image={witnessSha256:{D:'w'},units:{'1:1':unit(he),'1:2':unit(other),'2:1':unit(other)}};
 const get=()=>renderings(book,image,()=>source);
 assert.deepEqual([...get()],[['1:1|0',{hoffmann:'erstes … Wort'}],['1:2|0',{hoffmann:'versetzt'}]]);
 image.units['1:2']=unit(['ו']);assert.throws(get,/indices/);
 source.text=[];assert.throws(get,/edition/);
});
