// Krauss, Talmudische Archäologie: Jeruschalmi-Zitate verlinken, die autoref.js allein nicht erkennt, weil Kapitel oder Traktat fehlen:
// „jBerakh 5ᵃ“ (Traktat und Blatt), „j 11ᶜ₂“, „j 17,1, 16ª₅“, „j 7, 10ᵃ“ (Traktat aus der vorangehenden Angabe derselben Zelle).
// Blatt/Spalte = Krotoschin (= Venedig) -> Guggenheimer-Stelle über yer.js. Schreibt die Links als <a class="aref"> in den Text.
// Aufruf: node tools/yerushalmi/krauss_ta.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const Y = require('./yer.js'), A = require('../../autoref.js');
const ROOT = path.join(__dirname, '..', '..');
const DIR = path.join(ROOT, 'bundled', 'own', 'Talmudische Archäologie', 'de');
const FILE = path.join(DIR, fs.readdirSync(DIR).find(f => f.endsWith('.json')));
const RN = A.RN; // Traktat-Kürzel (Gruppe)
const COL = '([ᵃᵇᶜᵈª])';
// Zitate ohne Kapitel bzw. ohne Traktat (nach Länge geordnet: längste Form zuerst)
const CIT = new RegExp(
  `(?<![\\p{L}\\d])j(?:${RN})?\\.?\\s*(?:(\\d{1,2})\\s*,\\s*(\\d{1,2})\\s*,\\s*(\\d{1,3})\\s*${COL}|(\\d{1,2})\\s*,\\s*(\\d{1,3})\\s*${COL}|(\\d{1,3})\\s*${COL})(?![\\p{L}])`, 'gu');
const MENT = new RegExp(`(?<![\\p{L}\\d])[bjMT]?${RN}\\.?(?=\\s*\\d)`, 'gu');
const st = { traktatImZitat: 0, traktatAusKontext: 0, ohneTraktat: 0, keineStelle: 0 };

function linkCell(cell) {
  if (!cell || !cell.includes('j')) return cell;
  const parts = cell.split(/(<a\b[^>]*>.*?<\/a>|<[^>]+>)/s);
  let last = null, pos = 0;
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i];
    if (i % 2) { // Tag oder vorhandener Link: Traktat aus vorhandenen Jeruschalmi-/Talmud-Links mitnehmen
      const mk = seg.match(/^<a class="mask" data-t="([^"]+)"/);
      const t = mk && A.tractate(mk[1]);
      const m = !mk && seg.match(/data-sref="(?:Jerusalem Talmud |Mishnah |Tosefta )?([A-Z][A-Za-z ]+?) [\d]/);
      if (t) last = { title: t.title, at: pos }; else if (m) last = { title: m[1], at: pos };
      pos += seg.length; continue;
    }
    // Ereignisse in Textreihenfolge: Erwähnungen und Zitate
    const ev = [];
    for (const m of seg.matchAll(MENT)) { const t = A.tractate(m[1]); if (t) ev.push({ at: m.index, kind: 'm', title: t.title, yer: t.yer }); }
    for (const m of seg.matchAll(CIT)) ev.push({ at: m.index, kind: 'c', m });
    ev.sort((a, b) => a.at - b.at || (a.kind === 'c' ? -1 : 1));
    let out = '', k = 0;
    for (const e of ev) {
      if (e.at < k) continue;
      if (e.kind === 'm') { last = { title: e.title, at: pos + e.at }; continue; }
      const m = e.m, g = m.slice(1);
      // g: [RN?, ch,h,fol,col | ch,fol,col | fol,col]
      const own = g[0] && A.tractate(g[0]);
      let title = own && own.yer ? own.title : null;
      if (!title && !g[0] && last && pos + m.index - last.at < 500) { title = last.title; st.traktatAusKontext++; } else if (title) st.traktatImZitat++;
      if (!title) { st.ohneTraktat++; continue; }
      let ref = null;
      if (g[1]) { ref = Y.lookup(title, g[3] + g[4], g[1]); const h = +g[2]; if (!ref || +ref.split(' ').pop().split(':')[1] !== h) ref = `Jerusalem Talmud ${title} ${+g[1]}:${h}`; }
      else if (g[5]) ref = Y.lookup(title, g[6] + g[7], g[5]);
      else if (g[8]) ref = Y.lookup(title, g[8] + g[9]);
      if (!ref) { st.keineStelle++; continue; }
      out += seg.slice(k, m.index) + `<a class="aref" data-sref="${ref}">${m[0]}</a>`; k = m.index + m[0].length;
      last = { title, at: pos + m.index };
    }
    parts[i] = out + seg.slice(k);
    pos += seg.length;
  }
  return parts.join('');
}
// autoref.js verlinkt „jSabb 7,10ᵃ“ selbst; die Formen mit Traktat und Kapitel werden hier nur maskiert (Kontext), nicht verlinkt
function walk(x) { return Array.isArray(x) ? x.map(walk) : typeof x === 'string' ? linkCellSafe(x) : x; }
function linkCellSafe(c) {
  // Zitate „jX K,…“ maskieren, damit nur die übrigen Formen verlinkt werden
  const masks = [];
  const masked = c.replace(new RegExp(`(?<![\\p{L}\\d])j${RN}\\.?\\s*\\d{1,2}\\s*,\\s*\\d{1,3}(?:\\s*[ᵃᵇᶜᵈª])?`, 'gu'), (m, tr) => { masks.push(m); return `<a class="mask" data-t="${tr}">${masks.length - 1}</a>`; });
  return linkCell(masked).replace(/<a class="mask" data-t="[^"]*">(\d+)<\/a>/g, (m, i) => masks[+i]);
}
const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
d.text = walk(d.text);
const out = JSON.stringify(d, null, 1);
fs.writeFileSync(FILE, out);
const mf = path.join(ROOT, 'bundled', 'manifest.json'), man = JSON.parse(fs.readFileSync(mf, 'utf8'));
const it = man.items.find(x => x.title === 'Talmudische Archäologie');
it.hash = crypto.createHash('sha1').update(Buffer.from(out, 'utf8')).digest('hex');
fs.writeFileSync(mf, JSON.stringify(man, null, 1) + '\n');
console.log(st);
