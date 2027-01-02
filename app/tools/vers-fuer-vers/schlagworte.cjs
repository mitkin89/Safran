'use strict';
// Schlagworte zu „Urim“: je Absatz/Stichpunkt 0–3 Themen, gespeichert in schlagworte/<Buch>_<Kapitel>.tsv (Kennung des Textes <TAB> Kürzel).
//   node tools/vers-fuer-vers/schlagworte.cjs                     baut schlagworte-<Buch>.js (je Buch eine Datei, damit das Handy nur das offene Buch lädt)
//   node tools/vers-fuer-vers/schlagworte.cjs einheiten Numbers 21  gibt die nummerierten Einheiten zum Verschlagworten aus
//   node tools/vers-fuer-vers/schlagworte.cjs uebernehmen Numbers 21 <datei>  übernimmt „Nummer <TAB> Kürzel,Kürzel“
// Ändert sich ein Absatz, passt seine Kennung nicht mehr; der Aufruf nennt solche Einheiten, sie müssen neu verschlagwortet werden.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const HERE = __dirname, ROOT = path.join(HERE, '..', '..'), DIR = path.join(HERE, 'schlagworte');
const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel'];
const TAGS = [['arch', 'Archäologie'], ['hist', 'Geschichte und Datierung'], ['orient', 'Alter Orient'], ['ort', 'Orte und Geografie'], ['sprache', 'Sprache und Wortsinn'],
  ['aufbau', 'Aufbau und Stil'], ['halacha', 'Halacha'], ['midrasch', 'Midrasch und frühe Auslegung'], ['ethik', 'Glaube und Ethik'], ['wunder', 'Wunder, Magie und Natur'],
  ['prophetie', 'Prophetie und Zukunft'], ['krieg', 'Land, Krieg und Frieden'], ['kult', 'Heiligtum und Opfer'], ['person', 'Personen'], ['text', 'Textvarianten und Schreibweise'], ['tradition', 'Verteidigung der Tradition'],
  ['antwort', 'Antwort an Andersgläubige und Kritiker'], ['frage', 'Gute Diskussionsfrage']];
// Ausleger werden am Namen erkannt. „Alter“ (Robert Alter) nur ohne Artikel davor, sonst ist das Lebensalter gemeint.
const NAMES = [['Daʿat Mikra', /Daʿat Mikra/], ['Milgrom', /Milgrom/], ['Tigay', /Tigay/], ['Luzzatto', /Luzzatto/], ['Hoffmann', /Hoffmann/], ['Cassuto', /Cassuto/], ['Sarna', /Sarna(?!i)/],
  ['Alter', /(?<!\b(?:[Dd]as|[Dd]em|[Dd]es|[Vv]om|[Ii]m|[Hh]ohe[sm]?|ins|[Ee]in|[Ii]hr|[Ss]ein|[Ii]hrem|[Ss]einem|[Hh]ohes) )\bAlter\b(?! von| der)/], ['Propp', /Propp/], ['Kitchen', /Kitchen/], ['Sergi', /Sergi/], ['Grumet', /Grumet/], ['Wenham', /Wenham/], ['Hamilton', /Hamilton/], ['Mathews', /Mathews/], ['Leibtag', /Leibtag/], ['Hattin', /Hattin/], ['Bazak', /Bazak/], ['Alex Israel', /Alex Israel/], ['Helfgot', /Helfgot/], ['Cogan', /Cogan/], ['McKenzie', /McKenzie/], ['Shulman', /Shulman/], ['Dozeman', /Dozeman/], ['Sasson', /Sasson/], ['Smith und Bloch-Smith', /Bloch-Smith/], ['Olam ha-Tanach', /Olam ha-Tanach/],
  ['Beuken', /Beuken/], ['Berges', /(?<!(?:[Dd]es|[Ee]ines|[Dd]ieses|[Jj]enes|[Ss]eines|\p{Ll}en) )\bBerges\b/u], ['Blenkinsopp', /Blenkinsopp/], ['Oswalt', /Oswalt/], ['Berman', /Berman/], ['Sacks', /Sacks/], ['Bellinger und Farmer', /Bellinger/], ['Janowski und Stuhlmacher', /Janowski|Hermisson/], ['Lundbom', /Lundbom/], ['Isaak aus Troki', /aus Troki|Chisuk Emuna/], ['Maier', /\bMaier\b/], ['Lau und Bin-Nun', /Bin-Nun/], ['Lau', /\bLaus?\b(?! und (?:Y\. )?Bin-Nun)/],
  ['Raschi', /Raschis?(?!\p{L})/u], ['Ramban', /Ramban/], ['Ibn Esra', /Ibn Esra/], ['Raschbam', /Raschbam/], ['Sforno', /Sforno/], ['Netziv', /Netziv/], ['Bechor Schor', /Bechor Schor/],
  ['Chiskuni', /Chiskuni/], ['Radak', /Radak/], ['Abarbanel', /Abarbanel/], ['Ralbag', /Ralbag/], ['Malbim', /Malbim/], ['Maimonides', /Maimonides/], ['Onkelos', /Onkelos/], ['Josephus', /Josephus/], ['Philo', /\bPhilo\b/], ['Greenberg', /Greenberg/], ['Cook', /\bCook\b/]];
const id = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s).replace(/([\u0590-\u05FF])(?=[,;:.]? ?\d)/g, '$1\u200e').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const slug = b => b.replace(/ /g, '_'); // „I Samuel“ → I_Samuel in Datei- und Ordnernamen
const file = (b, c) => path.join(HERE, slug(b), `${slug(b)}_${String(c).padStart(2, '0')}.md`), tsv = (b, c) => path.join(DIR, `${slug(b)}_${String(c).padStart(2, '0')}.tsv`);

// Verse eines Kapitels: [{ v: '21', first, last, head, u: [{ l: 0 Absatz | 1 Stichpunkt | 2 Unterpunkt, t }] }]
function chapter(b, c) {
  const out = []; let cur = null;
  for (const l of fs.readFileSync(file(b, c), 'utf8').split('\n')) {
    if (!l.trim() || l.startsWith('# ') || l.startsWith('Grundlage:')) continue;
    const m = l.match(/^\*\*(\d+b?(?:\s?[–-]\s?\d+)?(?:, \d+(?:\s?[–-]\s?\d+)?)*) (.+)\*\*\s*$/);
    if (m) { const n = m[1].match(/\d+/g).map(Number); out.push(cur = { v: m[1], first: n[0], last: Math.max(...n), head: m[2], u: [] }); continue; }
    if (!cur) out.push(cur = { v: '', first: 0, last: 0, head: '', u: [] });
    const p = l.match(/^(\s*)[-*] (.+)$/); cur.u.push({ l: p ? (p[1] ? 2 : 1) : 0, t: p ? p[2].trim() : l.trim() });
  }
  return out;
}
function readTags(b, c) {
  const m = new Map(); if (!fs.existsSync(tsv(b, c))) return null;
  for (const l of fs.readFileSync(tsv(b, c), 'utf8').split('\n')) { if (!l) continue; const [k, g] = l.split('\t'); m.set(k, g ? g.split(',') : []); }
  return m;
}
function build() {
  const keys = TAGS.map(t => t[0]), data = { tags: TAGS, names: NAMES.map(n => n[0]), books: {} }, missing = [];
  for (const b of BOOKS) for (let c = 1; fs.existsSync(file(b, c)); c++) {
    const g = readTags(b, c); if (!g) continue;
    (data.books[b] ||= {})[c] = chapter(b, c).map(x => [x.v, x.first, x.last, inline(x.head), x.u.map(u => {
      if (!g.has(id(u.t))) missing.push(`${b} ${c},${x.v}: ${u.t.slice(0, 60)}`);
      return [u.l, inline(u.t), (g.get(id(u.t)) || []).map(k => { const i = keys.indexOf(k); if (i < 0) throw Error('Unbekanntes Schlagwort: ' + k); return i; }), NAMES.flatMap((n, i) => n[1].test(u.t) ? [i] : [])];
    })]);
  }
  const files = {}; for (const b of Object.keys(data.books)) files[`schlagworte-${slug(b)}.js`] = `// Erzeugt von tools/vers-fuer-vers/schlagworte.cjs – nicht von Hand ändern\n(window.VFV_TAGS ||= ${JSON.stringify({ tags: data.tags, names: data.names, books: {} })}).books${/ /.test(b) ? `['${b}']` : '.' + b} = ${JSON.stringify(data.books[b])};\n`;
  return { files, missing };
}
if (require.main === module) {
  const [cmd, b, c, f] = process.argv.slice(2);
  if (cmd === 'einheiten') { let n = 0; for (const x of chapter(b, +c)) { if (x.v) console.log(`K\t${x.v}\t-\t${x.head}`); for (const u of x.u) console.log(`${++n}\t${x.v || 'Einleitung'}\t${u.l}\t${u.t}`); } }
  else if (cmd === 'uebernehmen') {
    const us = chapter(b, +c).flatMap(x => x.u), got = new Map(fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => l.split('\t')).map(a => [+a[0], (a[1] || '').split(',').map(s => s.trim()).filter(Boolean)]));
    const bad = us.map((_, i) => i + 1).filter(i => !got.has(i)); if (bad.length) throw Error(`${b} ${c}: ohne Zeile: ${bad.join(', ')}`);
    for (const g of got.values()) for (const k of g) if (!TAGS.some(t => t[0] === k)) throw Error(`${b} ${c}: unbekannt: ${k}`);
    fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(tsv(b, c), us.map((u, i) => id(u.t) + '\t' + got.get(i + 1).join(',')).join('\n') + '\n');
  } else { const r = build(); for (const [n, s] of Object.entries(r.files)) { fs.writeFileSync(path.join(ROOT, n), s); console.log(n + ':', Math.round(s.length / 1024), 'KB'); } if (r.missing.length) console.log('Ohne Schlagwort-Eintrag (Text geändert?):\n' + r.missing.join('\n')); }
}
module.exports = { build, chapter, slug, TAGS, BOOKS };
