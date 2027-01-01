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
  for (const k of [...Object.keys(window.KARTEN_ASSYR), ...Object.keys(window.KARTEN_AMARNA)]) assert.ok(window.BMAP.places.some(q => `${q[0]}|${q[2]}` === k), k);
});
test('Regen: Beerscheba liegt nahe der 200-mm-Linie, alle Linien haben runde Werte', () => {
  require('../map/regen.js'); const R = window.BREGEN; assert.ok(R.every(([mm]) => [100, 200, 300, 400, 600, 800].includes(mm)));
  assert.ok(R.some(([mm, p]) => mm === 200 && p.some(([x, y]) => Math.hypot((x - 34.79) * 0.86, y - 31.25) < 0.1)));
});
const JOS = ['The War of the Jews', 'The Antiquities of the Jews', 'The Book of Maccabees I', 'The Book of Maccabees II'];
test('Jerowam II. bis Perser: jeder Ort liegt nur in dem Gebiet, dem die Quellen ihn zuweisen; die Zeiten schließen aneinander an', () => {
  const nord = 'Megiddo Hazor|35.569 Dan Acco Beth-shan|35.503 Jezreel|35.328', berg = 'Samaria|35.19 Bethel|35.241 Jericho|35.445 Gezer', kern = 'Jerusalem|35.234 Mizpeh|35.21 Beth-zur Hebron Engedi Beersheba|34.841 Arad', tief = 'Lachish Azekah Beth-shemesh|34.975 Mareshah Keilah';
  const S = { jerowam: { Israel: `${nord} ${berg} Dor Ramoth-gilead`, Jehuda: `${kern} ${tief} Gath|34.847 Elath|35 Kadesh-barnea`, Philister: 'Ekron Ashdod Gaza', Moab: 'Heshbon|35.809 Dibon|35.777' },
    nach732: { Israel: berg, Megiddo: nord, Dor: 'Dor', Gilad: 'Ramoth-gilead Mahanaim', Jehuda: `${kern} ${tief} Kadesh-barnea`, 'Damaskus und Karnajim': 'Damascus Karnaim' },
    nach722: { 'Samerina (Schomron)': berg, Megiddo: nord, Jehuda: `${kern} ${tief}` }, nach701: { Jehuda: kern, 'Aschdod, Ekron, Asa': `${tief} Ekron Ashdod Gaza` },
    jehud: { Jehud: 'Jerusalem|35.234 Mizpeh|35.21 Bethel|35.241 Jericho|35.445 Beth-zur Keilah Zanoah|35.001 Tekoa|35.21 Engedi', 'Edomiter und Araber': 'Hebron Lachish Mareshah Beersheba|34.841 Arad Gaza', Aschdod: 'Ashdod Ekron Azekah', Schomron: 'Samaria|35.19 Shechem|35.282' } };
  for (const [id, soll] of Object.entries(S)) { const G = window.GEBIETE.find(g => g.id === id).g; for (const [land, l] of Object.entries(soll)) for (const o of l.split(' ')) assert.deepEqual(G.filter(x => drin(x.p, ort(...o.split('|')))).map(x => x.n[0]), [land], `${id} ${o}`); }
  const Z = Object.keys(S).slice(0, 4).map(id => window.GEBIETE.find(g => g.id === id)); Z.slice(1).forEach((g, i) => assert.equal(g.von, Z[i].bis));
  for (const g of window.GEBIETE) for (const b of Object.keys(g.lesen)) assert.ok(window.BMAP.books.includes(b) || JOS.includes(b), b);
});
test('Makkabäer bis Bar Kochba: jeder Ort liegt nur in dem Gebiet, dem die Quellen ihn zuweisen; die Zeiten schließen aneinander an', () => {
  const O = { Jerusalem: [35.234, 31.777], Betlehem: [35.208, 31.705], BetZur: [35.095, 31.589], Gofna: [35.217, 31.99], Jericho: [35.445, 31.87], EnGedi: [35.388, 31.462], Lod: [34.893, 31.951], Aferema: [35.3, 31.953], Geser: [34.919, 31.859], Ekron: [34.852, 31.779], Jafo: [34.753, 32.054], Jawne: [34.746, 31.866], Aschdod: [34.658, 31.756], Aschkelon: [34.548, 31.666], Asa: [34.464, 31.504], Marescha: [34.898, 31.593], Hebron: [35.102, 31.525], BeerScheba: [34.841, 31.245], Masada: [35.353, 31.316],
    Samaria: [35.195, 32.276], Sichem: [35.282, 32.214], BetSchean: [35.503, 32.504], Caesarea: [34.891, 32.5], Dor: [34.917, 32.617], Zippori: [35.279, 32.753], Tiberias: [35.541, 32.772], Gischala: [35.45, 33.025], Gamla: [35.741, 32.903], Paneas: [35.694, 33.248], Kanatha: [36.617, 32.756], Hippos: [35.66, 32.779], Gadara: [35.678, 32.656], Pella: [35.616, 32.45], Dion: [36.01, 32.75], Madaba: [35.794, 31.718], Machaerus: [35.624, 31.567], Amatus: [35.63, 32.2], Gadora: [35.73, 32.03], Jaser: [35.74, 31.95], Kir: [35.7, 31.18],
    Gerasa: [35.891, 32.281], Philadelphia: [35.934, 31.954], Akko: [35.082, 32.928], Heschbon: [35.809, 31.801] };
  const land = 'Jerusalem Betlehem BetZur Gofna Jericho', idu = 'Marescha Hebron BeerScheba Masada EnGedi', nie = 'Gerasa Philadelphia Akko Heschbon', herodes = `${land} ${idu} Lod Aferema Geser Ekron Jafo Samaria Sichem`, gal = 'Zippori Tiberias Gischala', no = 'Gamla Paneas Kanatha', frei = { Asa: 'Asa', Aschkelon: 'Aschkelon', 'Bet-Schean (Skythopolis)': 'BetSchean' }, dek = { 'Dekapolis (Pella, Gadara, Dion)': 'Pella Gadara Dion Hippos' };
  const S = { makkabaeer: { Judäa: land, Samaria: 'Samaria Sichem Lod Aferema', Idumäa: idu, Galiläa: gal, Küste: 'Jafo Geser Ekron Jawne Aschdod Caesarea Dor' }, 'jonatan-schimon': { Judäa: land, 'Lod, Ramatajim, Aferema': 'Lod Aferema', 'Geser und Ekron': 'Geser Ekron', Jafo: 'Jafo', 'Land des Towija': 'Jaser', Samaria: 'Samaria Sichem', Idumäa: idu },
    hyrkanos: { Judäa: `${land} Lod Aferema Geser Ekron Jafo`, Samaria: 'Samaria Sichem', Idumäa: idu, Madaba: 'Madaba Machaerus', 'Jawne und Aschdod': 'Jawne Aschdod', 'Bet-Schean (Skythopolis)': 'BetSchean' },
    'jannai-reich': { Judäa: `${herodes} Jawne Aschdod BetSchean`, Peräa: 'Madaba Machaerus Jaser', Galiläa: gal, 'Küste mit Dor': 'Caesarea Dor', Asa: 'Asa', Golan: 'Gamla Paneas', ...dek, 'Amatus und Ragaba': 'Amatus Gadora', Moab: 'Kir', Aschkelon: 'Aschkelon' },
    'pompejus-reich': { 'Judäa und Idumäa': `${land} ${idu} Lod Aferema Geser Ekron`, Galiläa: gal, Peräa: 'Amatus Gadora Jaser Machaerus', Samaria: 'Samaria Sichem', Küste: 'Jafo Jawne Aschdod Caesarea Dor', ...frei, ...dek },
    herodes: { 'Judäa, Samaria, Idumäa': herodes, Galiläa: gal, Peräa: 'Amatus Gadora Jaser Machaerus', 'Caesarea (30 v.)': 'Caesarea', 'Jawne und Aschdod': 'Jawne Aschdod', 'Gadara und Hippos (30 v.)': 'Gadara Hippos', 'Golan und Trachonitis (23 und 20 v.)': no, 'Dekapolis (Pella, Dion)': 'Pella Dion', Dor: 'Dor', ...frei },
    'herodes-soehne': { 'Judäa, Samaria, Idumäa (Archelaos)': `${herodes} Caesarea`, 'Galiläa (Antipas)': gal, 'Peräa (Antipas)': 'Amatus Gadora Jaser Machaerus', 'Golan und Trachonitis (Philippos)': no, 'Jawne und Aschdod (Salome)': 'Jawne Aschdod', ...frei, ...dek },
    statthalter: { 'Provinz Judäa': `${herodes} Caesarea Jawne Aschdod`, 'Galiläa (Antipas)': gal, ...frei, ...dek }, agrippa: { 'Judäa, Samaria, Idumäa': `${herodes} Caesarea Jawne Aschdod`, 'Golan und Trachonitis': no }, 'vor-aufstand': { 'Provinz Judäa': `${herodes} Caesarea Jawne Aschdod`, 'Reich Agrippas II.': no },
    'aufstand-gebiet': { 'bis Ende 67': gal, 'Gamla (67)': 'Gamla', '68–69': 'Jafo Lod Jericho Hebron Marescha Gofna', 'Peräa (68)': 'Gadora Jaser Amatus', '70–73': 'Jerusalem Betlehem EnGedi Masada', 'Machärus (71/72)': 'Machaerus' }, provinz: { 'Provinz Judäa': `${herodes} ${gal} BetSchean Caesarea Machaerus Gadora` } };
  for (const [id, soll] of Object.entries(S)) { const G = window.GEBIETE.find(g => g.id === id).g, wo = o => G.filter(x => drin(x.p, O[o])).map(x => x.n[0]); for (const [l, orte] of Object.entries(soll)) for (const o of orte.split(' ')) assert.deepEqual(wo(o), [l], `${id} ${o}`); for (const o of nie.split(' ')) assert.deepEqual(wo(o), [], `${id} ${o}`); }
  const K = window.GEBIETE.find(g => g.id === 'bar-kochba-gebiet').g[0].p; for (const o of ['Betlehem', 'EnGedi', 'Hebron', 'Jerusalem', 'BetZur']) assert.ok(drin(K, O[o]), o); assert.ok(!drin(K, O.Samaria));
  const Z = window.GEBIETE.filter(g => g.von <= 200).sort((a, b) => b.von - a.von); Z.slice(1).forEach((g, i) => assert.equal(g.von, Z[i].bis, g.id)); assert.equal(Z.length, 14);
});
test('Themenblätter: „Mehr dazu“ führt zu Artikeln, Texten und Versen, die es gibt', () => {
  const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), D = {}; require('../anet-data.js');
  const kopf = (id, n) => (D[id] ||= JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../bundled/dict', id + '.json.gz')))).heads)[n][0], cos = fs.readFileSync(path.join(__dirname, '../anet-data.js'), 'utf8');
  const L = window.KARTEN_BLAETTER.flatMap(b => b.g.flatMap(g => g.l || [])); assert.ok(L.length > 9);
  for (const [w, a, h] of L) if (w === 'j' || w === 'e') assert.equal(kopf(w === 'j' ? '4c0e72b934f4' : '0a08d56b8c91', a), h); else if (w === 'cos') assert.ok(cos.includes(`"${a}":[`), a); else assert.match(a, /^Exodus \d+:\d+$/);
});
test('Zusammengelegte Einträge der Zeitliste: Ereignis, Reich und Themenblatt gibt es und keines steht doppelt', () => {
  require('../map/blaetter.js'); require('../chronologie-karte.js'); const E = window.KARTEN_EINS; assert.ok(E.length > 15);
  for (const [s, g, b] of E) { const B = b && window.KARTEN_BLAETTER.find(x => x.id === b); assert.ok(g || b); if (s) assert.ok(window.CHRONOLOGIE_KARTE[s], s); if (g) assert.ok(window.GEBIETE.some(x => x.id === g), g); if (b) { assert.ok(B, b); if (s) assert.ok(B.st.includes(s), `${b} ${s}`); } }
  for (const n of [0, 1, 2]) { const l = E.map(x => x[n]).filter(Boolean); assert.equal(new Set(l).size, l.length); }
});

test('Themenblätter hängen nur an Ereignissen der Liste, nicht an Funden', () => {
  for (const b of window.KARTEN_BLAETTER) { assert.ok(b.st.length, b.id); assert.ok(!b.st.some(s => /^f-/.test(s)), b.id); }
});
