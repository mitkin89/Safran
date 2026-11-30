// Sifre und Midrasch Tehillim verlinken, wo die Werke nach Piska bzw. Psalm zitieren (nicht nach Blatt einer Ausgabe):
//   „Sifre Dt § 81“, „Sifre Num 11 p. 5ª“, „Sifre I 23“ (Löw: I = Numeri, II = Deuteronomium), „Sifre Haasinu § 320“, „Sifre Naso Pisk. 1“,
//   „Sifre zu 5 M. § 16“, „Sifre 4 M. Absch. Nasso § 43“ -> Sifrei Bamidbar / Sifrei Devarim <Piska>
//   „Midr. Tillim zu Ps. 37“, „Midrasch Tillim cap. 90“, „M. Till. 73“, „Midr. Till. 45, 5“, „Midr. Tehillim 22,14“ -> Midrash Tehillim <Psalm>[:<Abschnitt>]
//   „Midr. Tillim zu <Link auf Psalms N:v>“ -> der Werkname verlinkt auf Midrash Tehillim N
// Aufruf: node tools/midrasch/verlinken.js dict <Wörterbuch-ID> … | own <Titel> …
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const NUM_P = 'Naso Nasso Behaalotcha Behaalothecha Beh Schelach Korach Chukkat Chukkath Balak Pinchas Pinehas Mattot Mattoth Masse Masei'.split(' ');
const DT_P = 'Dewarim Debarim Waethchanan Vaethchanan Vaeth Ekeb Eqeb Reeh Schoftim Schofetim Ki Teze Tetze Tabo Nizzabim Wajelech Haasinu Haasina Beracha Habracha Brakha'.split(' ');
const NUMWORDS = new RegExp('^(?:' + NUM_P.join('|') + ')', 'i'), DTWORDS = new RegExp('^(?:' + DT_P.join('|') + ')', 'i');
const SIFRE = /(?<![\p{L}])(Si(?:f|ph)r[eé])\.?\s+(?:zu\s+|zur\s+)?(?:(I{1,2}|Num\.?|Nu\.?|Dt\.?|Deut\.?|[45]\s?M\.)\s*)?(?:Absch\.\s*)?((?:[A-ZÄÖÜ][a-zäöüḥšṣ]+\.?\s?){0,2}?)\s*,?\s*(?:Anf\.\s*)?(?:Pisk\.?|Piska|§)?\s*(\d{1,3})(?![\d,]|\s?[ᵃᵇab]\b)/gu;
const TILL = /(?<![\p{L}])(Midr(?:\.|asch)\s?(?:Till(?:im|\.)?|Teh(?:illim)?\.?|Ps\.)|M\.\s?Till(?:im|\.)?|Schocher\s[Tt]ob)\s*(?:zu\s+Ps\.\s*|cap\.\s*|zu\s+Psalm\s*)?(\d{1,3})(?:\s?,\s?(\d{1,3}))?(?![\d])/gu;
const TILL_BEFORE_LINK = /(Midr(?:\.|asch)\s?(?:Till(?:im|\.)?|Teh(?:illim)?\.?)|M\.\s?Till(?:im|\.)?|Schocher\s[Tt]ob)(\s+(?:zu|to)\s+(?:Ps\.\s*)?)(?=<a\b[^>]*data-sref="Psalms (\d{1,3})(?::\d+)?")/gu;
const st = { sifre: 0, tehillim: 0 };

function sifreBook(sel, par, n) {
  const s = (sel || '').replace(/\s/g, '');
  if (/^(I|Num\.?|Nu\.?|4M\.)$/.test(s)) return 'Sifrei Bamidbar';
  if (/^(II|Dt\.?|Deut\.?|5M\.)$/.test(s)) return 'Sifrei Devarim';
  const p = (par || '').trim();
  if (p && NUMWORDS.test(p)) return 'Sifrei Bamidbar';
  if (p && DTWORDS.test(p)) return 'Sifrei Devarim';
  return null;
}
function fixText(seg, cls) {
  seg = seg.replace(SIFRE, (m, w, sel, par, n) => {
    if (/zutta|sutta/i.test(m)) return m;
    const b = sifreBook(sel, par, +n); if (!b) return m;
    if (b === 'Sifrei Bamidbar' && (+n < 1 || +n > 161)) return m;
    if (b === 'Sifrei Devarim' && (+n < 1 || +n > 357)) return m;
    st.sifre++; return `<a class="${cls}" data-sref="${b} ${+n}">${m}</a>`;
  });
  seg = seg.replace(TILL, (m, w, ps, sec) => {
    if (+ps < 1 || +ps > 150) return m;
    st.tehillim++; return `<a class="${cls}" data-sref="Midrash Tehillim ${+ps}${sec ? ':' + +sec : ''}">${m}</a>`;
  });
  return seg;
}
function fix(html, cls) {
  if (!html || !/Si(?:f|ph)r|Till|Teh|Schocher/.test(html)) return html;
  // „Midr. Tillim zu <a … Psalms 37:4>“: Werkname verlinken
  html = html.replace(TILL_BEFORE_LINK, (m, w, zu, ps) => { st.tehillim++; return `<a class="${cls}" data-sref="Midrash Tehillim ${+ps}">${w}</a>${zu}`; });
  // Abkürzungs-Hover (<abbr>…</abbr>) dürfen innerhalb eines Zitats stehen („Sifre <abbr>Dt</abbr> § 81“): auf dem Klartext suchen, im Original umschließen
  return html.split(/(<a\b[^>]*>.*?<\/a>|<(?!\/?abbr\b)[^>]+>)/s).map((s, i) => (i % 2 ? s : fixAbbr(s, cls))).join('');
}
function fixAbbr(seg, cls) {
  if (!seg.includes('<abbr')) return fixText(seg, cls);
  let plain = '', map = [];
  for (const m of seg.matchAll(/<\/?abbr\b[^>]*>|[^<]+|</gs)) {
    if (m[0][0] === '<' && m[0].length > 1) continue;
    for (let k = 0; k < m[0].length; k++) { map.push(m.index + k); plain += m[0][k]; }
  }
  const marked = fixText(plain, cls);
  if (marked === plain) return seg;
  // eingefügte Links ins Original übertragen
  const ins = []; let pi = 0;
  for (const m of marked.matchAll(/(<a class="[^"]+" data-sref="[^"]+">)(.*?)(<\/a>)/gs)) {
    const start = m.index - (marked.slice(0, m.index).match(/<a class="[^"]+" data-sref="[^"]+">|<\/a>/g) || []).join('').length;
    ins.push([start, start + m[2].length, m[1]]);
  }
  let out = '', last = 0;
  for (const [a, b, open] of ins) {
    let oa = map[a], ob = map[b - 1] + 1;
    // Anfang/Ende auf ganze <abbr>-Elemente ausdehnen
    const before = seg.slice(0, oa), lastOpen = before.lastIndexOf('<abbr'), lastClose = before.lastIndexOf('</abbr>');
    if (lastOpen > lastClose) oa = lastOpen;
    const rest = seg.slice(ob), nc = rest.indexOf('</abbr>'), no = rest.indexOf('<abbr');
    if (nc >= 0 && (no < 0 || nc < no) && /^[^<]*$/.test(rest.slice(0, nc))) ob += nc + 7;
    const piece = seg.slice(oa, ob);
    if ((piece.match(/<abbr\b/g) || []).length !== (piece.match(/<\/abbr>/g) || []).length || oa < last) continue;
    out += seg.slice(last, oa) + open + piece + '</a>'; last = ob;
  }
  return out + seg.slice(last);
}
const walk = (x, cls) => (Array.isArray(x) ? x.map(y => walk(y, cls)) : typeof x === 'string' ? fix(x, cls) : x);

const [mode, ...names] = process.argv.slice(2);
if (mode === 'dict') {
  const DIR = path.join(ROOT, 'bundled', 'dict'), mf = path.join(DIR, 'manifest.json'), man = JSON.parse(fs.readFileSync(mf, 'utf8'));
  for (const id of names) {
    const fp = path.join(DIR, id + '.json.gz'); const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(fp)).toString('utf8'));
    const before = { ...st }; d.html = d.html.map(h => fix(h, 'dsrc'));
    const buf = Buffer.from(JSON.stringify(d), 'utf8'); fs.writeFileSync(fp, zlib.gzipSync(buf, { level: 9 }));
    man.items.find(x => x.id === id).hash = crypto.createHash('sha1').update(buf).digest('hex');
    console.log(id, d.name, { sifre: st.sifre - before.sifre, tehillim: st.tehillim - before.tehillim });
  }
  fs.writeFileSync(mf, JSON.stringify(man, null, 1));
} else if (mode === 'own') {
  const mf = path.join(ROOT, 'bundled', 'manifest.json'), man = JSON.parse(fs.readFileSync(mf, 'utf8'));
  for (const t of names) {
    const it = man.items.find(x => x.title === t && x.kind === 'de'); const fp = path.join(ROOT, 'bundled', it.rel);
    const raw = fs.readFileSync(fp, 'utf8'); const pretty = /^\{\n /.test(raw);
    const d = JSON.parse(raw); const before = { ...st }; d.text = walk(d.text, 'aref');
    const out = pretty ? JSON.stringify(d, null, 1) : JSON.stringify(d); fs.writeFileSync(fp, out);
    it.hash = crypto.createHash('sha1').update(Buffer.from(out, 'utf8')).digest('hex');
    console.log(t, { sifre: st.sifre - before.sifre, tehillim: st.tehillim - before.tehillim });
  }
  fs.writeFileSync(mf, JSON.stringify(man, null, 1) + '\n');
}
