(function(root){
'use strict';
function controls(){return `<div class="wcChartTools"><button type="button" data-chart-zoom="out" aria-label="−">−</button><output class="wcChartPercent">100%</output><button type="button" data-chart-zoom="in" aria-label="+">+</button><button type="button" class="wcChartReset" hidden>100% ↺</button></div>`;}
function render(items,esc,names={},sharedScale=false){
 const groups=new Map();
 for(const item of items){
  const key=item.group||item.corpus||'';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(item);
 }
 const priority=['Tanach','Mishnah','LXX','Josephus','Philo','Aquila','Symmachus','Theodotion','Samaritan','Onkelos','Neofiti 1','Pseudo-Jonathan','Peshitta'];
 const commonMax=sharedScale?Math.max(1,...items.map(r=>r.n)):0;
 const num=n=>n.toLocaleString(root.I18N?.loc,{maximumFractionDigits:2});
 const plot=[...groups].sort(([a],[b])=>priority.indexOf(a)-priority.indexOf(b)).map(([group,rows],i)=>{
  const max=commonMax||Math.max(1,...rows.map(r=>r.n));
  const axis=!sharedScale||i===0?`<span class="wcMax">${num(max)}</span>`:'';
  const bars=rows.map(r=>{
   const label=esc(r.label||r.name+': '+num(r.n));
   return `<button type="button" class="wcBar wcDistBar" data-dist="${esc(r.key)}" data-corpus="${esc(r.corpus||group)}" data-chart-label="${label}" aria-label="${label}" style="--h:${r.n/max*100}"><i></i></button>`;
  }).join('');
  const name=esc(names[group]||group);
  return `<div class="wcGrp" style="flex:${rows.length}">${axis}<div class="wcBars">${bars}</div><div class="wcAx" title="${name}">${name}</div></div>`;
 }).join('');
 return `<div class="wcChart">${controls()}<div class="wcChartViewport"><div class="wcPlot${items.length>80?' dense':''}">${plot}</div></div><div class="wcTip" hidden></div></div>`;
}
function ring(slices,tot,lemHe,title,esc,wcNum,pct){
    const R0 = 94, R1 = 60, C = 100; let a0 = 0;
    const pt = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)].map(x => x.toFixed(2)).join(' ');
    const arcs = tot ? slices.map(x => {
      const a1 = a0 + x.n / tot * 2 * Math.PI, big = a1 - a0 > Math.PI ? 1 : 0;
      const d = slices.length === 1 ? `M ${C} ${C - R0} A ${R0} ${R0} 0 1 1 ${C - 0.01} ${C - R0} L ${C - 0.01} ${C - R1} A ${R1} ${R1} 0 1 0 ${C} ${C - R1} Z` : `M ${pt(R0, a0)} A ${R0} ${R0} 0 ${big} 1 ${pt(R0, a1)} L ${pt(R1, a1)} A ${R1} ${R1} 0 ${big} 0 ${pt(R1, a0)} Z`;
      a0 = a1;
      return `<path d="${d}" class="wcTrS c${x.c}" data-s="${esc(x.k)}"><title>${esc(x.t)}: ${wcNum(x.n)} (${pct(x.n)})</title></path>`;
    }).join('') : `<circle cx="100" cy="100" r="77" class="wcTrE"/>`;
    return `<svg class="wcTrRing" viewBox="0 0 200 200" role="img" aria-label="${esc(title)}">${arcs}<text x="100" y="100" class="wcTrC" lang="he">${esc(lemHe)}</text><text x="100" y="123" class="wcTrT">${esc(wcNum(tot))}</text></svg>`;
}
const api={render,controls,ring};if(typeof module==='object'&&module.exports)module.exports=api;else root.WordCardChart=api;
})(typeof window==='object'?window:globalThis);
