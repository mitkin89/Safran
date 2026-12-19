'use strict';
// Baut ../../abarbanel-de-data.js aus questions.json und den beiden Übersetzungen (Kurz- und Vollfassung).
// Aufruf: node build_de.cjs
// Ein Abschnitt = alle Fragen mit demselben Anfangsvers; er reicht bis vor den nächsten Abschnittsanfang im selben Buch.
const fs = require('fs'), path = require('path');
const Q = require('./questions.json');
const tsv = f => new Map(fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').filter(Boolean).map(l => { const i = l.indexOf('\t'); return [l.slice(0, i), l.slice(i + 1)]; }));
const KURZ = tsv('questions-de-kurz.tsv'), VOLL = tsv('questions-de-voll.tsv');
// Kurzantworten (Abarbanels eigene Auflösung, 1–2 Sätze) – noch nicht für alle Fragen vorhanden; fehlt eine, hat die Frage nur vier Felder.
const ANTW = fs.existsSync(path.join(__dirname, 'answers-de-kurz.tsv')) ? tsv('answers-de-kurz.tsv') : new Map();
const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings',
  'Isaiah', 'Jeremiah', 'Ezekiel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'];
const secs = new Map();
let skipped = 0;
for (const q of Q) {
  const kurz = KURZ.get(q.id), voll = VOLL.get(q.id);
  if (!voll) { skipped++; continue; } // als „keine Frage“ markierte Einträge haben keine Vollfassung
  const key = q.book + ' ' + q.chapter + ':' + q.verse;
  if (!secs.has(key)) secs.set(key, { book: q.book, c: q.chapter, v: q.verse, ed: q.edition === 'Warsaw 1862' ? 0 : 1, ref: q.ref.replace(/:\d+$/, ''), qs: [] });
  const row = [q.n, q.kind === 'safek' ? 1 : 0, kurz || '', voll]; if (ANTW.get(q.id)) row.push(ANTW.get(q.id));
  secs.get(key).qs.push(row);
}
const list = [...secs.values()].sort((a, b) => BOOKS.indexOf(a.book) - BOOKS.indexOf(b.book) || a.c - b.c || a.v - b.v);
const unknown = list.filter(s => !BOOKS.includes(s.book)).map(s => s.book);
if (unknown.length) throw new Error('Unbekannte Bücher: ' + [...new Set(unknown)].join(', '));
const out = list.map((s, i) => {
  const n = list[i + 1] && list[i + 1].book === s.book ? list[i + 1] : null;
  const end = !n ? [999, 999] : n.v > 1 ? [n.c, n.v - 1] : n.c > s.c ? [n.c - 1, 999] : [s.c, s.v];
  return [s.book, s.c, s.v, end[0], end[1], s.ed, s.ref, s.qs];
});
const js = '// Abarbanels Fragen zu Tora und Propheten, deutsch (Kurz- und Vollfassung); erzeugt von tools/abarbanel/build_de.cjs – nicht von Hand ändern.\n'
  + '// Abschnitt: [Buch, Kapitel, Vers, bis Kapitel, bis Vers, Ausgabe (0 = Warschau 1862, 1 = Tel Aviv 1960), Sefaria-Stelle, [[Nr., Art (0 = Frage, 1 = Zweifel), kurz, voll, Kurzantwort (falls vorhanden)], …]]\n'
  + 'window.ABARBANEL_DE=' + JSON.stringify({ editions: ['Warschau 1862', 'Tel Aviv 1960'], s: out }) + ';\n';
fs.writeFileSync(path.join(__dirname, '../../abarbanel-de-data.js'), js);
console.log(out.length + ' Abschnitte, ' + out.reduce((n, s) => n + s[7].length, 0) + ' Fragen, ' + out.reduce((n, s) => n + s[7].filter(q => q[4]).length, 0) + ' mit Antwort, ' + skipped + ' übersprungen, ' + Math.round(js.length / 1024) + ' KB');
