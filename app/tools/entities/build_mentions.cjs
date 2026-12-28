'use strict';
// Karte „Hier erwähnt“: biblischer Ort (Index in map/places.js) -> COS-Texte, die ihn nennen, ohne dort gefunden zu sein.  node tools/entities/build_mentions.cjs
// Quellen: 1. die Einträge der Art „Ort“ im Stellenregister (anet-data.js, aus den Anmerkungen von COS), 2. Orte, die im Titel eines COS-Textes stehen.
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
function build() {
  const w = {}; for (const f of ['anet-data.js', 'map/places.js', 'place-texts.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w);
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
  const sort = (a, b) => a.localeCompare(b, 'en', { numeric: true });
  return { fehlt: [...fehlt], data: Object.fromEntries(Object.entries(out).map(([i, s]) => [i, [...s].sort(sort)])), places: P };
}
const text = d => `// Erzeugt von tools/entities/build_mentions.cjs: biblischer Ort (Index in map/places.js) -> COS-Texte, die ihn nennen, ohne dort gefunden zu sein.\nwindow.PLACE_MENTIONS=${JSON.stringify(d)};\n`;
if (require.main === module) { const r = build(); fs.writeFileSync(path.join(ROOT, 'place-mentions.js'), text(r.data)); if (r.fehlt.length) console.log('NICHT ZUGEORDNET', r.fehlt); console.log(Object.keys(r.data).length, 'Orte,', Object.values(r.data).flat().length, 'Erwähnungen'); if (process.argv[2]) for (const [i, l] of Object.entries(r.data)) console.log(r.places[i][0], r.places[i].slice(2, 4).join(','), l.join(' ')); }
module.exports = { build, text };
