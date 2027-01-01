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
const fremd = new Set(); // Bücher, die Safran nicht zuordnen kann
function refs(text) {
  const out = new Set(); let book = null;
  // „Gen 36,38f. par. 1Chr 1,49“: auch nach „par.“ und vor jedem neuen Buch beginnt eine neue Angabe (sonst wird „1Chr“ als Vers 1 gelesen)
  for (let part of text.replace(/\s*\bpar\b\.?\s*/g, ';').replace(/[\s.,]+((?:[1-3]\s?)?[A-ZÄÖÜ][a-zäöü]+\s+\d+,)/g, ';$1').split(';')) {
    part = part.trim();
    const m = /^((?:[1-3]\s?)?[A-ZÄÖÜ][a-zäöü]+)\s+(.*)$/.exec(part);
    if (m) { const t = A.titleOf(m[1].replace(/\s/g, '')) || EXTRA[m[1]]; book = t || null; if (!t) { fremd.add(m[1]); continue; } part = m[2]; }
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
  const parts = /^1\.\s/.test(body) ? body.split(/\s+—\s+(?=(?:\d+|[A-Z])\??\.\s)/) : [body];
  return parts.map((p, k) => {
    const n = (/^(\d+)\.\s/.exec(p) || [])[1] || String(k + 1), erschlossen = /^[A-Z]\??\.\s/.test(p); p = p.replace(/^(?:\d+|[A-Z])\??\.\s*/, ''); // „X.“ = Träger, den DAHPN für erschlossen hält (Kaleb, Sohn des Hezron)
    const j = p.search(/(?:^|\s)(?:[1-3]\s?)?[A-ZÄÖÜ][a-zäöü]+\s\d+,/); // erste Stellenangabe (auch ganz am Anfang: Träger ohne Beschreibung)
    const i = j < 0 ? -1 : j + (/^\s/.test(p.slice(j)) ? 1 : 0);
    const label = (i < 0 ? p : p.slice(0, i)).replace(/\s*\(.*$/, '').trim();
    return [n, label, refs(i < 0 ? '' : p.slice(i).replace(/\s*\(.*?\)\s*$/, '')), erschlossen];
  });
}
// Welcher Name steht in welchem Vers? (OSHB) – nur solche Zusatzstellen zählen; DAHPN hat einzelne Zahlendreher („Gen 20,22.25ff.“ statt 21,22 …)
require(path.join(APP, 'oshb-forms.js'));
const imVers = (() => {
  const O = window.OSHB_FORMS, pos = [], at = new Map(), buecher = new Set(O.books.map(x => x[0]));
  for (const [b, l] of O.books) l.forEach((n, k) => { for (let v = 1; v <= n; v++) pos.push(b + ' ' + (k + 1) + ':' + v); });
  for (const [l, t] of Object.entries(O.lem)) for (const z of t.split(';')) { const q = z.slice(z.lastIndexOf(':') + 1); for (let i = 0; i + 3 <= q.length; i += 3) { const r = pos[parseInt(q.slice(i, i + 3), 36)]; if (!at.has(r)) at.set(r, new Set()); at.get(r).add(parseInt(l)); } }
  return (r, i) => !buecher.has(r.replace(/ \d+:\d+$/, '')) || T.p[i][0].some(f => at.get(r)?.has(f[2])); // Ben Sira u. a. lassen sich nicht prüfen
})();
// Personenstellen
const pRefs = new Map();
for (const [b, vs] of Object.entries(T.r)) for (const [cv, list] of Object.entries(vs)) for (const [, i] of list) { if (!pRefs.has(i)) pRefs.set(i, new Set()); pRefs.get(i).add(b + ' ' + cv); }
const byName = new Map();
T.p.forEach((p, i) => { for (const f of p[0]) { const c = cons(f[0]); if (!byName.has(c)) byName.set(c, new Set()); byName.get(c).add(i); } });
const out = {}, weg = []; let total = 0, matched = 0;
for (const [key, entries] of Object.entries(B)) for (const e of entries) {
  const cands = byName.get(key); if (!cands || !e[10]) continue;
  const B2 = bearers(e[10]); for (const [n, label, rs, erschlossen] of [...B2.filter(x => !x[3]), ...B2.filter(x => x[3])]) {
    if (!label || !rs.size) continue; total++;
    let best = null, bestN = 0;
    for (const i of cands) { let k = 0; for (const r of rs) if (pRefs.get(i)?.has(r)) k++; if (k && pRefs.get(i).has([...rs][0])) k += 0.5; if (k > bestN) { bestN = k; best = i; } } // bei Gleichstand gilt die zuerst genannte Stelle
    if (best == null || erschlossen && out[best]) continue; // erschlossene Träger („X.“) nur, wo die Person sonst keine Beschreibung hat (Natan der Prophet ist nicht zuerst „Vater des Asarja“)
    matched++;
    const list = (out[best] ||= []);
    // Stellen, die DAHPN diesem Träger zuschreibt, TIPNR aber nicht (Safran zeigt sie in der Stellenliste als „nur DAHPN“)
    const extra = [...rs].filter(r => !pRefs.get(best)?.has(r) && (imVers(r, best) || (weg.push(r), false)));
    const old = list.find(x => x[0] === label && x[3] === key);
    if (!old) list.push([label, e[12], +n, key, extra]);
    else for (const r of extra) if (!old[4].includes(r)) old[4].push(r);
  }
}
// KORREKTUR: Awimelech (39) war selbst König, nicht Gideon; Josawad aus Menasche (1 Chronik 12,21) ist nicht der aus Gedera (12,5)
for (const x of out[39] || []) x[0] = x[0].replace('Gideon, des Königs in', 'Gideon, König in');
{ const m = (out[1552] || []).filter(x => /^Manassit/.test(x[0])); if (m.length) { out[1552] = out[1552].filter(x => !m.includes(x)); out[1553] = m; } }
{ const e = (B['אלעוזי'] || [])[0]; if (e && !out[759]) out[759] = [['Einer der Helden Davids', e[12], 1, 'אלעוזי', []]]; } // Elusai steht 1 Chronik 12,6, DAHPN nennt 12,5
for (const x of out[1471] || []) x[0] = x[0].replace(/, Sohn des$/, ', Sohn des Serach'); // in DAHPN fehlt vor „36,33“ das Buch
const text = '// DAHPN (LMU München, https://www.dahpn.gwi.uni-muenchen.de/, CC BY-SA 4.0): Kennzeichnung der Namensträger, über gemeinsame Stellen den Personen aus TIPNR zugeordnet. Vier Einträge berichtigt (merge-dahpn.cjs, KORREKTUR); Stellen, an denen der Name nicht steht, weggelassen. Diese Datei steht unter CC BY-SA 4.0.\nwindow.PERSONS_DAHPN=' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(APP, 'persons-dahpn.js'), text);
console.log(`${matched} von ${total} DAHPN-Namensträgern einer Person zugeordnet; ${Object.keys(out).length} Personen mit Kennzeichnung; ${Math.round(text.length / 1024)} KB`);
console.log('ohne den Namen, weggelassen:', weg.length, '· Bücher nicht zugeordnet:', [...fremd].join(', ') || '–');
