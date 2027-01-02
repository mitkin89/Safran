// Deutsche Kurzbedeutungen der Wortkarte nachschärfen – mit Beleg aus den wortgenau zugeordneten deutschen Bibelübersetzungen.
// oshb-lemmas.js hat deutsche Kurzbedeutungen, die maschinell aus der ersten englischen BDB-Bedeutung übersetzt sind; bei manchen Wörtern
// ist das nur die Grundbedeutung der Wurzel (אֱמוּנָה „firmness“ -> „Festigkeit“), die kein deutscher Übersetzer verwendet.
// Regel: Ersetzt wird nur, wenn (a) Zunz, Philippson und Breuer das Wort zusammen mindestens MIN-mal wiedergeben, (b) die maschinelle
// Kurzbedeutung unter ihren Wiedergaben (fast) nicht vorkommt und (c) eine Wiedergabe klar vorherrscht. Eigennamen bleiben unberührt.
// Ausgabe: lemma-de.js  { Strong: [häufigste Wiedergabe(n), Belege davon, Belege insgesamt] } – die Wortkarte zeigt sie NEBEN der Kurzbedeutung
// („meist übersetzt: Treue“), ersetzt nichts; die Wiedergaben stehen in der Schreibung der Übersetzer (z. B. „Theil“).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), MIN = 8, OLD_MAX = 0.03, TOP_MIN = 0.3;
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ['interlin-ren.js', 'oshb-lemmas.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
const R = ctx.window.INTERLIN_REN.tr, L = ctx.window.OSHB_LEMMAS, TR = ['Zunz', 'Philippson', 'Breuer'];
const norm = s => String(s).toLowerCase().replace(/ß/g, 'ss').replace(/[^a-zäöü]/g, '');
const out = {};
for (const [id, lem] of Object.entries(L)) {
  const [, en, de] = lem; if (!de || /^[A-Z]/.test(en)) continue;            // Eigennamen (englisch großgeschrieben) nicht anfassen
  const c = new Map(), by = new Map(), raw = new Set(); // Wiedergabe -> Belege gesamt / je Übersetzung; Grundformen, die auch wörtlich im Text stehen
  for (const t of TR) for (const g of (R[t][id] || [[]])[0] || []) { if (!Array.isArray(g) || typeof g[0] !== 'string') continue; const n = g.slice(1).reduce((a, y) => a + (y[1] || 0), 0); c.set(g[0], (c.get(g[0]) || 0) + n); if (g.slice(1).some(y => String(y[0]).toLowerCase().split(' ').pop() === g[0].toLowerCase())) raw.add(g[0]); if (n >= 3) by.set(g[0], (by.get(g[0]) || 0) + 1); }
  const all = [...c].sort((a, b) => b[1] - a[1]), total = all.reduce((a, x) => a + x[1], 0); if (total < MIN) continue;
  const old = de.split(/[,;]\s*/).map(norm).filter(Boolean);
  const oldN = all.filter(([w]) => old.some(o => norm(w) === o || norm(w).startsWith(o) || o.startsWith(norm(w)))).reduce((a, x) => a + x[1], 0);
  if (oldN / total > OLD_MAX) continue;                                       // die maschinelle Bedeutung wird von den Übersetzern benutzt
  const noun = /^[A-ZÄÖÜ]/.test(de), verb = !noun && /(en|ern|eln)$/.test(de.split(/\s/)[0]);
  // nur Grundformen, die mindestens zwei der drei Übersetzer je mindestens dreimal verwenden
  const ok = w => raw.has(w) && !/\s/.test(w) && w.length > 3 && (by.get(w) || 0) >= 2 && (noun ? /^[A-ZÄÖÜ]/.test(w) : /^[a-zäöü]/.test(w)) && (!verb || (/(en|ern|eln)$/.test(w) && !/^ge\w+(en|t)$/.test(w)));
  const fit = all.filter(([w]) => ok(w));
  if (!fit.length || fit[0][1] / total < TOP_MIN) continue;
  const pick = [fit[0]]; if (fit[1] && fit[1][1] >= fit[0][1] * 0.4) pick.push(fit[1]);
  out[id] = [pick.map(x => x[0]).join(', '), pick.reduce((a, x) => a + x[1], 0), total];
}
fs.writeFileSync(path.join(ROOT, 'lemma-de.js'), `// Erzeugt von tools/lexicon/build_lemma_de.cjs: häufigste Wiedergabe(n) eines hebräischen Lemmas bei Zunz, Philippson und Breuer
// (wortgenaue Zuordnung, interlin-ren.js) – nur für Wörter, deren maschinelle deutsche Kurzbedeutung (oshb-lemmas.js) dort (fast) nicht vorkommt.
// [Wiedergabe(n), Belege davon, Belege insgesamt]
window.LEMMA_DE=${JSON.stringify(out)};
`);
console.log(Object.keys(out).length, 'Lemmata mit Übersetzer-Wiedergabe');
for (const id of ['530', '571', '2617 a', '559', '1696']) console.log(id, L[id] && L[id][2], '->', out[id] && out[id][0]);
console.log(Object.entries(out).sort(() => Math.random() - .5).slice(0, 30).map(([k, x]) => `${L[k][0]} ${L[k][2]} -> ${x[0]} (${x[1]}/${x[2]})`).join('\n'));
