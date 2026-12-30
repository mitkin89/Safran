#!/usr/bin/env node
'use strict';
// Namen biblischer Personen in der Schreibweise von „Urim“ (Riwka, Jischai, Awschalom): node tools/tipnr/namen.cjs → persons-namen.js
// Grundlage ist die vokalisierte Namensform aus tipnr-data.js, umgeschrieben nach festen Regeln; wo Urim oder die Zeitleiste eine andere Form gebrauchen, gilt AUSNAHMEN.
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const V = { '\u05b0': 'e', '\u05b1': 'e', '\u05b2': 'a', '\u05b3': 'o', '\u05b4': 'i', '\u05b5': 'e', '\u05b6': 'e', '\u05b7': 'a', '\u05b8': 'a', '\u05b9': 'o', '\u05ba': 'o', '\u05bb': 'u', '\u05c7': 'o' };
const K = { א: '', ב: 'w', ג: 'g', ד: 'd', ה: 'h', ו: 'w', ז: 's', ח: 'ch', ט: 't', י: 'j', כ: 'ch', ך: 'ch', ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', ע: '', פ: 'f', ף: 'f', צ: 'z', ץ: 'z', ק: 'k', ר: 'r', ת: 't' }, HART = { ב: 'b', כ: 'k', ך: 'k', פ: 'p' };
function umschrift(he) {
  return he.normalize('NFD').split(/[\s\u05be]+/).filter(Boolean).map(w => {
    const S = []; for (const c of w) { if (/[א-ת]/.test(c)) S.push({ c, v: '', d: false, s: '' }); else if (S.length) { const o = S[S.length - 1]; if (c === '\u05bc') o.d = true; else if (c === '\u05c1') o.s = 'sch'; else if (c === '\u05c2') o.s = 's'; else if (V[c]) o.v += c; } }
    let out = '';
    S.forEach((o, i) => {
      const p = S[i - 1], last = i === S.length - 1; let k = o.c === 'ש' ? o.s || 'sch' : K[o.c]; if (HART[o.c] && (o.d || !i)) k = HART[o.c];
      if (o.c === 'ו' && (!p || !p.v)) { if (o.d && !o.v) { out += 'u'; return; } if (/[\u05b9\u05ba]/.test(o.v)) { out += 'o'; return; } }
      if (o.c === 'י' && !o.v && p) { if (!o.d && /[\u05b4\u05b5\u05b6]/.test(p.v)) return; k = 'i'; }
      if (o.c === 'ש' && p?.c === 'ש' && !o.v && !o.s) return; // Jissachar: zweites Schin stumm
      if (o.c === 'ה' && last && !o.d) k = '';
      if (last && o.v === '\u05b7' && 'חעה'.includes(o.c)) { out += { ח: 'ach', ע: 'a', ה: 'ah' }[o.c]; return; }
      if (o.d && p && p.v && p.v !== '\u05b0' && 'בגדכלמנסטתפק'.includes(o.c) || o.d && o.s === 's' && p?.v) k += k; // Dagesch forte: Schallum, Ittai, Chaggai
      let v = [...o.v].map(c => V[c]).join('');
      if (o.v === '\u05b0') v = last ? '' : !p || p.v === '\u05b0' || (o.d && p.v) ? 'e' : '';
      out += k + v;
    });
    return out.charAt(0).toUpperCase() + out.slice(1);
  }).join('-');
}
// englischer Name in TIPNR → Schreibweise; „hebräisch“ als Schlüssel nur für diese Form
const AUSNAHMEN = { David: 'David', Levi: 'Levi', Solomon: 'Schlomo', Samuel: 'Schmuel', Jeroboam: 'Jerowam', Nebuchadnezzar: 'Nebukadnezar', Daniel: 'Daniel', Job: 'Ijob', Belshazzar: 'Belschazzar', Belteshazzar: 'Beltschazzar', Mordecai: 'Mordechai', Ezekiel: 'Jecheskel', Jehezkel: 'Jecheskel',
  Darius: 'Darius', Esau: 'Esaw', Gideon: 'Gideon', Mephibosheth: 'Mefiboschet', Pharaoh: 'Pharao', Bathsheba: 'Batscheva', Merab: 'Merav', Sisera: 'Sisera', Rabshakeh: 'Raw-Schake', Basemath: 'Basemat', Melchizedek: 'Malkizedek', Naomi: 'Noomi', Hazael: 'Hasael', Sennacherib: 'Sanherib', 'Esar-haddon': 'Asarhaddon', Shalmaneser: 'Salmanassar',
  'Zaphenath-paneah': 'Zafenat-Paneach', Hadadezer: 'Hadadeser', Hadarezer: 'Hadadeser', Micaiah: 'Michajehu', Isaac: 'Jizchak', Gilead: 'Gilead', Shabbethai: 'Schabbetai', Asenath: 'Asenat', Sargon: 'Sargon', Merodach: 'Merodach', Potiphera: 'Potifera', Issachar: 'Jissachar', 'Adoni-bezek': 'Adoni-Besek',
  Israel: 'Israel', Moab: 'Moab', Midian: 'Midian', Sidon: 'Sidon', Goliath: 'Goliat', Nebuzaradan: 'Nebusaradan', Ichabod: 'Ikawod', Cozbi: 'Kosbi', Abner: 'Awner', Artaxerxes: 'Artachschasta', Ehud: 'Ehud', Eliphelet: 'Elifelet', Elpelet: 'Elifelet', Jared: 'Jered', Jezaniah: 'Jesanjahu', Jerimoth: 'Jerimot', Jaasu: 'Jaasai', Jecoliah: 'Jecholjahu',
  'Ishbi-benob': 'Jischbi-Benow', Hakkatan: 'Hakkatan', Happizzez: 'Happizez', Haroeh: 'Haroe', Hararite: 'Harari', Soco: 'Socho', Shealtiel: 'Schealtiel', Birzaith: 'Birsawit', 'Esarhaddon': 'Asarhaddon', Eliathah: 'Eliata', 'Malchi-shua': 'Malki-Schua', Malchishua: 'Malki-Schua', Hoshaiah: 'Hoschaja' };
const VOLK = /^(Jew|Levite|Jeminite|Simeonite|Gadite|Hagrite|Philistine|Carite|Queen|King|Giant)$/; // Zugehörigkeit oder Titel, kein Name: die deutsche Glosse bleibt
module.exports = { umschrift, AUSNAHMEN };
if (require.main === module) {
  const w = {}; for (const f of ['tipnr-data.js', 'oshb-lemmas.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w);
  const T = w.TIPNR, cnt = new Map(), own = path.join(ROOT, 'bundled/own');
  for (const d of fs.readdirSync(own).filter(x => /^Urim/.test(x))) for (const f of fs.readdirSync(path.join(own, d), { recursive: true })) { const p = path.join(own, d, f); if (fs.statSync(p).isFile()) for (const m of fs.readFileSync(p, 'utf8').matchAll(/(?<!\p{L})\p{Lu}\p{L}*(?:-\p{Lu}\p{L}*)*/gu)) cnt.set(m[0], (cnt.get(m[0]) || 0) + 1); }
  const n = x => cnt.get(x) || 0, out = {};
  for (const p of T.p) for (const [he, en] of p[0]) {
    if (out[he] || /[+«]/.test(he)) continue; // Zusammensetzungen wie „Pharao Necho“ behalten die Glosse
    const e = en.split(/[;(]/)[0].trim(); if (!e || !/^\p{Lu}/u.test(e) || VOLK.test(e)) continue;
    let s = AUSNAHMEN[e] || umschrift(he.split(',')[0]);
    if (/jahu$/.test(s) && n(s.slice(0, -2)) > n(s)) s = s.slice(0, -2); // Achasja, Amazja – aber Chiskijahu, Zidkijahu
    out[he] = s;
  }
  const keys = Object.keys(out).sort();
  fs.writeFileSync(path.join(ROOT, 'persons-namen.js'), '// Namen der Personen in der Schreibweise von „Urim“, erzeugt von tools/tipnr/namen.cjs\nwindow.PERSONS_NAMEN = {\n' + keys.map(k => JSON.stringify(k) + ':' + JSON.stringify(out[k])).join(',\n') + '\n};\n');
  console.log(keys.length, 'Namen, in Urim belegt', keys.filter(k => n(out[k])).length);
}
