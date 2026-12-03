// Keep the two editions separate and project their reviewed links onto the diplomatic Kaufmann words.
const crypto=require('node:crypto');
const hash=text=>crypto.createHash('sha256').update(text).digest('hex');
function renderings(book,image,readEdition){
 if(book.witnessSha256!==image.witnessSha256.D)throw Error('Different Kaufmann witness: '+book.title);
 const result=new Map();
 for(const [key,version] of Object.entries(book.versions)){
  const source=readEdition(version.rel);
  if(version.versionTitle!==source.versionTitle||version.textHash!==hash(JSON.stringify(source.text)))throw Error('Changed German edition: '+version.rel);
  const words=new Map();
  for(const [ref,unit] of Object.entries(version.units)){
   const targets=new Set(unit.groups.filter(g=>g.he.length||g.candidateHe?.length).map(g=>g.heRef||ref));
   for(const target of targets){
    const original=image.units[target]?.words.map(w=>w.originalWord);
    const expected=target===ref?unit.he:book.crossUnitSources[target].he;
    if(JSON.stringify(expected)!==JSON.stringify(original))throw Error('Different Kaufmann indices: '+book.title+' '+target);
   }
   unit.groups.forEach((g,i)=>{
    if(!/[\p{L}\p{N}]/u.test(g.de))return;
    const target=g.heRef||ref;
    for(const index of new Set([...g.he,...g.candidateHe||[]])){
     const id=target+'|'+index;
     if(!words.has(id))words.set(id,{parts:[],ref});
     const item=words.get(id);
     if(g.status!=='reviewed'||!(unit.wordReview||g.wordReviewed)||g.he.length!==1||g.candidateHe?.length||item.ref!==ref){item.open=true;continue;}
     if(item.parts.length&&item.last!==i-1)item.parts.push('…');
     item.parts.push(g.de);item.last=i;
    }
   });
  }
  for(const [id,item] of words){
   if(item.open||!item.parts.length)continue;
   if(!result.has(id))result.set(id,{});
   result.get(id)[key]=item.parts.join(' ');
  }
 }
 return result;
}
module.exports={renderings};
