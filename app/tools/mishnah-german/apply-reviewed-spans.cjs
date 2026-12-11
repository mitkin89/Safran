'use strict';
// Replace only the named German words. Surrounding machine groups keep their evidence and status.
function applyReviewedSpans(unit,spans){
 if(unit.wordReview){
  const revised=new Map((unit.wordReview.supersededSpans||[]).map(s=>[s.startWord,s.reason]));
  const byWord=new Map();let start=0;
  for(const g of unit.groups){byWord.set(start,g);start+=g.de.split(' ').length;}
  for(const span of spans){
   let at=span.startWord;
   const source=span.groups.map(g=>g.de).join(' ');
   if(unit.text.split(' ').slice(at,at+source.split(' ').length).join(' ')!==source)throw Error('Earlier review span differs from source: '+source);
   if(revised.has(at)){
    if(!revised.get(at)?.trim())throw Error('Missing reason for superseded review: '+source);
    revised.delete(at);continue;
   }
   for(const g of span.groups){
    const current=byWord.get(at);
    if(!current||current.heRef||current.de!==g.de||current.displayAt!==g.displayAt||current.status!==(g.status||'reviewed')||
     JSON.stringify(current.he)!==JSON.stringify(g.he)||JSON.stringify(current.candidateHe||[])!==JSON.stringify(g.candidateHe||[])||
     (g.note&&!current.note?.includes(g.note)))throw Error('Complete review conflicts with earlier span at '+at+': '+g.de);
    at+=g.de.split(' ').length;
   }
  }
  if(revised.size)throw Error('Superseded review position has no earlier span');
  return unit.groups;
 }
 if(unit.contextReview)throw Error('Partial review would replace a complete review');
 if(unit.groups.map(g=>g.de).join(' ')!==unit.text)throw Error('Invalid original German groups');
 const words=unit.text.split(' ');
 let sourceOffset=0;
 const sourceGroups=unit.groups.map(group=>{
  const start=sourceOffset;
  sourceOffset+=group.de.split(' ').length;
  return {group,start,end:sourceOffset};
 });
 function originalRange(start,end){
  if(start===end)return [];
  return sourceGroups.filter(g=>g.start<end&&g.end>start).map(g=>{
   if(g.group.wordReviewed)throw Error('Earlier partial review is outside the supplied spans; rebuild from source');
   if(start<=g.start&&end>=g.end)return g.group;
   if(g.group.status==='reviewed')throw Error('Split crosses a reviewed phrase');
   return {...g.group,de:words.slice(Math.max(start,g.start),Math.min(end,g.end)).join(' ')};
  });
 }
 let cursor=0;
 const result=[];
 for(const span of spans){
  const start=span.startWord,text=span.groups.map(g=>g.de).join(' '),end=start+text.split(' ').length;
  if(!span.groups.length||!Number.isInteger(start)||start<cursor||end>words.length||text!==words.slice(start,end).join(' '))throw Error('German review span differs from source: '+text);
  if(sourceGroups.some(g=>g.start<end&&g.end>start&&g.group.status==='reviewed'&&!g.group.wordReviewed))throw Error('Span would overwrite an earlier source review');
  result.push(...originalRange(cursor,start));
  for(const g of span.groups){
   const status=g.status||'reviewed',candidate=g.candidateHe||[];
   const lexical=/[\p{L}\p{N}]/u.test(g.de);
   if(!g.de?.trim()||g.heRef!==undefined||!Array.isArray(g.he)||!Array.isArray(candidate))
    throw Error('Invalid partial review group: '+g.de);
   if(!['reviewed','uncertain'].includes(status)||(candidate.length&&status!=='uncertain')||(status==='uncertain'&&g.he.length))
    throw Error('Conflicting certainty or word links: '+g.de);
   if(g.he.length!==1&&lexical&&!g.note?.trim())throw Error('Missing partial review explanation: '+g.de);
   if(new Set(g.he).size!==g.he.length||new Set(candidate).size!==candidate.length)throw Error('Repeated review word index: '+g.de);
   const indices=[...g.he,...candidate];
   if(g.displayAt!==undefined){
    if(g.he.length||status!=='reviewed')throw Error('Invalid display-only position: '+g.de);
    if(g.displayAt===null){
     if(!g.note?.trim()||!/[\p{L}\p{N}]/u.test(g.de))throw Error('Missing explanation for section addition: '+g.de);
    }else indices.push(g.displayAt);
   }
   if(indices.some(i=>!Number.isInteger(i)||i<0||i>=unit.he.length))throw Error('Invalid partial review word index: '+g.de);
   result.push({...g,status,confidence:status==='reviewed'?1:0,wordReviewed:true});
  }
  cursor=end;
 }
 result.push(...originalRange(cursor,words.length));
 if(result.map(g=>g.de).join(' ')!==unit.text)throw Error('Partial review changed German text');
 return result;
}
module.exports={applyReviewedSpans};
