#!/usr/bin/env node
// Baut tummim-index.js: Lemma -> Erklärungen im Kommentar „Tummim“, für den Abschnitt „In Tummim erklärt“ der Wortkarte.
// Aufruf: node tools/wort-fuer-wort/karten-index.js   (build.py ruft es am Ende selbst auf; tests/tummim-karten.test.js prüft den Stand)
// Zuordnung: die hebräische Angabe am Anfang einer Erklärung wird im selben Vers des Westminster-Textes gesucht, dort steht das Lemma.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const Forms = require(path.join(root, 'forms.js')), TK = require(path.join(root, 'tummim-karten.js'));
global.window = global.window || {}; require(path.join(root, 'oshb-lemma-pos.js'));
const POS = window.OSHB_LEMMA_POS;
const ORDER = require(path.join(root, 'tools', 'oshb', 'forms.js')).BOOKS;
const WLC = 'Westminster Leningrad Codex (OSHB, mit Morphologie).json';
const SPAN = /<span class="w" data-l="([^"]*)" data-m="([^"]*)">(.*?)<\/span>/g;
const JHWH = new Set(['3068', '3069', '3050']);
const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const cons = w => w.replace(/[^א-ת]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]);
const words = s => TK.plain(s).split(/[^\u0590-\u05FF]+|\u05BE/).map(w => ({ p: Forms.clean(w), c: cons(w) })).filter(w => w.c);
const func = id => /^[RCTP]/.test(POS[id] || '') || JHWH.has(id);

function verseWords(html) {
  return [...String(html || '').matchAll(SPAN)].map(m => { const p = Forms.parts(m[2], m[1]); return p && { p: Forms.clean(m[3]), c: cons(Forms.clean(m[3])), id: p.lemma }; }).filter(Boolean);
}
function find(w, V, strict) {
  let hit = V.filter(x => x.p === w.p); if (hit.length) return hit;
  hit = V.filter(x => x.c === w.c); if (hit.length) return hit;
  if (strict || w.c.length < 3) return [];
  return V.filter(x => x.c.length - w.c.length <= 3 && x.c.endsWith(w.c)); // ohne die Vorsilbe angeführt
}
function pick(ws, V, strict) { // trägt eine Wendung ein Inhaltswort, zählen „und“, „auf“, „mit“ nicht mit
  const ids = [...new Set(ws.flatMap(w => find(w, V, strict)).map(x => x.id))], main = ids.filter(id => !func(id));
  if (main.length) return main;
  const rest = ids.filter(id => !JHWH.has(id)); return rest.length ? rest : ids;
}
function kindOf(b, text) {
  const head = TK.plain(b.head);
  if (b.level === 'Für Profis') return 5;
  if (/^Herkunft/.test(head)) return 3;
  if (/^Übersetzungen/.test(head)) return 4;
  if (/Davon hängt|umstritten|ungeklärt|unsicher|nicht sicher|offen(?!bar)|Zwei Deutungen|Drei Deutungen|[Zz]weitens/.test(text) || /“ oder „|\?$/.test(head)) return 1;
  if (/(?:steht|kommt|gibt es|Form|Wort) (?:im Tanach |in der Tora )?nur (?:hier|noch|in |einmal|zwei|drei|vier|fünf)|[Ss]eltene?s? Wort|sonst nur|nirgends sonst/.test(text)) return 2;
  if (/HALOT|Raschi|Raschbam|Ramban|Ibn Esra|Cassuto|Sarna|Alter\b|Hirsch|Luzzatto|Propp|Wenham|Hamilton|eigentlich|Eigentlich|wörtlich|Grundbedeutung|bedeutet|Wortspiel|Gleichklang|klingt|Umschreibung|Leitwort|steckt (?:dasselbe )?[„*]|heißt (?:auch|gewöhnlich|sonst) /.test(text)) return 6;
  return 0;
}
const quoted = s => new Set((TK.plain(s).match(/„[^“]*“/g) || []).join(' ').concat(' ', (s.match(/<i>[^<]*<\/i>/g) || []).join(' ').replace(/<[^>]+>/g, ' ')).toLowerCase().match(/[a-zäöüß]{4,}/g) || []);

function make() {
  const own = path.join(root, 'bundled', 'own'), rel = {}, L = {}, stat = { all: 0, form: 0, mapped: 0, none: [] };
  ORDER.forEach((book, bi) => {
    const dir = path.join(own, `Tummim (KI-Entwurf) on ${book}`, 'de'); if (!fs.existsSync(dir)) return;
    const file = fs.readdirSync(dir).filter(f => f.endsWith('.json'))[0];
    rel[bi] = [book, `own/Tummim (KI-Entwurf) on ${book}/de/${file}`];
    const T = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).text, W = JSON.parse(fs.readFileSync(path.join(own, book, 'he', WLC), 'utf8')).text;
    T.forEach((ch, c) => ch.forEach((html, v) => {
      const V = verseWords(W[c] && W[c][v]), done = [];
      TK.split(html).forEach((b, n) => {
        stat.all++;
        const text = TK.plain(b.head + ' ' + b.tail + ' ' + b.subs.join(' ')), kind = kindOf(b, text);
        let ids = pick(words(b.head), V, false);
        if (!ids.length && !words(b.head).length) { // keine Angabe am Anfang: erste hebräische Wendung im Text, die im Vers steht
          for (const m of TK.plain(b.tail + ' ' + b.subs.join(' ')).matchAll(/[\u0590-\u05FF]+(?:[ \u05BE][\u0590-\u05FF]+)*/g)) {
            const ws = words(m[0]).filter(w => w.c.length > 2); ids = pick(ws, V, true).filter(id => !func(id)); if (ids.length > 2) ids = []; if (ids.length) break; // ein ganzer Satz als Beleg sagt nichts über ein einzelnes Wort
          }
          if (/^Übersetzungen/.test(TK.plain(b.head))) { // gehört zu der Erklärung davor, mit der sie die meisten angeführten Wörter teilt
            const q = quoted(b.head + b.tail); let best = null, top = 0;
            for (const d of done) { const k = [...q].filter(x => d.q.has(x)).length; if (k && k >= top) { top = k; best = d; } }
            if (best && (!ids.length || top > 1)) ids = best.ids;
          }
        }
        if (ids.length) done.push({ ids, q: quoted(b.head + b.tail) });
        if (!kind) { stat.form++; return; }
        if (!ids.length || ids.length > 4) { stat.none.push(`${book} ${c + 1}:${v + 1} ${TK.plain(b.head)}`); return; }
        stat.mapped++;
        for (const id of ids) (L[id] ||= []).push(bi * 1e6 + (c + 1) * 1e3 + v + 1, n, kind);
      });
    }));
  });
  const lem = {}; for (const k of Object.keys(L).sort()) lem[k] = L[k];
  return { out: '// Wortkarte, „In Tummim erklärt“: Lemma (Strong-Nummer wie in der OSHB) -> je Erklärung drei Zahlen: Stelle (Buch·Kapitel·Vers), Nummer der Erklärung im Vers, Art (tummim-karten.js); erzeugt mit tools/wort-fuer-wort/karten-index.js\nwindow.TUMMIM_INDEX=' + JSON.stringify({ books: rel, lem }) + ';\n', stat, lem };
}
module.exports = { make };
if (require.main === module) {
  const { out, stat, lem } = make(); fs.writeFileSync(path.join(root, 'tummim-index.js'), out);
  console.log(`tummim-index.js ${(out.length / 1e3).toFixed(0)} KB: ${Object.keys(lem).length} Wörter; ${stat.mapped} von ${stat.all} Erklärungen, ${stat.form} reine Formangaben ausgelassen, ${stat.none.length} ohne Wort`);
  if (process.argv.includes('--ohne')) console.log(stat.none.join('\n'));
}
