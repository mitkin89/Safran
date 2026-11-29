#!/usr/bin/env python3
"""Wortverbindungen im Status constructus je Westminster-Lemma: ein Nomen im Constructus und das unmittelbar folgende
Nomen oder der folgende Eigenname (דְּבַר־יְהוָה, בֵּית־אֵל), gezählt im mitgelieferten Westminster Leningrad Codex.

Schreibt oshb-colloc.js: window.OSHB_COLLOC = {lemma: [[side, other, count, surface, ref], ...]}
  side 'r' = dieses Lemma steht im Constructus, der andere folgt, 'l' = dieses Lemma ist das folgende Wort; surface = häufigste Schreibung
  des Paares (ohne Akzente, mit Vokalen, Maqaf bleibt); ref = erste Fundstelle.
Aufruf: python3 tools/oshb/build_colloc.py
"""
import json, re, collections, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
SPAN = re.compile(r'<span class="w" data-l="([^"]*)" data-m="([^"]*)">([^<]*)</span>')
ACC = re.compile('[֑-ֽ֯׀׃ׅ׆]')
MIN, TOP = 1, 20
pairs = collections.Counter(); surf = collections.defaultdict(collections.Counter); first = {}
manifest = json.loads((root / 'bundled/manifest.json').read_text(encoding='utf-8'))

def main_seg(m):  # Hauptwort-Segment: das letzte, das kein Suffix (Sp1cs …) ist; Vorsilben (R/, C/, Td/) stehen davor
    segs = [x for x in m[1:].split('/') if not x.startswith('S')]
    return segs[-1] if segs else m[1:].split('/')[-1]

def pos_of(m):
    seg = main_seg(m)
    if seg.startswith('Np'): return 'Np'
    return seg[0]

def state_of(m):  # Zustand des Hauptwortes bei Nomen: a absolut, c Constructus, d bestimmt
    seg = main_seg(m)
    return seg[-1] if seg.startswith('N') and len(seg) >= 5 and not seg.startswith('Np') else ''

for e in manifest['items']:
    if not (e.get('versionTitle') or '').startswith('Westminster'): continue
    doc = json.loads((root / 'bundled' / e['rel']).read_text(encoding='utf-8'))
    for ci, ch in enumerate(doc['text']):
        for vi, verse in enumerate(ch):
            ws = []
            for m in SPAN.finditer(verse):
                ws.append((m.group(1).split('/')[-1], pos_of(m.group(2)), ACC.sub('', m.group(3)), m.start(), m.end(), state_of(m.group(2))))
            for i in range(len(ws) - 1):
                a, b = ws[i], ws[i + 1]
                if a[1] != 'N' or a[5] != 'c' or b[1] not in ('N', 'Np') or a[0] == b[0]: continue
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
txt = '// Wortverbindungen im Status constructus je Westminster-Lemma (auch einmalige Verbindungen); tools/oshb/build_colloc.py\nwindow.OSHB_COLLOC=%s;\n' % json.dumps(out, ensure_ascii=False, separators=(',', ':'))
(root / 'oshb-colloc.js').write_text(txt, encoding='utf-8')
print(len(out), 'Lemmata', len(txt) // 1024, 'KB')
for lem in ('1697',):
    for r in out.get(lem, []): print(r)
