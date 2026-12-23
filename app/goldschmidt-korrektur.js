// Goldschmidts Bavli auf Sefaria (Fassung „Talmud Bavli. German trans. by Lazarus Goldschmidt, 1929 [de]“): Lesefehler der
// Texterkennung nach dem gedruckten Buch (Jüdischer Verlag, Berlin 1929–1936) berichtigen. Die Datei goldschmidt-korrekturen.json
// nennt je Abschnitt die Prüfsumme des alten Textes und die Änderungen [Stelle, Länge, neuer Text]. Ein Abschnitt, dessen Text
// nicht genau dem alten entspricht (schon berichtigt oder auf Sefaria geändert), bleibt, wie er ist.
'use strict';
const fs = require('fs/promises');
const path = require('path');

const VERSION = /^Talmud Bavli\. German trans\. by Lazarus Goldschmidt/;
let data = null;
const load = () => data || (data = fs.readFile(path.join(__dirname, 'goldschmidt-korrekturen.json'), 'utf8').then(JSON.parse).catch(err => { data = null; throw err; }));

const applies = e => !!e && !e.own && VERSION.test(String(e.versionTitle || '')) && (e.categories || []).includes('Bavli');

function checksum(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** Text eines Traktats (Seiten → Abschnitte) an Ort und Stelle berichtigen; Rückgabe: Zahl der geänderten Abschnitte. */
function applyTo(text, fixes) {
  let n = 0;
  for (const [ref, [sum, ...changes]] of Object.entries(fixes || {})) {
    const [, leaf, side, line] = /^(\d+)([ab]):(\d+)$/.exec(ref), page = text[(leaf - 1) * 2 + (side === 'b' ? 1 : 0)];
    const old = Array.isArray(page) ? page[line - 1] : null;
    if (typeof old !== 'string' || checksum(old) !== sum) continue;
    let s = old;
    for (const [at, length, put] of [...changes].reverse()) s = s.slice(0, at) + put + s.slice(at + length);
    page[line - 1] = s; n++;
  }
  return n;
}

/** Heruntergeladene Datei (Buffer) berichtigen; unverändert zurück, wenn nichts zu tun ist. */
async function correct(entry, buffer) {
  if (!applies(entry)) return buffer;
  const doc = JSON.parse(buffer.toString('utf8')), { texte } = await load();
  return Array.isArray(doc.text) && applyTo(doc.text, texte[entry.title]) ? Buffer.from(JSON.stringify(doc)) : buffer;
}

/** Stand der Berichtigungen (steht im Bibliothekseintrag, damit jede Datei nur einmal bearbeitet wird). */
const stand = async () => (await load()).stand;

module.exports = { applies, applyTo, checksum, correct, stand };
