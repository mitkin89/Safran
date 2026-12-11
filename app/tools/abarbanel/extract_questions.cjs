'use strict';
// Abarbanels Fragen (שאלות) zu Tora und Propheten aus Sefarias Export sammeln: je Frage Fundstelle, Nummer und
// Länge. Der hebräische Text wird nicht gespeichert (er kommt beim Lesen aus Sefaria); die deutsche Übersetzung
// steht in questions-de.json. In Deuteronomium und Teilen der Propheten heißen sie ספקות (Zweifel). Aufruf: node extract_questions.cjs DIR_MIT_SEFARIA_JSON > questions.json
// DIR enthält torah.json (Abarbanel on Torah, Warsaw 1862 – eine Tel-Aviver Ausgabe der Tora gibt es bei Sefaria nicht)
// und die Propheten in der Ausgabe „Abarbanel, Tel Aviv 1960“ als <Buch>.json (Leerzeichen als _).
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const ORD = ['ראשונה','שנית','שלישית','רביעית','חמישית','חמשית','ששית','שישית','שביעית','שמינית','תשיעית','עשירית','אחת עשרה','שתים עשרה','שלש עשרה','שלוש עשרה','ארבע עשרה','חמש עשרה','שש עשרה','שבע עשרה','שמונה עשרה','תשע עשרה','עשרים'];
const ORDN = {'ראשונה':1,'שנית':2,'שלישית':3,'רביעית':4,'חמישית':5,'חמשית':5,'ששית':6,'שישית':6,'שביעית':7,'שמינית':8,'תשיעית':9,'עשירית':10,'אחת עשרה':11,'שתים עשרה':12,'שלש עשרה':13,'שלוש עשרה':13,'ארבע עשרה':14,'חמש עשרה':15,'שש עשרה':16,'שבע עשרה':17,'שמונה עשרה':18,'תשע עשרה':19,'עשרים':20};
const GEM = s => { const v = {א:1,ב:2,ג:3,ד:4,ה:5,ו:6,ז:7,ח:8,ט:9,י:10,כ:20,ל:30,מ:40}; return [...s.replace(/["'״׳]/g, '')].reduce((a, c) => a + (v[c] || 0), 0); };
const RE = new RegExp(`(השאלה|הספק) ה(${ORD.join('|')}|[א-מ]{1,2}["'״׳][א-ט]?['׳]?)`, 'g');
const out = [];
const scan = (book, work, ch, vs, seg, text) => {
  const s = strip(text); const hits = [...s.matchAll(RE)];
  // Eine Frage beginnt am Anfang eines Abschnitts (vor ihr höchstens eine kurze Randüberschrift) oder setzt die
  // Zählung der vorigen Frage im selben Abschnitt fort; Rückverweise in den Antworten („השאלה הא' …“) zählen nicht.
  let prev = 0; const ok = [];
  hits.forEach(m => { const n = ORDN[m[2]] || GEM(m[2]); if (!n || n > 40) return; if (m.index < 80 || (prev && n === prev + 1)) { ok.push([m, n]); prev = n; } });
  ok.forEach(([m, n], i) => {
    const kind = m[1] === 'הספק' ? 'safek' : 'sheela';
    const end = i + 1 < ok.length ? ok[i + 1][0].index : s.length;
    const words = s.slice(m.index, end).split(' ').length;
    out.push({ id: `${book}.${ch}.${vs}.${seg}.${n}`, book, work, edition: work.startsWith('Abarbanel on Torah') ? 'Warsaw 1862' : 'Tel Aviv 1960', ref: `${work} ${ch}:${vs}:${seg}`, chapter: ch, verse: vs, seg, n, kind, words });
  });
};
const walkBook = (book, work, arr) => (arr || []).forEach((c, ci) => (c || []).forEach((v, vi) => (Array.isArray(v) ? v : [v]).forEach((s, si) => scan(book, work, ci + 1, vi + 1, si + 1, s))));
const torah = JSON.parse(fs.readFileSync(path.join(dir, 'torah.json')));
for (const b of ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']) walkBook(b, `Abarbanel on Torah, ${b}`, torah.text[b]['']);
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'torah.json' && f !== 'joshua.json')) {
  const book = f.replace(/\.json$/, '').replace(/_/g, ' '); let d; try { d = JSON.parse(fs.readFileSync(path.join(dir, f))); } catch { continue; }
  walkBook(book, `Abarbanel on ${book}`, Array.isArray(d.text) ? d.text : d.text['']);
}
process.stdout.write(JSON.stringify(out, null, 0).replace(/\},\{/g, '},\n{') + '\n');
