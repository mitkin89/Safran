// Gemeinsames Verweismodell: jedes Modul (Inschriften, später ANET, Tosefta, Mischna↔Talmud …) meldet einen
// Anbieter an, der zu einer Stelle einheitliche Verweis-Datensätze liefert. Die Datendateien der Module bleiben,
// nur die Abfrage ist gleich – Randmarken, Rückverweise, Link-Suche und Quellenblatt können so alle Module lesen.
// Läuft in Node (Tests) und als <script> in der Oberfläche (window.Xref).
//
// Datensatz:
//   { from:   { title, chap, v1, v2 }   Stelle im gelesenen Text (Sefaria-Titel; v1/v2 null = ganzes Kapitel)
//     target: 'inscr:CIIP 2'            Ziel als „Schema:Schlüssel“ (inscr:, cos:, tuat:, oder ein Sefaria-Ref ohne Schema)
//     kind:   'inschrift'               Art des Verweises
//     source: 'CIIP'                    Sammlung bzw. Datenquelle
//     proof:  'CIIP I/1, S. 43 · M.Midd. 2,3'   Beleg (Seite, Stelle wie in der Quelle gedruckt)
//     checked: true                     von Hand bzw. aus der Quelle selbst geprüft
//     data:   { … }                     modul-eigene Zusatzangaben (nur lesen) }
(function () {
'use strict';
const providers = new Map(); // Name -> { has(title), query(title, chap, verse) }

function register(name, provider) {
  if (!name || !provider || typeof provider.query !== 'function') throw new Error('Xref.register: Anbieter braucht query()');
  providers.set(name, provider);
}
const unregister = name => providers.delete(name);
const names = () => [...providers.keys()];

// Verweise eines Anbieters (oder aller, wenn name fehlt) zu einer Stelle; Fehler einzelner Anbieter brechen nichts ab.
function query(name, title, chap, verse) {
  const list = name ? [providers.get(name)].filter(Boolean) : [...providers.values()];
  const out = [];
  for (const p of list) {
    if (p.has && !p.has(title)) continue;
    try { for (const r of p.query(title, chap, verse) || []) out.push(r); } catch { /* Anbieter noch nicht bereit */ }
  }
  return out;
}
// Rückverweise: alle Stellen, die auf ein Ziel zeigen („inscr:CIIP 2“ -> [{ title, chap, v1, v2 }, …]).
// Ein Anbieter mit reverse(scheme, key) beantwortet die Ziele seines Schemas.
function reverse(target) {
  const { scheme, key } = splitTarget(target), out = [];
  for (const p of providers.values()) {
    if (typeof p.reverse !== 'function' || (p.schemes && !p.schemes.includes(scheme))) continue;
    try { for (const r of p.reverse(scheme, key) || []) out.push(r); } catch { /* Anbieter noch nicht bereit */ }
  }
  return out;
}
// Ziel im zuständigen Reiter zeigen („cos:2.23“ -> ANET-Katalog, „inscr:CIIP 2“ -> Inschriften); false, wenn kein Anbieter es kann
function show(target) {
  const { scheme, key } = splitTarget(target);
  for (const p of providers.values()) if (typeof p.show === 'function' && p.schemes && p.schemes.includes(scheme)) { p.show(scheme, key); return true; }
  return false;
}
// kurze Beschriftung eines Ziels („COS 2.23 · The Inscription of King Mesha“), soweit der Anbieter sie kennt
function label(target) {
  const { scheme, key } = splitTarget(target);
  for (const p of providers.values()) if (typeof p.label === 'function' && p.schemes && p.schemes.includes(scheme)) { const l = p.label(scheme, key); if (l) return l; }
  return key;
}
const has = (name, title) => { const p = providers.get(name); return !!p && (!p.has || p.has(title)); };
// „inscr:CIIP 2“ -> { scheme: 'inscr', key: 'CIIP 2' }; ohne Schema: Sefaria-Ref
const splitTarget = t => { const m = String(t).match(/^([a-z]+):(.+)$/); return m ? { scheme: m[1], key: m[2] } : { scheme: '', key: String(t) }; };

const api = { register, unregister, names, query, reverse, show, label, has, splitTarget };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.Xref = api;
})();
