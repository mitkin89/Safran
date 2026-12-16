// Jeruschalmi/Bavli: freie Grammatikbeschreibung → OSHB-Code. Gemeinsam für den Index-Bau (Node) und das Wort-Popup (Browser: window.TalmudDescribe).
(function () {
'use strict';
// Jeruschalmi: freie Grammatikbeschreibung („Hebr. · Verb · Qal · Perfekt · 3. Pers., m., Sg.“, „Aram. · Peʿal, Partizip m. Pl.“)
// → OSHB-Code (H/A + Segmente), damit Wortkarte und Suche dieselben Merkmale nutzen wie Tanach und Bavli.
// Was sich nicht sicher lesen lässt, bleibt leer (Grundform ist trotzdem suchbar).
const n = s => String(s || '').normalize('NFC').replace(/[ʿʻ‘’`´]/g, "'");
const STEM_H = [[/\bqal\b|grundstamm/i, 'q'], [/\bnif'?al\b/i, 'N'], [/\bnitpa'?el\b/i, 'D'], [/\bpi'?el\b/i, 'p'], [/\bpu'?al\b/i, 'P'], [/\bhif'?il\b/i, 'h'], [/\bhof'?al\b/i, 'H'], [/\bhitpa'?el\b/i, 't']];
const STEM_A = [[/\bpe'?al\b/i, 'q'], [/\bpe'?il\b/i, 'Q'], [/\bpa'?el\b/i, 'p'], [/\baf'?el\b|\baph'?el\b/i, 'a'], [/\bhaf'?el\b/i, 'h'], [/\b(?:it|et)pe'?el\b/i, 'i'], [/\b(?:it|et)pa'?al\b/i, 'P'], [/\bittaf'?al\b/i, 'w'], [/\bshaf'?el\b|\bschaf'?el\b/i, 'e']];
const ARAM_STEM = /\b(?:pe'?al|pe'?il|pa'?el|af'?el|aph'?el|(?:it|et)pe'?el|(?:it|et)pa'?al|ittaf'?al)\b/i;
function pgn(s) {
  const p = (s.match(/\b([123])\.(?:\s*Pers\.)?/) || [])[1] || '';
  const g = /m\.\s*\/\s*f\.|\bc\.|gemeinsam/.test(s) ? 'c' : /\bf\./.test(s) ? 'f' : /\bm\./.test(s) ? 'm' : '';
  const nm = /\bDu\.|Dual/.test(s) ? 'd' : /\bPl\.|Plural/.test(s) ? 'p' : /\bSg\.|Singular/.test(s) ? 's' : '';
  const st = /constructus|cstr/i.test(s) ? 'c' : /determiniert|bestimmt|emphat/i.test(s) ? 'd' : /absolut/i.test(s) ? 'a' : '';
  return { p, g, nm, st };
}
const x = v => v || 'x';
function suffix(s) { // Pronominal- oder Objektsuffix
  const m = s.match(/(?:Pronominalsuffix|Suffix|Objekt(?:suffix)?)\s*[·,:]?\s*([123]\.[^·+;]*)/);
  if (!m) return '';
  const f = pgn(m[1]); return 'Sp' + x(f.p) + x(f.g) + x(f.nm);
}
function main(s0, lang) {
  const s = s0.split(/\s*(?:\+\s*)?(?:mit\s+)?(?:Pronominalsuffix|Objektsuffix|Suffix)\b/)[0], f = pgn(s); // Merkmale des Hauptworts ohne die des Suffixes
  if (!s.trim()) return '';
  if (/\bVerb\b|Partizip|Perfekt|Imperfekt|Imperativ|Infinitiv|Jussiv|Kohortativ|wajjiqtol|wᵉqatal/i.test(s) && !/Partizip(?:ial)?form des Nomens/.test(s)) {
    const st = (lang === 'A' ? STEM_A : STEM_H).find(([re]) => re.test(s));
    const t = /passiv(?:es)? Partizip|Partizip passiv/i.test(s) ? 's' : /Partizip/i.test(s) ? 'r' : /Imperfekt consecutivum|wajjiqtol/i.test(s) ? 'w'
      : /Perfekt consecutivum|wᵉqatal/i.test(s) ? 'q' : /Imperfekt/i.test(s) ? 'i' : /Perfekt/i.test(s) ? 'p' : /Imperativ/i.test(s) ? 'v'
      : /Infinitiv(?:us)? absolutus/i.test(s) ? 'a' : /Infinitiv/i.test(s) ? 'c' : /Jussiv/i.test(s) ? 'j' : /Kohortativ/i.test(s) ? 'h' : '';
    if (!st && !t) return /\bVerb/.test(s) ? 'Vxx' : '';
    const head = 'V' + (st ? st[1] : 'x') + (t || 'x');
    if (t === 'r' || t === 's') return head + x(f.g) + x(f.nm) + x(f.st);
    if (t === 'a' || t === 'c') return head;
    return head + x(f.p) + x(f.g) + x(f.nm);
  }
  if (/Eigenname|Personenname|Ortsname|Titel oder Name|Name oder Titel|Gottesname|Werktitel/i.test(s)) return 'Np';
  if (/Gentilizium|Herkunftsbezeichnung/i.test(s)) return 'Ng' + x(f.g) + x(f.nm) + x(f.st);
  if (/Ordinalzahl/i.test(s)) return 'Ao' + x(f.g) + x(f.nm) + x(f.st);
  if (/Kardinalzahl|Zahlwort|Zahlzeichen/i.test(s)) return 'Ac' + x(f.g) + x(f.nm) + x(f.st);
  if (/Adjektiv/i.test(s) && !/substantiviert/i.test(s)) return 'Aa' + x(f.g) + x(f.nm) + x(f.st);
  if (/Nomen|Substantiv|Nominalform|Verwandtschaftsbezeichnung|substantiviert|Lehnwort|Titel\b/i.test(s)) return 'Nc' + x(f.g) + x(f.nm) + x(f.st);
  if (/Personalpronomen/i.test(s)) return 'Pp' + x(f.p) + x(f.g) + x(f.nm);
  if (/Demonstrativpronomen|Demonstrativ\b/i.test(s)) return 'Pd' + 'x' + x(f.g) + x(f.nm);
  if (/Interrogativpronomen|Fragepronomen/i.test(s)) return 'Pi';
  if (/Pronomen/i.test(s)) return 'P';
  if (/Akkusativzeichen|Objektzeichen/i.test(s)) return 'To';
  if (/Negation|Verbotspartikel|verneinte Existenzpartikel/i.test(s)) return 'Tn';
  if (/Fragewort|Fragepartikel|Frageadverb|Frageausdruck/i.test(s)) return 'Ti';
  if (/Interjektion/i.test(s)) return 'Tj';
  if (/Relativpartikel/i.test(s)) return 'Tr';
  if (/Präposition/i.test(s)) return 'R';
  if (/Konjunktion/i.test(s)) return 'C';
  if (/Adverb|Quantor/i.test(s)) return 'D';
  if (/Partikel/i.test(s)) return 'T';
  return '';
}
// Vorsilben vor dem Hauptwort: „Präposition + Nomen“, „ב + Substantiv“, „Artikel + Nomen“, „Konjunktion ו + Verb“, „ד + …“
const PFX = [[/^(?:Konjunktion\s*)?ו[־-]?$|^Konjunktion$/, 'C'], [/^(?:Präposition\s*)?[בלכמ][־-]?$|^Präposition(?: [בלכמ])?$|^מן$/, 'R'], [/^(?:Artikel\s*)?ה[־-]?$|^Artikel$/, 'Td'], [/^(?:Relativpartikel\s*)?[שד][־-]?$|^Relativpartikel(?: [שד])?$|^של[־-]?$/, 'Tr']];
function toCode(desc) {
  let s = n(desc).trim(); if (!s) return '';
  const lang = /\bAram\./.test(s) || ARAM_STEM.test(s) ? 'A' : 'H';
  s = s.replace(/\b(?:Hebr|Aram)\.\s*·?\s*/g, '').trim();
  const parts = s.split(/\s*\+\s*/), segs = [];
  while (parts.length > 1) { const p = parts[0].replace(/·/g, ' ').trim(), hit = PFX.find(([re]) => re.test(p)); if (!hit) break; segs.push(hit[1]); parts.shift(); }
  const rest = parts.join(' + '), m = main(rest, lang), sf = suffix(rest);
  if (m) segs.push(m);
  else if (/^(?:Präposition\s+mit\s+)?(?:Pronominalsuffix|Suffix)\b/.test(rest.trim()) && sf) { if (!segs.length) segs.push('R'); } // „Präposition + Suffix“ (לו, בה)
  else return '';
  if (sf) segs.push(sf);
  return lang + segs.join('/');
}
if (typeof module !== 'undefined' && module.exports) module.exports = { toCode }; else window.TalmudDescribe = { toCode };
})();
