// Jeruschalmi: Blatt/Spalte der Druckausgabe -> Stelle in Guggenheimers Zählung (Sefaria „Jerusalem Talmud <Traktat> K:H:S“).
// Tabellen venice.json (Venedig 1523; Krotoschin 1866 übernimmt diese Blattzählung, Spalten a–d) und vilna.json (Wilna, Blatt a/b)
// stammen aus den „alt_structs“ der Sefaria-Indizes (api/v2/raw/index/Jerusalem_Talmud_<Traktat>), abgerufen am 30. 11. 2026.
// konkordanz.csv enthält dieselben Daten als Liste.
'use strict';
const fs = require('fs'), path = require('path');
const ED = {
  venice: JSON.parse(fs.readFileSync(path.join(__dirname, 'venice.json'), 'utf8')),
  vilna: JSON.parse(fs.readFileSync(path.join(__dirname, 'vilna.json'), 'utf8')),
};
const SUP = { 'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c', 'ᵈ': 'd' };
const ROM = { I: 1, V: 5, X: 10, L: 50 };
const rom = s => /^\d+$/.test(s) ? +s : [...s].reduce((n, c, i, a) => (ROM[c] < (ROM[a[i + 1]] || 0) ? n - ROM[c] : n + ROM[c]), 0);

// "Jerusalem Talmud Berakhot 1:1:2-4" -> { a: [1,1,2], b: [1,1,4] }
function span(ref) {
  const m = String(ref).match(/ (\d+):(\d+):(\d+)(?:-(?:(\d+):)?(?:(\d+):)?(\d+))?$/);
  if (!m) return null;
  const a = [+m[1], +m[2], +m[3]];
  let b = a;
  if (m[6]) b = m[4] && m[5] ? [+m[4], +m[5], +m[6]] : m[4] ? [a[0], +m[4], +m[6]] : [a[0], a[1], +m[6]];
  return { a, b };
}

// tractate: Sefaria-Titel ohne „Jerusalem Talmud “ (z. B. „Berakhot“); folio: „12a“ oder „12ᵃ“; chapter: Kapitel aus dem Zitat (Zahl oder römisch), optional.
// Ergebnis: genaue Stelle (Anfang der Spalte) oder null.
function lookup(tractate, folio, chapter, edition = 'venice') {
  const f = String(folio).replace(/[ᵃᵇᶜᵈ]/g, c => SUP[c]);
  const refs = ((ED[edition] || {})[tractate] || {})[f];
  if (!refs || !refs.length) return null;
  const ch = chapter ? rom(String(chapter)) : 0;
  if (ch) {
    for (const r of refs) {
      const s = span(r); if (!s) continue;
      if (s.a[0] === ch) return start(r);
      if (s.a[0] < ch && ch <= s.b[0]) return `Jerusalem Talmud ${tractate} ${ch}:1:1`; // Spalte beginnt im Kapitel davor
    }
    return null; // Kapitel passt nicht zur Spalte: lieber kein Link
  }
  return start(refs[0]);
}
const start = r => r.replace(/-[\d:]+$/, '');

module.exports = { lookup, span, rom, ED };
