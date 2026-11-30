// Noch unverlinkte Jeruschalmi-Zitate in einem Wörterbuch verlinken („Y. Ber. VII, 11ᵃ bot.“ bei Jastrow, „j. Ber. II, 4ᵈ“ bei Levy).
// Die Traktat-Kürzel lernt das Skript aus den schon vorhandenen Links desselben Wörterbuchs (Linktext -> Sefaria-Titel);
// Blatt und Spalte (Krotoschin = Venedig) werden über die Konkordanz (yer.js) auf die Guggenheimer-Stelle gebracht.
// Aufruf: node tools/yerushalmi/verlinken.js <Wörterbuch-ID> …
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const Y = require('./yer.js');
const DIR = path.join(__dirname, '..', '..', 'bundled', 'dict');
const mf = path.join(DIR, 'manifest.json'), man = JSON.parse(fs.readFileSync(mf, 'utf8'));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

for (const id of process.argv.slice(2)) {
  const fp = path.join(DIR, id + '.json.gz');
  const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(fp)).toString('utf8'));
  // 1) Kürzel aus vorhandenen Links lernen: „Y. Pes. X, …“ -> Pesachim
  const votes = {};
  for (const h of data.html) for (const m of (h || '').matchAll(/<a\b[^>]*data-sref="Jerusalem Talmud ([A-Z][A-Za-z ]+?)(?: [\d:]+)?"[^>]*>\s*((?:Y|j|jer|Jer)\.?\s?)([A-ZŠḤ][A-Za-zšḥ.' ]{0,14}?)\.?\s?[IVX]{1,5}\b/g)) {
    const k = m[2].replace(/\s+/g, '') + '|' + m[3].replace(/\.$/, '').trim();
    (votes[k] = votes[k] || {})[m[1]] = (votes[k][m[1]] || 0) + 1;
  }
  const abbr = {}; // „Y.|Pes“ -> Pesachim (Mehrheit)
  for (const [k, v] of Object.entries(votes)) abbr[k] = Object.entries(v).sort((a, b) => b[1] - a[1])[0][0];
  const byPre = {};
  for (const k of Object.keys(abbr)) { const [p, a] = k.split('|'); (byPre[p] = byPre[p] || []).push(a); }
  const st = { neu: 0, kapitelPasstNicht: 0 };
  const res = Object.entries(byPre).map(([p, list]) => ({ p, re: new RegExp('(?<![\\p{L}])(' + esc(p).replace(/\\\./, '\\.?\\s?') + '\\s?(' + list.sort((a, b) => b.length - a.length).map(esc).join('|') + ')\\.?\\s?([IVX]{1,5}),?\\s(?:(?:beg|end|top|bot|ib)\\.?\\s)?(\\d{1,3})\\s?([ᵃᵇᶜᵈ]))', 'gu') }));
  data.html = data.html.map(h => {
    if (!h) return h;
    // nur außerhalb vorhandener Links und Tags arbeiten
    return h.split(/(<a\b[^>]*>.*?<\/a>|<[^>]+>)/s).map((seg, i) => {
      if (i % 2) return seg;
      for (const { p, re } of res) seg = seg.replace(re, (m, all, a, ch, fol, col) => {
        const tr = abbr[p + '|' + a]; if (!tr) return m;
        const ref = Y.lookup(tr, fol + col, ch);
        if (!ref) { st.kapitelPasstNicht++; return m; }
        st.neu++; return `<a class="dsrc" data-sref="${ref}">${all}</a>`;
      });
      return seg;
    }).join('');
  });
  const buf = Buffer.from(JSON.stringify(data), 'utf8');
  fs.writeFileSync(fp, zlib.gzipSync(buf, { level: 9 }));
  const it = man.items.find(x => x.id === id); if (it) it.hash = crypto.createHash('sha1').update(buf).digest('hex');
  console.log(id, data.name, 'Kürzel', Object.keys(abbr).length, st);
}
fs.writeFileSync(mf, JSON.stringify(man, null, 1));
