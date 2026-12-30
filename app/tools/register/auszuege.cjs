'use strict';
// Kurze Auszüge aus Encyclopaedia Judaica, Jüdischem Lexikon und Hamburger für die Themenseiten -> register-auszuege.js
// Aufruf (nach themen.cjs): node tools/register/auszuege.cjs
// Fertig gerechnet, damit die Webfassung für eine Themenseite nicht drei Wörterbücher laden muss. Geschützte Artikel stehen im Wörterbuch ohnehin ohne Text; Artikel mit ungeklärter Schutzfrist tragen am Ende eine 1, die Webfassung lässt sie weg (build-web-safran.cjs).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), APP = path.join(__dirname, '../..');
const DICT = { e: '0a08d56b8c91', j: '4c0e72b934f4', 1: '400f4b85d271', 2: '81da38b78f57', 3: 'f8c81259efeb' };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const plain = h => h.replace(/<span class="ejr">.*?<\/span>/g, ' ').replace(/<sup class="dfn">.*?<\/sup>/g, '').replace(/<span class="dnote">.*?<\/span>(?=[^<]|<(?!\/a))/g, '').replace(/<[^>]+>/g, '').replace(/&(#?\w+);/g, (m, x) => ENT[x] || m).replace(/[\u200e\u200f]/g, '').replace(/\*(?=[\p{L}„])/gu, '').replace(/\s+/g, ' ').trim();
const FREMD = /\bN\. ?T\b|Neue[ns]? Testament|Jesus|Christus|Evangeli|Paulus|\b(?:Matth|Mark|Luk|Joh|Röm|Kor|Gal|Hebr)\. ?\d/;
// höchstens max Zeichen, möglichst am Satzende
function kurz(s, max = 330) {
  if (s.length <= max) return s;
  let end = 0; for (const m of s.slice(0, max + 1).matchAll(/([\p{Ll})“]+)[.!?] (?=[A-ZÄÖÜ„])/gu)) if (m[1].length > 3 && !/^(?:urspr|bibl|talm|hebr|griech|aram|arab|israel|palästin|babyl|rabb|jüd|christl|spez|insbes|nachbibl|gegenw|mittelalterl|bzw|entspr|wörtl|kabb|eigentl|ägypt|wahrsch|gewöhnl|relig|mosaisch|homilet|halach|agad)$/.test(m[1])) end = m.index + m[0].length - 1;
  return end >= 130 ? s.slice(0, end) : s.slice(0, s.lastIndexOf(' ', max)).replace(/[,;:(„–-]+$/, '') + ' …';
}
function auszug(html) {
  for (const m of html.matchAll(/<div class="dl(?: ejp)?"[^>]*>(.*?)<\/div>/gs)) {
    const s = kurz(plain(m[1])); if (s.length < 60 || FREMD.test(s) || (s.length < 200 && /^[^.]{0,60}(?:\.,?|,)? (?:s\.|siehe:?) /.test(s))) continue; // auch keine bloßen Verweise („Hölle s. Gehinnom“)
    return s;
  }
  return '';
}
module.exports = { auszug, kurz, plain, DICT, FREMD };
if (require.main === module) {
  global.window = {}; for (const f of ['register-data', 'register-themen']) require(path.join(APP, f + '.js'));
  const { REGISTER: R, REGISTER_THEMEN: T } = window, id = new Map(R.map(n => [n[0], n])), D = {}, H = {}; for (const [k, d] of Object.entries(DICT)) { const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP, 'bundled/dict', d + '.json.gz')))); D[k] = j.html; H[k] = j.heads.map(h => [].concat(h)); }
  const out = {}, need = [...new Set(T.flatMap(t => [t[4], ...(t[6] || [])]).filter(Boolean))].sort(); let n = 0;
  for (const x of need) {
    const o = id.get(x)[3], l = [];
    for (const [w, k] of [...(o.j || []).slice(0, 1).map(a => ['j', a[0]]), ...(o.e || []).slice(0, 1).map(k => ['e', k]), ...(o.h || []).slice(0, 1).map(a => [String(a[0]), a[1]])]) { const s = auszug(D[w][k] || ''); if (s) { l.push([w, k, s, ...(/data-ej="u"/.test(D[w][k]) ? [1] : [])]); n++; } }
    if (l.length) out[x] = l;
  }
  // Artikel ohne Registereintrag: unter „t:Thema“, mit Stichwort
  for (const z of fs.readFileSync(path.join(__dirname, 'themen-siehe.txt'), 'utf8').split('\n')) {
    const m = /^([^#].*?)\+([je123]\/.*)$/.exec(z); if (!m) continue; const l = [];
    for (const a of m[2].split(',')) { const [w, k] = a.split('/'), s = auszug(D[w][+k] || ''); if (!s) { console.log('ohne Text:', z, a); continue; } l.push([w, +k, s, /data-ej="u"/.test(D[w][+k]) ? 1 : 0, H[w][+k][0].replace(/\.$/, '')]); n++; }
    if (l.length) out['t:' + m[1]] = l;
  }
  fs.writeFileSync(path.join(APP, 'register-auszuege.js'), '// Auszüge aus Encyclopaedia Judaica (e), Jüdischem Lexikon (j) und Hamburger (1–3) für die Themenseiten (tools/register/auszuege.cjs): Eintrag → [[Werk, Artikel, Text]]\nwindow.REGISTER_AUSZUEGE={\n' + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n};\n');
  console.log(need.length, 'Einträge,', Object.keys(out).length, 'mit Auszug,', n, 'Auszüge');
}
