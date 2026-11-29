#!/usr/bin/env python3
"""Feste Wendungen (Kollokationen) je Westminster-Lemma: Paare unmittelbar benachbarter Inhaltswörter
(Nomen, Verb, Adjektiv, Eigenname) im selben Vers, gezählt im mitgelieferten Westminster Leningrad Codex.

Schreibt oshb-colloc.js: window.OSHB_COLLOC = {lemma: [[side, other, count, surface, ref], ...]}
  side 'r' = der andere steht rechts (davor-Wort ist dieses Lemma), 'l' = links; surface = häufigste Schreibung
  des Paares (ohne Akzente, mit Vokalen, Maqaf bleibt); ref = erste Fundstelle.
Aufruf: python3 tools/oshb/build_colloc.py
"""
import json, re, collections, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
SPAN = re.compile(r'<span class="w" data-l="([^"]*)" data-m="([^"]*)">([^<]*)</span>')
ACC = re.compile('[֑-ֽ֯׀׃ׅ׆]')
MIN, TOP = 3, 8
pairs = collections.Counter(); surf = collections.defaultdict(collections.Counter); first = {}
manifest = json.loads((root / 'bundled/manifest.json').read_text(encoding='utf-8'))

def pos_of(m):
    seg = m[1:].split('/')[-1]
    if seg.startswith('Np'): return 'Np'
    return seg[0]

for e in manifest['items']:
    if not (e.get('versionTitle') or '').startswith('Westminster'): continue
    doc = json.loads((root / 'bundled' / e['rel']).read_text(encoding='utf-8'))
    for ci, ch in enumerate(doc['text']):
        for vi, verse in enumerate(ch):
            ws = []
            for m in SPAN.finditer(verse):
                ws.append((m.group(1).split('/')[-1], pos_of(m.group(2)), ACC.sub('', m.group(3)), m.start(), m.end()))
            for i in range(len(ws) - 1):
                a, b = ws[i], ws[i + 1]
                if a[1] not in ('N', 'Np', 'V', 'A') or b[1] not in ('N', 'Np', 'V', 'A') or a[0] == b[0]: continue
                glue = verse[a[4]:b[3]]
                sep = '־' if '־' in glue else ' '
                k = (a[0], b[0])
                pairs[k] += 1
                surf[k][a[2] + sep + b[2]] += 1
                first.setdefault((k, a[2] + sep + b[2]), f"{e['title']} {ci + 1}:{vi + 1}")
per = collections.defaultdict(list)
for (a, b), n in pairs.items():
    if n < MIN: continue
    s = surf[(a, b)].most_common(1)[0][0]
    r = first[((a, b), s)]
    per[a].append(['r', b, n, s, r])
    per[b].append(['l', a, n, s, r])
out = {k: sorted(v, key=lambda x: -x[2])[:TOP] for k, v in per.items()}
txt = '// Feste Wendungen je Westminster-Lemma (benachbarte Inhaltswörter, mindestens %d Belege); tools/oshb/build_colloc.py\nwindow.OSHB_COLLOC=%s;\n' % (MIN, json.dumps(out, ensure_ascii=False, separators=(',', ':')))
(root / 'oshb-colloc.js').write_text(txt, encoding='utf-8')
print(len(out), 'Lemmata', len(txt) // 1024, 'KB')
for lem in ('1697',):
    for r in out.get(lem, []): print(r)
