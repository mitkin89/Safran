'use strict';
// Reiche je Zeit (map/gebiete.js): Orte liegen in dem Gebiet, dem die Quellen sie zuweisen
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global.window || {}; require('../map/gebiete.js'); require('../map/places.js');
const drin = (p, [x, y]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const ort = (n, lon = '') => { const p = window.BMAP.places.find(q => q[0] === n && String(q[2]).startsWith(lon)); assert.ok(p, n); return [p[2], p[3]]; };
test('David und Schlomo: jeder Ort liegt nur in seinem Gebiet', () => {
  const G = window.GEBIETE.find(g => g.id === 'david-schlomo').g, soll = { Israel: ['Jerusalem', 'Hebron', 'Samaria', 'Beersheba|34.841', 'Dan', 'Hazor|35.569', 'Megiddo', 'Beth-shan', 'Gezer', 'Dor', 'Ramoth-gilead', 'Heshbon', 'Dibon|35.777', 'Aphek|34.93', 'Ziklag', 'Jogbehah', 'Jazer'],
    Philister: ['Gaza', 'Ashkelon', 'Ashdod', 'Ekron', 'Gath|34.847', 'Joppa'], Ammon: ['Rabbah|35.934'], Moab: ['Kir-hareseth'], Edom: ['Bozrah|35.604'], 'Aram-Damaskus': ['Damascus'], 'Aram-Zowa': ['Lebo-hamath'], Chamat: ['Hamath'] };
  for (const [land, orte] of Object.entries(soll)) for (const o of orte) assert.deepEqual(G.filter(x => drin(x.p, ort(...o.split('|')))).map(x => x.n[0].replace(/ und.*/, '')), [land], o);
});
test('Themenblätter: Orte, Stellen und Einträge der Zeitleiste gibt es; zwölf Gaue in der Reihenfolge des Textes', () => {
  require('../map/blaetter.js'); require('../chronologie-karte.js'); const B = window.KARTEN_BLAETTER, books = window.BMAP.books;
  for (const b of B) { for (const s of b.st) assert.ok(window.CHRONOLOGIE_KARTE[s], s); for (const g of b.g) for (const o of g.o) if (typeof o[0] === 'string') { const [n, l] = o[0].split('|'), K = window.BMAP.places.filter(q => q[0] === n && String(q[2]).startsWith(l)), rm = /^(.*) (\d+):(\d+)$/.exec(g.r || ''), p = rm && K.find(q => q[4].some(e => e[0] === books.indexOf(rm[1]) && e[1] === +rm[2] && e[2] === +rm[3])) || K[0]; assert.ok(p && l, o[0]);
    if (g.r) { const m = /^(.*) (\d+):(\d+)$/.exec(g.r); assert.ok(p[4].some(e => e[0] === books.indexOf(m[1]) && e[1] === +m[2] && (e[2] === +m[3] || b.id === 'bezirke' && e[2] >= +m[3] && e[2] < +(b.g[b.g.indexOf(g) + 1]?.r.split(':')[1] || 63) || b.id === 'gaue' && o[2] === 'Dor')) || ['Dor'].includes(n), `${o[0]} ${g.r}`); } } }
  const G = B.find(b => b.id === 'gaue').g; assert.equal(G.length, 12); G.forEach((g, i) => assert.equal(g.r, `I Kings 4:${i + 8}`)); assert.deepEqual(G.map(g => g.z), ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']);
});
test('Stämme: die Orte aus Jos 13–19 liegen im Gebiet ihres Stammes', () => {
  const G = window.GEBIETE.find(g => g.id === 'staemme').g, P = window.BMAP, j = P.books.indexOf('Joshua');
  // Ausnahmen: zwei Stämmen zugeschrieben, Landschaften und Gewässer, oder Lage nicht gesichert
  const L = [['Ruwen', 13, 16, 20, 'Valley of the Arnon'], ['Gad', 13, 25, 27, 'Ammon|Debir|Heshbon|Jordan|Rabbah|Sea of Galilee'], ['Menasche (Ost)', 13, 30, 31, 'Gilead|Mahanaim'], ['Jehuda', 15, 21, 62, 'Adithaim|Ashnah|Beth-arabah|Beth-dagon|Brook of Egypt|Dimonah|Edom|Eshtaol|Great Sea|Rabbah|Zorah'],
    ['Binjamin', 18, 21, 28, 'Kiriath-jearim'], ['Schimon', 19, 2, 8, 'Beth-lebaoth|Ether|Sharuhen'], ['Sewulun', 19, 10, 15, 'Daberath|Kattath|Neah|Valley of Iphtahel'], ['Jissachar', 19, 18, 22, 'Chesulloth|En-gannim|Jordan'], ['Ascher', 19, 25, 30, 'Great Sea|Sidon'], ['Naftali', 19, 33, 38, 'Jordan'], ['Dan', 19, 41, 46, 'Ekron|Ir-shemesh'], ['Menasche', 17, 11, 11, 'En-dor']];
  for (const [n, c, a, b, aus] of L) { const O = P.places.filter(p => p[4].some(e => e[0] === j && e[1] === c && e[2] >= a && e[2] <= b)); assert.ok(O.length > 5, n);
    assert.deepEqual([...new Set(O.filter(p => !G.some(x => x.n[0] === n && drin(x.p, [p[2], p[3]]))).map(p => p[0]))].sort(), aus.split('|').sort(), n); }
  for (const p of P.places) { const T = G.filter(x => !x.e && drin(x.p, [p[2], p[3]])); assert.ok(T.length < 2, `${p[0]}: ${T.map(x => x.n[0])}`); }
});
test('Der Marsch auf Jerusalem: zwölf Stationen in der Reihenfolge des Textes, Migron liegt zwischen Ajat und Michmas', () => {
  const B = window.KARTEN_BLAETTER.find(b => b.id === 'jes10'), lat = n => +ort(...B.g.flatMap(g => g.o).find(o => o[1] === n)[0].split('|'))[1];
  assert.deepEqual(B.g.filter(g => g.z).map(g => +g.z), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); const V = B.g.map(g => +g.r.split(':')[1]); assert.deepEqual(V, [...V].sort((a, b) => a - b));
  assert.ok(lat('Ajat') > lat('Migron') && lat('Migron') > lat('Michmas') && lat('Michmas') > lat('Gewa') && lat('Gewa') > lat('Now') && lat('Now') > lat('Jerusalem'));
});
test('Achaw und Mescha: jeder Ort liegt nur in seinem Reich; Mescha nimmt Israel den Süden des Ostjordanlands', () => {
  const beide = { Israel: 'Samaria|35.19 Megiddo Dor Hazor|35.569 Dan Bethel|35.241 Jericho|35.445 Gezer Ramoth-gilead Jazer Heshbon|35.809 Jezreel|35.328', Jehuda: 'Jerusalem|35.234 Mizpeh|35.21 Michmash Geba|35.26 Aijalon|35.024 Lachish Azekah Beersheba|34.841 Ziklag Kadesh-barnea Elath|35 Hebron Engedi',
    Philister: 'Gath|34.847 Ekron Timnah|34.91 Gibbethon Ashdod Gaza Joppa', Ammon: 'Rabbah|35.934', Moab: 'Dibon|35.777 Kir-hareseth', Edom: 'Bozrah|35.604', 'Aram-Damaskus': 'Damascus Karnaim Edrei|36.1 Aphek|35.637', 'Zor und Zidon': 'Acco Zarephath' };
  for (const [id, wem] of [['omri', 'Israel'], ['mescha', 'Moab']]) { const G = window.GEBIETE.find(g => g.id === id).g, pruef = (land, l) => { for (const o of l.split(' ')) assert.deepEqual(G.filter(x => drin(x.p, ort(...o.split('|')))).map(x => x.n[0]), [land], `${id} ${o}`); };
    for (const [land, l] of Object.entries(beide)) pruef(land, l); pruef(wem, 'Medeba Ataroth|35.666 Nebo|35.744 Jahaz'); }
});
test('Vorschläge des Tübinger Bibelatlas stehen in der Liste der möglichen Lagen', () => {
  require('../map/lagen.js'); for (const [k, n] of Object.entries(window.KARTEN_LAGEN)) { const p = window.BMAP.places.find(q => `${q[0]}|${q[2]}` === k); assert.ok(p && p[6].some(a => a[0] === n), k); }
  for (const k of Object.keys(window.KARTEN_ASSYR)) assert.ok(window.BMAP.places.some(q => `${q[0]}|${q[2]}` === k), k);
});
test('Regen: Beerscheba liegt nahe der 200-mm-Linie, alle Linien haben runde Werte', () => {
  require('../map/regen.js'); const R = window.BREGEN; assert.ok(R.every(([mm]) => [100, 200, 300, 400, 600, 800].includes(mm)));
  assert.ok(R.some(([mm, p]) => mm === 200 && p.some(([x, y]) => Math.hypot((x - 34.79) * 0.86, y - 31.25) < 0.1)));
});
test('Jerowam II. bis Perser: jeder Ort liegt nur in dem Gebiet, dem die Quellen ihn zuweisen; die Zeiten schließen aneinander an', () => {
  const nord = 'Megiddo Hazor|35.569 Dan Acco Beth-shan|35.503 Jezreel|35.328', berg = 'Samaria|35.19 Bethel|35.241 Jericho|35.445 Gezer', kern = 'Jerusalem|35.234 Mizpeh|35.21 Beth-zur Hebron Engedi Beersheba|34.841 Arad', tief = 'Lachish Azekah Beth-shemesh|34.975 Mareshah Keilah';
  const S = { jerowam: { Israel: `${nord} ${berg} Dor Ramoth-gilead`, Jehuda: `${kern} ${tief} Gath|34.847 Elath|35 Kadesh-barnea`, Philister: 'Ekron Ashdod Gaza', Moab: 'Heshbon|35.809 Dibon|35.777' },
    nach732: { Israel: berg, Megiddo: nord, Dor: 'Dor', Gilad: 'Ramoth-gilead Mahanaim', Jehuda: `${kern} ${tief} Kadesh-barnea`, 'Damaskus und Karnajim': 'Damascus Karnaim' },
    nach722: { 'Samerina (Schomron)': berg, Megiddo: nord, Jehuda: `${kern} ${tief}` }, nach701: { Jehuda: kern, 'Aschdod, Ekron, Asa': `${tief} Ekron Ashdod Gaza` },
    jehud: { Jehud: 'Jerusalem|35.234 Mizpeh|35.21 Bethel|35.241 Jericho|35.445 Beth-zur Keilah Zanoah|35.001 Tekoa|35.21 Engedi', 'Edomiter und Araber': 'Hebron Lachish Mareshah Beersheba|34.841 Arad Gaza', Aschdod: 'Ashdod Ekron Azekah', Schomron: 'Samaria|35.19 Shechem|35.282' } };
  for (const [id, soll] of Object.entries(S)) { const G = window.GEBIETE.find(g => g.id === id).g; for (const [land, l] of Object.entries(soll)) for (const o of l.split(' ')) assert.deepEqual(G.filter(x => drin(x.p, ort(...o.split('|')))).map(x => x.n[0]), [land], `${id} ${o}`); }
  const Z = Object.keys(S).slice(0, 4).map(id => window.GEBIETE.find(g => g.id === id)); Z.slice(1).forEach((g, i) => assert.equal(g.von, Z[i].bis));
  for (const g of window.GEBIETE) for (const b of Object.keys(g.lesen)) assert.ok(window.BMAP.books.includes(b), b);
});
