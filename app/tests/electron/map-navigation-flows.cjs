'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async({win,js,waitFor})=>{
 await js(`(()=>{
  const cv=document.querySelector('#mapCv'),P=CanvasRenderingContext2D.prototype;
  window.__mapPerf={draws:0,pathDraws:0,vertices:0,heartbeat:0,maxDelay:0};
  const fill=P.fillRect,stroke=P.stroke,line=Path2D.prototype.lineTo;
  P.fillRect=function(...a){if(this.canvas===cv)window.__mapPerf.draws++;return fill.apply(this,a)};
  P.stroke=function(...a){if(this.canvas===cv&&a[0] instanceof Path2D)window.__mapPerf.pathDraws++;return stroke.apply(this,a)};
  Path2D.prototype.lineTo=function(...a){window.__mapPerf.vertices++;return line.apply(this,a)};
  let last=performance.now();window.__mapTimer=setInterval(()=>{const now=performance.now();window.__mapPerf.heartbeat++;window.__mapPerf.maxDelay=Math.max(window.__mapPerf.maxDelay,now-last);last=now;},10);
  window.__mapPerfRestore=()=>{P.fillRect=fill;P.stroke=stroke;Path2D.prototype.lineTo=line;clearInterval(window.__mapTimer)};
 })()`);
 try{
  await js("if(document.querySelector('#mapPanel').hidden)document.querySelector('#mapBtn').click()");
  await waitFor("window.__MP?.ok",'Kartenrelief');
  // Ebenen auf der Karte, Text einklappen, ganzes Fenster; Esc führt schrittweise zurück und schließt die Karte nicht
  const esc="document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))",has=c=>js(`document.querySelector('#mapPanel').classList.contains('${c}')`);
  await js("document.querySelector('#mapEbB').click()");assert(await js("!document.querySelector('#mapOpts').hidden"),'Ebenen offen');
  const hoch=await js("document.querySelector('#mapWrap').getBoundingClientRect().height*document.querySelector('#mapWrap').getBoundingClientRect().width");
  await js("document.querySelector('#mapFold').click()");assert(await has('mapOff'),'Text eingeklappt');
  assert(await js("document.querySelector('#mapWrap').getBoundingClientRect().height*document.querySelector('#mapWrap').getBoundingClientRect().width")>hoch,'eingeklappt ist die Karte größer');
  await js("document.querySelector('#mapFull').click()");assert(await has('mapFull'),'ganzes Fenster');
  assert(await js("((b,h)=>b.left===0&&Math.abs(b.top-h.bottom)<=1&&Math.round(b.width)===document.documentElement.clientWidth&&Math.round(b.bottom)===innerHeight)(document.querySelector('#mapPanel').getBoundingClientRect(),document.querySelector('body > header').getBoundingClientRect())"),'Karte füllt das Fenster unter der Tableiste');
  assert(await js("(b=>!!document.elementFromPoint(b.left+15,b.top+b.height/2)?.closest('#tabbar'))(document.querySelector('#tabbar .tab.active').getBoundingClientRect())"),'Tabs bleiben bei großer Karte anklickbar');
  assert(await js("(b=>document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.id==='mapQ')(document.querySelector('#mapQ').getBoundingClientRect())"),'Ortssuche im ganzen Fenster erreichbar');
  // breite Karte: die Ebenen liegen fest in der oberen Leiste, Esc verlässt gleich das ganze Fenster; sonst schließt Esc zuerst die Ebenen
  if(await js("document.querySelector('#mapOben').hidden")){await js(esc);assert(await js("document.querySelector('#mapOpts').hidden")&&await has('mapFull'),'Esc schließt zuerst die Ebenen');}
  await js(esc);assert(!(await has('mapFull'))&&await js("!document.querySelector('#mapPanel').hidden"),'Esc verlässt das ganze Fenster');
  await js("document.querySelector('#mapFold').click()");assert(!(await has('mapOff')),'Text wieder da');
  // Ortssuche: „Lachish“ / hebräisch
  await js("{const q=document.querySelector('#mapQ');q.focus();q.value='lachi';q.dispatchEvent(new Event('input'))}");
  await waitFor("document.querySelector('#mapQList .mq[data-i]')",'Ortssuche: Treffer');
  assert(/Lachish/.test(await js("document.querySelector('#mapQList .mq[data-i]').textContent")),'Ortssuche findet Lachisch');
  await js("document.querySelector('#mapQ').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))");
  await waitFor("window.__MP.sel>=0 && /Lachish/.test(document.querySelector('#mapInfo h4')?.textContent||'')",'Ortssuche zeigt den Ort');
  assert(await js("window.__mapQFind('לכיש').length>0"),'Suche auf Hebräisch');
  // Ereignisse aus der Gliederung: Jericho hat „Eroberung Jerichos“ (Josua 6) unter den Ereignissen am Ort; „Alle Stellen öffnen“ zeigt sie im Stellenfenster
  await js("{const q=document.querySelector('#mapQ');q.focus();q.value='Jericho';q.dispatchEvent(new Event('input'))}");
  await waitFor("document.querySelector('#mapQList .mq[data-i]')",'Ortssuche: Jericho');
  await js("document.querySelector('#mapQ').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))");
  await waitFor("[...document.querySelectorAll('#mapInfo .olrs:not(details .olrs) .olr.ev')].some(r=>/Joshua 6|Josua 6/.test(r.dataset.ref+' '+r.textContent)&&!/^Joshua 6:/.test(r.dataset.ref))",'Ereignis Josua 6 in Jericho');
  assert(await js("document.querySelector('#mapInfo .evseen .olr.ev')"),'weitere Erwähnungen eingeklappt');
  // „Alle Stellen öffnen“ übergibt die Ereignisstellen als Stellenliste an das Sprungfeld (die Testbibliothek hat Josua nicht, daher nur die Liste prüfen)
  assert(/Joshua 5:13-15; Joshua 6\b/.test(await js("document.querySelector('#mapInfo .sub .evall').dataset.refs")),'Stellenliste der Ereignisse');
  await waitFor("window.OSHB_LEMMAS",'Lemmata für deutsche Ortsnamen');
  for (const q of ['Lachisch','Sichem','Beerscheba']) assert(await js(`window.__mapQFind(${JSON.stringify(q)}).length>0`),'deutscher Ortsname: '+q);
  await js("window.__mapOpenFor('Nehemiah','3','Nehemiah 3')");
  await waitFor("window.__MP.cur.length>5",'Jerusalem mit Ortsmarkern');
  // Hineinzoomen öffnet Jerusalem nicht; nur der Knopf
  await js(`(()=>{const cv=document.querySelector('#mapCv'),b=cv.getBoundingClientRect(),P=window.__MP;for(let i=0;i<400;i++)cv.dispatchEvent(new WheelEvent('wheel',{cancelable:true,deltaY:-2,ctrlKey:true,clientX:(b.left+b.right)/2,clientY:(b.top+b.bottom)/2}));})()`);
  await js("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
  assert(!(await js("window.__MP.jer")) && await js("document.querySelector('#mapJer').hidden"),'Zoom allein öffnet die Jerusalem-Karte nicht');
  await js("document.querySelector('#mapJerB').click()");
  assert(await js("window.__MP.jer===true && !document.querySelector('#mapBack').disabled"),'Jerusalem-Knopf öffnet die Detailkarte, Zurück ist möglich');
  await waitFor("document.querySelector('#mapJerB').classList.contains('on')",'Jerusalem-Knopf hervorgehoben');
  await waitFor("window.__mapPerf.pathDraws>0",'Jerusalem mit geladenen Vektorebenen');
  await js("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
  // Turn the historical overlay off as well: buildings and small streets must use the cached paths.
  await js("{const c=document.querySelector('#jerWil');c.checked=false;c.dispatchEvent(new Event('change'));}");
  await js("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
  const zoom=await js(`(()=>{
   const cv=document.querySelector('#mapCv'),b=cv.getBoundingClientRect(),P=window.__MP,perf=window.__mapPerf;
   const before=perf.draws,s=P.s,x=(b.left+b.right)/2,y=(b.top+b.bottom)/2;
   for(let i=0;i<40;i++)cv.dispatchEvent(new WheelEvent('wheel',{cancelable:true,deltaY:-0.25,ctrlKey:true,clientX:x,clientY:y}));
   return {before,s,afterScale:P.s,drawsImmediately:perf.draws-before,expected:s*Math.exp(40*0.25*0.012)};
  })()`);
  assert.equal(zoom.drawsImmediately,0,'Wheel burst must not draw synchronously');
  assert(Math.abs(zoom.afterScale-zoom.expected)<1e-6,'All wheel deltas must accumulate');
  await js("new Promise(r=>requestAnimationFrame(r))");
  assert.equal(await js('window.__mapPerf.draws'),zoom.before+1,'One frame paints the entire burst');
  const pan=await js(`(()=>{
   const cv=document.querySelector('#mapCv'),b=cv.getBoundingClientRect(),P=window.__MP,perf=window.__mapPerf,before=perf.draws,tx=P.tx,ty=P.ty;
   for(let i=0;i<30;i++)cv.dispatchEvent(new WheelEvent('wheel',{cancelable:true,deltaX:0.5,deltaY:0.25,clientX:b.left+50,clientY:b.top+50}));
   return {before,dx:P.tx-tx,dy:P.ty-ty,drawsImmediately:perf.draws-before,d:devicePixelRatio};
  })()`);
  assert.equal(pan.drawsImmediately,0);assert(Math.abs(pan.dx+15*pan.d)<1e-6);assert(Math.abs(pan.dy+7.5*pan.d)<1e-6);
  await js("new Promise(r=>requestAnimationFrame(r))");assert.equal(await js('window.__mapPerf.draws'),pan.before+1);
  // A new viewport reprojects native paths without rebuilding their vertices.
  const cached=await js(`(()=>{const cv=document.querySelector('#mapCv'),b=cv.getBoundingClientRect(),p=window.__mapPerf,before=p.vertices;cv.dispatchEvent(new WheelEvent('wheel',{cancelable:true,deltaX:0.1,deltaY:0.1,clientX:b.left+50,clientY:b.top+50}));return before;})()`);
  await js("new Promise(r=>requestAnimationFrame(r))");
  const warmed=await js(`(()=>{const cv=document.querySelector('#mapCv'),b=cv.getBoundingClientRect(),before=window.__mapPerf.vertices;cv.dispatchEvent(new WheelEvent('wheel',{cancelable:true,deltaX:-0.1,deltaY:-0.1,clientX:b.left+50,clientY:b.top+50}));return before;})()`);
  await js("new Promise(r=>requestAnimationFrame(r))");
  assert(warmed>=cached);assert.equal(await js('window.__mapPerf.vertices'),warmed,'Returning to a warm viewport reuses source geometry');
  await win.webContents.capturePage().then(i=>fs.writeFileSync('/tmp/safran-map-navigation.png',i.toPNG()));
  // Zurück: aus Jerusalem zur vorigen Ansicht (Nehemia 3)
  await js("document.querySelector('#mapBack').click()");
  assert(await js("window.__MP.jer===false && window.__MP.over?.label==='Nehemiah 3' && document.querySelector('#mapJer').hidden"),'Zurück verlässt Jerusalem');
  assert(!(await js("document.querySelector('#mapJerB').classList.contains('on')")),'Jerusalem-Knopf nicht mehr hervorgehoben');
  console.log('Electron: Kartenzoom und Verschieben bündeln alle Eingaben pro Frame; Jerusalem-Geometrie wird wiederverwendet.',await js('JSON.stringify(window.__mapPerf)'));
 }finally{
  await js("window.__mapPerfRestore?.();document.querySelector('#mapClose').click()");
 }
};
