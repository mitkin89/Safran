'use strict';
// Verweise der Zeitleiste: Abschnitte der Gliederungen, Lexikonartikel, Themen → chronologie-verweise.js
// Aufruf im Ordner app: node tools/zeitleiste/verweise.cjs
const fs = require('node:fs'), zlib = require('node:zlib');
const DICT = { e: '0a08d56b8c91', j: '4c0e72b934f4', h: '400f4b85d271' }; // Encyclopaedia Judaica, Jüdisches Lexikon, Hamburger I
// Lexikon: Artikelnummern, von Hand geprüft (gleichnamige Personen getrennt)
const LX = {
  'zeit-vaeter': 'e8059 j3063', awraham: 'e585 j77 h39', jizchak: 'e10831 j4750 h1031', jaakow: 'e11375 j4933 h965', 'jaakow-aegypten': 'e11375 j4933 h965', josef: 'e12301 j5280 h1026',
  ramses: 'j8700 h1470', wueste: 'j11226', jehoschua: 'e12528 j5324 h1028', einzug: 'e12528 j5324 h1028', 'auszug-e': 'e3131 j914',
  otniel: 'j8082', schimschon: 'j9884 h1648', ehud: 'h517', debora: 'e6892 h445', eli: 'e7680 j2852 h552', schmuel: 'j9173 h1557', gideon: 'e9095 j3791 h773', awimelech: 'j58 h32', tola: 'j10503', jair: 'h961', jiftach: 'j5013 h991', elon: 'j2910', awdon: 'e394 j26 h9',
  philister: 'j8362 h1436', afek: 'j231 h128',
  schaul: 'j9249 h1573', david: 'e6755 j2366 h441', schlomo: 'j9114 h1547', 'schischak-g': 'j9908', schischak: 'j9908', 'schischak-e': 'j9908', 'isch-boschet': 'j4787 h1034', 'jerusalem-david': 'e12006 j5053 h998', tempelbau: 'j10362 h1709',
  rechawam: 'j8795 h1496', awijam: 'e474 j57 h25', asa: 'e2951 j798 h170', jehoschafat: 'h1025', 'jehoram-j': 'e11680 j5266 h1023', 'achasja-j': 'j269 h82', atalja: 'e3019 j841', 'joasch-j': 'e12129 j5202 h1011', amazja: 'j475 h108', usija: 'h1768', jotam: 'j5337 h1029', achas: 'e1272 j268 h80', achas2: 'e1272 j268 h80',
  jerowam1: 'e12001 j5048 h996', nadaw: 'h1332', bascha: 'j1171 h216', ela: 'h542', simri: 'j9883 h1647', omri: 'j7985 h1388', schomron: 'j9150 h1553', achaw: 'e1246 j265 h76', karkar: 'j265', 'achasja-i': 'j269 h81', 'jehoram-i': 'e11681 j5266 h1023', jehu: 'e11690 j5021 h989', 'jehu-e': 'e11690 j5021 h989', 'jehoachas-i': 'j5201 h1010', 'joasch-i': 'e12130 j5202 h1011', 'joasch-e': 'e12130 j5202',
  jerowam2: 'e12002 j5048 h997', 'secharja-i': 'h1538', schallum: 'j9109 h1578', menachem: 'j7084 h1260', 'menachem-e': 'j7084 h1260', pekachja: 'h1416', pekach: 'j8257 h1415', 'hoschea-k': 'e10457 h936',
  elijahu: 'e7744 h553', elischa: 'j2880 h558', jona: 'e12240 j5250 h1019', amos: 'e2260 j506 h115', 'hoschea-p': 'e10456 j4618 h937', jeschajahu: 'e12017 j5063 h999', jeschajahu2: 'e12017 j5063 h999', micha: 'j7214 h1278', micha2: 'j7214 h1278',
  hasael: 'h861', tiglat: 'j10454 h1730', galil: 'j10454 h1730', rezin: 'h1506', 'krieg-aram': 'h1506', salmanassar3: 'h175', adadnirari: 'h175', salmanassar5: 'h1546', sargon: 'h175', mescha: 'j7155 h1271', teilung: 'j8795 h1496', 'fall-schomron': 'j9150 h1553',
  chiskijahu: 'j4529 h916', menasche: 'j6833 h1233', amon: 'j501 h114', joschijahu: 'e12293 j5318 h1027', megiddo: 'j7026 h1254', rolle: 'j4630 h938', joachas: 'j5201 h1010', jehojakim: 'e11676 j5236 h1017', jehojachin: 'e11674 j5234 h1015', 'jehojachin-frei': 'e11674 j5234 h1015', zidkijahu: 'j11273 h1876',
  zefanja: 'j11280 h1865', jirmejahu: 'e11973 j5043 h994', jecheskel1: 'e8182 j3163 h984', jecheskel2: 'e8182 j3163 h984', sanherib: 'h1560', 'sanherib-e': 'h1560', taharka: 'h1735', asarhaddon: 'h612', necho: 'j7726 h1353', nebukadnezar: 'j7723 h1351', nebukadnezar2: 'j7723 h1351',
  tunnel: 'j9843 h1644', ninive: 'j7848 h1367', wegfuehrung1: 'j1002', wegfuehrung3: 'j1002', zerstoerung: 'e12006 j5053 h998', daniel: 'e6697 j2334 h431', chaggai: 'e9685 h832 j9647', ewil: 'j3151 h634', nabonid: 'j1299 h254', 'babylon-faellt': 'j2288 h419', koresch: 'j2288 h419', rueckkehr: 'h1634', darius: 'h436', xerxes: 'e1273 j271 h83',
  tempel2: 'j10362 h1634', ester: 'j3094 h622', esra: 'e8087 j3081 h618', nechemja: 'j7743 h1354',
};
const TH = {
  awraham: 'abraham', jizchak: 'isaac', jaakow: 'jacob', 'jaakow-aegypten': 'jacob', josef: 'joseph', jehoschua: 'joshua', einzug: 'joshua', 'auszug-e': 'the-exodus-from-egypt', ramses: 'pharaoh', unterdrueckung: 'egypt', otniel: 'othniel', schimschon: 'samson', ehud: 'ehud', debora: 'deborah', eli: 'eli', schmuel: 'samuel-(prophet)', gideon: 'gideon', awimelech: 'abimelech-the-son-of-jerubaal', jiftach: 'yiftach', iwzan: 'ibzan', philister: 'philistines',
  schlomo: 'king-solomon', tempelbau: 'beit-hamikdash', 'jerusalem-david': 'jerusalem', 'schischak-g': 'shisak', schischak: 'shisak', 'schischak-e': 'shisak', rechawam: 'rehoboam', awijam: 'abijah-of-judah', asa: 'asa', jehoschafat: 'yehoshafat', 'achasja-j': 'ahaziah-(judah)', atalja: 'athaliah', 'joasch-j': 'joash-(king-of-judah)', amazja: 'amaziah', achas: 'ahaz', achas2: 'ahaz',
  nadaw: '', bascha: 'baasha', simri: '', achaw: 'ahab', karkar: 'ahab', jehu: 'yehu', 'jehu-e': 'yehu', 'joasch-i': 'yoash-(king-of-israel)', elijahu: 'elijah', elischa: 'elisha', jona: 'jonah', amos: 'amos', 'hoschea-p': 'hoshea-(the-prophet)', jeschajahu: 'isaiah', jeschajahu2: 'isaiah', micha: 'micah', micha2: 'micah', hasael: 'chazael', mescha: 'moab',
  sanherib: 'sennacherib', 'sanherib-e': 'sennacherib', amon: 'amon', joschijahu: 'josiah', megiddo: 'josiah', rolle: 'josiah', jehojakim: 'jehoiakim', jehojachin: 'jehoiachin', 'jehojachin-frei': 'jehoiachin', zidkijahu: 'zedekiah', zefanja: 'zephaniah', jirmejahu: 'jeremiah', jecheskel1: 'ezekiel', jecheskel2: 'ezekiel', wegfuehrung1: 'babylonian-exile', wegfuehrung3: 'babylonian-exile', zerstoerung: 'destruction-of-jerusalem',
  daniel: 'daniel', chaggai: 'haggai', nabonid: 'belshatzar', koresch: 'cyrus', 'babylon-faellt': 'belshatzar', rueckkehr: 'zerubavel', darius: 'darius', tempel2: 'beit-hamikdash', ester: 'esther', esra: 'ezra', nechemja: 'nehemiah',
};
// Gliederung: Buch und Bereich „Kapitel:Vers–Kapitel:Vers“; gezeigt werden die Punkte, die darin beginnen
const GL = {
  'zeit-vaeter': '', awraham: 'Genesis 12:1-25:11', jizchak: 'Genesis 21:1-28:9', jaakow: 'Genesis 25:19-35:29', josef: 'Genesis 37:1-41:57', 'jaakow-aegypten': 'Genesis 45:16-50:26', unterdrueckung: 'Exodus 1:1-2:25', 'auszug-e': 'Exodus 12:21-15:21', jehoschua: 'Joshua 1:1-12:24; Joshua 23:1-24:33', einzug: 'Joshua 1:1-6:27',
  otniel: 'Judges 3:7-11', ehud: 'Judges 3:12-30', debora: 'Judges 4:1-5:31', gideon: 'Judges 6:1-8:35', awimelech: 'Judges 9:1-57', tola: 'Judges 10:1-2', jair: 'Judges 10:3-5', jiftach: 'Judges 10:6-12:7', iwzan: 'Judges 12:8-10', elon: 'Judges 12:11-12', awdon: 'Judges 12:13-15', schimschon: 'Judges 13:1-16:31', eli: 'I Samuel 1:1-4:22', afek: 'I Samuel 4:1-7:2', schmuel: 'I Samuel 7:3-12:25',
  schaul: 'I Samuel 9:1-31:13', david: 'II Samuel 1:1-24:25; I Kings 1:1-2:10', 'isch-boschet': 'II Samuel 2:8-4:12', 'jerusalem-david': 'II Samuel 5:1-6:23', schlomo: 'I Kings 1:1-11:43', tempelbau: 'I Kings 5:15-8:66',
  rechawam: 'I Kings 12:1-24; I Kings 14:21-31', teilung: 'I Kings 12:1-33', jerowam1: 'I Kings 12:1-14:20', awijam: 'I Kings 15:1-8', asa: 'I Kings 15:9-24', nadaw: 'I Kings 15:25-32', bascha: 'I Kings 15:33-16:7', ela: 'I Kings 16:8-14', simri: 'I Kings 16:15-20', omri: 'I Kings 16:21-28', schomron: 'I Kings 16:21-28', achaw: 'I Kings 16:29-22:40', karkar: 'I Kings 22:1-40', jehoschafat: 'I Kings 22:1-51; II Kings 3:1-27', 'achasja-i': 'I Kings 22:52-54; II Kings 1:1-18', 'jehoram-i': 'II Kings 3:1-9:28', mescha: 'II Kings 3:1-27',
  'jehoram-j': 'II Kings 8:16-24', 'achasja-j': 'II Kings 8:25-9:28', jehu: 'II Kings 9:1-10:36', 'jehu-e': 'II Kings 9:1-10:36', atalja: 'II Kings 11:1-20', 'joasch-j': 'II Kings 11:1-12:22', 'jehoachas-i': 'II Kings 13:1-9', 'joasch-i': 'II Kings 13:10-14:16', amazja: 'II Kings 14:1-22', jerowam2: 'II Kings 14:23-29', usija: 'II Kings 15:1-7', 'secharja-i': 'II Kings 15:8-12', schallum: 'II Kings 15:13-15', menachem: 'II Kings 15:16-22', 'menachem-e': 'II Kings 15:16-22', pekachja: 'II Kings 15:23-26', pekach: 'II Kings 15:27-31', galil: 'II Kings 15:27-31', jotam: 'II Kings 15:32-38', achas: 'II Kings 16:1-20; Isaiah 7:1-9:6', achas2: 'II Kings 16:1-20', 'krieg-aram': 'II Kings 16:5-9; Isaiah 7:1-9:6', 'hoschea-k': 'II Kings 17:1-41', 'fall-schomron': 'II Kings 17:3-41; II Kings 18:9-12',
  elijahu: 'I Kings 17:1-19:21; I Kings 21:1-29; II Kings 1:1-2:18', elischa: 'II Kings 2:1-8:15; II Kings 13:14-25', chiskijahu: 'II Kings 18:1-20:21; Isaiah 36:1-39:8', 'sanherib-e': 'II Kings 18:13-19:37; Isaiah 36:1-37:38', menasche: 'II Kings 21:1-18', amon: 'II Kings 21:19-26', joschijahu: 'II Kings 22:1-23:30', rolle: 'II Kings 22:3-23:23', megiddo: 'II Kings 23:24-30', joachas: 'II Kings 23:31-35', jehojakim: 'II Kings 23:36-24:7; Jeremiah 25:1-14; Jeremiah 26:1-24; Jeremiah 35:1-36:32', jehojachin: 'II Kings 24:8-17', wegfuehrung1: 'II Kings 24:8-17', zidkijahu: 'II Kings 24:18-25:7; Jeremiah 34:1-22; Jeremiah 37:1-39:18', belagerung: 'II Kings 25:1-7; Jeremiah 34:1-22; Jeremiah 37:1-39:18', zerstoerung: 'II Kings 25:8-26; Jeremiah 39:1-18',
  jirmejahu: 'Jeremiah 26:1-29:32; Jeremiah 34:1-45:5', 'jehojachin-frei': 'II Kings 25:27-30', ewil: 'II Kings 25:27-30', daniel: 'Daniel 1:1-6:29', nabonid: 'Daniel 5:1-6:1', 'babylon-faellt': 'Daniel 5:1-6:1', koresch: 'Ezra 1:1-11', rueckkehr: 'Ezra 1:1-3:13', chaggai: 'Haggai 1:1-2:23; Ezra 5:1-2', darius: 'Ezra 4:24-6:22', tempel2: 'Ezra 5:1-6:22', xerxes: 'Esther 1:1-10:3', ester: 'Esther 1:1-10:3', esra: 'Ezra 7:1-10:44', artaxerxes: 'Ezra 7:1-26; Nehemiah 2:1-20', nechemja: 'Nehemiah 1:1-7:5',
};
const w = {}; new Function('window', fs.readFileSync('chronologie-data.js', 'utf8'))(w); for (const f of ['register-themen.js', 'register-data.js']) new Function('window', fs.readFileSync(f, 'utf8'))(w);
const ids = new Set(w.CHRONOLOGIE.it.map(x => x[0])), slugs = new Set(w.REGISTER_THEMEN.map(x => x[0]));
const D = Object.fromEntries(Object.entries(DICT).map(([k, f]) => [k, JSON.parse(zlib.gunzipSync(fs.readFileSync(`bundled/dict/${f}.json.gz`)))]));
// freier Text eines Artikels ohne Kopfzeile und ohne die Hinweise auf noch geschützte Teile
const free = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/^ ?(Encyclopaedia Judaica|Jüdisches Lexikon), Bd\. [^ ]+( Sp\. [\d–]+)?/, '').replace(/[^·]{0,60}– Text noch geschützt ·.*?frei ab [\d.]+\d/g, '').trim();
const lx = {}, gl = {}, th = {};
for (const [id, l] of Object.entries(LX)) {
  if (!ids.has(id)) throw Error('Eintrag fehlt: ' + id);
  const a = l.split(' ').filter(x => { const n = free(D[x[0]].html[+x.slice(1)]).length; if (n < 120) console.log('ausgelassen (geschützt oder leer):', id, x, D[x[0]].heads[+x.slice(1)][0], n); return n >= 120; }).map(x => [x[0], +x.slice(1), D[x[0]].heads[+x.slice(1)][0]]);
  if (a.length) lx[id] = a;
}
for (const [id, s] of Object.entries(TH)) if (s) { if (!ids.has(id)) throw Error('Eintrag fehlt: ' + id); if (!slugs.has(s)) console.log('Thema fehlt:', s); else th[id] = s; }
for (const [id, s] of Object.entries(GL)) if (s) { if (!ids.has(id)) throw Error('Eintrag fehlt: ' + id); gl[id] = s.split('; ').map(r => { const m = /^(.+) (\d+):(\d+)-(?:(\d+):)?(\d+)$/.exec(r); return [m[1], +m[2], +m[3], +(m[4] || m[2]), +m[5]]; }); }
// Rückweg: Registereintrag → [Eintrag der Zeitleiste, deutsch, englisch, hebräisch]; gibt es die Person selbst, bleiben Ereignisse weg
const rg = {}, it = new Map(w.CHRONOLOGIE.it.map(x => [x[0], x])), HB = { 1: 'h' }, art = new Map(), bare = s => s.replace(/ \(.*\)$/, '');
for (const [n, , , o] of w.REGISTER) { for (const k of o.e || []) art.set('e' + k, n); for (const [k] of o.j || []) art.set('j' + k, n); for (const [v, k] of o.h || []) if (HB[v]) art.set('h' + k, n); }
const put = (n, id) => { if (n) (rg[n] ||= new Set()).add(id); };
for (const [id, l] of Object.entries(LX)) for (const x of l.split(' ')) put(art.get(x), id);
for (const [id, s] of Object.entries(th)) { const T = w.REGISTER_THEMEN.find(x => x[0] === s); put(T[4] || 't:' + s, id); }
for (const n of ['p:jona-2', 'o:abdon']) delete rg[n]; // Amoräer Jona, Ort Abdon
const HE = { jerowam1: 'ירבעם הראשון', jerowam2: 'ירבעם השני' };
const ART = { j: ['Jehuda', 'Judah', 'יהודה'], i: ['Israel', 'Israel', 'ישראל'], p: ['Prophet', 'prophet', 'נביא'] };
for (const [n, set] of Object.entries(rg)) {
  let l = [...set].map(id => it.get(id)).sort((a, b) => b[2] - a[2]); if (l.some(x => x[1] !== 'e')) l = l.filter(x => x[1] !== 'e');
  rg[n] = l.filter((x, i) => l.findIndex(y => y[1] === x[1] && bare(y[5]) === bare(x[5])) === i).slice(0, 3).map((x, _, all) => { const nm = (x, i) => i === 2 ? HE[x[0]] || x[7] || bare(x[6]) : bare(x[5 + i]), z = i => all.some(y => y !== x && nm(y, i) === nm(x, i)) && ART[x[1]] ? ` (${ART[x[1]][i]})` : ''; return [x[0], bare(x[5]) + z(0), bare(x[6]) + z(1), nm(x, 2) + z(2)]; });
}
// Wortkarten von Namen, deren Grundform nicht am Register hängt (Chiskijahu, Jeschajahu …): Grundform → Registereinträge derselben Person
new Function('window', fs.readFileSync('oshb-lemmas.js', 'utf8'))(w);
const lm = {}, kons = s => String(s || '').normalize('NFD').replace(/[^א-ת]/g, '').replace(/יהו$/, 'יה'), an = new Set(w.REGISTER.filter(n => rg[n[0]]).flatMap(n => [n[3].l, ...(n[3].m || [])]).filter(x => x != null).map(String));
const namen = new Map(); for (const x of w.CHRONOLOGIE.it) if ((x[1] !== 'e' || /^(awraham|jizchak|jaakow|josef|ester|esra|nechemja)$/.test(x[0])) && x[7] && !/^(wueste|zeit-vaeter)$/.test(x[0])) for (const h of x[0] === 'chaggai' ? ['חגי', 'זכריה'] : x[0] === 'nabonid' ? ['בלשאצר'] : [x[7]]) { const k = kons(h), l = namen.get(k) || namen.set(k, []).get(k); if (!l.some(y => y[1] === x[1] && bare(y[5]) === bare(x[5]))) l.push(x); }
for (const [k, v] of Object.entries(w.OSHB_LEMMAS)) { const l = !an.has(k) && !['357', '7585', '8009', '2291', '5623', '2174 b'].includes(k) && /^[A-ZÄÖÜ]/.test(v[1]) && /^[A-ZÄÖÜ]/.test(v[2]) && namen.get(kons(v[0])); if (l) { lm[k] = Object.keys(rg).filter(n => /^[pdot]:/.test(n) && rg[n].some(y => l.some(x => x[0] === y[0]))).slice(0, 3); console.log('Grundform', k, v.join(' '), '→', lm[k].join(', ')); } }
const obj = o => '{\n' + Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n') + '\n}';
fs.writeFileSync('chronologie-verweise.js', `// Erzeugt von tools/zeitleiste/verweise.cjs – nicht von Hand ändern.
// lx: Lexikonartikel [Buchstabe, Nummer, Stichwort]; th: Thema; gl: Abschnitte der Gliederungen [Buch, von Kapitel, Vers, bis Kapitel, Vers]; rg: Register → Zeitleiste; lm: Grundform → Register, wo dort keine steht
window.CHRONOLOGIE_VERWEISE = { dict: ${JSON.stringify(DICT)},\nlx: ${obj(lx)},\nth: ${obj(th)},\ngl: ${obj(gl)},\nrg: ${obj(rg)},\nlm: ${obj(lm)} };\n`);
for (const [n, l] of Object.entries(rg)) if (l.length > 1) console.log(n, l.map(x => x[1]).join(', '));
console.log(Object.keys(rg).length, 'Registereinträge;', Object.keys(lx).length, 'mit Lexikon,', Object.keys(th).length, 'mit Thema,', Object.keys(gl).length, 'mit Gliederung, von', ids.size);
