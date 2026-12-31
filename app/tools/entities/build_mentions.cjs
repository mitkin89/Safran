'use strict';
// Karte „Hier erwähnt“: biblischer Ort (Index in map/places.js) -> [COS, TUAT], Texte, die ihn nennen, ohne dort gefunden zu sein.  node tools/entities/build_mentions.cjs
// Quellen: 1. die Einträge der Art „Ort“ im Stellenregister (anet-data.js, aus den Anmerkungen von COS), 2. Orte, die im Titel eines COS-Textes stehen,
//   3. TUAT-Texte, die demselben COS-Text entsprechen (nur ganze Texte, keine Auszüge), 4. Orte, die im Titel eines TUAT-Textes stehen.
// Die Tabelle ORT ordnet das Stichwort dem Kartenort zu; bei gleichnamigen Orten zählt der, den der Bibelvers des Eintrags nennt.
// Nicht aufgenommen: Stichwörter mit unsicherer oder allgemeiner Ortsangabe (WEG), z. B. Kusch und Saba, deren Punkt auf der Karte einen anderen Ort meint.
const fs = require('node:fs'), path = require('node:path'), ROOT = path.join(__dirname, '..', '..');
const ORT = {
  'Afek (Ortsname)': 'Aphek', 'Akkad': 'Accad', 'Akkad (Agade)': 'Accad', 'Land Sumer und Akkad': 'Accad', 'Uruk und Akkad': ['Erech', 'Accad'], 'Akko': 'Acco', 'Anaharat (Ortsname)': 'Anaharath', 'Arpad': 'Arpad', 'Aruma (Ruma)': 'Rumah', 'Arwad': 'Arvad',
  'Aschkelon': 'Ashkelon', 'Aseka, Festung Judas': 'Azekah', 'Astarot (ʿAttartu)': 'Ashtaroth', 'Belagerung von Scharuhen (Ortsname)': 'Sharuhen', 'Truppen in Scharuhen (Ortsname)': 'Sharuhen', 'Berg Senir': 'Senir', 'Berg Sirion (Schariyana)': 'Mount Hermon', 'Sirjon (Hermon) und seine Zedern': 'Mount Hermon',
  'Bet-Schean': 'Beth-shan', 'Bit-Adini (Bet-Eden)': 'Beth-eden', 'Byblos (Gebal)': 'Gebal', 'Byblos (Gubla/Gebal)': 'Gebal', 'Byblos/Gebal': 'Gebal', 'Damaskus': 'Damascus', 'Ebene Scharon': 'Sharon', 'Ekron': 'Ekron', 'Elam': 'Elam', 'Euphrat und Tigris': ['Euphrates', 'Tigris'],
  'Gat (Gintu)': 'Gath', 'Gaza (Ortsname)': 'Gaza', 'Geser': 'Gezer', 'Gosan (Guzan)': 'Gozan', 'Hadrach (Hazrak)': 'Hadrach', 'Hatarikka (Hadrach)': 'Hadrach', 'Hamat': 'Hamath', 'Hamat (Hamatiter)': 'Hamath', 'Hayappa (Efa)': 'Ephah', 'Helkat': 'Helkath', 'Hinatuna (Hannaton)': 'Hannathon', 'Horussee (Schihor)': 'Shihor',
  'Jafo (Joppe)': 'Joppa', 'Jarmut': 'Jarmuth', 'Jerusalem': 'Jerusalem', 'Kadesch (Ortsname)': 'Kadesh', 'Kalhu (Kalach)': 'Calah', 'Stadt Kalach': 'Calah', 'Kaphtor (Kreta)': 'Caphtor', 'Karkemisch': 'Carchemish', 'Kedar': 'Kedar', 'Keïla (Qiltu)': 'Keilah', 'Kinalia (Kalne/Kalno)': 'Calneh', 'Kullani (Kalne)': 'Calneh',
  'Kue/Adana (Danunier)': 'Kue', 'Que (Kilikien)': 'Kue', 'Lachisch und Aseka': ['Lachish', 'Azekah'], "Lebo-Hamat (Labi'u)": 'Lebo-hamath', 'Manahat (Ortsname)': 'Manahath', 'Marum (Merom)': 'Waters of Merom', 'Massa und Tema (Ismaelitenstämme)': 'Tema', 'Tema (Teman)': 'Tema', 'Teman (Südland)': 'Teman', 'Megiddo': 'Megiddo', 'Megiddo (Ortsname)': 'Megiddo',
  'Muski (Meschech)': 'Meshech', 'Naharin (Aram-Naharajim)': 'Mesopotamia', 'Nergal in Kutha': 'Cuth', 'On (Heliopolis)': 'Heliopolis', 'Ortsname Hadid': 'Hadid', 'Ortsname Horonajim': 'Horonaim', 'Ortsname Naama': 'Naamah', 'Pi-Ramesse (Ramses)': 'Rameses', 'Pitom': 'Pithom', 'Pitru (Petor)': 'Pethor',
  'Quellen des Merneptah (Me-Neftoach)': 'Nephtoah', 'Rezef (Rasappa)': 'Rezeph', 'Rubbutu / Rabbit': 'Rabbith', 'Sangar (Schinear, Babylonien)': 'Shinar', 'Sichem': 'Shechem', 'Syene, die Festung': 'Syene', 'Taanach (Ortsname)': 'Taanach', 'Tegarama (Togarma)': 'Beth-togarmah', 'Theben (No)': 'Thebes', 'Tjeku (Sukkot)': 'Succoth',
  'Ur (Ur der Chaldäer)': 'Ur', 'Yatbite (Jotba)': 'Jotbah',
};
// Stichwörter, deren Verse mehrere gleichnamige Orte nennen: der Ort, den der alte Text meint (Lage in map/places.js)
const LAGE = { 'Afek (Ortsname)': [34.93, 32.105], 'Ebene Scharon': [34.883, 32.4], 'Jarmut': [34.975, 31.708] };
const WEG = ['Bergland Judas', 'Den Strom überschreiten', 'Elfenbeinhäuser in Bet-El', 'Gilead als Stadt', 'Göttlicher Berg Ṣapānu (Zafon)', 'Hatti (Hethiter)', 'Heilige Steppe (Wüste Kadesch)', 'Kanaan (Wettergott von Kanaan)', 'Karduniasch / Kusch (Kassiten)', 'Kusch', 'Kusch (Nubien)', 'Kusch (Nubien) als Feldzugsziel',
  'Küste des Großen Meeres', 'Ortsname Diblatajim', 'Rehob', 'Saba', 'Scharon (Scharuna)', 'Silber aus Tarschisch', 'Tal der Leichen (Ortsangabe)', 'Würdenträger an der Tenne'];
// Ort im Titel (oder, bei 2.23 und 3.43K, im Sachregister von COS III): COS-Nummer, Kartenort, ein Vers, der diesen Ort nennt (gegen Verwechslung mit gleichnamigen)
const TITEL = [['3.92F', 'Shechem', 'Genesis 12:6'], ['3.92G', 'Shechem', 'Genesis 12:6'], ['3.92A', 'Jerusalem', 'Joshua 10:1'], ['3.92B', 'Jerusalem', 'Joshua 10:1'], ['2.119B', 'Jerusalem', 'Joshua 10:1'], ['2.119C', 'Lachish', 'Joshua 10:3'], ['2.119D', 'Azekah', 'Joshua 10:10'], ['3.120', 'Hazor', 'Joshua 11:1'], ['3.122', 'Samaria', 'I Kings 16:24'],
  ['3.45H', 'Tyre', 'Joshua 19:29'], ['2.56', 'Sidon', 'Genesis 49:13'], ['2.57', 'Sidon', 'Genesis 49:13'], ['2.42', 'Ekron', 'Joshua 13:3'], ['3.54', 'Ekron', 'Joshua 13:3'], ['2.35', 'Hamath', 'II Samuel 8:9'], ['4.34', 'Arpad', 'II Kings 18:34'], ['2.119E', 'Babylon', 'II Kings 17:24'], ['3.31', 'Babylon', 'II Kings 17:24'], ['1.65', 'Nineveh', 'Genesis 10:11'], ['4.74', 'Elam', 'Genesis 14:1'], ['4.73', 'Elam', 'Genesis 14:1'], ['1.75', 'Cyprus', 'Isaiah 23:1'], ['2.4C', 'Lebanon', 'Deuteronomy 1:7'], ['2.23', 'Jahaz', 'Numbers 21:23'], ['2.23', 'Kerioth', 'Jeremiah 48:24'], ['2.23', 'Medeba', 'Numbers 21:30'], ['3.43K', 'Edom', 'Numbers 20:14']];
// TUAT: Orte im Titel. Nicht aufgenommen: „aus X“ als Herkunft des Textes, Zwischenüberschriften, „Ur III“ als Name der Epoche, Orte mit Fragezeichen (Gat, EA 280) und Gitti-padalla
const TITEL_TUAT = {
  Accad: 'T0120 T0121 T0233 T0339 T2881', Arpad: 'T0017 T0021', Babylon: 'T0112 T0554 T0772 T0773 T1173 T1439 T1440 T1471 T1527 T1528 T1788 T2274 T2299', 'Gebal|35.646': 'T1207 T1547 T1553 T1554', Damascus: 'T0188 T0215', Elam: 'T1221 T1353 T1493 T2965',
  Gaza: 'T1569 T1570', Gezer: 'T0191 T1542', Hamath: 'T0216', Haran: 'T0420', Joppa: 'T0819', Jerusalem: 'T0189 T0190 T1168 T1541 T1542 T1543', Canaan: 'T0193 T1527', Carchemish: 'T0015 T0016 T0126 T1190 T1191 T1201 T1202 T1581 T1598', Kadesh: 'T1586 T2684',
  Kedar: 'T0020 T1438', Cyprus: 'T0175 T1260 T1591', Lebanon: 'T0126', Megiddo: 'T1214 T1539 T1540', Memphis: 'T0621 T1641', 'Moab|35.701': 'T0223 T1438', Ammon: 'T1230', Erech: 'T2235 T2243 T2254 T2617', Ur: 'T0002 T0110 T2235', Thebes: 'T2712 T2716', Tyre: 'T0018 T0182 T1555',
  Sidon: 'T1587', Samaria: 'T0083 T1456', Shechem: 'T1537 T1538 T1539 T1540 T1542', Dedan: 'T0229', Heliopolis: 'T2384 T3044', Tigris: 'T1433',
};
// Orte, die ein Brief aus Amarna im Text nennt oder deren Fürst ihn schreibt, ohne dass es im Titel oder in den Anmerkungen von COS steht: EA-Nummer -> Orte.
// Belege: Moran, The Amarna Letters (1992) zu EA 88; Übersetzungen der Briefe EA 287–289 und Artikel „Hannathon“ (EA 8, 245), „Amarna letters – localities and their rulers“ (EA 333, Rib-Hadda von Byblos) in Wikipedia; EA 280 Keïla; TUAT.NF 3, S. 198 (EA 250 Schunem) und 218–221 (EA 101, 104, 105 Arwad).
const G = 'Gebal|35.646', AMARNA = { 8: ['Acco', 'Hannathon'], 88: ['Acco'], 245: ['Acco', 'Hannathon'], 280: ['Keilah'], 287: ['Keilah', 'Ashkelon', 'Lachish', 'Aijalon'], 288: ['Lachish'], 289: ['Gaza'], 333: ['Lachish'], 74: [G], 76: [G], 82: [G], 83: [G], 84: [G], 89: [G], 101: [G, 'Arvad'], 104: [G, 'Arvad'], 105: [G, 'Arvad'], 137: [G], 250: ['Shunem'] };
// Orte, die ein Text selbst nennt (nicht nur Einleitung oder Anmerkung), am Wortlaut von COS I–III und TUAT geprüft: Kartenort -> COS | TUAT.
// TUAT-Entsprechungen der COS-Texte kommen von selbst dazu. Nicht aufgenommen: Orte, deren Gleichsetzung die Bearbeiter bezweifeln (in Scheschonqs Liste T1218
// Geser, Gaza, Hafarajim, Adorajim, Zafon), gleichnamige andere Orte (Rehob bei Bet-Schean, Timna in Qataban) und bloße Ländernamen wie Ägypten und Persien.
const MESA = '2.23|', SANH = '2.119B|', SCHESCH = '|T1218';
const GENANNT = {
  'Dibon|35.777': '|T1438', 'Ataroth|35.666': MESA, 'Aroer|35.819': MESA, Arnon: MESA, Bezer: MESA, 'Baal-meon': MESA, 'Kiriathaim|35.744': MESA, Bamoth: MESA, 'Nebo|35.744': MESA, 'Beth-diblathaim': MESA,
  Ashdod: '2.118A 2.118D 2.118J 2.119B|T1442 T0144 T0145 T0148 T0149 T0151 T0157 T0165', Eltekeh: '2.119B|', 'Timnah|34.91': '2.119B|', 'Beth-dagon|34.809': SANH, 'Bene-berak': SANH, 'Achzib|35.103': SANH,
  Zarephath: '2.119B 3.2|', Mahalab: '2.117F 2.119B|', Joppa: '2.119B 2.57 3.2|T0506', Dor: '2.57|T0506 T0018 T0475 T0750', Acco: '2.119B 3.2|T0018', Arvad: '2.119B|T0165 T1473', Sidon: '2.119B 3.2|', Tyre: '3.2|', 'Gebal|35.646': '2.119B 3.2|',
  Achshaph: '3.2|', Shechem: '3.2|', 'Hazor|35.569': '3.2|', 'Beth-shan': '3.2|T1218', Megiddo: '3.2|T1218', 'Mount Hermon': '3.2|', Jordan: '3.2|',
  Taanach: SCHESCH, Shunem: SCHESCH, Gibeon: SCHESCH, 'Beth-horon': SCHESCH, 'Upper Beth-horon': SCHESCH, 'Lower Beth-horon': SCHESCH, 'Aijalon|35.024': SCHESCH, 'Socoh|35.032': '2.3|T1218', Mahanaim: SCHESCH, Penuel: SCHESCH, 'Succoth|35.621': SCHESCH,
  Adam: SCHESCH, Zemaraim: SCHESCH, Tirzah: SCHESCH, 'Arad|35.125': SCHESCH, Sharuhen: SCHESCH, Ezem: SCHESCH,
  'Beersheba|34.841': '3.43C|', 'Ziph|35.135': '3.43F|', Kinah: '3.43K|', Philistia: '1.136 2.114F|T0134 T0145', Hauran: '2.113C 2.113D 2.113E|', Ulai: '|T1493 T2067', Ararat: '1.136 2.115A 2.118J|T1467', Tubal: '2.117D 2.118D|', Tadmor: '|T1237 T2489', Zoan: '|T0750',
};
const EA = s => +(/\(EA (\d+)/.exec(s) || [])[1] || 0;
function build() {
  const w = {}; for (const f of ['anet-data.js', 'tuat-data.js', 'map/places.js', 'place-texts.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w);
  const P = w.BMAP.places, B = w.BMAP.books, docs = w.ANET_DATA.docs, out = {}, fehlt = new Set();
  const names = (p, b, c, v1, v2) => p[4].some(e => B[e[0]] === b && +e[1] === c && e[2] >= v1 && e[2] <= v2);
  const at = (name, b, c, v1, v2) => { const hit = P.filter(p => p[0] === name && names(p, b, c, v1, v2)); return P.flatMap((p, i) => p[0] === name && hit.some(h => h === p || Math.hypot(h[2] - p[2], h[3] - p[3]) < 0.01) ? [i] : []); };
  const put = (is, id) => { for (const i of is) if (!(w.PLACE_TEXTS[i] || [[]])[0].includes(id)) (out[i] ||= new Set()).add(id); };
  const done = {}; // Stichwort|Text -> über einen Vers zugeordnet
  for (const [k, l] of Object.entries(w.ANET_DATA.refs)) { const j = k.lastIndexOf(' '), b = k.slice(0, j), c = +k.slice(j + 1);
    for (const e of l) { if (e[8] !== 'Ort' || WEG.includes(e[7])) continue; if (!ORT[e[7]]) { fehlt.add(e[7]); continue; }
      for (const n of [].concat(ORT[e[7]])) { const q = `${n}|${e[7]}|${e[2]}`, is = at(n, b, c, e[0], e[1]).filter(i => !LAGE[e[7]] || Math.hypot(P[i][2] - LAGE[e[7]][0], P[i][3] - LAGE[e[7]][1]) < 0.01); done[q] ||= is.length > 0; put(is, e[2]); } } }
  // Einträge, deren Vers den Ort auf der Karte nicht nennt: nur bei eindeutigem Namen
  for (const [q, ok] of Object.entries(done)) if (!ok) { const [n, , id] = q.split('|'), is = P.flatMap((p, i) => p[0] === n ? [i] : []); if (is.length === 1) put(is, id); else fehlt.add(q); }
  for (const [id, n, ref] of TITEL) { const m = ref.match(/^(.+) (\d+):(\d+)$/), is = at(n, m[1], +m[2], +m[3], +m[3]); if (!is.length || !docs[id]) fehlt.add(`${id} ${n} ${ref}`); put(is, id); }
  const T = w.TUAT_DATA.t, tu = {}, putT = (i, id) => { if (!(w.PLACE_TEXTS[i] || [[], []])[1].includes(id)) (tu[i] ||= new Set()).add(id); };
  for (const [i, s] of Object.entries(out)) for (const c of s) for (const [id, part] of w.TUAT_DATA.c[c] || []) if (!part && !T[id][5] && !/^(?:\d[\d.]* )?Aus (?!den Gesetzen)/.test(T[id][2])) putT(i, id);
  for (const [k, l] of Object.entries(TITEL_TUAT)) { const [n, lon] = k.split('|'), is = P.flatMap((p, i) => p[0] === n && (!lon || p[2] === +lon) ? [i] : []); // „Name|Länge“ bei gleichnamigen Orten
    if (!is.length || is.some(i => Math.hypot(P[i][2] - P[is[0]][2], P[i][3] - P[is[0]][3]) > 0.01)) { fehlt.add('TUAT ' + n); continue; }
    for (const id of l.split(' ')) { if (!T[id] || T[id][5]) fehlt.add(n + ' ' + id); else is.forEach(i => putT(i, id)); } }
  for (const [k, v] of Object.entries(GENANNT)) { const [n, lon] = k.split('|'), is = P.flatMap((p, i) => p[0] === n && (!lon || p[2] === +lon) ? [i] : []), [c, t] = v.split('|').map(x => x.split(' ').filter(Boolean));
    if (!is.length || is.some(i => Math.hypot(P[i][2] - P[is[0]][2], P[i][3] - P[is[0]][3]) > 0.01)) { fehlt.add('genannt ' + k); continue; }
    for (const id of c) { if (!docs[id]) { fehlt.add(k + ' ' + id); continue; } put(is, id); for (const [q, part] of w.TUAT_DATA.c[id] || []) if (!part && !T[q][5]) is.forEach(i => putT(i, q)); }
    for (const id of t) if (!T[id] || T[id][5]) fehlt.add(k + ' ' + id); else is.forEach(i => putT(i, id)); }
  // Briefe aus Amarna: weitere Orte (AMARNA) und je Ort die Liste [EA-Nummer, COS, TUAT]
  const brief = {}; for (const [id, d] of Object.entries(docs)) { const n = EA(d[0]); if (n) (brief[n] ||= ['', ''])[0] = id; } for (const [id, t] of Object.entries(T)) { const n = !t[5] && EA(t[2]); if (n) (brief[n] ||= ['', ''])[1] = id; }
  for (const [nr, l] of Object.entries(AMARNA)) for (const k of l) { const [n, lon] = k.split('|'), is = P.flatMap((p, i) => p[0] === n && (!lon || p[2] === +lon) ? [i] : []); if (!is.length || !brief[nr]) { fehlt.add(`EA ${nr} ${k}`); continue; } if (brief[nr][0]) put(is, brief[nr][0]); if (brief[nr][1]) is.forEach(i => putT(i, brief[nr][1])); }
  const briefe = {}; for (const [n, [c, t]] of Object.entries(brief)) for (const i of new Set([...Object.keys(out).filter(i => out[i].has(c)), ...Object.keys(tu).filter(i => tu[i].has(t))])) (briefe[i] ||= []).push([+n, c, t]);
  const sort = (a, b) => a.localeCompare(b, 'en', { numeric: true });
  return { fehlt: [...fehlt], briefe, data: Object.fromEntries([...new Set([...Object.keys(out), ...Object.keys(tu)])].sort((a, b) => a - b).map(i => [i, [[...(out[i] || [])].sort(sort), [...(tu[i] || [])].sort(sort)]])), places: P };
}
const text = (d, b) => `// Erzeugt von tools/entities/build_mentions.cjs: biblischer Ort (Index in map/places.js) -> [COS, TUAT], Texte, die ihn nennen, ohne dort gefunden zu sein.\nwindow.PLACE_MENTIONS=${JSON.stringify(d)};\n// Briefe aus Amarna je Ort: [EA-Nummer, COS, TUAT]\nwindow.PLACE_LETTERS=${JSON.stringify(b)};\n`;
if (require.main === module) { const r = build(); fs.writeFileSync(path.join(ROOT, 'place-mentions.js'), text(r.data, r.briefe)); if (r.fehlt.length) console.log('NICHT ZUGEORDNET', r.fehlt); console.log(Object.keys(r.data).length, 'Orte,', Object.values(r.data).flatMap(x => x[0]).length, 'COS,', Object.values(r.data).flatMap(x => x[1]).length, 'TUAT'); if (process.argv[2]) for (const [i, l] of Object.entries(r.data)) console.log(r.places[i][0], r.places[i].slice(2, 4).join(','), l.map(x => x.join(' ')).join(' | ')); }
module.exports = { build, text };
