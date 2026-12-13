// Schritt 1 der Verfeinerung grober Verknüpfungen (siehe refine.py): sammelt aus bundled/links alle Verknüpfungen eigener Texte,
// deren Ziel nur ein Kapitel / ein Daf ist („Bereshit Rabbah 17“, „Shabbat 31a“), mit dem hebräischen Umfeld der Stellenangabe im eigenen Text.
// Ausgabe (JSON) auf stdout: [{f: Datei, src: Stelle im eigenen Text, t: Ziel, he: hebräischer Kontext}]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const A = require(path.join(ROOT, 'autoref.js'));
const VM = require(path.join(ROOT, 'versemap.js'));
let VCFG = { rules: [] };
try { VCFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'bundled', 'versification.json'), 'utf8')); } catch { }
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'bundled', 'manifest.json'), 'utf8')).items;
const safe = s => String(s || '_').replace(/[\\:*?"<>|\u0000-\u001f\/]/g, '_').replace(/^\.+$/, '_').replace(/[. ]+$/, '').slice(0, 150) || '_';
const COARSE = /^(.+?) (\d+[ab]?)$/; // nur ein Kapitel oder ein Daf
const dafIdx = s => { const m = s.match(/^(\d+)([ab])$/); return m ? (m[1] - 1) * 2 + (m[2] === 'b' ? 1 : 0) : null; };
const out = [];
for (const e of man) {
  if (!e.rel.startsWith('own/')) continue;
  const f = path.join(ROOT, 'bundled', 'links', safe(e.title) + '.tsv');
  if (!fs.existsSync(f)) continue;
  const lines = fs.readFileSync(f, 'utf8').split('\n').filter(l => COARSE.test(l.split('\t')[1] || '') && !/^Tanakh$/.test(l.split('\t')[3]));
  if (!lines.length) continue;
  let d; try { d = JSON.parse(fs.readFileSync(path.join(ROOT, 'bundled', e.rel), 'utf8')); } catch { continue; }
  if (!Array.isArray(d.text)) continue;
  const daf = (d.sectionNames || [])[0] === 'Daf';
  const trad = VM.tradOf(VCFG, e, 'cites');
  const cache = new Map();
  for (const l of lines) {
    const [tail, target] = l.split('\t');
    const addr = tail.split(':').map((x, k) => (k === 0 && daf ? dafIdx(x) : x - 1));
    let node = d.text; for (const i of addr) node = node && node[i];
    if (typeof node !== 'string') continue;
    let segs = cache.get(tail);
    if (!segs) { // Text zwischen den Stellenangaben: [davor, Stelle, danach]
      const html = A.link(node, { last: '', trad, work: e.title });
      const parts = html.split(/(<a class="aref"[^>]*>[\s\S]*?<\/a>)/);
      segs = []; for (let i = 1; i < parts.length; i += 2) segs.push({ ref: ((parts[i].match(/data-sref="([^"]+)"/) || [])[1] || '').replace(/&amp;/g, '&'), pre: parts[i - 1], post: parts[i + 1] || '' });
      cache.set(tail, segs);
    }
    const strip = s => s.replace(/<[^>]+>/g, ' ');
    const he = segs.filter(s => s.ref === target).map(s => strip(s.pre).slice(-600) + ' | ' + strip(s.post).slice(0, 300)).join(' || ');
    out.push({ f: e.title, src: tail, t: target, he: (he || strip(node)).replace(/[^֐-׿"'׳״ |]+/g, ' ').replace(/\s+/g, ' ').trim() });
  }
}
process.stdout.write(JSON.stringify(out));
