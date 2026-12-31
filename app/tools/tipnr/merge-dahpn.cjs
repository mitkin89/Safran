#!/usr/bin/env node
// Verbindet die Namensträger der Datenbank „Althebräische Personennamen“ (DAHPN, LMU München, CC BY-SA 4.0) mit den Personen aus TIPNR.
// DAHPN zählt je Name die Träger einzeln auf („1. Großvater des Propheten Sacharja Sach 1,1 — 2. Prophetischer Seher 2Chr 12,15 …“).
// Ein Träger wird der TIPNR-Person gleichen Namens zugeordnet, mit der er die meisten Stellen teilt (mindestens eine).
// Ausgabe: persons-dahpn.js mit window.PERSONS_DAHPN = {personIndex: [[Kennzeichnung, Artikel-ID, Nummer des Trägers, Konsonanten des Namens, [Stellen nur bei DAHPN]], …]} (CC BY-SA 4.0).
// Aufruf (nach build.cjs): node merge-dahpn.cjs
'use strict';
const fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '../..');
global.window = {};
require(path.join(APP, 'tipnr-data.js')); require(path.join(APP, 'dahpn-data.js'));
const A = require(path.join(APP, 'autoref.js'));
const T = window.TIPNR, B = window.DAHPN.b;
const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const cons = s => String(s).replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]);
const EXTRA = { Obd: 'Obadiah' };
// „Gen 24,29(2x).50; 25,20; 29,5.10(3x).14ff.19.21f.; 1Sam 12,8“ -> Set „Genesis 24:29“ …
function refs(text) {
  const out = new Set(); let book = null;
  for (let part of text.split(';')) {
    part = part.trim();
    const m = /^((?:[1-3]\s?)?[A-ZÄÖÜ][a-zäöü]+)\s+(.*)$/.exec(part);
    if (m) { const t = A.titleOf(m[1].replace(/\s/g, '')) || EXTRA[m[1]]; if (t) { book = t; part = m[2]; } else continue; }
    if (!book) continue;
    const cm = /^(\d+),(.*)$/.exec(part); if (!cm) continue;
    const ch = cm[1];
    for (let v of cm[2].split('.')) {
      v = v.replace(/\(\d+x\)/g, '').replace(/ff?$/, '').trim();
      const r = /^(\d+)(?:-(\d+))?/.exec(v); if (!r) continue;
      const a = +r[1], b = r[2] ? +r[2] : a;
      for (let x = a; x <= Math.min(b, a + 60); x++) out.add(book + ' ' + ch + ':' + x);
    }
  }
  return out;
}
// Träger eines DAHPN-Eintrags: [[Nummer, Kennzeichnung, Stellen]]
function bearers(dist) {
  const body = dist.replace(/^[^:]*:\s*/, '');
  const parts = /^1\.\s/.test(body) ? body.split(/\s+—\s+(?=\d+\.\s)/) : [body];
  return parts.map((p, k) => {
    const n = (/^(\d+)\.\s/.exec(p) || [])[1] || String(k + 1); p = p.replace(/^\d+\.\s*/, '');
    const j = p.search(/(?:^|\s)(?:[1-3]\s?)?[A-ZÄÖÜ][a-zäöü]+\s\d+,/); // erste Stellenangabe (auch ganz am Anfang: Träger ohne Beschreibung)
    const i = j < 0 ? -1 : j + (/^\s/.test(p.slice(j)) ? 1 : 0);
    const label = (i < 0 ? p : p.slice(0, i)).replace(/\s*\(.*$/, '').trim();
    return [n, label, refs(i < 0 ? '' : p.slice(i).replace(/\s*\(.*?\)\s*$/, ''))];
  });
}
// Personenstellen
const pRefs = new Map();
for (const [b, vs] of Object.entries(T.r)) for (const [cv, list] of Object.entries(vs)) for (const [, i] of list) { if (!pRefs.has(i)) pRefs.set(i, new Set()); pRefs.get(i).add(b + ' ' + cv); }
const byName = new Map();
T.p.forEach((p, i) => { for (const f of p[0]) { const c = cons(f[0]); if (!byName.has(c)) byName.set(c, new Set()); byName.get(c).add(i); } });
const out = {}; let total = 0, matched = 0;
for (const [key, entries] of Object.entries(B)) for (const e of entries) {
  const cands = byName.get(key); if (!cands || !e[10]) continue;
  for (const [n, label, rs] of bearers(e[10])) {
    if (!label || !rs.size) continue; total++;
    let best = null, bestN = 0;
    for (const i of cands) { let k = 0; for (const r of rs) if (pRefs.get(i)?.has(r)) k++; if (k > bestN) { bestN = k; best = i; } }
    if (best == null) continue;
    matched++;
    const list = (out[best] ||= []);
    // Stellen, die DAHPN diesem Träger zuschreibt, TIPNR aber nicht (Safran zeigt sie in der Stellenliste als „nur DAHPN“)
    const extra = [...rs].filter(r => !pRefs.get(best)?.has(r));
    const old = list.find(x => x[0] === label && x[3] === key);
    if (!old) list.push([label, e[12], +n, key, extra]);
    else for (const r of extra) if (!old[4].includes(r)) old[4].push(r);
  }
}
// KORREKTUR: Awimelech (39) war selbst König, nicht Gideon; Josawad aus Menasche (1 Chronik 12,21) ist nicht der aus Gedera (12,5)
for (const x of out[39] || []) x[0] = x[0].replace('Gideon, des Königs in', 'Gideon, König in');
{ const m = (out[1552] || []).filter(x => /^Manassit/.test(x[0])); if (m.length) { out[1552] = out[1552].filter(x => !m.includes(x)); out[1553] = m; } }
const text = '// DAHPN (LMU München, https://www.dahpn.gwi.uni-muenchen.de/, CC BY-SA 4.0): Kennzeichnung der Namensträger, über gemeinsame Stellen den Personen aus TIPNR zugeordnet. Zwei Einträge berichtigt (merge-dahpn.cjs, KORREKTUR). Diese Datei steht unter CC BY-SA 4.0.\nwindow.PERSONS_DAHPN=' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(APP, 'persons-dahpn.js'), text);
console.log(`${matched} von ${total} DAHPN-Namensträgern einer Person zugeordnet; ${Object.keys(out).length} Personen mit Kennzeichnung; ${Math.round(text.length / 1024)} KB`);
