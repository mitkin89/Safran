// Jeruschalmi-Links in den mitgelieferten Wörterbüchern genau machen: Links, die bisher nur auf Traktat oder Kapitel zeigen
// („Jerusalem Talmud Berakhot 2“), aber im Linktext das Blatt der Krotoschiner Ausgabe nennen („j. Ber. II, 4ᵈ“, „50ᵇ₃₂“),
// zeigen danach auf den Anfang der Spalte in Guggenheimers Zählung („Jerusalem Talmud Berakhot 2:1:3“).
// Aufruf: node tools/yerushalmi/praezisieren.js [Wörterbuch-ID …]   (ohne ID: alle Wörterbücher in bundled/dict)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const Y = require('./yer.js');
const DIR = path.join(__dirname, '..', '..', 'bundled', 'dict');
const mf = path.join(DIR, 'manifest.json'), man = JSON.parse(fs.readFileSync(mf, 'utf8'));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : man.items.map(x => x.id);

const LINK = /(<a\b[^>]*\bdata-sref=")Jerusalem Talmud ([A-Z][A-Za-z ]+?)((?: \d+(?::\d+)?)?)("[^>]*>)(.*?)(<\/a>)((?:<\/span>)?[^<]{0,30})/gs;
// Hamburger u. a.: hinter dem Link „. 5.“ (Halacha) oder „. S. 28 a“ / „S. 4 β“ (Blatt und Spalte)
const AFTER_FOL = /^\.?\s*S\.\s?(\d{1,3})\s?([abcdαβγδ])(?![\p{L}])/u;
const AFTER_HAL = /^\.\s*(\d{1,2})(?=[.;,)]|\s|$)(?!\.?\s*S\.)(?!\d)/;
const GREEK = { 'α': 'a', 'β': 'b', 'γ': 'c', 'δ': 'd' };
// höchste Halacha je Traktat und Kapitel (aus den Spaltenbereichen der Konkordanz)
const MAXH = {};
for (const ed of Object.values(Y.ED)) for (const [t, cols] of Object.entries(ed)) for (const refs of Object.values(cols)) for (const r of refs) {
  const sp = Y.span(r); if (!sp) continue;
  for (const [c, h] of [sp.a, sp.b]) { const k = t + ' ' + c; MAXH[k] = Math.max(MAXH[k] || 0, h); }
}
const FOL = /(?:^|[^\d])(\d{1,3})\s?(?:<sup>)?([abcdᵃᵇᶜᵈ])(?![a-zäöü])/;
const CH = /\b([IVX]{1,5})\b[.,]?\s*(?:[a-z]{2,6}\.?\s*)?\d{1,3}\s?(?:<sup>)?[abcdᵃᵇᶜᵈ]/;

function fix(html, st) {
  return html.replace(LINK, (m, pre, tr, tail, mid, text, end, after) => {
    if (/:\d+:\d+$/.test(tail)) return m; // schon genau
    const plain = text.replace(/<[^>]+>/g, '');
    const f = plain.match(FOL) || text.match(FOL);
    if (!f) {
      const ch = tail.trim() && !tail.includes(':') ? +tail.trim() : 0;
      const aft = after.replace(/^<\/span>/, '');
      if (ch) {
        const g = aft.match(AFTER_FOL);
        if (g) { const ref = Y.lookup(tr, g[1] + (GREEK[g[2]] || g[2]), ch); if (ref) { st.genau++; return pre + ref + mid + text + end + after; } }
        const h = aft.match(AFTER_HAL);
        if (h && +h[1] >= 1 && +h[1] <= (MAXH[tr + ' ' + ch] || 0)) { st.halacha++; return pre + `Jerusalem Talmud ${tr} ${ch}:${+h[1]}` + mid + text + end + after; }
      }
      st.ohneBlatt++; return m;
    }
    const chTail = tail.trim() ? +tail.trim().split(':')[0] : 0;
    const chText = (plain.match(CH) || [])[1];
    const ref = Y.lookup(tr, f[1] + f[2], chTail || chText || 0);
    if (!ref) { st.nichtGefunden++; return m; }
    st.genau++;
    return pre + ref + mid + text + end + after;
  });
}

for (const id of ids) {
  const fp = path.join(DIR, id + '.json.gz'); if (!fs.existsSync(fp)) continue;
  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(fp)).toString('utf8'));
  const st = { genau: 0, halacha: 0, ohneBlatt: 0, nichtGefunden: 0 };
  data.html = data.html.map(h => (h && h.includes('Jerusalem Talmud') ? fix(h, st) : h));
  if (!st.genau && !st.halacha) continue;
  const buf = Buffer.from(JSON.stringify(data), 'utf8');
  fs.writeFileSync(fp, zlib.gzipSync(buf, { level: 9 }));
  const it = man.items.find(x => x.id === id); if (it) it.hash = crypto.createHash('sha1').update(buf).digest('hex');
  console.log(id, data.name, st);
}
fs.writeFileSync(mf, JSON.stringify(man, null, 1));
