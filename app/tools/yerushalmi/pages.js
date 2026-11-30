// Erzeugt yerushalmi-pages.js (App-Wurzel): Blatt/Spalte der Ausgabe Venedig = Krotoschin -> Anfang der Spalte in Guggenheimers Zählung.
// Format je Traktat: { "Blatt+Spalte": "K:H:S" } (bei Kapitelwechsel in der Spalte mehrere, durch Leerzeichen getrennt). Aufruf: node tools/yerushalmi/pages.js
'use strict';
const fs = require('fs'), path = require('path');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'venice.json'), 'utf8'));
const D = {};
for (const [t, cols] of Object.entries(V)) {
  D[t] = {};
  for (const [f, refs] of Object.entries(cols)) D[t][f] = refs.map(r => r.replace(/^Jerusalem Talmud .+? (\d+:\d+:\d+).*$/, '$1')).join(' ');
}
const out = '// erzeugt von tools/yerushalmi/pages.js – Jeruschalmi: Blatt/Spalte der Ausgabe Venedig (= Krotoschin) -> Anfang der Spalte in Guggenheimers Zählung (Sefaria)\n'
  + '(function () { const D = ' + JSON.stringify(D) + ';\n'
  + "if (typeof module !== 'undefined' && module.exports) module.exports = D; else window.YerushalmiPages = D; })();\n";
fs.writeFileSync(path.join(__dirname, '..', '..', 'yerushalmi-pages.js'), out);
console.log('yerushalmi-pages.js', out.length);
