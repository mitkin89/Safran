#!/usr/bin/env node
// Personen und Verwandtschaft aus STEPBible TIPNR (CC BY 4.0) für die Wortkarte: nur Personen mit Stellen im Tanach.
// Übernommen werden nur Fakten: hebräische Namensformen mit dem Namen der ESV, Strong-Nummer, Geschlecht, Eltern, Geschwister, Partner, Nachkommen und die Stellen.
// Keine Beschreibungen, keine Artikel. Stellen werden von englischer auf hebräische Zählung umgerechnet (versemap.js, TVTMS).
// Aufruf: node build.cjs "<STEPBible-Data>/Proper Nouns/TIPNR … CC BY.txt"
'use strict';
const fs = require('fs'), path = require('path');
const V = require('../../versemap.js');
const BK = { Gen: 'Genesis', Exo: 'Exodus', Lev: 'Leviticus', Num: 'Numbers', Deu: 'Deuteronomy', Jos: 'Joshua', Jdg: 'Judges', Rut: 'Ruth', '1Sa': 'I Samuel', '2Sa': 'II Samuel',
  '1Ki': 'I Kings', '2Ki': 'II Kings', '1Ch': 'I Chronicles', '2Ch': 'II Chronicles', Ezr: 'Ezra', Neh: 'Nehemiah', Est: 'Esther', Job: 'Job', Psa: 'Psalms', Pro: 'Proverbs',
  Ecc: 'Ecclesiastes', Sng: 'Song of Songs', Isa: 'Isaiah', Jer: 'Jeremiah', Lam: 'Lamentations', Ezk: 'Ezekiel', Dan: 'Daniel', Hos: 'Hosea', Jol: 'Joel', Amo: 'Amos', Oba: 'Obadiah',
  Jon: 'Jonah', Mic: 'Micah', Nam: 'Nahum', Hab: 'Habakkuk', Zep: 'Zephaniah', Hag: 'Haggai', Zec: 'Zechariah', Mal: 'Malachi' };
const src = fs.readFileSync(process.argv[2], 'utf8');
const recs = src.split(/\n\$=+ */).slice(1).filter(r => /^(PERSON\(s\)|PLACE\+PERSON)/.test(r));
const persons = [], byKey = new Map();
for (const r of recs) {
  const lines = r.split('\n'), head = (lines[1] || '').split('\t');
  const key = (head[0] || '').split('=')[0].trim(); if (!key) continue;
  const named = [];
  for (const l of lines) {
    if (!/^– (Named|Name combined|Spelled|Spelled combined|Aramaic|Aramaic combined|Mentioned)\b/.test(l)) continue; // keine Gruppen (das Volk Israel u. Ä.), kein Griechisch
    const f = l.split('\t'), m = /^(H\d+[A-Za-z]?)«H?(\d+)[A-Za-z]?=(.+)$/.exec((f[2] || '').trim());
    if (!m) continue;
    const refs = [];
    for (const x of f.slice(4).join(';').split(/;\s*/)) {
      const q = /^(\w+)\.(\d+)\.(\d+)/.exec(x.trim()); if (!q || !BK[q[1]]) continue;
      for (const [c, v] of V.verse(BK[q[1]], +q[2], +q[3], 'eng', 'heb')) refs.push(BK[q[1]] + '|' + c + ':' + v);
    }
    named.push({ letter: (/[A-Za-z]$/.exec(m[1]) || [''])[0].toLowerCase(), strong: m[2].replace(/^0+/, ''), he: m[3].trim().replace(/[\u0591-\u05AF]/g, ''), name: (f[3] || '').split(/\s*=|,/)[0].trim(), refs });
  }
  const allRefs = named.flatMap(n => n.refs); if (!allRefs.length) continue; // nur Personen mit Stellen im Tanach
  const rel = s => (s || '').replace(/\+/g, ',').split(',').map(x => x.trim()).filter(x => /@/.test(x) && !/^Unnamed/.test(x));
  byKey.set(key, persons.length);
  persons.push({ key, he: named[0].he, strong: named[0].strong, sex: /\bFemale\b/.test(head.slice(8).join(' ')) ? 'F' : /\bMale\b/.test(head.slice(8).join(' ')) ? 'M' : '',
    parents: rel(head[2]), siblings: rel(head[3]), partners: rel(head[4]), offspring: rel(head[5]), named });
}
// Verwandte: Schlüssel -> Index; Zusätze (a) Vorfahr, (d) Volk stammt ab, (f) Gründer, (?) unsicher
const link = x => { const flag = (/\((a|d|f|\?)\)\s*$/.exec(x) || [])[1] || ''; const i = byKey.get(x.replace(/\s*\([adf?]\)\s*$/, '').trim()); return i == null ? null : flag ? [i, flag] : i; };
const out = { source: 'STEPBible TIPNR (CC BY 4.0)', p: [], r: {} };
for (const p of persons) {
  const L = a => a.map(link).filter(x => x != null);
  // Namensformen: [hebräisch, Name (ESV), Strong, Buchstabe der eindeutigen Strong-Nummer (H3837A -> a)]; die erste ist die häufigste
  const forms = []; for (const n of [...p.named].sort((a, b) => b.refs.length - a.refs.length)) if (!forms.some(f => f[0] === n.he)) forms.push([n.he, n.name, +n.strong, n.letter]);
  out.p.push([forms, p.sex, L(p.parents), L(p.siblings), L(p.partners), L(p.offspring), new Set(p.named.flatMap(x => x.refs)).size]);
}
persons.forEach((p, i) => { for (const n of p.named) for (const ref of n.refs) { const [b, cv] = ref.split('|'); const a = ((out.r[b] ||= {})[cv] ||= []); if (!a.some(x => x[0] === +n.strong && x[1] === i)) a.push([+n.strong, i]); } });
require('./korrektur.cjs').korrigiere(out);
const text = 'window.TIPNR=' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(__dirname, '../../tipnr-data.js'), text);
console.log(persons.length + ' Personen mit Stellen im Tanach, ' + Object.values(out.r).reduce((n, b) => n + Object.keys(b).length, 0) + ' Verse, ' + Math.round(text.length / 1024) + ' KB');
