// Jüdisches Lexikon (nach tools/judaica/links.cjs): Stellenangaben (AutoRef) und Verweise auf andere Artikel („s. Haskama“) verlinken,
// prüfen, dass kein geschützter Text enthalten ist, und als bundled/dict schreiben.  Aufruf über build.py
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const app = path.join(__dirname, '..', '..'), src = process.argv[2];
const AR = require(path.join(app, 'autoref.js')), { norm } = require(path.join(app, 'dsl.js'));
const d = JSON.parse(fs.readFileSync(src, 'utf8'));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// K: Suchschlüssel -> Stichwort; Familienname allein (F) gilt nur in reinen Verweisartikeln („ALTSCHÜLER s. Altschul“)
const K = new Map(), F = new Map();
d.keys.forEach((ks, i) => ks.forEach(k => { const n = norm(k), nur = d.heads[i][0].includes(',') && norm(d.heads[i][0].split(',')[0].replace(/\([^)]*\)/g, '')) === n, M = nur ? F : K; if (n.length > 2 && !M.has(n)) M.set(n, k); }));
let nRef = 0, nVerw = 0, offen = 0;
const FULL = { 'b.': 'ben', 'B.': 'ben', 'ibn': 'ibn' };
// längster Anfang des Textes nach „s.“, der ein Stichwort ist
function ziel(t, kurz) {
  const w = [...t.matchAll(/\S+\s*/g)].slice(0, 7);
  for (let n = w.length; n > 0; n--) {
    const roh = w.slice(0, n).map(x => x[0]).join('').trimEnd().replace(/[.,;:)]+$/, '');
    const q = norm(roh.replace(/(^|\s)b\.(?=\s)/gi, '$1ben')); const k = K.get(q) || (kurz && F.get(q)); if (!k) continue;
    const rest = t.slice(roh.length); // danach muss die Angabe zu Ende sein – sonst ist es ein Buchtitel oder Verfasser
    return /^\s*(?:$|[.;:)]|,(?!\s*\p{Lu})|(?:und|sowie|I|V)\b|\()/u.test(rest) ? { roh, k } : null;
  }
  return null;
}
function verweise(seg, kurz) {
  let out = '', i = 0; const re = /(?<![\p{L}.])(?:s\.|S\.(?=\s+(?:a\.|auch|u\.))|[Ss]iehe)\s+(?:a\.\s+(?:u\.\s+)?|auch\s+|u\.\s+|unter\s+|die Art(?:ikel|\.)\s+|(?:den\s+)?Art(?:ikel|\.)\s+)?(?=\p{Lu})/gu; let m;
  while ((m = re.exec(seg))) {
    const a = m.index + m[0].length, z = ziel(seg.slice(a, a + 120), kurz);
    if (!z) { offen++; continue; }
    out += seg.slice(i, a) + `<a class="dref" data-q="${esc(z.k)}">${z.roh}</a>`; i = a + z.roh.length; re.lastIndex = i; nVerw++;
  }
  return out + seg.slice(i);
}
const t0 = Date.now();
d.html = d.html.map(h => {
  const st = { last: '' };
  h = h.split(/(?=<div class="dl ejp">|<div class="dl ejk">|<div class="dl ejg">|<figure|<table)/).map(b => {
    if (!b.startsWith('<div class="dl ejp">')) return b;
    b = AR.link(b, st).replace(/<a class="aref"([^>]*)>/g, (m, a) => { nRef++; return `<a class="dsrc" ${/data-sref="[^"]*"/.exec(a)[0]}>`; });
    let inA = 0;
    return b.split(/(<[^>]*>)/).map(p => { if (p.startsWith('<')) { if (/^<a\b/.test(p)) inA++; else if (p === '</a>') inA--; return p; } return inA ? p : verweise(p, h.length < 400); }).join('');
  }).join('');
  return h;
});
// Sicherung: Stichproben aus allen geschützten Abschnitten dürfen nirgends vorkommen
const probe = JSON.parse(fs.readFileSync(path.join(path.dirname(src), 'schutzprobe.json'), 'utf8'));
const alles = d.html.join('\n').replace(/<[^>]+>/g, ''); let leck = 0;
for (const p of probe) { const q = esc(p.replace(/\s+/g, ' ').slice(Math.floor(p.length / 3), Math.floor(p.length / 3) + 70)); if (q.length > 60 && alles.includes(q)) { leck++; console.error('LECK', q); } }
if (leck) process.exit(1);
const buf = Buffer.from(JSON.stringify(d), 'utf8'), id = crypto.createHash('sha1').update('juedisches-lexikon-1927').digest('hex').slice(0, 12);
const dir = path.join(app, 'bundled', 'dict'), mf = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(mf, 'utf8'));
fs.writeFileSync(path.join(dir, id + '.json.gz'), zlib.gzipSync(buf, { level: 9 }));
const it = { id, name: d.name, count: d.heads.length, hash: crypto.createHash('sha1').update(buf).digest('hex') }, at = man.items.findIndex(x => x.id === id);
if (at < 0) man.items.push(it); else man.items[at] = it;
fs.writeFileSync(mf, JSON.stringify(man, null, 1) + '\n');
console.log(id, d.heads.length, 'Artikel;', nRef, 'Stellen,', nVerw, 'Verweise,', offen, 'Verweise ohne Ziel;', probe.length, 'geschützte Abschnitte geprüft;', Math.round((Date.now() - t0) / 1000), 's', (buf.length / 1e6).toFixed(1), 'MB');
