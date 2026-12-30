'use strict';
// Geschützte Artikel der Encyclopaedia Judaica und des Jüdischen Lexikons: Auszug aus einem freien Artikel über dieselbe Person oder Sache -> register-ersatz.js
// Aufruf (nach build.py): node tools/register/ersatz.cjs   Zuordnung nur über das Register; Auszug, Kürzung und Filter wie bei den Themenseiten (auszuege.cjs)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), APP = path.join(__dirname, '../..'), { auszug, DICT } = require('./auszuege.cjs');
global.window = {}; require(path.join(APP, 'register-data.js'));
const D = {}, H = {}; for (const [k, d] of Object.entries(DICT)) { const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP, 'bundled/dict', d + '.json.gz')))); D[k] = j.html; H[k] = j.heads; }
// ohne Text (geschützt) oder mit ungeklärter Schutzfrist (dann fehlt der Text nur in der Webfassung)
const leer = h => /class="dl ejg"/.test(h) && !/class="dl ejp"/.test(h), offen = h => /data-ej="u"/.test(h);
// Artikel, die mehrere Namensträger zählen („Rosenthal: 1. …, 2. …“), taugen nicht als Ersatz: der Anfang meint vielleicht einen anderen
const mehrere = h => /class="dl[^"]*">\s*(?:<[^>]+>)*\s*2\.\s*<b>/.test(h);
// Namen, die in der Judaica oder im Lexikon mehrere Artikel haben: nur von Hand geprüfte (Artikel derselben Person)
const name = h => h.replace(/\([^)]*\)/g, '').replace(/ [IVX]+\.?$/, '').trim(), zahl = {}; for (const w of Object.keys(H)) { zahl[w] = {}; for (const h of H[w]) { const k = name(h[0]); zahl[w][k] = (zahl[w][k] || 0) + 1; } }
const GEPRUEFT = new Set('e172 e394 e403 e2477 e2578 e3216 e3558 e4003 e4505 e4592 e6281 e6666 e6691 e6698 e7372 e7427 e7543 e7546 e7577 e7680 e8728 e8729 e11375 e12293 e13025 e13408 e14063 j2106 j2852'.split(' '));
// nach Durchsicht weggelassen: anderer Namensträger, anderer Ort, bloßer Verweis
const FALSCH = new Set('e340 e1593 e2468 e2991 e6734 e11690 e12097 e12968 e13203 e13312 j6833 j8700 j9109 j9883 j10277'.split(' '));
const out = {}; let n = 0;
for (const R of window.REGISTER) {
  const o = R[3], all = [...(o.j || []).map(a => ['j', a[0]]), ...(o.e || []).map(k => ['e', k]), ...(o.h || []).map(a => [String(a[0]), a[1]])];
  for (const [w, k] of all) {
    if (w !== 'e' && w !== 'j') continue; const h = D[w][k]; if (!leer(h) && !offen(h) || w === 'j' && mehrere(h) || (zahl.e[name(H[w][k][0])] || 0) > 1 && !GEPRUEFT.has(w + k) || FALSCH.has(w + k)) continue;
    const l = []; for (const [w2, k2] of all) { if (w2 === w || l.length > 1) continue; const g = D[w2][k2]; if (mehrere(g)) continue; const s = auszug(g); if (s) l.push([w2, k2, s, offen(g) ? 1 : 0, H[w2][k2][0].replace(/\.$/, '')]); }
    if (l.length) { out[DICT[w] + ':' + k] = l; if (leer(h)) n++; }
  }
}
fs.writeFileSync(path.join(APP, 'register-ersatz.js'), '// Auszüge für geschützte Artikel (tools/register/ersatz.cjs): Wörterbuch:Artikel → [[Werk, Artikel, Text, Schutzfrist ungeklärt, Stichwort]]\nwindow.REGISTER_ERSATZ={\n' + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n};\n');
console.log(Object.keys(out).length, 'Artikel mit Ersatz, davon ganz geschützt', n);
