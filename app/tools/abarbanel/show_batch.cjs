'use strict';
// Hilfe beim Übersetzen: hebräischen Wortlaut der Fragen FROM..TO (Index in questions.json) aus Sefarias Export zeigen,
// nur die noch nicht übersetzten. Aufruf: node show_batch.cjs DIR FROM TO [MAXZEICHEN] (DIR wie bei extract_questions.cjs)
const fs = require('fs'), path = require('path');
const [dir, from, to, max] = [process.argv[2], +process.argv[3], +process.argv[4], +(process.argv[5] || 3000)];
// Mit VOLL=1 gilt questions-de-voll.tsv als erledigt (Phase 2); Einträge, die in der Kurzliste als [Keine Frage …] markiert sind, werden dann übersprungen.
const Q = require('./questions.json'); const DE = {}; const rd = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean) : [];
const KZ = path.join(__dirname, 'questions-de-kurz.tsv'), VL = path.join(__dirname, 'questions-de-voll.tsv');
if (process.env.VOLL) { for (const l of rd(VL)) DE[l.split('\t')[0]] = 1; for (const l of rd(KZ)) if (/\t\[(Keine Frage|Frage 3 fehlt|Zweifel 7)/.test(l)) DE[l.split('\t')[0]] = 1; }
else for (const l of rd(KZ)) DE[l.split('\t')[0]] = 1;
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cache = {}; const book = q => { const f = q.work.startsWith('Abarbanel on Torah') ? 'torah.json' : q.book.replace(/ /g, '_') + '.json';
  const d = cache[f] || (cache[f] = JSON.parse(fs.readFileSync(path.join(dir, f)))); const t = f === 'torah.json' ? d.text[q.book][''] : (Array.isArray(d.text) ? d.text : d.text['']); return t; };
const RE = /(השאלה|הספק) ה/g;
for (let i = from; i < Math.min(to, Q.length); i++) {
  const q = Q[i]; if (DE[q.id]) continue;
  const v = book(q)[q.chapter - 1][q.verse - 1]; const seg = strip(Array.isArray(v) ? v[q.seg - 1] : v);
  // Ausschnitt ab dieser Frage bis zur nächsten Frage desselben Abschnitts
  const next = Q[i + 1] && Q[i + 1].ref === q.ref ? Q[i + 1] : null; const starts = [...seg.matchAll(RE)].map(m => m.index);
  // diese Frage: der n-te Treffer ihrer Art im Abschnitt, der zur Nummer passt
  const nthHere = Q.slice(0, i).filter(x => x.ref === q.ref).length; const at = starts[nthHere] != null ? starts[nthHere] : 0;
  const nextAt = next && starts[nthHere + 1] != null ? starts[nthHere + 1] : seg.length; const txt = seg.slice(at, nextAt);
  console.log(`### ${i} ${q.id} | ${q.book} ${q.chapter}:${q.verse} | ${q.kind} ${q.n}`);
  console.log(txt.length > max ? txt.slice(0, max) + ' …' : txt);
}
